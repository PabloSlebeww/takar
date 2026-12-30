<?php

namespace Database\Seeders;

use App\Models\Store;
use App\Models\User;
use App\Support\IsiDemo;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Akun demo Takar (config/takar.php), diisi data contoh sekali saat belum punya data.
     */
    public function run(): void
    {
        $demo = config('takar.demo');

        $user = User::updateOrCreate(
            ['email' => $demo['email']],
            ['name' => $demo['nama'], 'password' => Hash::make($demo['password']), 'email_verified_at' => now(), 'is_demo' => true],
        );
        if (! Store::where('user_id', $user->id)->exists()) {
            IsiDemo::isi($user, now(), draf: false);
        }
    }
}
