<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Route;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\PakaiDataContoh;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Halaman galat berbahasa Indonesia dengan jalan kembali, untuk tamu, pemilik, dan kunjungan dari dalam aplikasi. */
class HalamanGalatTest extends TestCase
{
    use PakaiDataContoh, SegarkanDatabase;

    public function test_alamat_salah_ketik_untuk_tamu(): void
    {
        $this->get('/halaman-yang-tidak-ada')->assertNotFound()->assertSee('Halaman tidak ditemukan')->assertSee('Ke Beranda')->assertSee('href="/"', false);
    }

    public function test_data_yang_tidak_ada_untuk_pemilik(): void
    {
        $this->masukDenganDataContoh();
        $this->get('/laporan/999999')->assertNotFound()->assertSee('Halaman tidak ditemukan');
        $this->get('/halaman-salah', ['X-Inertia' => 'true'])->assertNotFound()->assertSee('target="_top"', false);
    }

    #[DataProvider('kode')]
    public function test_kode_lain_juga_berbahasa_indonesia(int $kode, string $judul): void
    {
        config(['app.debug' => false]);
        Route::get('/uji-galat', fn () => abort($kode));
        $this->get('/uji-galat')->assertStatus($kode)->assertSee($judul)->assertSee('Kode '.$kode);
    }

    public static function kode(): array
    {
        return [[403, 'Halaman ini tidak bisa dibuka'], [419, 'Halaman terlalu lama terbuka'], [429, 'Terlalu banyak percobaan'], [500, 'Server sedang bermasalah'], [503, 'Takar sedang diperbarui']];
    }
}
