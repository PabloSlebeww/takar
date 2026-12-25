<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Login Takar (DESIGN.md §6.1): layar terkunci, akun demo untuk juri, keluar mengembalikan data contoh. */
class MasukTest extends TestCase
{
    use RefreshDatabase;

    public function test_tamu_diarahkan_ke_login(): void
    {
        foreach (['/beranda', '/laporan', '/agen', '/persetujuan', '/tagihan', '/kiriman', '/pengaturan'] as $url) {
            $this->get($url)->assertRedirect('/login');
        }
    }

    public function test_layar_login_menampilkan_akun_demo(): void
    {
        $this->get('/login')->assertOk()->assertInertia(fn ($page) => $page
            ->component('Auth/Login')
            ->where('demo.email', config('takar.demo.email'))
            ->where('demo.password', config('takar.demo.password'))
        );

        config(['takar.demo.tampil' => false]);
        $this->get('/login')->assertInertia(fn ($page) => $page->where('demo', null));
    }

    public function test_akun_demo_bisa_masuk_dan_keluar(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->post('/login', ['email' => config('takar.demo.email'), 'password' => config('takar.demo.password')])
            ->assertRedirect('/beranda');
        $this->assertAuthenticated();
        $this->get('/beranda')->assertOk();

        $this->post('/logout')->assertRedirect('/');
        $this->assertGuest();
    }

    public function test_pesan_gagal_masuk_berbahasa_indonesia(): void
    {
        User::factory()->create(['email' => 'ibu@contoh.com']);

        $this->post('/login', ['email' => 'ibu@contoh.com', 'password' => 'salah'])
            ->assertSessionHasErrors(['email' => 'Email atau kata sandi tidak cocok. Periksa lagi, atau pakai akun demo di bawah.']);
        $this->post('/login', ['email' => '', 'password' => ''])
            ->assertSessionHasErrors(['email' => 'Isi email akun usaha Ibu.', 'password' => 'Isi kata sandinya.']);
    }
}
