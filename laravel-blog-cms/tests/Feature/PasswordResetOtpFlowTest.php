<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Tests\TestCase;

class PasswordResetOtpFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_forgot_password_otp_security_code_and_reset_password_flow_end_to_end(): void
    {
        config()->set('mail.default', 'log');
        config()->set('app.debug', true);

        $user = User::factory()->create([
            'email' => 'reset@example.com',
            'password' => Hash::make('OldPassword123!'),
            'status' => 'active',
        ]);

        // 1. Forgot Password page renders dist hero icon, pill input, single-line captcha, and centered button
        $this->get(route('password.request'))
            ->assertOk()
            ->assertSee('Forgot Password?')
            ->assertSee('bi-shield-lock', false)
            ->assertSee('Send Security Code')
            ->assertSee('auth-input-group', false);

        // Make captcha deterministic for automated form verification
        Validator::extend('captcha', fn ($attribute, $value) => $value === 'VALID1');

        // Reject invalid captcha
        $this->post(route('password.email'), [
            'email' => 'reset@example.com',
            'captcha' => 'WRONG!',
        ])->assertSessionHasErrors('captcha');

        // 2. Submit valid email + captcha -> redirects to 6-digit OTP verification
        $forgotRes = $this->post(route('password.email'), [
            'email' => 'reset@example.com',
            'captcha' => 'VALID1',
        ]);

        $forgotRes->assertRedirect(route('password.otp'));
        $otpCode = session('otp_dev_preview');
        $this->assertMatchesRegularExpression('/^\d{6}$/', (string) $otpCode);

        // 3. Verify OTP view renders 6 separate security code digit inputs + hero icon
        $otpPage = $this->get(route('password.otp'));
        $otpPage->assertOk()
            ->assertSee('Security Code Verification')
            ->assertSee('otp-digit-box', false)
            ->assertSee('Verify Security Code')
            ->assertSee('Resend Code')
            ->assertSee('reset@example.com');

        // Wrong OTP fails cleanly
        $this->post(route('password.otp.verify'), [
            'otp' => '000000',
        ])->assertSessionHasErrors('otp');

        // Cannot open reset-password page before verifying OTP
        $this->get(route('password.reset'))->assertRedirect(route('password.request'));

        // 4. Resend generates a fresh 6-digit OTP
        $this->post(route('password.otp.resend'))->assertRedirect();
        $freshOtp = session('otp_dev_preview');
        $this->assertMatchesRegularExpression('/^\d{6}$/', (string) $freshOtp);

        // 5. Submitting valid 6-digit security code verifies OTP and redirects to reset-password
        $this->post(route('password.otp.verify'), [
            'otp' => $freshOtp,
        ])->assertRedirect(route('password.reset'));

        // 6. Reset password view renders dist key icon, password toggles, inline captcha, centered button
        $this->get(route('password.reset'))
            ->assertOk()
            ->assertSee('Reset Password')
            ->assertSee('bi-key', false)
            ->assertSee('auth-eye-btn', false)
            ->assertSee('Update Password');

        // 7. Submit new password + captcha -> updates password, clears session/tokens, redirects to login
        $this->post(route('password.update'), [
            'password' => 'NewElitePass99!',
            'password_confirmation' => 'NewElitePass99!',
            'captcha' => 'VALID1',
        ])->assertRedirect(route('login'));

        $user->refresh();
        $this->assertTrue(Hash::check('NewElitePass99!', $user->password));
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => 'reset@example.com']);
    }
}
