<?php

namespace Tests\Feature;

use App\Support\Gudang;
use App\Support\Ringkasan;
use App\Support\Siklus;
use Tests\PakaiDataContoh;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/**
 * Data usaha tambahan: harga modal (untung kotor), pemilik dan tipe toko, titipan awal di toko, umur piutang.
 */
class DataUsahaTest extends TestCase
{
    use PakaiDataContoh, SegarkanDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->masukDenganDataContoh();
    }

    private function produk1(array $ubah = []): array
    {
        return [...['nama' => 'Keripik singkong balado', 'namaPendek' => 'Balado', 'ikon' => 'flame', 'hargaModal' => 6000, 'hargaSetor' => 9000, 'hargaJualSaran' => 12000, 'masaSimpanHari' => 60], ...$ubah];
    }

    public function test_untung_kotor_dari_harga_modal_tanpa_mengubah_angka_lama(): void
    {
        $this->get('/produk')->assertInertia(fn ($page) => $page->where('produk.0.hargaModal', 6000)->where('produk.3.hargaModal', 24000));

        $this->get('/beranda')->assertInertia(fn ($page) => $page
            // Angka yang sudah ada tidak bergeser.
            ->where('ringkasan.siapDitagih', 5038000)
            ->where('ringkasan.terjualPcs', 412)
            ->where('ringkasan.belumDibayar', 2140000)
            // Untung kotor = terjual × (harga setor − harga modal), dijumlah per produk.
            ->where('produk.0.untung', fn ($u) => $u === $page->toArray()['props']['produk'][0]['terjual'] * 3000)
            ->where('ringkasan.untung', array_sum(array_column($page->toArray()['props']['produk'], 'untung')))
            ->where('ringkasan.tanpaModal', []));
    }

    public function test_harga_modal_kosong_tidak_dianggap_nol(): void
    {
        $this->put('/produk/1', $this->produk1(['hargaModal' => '']))->assertSessionHasNoErrors();
        $this->get('/beranda')->assertInertia(fn ($page) => $page
            ->where('produk.0.untung', null)
            ->where('ringkasan.tanpaModal', ['Balado'])
            ->where('ringkasan.untung', array_sum(array_filter(array_column($page->toArray()['props']['produk'], 'untung')))));
        $this->post('/produk', [...$this->produk1(), 'nama' => 'Keripik pedas', 'namaPendek' => 'Pedas', 'hargaModal' => -5])->assertSessionHasErrors('hargaModal');
    }

    public function test_harga_modal_disalin_ke_tagihan_dan_tidak_bocor_ke_toko(): void
    {
        $this->get('/beranda');
        $this->put('/produk/1', $this->produk1(['hargaModal' => 7000]))->assertSessionHasNoErrors();

        // Tagihan November (sudah dikirim) tetap memakai harga modal saat dibuat.
        $tagihan = app(Gudang::class)->cariTagihan(1, '2026-11');
        $this->assertSame(6000, collect($tagihan['item'])->firstWhere('produkId', 1)['modal']);

        // Nota dan pesan WhatsApp untuk toko tidak memuat harga modal.
        $this->get('/persetujuan')->assertInertia(function ($page) {
            $toko = collect($page->toArray()['props']['toko'])->firstWhere('id', 1);
            $this->assertSame(['produkId', 'nama', 'ikon', 'qty', 'harga', 'subtotal'], array_keys($toko['tagihan']['item'][0]));
            $this->assertStringNotContainsStringIgnoringCase('modal', $toko['pesan']);

            return $page;
        });
    }

    public function test_pemilik_dan_tipe_toko_dipakai_di_pesan(): void
    {
        $this->get('/toko')->assertInertia(fn ($page) => $page
            ->where('toko.0.namaPemilik', 'Pak Dedi')
            ->where('toko.0.tipe', 'kantin')
            ->where('tipeToko.koperasi', 'Koperasi'));
        $this->get('/persetujuan')->assertInertia(fn ($page) => $page
            ->where('toko', fn ($t) => str_starts_with(collect($t)->firstWhere('id', 1)['pesan'], 'Halo Pak Dedi,') && str_contains(collect($t)->firstWhere('id', 1)['pesan'], 'Tagihan titipan Kantin SMPN 3, ')));

        // Pemilik boleh kosong: sapaan memakai nama toko. Tipe bawaan warung.
        $this->post('/toko', ['nama' => 'Warung Baru', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'wa' => '081234567890'])->assertSessionHasNoErrors();
        $baru = app(Gudang::class)->cariToko(16);
        $this->assertNull($baru['namaPemilik']);
        $this->assertSame('warung', $baru['tipe']);
        $this->assertSame('Warung Baru', Ringkasan::sapaan($baru));

        $this->post('/toko', ['nama' => 'Warung Lain', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'wa' => '081234567891', 'tipe' => 'pabrik'])->assertSessionHasErrors('tipe');
    }

    public function test_titipan_awal_menjadi_stok_awal_lalu_terkunci(): void
    {
        $this->post('/toko', ['nama' => 'Warung Baru', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'wa' => '081234567890', 'namaPemilik' => 'Bu Ani', 'saldoAwal' => [1 => 20, 2 => 0]])->assertSessionHasNoErrors();
        $g = app(Gudang::class);
        $this->assertSame(['periode' => '2026-12', 'item' => [1 => 20]], $g->cariToko(16)['saldoAwal']);

        $r = Siklus::rekapToko($g->semua(), 16, '2026-12');
        $this->assertSame('belum_lapor', $r['status']);
        $this->assertSame(20, $r['baris'][1]['stokAwal']);

        // Sisa 5 dari 20 = terjual 15, tagihan 15 × Rp 9.000.
        $this->post('/laporan/16', ['item' => [1 => ['sisa' => 5, 'retur' => 0]], 'sumber' => 'form'])->assertSessionHasNoErrors();
        $r = Siklus::rekapToko(app(Gudang::class)->semua(), 16, '2026-12');
        $this->assertSame(['siap', 15, 135000], [$r['status'], $r['baris'][1]['terjual'], $r['total']]);

        // Sudah ada laporan: titipan awal tidak bisa diubah lagi.
        $this->put('/toko/16', ['nama' => 'Warung Baru', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'wa' => '081234567890', 'saldoAwal' => [1 => 50]])->assertSessionHasNoErrors();
        $this->assertSame(20, app(Gudang::class)->cariToko(16)['saldoAwal']['item'][1]);
        $this->assertTrue(collect(app(Gudang::class)->riwayat())->contains(fn ($x) => collect($x['rincian'])->contains('label', 'Titipan awal di toko')));
    }

    public function test_usulan_kiriman_memakai_titipan_awal_sebagai_dasar(): void
    {
        // Laku 15 dari 20 (75%) tanpa kiriman: usulan Januari = 20 (jumlah tetap dari titipan awal), bukan 0.
        $this->post('/toko', ['nama' => 'Warung Baru', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'wa' => '081234567890', 'saldoAwal' => [1 => 20]])->assertSessionHasNoErrors();
        $this->post('/laporan/16', ['item' => [1 => ['sisa' => 5, 'retur' => 0]], 'sumber' => 'form'])->assertSessionHasNoErrors();
        $u = Siklus::rekomendasi(app(Gudang::class)->semua(), '2026-12')[16];
        $this->assertSame([20, 'naik'], [$u['baris'][0]['usul'], $u['baris'][0]['arah']]);
        $this->assertStringContainsString('titipan awal', $u['baris'][0]['alasan']);
        // Toko lama tidak terpengaruh: alasan tetap memakai kalimat biasa.
        $this->assertTrue(collect(Siklus::rekomendasi(app(Gudang::class)->semua(), '2026-12'))->except(16)->flatMap(fn ($t) => $t['baris'])->every(fn ($b) => ! str_contains($b['alasan'], 'titipan awal')));
    }

    public function test_titipan_awal_bulan_lalu_tidak_pindah_bulan(): void
    {
        $g = app(Gudang::class);
        $g->simpanToko(null, ['nama' => 'Warung Baru', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'wa' => '6281234567890', 'saldoAwal' => [1 => 20]]);
        $d = $g->semua();
        $d['toko'][16]['saldoAwal']['periode'] = '2026-11';
        $this->assertFalse(Gudang::bisaSaldoAwal($d, 16));
    }

    public function test_titipan_awal_tanpa_laporan_bulan_depan_data_kurang(): void
    {
        $this->post('/toko', ['nama' => 'Warung Baru', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'wa' => '081234567890', 'saldoAwal' => [3 => 6]])->assertSessionHasNoErrors();
        $this->assertSame('belum_lapor', Siklus::rekapToko(app(Gudang::class)->semua(), 16, '2026-12')['status']);
        // Dikirimi lagi di Januari tanpa laporan Desember: stok awal Januari tidak dianggap 0, toko ditahan.
        app(Gudang::class)->simpanKiriman(null, ['tokoId' => 16, 'tanggal' => '2027-01-05', 'status' => 'dikirim', 'item' => [['produkId' => 3, 'qty' => 4]]]);
        $r = Siklus::rekapToko(app(Gudang::class)->semua(), 16, '2027-01');
        $this->assertSame('data_kurang', $r['status']);
        $this->assertNull($r['baris'][3]['stokAwal']);
        $this->post('/toko', ['nama' => 'Warung Asing', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'wa' => '081234567892', 'saldoAwal' => [99 => 3]])->assertSessionHasErrors('saldoAwal');
    }

    public function test_umur_piutang_sama_dengan_belum_dibayar_di_beranda(): void
    {
        $this->get('/tagihan')->assertInertia(function ($page) {
            $u = $page->toArray()['props']['umur'];
            $this->assertSame(2140000, $u['total']);
            $this->assertSame($u['total'], array_sum(array_column($u['kelompok'], 'total')));
            $this->assertSame(['belum', 't30', 't60', 'lama'], array_column($u['kelompok'], 'kunci'));
            // November: 2 menunggu dibayar (belum jatuh tempo), 2 telat kurang dari 30 hari.
            $this->assertSame([2, 2, 0, 0], array_column($u['kelompok'], 'jumlah'));
            $this->assertSame(823000, $u['kelompok'][1]['total']);

            return $page;
        });
    }
}
