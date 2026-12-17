<?php

use Illuminate\Support\Facades\Route;
use Modules\User\Controllers\AuthController;

Route::middleware('web')->group(function () {
    Route::middleware('guest')->group(function () {
        Route::get('login', [AuthController::class, 'showLogin'])->name('login');
        Route::post('login', [AuthController::class, 'login'])->middleware('throttle:20,1');
        Route::get('login/mfa', [AuthController::class, 'showMfaChallenge'])->name('mfa.challenge');
        Route::post('login/mfa', [AuthController::class, 'verifyMfaChallenge'])->middleware('throttle:15,1')->name('mfa.verify');
        Route::get('login/passkey/options', [AuthController::class, 'passkeyOptions'])->name('passkey.options');
        Route::post('login/passkey', [AuthController::class, 'passkeyLogin'])->middleware('throttle:15,1')->name('passkey.login');

        Route::get('register', [AuthController::class, 'showRegister'])->name('register');
        Route::post('register', [AuthController::class, 'register'])->middleware('throttle:10,1');

        // Forgot Password, 6-Digit OTP Verification & Password Reset
        Route::get('forgot-password', [AuthController::class, 'showForgotPassword'])->name('password.request');
        Route::post('forgot-password', [AuthController::class, 'sendResetOtp'])
            ->middleware('throttle:10,1')
            ->name('password.email');

        Route::get('verify-otp', [AuthController::class, 'showOtpForm'])->name('password.otp');
        Route::post('verify-otp', [AuthController::class, 'verifyOtp'])
            ->middleware('throttle:10,1')
            ->name('password.otp.verify');
        Route::post('resend-otp', [AuthController::class, 'resendOtp'])
            ->middleware('throttle:5,1')
            ->name('password.otp.resend');

        Route::get('reset-password', [AuthController::class, 'showResetPassword'])->name('password.reset');
        Route::post('reset-password', [AuthController::class, 'resetPassword'])
            ->middleware('throttle:10,1')
            ->name('password.update');
    });

    Route::middleware('auth')->group(function () {
        Route::post('logout', [AuthController::class, 'logout'])->name('logout');
    });
});
