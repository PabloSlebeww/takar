<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EmailVerificationNotificationController extends Controller
{
    /**
     * Send a new email verification notification.
     */
    public function store(Request $request): RedirectResponse
    {
        if ($request->user()->hasVerifiedEmail()) {
            return redirect()->intended(route('dashboard', absolute: false));
        }

        $request->user()->sendEmailVerificationNotification();

        return back()->with('status', 'verification-link-sent');
    }

    /** Salah ketik email saat daftar: ganti dari halaman verifikasi, lalu tautan dikirim ke alamat baru. */
    public function ganti(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user->is_demo, 403);

        // Wajib kata sandi: sesi yang tertinggal login tidak boleh mengganti email akun lalu mengambilnya lewat lupa kata sandi.
        $data = $request->validate([
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', Rule::unique(User::class)->ignore($user->id)],
            'current_password' => ['required', 'current_password'],
        ], [
            'email.required' => 'Isi alamat email.',
            'email.email' => 'Alamat email belum benar.',
            'email.unique' => 'Email ini sudah dipakai akun lain.',
            'current_password.required' => 'Tulis kata sandi untuk memastikan.',
            'current_password.current_password' => 'Kata sandi tidak cocok.',
        ]);

        $user->forceFill(['email' => $data['email'], 'email_verified_at' => null])->save();
        $user->sendEmailVerificationNotification();

        return back()->with('status', 'email-diganti');
    }
}
