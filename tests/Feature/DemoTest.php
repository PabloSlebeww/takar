<?php

namespace Tests\Feature;

use App\Http\Controllers\LaporanController;
use App\Models\User;
use App\Support\FotoSementara;
use App\Support\Gudang;
use App\Support\IsiDemo;
use App\Support\Ringkasan;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** "Coba demo": akun demo sendiri per pengunjung, mulai ulang, dan pembersihan harian. */
class DemoTest extends TestCase
{
    use SegarkanDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-12-28 14:20:00');
    }

    private function cobaDemo(): User
    {
        $this->post(route('demo.mulai'))->assertRedirect(route('dashboard'));
        $u = auth()->user();
        $this->post('/logout');

        return $u;
    }

    public function test_dua_pengunjung_dapat_akun_demo_sendiri(): void
    {
        $a = $this->cobaDemo();
        $b = $this->cobaDemo();

        $this->assertNotSame($a->id, $b->id);
        foreach ([$a, $b] as $u) {
            $this->assertTrue($u->fresh()->is_demo);
            $this->assertStringEndsWith('@demo.takar', $u->email);
            $this->assertCount(15, Gudang::untuk($u)->toko());
        }
        $this->actingAs($a)->get('/beranda')->assertOk();
    }

    public function test_draf_kiriman_demo_belum_lewat_tanggal(): void
    {
        foreach (['2026-12-28 14:20:00' => '2026-12-30', '2026-12-31 08:00:00' => '2026-12-31', '2027-01-07 09:00:00' => '2027-01-09'] as $jam => $harap) {
            Carbon::setTestNow($jam);
            $u = User::factory()->create();
            IsiDemo::isi($u, now());
            $draf = array_filter(Gudang::untuk($u)->semua()['kiriman'], fn ($k) => $k['status'] === 'draf');
            $this->assertSame([$harap, $harap], array_values(array_column($draf, 'tanggal')));
        }
    }

    public function test_demo_dimulai_dengan_dua_belas_draf_menunggu_persetujuan(): void
    {
        $u = $this->cobaDemo();
        $periksa = function () use ($u) {
            $this->assertSame(array_fill(0, 12, 'draft'), array_column(Gudang::untuk($u)->tagihan('2026-11'), 'status'));
            $this->assertSame('Bu Rina', $u->fresh()->name);
            $this->assertSame(15, DB::table('invoices')->where('user_id', $u->id)->where('periode', '2026-10')->where('status', '!=', 'draft')->count());
            $this->assertSame(1, DB::table('agent_tasks')->where('user_id', $u->id)->where('status', 'menunggu')->where('periode', '2026-11')->count());
            $this->actingAs($u)->get(route('dashboard'))->assertInertia(fn ($p) => $p
                ->where('periode.nama', 'November')->where('periode.lalu', 'Oktober')->where('ringkasan.tokoMenunggu', 12)->where('agen.menunggu', 12)
                ->where('aplikasi.pemilik.nama', 'Bu Rina')->where('aplikasi.pemilik.inisial', 'R')
                ->where('aplikasi.badge.persetujuan', 12)
                ->where('aplikasi.notifikasi', fn ($n) => collect($n)->contains('id', 'setuju') && ! collect($n)->contains('id', 'rekap')));
            $this->get(route('persetujuan.index'))->assertInertia(fn ($p) => $p->where('adaDraf', true));
            $this->get(route('agen.index'))->assertOk();
        };
        $periksa();

        $this->post(route('demo.ulang'))->assertRedirect(route('dashboard'));
        $periksa();
    }

    public function test_coba_demo_dibatasi_sepuluh_per_jam(): void
    {
        for ($i = 0; $i < 10; $i++) {
            $this->post(route('demo.mulai'))->assertRedirect(route('dashboard'));
            $this->post('/logout');
        }
        $this->post(route('demo.mulai'))->assertStatus(429);
    }

    public function test_batas_demo_dari_tombol_kembali_ke_masuk_dengan_pesan(): void
    {
        for ($i = 0; $i < 10; $i++) {
            $this->post(route('demo.mulai'));
            $this->post('/logout');
        }
        $this->from('/login')->post(route('demo.mulai'), [], ['X-Inertia' => 'true'])
            ->assertRedirect('/login')
            ->assertSessionHasErrors(['demo' => 'Sudah banyak demo dibuat dari jaringan ini. Coba lagi dalam satu jam, atau daftar akun.']);
    }

    public function test_akun_demo_tidak_bisa_mengganti_email(): void
    {
        $u = User::factory()->create(['is_demo' => true, 'email' => 'demo-abc@demo.takar']);
        $this->actingAs($u)->patch(route('akun.update'), ['email' => 'orang@contoh.id'])->assertSessionHasNoErrors();
        $this->assertSame('demo-abc@demo.takar', $u->fresh()->email);
    }

    public function test_mulai_ulang_hanya_untuk_akun_demo(): void
    {
        $biasa = User::factory()->create();
        $this->actingAs($biasa)->post(route('demo.ulang'))->assertForbidden();
    }

    public function test_mulai_ulang_mengembalikan_data_demo(): void
    {
        $u = User::factory()->create(['is_demo' => true]);
        IsiDemo::isi($u, now());
        $g = Gudang::untuk($u);
        $tid = array_key_first($g->semua()['toko']);
        $g->arsipkanToko($tid, true);
        $this->assertCount(14, Gudang::untuk($u)->toko(false));

        $this->actingAs($u)->post(route('demo.ulang'))->assertRedirect(route('dashboard'));
        $this->assertCount(15, Gudang::untuk($u)->toko(false));
        $this->assertCount(15, Gudang::untuk($u)->toko());
        $this->assertSame(1, User::count());
    }

    /** Penyimpanan foto yang menggantung saat mulai ulang tidak boleh meninggalkan demo kosong: data sudah terisi lagi sebelum berkas disentuh. */
    public function test_mulai_ulang_demo_mengisi_data_sebelum_berkas_dihapus(): void
    {
        $u = User::factory()->create(['is_demo' => true]);
        IsiDemo::isi($u, now());
        DB::table('stock_reports')->where('user_id', $u->id)->limit(1)->update(['foto_path' => 'nota-demo.jpg']);
        $tokoSaatHapus = [];
        $disk = \Mockery::mock(FilesystemAdapter::class);
        $disk->shouldReceive('delete')->andReturnUsing(function () use ($u, &$tokoSaatHapus) {
            $tokoSaatHapus[] = DB::table('stores')->where('user_id', $u->id)->count();

            return true;
        });
        Storage::set(LaporanController::DISK, $disk);

        $this->actingAs($u)->post(route('demo.ulang'))->assertRedirect(route('dashboard'));

        $this->assertSame([15], $tokoSaatHapus);
    }

    public function test_mulai_ulang_demo_menghapus_foto_yang_belum_disimpan(): void
    {
        $u = User::factory()->create(['is_demo' => true]);
        IsiDemo::isi($u, now());
        Storage::fake(LaporanController::DISK)->put('belum.jpg', 'x');
        FotoSementara::simpan($u->id, (int) DB::table('stores')->where('user_id', $u->id)->value('id'), ['berkas' => 'belum.jpg', 'nama' => 'n.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => []]);

        $this->actingAs($u)->post(route('demo.ulang'))->assertRedirect(route('dashboard'));

        Storage::disk(LaporanController::DISK)->assertMissing('belum.jpg');
    }

    public function test_bersihkan_demo_lebih_dari_tujuh_hari(): void
    {
        Storage::fake('laporan');
        $lama = User::factory()->create(['is_demo' => true, 'created_at' => now()->subDays(8)]);
        $baru = User::factory()->create(['is_demo' => true, 'created_at' => now()->subDay()]);
        $biasa = User::factory()->create(['created_at' => now()->subDays(30)]);
        foreach ([$lama, $baru] as $u) {
            IsiDemo::isi($u, now());
            Storage::disk('laporan')->put('foto-'.$u->id.'.jpg', 'x');
            DB::table('stock_reports')->where('user_id', $u->id)->limit(1)->update(['foto_path' => 'foto-'.$u->id.'.jpg']);
        }

        $this->artisan('takar:bersihkan-demo')->assertSuccessful();

        $this->assertNull(User::find($lama->id));
        $this->assertSame(0, DB::table('stores')->where('user_id', $lama->id)->count());
        $this->assertSame(0, DB::table('products')->where('user_id', $lama->id)->count());
        Storage::disk('laporan')->assertMissing('foto-'.$lama->id.'.jpg');
        $this->assertNotNull(User::find($baru->id));
        $this->assertCount(15, Gudang::untuk($baru)->toko());
        Storage::disk('laporan')->assertExists('foto-'.$baru->id.'.jpg');
        $this->assertNotNull(User::find($biasa->id));
    }

    public function test_tautan_wa_netral_tanpa_nomor(): void
    {
        $this->assertSame('https://wa.me/?text=Halo', Ringkasan::wa('6281200000100', 'Halo', true));
        $this->assertSame('https://wa.me/6281200000100?text=Halo', Ringkasan::wa('6281200000100', 'Halo', false));
    }

    public function test_akun_demo_mendapat_tautan_wa_tanpa_nomor_toko(): void
    {
        $u = User::factory()->create(['is_demo' => true]);
        IsiDemo::isi($u, now());
        $this->actingAs($u)->get('/persetujuan')->assertInertia(fn ($p) => $p->where('toko', fn ($toko) => collect($toko)
            ->pluck('waMinta')->filter()->every(fn ($t) => str_starts_with($t, 'https://wa.me/?text='))));
    }
}
