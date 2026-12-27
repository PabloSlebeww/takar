<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use App\Support\HapusData;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

/** Halaman Akun (/akun): email untuk masuk, kata sandi (Auth\PasswordController), dan hapus akun. */
class ProfileController extends Controller
{
    public function edit(Request $request): Response
    {
        return Inertia::render('Akun/Edit', [
            'akun' => ['email' => $request->user()->email, 'demo' => (bool) $request->user()->is_demo],
        ]);
    }

    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        // Akun demo tidak bisa memakai email orang lain (tanpa verifikasi, alamat itu akan terkunci sampai demo dibersihkan).
        if (! $user->is_demo) {
            $user->email = $request->validated('email');
        }
        if (! $user->isDirty('email')) {
            return to_route('akun.edit');
        }
        $user->email_verified_at = null;
        $user->save();
        $user->sendEmailVerificationNotification();

        // /akun ada di balik verified: langsung ke halaman verifikasi yang menyebut alamat baru.
        return to_route('verification.notice')->with('status', 'email-diganti');
    }

    /** Hapus akun beserta semua data usaha dan foto nota di penyimpanan. */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate(['password' => ['required', 'current_password']], [
            'password.required' => 'Tulis kata sandi untuk memastikan.',
            'password.current_password' => 'Kata sandi tidak cocok.',
        ]);

        $user = $request->user();
        // Foto yang sudah diunggah tapi belum disimpan ke laporan hanya tercatat di sesi ini.
        $fotoSesi = collect($request->session()->get('takar.foto', []))->pluck('berkas')->filter()->all();
        Auth::logout();
        $foto = HapusData::data($user, $fotoSesi);
        $user->delete();
        HapusData::hapusSemua($foto);

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
