<?php

namespace Tests\Feature;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** takar:cadangkan: mysqldump terkompresi ke disk `cadangan`, menyimpan 14 berkas terbaru. */
class CadangkanTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('cadangan');
        Carbon::setTestNow('2026-12-27 02:00:00');
        config(['database.connections.mysql' => [...config('database.connections.mysql'), 'host' => 'db.internal', 'port' => '3306', 'database' => 'takar', 'username' => 'takar', 'password' => 'rahasia']]);
    }

    public function test_menulis_satu_berkas_sql_gz_dari_mysqldump(): void
    {
        Process::fake(['*' => Process::result(output: "-- dump\nCREATE TABLE stores (id int);\n")]);

        $this->artisan('takar:cadangkan')->assertSuccessful();

        Process::assertRan(fn ($p) => in_array('--single-transaction', (array) $p->command, true)
            && in_array('takar', (array) $p->command, true)
            && ! str_contains(implode(' ', (array) $p->command), 'rahasia')
            && ($p->environment['MYSQL_PWD'] ?? null) === 'rahasia');
        Storage::disk('cadangan')->assertExists('takar-20261227-0200.sql.gz');
        $this->assertSame("-- dump\nCREATE TABLE stores (id int);\n", gzdecode(Storage::disk('cadangan')->get('takar-20261227-0200.sql.gz')));
    }

    public function test_menyimpan_empat_belas_berkas_terbaru(): void
    {
        Process::fake(['*' => Process::result(output: 'dump')]);
        for ($i = 1; $i <= 16; $i++) {
            Storage::disk('cadangan')->put(sprintf('takar-202612%02d-0200.sql.gz', $i), 'lama');
        }
        Storage::disk('cadangan')->put('catatan.txt', 'bukan cadangan');

        $this->artisan('takar:cadangkan')->assertSuccessful();

        $sisa = collect(Storage::disk('cadangan')->files())->filter(fn ($f) => str_ends_with($f, '.sql.gz'))->sort()->values();
        $this->assertCount(14, $sisa);
        $this->assertSame('takar-20261204-0200.sql.gz', $sisa->first());
        $this->assertSame('takar-20261227-0200.sql.gz', $sisa->last());
        Storage::disk('cadangan')->assertExists('catatan.txt');
    }

    public function test_mysqldump_gagal_tidak_menulis_dan_tidak_menghapus(): void
    {
        Process::fake(['*' => Process::result(errorOutput: 'Access denied', exitCode: 2)]);
        for ($i = 1; $i <= 16; $i++) {
            Storage::disk('cadangan')->put(sprintf('takar-202612%02d-0200.sql.gz', $i), 'lama');
        }

        $this->artisan('takar:cadangkan')->assertFailed();

        $this->assertCount(16, Storage::disk('cadangan')->files());
    }

    public function test_dijadwalkan_tiap_malam_jam_dua(): void
    {
        $jadwal = collect(app(Schedule::class)->events())->first(fn ($e) => str_contains($e->command ?? '', 'takar:cadangkan'));
        $this->assertNotNull($jadwal);
        $this->assertSame('0 2 * * *', $jadwal->expression);
    }
}
