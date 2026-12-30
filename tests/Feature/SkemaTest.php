<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\Gudang;
use App\Support\IsiAwal;
use App\Support\IsiDemo;
use Illuminate\Support\Carbon;
use Tests\SegarkanDatabase;
use Tests\TestCase;

class SkemaTest extends TestCase
{
    use SegarkanDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    /** Urutkan kunci asosiatif secara rekursif supaya perbandingan tidak bergantung urutan kolom. */
    private static function rapikan(mixed $x): mixed
    {
        if (! is_array($x)) {
            return $x;
        }
        $x = array_map(self::rapikan(...), $x);
        if (! array_is_list($x)) {
            ksort($x);
        }

        return $x;
    }

    public function test_isi_demo_menghasilkan_data_yang_sama_dengan_contoh(): void
    {
        Carbon::setTestNow('2027-01-02 09:00:00'); // draf kiriman berangkat dua hari lagi = 4 Januari, sama dengan contoh
        $u = User::factory()->create();
        IsiDemo::isi($u, now());

        $harap = IsiAwal::buat();
        unset($harap['berikut']);

        $this->assertSame(self::rapikan($harap), self::rapikan(Gudang::untuk($u)->semua()));
    }

    public function test_isi_demo_tanpa_tanggal_masa_depan(): void
    {
        foreach (['2027-01-01 07:00:00', '2027-01-31 21:00:00', '2027-03-15 09:00:00'] as $jam) {
            Carbon::setTestNow($jam);
            $u = User::factory()->create();
            IsiDemo::isi($u, now());
            $d = Gudang::untuk($u)->semua();
            $kini = now()->toDateTimeString();

            $waktu = [
                ...array_column(array_filter($d['kiriman'], fn ($k) => $k['status'] === 'dikirim'), 'tanggal'),
                ...array_column($d['laporan'], 'dikonfirmasi'),
                ...array_column($d['tagihan'], 'dibuat'),
                ...array_filter(array_column($d['tagihan'], 'lunas')),
                ...array_column($d['tugas'], 'mulai'),
                ...array_column($d['riwayat'], 'waktu'),
            ];
            $this->assertNotEmpty($waktu);
            foreach ($waktu as $w) {
                $this->assertLessThanOrEqual($kini, $w, "{$w} di masa depan untuk jam {$jam}");
            }
            // Data contoh bergeser utuh: bulan tagihan terbaru = bulan lalu terhadap tanggal daftar.
            $this->assertSame(now()->subMonthNoOverflow()->format('Y-m'), max(array_column($d['tagihan'], 'periode')), $jam);
            $this->assertCount(15, $d['toko']);
        }
    }

    public function test_dua_akun_demo_tidak_berbagi_data(): void
    {
        Carbon::setTestNow('2027-01-10 09:00:00');
        [$a, $b] = User::factory()->count(2)->create();
        IsiDemo::isi($a, now());
        IsiDemo::isi($b, now());

        $da = Gudang::untuk($a)->semua();
        $db = Gudang::untuk($b)->semua();
        $this->assertCount(15, $db['toko']);
        $this->assertSame([], array_intersect(array_keys($da['toko']), array_keys($db['toko'])));
        foreach ($db['tagihan'] as $t) {
            $this->assertArrayHasKey($t['tokoId'], $db['toko']);
        }
        foreach ($db['kiriman'] as $k) {
            $this->assertArrayHasKey($k['tokoId'], $db['toko']);
            foreach ($k['item'] as $i) {
                $this->assertArrayHasKey($i['produkId'], $db['produk']);
            }
        }
    }
}
