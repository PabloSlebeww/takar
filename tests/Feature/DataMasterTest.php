<?php

namespace Tests\Feature;

use Tests\PakaiDataContoh;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Paket A: Produk, Toko, Kiriman (tahap frontend, data di sesi lewat Gudang). */
class DataMasterTest extends TestCase
{
    use PakaiDataContoh, SegarkanDatabase;

    /** Semua layar Takar butuh login. */
    protected function setUp(): void
    {
        parent::setUp();
        $this->masukDenganDataContoh();
    }

    // ─── Produk ────────────────────────────────────────────────────────

    public function test_produk_memuat_data_contoh(): void
    {
        $this->get('/produk')->assertOk()->assertInertia(fn ($page) => $page
            ->component('Produk/Index')
            ->has('produk', 6)
            ->where('produk.0.nama', 'Keripik singkong balado')
            ->where('produk.0.hargaSetor', 9000)
            ->where('produk.0.terjualBulanIni', 121)
            ->where('produk.5.hargaJualSaran', null)
            ->where('aplikasi.toko', fn ($t) => count($t) === 15));
    }

    public function test_tambah_produk_lalu_muncul_di_daftar(): void
    {
        $this->post('/produk', [
            'nama' => '  Keripik pisang cokelat ', 'namaPendek' => 'Pisang', 'ikon' => 'citrus',
            'hargaSetor' => 10000, 'hargaJualSaran' => '', 'masaSimpanHari' => 45,
        ])->assertRedirect()->assertSessionHas('toast', 'Keripik pisang cokelat ditambahkan.');

        $this->get('/produk')->assertInertia(fn ($page) => $page
            ->has('produk', 7)
            ->where('produk.6.nama', 'Keripik pisang cokelat')
            ->where('produk.6.hargaJualSaran', null)
            ->where('produk.6.pcsBulanIni', 0));
    }

    public function test_validasi_produk(): void
    {
        $this->post('/produk', ['nama' => '', 'namaPendek' => 'Nama yang terlalu panjang', 'ikon' => 'roket', 'hargaSetor' => 50, 'hargaJualSaran' => 20, 'masaSimpanHari' => 0])
            ->assertSessionHasErrors(['nama', 'namaPendek', 'ikon', 'hargaSetor', 'hargaJualSaran', 'masaSimpanHari']);

        // Nama kembar dengan produk aktif ditolak, ubah produknya sendiri boleh.
        $this->post('/produk', ['nama' => 'keripik singkong BALADO', 'namaPendek' => 'X', 'ikon' => 'flame', 'hargaSetor' => 9000, 'masaSimpanHari' => 60])
            ->assertSessionHasErrors(['nama' => 'Sudah ada produk dengan nama ini.']);
        $this->put('/produk/1', ['nama' => 'Keripik singkong balado', 'namaPendek' => 'Balado', 'ikon' => 'flame', 'hargaSetor' => 9500, 'masaSimpanHari' => 60])
            ->assertSessionHasNoErrors();
    }

    public function test_arsip_dan_pulihkan_produk(): void
    {
        $this->post('/produk/3/arsip')->assertSessionHas('toast', 'Nastar toples kecil diarsipkan.');
        $this->get('/produk')->assertInertia(fn ($page) => $page->whereNot('produk.2.diarsipkan', null));
        // Produk diarsipkan tidak bisa dipilih di kiriman baru.
        $this->get('/kiriman/baru')->assertInertia(fn ($page) => $page->has('produk', 5));
        $this->post('/produk/3/pulihkan');
        $this->get('/produk')->assertInertia(fn ($page) => $page->where('produk.2.diarsipkan', null));
    }

    // ─── Toko ──────────────────────────────────────────────────────────

    public function test_toko_memuat_data_contoh(): void
    {
        $this->get('/toko')->assertOk()->assertInertia(fn ($page) => $page
            ->component('Toko/Index')
            ->has('toko', 15)
            ->where('toko.0.wa', '6281200000100')
            ->where('toko.6.lat', null)
            ->where('toko.0.kirimanTerakhir.tanggal', '2026-12-01')
            ->where('jumlahProduk', 6));
    }

    public function test_nomor_wa_disimpan_dengan_awalan_62(): void
    {
        $this->post('/toko', ['nama' => 'Warung Baru', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'wa' => '0812-3456 7890', 'lat' => '-6.88', 'lng' => '107.61'])
            ->assertSessionHasNoErrors();
        $this->get('/toko')->assertInertia(fn ($page) => $page
            ->has('toko', 16)
            ->where('toko.15.wa', '6281234567890')
            ->where('toko.15.statusLaporan', 'baru')
            ->where('toko.15.kirimanTerakhir', null));
    }

    public function test_validasi_toko(): void
    {
        $this->post('/toko', ['nama' => '', 'area' => '', 'wa' => '12345', 'lat' => '-6.9'])
            ->assertSessionHasErrors(['nama', 'area', 'alamat', 'wa', 'lng']);
        $this->post('/toko', ['nama' => 'Warung Bu Sari', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'wa' => '081234567890'])
            ->assertSessionHasErrors('nama');
    }

    public function test_tautan_maps_hanya_alamat_google_maps(): void
    {
        $isi = ['nama' => 'Warung Baru', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'wa' => '081234567890'];
        foreach (['javascript:alert(1)', 'http://maps.app.goo.gl/abc', 'https://jahat.com/maps.app.goo.gl/abc', 'https://google.com.jahat.com/maps/x', 'https://maps.app.goo.gl@jahat.com/x', "https://maps.app.goo.gl/a\njavascript:x", 'https://www.google.com/url?q=https://jahat.com'] as $buruk) {
            $this->post('/toko', [...$isi, 'tautanMaps' => $buruk])->assertSessionHasErrors('tautanMaps');
        }
        foreach (['https://maps.app.goo.gl/abc', 'https://goo.gl/maps/abc', 'https://maps.google.com/?cid=12', 'https://www.google.com/maps/place/Warung', 'https://www.google.co.id/maps?cid=1'] as $n => $baik) {
            $this->post('/toko', [...$isi, 'nama' => "Warung {$n}", 'tautanMaps' => $baik])->assertSessionHasNoErrors();
        }
    }

    public function test_lokasi_toko_sampai_ke_kiriman_dan_bisa_dikosongkan(): void
    {
        $isi = ['nama' => 'Warung Bu Sari', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'wa' => '081234567890'];
        $this->put('/toko/3', [...$isi, 'tautanMaps' => 'https://maps.app.goo.gl/abc'])->assertSessionHasNoErrors();
        $this->post('/kiriman', ['tokoId' => 3, 'tanggal' => '2026-12-28', 'status' => 'draf', 'item' => [['produkId' => 1, 'qty' => 5]]])->assertSessionHasNoErrors();
        $props = $this->get('/kiriman')->assertOk()->viewData('page')['props'];
        $sari = collect($props['kiriman'])->first(fn ($k) => $k['toko']['id'] === 3);
        $this->assertSame('https://maps.app.goo.gl/abc', $sari['toko']['tautanMaps']);
        $this->assertNull($sari['toko']['lat']);

        $this->put('/toko/3', $isi)->assertSessionHasNoErrors();
        $this->get('/toko')->assertInertia(fn ($page) => $page->where('toko.2.id', 3)->where('toko.2.tautanMaps', null));
    }

    public function test_toko_berhenti_tidak_bisa_dipilih_di_kiriman(): void
    {
        $this->post('/toko/3/arsip')->assertSessionHas('toast', 'Warung Bu Sari tidak dititipi lagi.');
        $this->get('/kiriman/baru')->assertInertia(fn ($page) => $page->has('toko', 14));
        $this->post('/kiriman', ['tokoId' => 3, 'tanggal' => '2026-12-28', 'status' => 'draf', 'item' => [['produkId' => 1, 'qty' => 5]]])
            ->assertSessionHasErrors('tokoId');
    }

    // ─── Kiriman ───────────────────────────────────────────────────────

    public function test_kiriman_memuat_data_contoh(): void
    {
        $this->get('/kiriman')->assertOk()->assertInertia(fn ($page) => $page
            ->component('Kiriman/Index')
            ->has('kiriman', 47)
            ->where('kiriman.0.status', 'draf')
            ->where('kiriman.0.periode', '2027-01')
            ->where('kiriman.0.kode', 'KRM-2701-002')
            ->where('bulanIni', '2026-12')
            ->where('siap', ['toko' => 15, 'produk' => 6]));
    }

    public function test_nomor_surat_jalan_tetap_walau_tanggal_diubah(): void
    {
        $draf = fn ($id) => collect($this->get('/kiriman')->viewData('page')['props']['kiriman'])->firstWhere('id', $id);
        $this->assertSame('KRM-2701-001', $draf(46)['kode']);
        $this->assertSame('KRM-2701-002', $draf(47)['kode']);

        $this->put('/kiriman/46', ['tokoId' => 7, 'tanggal' => '2026-12-28', 'status' => 'draf', 'item' => [['produkId' => 1, 'qty' => 4]]]);
        $this->assertSame('KRM-2701-001', $draf(46)['kode']);
        $this->assertSame('KRM-2701-002', $draf(47)['kode']);

        $this->delete('/kiriman/47');
        $this->post('/kiriman', ['tokoId' => 5, 'tanggal' => '2026-12-28', 'status' => 'draf', 'item' => [['produkId' => 1, 'qty' => 2]]]);
        $this->assertSame('KRM-2612-016', $draf(48)['kode']);
    }

    public function test_desember_sama_dengan_beranda(): void
    {
        // 12 toko yang sudah lapor: kiriman Desember = terjual + sisa = 653 pcs (sama dengan sampel).
        $siap = [1, 2, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15];
        $this->get('/kiriman')->assertInertia(fn ($page) => $page->where('kiriman', function ($k) use ($siap) {
            $des = collect($k)->filter(fn ($x) => $x['periode'] === '2026-12' && in_array($x['tokoId'], $siap, true));

            return $des->sum('totalPcs') === 653 && $des->count() === 12;
        }));
    }

    public function test_catat_kiriman_draf_lalu_tandai_dikirim(): void
    {
        $this->post('/kiriman', [
            'tokoId' => 3, 'tanggal' => '2026-12-28', 'status' => 'draf',
            'item' => [['produkId' => 1, 'qty' => 3], ['produkId' => 3, 'qty' => 12], ['produkId' => 2, 'qty' => 0]],
        ])->assertRedirect('/kiriman?lihat=48')->assertSessionHas('toast', 'Draf kiriman ke Warung Bu Sari tersimpan.');

        $this->get('/kiriman')->assertInertia(fn ($page) => $page
            ->where('kiriman', fn ($k) => collect($k)->firstWhere('id', 48)['totalPcs'] === 15
                && collect($k)->firstWhere('id', 48)['nilai'] === 411000
                && count(collect($k)->firstWhere('id', 48)['item']) === 2));

        $this->post('/kiriman/48/kirim')->assertSessionHas('toast', 'Kiriman ditandai dikirim.');
        // Yang sudah dikirim tidak bisa diubah atau dihapus.
        $this->get('/kiriman/48/ubah')->assertRedirect('/kiriman');
        $this->put('/kiriman/48', ['tokoId' => 3, 'tanggal' => '2026-12-28', 'status' => 'draf', 'item' => [['produkId' => 1, 'qty' => 1]]])->assertStatus(409);
        $this->delete('/kiriman/48')->assertStatus(409);
    }

    public function test_validasi_kiriman(): void
    {
        $this->post('/kiriman', ['tokoId' => null, 'tanggal' => 'kemarin', 'status' => 'x', 'item' => [['produkId' => 1, 'qty' => 0]]])
            ->assertSessionHasErrors(['tokoId', 'tanggal', 'status', 'item']);
        // Dikirim di masa depan ditolak; sebagai draf boleh.
        $this->post('/kiriman', ['tokoId' => 1, 'tanggal' => '2027-01-04', 'status' => 'dikirim', 'item' => [['produkId' => 1, 'qty' => 2]]])
            ->assertSessionHasErrors('tanggal');
        $this->post('/kiriman/46/kirim')->assertSessionHasErrors('tanggal');
        // Produk yang sama dua kali.
        $this->post('/kiriman', ['tokoId' => 1, 'tanggal' => '2026-12-28', 'status' => 'draf', 'item' => [['produkId' => 1, 'qty' => 2], ['produkId' => 1, 'qty' => 3]]])
            ->assertSessionHasErrors('item.0.produkId');
    }

    public function test_hapus_draf_dan_salin_kiriman(): void
    {
        $this->delete('/kiriman/47')->assertRedirect('/kiriman')->assertSessionHas('toast', 'Draf kiriman dihapus.');
        $this->get('/kiriman')->assertInertia(fn ($page) => $page->has('kiriman', 46));

        $this->get('/kiriman/baru?salin=1')->assertInertia(fn ($page) => $page
            ->component('Kiriman/Form')
            ->where('awal.tokoId', 1)
            ->where('kiriman', null));
        $this->get('/kiriman/baru?toko=5')->assertInertia(fn ($page) => $page->where('awal.tokoId', 5));
    }

    // ─── Laku dan tagihan di Produk dan Toko ───────────────────────────

    public function test_persen_laku_produk_sama_dengan_beranda(): void
    {
        $beranda = [];
        $this->get('/beranda')->assertInertia(function ($page) use (&$beranda) {
            foreach ($page->toArray()['props']['produk'] as $p) {
                $beranda[$p['id']] = $p['persenLaku'];
            }

            return $page;
        });
        $this->assertNotEmpty($beranda);
        $this->get('/produk')->assertInertia(function ($page) use ($beranda) {
            foreach ($page->toArray()['props']['produk'] as $p) {
                $this->assertSame($beranda[$p['id']], $p['laku']['persen'], $p['nama']);
                $this->assertCount(3, $p['laku']['bulan']);
            }
            // Tiga toko belum lapor / ditahan tidak dihitung, tidak muncul sebagai 0%.
            $this->assertCount(12, $page->toArray()['props']['produk'][0]['laku']['perToko']);
            $this->assertCount(3, $page->toArray()['props']['produk'][0]['laku']['belum']);

            return $page;
        });
    }

    public function test_toko_belum_lapor_dan_janggal_tanpa_persen(): void
    {
        $this->get('/toko')->assertInertia(fn ($page) => $page
            ->where('toko.2.nama', 'Warung Bu Sari')
            ->where('toko.2.laku.persen', null)
            ->where('toko.2.laku.status', 'belum_lapor')
            ->where('toko.3.laku.persen', null)
            ->where('toko.3.laku.status', 'janggal')
            ->where('toko.0.laku.persen', 70)
            ->where('toko.11.laku.persen', 11));
    }

    public function test_keadaan_bayar_toko_sama_dengan_badge_tagihan(): void
    {
        $this->get('/toko')->assertInertia(fn ($page) => $page
            ->where('toko', fn ($t) => collect($t)->where('bayar.keadaan', 'telat')->count() === 2
                && collect($t)->where('bayar.keadaan', 'tunggu')->count() === 2)
            ->where('aplikasi.badge.tagihan', 2)
            ->where('toko.8.bayar.keadaan', 'telat')
            ->where('toko.8.bayar.telatHari', 18)
            ->where('toko.8.bayar.totalTerbuka', 486000));

        // Ditandai lunas: chip toko ikut berubah.
        $this->post('/tagihan/9/2026-11/lunas')->assertRedirect();
        $this->get('/toko')->assertInertia(fn ($page) => $page
            ->where('toko.8.bayar.keadaan', 'lunas')
            ->where('toko.8.bayar.totalTerbuka', 0));
    }

    public function test_toko_dan_produk_baru_belum_punya_angka(): void
    {
        $this->post('/toko', ['nama' => 'Warung Baru', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'wa' => '081234567890'])->assertSessionHasNoErrors();
        $this->post('/produk', ['nama' => 'Keripik pisang', 'namaPendek' => 'Pisang', 'ikon' => 'citrus', 'hargaSetor' => 10000, 'masaSimpanHari' => 45])->assertSessionHasNoErrors();

        $this->get('/toko')->assertOk()->assertInertia(fn ($page) => $page
            ->where('toko.15.laku.persen', null)
            ->where('toko.15.laku.status', 'kosong')
            ->where('toko.15.bayar.keadaan', null)
            ->where('toko.15.kirimanDaftar', []));
        $this->get('/produk')->assertOk()->assertInertia(fn ($page) => $page
            ->where('produk.6.laku.persen', null)
            ->where('produk.6.laku.stok', 0)
            ->where('produk.6.laku.perToko', []));
    }
}
