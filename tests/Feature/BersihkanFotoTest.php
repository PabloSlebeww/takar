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
}
