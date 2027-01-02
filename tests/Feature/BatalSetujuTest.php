<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\Gudang;
use App\Support\IsiDemo;
use Illuminate\Support\Facades\DB;
use Tests\PakaiDataContoh;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Persetujuan bisa dibatalkan selama tagihannya belum ditandai terkirim; sesudah itu tidak. */
class BatalSetujuTest extends TestCase
{
    use PakaiDataContoh, SegarkanDatabase;

    private User $u;

    private int $toko;

    protected function setUp(): void
    {
        parent::setUp();
        $this->u = $this->masukDenganDataContoh();
        $this->toko = collect(Gudang::untuk($this->u)->tagihan('2026-12'))->firstWhere('status', 'draft')['tokoId'];
    }

    private function tagihan(): array
    {
        return Gudang::untuk($this->u)->cariTagihan($this->toko, '2026-12');
    }

    private function setujui(): void
    {
        $this->post('/persetujuan/setujui', ['toko' => [$this->toko]])->assertRedirect();
        $this->assertSame('approved', $this->tagihan()['status']);
    }

    public function test_batal_setuju_kembali_jadi_draf_dan_tercatat(): void
    {
        $sebelum = (array) DB::table('invoices')->where('user_id', $this->u->id)->where('store_id', $this->toko)->where('periode', '2026-12')->first();
        $this->setujui();
        $this->post("/persetujuan/{$this->toko}/batal")->assertRedirect()->assertSessionHas('toast', fn ($t) => str_contains($t, 'dibatalkan'));

        $sesudah = (array) DB::table('invoices')->where('id', $sebelum['id'])->first();
        unset($sebelum['updated_at'], $sesudah['updated_at']);
        $this->assertSame($sebelum, $sesudah);
        $this->assertSame(1, DB::table('audit_logs')->where('user_id', $this->u->id)->where('aksi', 'tagihan.batal_setuju')->count());
        $this->setujui();
    }

    public function test_tautan_nota_mati_dan_laporan_terbuka_lagi(): void
    {
        $this->setujui();
        $url = Gudang::untuk($this->u)->tautanNota($this->tagihan());
        $this->get($url)->assertInertia(fn ($p) => $p->where('nota.berlaku', true));
        $this->assertTrue($this->terkunci());

        $this->post("/persetujuan/{$this->toko}/batal");
        $this->get($url)->assertInertia(fn ($p) => $p->where('nota.berlaku', false));
        $this->assertFalse($this->terkunci());
    }

    private function terkunci(): bool
    {
        return in_array($this->tagihan()['status'], Gudang::STATUS_TERKUNCI, true);
    }

    public function test_yang_sudah_terkirim_atau_lunas_tidak_bisa_dibatalkan(): void
    {
        $this->setujui();
        $g = Gudang::untuk($this->u);
        foreach (['sent', 'paid'] as $status) {
            $g->ubahStatusTagihan([[$this->toko, '2026-12']], $status);
            $this->post("/persetujuan/{$this->toko}/batal")->assertSessionHas('toast', fn ($t) => str_contains($t, 'tidak bisa dibatalkan'));
            $this->assertSame($status, $this->tagihan()['status']);
        }
    }

    public function test_draf_dan_toko_akun_lain_tidak_berubah(): void
    {
        $this->post("/persetujuan/{$this->toko}/batal");
        $this->assertSame('draft', $this->tagihan()['status']);

        $this->setujui();
        $lain = User::factory()->create(['email_verified_at' => now()]);
        IsiDemo::isi($lain, now());
        $this->actingAs($lain)->post("/persetujuan/{$this->toko}/batal");
        $this->assertSame('approved', $this->tagihan()['status']);
    }

    public function test_bulan_aktif_ikut_mundur_saat_keputusan_terakhir_dibatalkan(): void
    {
        $g = Gudang::untuk($this->u);
        $this->travelTo('2027-01-05 09:00:00');
        $draf = collect($g->tagihan('2026-12'))->where('status', 'draft')->pluck('tokoId');
        $this->post('/persetujuan/setujui?periode=2026-12', ['toko' => $draf->all()]);
        $this->post("/persetujuan/{$this->toko}/batal?periode=2026-12")->assertRedirect();
        $this->assertSame('draft', $this->tagihan()['status']);
        $this->assertSame('2026-12', Gudang::untuk($this->u)->periodeAktif());
    }
}
