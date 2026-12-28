<?php

namespace Tests\Feature;

use App\Support\FotoSementara;
use App\Support\Gudang;
use App\Support\Siklus;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\PakaiDataContoh;
use Tests\PalsuAgen;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Batas pemakaian AI: 40 panggilan baca foto atau tugas agen per akun per hari (Asia/Jakarta), 10 per menit. */
class KuotaAiTest extends TestCase
{
    use PakaiDataContoh, PalsuAgen, SegarkanDatabase;

    private const HABIS = 'Batas pemakaian AI hari ini sudah habis. Coba lagi besok, atau isi laporan manual.';

    private int $uid;

    private int $toko;

    protected function setUp(): void
    {
        parent::setUp();
        $this->uid = $this->masukDenganDataContoh()->id;
        $this->toko = collect(Siklus::rekap(Gudang::untuk($this->uid)->semua(), '2026-12'))->firstWhere('status', 'belum_lapor')['tokoId'];
        Storage::fake('laporan');
    }

    /** Jawaban baca foto kosong (tiap test memasang palsunya sendiri: palsu Http pertama yang cocok yang dipakai). */
    private function palsuFoto(): void
    {
        config(['takar.llm.key' => 'kunci-uji']);
        Http::fake(['*/chat/completions' => Http::response(['choices' => [['message' => ['role' => 'assistant', 'content' => '{"baris":[{"produk_id":null,"teks":"Blado","sisa":1,"retur":0,"yakin":true}]}']]]])]);
    }

    private function habiskan(): void
    {
        DB::table('ai_usages')->insert(['user_id' => $this->uid, 'tanggal' => '2026-12-28', 'jumlah' => 40, 'created_at' => now(), 'updated_at' => now()]);
    }

    public function test_pemakaian_dicatat_per_hari_dan_berhenti_di_batas(): void
    {
        $g = Gudang::untuk($this->uid);
        foreach (range(1, 40) as $_) {
            $this->assertTrue($g->pakaiKuotaAi());
        }
        $this->assertFalse($g->pakaiKuotaAi());
        $this->assertSame(40, (int) DB::table('ai_usages')->where('user_id', $this->uid)->where('tanggal', '2026-12-28')->value('jumlah'));

        // Hari berganti di Asia/Jakarta (28 Des 17.00 UTC = 29 Des 00.00 WIB).
        Carbon::setTestNow(Carbon::parse('2026-12-28 17:00:00', 'UTC'));
        $this->assertTrue($g->pakaiKuotaAi());
        $this->assertSame(1, (int) DB::table('ai_usages')->where('user_id', $this->uid)->where('tanggal', '2026-12-29')->value('jumlah'));
    }

    public function test_foto_ke_41_tidak_dibaca_ai_tapi_tetap_tersimpan(): void
    {
        $this->palsuFoto();
        $this->habiskan();

        $this->post(route('laporan.unggah', $this->toko), ['foto' => UploadedFile::fake()->image('nota.jpg')])
            ->assertRedirect(route('laporan.foto', ['toko' => $this->toko, 'berkas' => FotoSementara::ambil($this->uid, $this->toko)['berkas']]));

        Http::assertNothingSent();
        Storage::disk('laporan')->assertExists(FotoSementara::ambil($this->uid, $this->toko)['berkas']);
        $this->followingRedirects()->get(route('laporan.foto', $this->toko))->assertInertia(fn ($p) => $p->where('baca.galat', self::HABIS));
        $this->post(route('laporan.baca-ulang', $this->toko))->assertRedirect();
        Http::assertNothingSent();

        // Lewat tengah malam (kuota baru), unggahannya masih dalam 24 jam.
        Carbon::setTestNow(now()->addDay()->startOfDay()->addMinute());
        $this->post(route('laporan.baca-ulang', $this->toko))->assertRedirect();
        Http::assertSentCount(1);
    }

    public function test_agen_ditolak_saat_batas_habis(): void
    {
        $this->habiskan();
        $this->palsuAgen(self::jalurTagih('2026-12'));

        $this->post(route('agen.store'), ['instruksi' => 'Rekap dan tagih semua toko bulan Desember'])
            ->assertSessionHasErrors(['instruksi' => 'Batas pemakaian AI hari ini sudah habis. Coba lagi besok.']);
        Http::assertNothingSent();
        $this->assertSame(24, (int) DB::table('agent_tasks')->where('user_id', $this->uid)->max('nomor'));
    }

    public function test_satu_tugas_agen_memakai_satu_kuota(): void
    {
        $this->palsuAgen(self::jalurTagih('2026-12'));
        $this->post(route('agen.store'), ['instruksi' => 'Rekap dan tagih semua toko bulan Desember'])->assertRedirect(route('agen.show', 25));

        Http::assertSentCount(6);
        $this->assertSame(1, (int) DB::table('ai_usages')->where('user_id', $this->uid)->value('jumlah'));
    }

    public function test_sebelas_unggahan_dalam_semenit_ditolak(): void
    {
        $this->palsuFoto();
        foreach (range(1, 10) as $_) {
            $this->post(route('laporan.unggah', $this->toko), ['foto' => UploadedFile::fake()->image('nota.jpg')])->assertRedirect();
        }
        $this->post(route('laporan.unggah', $this->toko), ['foto' => UploadedFile::fake()->image('nota.jpg')])->assertStatus(429);
        $this->post(route('laporan.baca-ulang', $this->toko))->assertStatus(429);
    }

    public function test_perintah_agen_dibatasi_per_menit(): void
    {
        $this->palsuAgen([]);
        foreach (range(1, 10) as $_) {
            $this->post(route('agen.store'), ['instruksi' => 'x'])->assertSessionHasErrors('instruksi');
        }
        $this->post(route('agen.store'), ['instruksi' => 'Rekap dan tagih semua toko bulan Desember'])->assertStatus(429);
    }

    public function test_batas_per_menit_dari_layar_kembali_dengan_pesan(): void
    {
        $this->palsuAgen([]);
        $inertia = ['X-Inertia' => 'true', 'X-Requested-With' => 'XMLHttpRequest'];
        foreach (range(1, 10) as $_) {
            $this->post(route('agen.store'), ['instruksi' => 'x'], $inertia);
        }
        $this->from(route('agen.index'))->post(route('agen.store'), ['instruksi' => 'Rekap dan tagih semua toko bulan Desember'], $inertia)
            ->assertRedirect(route('agen.index'))
            ->assertSessionHasErrors(['instruksi' => 'Terlalu banyak permintaan ke AI dalam semenit. Tunggu sebentar lalu coba lagi.']);
    }
}
