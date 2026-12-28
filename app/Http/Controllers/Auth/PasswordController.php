<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class PasswordController extends Controller
{
    /**
     * Update the user's password.
     */
    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', Password::defaults(), 'confirmed'],
        ], [
            'current_password.required' => 'Tulis kata sandi sekarang.',
            'current_password.current_password' => 'Kata sandi sekarang tidak cocok.',
            'password.required' => 'Tulis kata sandi baru.',
            'password.min' => 'Kata sandi paling sedikit 8 huruf.',
            'password.confirmed' => 'Kata sandi dan ulangannya belum sama.',
        ]);

        $request->user()->update([
            'password' => Hash::make($validated['password']),
        ]);

        // Sesi di perangkat lain (mis. laptop bersama yang lupa keluar) ikut berakhir.
        if (config('session.driver') === 'database') {
            DB::connection(config('session.connection'))->table(config('session.table', 'sessions'))->where('user_id', $request->user()->id)->where('id', '!=', $request->session()->getId())->delete();
        }

        return back()->with('toast', 'Kata sandi sudah diganti.');
    }
}
