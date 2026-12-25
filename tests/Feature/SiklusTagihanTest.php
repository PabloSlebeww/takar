<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Siklus bulanan (tahap frontend, data di sesi): laporan sisa → agen → persetujuan → tagihan,
 * plus kiriman berikutnya, riwayat, dan pengaturan. Angka kontrol mengikuti docs/DATA-DUMMY.md.
 */
class SiklusTagihanTest extends TestCase
{
    use RefreshDatabase;

    public function test_semua_halaman_siklus_terbuka(): void
    {
        foreach (['/laporan', '/laporan/3', '/persetujuan', '/tagihan', '/agen', '/agen/24', '/agen/21', '/agen/23', '/kiriman/berikutnya', '/riwayat', '/pengaturan'] as $url) {
            $this->get($url)->assertOk();
        }
    }

    public function test_laporan_sisa_dua_toko_belum_lapor(): void
    {
        $this->get('/laporan')->assertInertia(fn ($page) => $page
            ->component('Laporan/Index')
            ->where('toko', fn ($t) => collect($t)->where('status', 'belum_lapor')->count() === 2));
    }

    public function test_persetujuan_dua_belas_draf(): void
    {
        $this->get('/persetujuan')->assertInertia(fn ($page) => $page
            ->component('Persetujuan/Index')
            ->where('toko', fn ($t) => collect($t)->filter(fn ($x) => ($x['tagihan']['status'] ?? null) === 'draft')->count() === 12)
            ->where('toko', fn ($t) => collect($t)->sum(fn ($x) => ($x['tagihan']['status'] ?? null) === 'draft' ? $x['tagihan']['total'] : 0) === 5038000));
    }

    public function test_setujui_lalu_tolak(): void
    {
        $this->post('/persetujuan/setujui', ['toko' => [1, 2]])->assertRedirect()->assertSessionHas('toast');
        $this->post('/persetujuan/5/tolak', ['alasan' => 'Jumlah belum cocok'])->assertRedirect();
        $this->get('/persetujuan')->assertInertia(fn ($page) => $page
            ->where('toko', fn ($t) => collect($t)->firstWhere('id', 1)['tagihan']['status'] === 'approved'
                && collect($t)->firstWhere('id', 5)['tagihan']['status'] === 'rejected'
                && collect($t)->firstWhere('id', 5)['tagihan']['alasanTolak'] === 'Jumlah belum cocok'));
    }

    public function test_tagihan_november_dua_telat(): void
    {
        $this->get('/tagihan?periode=2026-11')->assertInertia(fn ($page) => $page
            ->component('Tagihan/Index')
            ->where('periode.kode', '2026-11')
            ->where('tagihan', fn ($t) => collect($t)->where('keadaan', 'telat')->count() === 2
                && collect($t)->sum('total') === 6030000
                && collect($t)->where('keadaan', 'lunas')->sum('total') === 3890000));
    }

    public function test_tandai_lunas_lalu_batalkan(): void
    {
        $telat = null;
        $this->get('/tagihan?periode=2026-11')->assertInertia(function ($page) use (&$telat) {
            $telat = collect($page->toArray()['props']['tagihan'])->firstWhere('keadaan', 'telat')['id'];
        });
        $this->post("/tagihan/{$telat}/2026-11/lunas")->assertRedirect();
        $this->get('/tagihan?periode=2026-11')->assertInertia(fn ($page) => $page
            ->where('tagihan', fn ($t) => collect($t)->firstWhere('id', $telat)['keadaan'] === 'lunas'));
        $this->post("/tagihan/{$telat}/2026-11/batal-lunas")->assertRedirect();
        $this->get('/tagihan?periode=2026-11')->assertInertia(fn ($page) => $page
            ->where('tagihan', fn ($t) => collect($t)->firstWhere('id', $telat)['keadaan'] === 'telat'));
    }

    public function test_agen_menjalankan_perintah_dan_detailnya(): void
    {
        $r = $this->post('/agen', ['instruksi' => 'Berapa yang harus dikirim ke tiap toko bulan Januari?']);
        $r->assertRedirect('/agen/25');
        $this->get('/agen/25')->assertInertia(fn ($page) => $page
            ->component('Agen/Show')
            ->where('tugas.jenis', 'rekomendasi')
            ->where('tugas.status', 'jalan')
            ->has('toko', 15));
        // Satu tugas berjalan pada satu waktu.
        $this->post('/agen', ['instruksi' => 'Rekap dan tagih semua toko bulan Desember'])->assertRedirect('/agen/25');
        $this->post('/agen/25/lewati')->assertRedirect();
        $this->get('/agen/25')->assertInertia(fn ($page) => $page->where('tugas.status', 'selesai'));
    }

    public function test_agen_menolak_perintah_kosong(): void
    {
        $this->post('/agen', ['instruksi' => '  '])->assertSessionHasErrors('instruksi');
    }

    public function test_detail_tugas_desember_pulau_dan_serah_terima(): void
    {
        $this->get('/agen/24')->assertInertia(fn ($page) => $page
            ->where('serah.draf', 12)
            ->where('serah.total', 5038000)
            ->where('toko', fn ($t) => collect($t)->where('lane', 1)->count() === 12
                && collect($t)->where('lane', 2)->count() === 1
                && collect($t)->where('lane', 3)->count() === 2));
    }

    public function test_kiriman_berikutnya_jadikan_draf(): void
    {
        $this->get('/kiriman/berikutnya')->assertInertia(fn ($page) => $page
            ->component('Rekomendasi/Index')
            ->where('periode.tujuan', 'Januari')
            ->where('toko', fn ($t) => collect($t)->where('berhenti', true)->count() === 1));
        $this->post('/kiriman/berikutnya', ['toko' => [1 => [['produkId' => 1, 'qty' => 20], ['produkId' => 2, 'qty' => 0]]]])
            ->assertRedirect()->assertSessionHas('toast', 'Draf kiriman Januari dibuat: 1 toko, 20 pcs');
        // Data awal sudah punya 2 draf Januari; toko 1 menambah satu.
        $this->get('/kiriman/berikutnya')->assertInertia(fn ($page) => $page
            ->where('drafAda', 3)
            ->where('toko', fn ($t) => collect($t)->firstWhere('id', 1)['draf'] !== null));
    }

    public function test_pengaturan_validasi_dan_simpan(): void
    {
        $this->put('/pengaturan', ['nama' => 'Bu Rina', 'usaha' => 'Keripik & Kue Rina', 'wa' => '0812 0000 0999', 'tempoHari' => 14, 'pesanTagihan' => 'Halo {toko}, tagihan {periode}.'])
            ->assertSessionHasErrors('pesanTagihan');
        $this->put('/pengaturan', ['nama' => 'Bu Rina', 'usaha' => 'Keripik & Kue Rina', 'wa' => '0812 0000 0999', 'tempoHari' => 14, 'pesanTagihan' => 'Halo {toko}, total {total} {asal}.'])
            ->assertSessionHasErrors('pesanTagihan');
        $this->put('/pengaturan', ['nama' => 'Bu Rina', 'usaha' => 'Keripik & Kue Rina', 'wa' => '0812 0000 0999', 'tempoHari' => 14, 'pesanTagihan' => 'Halo {toko}, total {total}, jatuh tempo {jatuh_tempo}.'])
            ->assertSessionHasNoErrors()->assertSessionHas('toast', 'Pengaturan tersimpan');
        $this->get('/pengaturan')->assertInertia(fn ($page) => $page->where('pengaturan.tempoHari', 14)->where('pengaturan.wa', '6281200000999'));
        $this->get('/riwayat')->assertInertia(fn ($page) => $page
            ->where('riwayat.0.aksi', 'pengaturan.ubah')
            ->where('riwayat.0.rincian', fn ($r) => collect($r)->pluck('label')->contains('Jatuh tempo (hari)')));
    }
    public function test_toko_berhenti_menghapus_draf_lama(): void
    {
        $henti = null;
        $this->get('/kiriman/berikutnya')->assertInertia(function ($page) use (&$henti) {
            $henti = collect($page->toArray()['props']['toko'])->firstWhere('berhenti', true);
        });
        $produk = $henti['baris'][0]['produkId'];
        $this->post('/kiriman/berikutnya', ['toko' => [$henti['id'] => [['produkId' => $produk, 'qty' => 9]]]])->assertRedirect();
        $this->get('/kiriman/berikutnya')->assertInertia(fn ($page) => $page
            ->where('toko', fn ($t) => collect($t)->firstWhere('id', $henti['id'])['draf']['item'][$produk] === 9));

        // Ibu setuju berhenti titip: semua 0, draf lama ikut hilang.
        $this->post('/kiriman/berikutnya', ['toko' => [$henti['id'] => [['produkId' => $produk, 'qty' => 0]]]])
            ->assertSessionHas('toast', '1 draf kiriman Januari dihapus');
        $this->get('/kiriman/berikutnya')->assertInertia(fn ($page) => $page
            ->where('drafAda', 2)
            ->where('toko', fn ($t) => collect($t)->firstWhere('id', $henti['id'])['draf'] === null));
    }

    public function test_rekap_ulang_tidak_mengembalikan_status_tagihan(): void
    {
        $this->post('/persetujuan/setujui', ['toko' => [1, 2]])->assertRedirect();
        $this->post('/tagihan/1/2026-12/kirim')->assertRedirect();
        $this->post('/tagihan/1/2026-12/lunas')->assertRedirect();

        $this->post('/agen', ['instruksi' => 'Rekap dan tagih semua toko bulan Desember'])->assertRedirect('/agen/25');
        $this->post('/agen/25/lewati')->assertRedirect();

        $this->get('/persetujuan')->assertInertia(fn ($page) => $page
            ->where('toko', fn ($t) => collect($t)->firstWhere('id', 1)['tagihan']['status'] === 'paid'
                && collect($t)->firstWhere('id', 2)['tagihan']['status'] === 'approved'
                && collect($t)->filter(fn ($x) => ($x['tagihan']['status'] ?? null) === 'draft')->count() === 10));
    }
}
