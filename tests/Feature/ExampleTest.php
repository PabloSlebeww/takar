<?php

namespace Tests\Feature;

use App\Models\User;
use Tests\PakaiDataContoh;
use Tests\SegarkanDatabase;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    use PakaiDataContoh, SegarkanDatabase;

    /** Semua layar Takar butuh login. */
    protected function setUp(): void
    {
        parent::setUp();
        $this->masukDenganDataContoh();
    }

    public function test_halaman_utama_mengarah_ke_beranda(): void
    {
        $this->get('/')->assertRedirect('/beranda');
    }

    public function test_beranda_memuat_ringkasan_contoh(): void
    {
        $this->get('/beranda')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard/Index')
                ->where('ringkasan.siapDitagih', 5038000)
                ->where('ringkasan.terjualPcs', 412)
                ->where('ringkasan.belumDibayar', 2140000)
                ->where('ringkasan.tagihanTelat', 2)
                ->where('titipan.persenTerjual', 63)
                ->has('toko', 15)
                ->has('tugas', 4)
                ->where('tugas.3.toko.nama', 'Koperasi Karyawan Sinar')
                ->where('aplikasi.badge.persetujuan', 12)
            );
    }
}
