<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Akun demo Takar (config/takar.php). Data usaha tahap frontend ada di sesi (GudangSesi), bukan di database.
     */
    public function run(): void
    {
        $demo = config('takar.demo');

        User::updateOrCreate(
            ['email' => $demo['email']],
            ['name' => $demo['nama'], 'password' => Hash::make($demo['password']), 'email_verified_at' => now()],
        );
    }
}
