<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Login Takar (DESIGN.md §6.1): layar terkunci, tanpa kredensial demo di layar, data akun tetap setelah keluar. */
class MasukTest extends TestCase
{
    use RefreshDatabase;

    public function test_tamu_diarahkan_ke_login(): void
    {
        foreach (['/beranda', '/laporan', '/agen', '/persetujuan', '/tagihan', '/kiriman', '/pengaturan'] as $url) {
            $this->get($url)->assertRedirect('/login');
        }
    }

    public function test_layar_login_tanpa_kredensial_demo(): void
    {
        // Kartu email dan kata sandi demo diganti tombol Coba demo (akun sendiri per pengunjung).
        $this->get('/login')->assertOk()->assertInertia(fn ($page) => $page->component('Auth/Login')->missing('demo'));
        $this->assertStringNotContainsString(config('takar.demo.password'), $this->get('/login')->getContent());
    }

    public function test_keluar_lalu_masuk_lagi_data_tetap(): void
    {
        $this->seed(DatabaseSeeder::class);
        $masuk = fn () => $this->post('/login', ['email' => config('takar.demo.email'), 'password' => config('takar.demo.password')])->assertRedirect('/beranda');

        $masuk();
        $this->assertAuthenticated();
        $tid = array_key_first(\App\Support\Gudang::untuk(auth()->user())->semua()['toko']);
        $this->post(route('toko.arsip', $tid));

        $this->post('/logout')->assertRedirect('/');
        $this->assertGuest();
        $masuk();
        $this->assertNotNull(\App\Support\Gudang::untuk(auth()->user())->cariToko($tid)['diarsipkan']);
    }

    public function test_pesan_gagal_masuk_berbahasa_indonesia(): void
    {
        User::factory()->create(['email' => 'ibu@contoh.com']);

        $this->post('/login', ['email' => 'ibu@contoh.com', 'password' => 'salah'])
            ->assertSessionHasErrors(['email' => 'Email atau kata sandi tidak cocok. Periksa lagi, atau coba demo di bawah.']);
        $this->post('/login', ['email' => '', 'password' => ''])
            ->assertSessionHasErrors(['email' => 'Isi email akun usaha.', 'password' => 'Isi kata sandinya.']);
    }
}
