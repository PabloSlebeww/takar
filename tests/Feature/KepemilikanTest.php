<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\Gudang;
use App\Support\IsiDemo;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use App\Support\Siklus;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

/** Data tiap akun terpisah: id milik akun lain = 404, dan tidak bisa dipakai di form. */
class KepemilikanTest extends TestCase
{
    use RefreshDatabase;

    private User $a;

    private User $b;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2027-01-10 09:00:00');
        [$this->a, $this->b] = User::factory()->count(2)->create();
        IsiDemo::isi($this->a, now());
        IsiDemo::isi($this->b, now());
        Carbon::setTestNow('2026-12-28 14:20:00');
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function milikA(string $jenis): int
    {
        return (int) array_key_first(Gudang::untuk($this->a)->semua()[$jenis]);
    }

    public function test_rute_dengan_id_akun_lain_404(): void
    {
        $toko = $this->milikA('toko');
        $draf = (int) collect(Gudang::untuk($this->a)->semua()['kiriman'])->firstWhere('status', 'draf')['id'];
        $tugas = Gudang::untuk($this->a)->mulaiTugas('Rekap dan tagih semua toko bulan Desember');

        $this->actingAs($this->b);
        $this->get(route('laporan.isi', $toko))->assertNotFound();
        $this->get(route('kiriman.edit', $draf))->assertNotFound();
        $this->post(route('toko.arsip', $toko))->assertNotFound();
        $this->post(route('produk.arsip', $this->milikA('produk')))->assertNotFound();
        $this->get(route('agen.show', $tugas['id']))->assertNotFound();
        $this->assertNull(Gudang::untuk($this->a)->cariToko($toko)['diarsipkan']);
    }

    public function test_foto_nota_akun_lain_404(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('laporan-foto/nota-a.jpg', 'gambar');
        DB::table('stock_reports')->where('user_id', $this->a->id)->limit(1)->update(['foto_path' => 'nota-a.jpg']);

        $this->actingAs($this->a)->get(route('laporan.berkas', 'nota-a.jpg'))->assertOk();
        $this->actingAs($this->b)->get(route('laporan.berkas', 'nota-a.jpg'))->assertNotFound();
    }

    public function test_nama_berkas_unggahan_sendiri_tidak_membuka_foto_akun_lain(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('laporan-foto/rahasia-a.jpg', 'gambar');
        DB::table('stock_reports')->where('user_id', $this->a->id)->limit(1)->update(['foto_path' => 'rahasia-a.jpg']);
        $tokoB = collect(Siklus::rekap(Gudang::untuk($this->b)->semua(), '2026-12'))->firstWhere('status', 'belum_lapor')['tokoId'];

        // B mengunggah berkas yang nama aslinya sama dengan nama simpanan foto A.
        $this->actingAs($this->b)->post(route('laporan.unggah', $tokoB), ['foto' => UploadedFile::fake()->image('rahasia-a.jpg')]);
        $this->get(route('laporan.berkas', 'rahasia-a.jpg'))->assertNotFound();
    }

    public function test_tab_basi_tidak_bisa_menghapus_atau_mengubah_kiriman_yang_sudah_dikirim(): void
    {
        $basi = Gudang::untuk($this->a);
        $draf = collect($basi->semua()['kiriman'])->firstWhere('status', 'draf');
        // Tab lain menandai dikirim.
        Gudang::untuk($this->a)->simpanKiriman($draf['id'], [...$draf, 'tanggal' => '2026-12-28', 'status' => 'dikirim']);

        $this->assertConflict(fn () => $basi->hapusKiriman($draf['id']));
        $this->assertConflict(fn () => $basi->simpanKiriman($draf['id'], [...$draf, 'status' => 'draf']));
        $this->assertSame('dikirim', Gudang::untuk($this->a)->cariKiriman($draf['id'])['status']);
    }

    public function test_tab_basi_tidak_bisa_mengubah_laporan_yang_tagihannya_disetujui(): void
    {
        $basi = Gudang::untuk($this->a);
        $t = collect($basi->semua()['tagihan'])->first(fn ($t) => $t['periode'] === '2026-12' && $t['status'] === 'draft');
        $laporan = $basi->cariLaporan($t['tokoId'], '2026-12');
        Gudang::untuk($this->a)->ubahStatusTagihan([[$t['tokoId'], '2026-12']], 'approved');

        $this->assertConflict(fn () => $basi->simpanLaporan($t['tokoId'], '2026-12', array_map(fn ($x) => ['sisa' => 0, 'retur' => 0], $laporan['item']), 'form'));
        $this->assertSame($laporan['item'], Gudang::untuk($this->a)->cariLaporan($t['tokoId'], '2026-12')['item']);
    }

    private function assertConflict(callable $kerja): void
    {
        try {
            $kerja();
            $this->fail('Seharusnya ditolak (409).');
        } catch (HttpException $e) {
            $this->assertSame(409, $e->getStatusCode());
        }
    }

    public function test_form_tidak_bisa_memakai_produk_akun_lain(): void
    {
        $tokoB = (int) array_key_first(Gudang::untuk($this->b)->semua()['toko']);
        $jumlah = count(Gudang::untuk($this->b)->semua()['kiriman']);

        $this->actingAs($this->b)->post(route('kiriman.store'), [
            'tokoId' => $tokoB, 'tanggal' => '2026-12-28', 'status' => 'draf', 'item' => [['produkId' => $this->milikA('produk'), 'qty' => 5]],
        ])->assertSessionHasErrors('item.0.produkId');
        $this->assertCount($jumlah, Gudang::untuk($this->b)->semua()['kiriman']);
    }

    public function test_arsip_produk_tidak_mengubah_tagihan_lama(): void
    {
        $g = Gudang::untuk($this->a);
        $t = collect($g->semua()['tagihan'])->first(fn ($t) => $t['periode'] === '2026-11');
        $pid = $t['item'][0]['produkId'];
        $nama = $g->cariProduk($pid)['nama'];

        $g->simpanProduk($pid, [...$g->cariProduk($pid), 'hargaSetor' => 99999]);
        $g->arsipkanProduk($pid, true);

        $sesudah = Gudang::untuk($this->a);
        $this->assertSame($t['item'], $sesudah->cariTagihan($t['tokoId'], '2026-11')['item']);
        $this->assertSame($t['total'], $sesudah->cariTagihan($t['tokoId'], '2026-11')['total']);
        $this->assertSame($nama, $sesudah->cariProduk($pid)['nama']);
        $this->assertNotNull($sesudah->cariProduk($pid)['diarsipkan']);
    }

    public function test_dua_penulis_bersamaan_tidak_membuat_kode_kembar(): void
    {
        // Dua tab dengan data yang dimuat sebelum salah satunya menyimpan.
        $tab1 = Gudang::untuk($this->a);
        $tab2 = Gudang::untuk($this->a);
        $tab1->semua();
        $tab2->semua();
        $toko = $this->milikA('toko');
        $produk = $this->milikA('produk');

        $k1 = $tab1->simpanKiriman(null, ['tokoId' => $toko, 'tanggal' => '2026-12-28', 'status' => 'draf', 'item' => [['produkId' => $produk, 'qty' => 3]]]);
        $k2 = $tab2->simpanKiriman(null, ['tokoId' => $toko, 'tanggal' => '2026-12-28', 'status' => 'draf', 'item' => [['produkId' => $produk, 'qty' => 4]]]);

        $this->assertNotSame($k1['kode'], $k2['kode']);
        $semua = Gudang::untuk($this->a)->semua()['kiriman'];
        $this->assertSame(3, $semua[$k1['id']]['item'][0]['qty']);
        $this->assertSame(4, $semua[$k2['id']]['item'][0]['qty']);
        // Kode diurutkan per akun: akun B tetap mulai dari nomor berikutnya miliknya sendiri.
        $kb = Gudang::untuk($this->b)->simpanKiriman(null, ['tokoId' => (int) array_key_first(Gudang::untuk($this->b)->semua()['toko']), 'tanggal' => '2026-12-28', 'status' => 'draf', 'item' => [['produkId' => (int) array_key_first(Gudang::untuk($this->b)->semua()['produk']), 'qty' => 1]]]);
        $this->assertSame($k1['kode'], $kb['kode']);
    }
}
