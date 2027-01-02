<?php

namespace Tests\Feature;

use App\Support\AgenTakar;
use App\Support\Gudang;
use App\Support\Siklus;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\PakaiDataContoh;
use Tests\PalsuAgen;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/**
 * Siklus bulanan (tahap frontend, data di sesi): laporan sisa → agen → persetujuan → tagihan,
 * plus kiriman berikutnya, riwayat, dan pengaturan. Angka kontrol mengikuti ContohData.
 */
class SiklusTagihanTest extends TestCase
{
    use PakaiDataContoh, PalsuAgen, SegarkanDatabase;

    /** Semua layar Takar butuh login. */
    protected function setUp(): void
    {
        parent::setUp();
        $this->masukDenganDataContoh();
    }

    public function test_semua_halaman_siklus_terbuka(): void
    {
        foreach (['/laporan', '/laporan/3', '/persetujuan', '/tagihan', '/agen', '/agen/24', '/agen/21', '/agen/23', '/kiriman/berikutnya', '/riwayat', '/pengaturan'] as $url) {
            $this->get($url)->assertOk();
        }
    }

    public function test_kartu_agen_beranda_menyebut_toko_yang_menunggu(): void
    {
        // Urutan sama dengan daftar Persetujuan: toko pertama yang menunggu = yang dibuka pertama.
        $daftar = fn () => $this->get('/persetujuan')->viewData('page')['props']['toko'];
        $antre = array_values(array_filter($daftar(), fn ($t) => $t['status'] === 'siap'));
        $this->get('/beranda')->assertInertia(fn ($page) => $page
            ->where('agen.menunggu', 12)
            ->where('ringkasan.tokoMenunggu', 12)
            ->where('ringkasan.menungguRupiah', 5038000)
            ->where('ringkasan.telatRupiah', 823000)
            ->where('agen.antre', fn ($a) => count($a) === 3 && $a[0]['id'] === $antre[0]['id'] && $a[0]['nama'] === $antre[0]['nama']));

        // Sesudah toko pertama disetujui, kartu menyebut toko berikutnya.
        $this->post('/persetujuan/setujui', ['toko' => [$antre[0]['id']]])->assertRedirect();
        $this->get('/beranda')->assertInertia(fn ($page) => $page
            ->where('agen.menunggu', 11)
            ->where('agen.antre.0.id', $antre[1]['id'])
            // Kepala Beranda hanya menghitung yang masih menunggu persetujuan; total tagihan bulan ini tidak berubah.
            ->where('ringkasan.tokoMenunggu', 11)
            ->where('ringkasan.menungguRupiah', 5038000 - $antre[0]['tagihan']['total'])
            ->where('ringkasan.siapDitagih', 5038000));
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

    public function test_kaleng_dibuka_di_november_dan_yang_baru_lunas_ditandai(): void
    {
        // Periode awal = bulan yang masih punya uang belum masuk (bukan Desember yang masih draf).
        $this->get('/tagihan')->assertInertia(fn ($page) => $page
            ->where('periode.kode', '2026-11')
            ->where('periode.telat', 2)
            ->where('periode.terbuka', 2140000)
            ->where('tagihan', fn ($t) => collect($t)->where('baruLunas', true)->isEmpty()));
        // Yang ditandai lunas hari ini diberi baruLunas: kaleng menaruhnya di atas tumpukan lunas tanpa mengacak yang lama.
        $this->post('/tagihan/9/2026-11/lunas')->assertRedirect('/tagihan?periode=2026-11');
        $this->get('/tagihan?periode=2026-11')->assertInertia(fn ($page) => $page
            ->where('tagihan', fn ($t) => collect($t)->where('baruLunas', true)->pluck('id')->all() === [9]
                && collect($t)->where('keadaan', 'lunas')->sum('total') === 4376000));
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
        $this->palsuAgen(self::jalurUsulan('2026-12', '2027-01', 'Kiriman Januari sebaiknya 790 pcs.'));
        $r = $this->post('/agen', ['instruksi' => 'Berapa yang harus dikirim ke tiap toko bulan Januari?']);
        $r->assertRedirect('/agen/25');
        $this->get('/agen/25')->assertInertia(fn ($page) => $page
            ->component('Agen/Show')
            ->where('tugas.jenis', 'rekomendasi')
            ->where('tugas.status', 'selesai')
            ->where('tugas.hasil', 'Kiriman Januari sebaiknya 790 pcs.')
            ->has('tugas.langkah', 4)
            ->has('toko', 15));
    }

    /** Kalimat di kartu Agen mengikuti tagihan yang masih menunggu, sama dengan total di sebelahnya. */
    public function test_kalimat_kartu_agen_mengikuti_tagihan_yang_menunggu(): void
    {
        $kartu = fn () => collect($this->get('/agen')->viewData('page')['props']['tugas'])->firstWhere('id', 24);
        $this->assertSame(12, $kartu()['draf']);
        $this->assertStringStartsWith('12 tagihan Desember siap ', $kartu()['hasil']);

        $this->post('/persetujuan/setujui', ['toko' => [1]])->assertRedirect();
        $this->assertSame(11, $kartu()['draf']);
        $this->assertStringStartsWith('11 dari 12 tagihan Desember masih menunggu keputusan ', $kartu()['hasil']);
        $this->assertStringContainsString('Kedai Mang Ujang saya tahan', $kartu()['hasil']);
        $this->get('/agen/24')->assertInertia(fn ($page) => $page->where('tugas.hasil', $kartu()['hasil']));

        $this->assertSame('Kiriman Januari sebaiknya 790 pcs.', AgenTakar::hasilKini('Kiriman Januari sebaiknya 790 pcs.', 0));
        $this->assertNull(AgenTakar::hasilKini(null, 0));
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

    /** Draf usulan yang dibuat saat bulannya sudah berjalan bertanggal hari itu, bukan tanggal 1 yang sudah lewat. */
    public function test_draf_usulan_tidak_langsung_lewat_tanggal(): void
    {
        $bulan = $this->get('/kiriman/berikutnya')->viewData('page')['props']['periode']['kode'];
        foreach (['-01' => '-01', '-15' => '-15'] as $hari => $harap) {
            $this->travelTo(Carbon::parse($bulan.$hari.' 09:00', 'Asia/Jakarta'));
            $toko = $hari === '-01' ? 1 : 2;
            $this->post('/kiriman/berikutnya', ['toko' => [$toko => [['produkId' => 1, 'qty' => 5]]]])->assertRedirect();
            $draf = collect(Gudang::akunMasuk()->kiriman())->first(fn ($k) => $k['tokoId'] === $toko && $k['status'] === 'draf' && str_starts_with($k['tanggal'], $bulan));
            $this->assertSame($bulan.$harap, $draf['tanggal']);
        }
    }

    /** Satu produk janggal di toko yang produk lainnya laku banyak: kelebihannya dihitung dari produk itu saja, tidak pernah minus. */
    public function test_selisih_janggal_dihitung_dari_produk_yang_salah(): void
    {
        $d = [
            'produk' => [['id' => 1, 'hargaSetor' => 9000], ['id' => 2, 'hargaSetor' => 8000]],
            'toko' => [1 => ['saldoAwal' => null]],
            'kiriman' => [['tokoId' => 1, 'status' => 'dikirim', 'tanggal' => '2026-11-02', 'item' => [['produkId' => 1, 'qty' => 8], ['produkId' => 2, 'qty' => 21]]]],
            'laporan' => ['1|2026-11' => ['item' => [1 => ['sisa' => 8, 'retur' => 2], 2 => ['sisa' => 0, 'retur' => 0]]]],
        ];
        $r = Siklus::rekapToko($d, 1, '2026-11');
        $this->assertSame('janggal', $r['status']);
        $this->assertSame(['produk' => 1, 'lapor' => 10, 'stok' => 8, 'lebih' => 2], $r['selisih']);
        $d['laporan']['1|2026-11']['item'][1]['sisa'] = 6;
        $this->assertNull(Siklus::rekapToko($d, 1, '2026-11')['selisih']);
    }

    public function test_pengaturan_validasi_dan_simpan(): void
    {
        $this->put('/pengaturan', ['nama' => 'Naffy', 'usaha' => 'Keripik & Kue Naffy', 'wa' => '0812 0000 0999', 'tempoHari' => 14, 'pesanTagihan' => 'Halo {toko}, tagihan {periode}.'])
            ->assertSessionHasErrors('pesanTagihan');
        $this->put('/pengaturan', ['nama' => 'Naffy', 'usaha' => 'Keripik & Kue Naffy', 'wa' => '0812 0000 0999', 'tempoHari' => 14, 'pesanTagihan' => 'Halo {toko}, total {total} {asal}.'])
            ->assertSessionHasErrors('pesanTagihan');
        $this->put('/pengaturan', ['nama' => 'Naffy', 'usaha' => 'Keripik & Kue Naffy', 'wa' => '0812 0000 0999', 'tempoHari' => 14, 'pesanTagihan' => 'Halo {toko}, total {total}, jatuh tempo {jatuh_tempo}.'])
            ->assertSessionHasNoErrors()->assertSessionHas('toast', 'Pengaturan tersimpan');
        $this->get('/pengaturan')->assertInertia(fn ($page) => $page->where('pengaturan.tempoHari', 14)->where('pengaturan.wa', '6281200000999'));
        $this->get('/riwayat')->assertInertia(fn ($page) => $page
            ->where('riwayat.0.aksi', 'pengaturan.ubah')
            ->where('riwayat.0.rincian', fn ($r) => collect($r)->pluck('label')->contains('Jatuh tempo (hari)')));
    }

    public function test_pesan_bawaan_lama_ikut_gaya_sopan_dan_tulisan_sendiri_tidak_disentuh(): void
    {
        $u = auth()->user();
        $simpan = fn (string $p) => DB::table('pengaturan_usaha')->where('user_id', $u->id)->update(['pesan_tagihan' => $p]);
        $simpan(Gudang::PESAN_BAWAAN_LAMA);
        $this->assertSame(Gudang::PESAN_BAWAAN, Gudang::untuk($u)->pengaturan()['pesanTagihan']);
        $simpan('Pagi {pemilik}, total {total} ya.');
        $this->assertSame('Pagi {pemilik}, total {total} ya.', Gudang::untuk($u)->pengaturan()['pesanTagihan']);
    }

    /** Halaman Pengaturan mengenali pesan bawaan sebagai gaya Sopan hanya kalau susunannya sama persis. */
    public function test_pesan_bawaan_sama_dengan_susunan_di_halaman_pengaturan(): void
    {
        $js = file_get_contents(resource_path('js/lib/pesanTagihan.js'));
        preg_match("/const SAPAAN = '(.*)';/", $js, $sapaan);
        preg_match("/const DATA = '(.*)';/", $js, $data);
        preg_match("/kunci: 'sopan'.*pembuka: '(.*)', penutup: '(.*)' }/", $js, $sopan);
        $data = str_replace('\\n', "\n", $data[1]);
        $this->assertSame("{$sapaan[1]}\n{$sopan[1]}\n\n{$data}\n\n{$sopan[2]}\n{usaha}", Gudang::PESAN_BAWAAN);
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
        $this->post(route('tagihan.terkirim', Gudang::untuk(auth()->user())->idTagihan(1, '2026-12')))->assertRedirect();
        $this->post('/tagihan/1/2026-12/lunas')->assertRedirect();

        $this->palsuAgen(self::jalurTagih('2026-12'));
        $this->post('/agen', ['instruksi' => 'Rekap dan tagih semua toko bulan Desember'])->assertRedirect('/agen/25');

        $this->get('/persetujuan')->assertInertia(fn ($page) => $page
            ->where('toko', fn ($t) => collect($t)->firstWhere('id', 1)['tagihan']['status'] === 'paid'
                && collect($t)->firstWhere('id', 2)['tagihan']['status'] === 'approved'
                && collect($t)->filter(fn ($x) => ($x['tagihan']['status'] ?? null) === 'draft')->count() === 10));
    }

    public function test_pilihan_kalimat_agen_dibaca_sama_oleh_agen(): void
    {
        $pilihan = null;
        $this->get('/agen')->assertInertia(function ($page) use (&$pilihan) {
            $page->component('Agen/Index')
                // Desember sudah ditagih di #24, jadi awalnya usulan kiriman Januari 2027.
                ->where('awal', ['jenis' => 'rekomendasi', 'periode' => '2027-01'])
                ->where('urutan', AgenTakar::URUTAN)
                ->where('tugas.0.alat', AgenTakar::URUTAN['tagih'])
                ->where('tugas', fn ($t) => collect($t)->firstWhere('id', 21)['alat'] === ['ambil_pengiriman', 'ambil_laporan_sisa'])
                ->where('pilihan.tagih.0.tugas.id', 24)
                ->where('pilihan.tagih.0.alat', AgenTakar::URUTAN['tagih'])
                // November sudah diputuskan semua: agen berhenti setelah membuat draf (5 langkah).
                ->where('pilihan.tagih.1.kosong', 'diputuskan')
                ->where('pilihan.tagih.1.alat', array_slice(AgenTakar::URUTAN['tagih'], 0, 5));
            $pilihan = $page->toArray()['props']['pilihan'];
        });
        foreach ($pilihan as $jenis => $opsi) {
            foreach ($opsi as $o) {
                // Kalimat baku: nama bulan tanpa tahun hanya bila agen menebak tahun yang sama (aturan prompt).
                $this->assertSame(AgenTakar::kalimat($jenis, $o['periode'], '2026-12'), $o['kalimat']);
            }
        }
        $this->assertSame('Berapa yang harus dikirim ke tiap toko bulan Januari?', $pilihan['rekomendasi'][0]['kalimat']);
    }

    public function test_bulan_tanpa_laporan_tidak_dianggap_sudah_diputuskan(): void
    {
        // Januari sudah dikirimi tapi belum ada laporan sisa: tagih Januari belum siap, bukan "sudah diputuskan".
        // Formulir menolak tanggal yang belum terjadi, jadi kiriman ditulis langsung ke gudang sesi.
        $this->get('/agen');
        app(Gudang::class)->simpanKiriman(null, ['tokoId' => 1, 'tanggal' => '2027-01-05', 'status' => 'dikirim', 'item' => [['produkId' => 1, 'qty' => 10]]]);
        $this->get('/agen')->assertInertia(fn ($page) => $page
            ->where('pilihan.tagih.0.periode', '2027-01')
            ->where('pilihan.tagih.0.kosong', 'belumSiap')
            ->where('pilihan.tagih.2.kosong', 'diputuskan')
            ->where('pilihan.rekomendasi.0.periode', '2027-02')
            ->where('pilihan.rekomendasi.0.kosong', 'belumSiap')
            ->where('awal', ['jenis' => 'rekomendasi', 'periode' => '2027-01']));
    }
}
