<?php

namespace Tests;

use App\Models\User;
use App\Support\IsiDemo;
use Illuminate\Support\Carbon;

/**
 * Masuk sebagai akun berisi data contoh (Oktober sampai Desember 2026, tanpa pergeseran) dengan jam
 * dibekukan di 28 Desember 2026 14.20, saat yang dipakai semua angka kontrol tes lama.
 */
trait PakaiDataContoh
{
    protected function masukDenganDataContoh(): User
    {
        Carbon::setTestNow('2027-01-10 09:00:00');
        $user = User::factory()->create();
        IsiDemo::isi($user, now());
        Carbon::setTestNow('2026-12-28 14:20:00');
        $this->actingAs($user);

        return $user;
    }
}
