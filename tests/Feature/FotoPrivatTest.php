<?php

namespace Tests\Feature;

use App\Http\Controllers\LaporanController;
use App\Models\User;
use App\Services\LlmGagal;
use App\Services\PembacaFotoNota;
use App\Support\FotoSementara;
use App\Support\Gudang;
use App\Support\Siklus;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use League\Flysystem\UnableToCheckExistence;
use League\Flysystem\UnableToWriteFile;
use Mockery;
use Tests\PakaiDataContoh;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Foto nota di disk `laporan` (lokal di dev, R2 privat di production), dibuka hanya oleh pemiliknya. */
class FotoPrivatTest extends TestCase
{
    use PakaiDataContoh, SegarkanDatabase;

    private User $u;

    private int $toko;

    protected function setUp(): void
    {
        parent::setUp();
        $this->u = $this->masukDenganDataContoh();
        $this->toko = collect(Siklus::rekap(Gudang::untuk($this->u)->semua(), '2026-12'))->firstWhere('status', 'belum_lapor')['tokoId'];
    }

    public function test_disk_laporan_privat_dan_terpisah(): void
    {
        $this->assertSame('local', config('filesystems.disks.laporan.driver'));
        $this->assertSame(storage_path('app/private/laporan-foto'), config('filesystems.disks.laporan.root'));
        $this->assertSame('private', config('filesystems.disks.laporan.visibility'));
        $this->assertTrue(config('filesystems.disks.laporan.throw'));
    }

    /** Laporan yang disimpan ulang dengan foto baru tidak meninggalkan foto lama di penyimpanan. */
    public function test_foto_pengganti_menghapus_foto_lama(): void
    {
        Storage::fake('laporan');
        $g = Gudang::untuk($this->u);
        $baris = array_map(fn ($b) => ['sisa' => 0, 'retur' => 0], Siklus::rekap($g->semua(), '2026-12')[$this->toko]['baris']);
        Storage::disk('laporan')->put('lama.jpg', 'a');
        Storage::disk('laporan')->put('baru.jpg', 'b');

        $g->simpanLaporan($this->toko, '2026-12', $baris, 'foto', 'lama.jpg');
        $g->simpanLaporan($this->toko, '2026-12', $baris, 'form');
        Storage::disk('laporan')->assertExists('lama.jpg');
        $g->simpanLaporan($this->toko, '2026-12', $baris, 'foto', 'baru.jpg');

        Storage::disk('laporan')->assertMissing('lama.jpg');
        Storage::disk('laporan')->assertExists('baru.jpg');
        $this->assertSame('baru.jpg', $g->semua()['laporan'][$this->toko.'|2026-12']['foto']);
    }

    public function test_unggah_menyimpan_di_disk_laporan_lalu_foto_path_di_laporan(): void
    {
        Storage::fake('laporan');
        $this->post(route('laporan.unggah', $this->toko), ['foto' => UploadedFile::fake()->image('nota.jpg')])->assertRedirect();
        $nama = FotoSementara::ambil($this->u->id, $this->toko)['berkas'];
        Storage::disk('laporan')->assertExists($nama);
        $this->get(route('laporan.berkas', $nama))->assertOk();

        $belum = collect(Siklus::rekap(Gudang::untuk($this->u)->semua(), '2026-12'))->firstWhere('tokoId', $this->toko);
        $isi = collect($belum['baris'])->mapWithKeys(fn ($b) => [$b['produkId'] => ['sisa' => 0, 'retur' => 0]])->all();
        $this->post(route('laporan.simpan', $this->toko), ['item' => $isi, 'sumber' => 'foto'])->assertRedirect();

        $this->assertSame($nama, DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $this->toko)->where('periode', '2026-12')->value('foto_path'));
    }

    /** Permintaan lain yang menulis ulang sesi lama (polling agen, tab lain) tidak boleh menghapus foto yang baru diunggah. */
    public function test_sesi_lama_yang_menimpa_tidak_menghapus_foto_yang_baru_diunggah(): void
    {
        Storage::fake('laporan');
        $this->post(route('laporan.unggah', $this->toko), ['foto' => UploadedFile::fake()->image('nota.jpg')])->assertRedirect();

        $this->withSession(['takar' => []])->followingRedirects()->get(route('laporan.foto', $this->toko))
            ->assertOk()->assertInertia(fn ($p) => $p->component('Laporan/Foto'));
    }

    /** Unggahan berlaku sampai barisnya disapu (lewat 24 jam, pukul 03.30), lalu tidak tampil lagi. */
    public function test_foto_sementara_berlaku_sampai_disapu(): void
    {
        FotoSementara::simpan($this->u->id, $this->toko, ['berkas' => 'lama.jpg', 'nama' => 'nota.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => []]);
        $this->travel(25)->hours();
        $this->assertSame('lama.jpg', FotoSementara::ambil($this->u->id, $this->toko)['berkas']);

        FotoSementara::sapuLama();

        $this->assertNull(FotoSementara::ambil($this->u->id, $this->toko));
        $this->get(route('laporan.foto', $this->toko))->assertRedirect(route('laporan.isi', ['toko' => $this->toko, 'cara' => 'foto']));
    }

    /** Halaman foto yang dibiarkan terbuka sampai unggahannya kedaluwarsa (atau dari sebelum foto pindah dari sesi): baca ulang kembali ke unggah, bukan 404. */
    public function test_baca_ulang_foto_yang_sudah_tidak_ada_kembali_ke_unggah(): void
    {
        $this->post(route('laporan.baca-ulang', $this->toko))
            ->assertRedirect(route('laporan.isi', ['toko' => $this->toko, 'cara' => 'foto']))
            ->assertSessionHas('toast', 'Foto nota sudah tidak tersimpan. Unggah ulang fotonya.');
    }

    /** Simpan dari halaman foto yang dibuka sebelum foto pindah dari sesi: angkanya tersimpan, pemilik diberi tahu fotonya tidak ikut. */
    public function test_simpan_dari_halaman_foto_lama_tersimpan_tanpa_foto_dengan_pesan(): void
    {
        $belum = collect(Siklus::rekap(Gudang::untuk($this->u)->semua(), '2026-12'))->firstWhere('tokoId', $this->toko);
        $isi = collect($belum['baris'])->mapWithKeys(fn ($b) => [$b['produkId'] => ['sisa' => 0, 'retur' => 0]])->all();

        $this->post(route('laporan.simpan', $this->toko), ['item' => $isi, 'sumber' => 'foto'])->assertRedirect()
            ->assertSessionHas('toast', fn ($t) => str_starts_with($t, 'Laporan '.DB::table('stores')->where('id', $this->toko)->value('nama').' tersimpan tanpa foto karena fotonya sudah tidak ada'));

        $this->assertSame(1, DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $this->toko)->where('periode', '2026-12')->whereNull('foto_path')->count());
    }

    /** Halaman foto dibiarkan terbuka berjam-jam (masih dalam 24 jam): simpan tetap memakai foto itu. */
    public function test_simpan_foto_dalam_24_jam_tetap_memakai_fotonya(): void
    {
        Storage::fake('laporan')->put('lama.jpg', 'x');
        FotoSementara::simpan($this->u->id, $this->toko, ['berkas' => 'lama.jpg', 'nama' => 'nota.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => []]);
        $this->travel(20)->hours();
        $belum = collect(Siklus::rekap(Gudang::untuk($this->u)->semua(), '2026-12'))->firstWhere('tokoId', $this->toko);
        $isi = collect($belum['baris'])->mapWithKeys(fn ($b) => [$b['produkId'] => ['sisa' => 0, 'retur' => 0]])->all();

        $this->post(route('laporan.simpan', $this->toko), ['item' => $isi, 'sumber' => 'foto'])->assertRedirect();

        $this->assertSame('lama.jpg', DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $this->toko)->where('periode', '2026-12')->value('foto_path'));
    }

    /** Muat ulang halaman foto yang unggahannya sudah tidak ada: ke layar unggah bulan yang sama, dengan alasannya. */
    public function test_muat_ulang_foto_yang_sudah_tidak_ada_kembali_ke_unggah_dengan_pesan(): void
    {
        $lalu = collect(Gudang::untuk($this->u)->periodeTersedia())->first(fn ($k) => $k !== Gudang::untuk($this->u)->periodeAktif());

        $this->get(route('laporan.foto', ['toko' => $this->toko, 'periode' => $lalu]))
            ->assertRedirect(route('laporan.isi', ['toko' => $this->toko, 'cara' => 'foto', 'periode' => $lalu]))
            ->assertSessionHas('toast', LaporanController::FOTO_HILANG);
    }

    private function isiNol(): array
    {
        $belum = collect(Siklus::rekap(Gudang::untuk($this->u)->semua(), '2026-12'))->firstWhere('tokoId', $this->toko);

        return collect($belum['baris'])->mapWithKeys(fn ($b) => [$b['produkId'] => ['sisa' => 0, 'retur' => 0]])->all();
    }

    private function fotoDiBaris(string $berkas): void
    {
        Storage::fake('laporan')->put($berkas, 'x');
        FotoSementara::simpan($this->u->id, $this->toko, ['berkas' => $berkas, 'nama' => 'nota.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => ['baris' => []]]);
    }

    /** Toko yang sama dibuka di dua perangkat: angka bacaan foto lama tidak boleh tersimpan bersama foto yang baru diunggah perangkat lain. */
    public function test_simpan_foto_yang_sudah_diganti_perangkat_lain_ditolak(): void
    {
        $this->fotoDiBaris('baru.jpg');

        $this->post(route('laporan.simpan', $this->toko), ['item' => $this->isiNol(), 'sumber' => 'foto', 'berkas' => 'lama.jpg'])
            ->assertRedirect(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'baru.jpg']))
            ->assertSessionHas('toast', LaporanController::FOTO_DIGANTI);

        $this->assertSame(0, DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $this->toko)->where('periode', '2026-12')->count());
    }

    /** Perangkat lain sudah menyimpan laporan dengan fotonya: angka bacaan foto lama tidak boleh menimpa laporan itu. */
    public function test_simpan_foto_lama_setelah_perangkat_lain_menyimpan_ditolak(): void
    {
        $g = Gudang::untuk($this->u);
        $tujuh = array_map(fn () => ['sisa' => 7, 'retur' => 0], $this->isiNol());
        $g->simpanLaporan($this->toko, '2026-12', $tujuh, 'foto', 'y.jpg');
        Storage::fake('laporan')->put('x.jpg', 'x'); // berkas unggahan lama halaman ini masih ada (belum disapu)

        $this->post(route('laporan.simpan', $this->toko), ['item' => $this->isiNol(), 'sumber' => 'foto', 'berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.isi', $this->toko))
            ->assertSessionHas('toast', LaporanController::LAPORAN_SUDAH_BERFOTO);

        $laporan = Gudang::untuk($this->u)->semua()['laporan'][$this->toko.'|2026-12'];
        $this->assertSame('y.jpg', $laporan['foto']);
        $this->assertSame([7], array_values(array_unique(array_column($laporan['item'], 'sisa'))));
    }

    /** Simpan lewat form tidak lagi melepas unggahan, jadi tanpa baris dan laporan tanpa foto berarti unggahannya kedaluwarsa. */
    public function test_simpan_foto_tanpa_baris_dan_laporan_tanpa_foto_ke_unggah(): void
    {
        $this->post(route('laporan.simpan', $this->toko), ['item' => $this->isiNol(), 'sumber' => 'foto', 'berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.isi', ['toko' => $this->toko, 'cara' => 'foto']))
            ->assertSessionHas('toast', LaporanController::FOTO_HILANG);
    }

    /** Selama AI membaca ulang, perangkat lain mengunggah foto baru: bacaan foto lama tidak menimpa unggahan baru itu. */
    public function test_baca_ulang_tidak_menimpa_unggahan_baru_dari_perangkat_lain(): void
    {
        $this->fotoDiBaris('x.jpg');
        $pembaca = Mockery::mock(PembacaFotoNota::class);
        $pembaca->shouldReceive('baca')->andReturnUsing(function () {
            FotoSementara::simpan($this->u->id, $this->toko, ['berkas' => 'y.jpg', 'nama' => 'baru.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => ['baris' => []]]);

            return ['baris' => [], 'detik' => 1.0];
        });
        $this->app->instance(PembacaFotoNota::class, $pembaca);

        $this->post(route('laporan.baca-ulang', $this->toko), ['berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'y.jpg']))
            ->assertSessionHas('toast', LaporanController::FOTO_DIGANTI);

        $this->assertSame('y.jpg', FotoSementara::ambil($this->u->id, $this->toko)['berkas']);
    }

    public function test_baca_ulang_dengan_berkas_bukan_teks_tidak_galat(): void
    {
        $this->fotoDiBaris('x.jpg');
        Http::fake();

        $this->post(route('laporan.baca-ulang', $this->toko), ['berkas' => ['x.jpg']])->assertRedirect(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'x.jpg']));
    }

    /** Perangkat lain menyimpan laporan selama AI membaca ulang: alasannya laporan sudah berfoto lain, bukan foto hilang. */
    public function test_perangkat_lain_menyimpan_selama_baca_ulang_diberi_alasan_yang_tepat(): void
    {
        $this->fotoDiBaris('x.jpg');
        $tujuh = array_map(fn () => ['sisa' => 7, 'retur' => 0], $this->isiNol());
        $pembaca = Mockery::mock(PembacaFotoNota::class);
        $pembaca->shouldReceive('baca')->andReturnUsing(function () use ($tujuh) {
            Gudang::untuk($this->u)->simpanLaporan($this->toko, '2026-12', $tujuh, 'foto', 'y.jpg');
            FotoSementara::lupa($this->u->id, $this->toko);

            return ['baris' => [], 'detik' => 1.0];
        });
        $this->app->instance(PembacaFotoNota::class, $pembaca);

        $this->post(route('laporan.baca-ulang', $this->toko), ['berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.isi', $this->toko))
            ->assertSessionHas('toast', LaporanController::LAPORAN_SUDAH_BERFOTO);
    }

    /** Laporan sudah disimpan dari perangkat lain sebelum baca ulang ditekan: alasannya laporan berfoto lain, bukan foto hilang. */
    public function test_baca_ulang_setelah_laporan_disimpan_di_tempat_lain_diberi_alasan_yang_tepat(): void
    {
        Gudang::untuk($this->u)->simpanLaporan($this->toko, '2026-12', $this->isiNol(), 'foto', 'y.jpg');
        Storage::fake('laporan')->put('x.jpg', 'x');

        $this->post(route('laporan.baca-ulang', $this->toko), ['berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.isi', $this->toko))
            ->assertSessionHas('toast', LaporanController::LAPORAN_SUDAH_BERFOTO);
    }

    /** Unggahan pengganti yang sudah disapu: langsung ke layar unggah, tidak memantul lewat halaman foto. */
    public function test_pengganti_yang_sudah_disapu_langsung_ke_unggah(): void
    {
        $this->fotoDiBaris('y.jpg');
        $this->travel(25)->hours();
        FotoSementara::sapuLama();

        $this->post(route('laporan.simpan', $this->toko), ['item' => $this->isiNol(), 'sumber' => 'foto', 'berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.isi', ['toko' => $this->toko, 'cara' => 'foto']))
            ->assertSessionHas('toast', LaporanController::FOTO_HILANG);
    }

    /** Unggahan sendiri sudah disapu, laporannya berfoto lain: ke form laporan (tujuan aman; kalimatnya benar untuk kedua kemungkinan). */
    public function test_baca_ulang_unggahan_yang_sudah_disapu_dengan_laporan_berfoto_lain_ke_form(): void
    {
        Gudang::untuk($this->u)->simpanLaporan($this->toko, '2026-12', $this->isiNol(), 'foto', 'z.jpg');
        $this->fotoDiBaris('x.jpg');
        $this->travel(25)->hours();
        FotoSementara::sapuLama();
        Storage::disk('laporan')->delete('x.jpg');

        $this->post(route('laporan.baca-ulang', $this->toko), ['berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.isi', $this->toko))
            ->assertSessionHas('toast', LaporanController::LAPORAN_SUDAH_BERFOTO);
    }

    /** Simpan lewat form tidak membuang unggahan foto yang belum disimpan (baca ulang yang berjalan di tab lain tetap jalan). */
    public function test_simpan_lewat_form_tidak_menghapus_unggahan_foto(): void
    {
        $this->fotoDiBaris('x.jpg');

        $this->post(route('laporan.simpan', $this->toko), ['item' => $this->isiNol(), 'sumber' => 'form'])->assertRedirect(route('laporan.index', ['sorot' => $this->toko]));

        $this->assertSame('x.jpg', FotoSementara::ambil($this->u->id, $this->toko)['berkas']);
    }

    public function test_baca_ulang_selama_form_disimpan_tetap_berhasil(): void
    {
        $this->fotoDiBaris('x.jpg');
        $isi = $this->isiNol();
        $pembaca = Mockery::mock(PembacaFotoNota::class);
        $pembaca->shouldReceive('baca')->andReturnUsing(function () use ($isi) {
            $this->post(route('laporan.simpan', $this->toko), ['item' => $isi, 'sumber' => 'form']);

            return ['baris' => [], 'detik' => 1.0];
        });
        $this->app->instance(PembacaFotoNota::class, $pembaca);

        $this->post(route('laporan.baca-ulang', $this->toko), ['berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'x.jpg']))->assertSessionMissing('toast');

        $this->assertSame(1, FotoSementara::ambil($this->u->id, $this->toko)['ulang']);
    }

    /** Foto halaman ini sudah disimpan ke laporan dari tab lain: alasannya fotonya sudah tersimpan, bukan hilang. */
    public function test_baca_ulang_foto_yang_sudah_disimpan_dari_tab_lain_diberi_alasan_yang_tepat(): void
    {
        Gudang::untuk($this->u)->simpanLaporan($this->toko, '2026-12', $this->isiNol(), 'foto', 'x.jpg');

        $this->post(route('laporan.baca-ulang', $this->toko), ['berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.isi', $this->toko))
            ->assertSessionHas('toast', LaporanController::FOTO_SUDAH_DISIMPAN);
    }

    /** Halaman foto, baca ulang, dan simpan memakai aturan yang sama: unggahan berlaku selama barisnya ada. */
    public function test_unggahan_20_jam_tampil_dan_bisa_dibaca_ulang(): void
    {
        $this->fotoDiBaris('x.jpg');
        Http::fake(['*' => Http::response([], 500)]);
        $this->travel(20)->hours();

        $this->get(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'x.jpg']))->assertOk();
        $this->post(route('laporan.baca-ulang', $this->toko), ['berkas' => 'x.jpg'])->assertRedirect(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'x.jpg']));
        $this->assertSame(1, FotoSementara::ambil($this->u->id, $this->toko)['ulang']);
    }

    /** Lewat 24 jam tapi belum disapu (sebelum 03.30): angka yang sudah dicek tetap tersimpan dengan fotonya. */
    public function test_unggahan_lewat_24_jam_yang_belum_disapu_tetap_tersimpan_dengan_fotonya(): void
    {
        $this->fotoDiBaris('x.jpg');
        $this->travel(25)->hours();

        $this->post(route('laporan.simpan', $this->toko), ['item' => $this->isiNol(), 'sumber' => 'foto', 'berkas' => 'x.jpg'])->assertRedirect(route('laporan.index', ['sorot' => $this->toko]));

        $this->assertSame('x.jpg', DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $this->toko)->where('periode', '2026-12')->value('foto_path'));
    }

    /** Sudah disapu pembersih (baris dan berkasnya hilang): simpan ke unggah ulang dengan alasannya. */
    public function test_unggahan_yang_sudah_disapu_simpan_ke_unggah(): void
    {
        $this->fotoDiBaris('x.jpg');
        $this->travel(25)->hours();
        FotoSementara::sapuLama();
        Storage::disk('laporan')->delete('x.jpg');

        $this->post(route('laporan.simpan', $this->toko), ['item' => $this->isiNol(), 'sumber' => 'foto', 'berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.isi', ['toko' => $this->toko, 'cara' => 'foto']))
            ->assertSessionHas('toast', LaporanController::FOTO_HILANG);
        $this->assertSame(0, DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $this->toko)->where('periode', '2026-12')->count());
    }

    public function test_pesan_foto_sudah_disimpan_tidak_menyebut_asal(): void
    {
        $this->assertSame('Foto ini sudah tersimpan di laporan. Cek angkanya sebelum menyimpan lagi.', LaporanController::FOTO_SUDAH_DISIMPAN);
    }

    /** Baca ulang gagal (AI galat) setelah foto ini disimpan dari tab lain selama membaca: alasannya foto sudah tersimpan. */
    public function test_baca_ulang_gagal_setelah_foto_disimpan_di_tempat_lain(): void
    {
        $this->fotoDiBaris('x.jpg');
        FotoSementara::simpan($this->u->id, $this->toko, ['berkas' => 'x.jpg', 'nama' => 'nota.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => ['baris' => [['teks' => 'a']]]]);
        $isi = $this->isiNol();
        $pembaca = Mockery::mock(PembacaFotoNota::class);
        $pembaca->shouldReceive('baca')->andReturnUsing(function () use ($isi) {
            Gudang::untuk($this->u)->simpanLaporan($this->toko, '2026-12', $isi, 'foto', 'x.jpg');
            FotoSementara::lupa($this->u->id, $this->toko);
            throw new LlmGagal('Layanan AI sedang bermasalah.');
        });
        $this->app->instance(PembacaFotoNota::class, $pembaca);

        $this->post(route('laporan.baca-ulang', $this->toko), ['berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.isi', $this->toko))
            ->assertSessionHas('toast', LaporanController::FOTO_SUDAH_DISIMPAN);
    }

    /** Baca ulang gagal setelah toko ini diunggah ulang di tempat lain selama membaca: alasannya foto sudah diganti. */
    public function test_baca_ulang_gagal_setelah_foto_diganti_di_tempat_lain(): void
    {
        FotoSementara::simpan($this->u->id, $this->toko, ['berkas' => 'x.jpg', 'nama' => 'nota.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => ['baris' => [['teks' => 'a']]]]);
        $pembaca = Mockery::mock(PembacaFotoNota::class);
        $pembaca->shouldReceive('baca')->andReturnUsing(function () {
            FotoSementara::simpan($this->u->id, $this->toko, ['berkas' => 'y.jpg', 'nama' => 'baru.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => ['baris' => []]]);
            throw new LlmGagal('Layanan AI sedang bermasalah.');
        });
        $this->app->instance(PembacaFotoNota::class, $pembaca);
        Storage::fake('laporan')->put('x.jpg', 'x');

        $this->post(route('laporan.baca-ulang', $this->toko), ['berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'y.jpg']))
            ->assertSessionHas('toast', LaporanController::FOTO_DIGANTI);
    }

    /** Foto x di laporan sudah diganti foto z (x ikut dihapus): halaman x lama diarahkan ke form, bukan disuruh unggah ulang x. */
    public function test_halaman_foto_yang_sudah_diganti_di_laporan_ke_form_bukan_unggah(): void
    {
        Storage::fake('laporan');
        $g = Gudang::untuk($this->u);
        $g->simpanLaporan($this->toko, '2026-12', $this->isiNol(), 'foto', 'x.jpg');
        $g->simpanLaporan($this->toko, '2026-12', $this->isiNol(), 'foto', 'z.jpg');

        $this->post(route('laporan.simpan', $this->toko), ['item' => $this->isiNol(), 'sumber' => 'foto', 'berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.isi', $this->toko))->assertSessionHas('toast', LaporanController::LAPORAN_SUDAH_BERFOTO);
        $this->post(route('laporan.baca-ulang', $this->toko), ['berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.isi', $this->toko))->assertSessionHas('toast', LaporanController::LAPORAN_SUDAH_BERFOTO);
        $this->assertSame('z.jpg', DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $this->toko)->where('periode', '2026-12')->value('foto_path'));
    }

    /** Muat ulang halaman foto setelah fotonya disimpan dari tab lain: alasannya foto sudah tersimpan, bukan hilang. */
    public function test_muat_ulang_setelah_foto_disimpan_di_tab_lain_diberi_alasan_yang_tepat(): void
    {
        Gudang::untuk($this->u)->simpanLaporan($this->toko, '2026-12', $this->isiNol(), 'foto', 'x.jpg');

        $this->get(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'x.jpg']))
            ->assertRedirect(route('laporan.isi', $this->toko))
            ->assertSessionHas('toast', LaporanController::FOTO_SUDAH_DISIMPAN);
    }

    public function test_muat_ulang_setelah_foto_diganti_menampilkan_foto_baru(): void
    {
        $this->fotoDiBaris('y.jpg');

        $this->get(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'x.jpg']))
            ->assertRedirect(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'y.jpg']))
            ->assertSessionHas('toast', LaporanController::FOTO_DIGANTI);
    }

    public function test_unggah_membawa_nama_berkas_di_alamat(): void
    {
        Storage::fake('laporan');
        $this->post(route('laporan.unggah', $this->toko), ['foto' => UploadedFile::fake()->image('nota.jpg')]);
        $nama = FotoSementara::ambil($this->u->id, $this->toko)['berkas'];

        $this->post(route('laporan.unggah', $this->toko), ['foto' => UploadedFile::fake()->image('nota2.jpg')])
            ->assertRedirect(route('laporan.foto', ['toko' => $this->toko, 'berkas' => FotoSementara::ambil($this->u->id, $this->toko)['berkas']]));
        $this->assertNotSame($nama, FotoSementara::ambil($this->u->id, $this->toko)['berkas']);
    }

    /** Alamat lama tanpa nama berkas (tab dari sebelum perubahan ini) dilengkapi sekali, lalu halaman tampil. */
    public function test_alamat_foto_tanpa_berkas_dilengkapi(): void
    {
        $this->fotoDiBaris('x.jpg');

        $this->get(route('laporan.foto', $this->toko))->assertRedirect(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'x.jpg']));
        $this->get(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'x.jpg']))->assertOk();
    }

    public function test_berkas_aneh_di_alamat_tidak_galat(): void
    {
        $this->fotoDiBaris('x.jpg');

        $this->get(route('laporan.foto', $this->toko).'?berkas[]=a')->assertRedirect(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'x.jpg']));
        $this->get(route('laporan.foto', ['toko' => $this->toko, 'berkas' => '../a']))->assertRedirect(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'x.jpg']));
    }

    public function test_pesan_laporan_sudah_berfoto_tidak_menyebut_baru_saja(): void
    {
        $this->assertSame('Laporan toko ini sudah tersimpan dengan foto lain. Cek angkanya sebelum menyimpan lagi.', LaporanController::LAPORAN_SUDAH_BERFOTO);
    }

    /** Kembali (back) lalu simpan lagi foto yang sudah ada di laporan: koreksi angka dengan foto itu, bukan "tanpa foto". */
    public function test_simpan_lagi_foto_yang_sama_tidak_menyebut_tanpa_foto(): void
    {
        Storage::fake('laporan')->put('x.jpg', 'x');
        Gudang::untuk($this->u)->simpanLaporan($this->toko, '2026-12', $this->isiNol(), 'foto', 'x.jpg');
        $nama = DB::table('stores')->where('id', $this->toko)->value('nama');

        $this->post(route('laporan.simpan', $this->toko), ['item' => $this->isiNol(), 'sumber' => 'foto', 'berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.index', ['sorot' => $this->toko]))
            ->assertSessionHas('toast', fn ($t) => str_starts_with($t, 'Laporan '.$nama.' tersimpan') && ! str_contains($t, 'tanpa foto'));

        $this->assertSame('x.jpg', DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $this->toko)->where('periode', '2026-12')->value('foto_path'));
    }

    public function test_simpan_lagi_foto_yang_sama_tapi_berkasnya_hilang_ke_unggah(): void
    {
        Storage::fake('laporan');
        Gudang::untuk($this->u)->simpanLaporan($this->toko, '2026-12', $this->isiNol(), 'foto', 'x.jpg');

        $this->post(route('laporan.simpan', $this->toko), ['item' => $this->isiNol(), 'sumber' => 'foto', 'berkas' => 'x.jpg'])
            ->assertRedirect(route('laporan.isi', ['toko' => $this->toko, 'cara' => 'foto']))
            ->assertSessionHas('toast', LaporanController::FOTO_HILANG);
    }

    public function test_pesan_foto_diganti_tidak_menuduh_perangkat_lain(): void
    {
        $this->assertSame('Foto toko ini sudah diganti dengan unggahan yang lebih baru. Cek hasil bacanya sebelum menyimpan.', LaporanController::FOTO_DIGANTI);
    }

    public function test_baca_ulang_foto_yang_sudah_diganti_perangkat_lain_kembali_ke_foto(): void
    {
        $this->fotoDiBaris('baru.jpg');
        Http::fake();

        $this->post(route('laporan.baca-ulang', $this->toko), ['berkas' => 'lama.jpg'])
            ->assertRedirect(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'baru.jpg']))
            ->assertSessionHas('toast', LaporanController::FOTO_DIGANTI);

        Http::assertNothingSent();
        $this->assertSame(0, FotoSementara::ambil($this->u->id, $this->toko)['ulang']);
    }

    public function test_simpan_dengan_berkas_yang_sama_tetap_tersimpan(): void
    {
        $this->fotoDiBaris('sama.jpg');

        $this->post(route('laporan.simpan', $this->toko), ['item' => $this->isiNol(), 'sumber' => 'foto', 'berkas' => 'sama.jpg'])->assertRedirect(route('laporan.index', ['sorot' => $this->toko]));

        $this->assertSame('sama.jpg', DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $this->toko)->where('periode', '2026-12')->value('foto_path'));
    }

    public function test_halaman_foto_mengirim_nama_berkas(): void
    {
        $this->fotoDiBaris('tampil.jpg');

        $this->get(route('laporan.foto', ['toko' => $this->toko, 'berkas' => 'tampil.jpg']))->assertInertia(fn ($p) => $p->where('foto.berkas', 'tampil.jpg'));
    }

    /** Nama asli berkas dari perangkat bisa berisi UTF-8 rusak: unggahan (yang sudah memakai kuota AI) tetap tersimpan. */
    public function test_nama_berkas_utf8_rusak_tetap_tersimpan(): void
    {
        FotoSementara::simpan($this->u->id, $this->toko, ['berkas' => 'aman.jpg', 'nama' => "nota\xB1.jpg", 'ulang' => 0, 'periode' => '2026-12', 'baca' => []]);

        $this->assertSame('aman.jpg', FotoSementara::ambil($this->u->id, $this->toko)['berkas']);
    }

    public function test_akun_lain_tidak_bisa_membuka_foto_yang_belum_disimpan(): void
    {
        $this->fotoDiBaris('punya-a.jpg');
        $this->get(route('laporan.berkas', 'punya-a.jpg'))->assertOk();

        $this->actingAs(User::factory()->create(['is_demo' => true]))->get(route('laporan.berkas', 'punya-a.jpg'))->assertNotFound();
    }

    /** Unggahan yang berkasnya sudah hilang dari penyimpanan tidak boleh masuk laporan. */
    public function test_simpan_dengan_foto_yang_berkasnya_sudah_hilang_ditolak(): void
    {
        Storage::fake('laporan');
        $belum = collect(Siklus::rekap(Gudang::untuk($this->u)->semua(), '2026-12'))->firstWhere('tokoId', $this->toko);
        $isi = collect($belum['baris'])->mapWithKeys(fn ($b) => [$b['produkId'] => ['sisa' => 0, 'retur' => 0]])->all();

        FotoSementara::simpan($this->u->id, $this->toko, ['berkas' => 'sudah-hilang.jpg', 'nama' => 'nota.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => []]);
        $this->post(route('laporan.simpan', $this->toko), ['item' => $isi, 'sumber' => 'foto'])
            ->assertRedirect(route('laporan.isi', ['toko' => $this->toko, 'cara' => 'foto']))
            ->assertSessionHas('toast', 'Foto nota sudah tidak tersimpan. Unggah ulang fotonya.');

        $this->assertSame(0, DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $this->toko)->where('periode', '2026-12')->count());
    }

    /** Dua tab pada toko yang sama tidak saling menimpa: permintaan foto diantrekan per sesi. */
    public function test_rute_foto_dikunci_per_sesi(): void
    {
        // Kunci harus bertahan selama baca AI terlama (batas waktu AI + unggah/simpan berkas), dan simpan harus bisa menunggunya.
        $ai = (int) config('takar.llm.timeout');
        $rute = fn ($nama) => app('router')->getRoutes()->getByName($nama);
        foreach (['laporan.unggah', 'laporan.baca-ulang', 'laporan.simpan'] as $nama) {
            $this->assertGreaterThan($ai, $rute($nama)->locksFor(), $nama);
            $this->assertGreaterThan($ai, $rute($nama)->waitsFor(), $nama);
        }
    }

    /** Batas waktu PHP web di production 30 detik: rute foto (tunggu kunci + baca AI) diberi waktu lebih panjang sebelum sesi dikunci. */
    public function test_rute_foto_diberi_waktu_lebih_panjang_dari_tunggu_kunci_dan_baca_ai(): void
    {
        set_time_limit(30);
        $this->get(route('laporan.index'))->assertOk();
        $this->assertSame('30', ini_get('max_execution_time'), 'rute lain tidak berubah');

        $this->post(route('laporan.simpan', $this->toko), ['item' => [], 'sumber' => 'form']);
        $rute = app('router')->getRoutes()->getByName('laporan.simpan');
        $this->assertGreaterThan($rute->waitsFor() + (int) config('takar.llm.timeout'), (int) ini_get('max_execution_time'));
        set_time_limit(0);
    }

    /** Tab lain masih membaca foto lebih lama dari batas tunggu: kembali dengan pesan, bukan galat server. */
    public function test_menunggu_kunci_terlalu_lama_kembali_dengan_pesan(): void
    {
        Route::middleware('web')->post('/laporan/uji-kunci', fn () => throw new LockTimeoutException)->name('laporan.uji-kunci');

        $this->from(route('laporan.isi', $this->toko))->post('/laporan/uji-kunci', [], ['X-Inertia' => 'true'])
            ->assertRedirect(route('laporan.isi', $this->toko))
            ->assertSessionHas('toast', 'Masih membaca foto di tab lain. Coba lagi sebentar lagi.');
    }

    /** Penyimpanan putus sebentar saat memeriksa foto: laporan tetap tersimpan dengan fotonya, bukan galat server. */
    public function test_simpan_tetap_jalan_bila_pemeriksaan_foto_gagal(): void
    {
        $rusak = Mockery::mock(FilesystemAdapter::class);
        $rusak->shouldReceive('exists')->andThrow(UnableToCheckExistence::forLocation('ada.jpg'));
        Storage::set('laporan', $rusak);
        $belum = collect(Siklus::rekap(Gudang::untuk($this->u)->semua(), '2026-12'))->firstWhere('tokoId', $this->toko);
        $isi = collect($belum['baris'])->mapWithKeys(fn ($b) => [$b['produkId'] => ['sisa' => 0, 'retur' => 0]])->all();

        FotoSementara::simpan($this->u->id, $this->toko, ['berkas' => 'ada.jpg', 'nama' => 'nota.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => []]);
        $this->post(route('laporan.simpan', $this->toko), ['item' => $isi, 'sumber' => 'foto'])->assertSessionHasNoErrors()->assertRedirect();

        $this->assertSame('ada.jpg', DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $this->toko)->where('periode', '2026-12')->value('foto_path'));
    }

    public function test_akun_lain_tidak_bisa_membuka_foto(): void
    {
        Storage::fake('laporan');
        Storage::disk('laporan')->put('nota-u.jpg', 'gambar');
        DB::table('stock_reports')->where('user_id', $this->u->id)->limit(1)->update(['foto_path' => 'nota-u.jpg']);
        $this->get(route('laporan.berkas', 'nota-u.jpg'))->assertOk();

        $this->actingAs(User::factory()->create(['is_demo' => true]))->get(route('laporan.berkas', 'nota-u.jpg'))->assertNotFound();
    }

    public function test_bucket_tidak_bisa_dihubungi_saat_unggah(): void
    {
        $rusak = Mockery::mock(FilesystemAdapter::class);
        $rusak->shouldReceive('putFileAs')->andThrow(UnableToWriteFile::atLocation('x.jpg', 'koneksi terputus'));
        Storage::set('laporan', $rusak);
        $sebelum = DB::table('stock_reports')->count();

        $this->from(route('laporan.isi', ['toko' => $this->toko, 'cara' => 'foto']))
            ->post(route('laporan.unggah', $this->toko), ['foto' => UploadedFile::fake()->image('nota.jpg')])
            ->assertRedirect(route('laporan.isi', ['toko' => $this->toko, 'cara' => 'foto']))
            ->assertSessionHasErrors(['foto' => 'Foto belum bisa disimpan. Coba lagi.']);
        $this->assertNull(FotoSementara::ambil($this->u->id, $this->toko));
        $this->assertSame($sebelum, DB::table('stock_reports')->count());
    }
}
