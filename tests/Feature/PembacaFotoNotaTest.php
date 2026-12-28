<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\LlmGagal;
use App\Services\PembacaFotoNota;
use App\Support\FotoSementara;
use App\Support\Gudang;
use App\Support\PembacaNota;
use App\Support\Siklus;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Client\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\PakaiDataContoh;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Foto nota dibaca model visi (DeepSeek); angka model selalu dibersihkan dan diperiksa pemilik sebelum disimpan. */
class PembacaFotoNotaTest extends TestCase
{
    use PakaiDataContoh, SegarkanDatabase;

    private const PRODUK = [['id' => 3, 'nama' => 'Nastar', 'namaPendek' => 'Nastar'], ['id' => 5, 'nama' => 'Rempeyek kacang', 'namaPendek' => 'Rempeyek']];

    protected function setUp(): void
    {
        parent::setUp();
        config(['takar.llm.key' => 'kunci-uji']);
    }

    /** Jawaban model berisi JSON baris nota. */
    private function jawab(array|string $isi): void
    {
        $content = is_string($isi) ? $isi : json_encode(['baris' => $isi]);
        Http::fake(['api.deepseek.com/*' => Http::response(['choices' => [['message' => ['role' => 'assistant', 'content' => $content]]]])]);
    }

    private function baca(): array
    {
        return app(PembacaFotoNota::class)->baca('isi-gambar', 'image/jpeg', self::PRODUK);
    }

    public function test_baris_normal_dipetakan_ke_produk(): void
    {
        $this->jawab([['produk_id' => 3, 'teks' => 'Nastar', 'sisa' => 4, 'retur' => 0, 'yakin' => true, 'alternatif_sisa' => null]]);

        $h = $this->baca();

        $this->assertSame([['produkId' => 3, 'teks' => 'Nastar', 'angka' => '4 / -', 'sisa' => 4, 'retur' => 0, 'ragu' => null, 'cek' => false]], $h['baris']);
        $this->assertIsFloat($h['detik']);
    }

    public function test_permintaan_berisi_gambar_daftar_produk_dan_format_json(): void
    {
        $this->jawab([['produk_id' => 1, 'teks' => 'Blado 3', 'sisa' => 3, 'retur' => 0, 'yakin' => true]]);
        $this->baca();

        Http::assertSent(function (Request $r) {
            $isi = collect($r['messages'])->pluck('content')->flatten(2);
            $gambar = collect($r['messages'][1]['content'])->firstWhere('type', 'image_url');

            return $r['response_format'] === ['type' => 'json_object']
                && $r['max_tokens'] === 800
                && $r['thinking'] === ['type' => 'disabled']
                && $gambar['image_url']['url'] === 'data:image/jpeg;base64,'.base64_encode('isi-gambar')
                && str_contains($r['messages'][0]['content'], '"id":3')
                && str_contains($r['messages'][0]['content'], 'Rempeyek');
        });
    }

    public function test_produk_tidak_dikenal_menjadi_baris_tanpa_produk(): void
    {
        $this->jawab([['produk_id' => 99, 'teks' => 'Kas bkr', 'sisa' => 1, 'retur' => 0, 'yakin' => true]]);

        $this->assertNull($this->baca()['baris'][0]['produkId']);
    }

    public function test_angka_negatif_dan_teks_dibersihkan_lalu_ditandai(): void
    {
        $this->jawab([
            ['produk_id' => 3, 'teks' => 'Nastar', 'sisa' => -2, 'retur' => 0, 'yakin' => true],
            ['produk_id' => 5, 'teks' => 'Rmpyk', 'sisa' => '9?', 'retur' => 1.6, 'yakin' => true],
        ]);

        [$a, $b] = $this->baca()['baris'];

        $this->assertSame([0, true, null], [$a['sisa'], $a['cek'], $a['ragu']]);
        $this->assertSame([9, 2, true, '9 / 2'], [$b['sisa'], $b['retur'], $b['cek'], $b['angka']]);
    }

    /** "-3" bukan 3: angka negatif yang ditulis sebagai teks juga dibaca 0 dan ditandai untuk dicek. */
    public function test_angka_negatif_berupa_teks_dibaca_nol_dan_ditandai(): void
    {
        $this->jawab([['produk_id' => 3, 'teks' => 'Nastar', 'sisa' => '-3', 'retur' => ' -1', 'yakin' => true]]);

        $b = $this->baca()['baris'][0];

        $this->assertSame([0, 0, true], [$b['sisa'], $b['retur'], $b['cek']]);
    }

    /** Model selain DeepSeek bisa menolak parameter thinking: hanya dikirim bila dinyalakan. */
    public function test_parameter_thinking_hanya_dikirim_bila_dinyalakan(): void
    {
        $this->jawab([['produk_id' => 1, 'teks' => 'Blado 3', 'sisa' => 3, 'retur' => 0, 'yakin' => true]]);
        config(['takar.llm.matikan_berpikir' => false]);
        $this->baca();

        Http::assertSent(fn (Request $r) => ! array_key_exists('thinking', $r->data()));
    }

    public function test_angka_ragu_dengan_alternatif_menjadi_pilihan(): void
    {
        $this->jawab([
            ['produk_id' => 3, 'teks' => 'Nastar', 'sisa' => 9, 'retur' => 0, 'yakin' => false, 'alternatif_sisa' => 4],
            ['produk_id' => 5, 'teks' => 'Rmpyk', 'sisa' => 2, 'retur' => 0, 'yakin' => false, 'alternatif_sisa' => 2],
            ['produk_id' => null, 'teks' => 'Opk', 'sisa' => 1, 'retur' => 0, 'yakin' => false],
        ]);

        [$a, $b, $c] = $this->baca()['baris'];

        $this->assertSame([[9, 4], false], [$a['ragu'], $a['cek']]);
        $this->assertSame([null, true], [$b['ragu'], $b['cek']], 'alternatif sama: perlu dicek tanpa pilihan');
        $this->assertSame([null, true], [$c['ragu'], $c['cek']]);
    }

    public function test_jawaban_bukan_json_atau_kosong_menjadi_galat_yang_jelas(): void
    {
        // {"baris":[]} (foto buram atau foto rak) juga galat: tanpa ini semua produk terisi sisa 0 = semua laku.
        foreach (['   ', 'maaf saya tidak bisa', '{"lain":1}', '{"baris":[]}', '{"baris":["x"]}'] as $isi) {
            Http::swap(new Factory);
            $this->jawab($isi);
            try {
                $this->baca();
                $this->fail('tidak ada galat untuk '.$isi);
            } catch (LlmGagal $e) {
                $this->assertSame('AI tidak bisa membaca foto ini. Coba foto yang lebih terang, atau isi manual.', $e->getMessage());
            }
        }
    }

    // ─── Alur laporan ──────────────────────────────────────────────────

    public function test_baca_ulang_yang_gagal_tidak_membuang_bacaan_yang_baik(): void
    {
        Storage::fake('laporan');
        [$toko, $produk] = $this->tokoBelumLapor($this->masukDenganDataContoh());
        Http::fakeSequence('api.deepseek.com/*')
            ->push(['choices' => [['message' => ['role' => 'assistant', 'content' => json_encode(['baris' => [['produk_id' => $produk[0], 'teks' => 'Blado', 'sisa' => 3, 'retur' => 0, 'yakin' => true]]])]]]])
            ->push([], 500);
        $this->post(route('laporan.unggah', $toko), ['foto' => UploadedFile::fake()->image('nota.jpg')])->assertRedirect();

        $this->post(route('laporan.baca-ulang', $toko))->assertSessionHas('toast', 'Layanan AI sedang bermasalah (kode 500). Bacaan sebelumnya tetap dipakai.');

        $this->followingRedirects()->get(route('laporan.foto', $toko))->assertInertia(fn ($p) => $p->where('baca.baris.0.sisa', 3)->missing('baca.galat'));
    }

    private function tokoBelumLapor(User $u): array
    {
        $r = collect(Siklus::rekap(Gudang::untuk($u)->semua(), '2026-12'))->firstWhere('status', 'belum_lapor');

        return [$r['tokoId'], array_keys($r['baris'])];
    }

    public function test_unggah_membaca_sekali_dan_muat_ulang_tidak_memanggil_lagi(): void
    {
        Storage::fake('laporan');
        [$toko, $produk] = $this->tokoBelumLapor($this->masukDenganDataContoh());
        $this->jawab([['produk_id' => $produk[0], 'teks' => 'Blado', 'sisa' => 3, 'retur' => 0, 'yakin' => true]]);

        $this->post(route('laporan.unggah', $toko), ['foto' => UploadedFile::fake()->image('nota.jpg')])
            ->assertRedirect(route('laporan.foto', ['toko' => $toko, 'berkas' => FotoSementara::ambil((int) auth()->id(), $toko)['berkas']]));
        foreach (range(1, 3) as $_) {
            $this->followingRedirects()->get(route('laporan.foto', $toko))->assertOk()
                ->assertInertia(fn ($p) => $p->where('baca.baris.0.produkId', $produk[0])->where('baca.baris.0.sisa', 3)->missing('baca.galat'));
        }
        Http::assertSentCount(1);

        $this->post(route('laporan.baca-ulang', $toko))->assertRedirect();
        Http::assertSentCount(2);
    }

    public function test_layanan_ai_gagal_saat_unggah_foto_tetap_tersimpan_dengan_pesan(): void
    {
        Storage::fake('laporan');
        [$toko] = $this->tokoBelumLapor($this->masukDenganDataContoh());
        Http::fake(['api.deepseek.com/*' => Http::response([], 500)]);

        $this->post(route('laporan.unggah', $toko), ['foto' => UploadedFile::fake()->image('nota.jpg')])->assertRedirect();

        Storage::disk('laporan')->assertExists(FotoSementara::ambil((int) auth()->id(), $toko)['berkas']);
        $this->followingRedirects()->get(route('laporan.foto', $toko))->assertOk()
            ->assertInertia(fn ($p) => $p->where('baca.galat', 'Layanan AI sedang bermasalah (kode 500).')->where('baca.baris', []));
    }

    public function test_jawaban_kosong_saat_unggah_menjadi_galat_di_halaman(): void
    {
        Storage::fake('laporan');
        [$toko] = $this->tokoBelumLapor($this->masukDenganDataContoh());
        $this->jawab('   ');

        $this->post(route('laporan.unggah', $toko), ['foto' => UploadedFile::fake()->image('nota.jpg')]);

        $this->followingRedirects()->get(route('laporan.foto', $toko))
            ->assertInertia(fn ($p) => $p->where('baca.galat', 'AI tidak bisa membaca foto ini. Coba foto yang lebih terang, atau isi manual.'));
    }

    public function test_pembaca_tiruan_sudah_dihapus(): void
    {
        $this->assertFalse(class_exists(PembacaNota::class));
    }
}
