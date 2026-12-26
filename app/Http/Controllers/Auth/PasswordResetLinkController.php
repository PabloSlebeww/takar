<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PasswordResetLinkController extends Controller
{
    /**
     * Display the password reset link request view.
     */
    public function create(): Response
    {
        return Inertia::render('Auth/ForgotPassword', [
            'status' => session('status'),
        ]);
    }

    /**
     * Handle an incoming password reset link request.
     *
     * @throws ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        $request->validate(['email' => 'required|email'], [
            'email.required' => 'Isi email akun.',
            'email.email' => 'Email belum benar. Tulis seperti nama@contoh.com.',
        ]);

        // We will send the password reset link to this user. Once we have attempted
        // to send the link, we will examine the response then see the message we
        // need to show to the user. Finally, we'll send out a proper response.
        $status = Password::sendResetLink(
            $request->only('email')
        );

        // Jawaban sama untuk email terdaftar atau tidak, supaya halaman ini tidak bisa dipakai menebak akun.
        if ($status === Password::RESET_THROTTLED) {
            throw ValidationException::withMessages(['email' => ['Tunggu sebentar sebelum meminta tautan lagi.']]);
        }

        return back()->with('status', 'Bila email itu terdaftar, tautan untuk membuat kata sandi baru sudah dikirim. Cek kotak masuk atau folder spam.');
    }
}
