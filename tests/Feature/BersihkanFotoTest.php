<?php

namespace Tests\Feature;

use App\Http\Controllers\LaporanController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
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
}
