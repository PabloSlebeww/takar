<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\Gudang;
use App\Support\IsiDemo;
use App\Support\Siklus;
use Illuminate\Support\Carbon;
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

    /** Lapor semua toko Desember yang belum lapor, lalu setujui semua draf tagihan Desember. */
    private function selesaikanDesember(): void
    {
        $g = Gudang::untuk($this->u);
        foreach (Siklus::rekap($g->semua(), '2026-12') as $tid => $r) {
            if ($r['status'] === 'belum_lapor') {
                $g->simpanLaporan($tid, '2026-12', array_map(fn ($b) => ['sisa' => 0, 'retur' => 0], $r['baris']), 'form');
            }
        }
        $draf = array_filter(Gudang::untuk($this->u)->tagihan('2026-12'), fn ($t) => $t['status'] === 'draft');
        Gudang::untuk($this->u)->ubahStatusTagihan(array_map(fn ($t) => [$t['tokoId'], '2026-12'], array_values($draf)), 'approved');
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
}
