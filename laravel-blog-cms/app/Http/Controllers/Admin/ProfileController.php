<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\UserPasskey;
use App\Support\SecurityMonitor;
use App\Support\TotpService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Modules\Blog\Models\Post;
use Modules\Media\Services\MediaService;

class ProfileController extends Controller
{
    /**
     * Display the authenticated user's profile dashboard.
     */
    public function index(Request $request)
    {
        $user = $request->user()->load('roles');

        $authoredPostsCount = Schema::hasTable('posts')
            ? Post::where('author_id', $user->id)->count()
            : 0;
        $publishedPostsCount = Schema::hasTable('posts')
            ? Post::where('author_id', $user->id)->where('status', 'published')->count()
            : 0;
        $authoredViewsCount = Schema::hasTable('posts')
            ? (int) Post::where('author_id', $user->id)->sum('views')
            : 0;

        $recentPosts = Schema::hasTable('posts')
            ? Post::with('categories')->where('author_id', $user->id)->latest()->limit(6)->get()
            : collect();

        $recentActivities = Schema::hasTable('activity_log')
            ? DB::table('activity_log')
                ->where('causer_id', $user->id)
                ->latest()
                ->limit(6)
                ->get()
            : collect();

        $currentSessionId = $request->session()->getId();
        $sessions = Schema::hasTable('sessions')
            ? DB::table('sessions')
                ->where('user_id', $user->id)
                ->orderByDesc('last_activity')
                ->get()
                ->map(function ($session) use ($currentSessionId) {
                    $session->is_current = $session->id === $currentSessionId;
                    $session->device_label = $this->summarizeUserAgent($session->user_agent ?? '');
                    return $session;
                })
            : collect();

        $tokens = Schema::hasTable('personal_access_tokens')
            ? $user->tokens()->latest()->get()
            : collect();

        $passkeys = Schema::hasTable('user_passkeys')
            ? $user->passkeys()->latest()->get()
            : collect();

        return view('admin.profile.index', compact(
            'user',
            'authoredPostsCount',
            'publishedPostsCount',
            'authoredViewsCount',
            'recentPosts',
            'recentActivities',
            'sessions',
            'tokens',
            'passkeys'
        ));
    }

    /**
     * Update basic account details for the authenticated user.
     */
    public function update(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:255', 'alpha_dash', Rule::unique('users', 'username')->ignore($user->id)],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'website' => ['nullable', 'url', 'max:255'],
            'bio' => ['nullable', 'string', 'max:2000'],
        ]);

        $user->update($validated);

        return redirect()
            ->route('admin.profile.index')
            ->with('success', 'Profile information updated successfully.');
    }

    /**
     * Upload and assign a new avatar image using MediaService.
     */
    public function updateAvatar(Request $request, MediaService $mediaService)
    {
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
        ]);

        $user = $request->user();
        $media = $mediaService->upload($request->file('avatar'), null, $user->id);

        $user->update([
            'avatar' => $media->url,
        ]);

        return redirect()
            ->route('admin.profile.index')
            ->with('success', 'Profile avatar updated successfully.');
    }

    /**
     * Remove the current avatar image reference from the user profile.
     */
    public function removeAvatar(Request $request)
    {
        $request->user()->update(['avatar' => null]);

        return redirect()
            ->route('admin.profile.index')
            ->with('success', 'Profile avatar removed.');
    }

    /**
     * Update the authenticated user's password.
     */
    public function updatePassword(Request $request)
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        $request->user()->update([
            'password' => Hash::make($validated['password']),
        ]);

        activity('security')
            ->causedBy($request->user())
            ->performedOn($request->user())
            ->event('password_changed')
            ->log("Updated account password for \"{$request->user()->name}\"");

        return redirect()
            ->route('admin.profile.index', ['tab' => 'security'])
            ->with('success', 'Password updated successfully.');
    }

    /**
     * Revoke all database sessions other than the current session.
     */
    public function revokeOtherSessions(Request $request)
    {
        if (Schema::hasTable('sessions')) {
            DB::table('sessions')
                ->where('user_id', $request->user()->id)
                ->where('id', '!=', $request->session()->getId())
                ->delete();

            SecurityMonitor::record($request->user()->id, 'sessions_revoked', 'info', 'Revoked all other active sessions.', $request);
            activity('security')
                ->causedBy($request->user())
                ->performedOn($request->user())
                ->event('sessions_revoked')
                ->log("Revoked other active sessions for \"{$request->user()->name}\"");
        }

        return redirect()
            ->route('admin.profile.index', ['tab' => 'security'])
            ->with('success', 'All other active sessions have been revoked.');
    }

    /**
     * Revoke a specific session belonging to the authenticated user.
     */
    public function revokeSession(Request $request, string $id)
    {
        if (Schema::hasTable('sessions') && $id !== $request->session()->getId()) {
            DB::table('sessions')
                ->where('user_id', $request->user()->id)
                ->where('id', $id)
                ->delete();

            SecurityMonitor::record($request->user()->id, 'session_revoked', 'info', 'Revoked an active device session.', $request);
        }

        return redirect()
            ->route('admin.profile.index', ['tab' => 'security'])
            ->with('success', 'Device session revoked.');
    }

    /**
     * Begin TOTP MFA setup by issuing a fresh secret stored temporarily in session.
     */
    public function setupMfa(Request $request)
    {
        $user = $request->user();
        $secret = TotpService::generateSecret();
        $request->session()->put('mfa_setup_secret', $secret);

        $issuer = config('app.name', 'XIVIG CMS');
        $uri = TotpService::provisioningUri($issuer, $user->email, $secret);

        return response()->json([
            'success' => true,
            'secret' => $secret,
            'otpauth_uri' => $uri,
        ]);
    }

    /**
     * Verify the 6-digit TOTP code and enable MFA + issue single-use recovery codes.
     */
    public function confirmMfa(Request $request)
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:12'],
        ]);

        $secret = (string) $request->session()->get('mfa_setup_secret', '');
        if ($secret === '' || !TotpService::verifyCode($secret, $validated['code'])) {
            return back()->withErrors(['mfa_code' => 'Invalid 6-digit verification code. Please try again.']);
        }

        $recoveryCodes = TotpService::generateRecoveryCodes();
        $user = $request->user();
        $user->update([
            'mfa_enabled' => true,
            'mfa_secret' => $secret,
            'mfa_recovery_codes' => $recoveryCodes,
            'mfa_confirmed_at' => now(),
        ]);

        $request->session()->forget('mfa_setup_secret');
        SecurityMonitor::record($user->id, 'mfa_enabled', 'info', "Enabled two-factor authentication for {$user->email}.", $request);

        return redirect()
            ->route('admin.profile.index', ['tab' => 'security'])
            ->with('success', 'Two-factor authentication enabled successfully.')
            ->with('mfa_recovery_codes', $recoveryCodes);
    }

    /**
     * Disable TOTP MFA for the current user after verifying password.
     */
    public function disableMfa(Request $request)
    {
        $request->validate([
            'current_password' => ['required', 'current_password'],
        ]);

        $user = $request->user();
        $user->update([
            'mfa_enabled' => false,
            'mfa_secret' => null,
            'mfa_recovery_codes' => null,
            'mfa_confirmed_at' => null,
        ]);

        SecurityMonitor::record($user->id, 'mfa_disabled', 'warning', "Disabled two-factor authentication for {$user->email}.", $request);

        return redirect()
            ->route('admin.profile.index', ['tab' => 'security'])
            ->with('success', 'Two-factor authentication disabled.');
    }

    /**
     * Issue WebAuthn registration options for registering a passkey.
     */
    public function passkeyChallenge(Request $request)
    {
        $challenge = Str::random(40);
        $request->session()->put('passkey_register_challenge', $challenge);
        $user = $request->user();

        return response()->json([
            'challenge' => base64_encode($challenge),
            'rp' => [
                'name' => config('app.name', 'XIVIG CMS'),
                'id' => $request->getHost(),
            ],
            'user' => [
                'id' => base64_encode((string) $user->id),
                'name' => $user->email,
                'displayName' => $user->name,
            ],
        ]);
    }

    /**
     * Persist a registered WebAuthn passkey for the authenticated user.
     */
    public function storePasskey(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'credential_id' => ['required', 'string', 'max:255', Rule::unique('user_passkeys', 'credential_id')],
            'public_key' => ['nullable', 'string'],
            'client_data_json' => ['required', 'string'],
            'transports' => ['nullable', 'array'],
        ]);

        $expectedChallenge = (string) $request->session()->pull('passkey_register_challenge', '');
        $clientJson = json_decode((string) base64_decode((string) $validated['client_data_json'], true), true);
        if ($expectedChallenge === '' || !is_array($clientJson) || empty($clientJson['challenge'])) {
            return response()->json(['message' => 'Invalid or expired passkey registration challenge.'], 422);
        }

        $decodedChallenge = base64_decode(strtr((string) $clientJson['challenge'], '-_', '+/'), true);
        if ($decodedChallenge !== $expectedChallenge) {
            return response()->json(['message' => 'Passkey challenge verification failed.'], 422);
        }

        $passkey = UserPasskey::create([
            'user_id' => $request->user()->id,
            'name' => trim($validated['name']),
            'credential_id' => $validated['credential_id'],
            'public_key' => $validated['public_key'] ?? null,
            'transports' => $validated['transports'] ?? ['internal'],
        ]);

        SecurityMonitor::record($request->user()->id, 'passkey_added', 'info', "Registered passkey \"{$passkey->name}\".", $request);

        return response()->json([
            'success' => true,
            'passkey' => $passkey,
        ]);
    }

    /**
     * Remove a registered passkey from the authenticated user's account.
     */
    public function destroyPasskey(Request $request, int $id)
    {
        $passkey = $request->user()->passkeys()->where('id', $id)->firstOrFail();
        $name = $passkey->name;
        $passkey->delete();

        SecurityMonitor::record($request->user()->id, 'passkey_removed', 'warning', "Removed passkey \"{$name}\".", $request);

        return redirect()
            ->route('admin.profile.index', ['tab' => 'security'])
            ->with('success', 'Passkey removed.');
    }

    /**
     * Generate a new Sanctum personal access token.
     */
    public function storeToken(Request $request)
    {
        if (!Schema::hasTable('personal_access_tokens')) {
            return redirect()
                ->route('admin.profile.index', ['tab' => 'tokens'])
                ->with('error', 'Personal access tokens table is unavailable.');
        }

        $validated = $request->validate([
            'token_name' => ['required', 'string', 'max:100'],
            'ability' => ['required', 'in:full,read'],
        ]);

        $abilities = $validated['ability'] === 'read' ? ['read'] : ['*'];
        $newToken = $request->user()->createToken($validated['token_name'], $abilities);

        activity('security')
            ->causedBy($request->user())
            ->performedOn($request->user())
            ->withProperties(['token_name' => $validated['token_name'], 'ability' => $validated['ability']])
            ->event('token_created')
            ->log("Generated API token \"{$validated['token_name']}\"");

        return redirect()
            ->route('admin.profile.index', ['tab' => 'tokens'])
            ->with('success', 'API token generated successfully. Copy it now as it will not be shown again.')
            ->with('plain_text_token', $newToken->plainTextToken);
    }

    /**
     * Revoke a Sanctum personal access token belonging to the current user.
     */
    public function destroyToken(Request $request, int $id)
    {
        if (Schema::hasTable('personal_access_tokens')) {
            $request->user()->tokens()->where('id', $id)->delete();

            activity('security')
                ->causedBy($request->user())
                ->performedOn($request->user())
                ->withProperties(['token_id' => $id])
                ->event('token_revoked')
                ->log("Revoked personal API token #{$id}");
        }

        return redirect()
            ->route('admin.profile.index', ['tab' => 'tokens'])
            ->with('success', 'API token revoked.');
    }

    /**
     * Build a readable browser/OS label from a raw User-Agent string.
     */
    protected function summarizeUserAgent(string $ua): string
    {
        $browser = 'Browser';
        if (str_contains($ua, 'Edg/')) {
            $browser = 'Microsoft Edge';
        } elseif (str_contains($ua, 'Chrome/')) {
            $browser = 'Google Chrome';
        } elseif (str_contains($ua, 'Firefox/')) {
            $browser = 'Mozilla Firefox';
        } elseif (str_contains($ua, 'Safari/') && !str_contains($ua, 'Chrome/')) {
            $browser = 'Safari';
        }

        $os = 'Desktop';
        if (str_contains($ua, 'Windows')) {
            $os = 'Windows';
        } elseif (str_contains($ua, 'Macintosh') || str_contains($ua, 'Mac OS')) {
            $os = 'macOS';
        } elseif (str_contains($ua, 'Android')) {
            $os = 'Android';
        } elseif (str_contains($ua, 'iPhone') || str_contains($ua, 'iPad')) {
            $os = 'iOS';
        } elseif (str_contains($ua, 'Linux')) {
            $os = 'Linux';
        }

        return "{$browser} on {$os}";
    }
}
