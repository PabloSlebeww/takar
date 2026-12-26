<?php

namespace Tests\Feature;

use App\Models\User;
use Tests\PakaiDataContoh;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/**
 * Papan Laporan sisa (§6.6): kartu "Menahan tagihan" dan rak sisa per produk.
 */
class LaporanSisaTest extends TestCase
{
    use PakaiDataContoh, SegarkanDatabase;

    /** Semua layar Takar butuh login. */
    protected function setUp(): void
    {
        parent::setUp();
        $this->masukDenganDataContoh();
    }

    public function test_rak_memuat_kolom_produk_dan_isi_per_toko(): void
    {
        $this->get('/laporan')->assertOk()->assertInertia(fn ($page) => $page
            ->component('Laporan/Index')
            ->has('produk', 6)
            ->where('produk.0.namaPendek', 'Balado')
            ->where('tutup', ['tanggal' => '31 Des', 'hari' => 3])
            // Kantin SMPN 3: 45 dari 64 pcs terjual, sisa per produk ikut terkirim.
            ->where('toko', fn ($t) => ($x = collect($t)->firstWhere('nama', 'Kantin SMPN 3'))
                && $x['persen'] === 70
                && count($x['item']) === 6
                && $x['item'][0] === ['produkId' => 1, 'stok' => 17, 'sisa' => 3, 'retur' => 0, 'terjual' => 14]));
    }

    public function test_toko_janggal_menandai_produk_yang_lebih_dari_stok(): void
    {
        $this->get('/laporan')->assertInertia(fn ($page) => $page
            ->where('toko', function ($t) {
                $x = collect($t)->firstWhere('nama', 'Kedai Mang Ujang');

                return $x['status'] === 'janggal'
                    && $x['persen'] === null
                    && $x['lebih'] === 7
                    && collect($x['item'])->filter(fn ($i) => $i['terjual'] < 0)->pluck('produkId')->all() === [3, 5, 6];
            }));
    }

    public function test_toko_belum_lapor_tanpa_angka_sisa(): void
    {
        $this->get('/laporan')->assertInertia(fn ($page) => $page
            ->where('toko', function ($t) {
                $x = collect($t)->firstWhere('nama', 'Warung Bu Sari');

                return $x['status'] === 'belum_lapor'
                    && $x['persen'] === null
                    && collect($x['item'])->every(fn ($i) => $i['sisa'] === null)
                    && $x['pengingat'] !== null;
            }));
    }

    public function test_simpan_dengan_produk_habis_lalu_kembali_menyorot_toko(): void
    {
        // Sisa 0 untuk semua produk (habis terjual) harus diterima dan dihitung penuh.
        $item = [];
        $this->get('/laporan/3')->assertInertia(function ($page) use (&$item) {
            foreach ($page->toArray()['props']['baris'] as $b) {
                $item[$b['produkId']] = ['sisa' => 0, 'retur' => 0];
            }

            return $page;
        });
        $this->post('/laporan/3', ['item' => $item, 'sumber' => 'form'])->assertRedirect('/laporan?sorot=3');
        $this->get('/laporan?sorot=3')->assertInertia(fn ($page) => $page
            ->where('sorot', 3)
            ->where('toko', fn ($t) => ($x = collect($t)->firstWhere('id', 3)) && $x['status'] === 'siap' && $x['persen'] === 100));
    }
}
