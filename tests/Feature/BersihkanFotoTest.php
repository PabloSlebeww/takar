<?php

namespace Tests\Feature;

use App\Http\Controllers\LaporanController;
use App\Support\FotoSementara;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use League\Flysystem\UnableToRetrieveMetadata;
use Tests\PakaiDataContoh;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** takar:bersihkan-foto: foto nota yang tidak dipakai laporan mana pun dan berumur lebih dari sehari dihapus. */
class BersihkanFotoTest extends TestCase
{
    use PakaiDataContoh, SegarkanDatabase;

    public function test_hanya_foto_yatim_berumur_lebih_dari_sehari_yang_dihapus(): void
    {
        $disk = Storage::fake(LaporanController::DISK);
        $u = $this->masukDenganDataContoh();
        foreach (['dipakai.jpg', 'yatim-lama.jpg', 'yatim-baru.jpg'] as $berkas) {
            $disk->put($berkas, 'x');
        }
        touch($disk->path('dipakai.jpg'), now()->subDays(3)->getTimestamp());
        touch($disk->path('yatim-lama.jpg'), now()->subDays(3)->getTimestamp());
        touch($disk->path('yatim-baru.jpg'), now()->subHour()->getTimestamp());
        DB::table('stock_reports')->where('user_id', $u->id)->limit(1)->update(['foto_path' => 'dipakai.jpg']);

        $this->artisan('takar:bersihkan-foto')->expectsOutput('1 foto yatim dihapus.')->assertSuccessful();

        $disk->assertExists('dipakai.jpg');
        $disk->assertExists('yatim-baru.jpg');
        $disk->assertMissing('yatim-lama.jpg');
    }

    /** Unggahan yang ditinggalkan tanpa disimpan tidak menumpuk: barisnya disapu setelah sehari, berkasnya ikut sebagai foto yatim. */
    public function test_baris_foto_sementara_lebih_dari_sehari_disapu(): void
    {
        Storage::fake(LaporanController::DISK);
        $u = $this->masukDenganDataContoh();
        [$lama, $baru] = DB::table('stores')->where('user_id', $u->id)->limit(2)->pluck('id')->all();
        FotoSementara::simpan($u->id, $lama, ['berkas' => 'lama.jpg', 'nama' => 'a.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => []]);
        $this->travel(25)->hours();
        FotoSementara::simpan($u->id, $baru, ['berkas' => 'baru.jpg', 'nama' => 'b.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => []]);

        $this->artisan('takar:bersihkan-foto')->assertSuccessful();

        $this->assertSame(['baru.jpg'], FotoSementara::berkasMilik($u->id));
    }

    /** Laporan disimpan tepat di antara dua bacaan pembersih (unggahan pindah ke laporan): berkasnya harus tetap terhitung dipakai. */
    public function test_simpan_di_antara_dua_kueri_pembersih_tidak_menyapu_berkasnya(): void
    {
        $disk = Storage::fake(LaporanController::DISK);
        $u = $this->masukDenganDataContoh();
        [$a, $b] = DB::table('stock_reports')->where('user_id', $u->id)->limit(2)->pluck('id')->all();
        DB::table('stock_reports')->where('id', $a)->update(['foto_path' => 'dipakai.jpg']);
        $toko = (int) DB::table('stores')->where('user_id', $u->id)->value('id');
        FotoSementara::simpan($u->id, $toko, ['berkas' => 'pindah.jpg', 'nama' => 'n.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => []]);
        foreach (['dipakai.jpg', 'pindah.jpg'] as $berkas) {
            $disk->put($berkas, 'x');
            touch($disk->path($berkas), now()->subDays(3)->getTimestamp());
        }
        $sudah = false;
        DB::listen(function ($q) use (&$sudah, $u, $toko, $b) {
            if ($sudah || ! str_starts_with(strtolower($q->sql), 'select') || ! preg_match('/foto_sementara|stock_reports/', $q->sql)) {
                return;
            }
            $sudah = true;
            FotoSementara::lupa($u->id, $toko);
            DB::table('stock_reports')->where('id', $b)->update(['foto_path' => 'pindah.jpg']);
        });

        $this->artisan('takar:bersihkan-foto')->assertSuccessful();

        $disk->assertExists('pindah.jpg');
    }

    /** Baca ulang memperbarui baris tanpa memperbarui umur berkas: berkas lama dari unggahan yang masih ada tidak disapu. */
    public function test_berkas_lama_dengan_baris_yang_baru_diperbarui_selamat(): void
    {
        $disk = Storage::fake(LaporanController::DISK);
        $u = $this->masukDenganDataContoh();
        DB::table('stock_reports')->where('user_id', $u->id)->limit(1)->update(['foto_path' => 'dipakai.jpg']);
        FotoSementara::simpan($u->id, (int) DB::table('stores')->where('user_id', $u->id)->value('id'), ['berkas' => 'dibaca-ulang.jpg', 'nama' => 'n.jpg', 'ulang' => 1, 'periode' => '2026-12', 'baca' => []]);
        foreach (['dipakai.jpg', 'dibaca-ulang.jpg'] as $berkas) {
            $disk->put($berkas, 'x');
            touch($disk->path($berkas), now()->subDays(3)->getTimestamp());
        }

        $this->artisan('takar:bersihkan-foto')->assertSuccessful();

        $disk->assertExists('dibaca-ulang.jpg');
    }

    /** Database kosong (layanan baru, migrate:fresh, tengah pemulihan) tidak boleh berarti semua foto yatim. */
    public function test_tidak_menghapus_apa_pun_bila_tidak_ada_laporan_berfoto(): void
    {
        $disk = Storage::fake(LaporanController::DISK);
        $disk->put('nota-x.jpg', 'x');
        touch($disk->path('nota-x.jpg'), now()->subDays(3)->getTimestamp());

        $this->artisan('takar:bersihkan-foto')->expectsOutputToContain('Dilewati')->assertSuccessful();

        $disk->assertExists('nota-x.jpg');
    }

    /** Terlalu banyak calon hapus dalam satu malam adalah tanda ada yang salah; tidak ada yang dihapus. */
    public function test_tidak_menghapus_bila_calon_terlalu_banyak(): void
    {
        $disk = Storage::fake(LaporanController::DISK);
        $u = $this->masukDenganDataContoh();
        $disk->put('dipakai.jpg', 'x');
        DB::table('stock_reports')->where('user_id', $u->id)->limit(1)->update(['foto_path' => 'dipakai.jpg']);
        foreach (range(1, 51) as $i) {
            $disk->put("yatim-{$i}.jpg", 'x');
            touch($disk->path("yatim-{$i}.jpg"), now()->subDays(3)->getTimestamp());
        }

        $this->artisan('takar:bersihkan-foto')->expectsOutputToContain('Dilewati')->assertSuccessful();

        $disk->assertExists('yatim-1.jpg');
    }

    /** Satu berkas yang gagal dibaca (penyimpanan putus sebentar, berkas diganti saat berjalan) tidak menghentikan yang lain. */
    public function test_satu_berkas_bermasalah_tidak_menghentikan_pembersihan(): void
    {
        $u = $this->masukDenganDataContoh();
        DB::table('stock_reports')->where('user_id', $u->id)->limit(1)->update(['foto_path' => 'dipakai.jpg']);
        $disk = \Mockery::mock(FilesystemAdapter::class);
        $disk->shouldReceive('allFiles')->andReturn(['dipakai.jpg', 'rusak.jpg', 'yatim.jpg']);
        $disk->shouldReceive('lastModified')->with('rusak.jpg')->andThrow(UnableToRetrieveMetadata::lastModified('rusak.jpg', 'koneksi terputus'));
        $disk->shouldReceive('lastModified')->with('yatim.jpg')->andReturn(now()->subDays(3)->getTimestamp());
        $disk->shouldReceive('delete')->once()->with('yatim.jpg')->andReturn(true);
        Storage::set(LaporanController::DISK, $disk);

        $this->artisan('takar:bersihkan-foto')->expectsOutput('1 foto yatim dihapus.')->assertSuccessful();
    }
}
