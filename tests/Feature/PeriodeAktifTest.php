<?php

namespace Tests\Feature;

use App\Http\Controllers\LaporanController;
use App\Models\User;
use App\Support\FotoSementara;
use App\Support\Gudang;
use App\Support\IsiDemo;
use App\Support\Siklus;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/**
 * Pergantian bulan dengan jam asli: bulan lalu tetap bisa dilapor, disetujui, dan ditagih sampai urusannya
 * selesai; sesudah itu periode aktif pindah ke bulan berjalan. Data contoh = Desember 2026.
 */
class PeriodeAktifTest extends TestCase
{
    use SegarkanDatabase;

    private User $u;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2027-01-03 08:00:00');
        $this->u = User::factory()->create();
        IsiDemo::isi($this->u, now());
        $this->actingAs($this->u);
    }

    /** Lapor semua toko Desember yang belum lapor dan perbaiki yang janggal, lalu putuskan semua draf (satu ditolak bila $tolakSatu). */
    private function selesaikanDesember(bool $tolakSatu = false): ?int
    {
        $g = Gudang::untuk($this->u);
        foreach (Siklus::rekap($g->semua(), '2026-12') as $tid => $r) {
            if (in_array($r['status'], ['belum_lapor', 'janggal'], true)) {
                $g->simpanLaporan($tid, '2026-12', array_map(fn ($b) => ['sisa' => 0, 'retur' => 0], $r['baris']), 'form');
            }
        }
        $draf = array_values(array_filter(Gudang::untuk($this->u)->tagihan('2026-12'), fn ($t) => $t['status'] === 'draft'));
        $tolak = null;
        if ($tolakSatu) {
            $tolak = array_shift($draf)['tokoId'];
            Gudang::untuk($this->u)->ubahStatusTagihan([[$tolak, '2026-12']], 'rejected', 'Angka salah');
        }
        Gudang::untuk($this->u)->ubahStatusTagihan(array_map(fn ($t) => [$t['tokoId'], '2026-12'], $draf), 'approved');

        return $tolak;
    }

    public function test_semua_sudah_lapor_tapi_belum_ada_tagihan_masih_bulan_lalu(): void
    {
        DB::table('invoices')->where('user_id', $this->u->id)->where('periode', '2026-12')->delete();
        $g = Gudang::untuk($this->u);
        foreach (Siklus::rekap($g->semua(), '2026-12') as $tid => $r) {
            if (in_array($r['status'], ['belum_lapor', 'janggal'], true)) {
                $g->simpanLaporan($tid, '2026-12', array_map(fn ($b) => ['sisa' => 0, 'retur' => 0], $r['baris']), 'form');
            }
        }
        $this->assertSame([], Gudang::untuk($this->u)->tagihan('2026-12'));

        // Tagihan yang belum dibuat juga belum diputuskan (amandemen butir 5).
        $this->assertSame('2026-12', Gudang::untuk($this->u)->periodeAktif());
    }

    public function test_toko_janggal_menahan_bulan_lalu(): void
    {
        $g = Gudang::untuk($this->u);
        foreach (Siklus::rekap($g->semua(), '2026-12') as $tid => $r) {
            if ($r['status'] === 'belum_lapor') {
                $g->simpanLaporan($tid, '2026-12', array_map(fn ($b) => ['sisa' => 0, 'retur' => 0], $r['baris']), 'form');
            }
        }
        $draf = array_values(array_filter(Gudang::untuk($this->u)->tagihan('2026-12'), fn ($t) => $t['status'] === 'draft'));
        Gudang::untuk($this->u)->ubahStatusTagihan(array_map(fn ($t) => [$t['tokoId'], '2026-12'], $draf), 'approved');

        $this->assertSame('2026-12', Gudang::untuk($this->u)->periodeAktif());
    }

    /** Foto disimpan dari tab lain, lalu bulannya ditutup: muat ulang, baca ulang, dan simpan di halaman lama menuju laporan bulan foto itu. */
    public function test_foto_yang_tersimpan_di_bulan_lalu_dikenali_setelah_bulan_berganti(): void
    {
        $g = Gudang::untuk($this->u);
        $r = collect(Siklus::rekap($g->semua(), '2026-12'))->firstWhere('status', 'belum_lapor');
        $isi = array_map(fn ($b) => ['sisa' => 0, 'retur' => 0], $r['baris']);
        $g->simpanLaporan($r['tokoId'], '2026-12', $isi, 'foto', 'x.jpg');
        $this->selesaikanDesember();
        $this->assertSame('2027-01', Gudang::untuk($this->u)->periodeAktif());
        $form = route('laporan.isi', ['toko' => $r['tokoId'], 'periode' => '2026-12']);

        $this->get(route('laporan.foto', ['toko' => $r['tokoId'], 'berkas' => 'x.jpg']))
            ->assertRedirect($form)->assertSessionHas('toast', LaporanController::FOTO_SUDAH_DISIMPAN);
        $this->post(route('laporan.baca-ulang', $r['tokoId']), ['berkas' => 'x.jpg'])
            ->assertRedirect($form)->assertSessionHas('toast', LaporanController::FOTO_SUDAH_DISIMPAN);
        $this->post(route('laporan.simpan', $r['tokoId']), ['item' => $isi, 'sumber' => 'foto', 'berkas' => 'x.jpg'])
            ->assertRedirect($form)->assertSessionHas('toast', LaporanController::FOTO_SUDAH_DISIMPAN);
        $this->assertSame(0, DB::table('stock_reports')->where('user_id', $this->u->id)->where('periode', '2027-01')->count());
    }

    /** Isi nol untuk semua produk toko di bulan itu (form yang dikirim halaman). */
    private function isiNol(int $toko, string $periode): array
    {
        return array_map(fn ($b) => ['sisa' => 0, 'retur' => 0], Siklus::rekapToko(Gudang::untuk($this->u)->semua(), $toko, $periode)['baris']);
    }

    private function unggahanDesember(int $toko, string $berkas = 'des.jpg', bool $denganBulan = true): void
    {
        Storage::fake('laporan')->put($berkas, 'x');
        FotoSementara::simpan($this->u->id, $toko, ['berkas' => $berkas, 'nama' => 'nota.jpg', 'ulang' => 0, ...($denganBulan ? ['periode' => '2026-12'] : []), 'baca' => null]);
    }

    public function test_simpan_foto_desember_dari_halaman_tanpa_bulan_diarahkan_ke_desember(): void
    {
        $toko = $this->selesaikanDesember(tolakSatu: true); // tagihan ditolak: Desember toko ini belum terkunci
        $this->unggahanDesember($toko);

        $this->post(route('laporan.simpan', $toko), ['item' => $this->isiNol($toko, '2027-01'), 'sumber' => 'foto', 'berkas' => 'des.jpg'])
            ->assertRedirect(route('laporan.foto', ['toko' => $toko, 'periode' => '2026-12', 'berkas' => 'des.jpg']))
            ->assertSessionHas('toast', sprintf(LaporanController::FOTO_BULAN_LAIN, Siklus::namaBulan('2026-12')));
        $this->assertSame(0, DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $toko)->where('periode', '2027-01')->count());
        $this->assertSame('des.jpg', FotoSementara::ambil($this->u->id, $toko)['berkas']);
    }

    public function test_simpan_foto_desember_yang_sudah_terkunci_tidak_disimpan_ke_januari(): void
    {
        $this->selesaikanDesember();
        $toko = (int) DB::table('invoices')->where('user_id', $this->u->id)->where('periode', '2026-12')->where('status', 'approved')->value('store_id');
        $this->unggahanDesember($toko);

        $this->post(route('laporan.simpan', $toko), ['item' => $this->isiNol($toko, '2027-01'), 'sumber' => 'foto', 'berkas' => 'des.jpg'])
            ->assertRedirect(route('laporan.isi', ['toko' => $toko, 'periode' => '2026-12']))
            ->assertSessionHas('toast', 'Foto ini diunggah untuk laporan Desember, yang sudah dikunci. Angka dari halaman ini tidak disimpan.');
        $this->assertSame(0, DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $toko)->where('periode', '2027-01')->count());
    }

    public function test_simpan_foto_dengan_bulan_di_alamat_tetap_tersimpan_ke_bulan_itu(): void
    {
        $toko = $this->selesaikanDesember(tolakSatu: true);
        $this->unggahanDesember($toko);

        $this->post(route('laporan.simpan', ['toko' => $toko, 'periode' => '2026-12']), ['item' => $this->isiNol($toko, '2026-12'), 'sumber' => 'foto', 'berkas' => 'des.jpg'])
            ->assertSessionHasNoErrors()->assertRedirectContains('/laporan');
        $this->assertSame('des.jpg', DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $toko)->where('periode', '2026-12')->value('foto_path'));
    }

    public function test_halaman_foto_desember_dengan_produk_baru_januari_tetap_diarahkan_ke_desember(): void
    {
        $toko = $this->selesaikanDesember(tolakSatu: true);
        $p = Gudang::untuk($this->u)->simpanProduk(null, ['nama' => 'Produk Baru', 'namaPendek' => 'Baru', 'ikon' => 'cookie', 'hargaModal' => 1000, 'hargaSetor' => 2000, 'hargaJualSaran' => 3000, 'masaSimpanHari' => 5]);
        Gudang::untuk($this->u)->simpanKiriman(null, ['tokoId' => $toko, 'tanggal' => '2027-01-02', 'status' => 'dikirim', 'item' => [['produkId' => $p['id'], 'qty' => 4]]]);
        $this->unggahanDesember($toko);

        // Halaman Desember yang lama mengirim produk Desember, tanpa produk baru Januari.
        $this->post(route('laporan.simpan', $toko), ['item' => $this->isiNol($toko, '2026-12'), 'sumber' => 'foto', 'berkas' => 'des.jpg'])
            ->assertRedirect(route('laporan.foto', ['toko' => $toko, 'periode' => '2026-12', 'berkas' => 'des.jpg']))
            ->assertSessionHas('toast', sprintf(LaporanController::FOTO_BULAN_LAIN, 'Desember'))->assertSessionHasNoErrors();
    }

    public function test_halaman_foto_januari_saat_bulan_aktif_mundur_ke_desember_tidak_menyimpan(): void
    {
        $tolak = $this->selesaikanDesember(tolakSatu: true);
        $toko = (int) DB::table('invoices')->where('user_id', $this->u->id)->where('periode', '2026-12')->where('status', 'approved')->value('store_id');
        Storage::fake('laporan')->put('jan.jpg', 'x');
        FotoSementara::simpan($this->u->id, $toko, ['berkas' => 'jan.jpg', 'nama' => 'nota.jpg', 'ulang' => 0, 'periode' => '2027-01', 'baca' => null]);
        // Laporan toko yang ditolak diperbaiki: tagihannya draf lagi, bulan aktif kembali ke Desember.
        Gudang::untuk($this->u)->simpanLaporan($tolak, '2026-12', $this->isiNol($tolak, '2026-12'), 'form');
        $this->assertSame('2026-12', Gudang::untuk($this->u)->periodeAktif());

        $this->post(route('laporan.simpan', $toko), ['item' => $this->isiNol($toko, '2027-01'), 'sumber' => 'foto', 'berkas' => 'jan.jpg'])
            ->assertRedirect(route('laporan.isi', ['toko' => $toko]))
            ->assertSessionHas('toast', sprintf(LaporanController::FOTO_BULAN_TUTUP, 'Januari'));
        $this->assertSame(0, DB::table('stock_reports')->where('user_id', $this->u->id)->where('foto_path', 'jan.jpg')->count());
    }

    /** Isi seragam (sisa $n) untuk semua produk toko di bulan itu. */
    private function isiSisa(int $toko, string $periode, int $n): array
    {
        return array_map(fn ($b) => ['sisa' => $n, 'retur' => 0], Siklus::rekapToko(Gudang::untuk($this->u)->semua(), $toko, $periode)['baris']);
    }

    public function test_form_manual_bulan_terkunci_diarahkan_ke_form_dengan_alasan(): void
    {
        $this->selesaikanDesember();
        $toko = (int) DB::table('invoices')->where('user_id', $this->u->id)->where('periode', '2026-12')->where('status', 'approved')->value('store_id');

        // Form Desember yang terbuka sebelum tagihannya disetujui: bukan 409 ("Koneksi terputus").
        $this->post(route('laporan.simpan', ['toko' => $toko, 'periode' => '2026-12']), ['item' => $this->isiSisa($toko, '2026-12', 7), 'sumber' => 'form'])
            ->assertRedirect(route('laporan.isi', ['toko' => $toko, 'periode' => '2026-12']))
            ->assertSessionHas('toast', 'Isian tadi tidak disimpan.');
        $this->assertSame(0, DB::table('stock_report_items')->join('stock_reports', 'stock_reports.id', '=', 'stock_report_items.stock_report_id')
            ->where('stock_reports.user_id', $this->u->id)->where('stock_reports.store_id', $toko)->where('qty_sisa', 7)->count());
    }

    public function test_form_manual_bulan_yang_tidak_bisa_diisi_diarahkan_ke_bulan_aktif(): void
    {
        $this->selesaikanDesember();
        $toko = collect(Siklus::rekap(Gudang::untuk($this->u)->semua(), '2027-01'))->search(fn ($r) => $r['status'] !== 'kosong');
        $this->assertNotFalse($toko);
        $isi = $this->isiSisa($toko, '2027-01', 1);
        Carbon::setTestNow('2027-02-01 08:00:00');
        $this->assertNotContains('2027-01', Gudang::untuk($this->u)->periodeTersedia());

        $this->post(route('laporan.simpan', ['toko' => $toko, 'periode' => '2027-01']), ['item' => $isi, 'sumber' => 'form'])
            ->assertRedirect(route('laporan.isi', ['toko' => $toko]))
            ->assertSessionHas('toast', 'Laporan Januari saat ini tidak bisa diisi. Isian tadi tidak disimpan.');
        $this->assertSame(0, DB::table('stock_reports')->where('user_id', $this->u->id)->where('periode', '2027-01')->count());
    }

    public function test_periode_yang_bukan_bulan_tetap_404(): void
    {
        $toko = (int) DB::table('stores')->where('user_id', $this->u->id)->value('id');
        foreach (['abc', '2026-13', '2026-00'] as $bukan) {
            $this->post(route('laporan.simpan', ['toko' => $toko, 'periode' => $bukan]), ['item' => [], 'sumber' => 'form'])->assertNotFound();
            $this->post(route('laporan.unggah', ['toko' => $toko, 'periode' => $bukan]), ['foto' => UploadedFile::fake()->image('nota.jpg')])->assertNotFound();
        }
    }

    /** Januari tanpa kiriman, jam 2027-02-01: Januari tidak ada lagi di pilihan bulan. */
    private function januariTertutup(): int
    {
        $this->selesaikanDesember();
        $toko = collect(Siklus::rekap(Gudang::untuk($this->u)->semua(), '2027-01'))->search(fn ($r) => $r['status'] !== 'kosong');
        $this->assertNotFalse($toko);
        Carbon::setTestNow('2027-02-01 08:00:00');
        $this->assertNotContains('2027-01', Gudang::untuk($this->u)->periodeTersedia());

        return $toko;
    }

    public function test_simpan_halaman_foto_ke_bulan_yang_tidak_bisa_diisi_memakai_pesan_foto(): void
    {
        $toko = $this->januariTertutup();
        $this->post(route('laporan.simpan', ['toko' => $toko, 'periode' => '2027-01']), ['item' => [], 'sumber' => 'foto', 'berkas' => 'jan.jpg'])
            ->assertRedirect(route('laporan.isi', ['toko' => $toko]))
            ->assertSessionHas('toast', sprintf(LaporanController::FOTO_BULAN_TUTUP, 'Januari'));
    }

    public function test_form_manual_bulan_lalu_tersimpan_ke_bulan_itu(): void
    {
        $toko = $this->selesaikanDesember(tolakSatu: true); // Januari aktif, Desember toko ini belum terkunci
        $this->post(route('laporan.simpan', ['toko' => $toko, 'periode' => '2026-12']), ['item' => $this->isiSisa($toko, '2026-12', 1), 'sumber' => 'form'])
            ->assertRedirect(route('laporan.index', ['sorot' => $toko, 'periode' => '2026-12']));
        $this->assertSame(1, DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $toko)->where('periode', '2026-12')->count());
        $this->assertSame(0, DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $toko)->where('periode', '2027-01')->count());
    }

    public function test_tab_lama_tanpa_periode_di_bulan_aktif_yang_terkunci_diarahkan_dengan_alasan(): void
    {
        $tolak = $this->selesaikanDesember(tolakSatu: true);
        $toko = (int) DB::table('invoices')->where('user_id', $this->u->id)->where('periode', '2026-12')->where('status', 'approved')->value('store_id');
        Gudang::untuk($this->u)->simpanLaporan($tolak, '2026-12', $this->isiNol($tolak, '2026-12'), 'form'); // Desember aktif lagi
        $this->assertSame('2026-12', Gudang::untuk($this->u)->periodeAktif());

        $this->post(route('laporan.simpan', $toko), ['item' => $this->isiSisa($toko, '2026-12', 7), 'sumber' => 'form'])
            ->assertRedirect(route('laporan.isi', ['toko' => $toko]))->assertSessionHas('toast', LaporanController::ISIAN_TIDAK_DISIMPAN);
    }

    public function test_form_manual_bulan_lalu_yang_gagal_kembali_ke_bulan_itu(): void
    {
        $toko = $this->selesaikanDesember(tolakSatu: true);
        $isi = $this->isiSisa($toko, '2026-12', 1);
        $kurang = array_slice($isi, 0, -1, true);
        $ke = route('laporan.isi', ['toko' => $toko, 'periode' => '2026-12']);
        // Tab lama tanpa ?periode (Referer menunjuk bulan aktif yang baru): galat tetap di halaman Desember.
        $this->from(route('laporan.isi', $toko))->post(route('laporan.simpan', ['toko' => $toko, 'periode' => '2026-12']), ['item' => $kurang, 'sumber' => 'form'])
            ->assertRedirect($ke)->assertSessionHasErrors('item');
        $isi[array_key_first($isi)]['sisa'] = 'x';
        $this->from(route('laporan.isi', $toko))->post(route('laporan.simpan', ['toko' => $toko, 'periode' => '2026-12']), ['item' => $isi, 'sumber' => 'form'])
            ->assertRedirect($ke)->assertSessionHasErrors();
    }

    public function test_unggah_ke_bulan_terkunci_diarahkan_dengan_alasan(): void
    {
        Storage::fake('laporan');
        $this->selesaikanDesember();
        $toko = (int) DB::table('invoices')->where('user_id', $this->u->id)->where('periode', '2026-12')->where('status', 'approved')->value('store_id');
        $this->post(route('laporan.unggah', ['toko' => $toko, 'periode' => '2026-12']), ['foto' => UploadedFile::fake()->image('nota.jpg')])
            ->assertRedirect(route('laporan.isi', ['toko' => $toko, 'periode' => '2026-12']))->assertSessionHas('toast', 'Foto tadi tidak diunggah.');
        $this->assertNull(FotoSementara::ambil($this->u->id, $toko));
    }

    public function test_unggah_ke_bulan_yang_tidak_bisa_diisi_diarahkan_dengan_alasan(): void
    {
        Storage::fake('laporan');
        $toko = $this->januariTertutup();
        $this->post(route('laporan.unggah', ['toko' => $toko, 'periode' => '2027-01']), ['foto' => UploadedFile::fake()->image('nota.jpg')])
            ->assertRedirect(route('laporan.isi', ['toko' => $toko]))
            ->assertSessionHas('toast', 'Laporan Januari saat ini tidak bisa diisi. Foto tadi tidak diunggah.');
        $this->assertNull(FotoSementara::ambil($this->u->id, $toko));
    }

    public function test_unggah_bulan_lalu_yang_gagal_kembali_ke_bulan_itu(): void
    {
        $toko = $this->selesaikanDesember(tolakSatu: true);
        $this->from(route('laporan.isi', ['toko' => $toko, 'cara' => 'foto']))->post(route('laporan.unggah', ['toko' => $toko, 'periode' => '2026-12']), [])
            ->assertRedirect(route('laporan.isi', ['cara' => 'foto', 'toko' => $toko, 'periode' => '2026-12']))->assertSessionHasErrors('foto');
    }

    public function test_unggah_dari_tab_lama_ditandai_bulan_halaman(): void
    {
        Storage::fake('laporan');
        $toko = $this->selesaikanDesember(tolakSatu: true);
        $this->post(route('laporan.unggah', ['toko' => $toko, 'periode' => '2026-12']), ['foto' => UploadedFile::fake()->image('nota.jpg')])->assertRedirect();
        $this->assertSame('2026-12', FotoSementara::ambil($this->u->id, $toko)['periode']);
    }

    public function test_form_manual_bulan_aktif_tetap_tersimpan(): void
    {
        $this->selesaikanDesember();
        $toko = collect(Siklus::rekap(Gudang::untuk($this->u)->semua(), '2027-01'))->search(fn ($r) => $r['status'] !== 'kosong');
        $this->assertNotFalse($toko);

        // Halaman bulan aktif sekarang selalu mengirim bulannya: tetap tersimpan, dan daftar dibuka tanpa ?periode.
        $this->post(route('laporan.simpan', ['toko' => $toko, 'periode' => '2027-01']), ['item' => $this->isiSisa($toko, '2027-01', 1), 'sumber' => 'form'])
            ->assertRedirect(route('laporan.index', ['sorot' => $toko]));
        $this->assertSame(1, DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $toko)->where('periode', '2027-01')->count());
    }

    public function test_foto_bulan_yang_tidak_bisa_dibuka_lagi_tidak_disimpan(): void
    {
        $this->selesaikanDesember();
        $toko = collect(Siklus::rekap(Gudang::untuk($this->u)->semua(), '2027-01'))->search(fn ($r) => $r['status'] !== 'kosong');
        $this->assertNotFalse($toko);
        Storage::fake('laporan')->put('jan.jpg', 'x');
        FotoSementara::simpan($this->u->id, $toko, ['berkas' => 'jan.jpg', 'nama' => 'nota.jpg', 'ulang' => 0, 'periode' => '2027-01', 'baca' => null]);
        // Tanpa kiriman Januari, Januari tidak ada di pilihan bulan setelah Februari tiba.
        Carbon::setTestNow('2027-02-01 08:00:00');
        $this->assertNotContains('2027-01', Gudang::untuk($this->u)->periodeTersedia());

        $this->post(route('laporan.simpan', $toko), ['item' => $this->isiNol($toko, '2027-01'), 'sumber' => 'foto', 'berkas' => 'jan.jpg'])
            ->assertRedirect(route('laporan.isi', ['toko' => $toko]))
            ->assertSessionHas('toast', 'Foto ini diunggah untuk laporan Januari, yang saat ini tidak bisa diisi. Fotonya tidak disimpan.');
        $this->assertSame(0, DB::table('stock_reports')->where('user_id', $this->u->id)->where('foto_path', 'jan.jpg')->count());
        // Muat ulang halaman foto lama: ke form bulan berjalan dengan alasan yang sama, bukan 404.
        $this->get(route('laporan.foto', ['toko' => $toko, 'berkas' => 'jan.jpg']))->assertRedirect(route('laporan.isi', ['toko' => $toko]))
            ->assertSessionHas('toast', 'Foto ini diunggah untuk laporan Januari, yang saat ini tidak bisa diisi. Fotonya tidak disimpan.');
    }

    public function test_baca_ulang_dari_halaman_desember_tanpa_bulan_tidak_membaca_dengan_produk_januari(): void
    {
        $toko = $this->selesaikanDesember(tolakSatu: true);
        $this->unggahanDesember($toko);

        $this->post(route('laporan.baca-ulang', $toko), ['berkas' => 'des.jpg'])
            ->assertRedirect(route('laporan.foto', ['toko' => $toko, 'periode' => '2026-12', 'berkas' => 'des.jpg']))
            ->assertSessionHas('toast', sprintf(LaporanController::FOTO_BULAN_LAIN, 'Desember'));
        $this->assertSame(0, FotoSementara::ambil($this->u->id, $toko)['ulang']);
    }

    public function test_halaman_foto_bulan_yang_terkunci_diarahkan_ke_form(): void
    {
        $this->selesaikanDesember();
        $toko = (int) DB::table('invoices')->where('user_id', $this->u->id)->where('periode', '2026-12')->where('status', 'approved')->value('store_id');
        $this->unggahanDesember($toko);
        $form = route('laporan.isi', ['toko' => $toko, 'periode' => '2026-12']);
        // Benar juga bila foto ini sudah tersimpan di laporan itu (kembali lalu simpan lagi setelah disetujui).
        $pesan = 'Foto ini diunggah untuk laporan Desember, yang sudah dikunci. Angka dari halaman ini tidak disimpan.';

        $this->get(route('laporan.foto', ['toko' => $toko, 'periode' => '2026-12', 'berkas' => 'des.jpg']))->assertRedirect($form)->assertSessionHas('toast', $pesan);
        // Halaman yang terbuka sebelum tagihannya disetujui: simpan diarahkan ke form, bukan 409 ("Koneksi terputus").
        $this->post(route('laporan.simpan', ['toko' => $toko, 'periode' => '2026-12']), ['item' => $this->isiNol($toko, '2026-12'), 'sumber' => 'foto', 'berkas' => 'des.jpg'])
            ->assertRedirect($form)->assertSessionHas('toast', $pesan);
    }

    public function test_baca_ulang_di_bulan_yang_terkunci_tidak_memakai_kuota_ai(): void
    {
        config(['takar.llm.key' => 'kunci-uji']);
        Http::fake(['*/chat/completions' => Http::response(['choices' => [['message' => ['role' => 'assistant', 'content' => '{"baris":[]}']]]])]);
        $this->selesaikanDesember();
        $toko = (int) DB::table('invoices')->where('user_id', $this->u->id)->where('periode', '2026-12')->where('status', 'approved')->value('store_id');
        $this->unggahanDesember($toko);

        $this->post(route('laporan.baca-ulang', ['toko' => $toko, 'periode' => '2026-12']), ['berkas' => 'des.jpg'])
            ->assertRedirect(route('laporan.isi', ['toko' => $toko, 'periode' => '2026-12']))
            ->assertSessionHas('toast', sprintf(LaporanController::FOTO_BULAN_TERKUNCI, 'Desember'));
        Http::assertNothingSent();
        $this->assertSame(0, (int) DB::table('ai_usages')->where('user_id', $this->u->id)->sum('jumlah'));
        $this->assertSame(0, FotoSementara::ambil($this->u->id, $toko)['ulang']);
    }

    public function test_unggahan_lama_tanpa_bulan_tetap_tersimpan_ke_bulan_form(): void
    {
        $toko = $this->selesaikanDesember(tolakSatu: true);
        $this->unggahanDesember($toko, 'lama.jpg', denganBulan: false);

        $this->post(route('laporan.simpan', $toko), ['item' => $this->isiNol($toko, '2027-01'), 'sumber' => 'foto', 'berkas' => 'lama.jpg'])->assertSessionHasNoErrors();
        $this->assertSame('lama.jpg', DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $toko)->where('periode', '2027-01')->value('foto_path'));
    }

    public function test_alur_foto_bulan_pilihan_tetap_di_bulan_itu(): void
    {
        Storage::fake('laporan');
        $toko = $this->selesaikanDesember(tolakSatu: true);
        $this->assertSame('2027-01', Gudang::untuk($this->u)->periodeAktif());

        $berkas = fn () => FotoSementara::ambil($this->u->id, $toko)['berkas'];
        $this->post(route('laporan.unggah', ['toko' => $toko, 'periode' => '2026-12']), ['foto' => UploadedFile::fake()->image('nota.jpg')])
            ->assertRedirect(route('laporan.foto', ['toko' => $toko, 'periode' => '2026-12', 'berkas' => $berkas()]));
        // Dibuka ulang tanpa kueri (muat ulang, tautan lama): diarahkan ke bulan foto itu diunggah.
        $this->get(route('laporan.foto', $toko))->assertRedirect(route('laporan.foto', ['toko' => $toko, 'periode' => '2026-12', 'berkas' => $berkas()]));
        $this->get(route('laporan.foto', ['toko' => $toko, 'berkas' => $berkas()]))->assertRedirect(route('laporan.foto', ['toko' => $toko, 'periode' => '2026-12', 'berkas' => $berkas()]));
        $this->get(route('laporan.foto', ['toko' => $toko, 'periode' => '2026-12', 'berkas' => $berkas()]))->assertOk();
        $this->post(route('laporan.baca-ulang', ['toko' => $toko, 'periode' => '2026-12']))->assertRedirect(route('laporan.foto', ['toko' => $toko, 'periode' => '2026-12', 'berkas' => $berkas()]));
    }

    public function test_titipan_awal_tanpa_kiriman_tetap_bisa_dilaporkan(): void
    {
        Carbon::setTestNow('2026-12-20 10:00:00');
        $baru = User::factory()->create();
        $g = Gudang::untuk($baru);
        $g->simpanPengaturan(['usaha' => 'Kue Baru', 'wa' => '6281200000002']);
        $g->selesaikanOrientasi();
        $p = $g->simpanProduk(null, ['nama' => 'Keripik', 'hargaSetor' => 8000]);
        $t = $g->simpanToko(null, ['nama' => 'Warung Baru', 'wa' => '6281200000001', 'saldoAwal' => [$p['id'] => 20]]);
        $this->assertSame('2026-12', Gudang::untuk($baru)->cariToko($t['id'])['saldoAwal']['periode']);

        Carbon::setTestNow('2027-01-02 09:00:00');
        $this->assertSame('2026-12', Gudang::untuk($baru)->periodeAktif());
        $this->assertContains('2026-12', Gudang::untuk($baru)->periodeTersedia());
        $this->actingAs($baru)->get('/laporan?periode=2026-12')->assertOk();
    }

    public function test_awal_januari_bulan_aktif_masih_desember(): void
    {
        $this->assertSame('2026-12', Gudang::untuk($this->u)->periodeAktif());
        $this->assertSame('2027-01', Gudang::untuk($this->u)->bulanKalender());

        $this->get('/laporan')->assertOk()->assertInertia(fn ($page) => $page->where('periode.kode', '2026-12'));
        $this->get('/persetujuan')->assertOk()->assertInertia(fn ($page) => $page
            ->where('periode.kode', '2026-12')
            ->where('toko', fn ($t) => collect($t)->where('status', 'siap')->count() === 12));
        // Laporan toko yang belum lapor masih bisa diisi untuk Desember.
        $belum = collect(Siklus::rekap(Gudang::untuk($this->u)->semua(), '2026-12'))->firstWhere('status', 'belum_lapor');
        $this->get(route('laporan.isi', $belum['tokoId']))->assertOk()->assertInertia(fn ($page) => $page->where('periode.kode', '2026-12'));
    }

    public function test_setelah_desember_selesai_pindah_ke_januari(): void
    {
        $this->selesaikanDesember();

        $this->assertSame('2027-01', Gudang::untuk($this->u)->periodeAktif());
        $this->get('/laporan')->assertInertia(fn ($page) => $page->where('periode.kode', '2027-01'));
    }

    public function test_bulan_yang_belum_selesai_tetap_aktif_walau_ada_bulan_terlewat(): void
    {
        Carbon::setTestNow('2027-02-02 09:00:00'); // Januari tanpa kiriman, tagihan Desember masih draf
        $this->assertSame('2026-12', Gudang::untuk($this->u)->periodeAktif());

        // Titipan bulan berjalan sudah ada: bulan lama tidak menahan lagi, tetap bisa dipilih.
        $draf = DB::table('shipments')->where('user_id', $this->u->id)->where('status', 'draf')->value('id');
        DB::table('shipments')->where('id', $draf)->update(['tanggal' => '2027-02-01', 'periode' => '2027-02', 'status' => 'dikirim']);
        $this->assertSame('2027-02', Gudang::untuk($this->u)->periodeAktif());
        $this->assertContains('2026-12', Gudang::untuk($this->u)->periodeTersedia());
    }

    public function test_bulan_terlewat_dengan_urusan_lama_beres_pindah_ke_bulan_berjalan(): void
    {
        $this->selesaikanDesember();
        Carbon::setTestNow('2027-02-02 09:00:00');
        $this->assertSame('2027-02', Gudang::untuk($this->u)->periodeAktif());
    }

    public function test_akhir_januari_dengan_desember_beres_tetap_januari(): void
    {
        $this->selesaikanDesember();
        Carbon::setTestNow('2027-01-31 20:00:00');

        $this->assertSame('2027-01', Gudang::untuk($this->u)->periodeAktif());
    }

    public function test_pilih_bulan_lewat_kueri(): void
    {
        $this->assertSame(['2026-12', '2026-11', '2026-10'], Gudang::untuk($this->u)->periodeTersedia());
        $this->get('/laporan?periode=2026-11')->assertOk()->assertInertia(fn ($page) => $page
            ->where('periode.kode', '2026-11')
            ->where('pilihPeriode.tersedia', ['2026-12', '2026-11', '2026-10']));
        $this->get('/persetujuan?periode=2026-11')->assertOk()->assertInertia(fn ($page) => $page->where('periode.kode', '2026-11'));
        $this->get('/laporan?periode=2020-01')->assertNotFound();
        $this->get('/laporan?periode=bukan-bulan')->assertNotFound();
    }

    public function test_simpan_laporan_ikut_bulan_yang_dipilih(): void
    {
        $belum = collect(Siklus::rekap(Gudang::untuk($this->u)->semua(), '2026-12'))->firstWhere('status', 'belum_lapor');
        $item = collect($belum['baris'])->mapWithKeys(fn ($b) => [$b['produkId'] => ['sisa' => 0, 'retur' => 0]])->all();

        $this->post(route('laporan.simpan', ['toko' => $belum['tokoId'], 'periode' => '2026-12']), ['sumber' => 'form', 'item' => $item])->assertRedirect();

        $this->assertNotNull(Gudang::untuk($this->u)->cariLaporan($belum['tokoId'], '2026-12'));
        $this->assertNull(Gudang::untuk($this->u)->cariLaporan($belum['tokoId'], '2027-01'));
    }

    /** Tombol "Rekap dan tagih" Beranda dan palet perintah memakai bulan tagihan aktif, bukan bulan kalender. */
    public function test_semua_halaman_menerima_bulan_tagihan_aktif(): void
    {
        $this->get(route('dashboard'))->assertInertia(fn ($p) => $p
            ->where('aplikasi.hariIni.namaBulan', 'Januari')
            ->where('aplikasi.periodeAktif', ['kode' => '2026-12', 'nama' => 'Desember']));

        $this->selesaikanDesember();
        $this->get(route('dashboard'))->assertInertia(fn ($p) => $p->where('aplikasi.periodeAktif', ['kode' => '2027-01', 'nama' => 'Januari']));
    }
}
