<?php

namespace Modules\User\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Models\User;
use App\Models\UserPasskey;
use App\Support\SecurityMonitor;
use App\Support\TotpService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules;

class AuthController extends Controller
{
    /**
     * OTP validity window in minutes.
     */
    private const OTP_EXPIRY_MINUTES = 15;

    /**
     * Display the login view.
     */
    public function showLogin()
    {
        if (Auth::check()) {
            return redirect()->intended('/admin');
        }
        return view('auth.login');
    }

    /**
     * Handle an incoming authentication request with CAPTCHA verification.
     */
    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'captcha' => ['required', 'captcha'],
        ], [
            'captcha.captcha' => 'Incorrect security verification code. Please try again.',
        ]);

        $credentials = [
            'email' => $validated['email'],
            'password' => $validated['password'],
        ];
        $remember = $request->boolean('remember');

        if (Auth::attempt($credentials, $remember)) {
            $user = Auth::user();
            if ($user && $user->status !== 'active') {
                Auth::logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                return back()->withErrors([
                    'email' => 'Your account is currently inactive or suspended. Please contact an administrator.',
                ])->onlyInput('email');
            }

            if ($user && $user->mfa_enabled && !empty($user->mfa_secret)) {
                Auth::logout();
                $request->session()->regenerate();
                $request->session()->put([
                    'mfa_pending_user_id' => $user->id,
                    'mfa_pending_remember' => $remember,
                    'mfa_pending_expires_at' => now()->addMinutes(10)->timestamp,
                ]);

                return redirect()->route('mfa.challenge');
            }

            $request->session()->regenerate();

            $user->update([
                'last_login' => now(),
            ]);

            SecurityMonitor::inspectLogin($user, $request);

            if ($user->hasAnyRole(['Super Admin', 'Admin', 'Editor', 'Author', 'Moderator'])) {
                return redirect()->intended('/admin');
            }

            return redirect()->intended('/');
        }

        SecurityMonitor::recordFailedLogin((string) $validated['email'], $request);

        return back()->withErrors([
            'email' => 'The provided credentials do not match our records.',
        ])->onlyInput('email');
    }

    /**
     * Show two-factor authentication verification challenge.
     */
    public function showMfaChallenge(Request $request)
    {
        if (!$request->session()->has('mfa_pending_user_id')) {
            return redirect()->route('login');
        }

        return view('auth.mfa-challenge');
    }

    /**
     * Verify TOTP or single-use recovery code to complete login.
     */
    public function verifyMfaChallenge(Request $request)
    {
        $userId = (int) $request->session()->get('mfa_pending_user_id', 0);
        $expiresAt = (int) $request->session()->get('mfa_pending_expires_at', 0);
        if ($userId <= 0 || $expiresAt < now()->timestamp) {
            $request->session()->forget(['mfa_pending_user_id', 'mfa_pending_remember', 'mfa_pending_expires_at']);
            return redirect()->route('login')->withErrors(['email' => 'Your MFA session expired. Please sign in again.']);
        }

        $validated = $request->validate([
            'code' => ['required', 'string', 'max:32'],
        ]);

        $user = User::findOrFail($userId);
        $inputCode = strtoupper(trim((string) $validated['code']));
        $verified = false;

        if (!empty($user->mfa_secret) && TotpService::verifyCode((string) $user->mfa_secret, $inputCode)) {
            $verified = true;
        } else {
            $recoveryCodes = is_array($user->mfa_recovery_codes) ? $user->mfa_recovery_codes : [];
            $matchedIdx = array_search($inputCode, $recoveryCodes, true);
            if ($matchedIdx !== false) {
                unset($recoveryCodes[$matchedIdx]);
                $user->update(['mfa_recovery_codes' => array_values($recoveryCodes)]);
                $verified = true;
            }
        }

        if (!$verified) {
            SecurityMonitor::record($user->id, 'mfa_failed', 'warning', "Failed MFA verification attempt for {$user->email}.", $request);
            return back()->withErrors(['code' => 'Invalid authenticator or recovery code.']);
        }

        $remember = (bool) $request->session()->pull('mfa_pending_remember', false);
        $request->session()->forget(['mfa_pending_user_id', 'mfa_pending_expires_at']);

        Auth::login($user, $remember);
        $request->session()->regenerate();
        $user->update(['last_login' => now()]);
        SecurityMonitor::inspectLogin($user, $request);

        if ($user->hasAnyRole(['Super Admin', 'Admin', 'Editor', 'Author', 'Moderator'])) {
            return redirect()->intended('/admin');
        }

        return redirect()->intended('/');
    }

    /**
     * Issue a WebAuthn passkey authentication challenge.
     */
    public function passkeyOptions(Request $request)
    {
        $challenge = Str::random(40);
        $request->session()->put('passkey_auth_challenge', $challenge);

        return response()->json([
            'challenge' => base64_encode($challenge),
            'rpId' => $request->getHost(),
            'timeout' => 60000,
        ]);
    }

    /**
     * Authenticate using a registered passkey credential ID & challenge match.
     */
    public function passkeyLogin(Request $request)
    {
        $validated = $request->validate([
            'credential_id' => ['required', 'string', 'max:255'],
            'client_data_json' => ['required', 'string'],
        ]);

        $expectedChallenge = (string) $request->session()->pull('passkey_auth_challenge', '');
        if ($expectedChallenge === '') {
            return response()->json(['message' => 'Missing passkey challenge.'], 422);
        }

        $clientJson = json_decode((string) base64_decode((string) $validated['client_data_json'], true), true);
        if (!is_array($clientJson) || empty($clientJson['challenge'])) {
            return response()->json(['message' => 'Invalid WebAuthn clientDataJSON payload.'], 422);
        }

        $decodedChallenge = base64_decode(strtr((string) $clientJson['challenge'], '-_', '+/'), true);
        if ($decodedChallenge !== $expectedChallenge) {
            return response()->json(['message' => 'Passkey challenge mismatch.'], 422);
        }

        $passkey = UserPasskey::with('user')->where('credential_id', $validated['credential_id'])->first();
        if (!$passkey || !$passkey->user || $passkey->user->status !== 'active') {
            return response()->json(['message' => 'Registered passkey not recognized or account inactive.'], 401);
        }

        $passkey->update([
            'sign_count' => $passkey->sign_count + 1,
            'last_used_at' => now(),
        ]);

        Auth::login($passkey->user, true);
        $request->session()->regenerate();
        $passkey->user->update(['last_login' => now()]);
        SecurityMonitor::inspectLogin($passkey->user, $request);

        $redirect = $passkey->user->hasAnyRole(['Super Admin', 'Admin', 'Editor', 'Author', 'Moderator'])
            ? route('admin.dashboard')
            : url('/');

        return response()->json([
            'success' => true,
            'redirect' => $redirect,
        ]);
    }

    /**
     * Display the registration view.
     */
    public function showRegister()
    {
        if (Auth::check()) {
            return redirect('/');
        }
        if (Schema::hasTable('settings') && Setting::getValue('allow_registrations', '1') !== '1') {
            return redirect()->route('login')->with('error', 'Public user registration is currently disabled.');
        }

        return view('auth.register');
    }

    /**
     * Handle an incoming registration request with CAPTCHA verification.
     */
    public function register(Request $request)
    {
        if (Schema::hasTable('settings') && Setting::getValue('allow_registrations', '1') !== '1') {
            abort(403, 'Public user registration is currently disabled.');
        }

        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:255', 'unique:users', 'alpha_dash'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users'],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'captcha' => ['required', 'captcha'],
        ], [
            'captcha.captcha' => 'Incorrect security verification code. Please try again.',
        ]);

        $user = User::create([
            'name' => $request->name,
            'username' => $request->username,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'status' => 'active',
        ]);

        $user->assignRole('Subscriber');

        Auth::login($user);

        return redirect('/');
    }

    /**
     * Display the forgot password request view.
     */
    public function showForgotPassword()
    {
        return view('auth.forgot-password');
    }

    /**
     * Validate email + CAPTCHA, generate a 6-digit OTP, and email it to the user.
     */
    public function sendResetOtp(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'exists:users,email'],
            'captcha' => ['required', 'captcha'],
        ], [
            'email.exists' => 'We could not find an account registered with that email address.',
            'captcha.captcha' => 'Incorrect security verification code. Please try again.',
        ]);

        $user = User::where('email', $validated['email'])->firstOrFail();
        $otp = $this->issueAndDispatchOtp($user);

        session([
            'otp_reset_email' => $user->email,
            'otp_verified' => false,
        ]);

        if (config('mail.default') === 'log' && app()->environment(['local', 'testing']) && (bool) config('app.debug')) {
            session(['otp_dev_preview' => $otp]);
        }

        if (Schema::hasTable('activity_log')) {
            activity('auth')
                ->performedOn($user)
                ->withProperties(['ip' => $request->ip()])
                ->event('otp_requested')
                ->log("Password reset OTP requested for \"{$user->email}\"");
        }

        return redirect()
            ->route('password.otp')
            ->with('status', 'A 6-digit verification OTP has been sent to your email address.');
    }

    /**
     * Display the 6-digit OTP verification view.
     */
    public function showOtpForm()
    {
        $email = session('otp_reset_email');
        if (!$email) {
            return redirect()
                ->route('password.request')
                ->with('error', 'Please enter your email address first to request an OTP.');
        }

        return view('auth.verify-otp', compact('email'));
    }

    /**
     * Verify the submitted 6-digit OTP against password_reset_tokens.
     */
    public function verifyOtp(Request $request)
    {
        $email = session('otp_reset_email') ?: (string) $request->input('email', '');
        $request->merge(['email' => $email]);

        $validated = $request->validate([
            'email' => ['required', 'email', 'exists:users,email'],
            'otp' => ['required', 'digits:6'],
        ], [
            'otp.digits' => 'Please enter the complete 6-digit verification code.',
        ]);

        $record = DB::table('password_reset_tokens')
            ->where('email', $validated['email'])
            ->first();

        if (!$record) {
            return back()->withErrors(['otp' => 'No active OTP was found for this email. Please request a new code.']);
        }

        $createdAt = Carbon::parse($record->created_at);
        if ($createdAt->addMinutes(self::OTP_EXPIRY_MINUTES)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $validated['email'])->delete();
            return back()->withErrors(['otp' => 'This OTP has expired. Please request a new verification code.']);
        }

        if (!Hash::check($validated['otp'], $record->token)) {
            return back()->withErrors(['otp' => 'Invalid verification code. Please check your 6-digit OTP and try again.']);
        }

        session([
            'otp_reset_email' => $validated['email'],
            'otp_verified' => true,
            'otp_verified_at' => now()->timestamp,
        ]);
        session()->forget('otp_dev_preview');

        if (Schema::hasTable('activity_log')) {
            $user = User::where('email', $validated['email'])->first();
            if ($user) {
                activity('auth')
                    ->performedOn($user)
                    ->withProperties(['ip' => $request->ip()])
                    ->event('otp_verified')
                    ->log("Password reset OTP verified for \"{$user->email}\"");
            }
        }

        return redirect()
            ->route('password.reset')
            ->with('status', 'OTP verified! Choose your new password below.');
    }

    /**
     * Resend a fresh 6-digit OTP for the current reset email in session.
     */
    public function resendOtp(Request $request)
    {
        $email = session('otp_reset_email');
        if (!$email) {
            return redirect()->route('password.request');
        }

        $user = User::where('email', $email)->first();
        if (!$user) {
            return redirect()->route('password.request');
        }

        $otp = $this->issueAndDispatchOtp($user);
        session(['otp_verified' => false]);

        if (config('mail.default') === 'log' && app()->environment(['local', 'testing']) && (bool) config('app.debug')) {
            session(['otp_dev_preview' => $otp]);
        }

        return back()->with('status', 'A new 6-digit OTP has been generated and sent.');
    }

    /**
     * Display the reset password form after OTP verification.
     */
    public function showResetPassword()
    {
        $email = session('otp_reset_email');
        $verified = (bool) session('otp_verified', false);

        if (!$email || !$verified) {
            return redirect()
                ->route('password.request')
                ->with('error', 'Please verify your 6-digit OTP before resetting your password.');
        }

        return view('auth.reset-password', compact('email'));
    }

    /**
     * Persist the new password with CAPTCHA verification and clear reset tokens.
     */
    public function resetPassword(Request $request)
    {
        $email = session('otp_reset_email');
        $verified = (bool) session('otp_verified', false);

        if (!$email || !$verified) {
            return redirect()
                ->route('password.request')
                ->with('error', 'Your password reset session expired. Please request a new OTP.');
        }

        $validated = $request->validate([
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'captcha' => ['required', 'captcha'],
        ], [
            'captcha.captcha' => 'Incorrect security verification code. Please try again.',
        ]);

        $user = User::where('email', $email)->firstOrFail();
        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        DB::table('password_reset_tokens')->where('email', $email)->delete();
        session()->forget(['otp_reset_email', 'otp_verified', 'otp_verified_at', 'otp_dev_preview']);

        if (Schema::hasTable('activity_log')) {
            activity('auth')
                ->performedOn($user)
                ->withProperties(['ip' => $request->ip()])
                ->event('password_reset')
                ->log("Password reset completed via OTP for \"{$user->email}\"");
        }

        return redirect()
            ->route('login')
            ->with('status', 'Your password has been reset successfully. You can now sign in.');
    }

    /**
     * Destroy an authenticated session.
     */
    public function logout(Request $request)
    {
        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }

    /**
     * Generate, store (hashed), and email a 6-digit OTP code.
     */
    protected function issueAndDispatchOtp(User $user): string
    {
        $otp = (string) random_int(100000, 999999);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $user->email],
            [
                'token' => Hash::make($otp),
                'created_at' => now(),
            ]
        );

        try {
            Mail::raw(
                "Hello {$user->name},\n\nYour password reset verification code (OTP) is: {$otp}\n\nThis code expires in " . self::OTP_EXPIRY_MINUTES . " minutes.\nIf you did not request a password reset, please ignore this email.",
                function ($message) use ($user) {
                    $message->to($user->email)
                        ->subject('Password Reset Verification Code (OTP)');
                }
            );
        } catch (\Throwable $e) {
            // Keep token usable even if external mail relay is not configured locally
        }

        return $otp;
    }
}
