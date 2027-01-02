<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\Gudang;
use App\Support\IsiDemo;
use App\Support\Siklus;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Layar menunjuk langkah yang bisa dikerjakan: tagihan belum dikirim, bulan tanpa titipan, awal bulan, dan angka yang sama di semua tempat. */
class LangkahBerikutnyaTest extends TestCase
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

    /** Lapor semua toko Desember; kembalikan id toko yang tagihannya masih draf. @return list<int> */
    private function laporSemua(): array
    {
        $g = Gudang::untuk($this->u);
        foreach (Siklus::rekap($g->semua(), '2026-12') as $tid => $r) {
            if (in_array($r['status'], ['belum_lapor', 'janggal'], true)) {
                $g->simpanLaporan($tid, '2026-12', array_map(fn ($b) => ['sisa' => 0, 'retur' => 0], $r['baris']), 'form');
            }
        }

        return array_values(array_column(array_filter(Gudang::untuk($this->u)->tagihan('2026-12'), fn ($t) => $t['status'] === 'draft'), 'tokoId'));
    }

    public function test_keputusan_terakhir_tetap_di_bulan_itu_supaya_bisa_dikirim(): void
    {
        $draf = $this->laporSemua();
        $terakhir = array_pop($draf);
        $this->from(route('persetujuan.index'))->post(route('persetujuan.setujui'), ['toko' => $draf])->assertRedirect(route('persetujuan.index'));
        $this->from(route('persetujuan.index'))->post(route('persetujuan.setujui'), ['toko' => [$terakhir]])
            ->assertRedirect(route('persetujuan.index', ['periode' => '2026-12']));
        $this->assertSame('2027-01', Gudang::untuk($this->u)->periodeAktif());
    }

    public function test_tagihan_belum_dikirim_tetap_diingatkan_setelah_bulan_berganti(): void
    {
        $draf = $this->laporSemua();
        $this->post(route('persetujuan.setujui'), ['toko' => $draf]);
        $n = count($draf);
        $tuju = route('persetujuan.index', ['periode' => '2026-12']);

        $this->get(route('dashboard'))->assertInertia(fn ($p) => $p
            ->where('periode.kode', '2027-01')
            ->where('tugas.0.id', 'kirim-2026-12')->where('tugas.0.href', $tuju)->where('tugas.0.toko.nama', $n.' tagihan Desember')
            ->where('agen.belumDikirim', ['jumlah' => $n, 'periode' => '2026-12'])
            ->where('aplikasi.badge.kirim', $n)
            ->where('aplikasi.notifikasi', fn ($x) => collect($x)->firstWhere('id', 'kirim-2026-12')['href'] === $tuju));
        $this->get(route('persetujuan.index'))->assertInertia(fn ($p) => $p->where('periode.kode', '2027-01')->where('belumDikirimLain.0.jumlah', $n));
        $this->get($tuju)->assertInertia(fn ($p) => $p->where('belumDikirimLain', []));

        // Setelah semuanya ditandai terkirim, pengingatnya hilang.
        foreach ($draf as $toko) {
            $this->post(route('tagihan.terkirim', Gudang::untuk($this->u)->idTagihan($toko, '2026-12')));
        }
        $this->get(route('dashboard'))->assertInertia(fn ($p) => $p->where('aplikasi.badge.kirim', 0)->where('ringkasan.belumDikirim', [])
            ->where('tugas', fn ($t) => ! collect($t)->contains('jenis', 'kirim')));
    }

    public function test_bulan_tanpa_titipan_diarahkan_mencatat_kiriman(): void
    {
        DB::table('shipments')->where('user_id', $this->u->id)->delete();
        DB::table('stock_reports')->where('user_id', $this->u->id)->delete();
        DB::table('invoices')->where('user_id', $this->u->id)->delete();

        $this->get(route('agen.show', collect(Gudang::untuk($this->u)->tugas())->firstWhere('jenis', 'tagih')['id']))->assertInertia(fn ($p) => $p->where('tugas.perluKiriman', true));
        $this->get(route('dashboard'))->assertInertia(fn ($p) => $p->where('ringkasan.adaTitipan', false)->has('tugas', 1)
            ->where('tugas.0.judul', 'Catat kiriman')->where('tugas.0.href', route('kiriman.create')));
    }

    public function test_laporan_sisa_baru_diminta_menjelang_akhir_bulan(): void
    {
        DB::table('stock_reports')->where('user_id', $this->u->id)->where('periode', '2026-12')->delete();
        DB::table('invoices')->where('user_id', $this->u->id)->where('periode', '2026-12')->delete();
        $jumlah = fn () => collect($this->get(route('dashboard'))->viewData('page')['props']['tugas'])->where('jenis', 'belum_lapor')->count();
        $badge = fn () => $this->get(route('dashboard'))->viewData('page')['props']['aplikasi']['badge']['laporan'];

        Carbon::setTestNow('2026-12-23 08:00:00');
        $this->assertSame([0, 0], [$jumlah(), $badge()]);
        $this->get(route('laporan.index'))->assertInertia(fn ($p) => $p->where('jadwal', ['waktunya' => false, 'mulai' => '24 Desember']));

        foreach (['2026-12-24 08:00:00', '2027-01-03 08:00:00'] as $jam) {
            Carbon::setTestNow($jam);
            $this->assertSame([15, 15], [$jumlah(), $badge()]);
        }
    }

    public function test_jumlah_telat_dan_toko_belum_beres_sama_di_semua_tempat(): void
    {
        $this->get(route('dashboard'))->assertInertia(function ($p) {
            $x = $p->toArray()['props'];
            $telat = collect($x['tugas'])->where('jenis', 'telat')->values();
            $this->assertGreaterThan(1, $x['ringkasan']['tagihanTelat']);
            $this->assertCount(1, $telat);
            $this->assertSame($x['ringkasan']['tagihanTelat'].' toko telat bayar', $telat[0]['toko']['nama']);
            $this->assertSame($x['ringkasan']['tagihanTelat'], $x['aplikasi']['badge']['tagihan']);
            $this->assertSame($x['ringkasan']['belumLapor'] + $x['ringkasan']['janggal'], $x['aplikasi']['badge']['laporan']);
        });
    }
}
