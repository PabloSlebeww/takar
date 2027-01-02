<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\Gudang;
use App\Support\IsiDemo;
use App\Support\Ringkasan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Tests\PakaiDataContoh;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Nota publik bertanda tangan untuk toko, dan status terkirim yang hanya berubah lewat konfirmasi pemilik. */
class NotaPublikTest extends TestCase
{
    use PakaiDataContoh, SegarkanDatabase;

    private User $u;

    protected function setUp(): void
    {
        parent::setUp();
        $this->u = $this->masukDenganDataContoh();
    }

    /** Draf Desember pertama, disetujui. */
    private function disetujui(): array
    {
        $g = Gudang::untuk($this->u);
        $t = collect($g->tagihan('2026-12'))->firstWhere('status', 'draft');
        $g->ubahStatusTagihan([[$t['tokoId'], '2026-12']], 'approved');

        return Gudang::untuk($this->u)->cariTagihan($t['tokoId'], '2026-12');
    }

    public function test_tautan_bertanda_tangan_menampilkan_nota_tanpa_harga_modal(): void
    {
        $t = $this->disetujui();
        $url = Gudang::untuk($this->u)->tautanNota($t);
        $this->assertStringContainsString('/n/', $url);

        auth()->logout();
        $r = $this->get($url)->assertOk()->assertInertia(fn ($p) => $p->component('NotaPublik')
            ->where('nota.berlaku', true)
            ->where('nota.kode', $t['kode'])
            ->where('nota.total', $t['total'])
            ->has('nota.item', count(array_filter($t['item'], fn ($i) => $i['terjual'] > 0))));
        $this->assertStringNotContainsStringIgnoringCase('modal', json_encode($r->viewData('page')['props']));
    }

    public function test_tanda_tangan_diubah_ditolak(): void
    {
        $url = Gudang::untuk($this->u)->tautanNota($this->disetujui());
        $this->get(preg_replace('/signature=[0-9a-f]{4}/', 'signature=0000', $url))->assertForbidden();
    }

    public function test_tagihan_ditolak_atau_diganti_tidak_berlaku(): void
    {
        $g = Gudang::untuk($this->u);
        $t = collect($g->tagihan('2026-12'))->firstWhere('status', 'draft');
        $url = $g->tautanNota($t);
        $g->ubahStatusTagihan([[$t['tokoId'], '2026-12']], 'rejected', 'Angka salah');

        $this->get($url)->assertOk()->assertInertia(fn ($p) => $p->where('nota.berlaku', false)->missing('nota.total')
            ->where('nota.pesan', 'Nota ini sudah tidak berlaku. Hubungi Keripik & Kue Bu Rina untuk nota terbaru.'));

        // Diganti: tagihan disetujui ulang dengan total lain, tautan lama tidak menampilkan angka baru.
        $t2 = $this->disetujui();
        $lama = Gudang::untuk($this->u)->tautanNota($t2);
        DB::table('invoices')->where('user_id', $this->u->id)->where('kode', $t2['kode'])->update(['total' => $t2['total'] + 1000]);
        $this->get($lama)->assertInertia(fn ($p) => $p->where('nota.berlaku', false));
    }

    public function test_membuka_wa_tidak_mengubah_status(): void
    {
        $t = $this->disetujui();
        $this->assertFalse(Route::has('tagihan.kirim'));
        $this->get('/persetujuan')->assertOk();
        $this->get('/tagihan?periode=2026-12')->assertOk();
        $this->assertSame('approved', Gudang::untuk($this->u)->cariTagihan($t['tokoId'], '2026-12')['status']);
    }

    public function test_konfirmasi_terkirim(): void
    {
        $t = $this->disetujui();
        $id = Gudang::untuk($this->u)->idTagihan($t['tokoId'], '2026-12');
        $this->post(route('tagihan.terkirim', $id))->assertRedirect();

        $baru = Gudang::untuk($this->u)->cariTagihan($t['tokoId'], '2026-12');
        $this->assertSame('sent', $baru['status']);
        $this->assertNotNull($baru['dikirim']);
        $this->assertSame('tagihan.kirim', Gudang::untuk($this->u)->riwayat()[0]['aksi']);
        $this->assertStringContainsString('terkirim', Gudang::untuk($this->u)->riwayat()[0]['kalimat']);
    }

    public function test_akun_lain_tidak_bisa_menandai_terkirim(): void
    {
        $t = $this->disetujui();
        $id = Gudang::untuk($this->u)->idTagihan($t['tokoId'], '2026-12');
        $b = User::factory()->create();
        IsiDemo::isi($b, now());
        $this->actingAs($b)->post(route('tagihan.terkirim', $id))->assertNotFound();
        $this->assertSame('approved', Gudang::untuk($this->u)->cariTagihan($t['tokoId'], '2026-12')['status']);
    }

    public function test_nota_akun_demo_tanpa_nomor_usaha(): void
    {
        $url = Gudang::untuk($this->u)->tautanNota($this->disetujui());
        $this->get($url)->assertInertia(fn ($p) => $p->where('nota.berlaku', true)->whereNot('nota.waUsaha', null));

        $this->u->forceFill(['is_demo' => true])->save();
        auth()->logout();
        $this->get($url)->assertInertia(fn ($p) => $p->where('nota.berlaku', true)->where('nota.waUsaha', null));
    }

    public function test_tautan_tetap_sah_setelah_domain_atau_skema_berganti(): void
    {
        $url = Gudang::untuk($this->u)->tautanNota($this->disetujui());
        $jalur = parse_url($url, PHP_URL_PATH).'?'.parse_url($url, PHP_URL_QUERY);
        $this->get('https://takar.example'.$jalur)->assertOk()->assertInertia(fn ($p) => $p->where('nota.berlaku', true));
    }

    public function test_tanda_tangan_salah_menampilkan_halaman_takar(): void
    {
        $url = Gudang::untuk($this->u)->tautanNota($this->disetujui());
        $this->get(preg_replace('/signature=[0-9a-f]{4}/', 'signature=0000', $url))->assertForbidden()
            ->assertInertia(fn ($p) => $p->component('NotaPublik')->where('nota.berlaku', false));
    }

    public function test_pesan_tagihan_memuat_tautan_nota(): void
    {
        $t = $this->disetujui();
        $this->assertStringContainsString('{tautan_nota}', Gudang::untuk($this->u)->pengaturan()['pesanTagihan']);
        $pesan = app(Ringkasan::class)->pesanTagihan($t);
        $this->assertMatchesRegularExpression('#Lihat nota: http\S+/n/\d+\?#', $pesan);
    }
}
