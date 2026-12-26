<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\Gudang;
use App\Support\IsiDemo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Penulis bersamaan: dua tab polling tugas yang sama. */
class GudangBalapanTest extends TestCase
{
    use SegarkanDatabase;

    public function test_tugas_sudah_diterapkan_tab_lain_tidak_membuat_data_kosong(): void
    {
        Carbon::setTestNow('2027-01-10 09:00:00');
        $u = User::factory()->create();
        IsiDemo::isi($u, now());
        // Tugas yang sudah lewat waktunya tapi belum diterapkan.
        DB::table('agent_tasks')->where('user_id', $u->id)->where('nomor', 24)->update(['diterapkan' => false]);

        // Tab lain menerapkannya tepat sesudah tab ini membaca daftar tugas.
        $sudah = false;
        DB::listen(function ($q) use (&$sudah, $u) {
            // Kueri daftar tugas (select * ... order by nomor) baru saja dijalankan.
            if (! $sudah && str_starts_with($q->sql, 'select *') && str_contains($q->sql, 'agent_tasks') && str_contains($q->sql, 'nomor')) {
                $sudah = true;
                DB::table('agent_tasks')->where('user_id', $u->id)->update(['diterapkan' => true]);
            }
        });

        $d = Gudang::untuk($u)->semua();
        $this->assertCount(15, $d['toko']);
    }
}
