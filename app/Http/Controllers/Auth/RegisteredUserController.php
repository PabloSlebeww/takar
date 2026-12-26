<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use App\Support\Gudang;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class RegisteredUserController extends Controller
{
    /**
     * Display the registration view.
     */
    public function create(): Response
    {
        return Inertia::render('Auth/Register');
    }

    /**
     * Handle an incoming registration request.
     *
     * @throws ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|lowercase|email|max:255|unique:'.User::class,
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ], [
            'name.required' => 'Isi nama pemilik usaha.',
            'email.required' => 'Isi email untuk masuk nanti.',
            'email.email' => 'Email belum benar. Tulis seperti nama@contoh.com.',
            'email.unique' => 'Email ini sudah terdaftar. Masuk dengan email ini, atau pakai email lain.',
            'password.required' => 'Buat kata sandi.',
            'password.confirmed' => 'Kata sandi dan ulangannya belum sama.',
            'password.min' => 'Kata sandi paling sedikit 8 huruf.',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
        ]);

        // Baris pengaturan kosong: orientasi (/mulai) melengkapinya.
        DB::table('pengaturan_usaha')->insert(['user_id' => $user->id, 'nama' => $user->name, 'usaha' => '', 'wa' => '', 'tempo_hari' => 7, 'pesan_tagihan' => Gudang::PESAN_BAWAAN, 'created_at' => now(), 'updated_at' => now()]);

        event(new Registered($user));

        Auth::login($user);

        return redirect(route('orientasi.index', absolute: false));
    }
}
