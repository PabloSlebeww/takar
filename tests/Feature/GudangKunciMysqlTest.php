<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\Gudang;
use App\Support\IsiDemo;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\DatabaseTruncation;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Penulisan satu akun berjalan berurutan: setiap transaksi tulis mengunci baris akun lebih dulu, jadi dua tab
 * (atau agen dan pemilik) tidak bisa saling menimpa atau deadlock di kunci celah InnoDB. Perlu MySQL dan
 * data yang benar-benar di-commit (koneksi kedua harus melihatnya), jadi memakai truncation, bukan transaksi.
 */
class GudangKunciMysqlTest extends TestCase
{
    use DatabaseTruncation;

    public function test_penulisan_mengunci_baris_akun(): void
    {
        if (DB::connection()->getDriverName() !== 'mysql') {
            $this->markTestSkipped('Kunci baris hanya bisa diuji di MySQL.');
        }
        Carbon::setTestNow('2027-01-10 09:00:00');
        $u = User::factory()->create();
        IsiDemo::isi($u, now());
        config(['database.connections.kedua' => config('database.connections.'.DB::getDefaultConnection())]);

        $terkunci = null;
        DB::listen(function ($q) use (&$terkunci, $u) {
            if ($terkunci === null && $q->connectionName !== 'kedua' && str_contains($q->sql, 'from `shipments`') && str_contains($q->sql, 'for update')) {
                try {
                    DB::connection('kedua')->select('select id from users where id = ? for update nowait', [$u->id]);
                    $terkunci = false;
                } catch (QueryException) {
                    $terkunci = true;
                }
            }
        });

        $g = Gudang::untuk($u);
        $g->simpanKiriman(null, ['tokoId' => array_key_first($g->semua()['toko']), 'tanggal' => '2027-01-10', 'status' => 'draf', 'item' => [['produkId' => array_key_first($g->semua()['produk']), 'qty' => 2]]]);

        $this->assertTrue($terkunci, 'Baris akun tidak dikunci selama transaksi tulis.');
    }
}
