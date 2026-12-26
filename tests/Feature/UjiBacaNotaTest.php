<?php

namespace Tests\Feature;

use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** php artisan takar:uji-baca-nota: gerbang akurasi baca foto nota terhadap isi sebenarnya (expected.json). */
class UjiBacaNotaTest extends TestCase
{
    private string $folder;

    protected function setUp(): void
    {
        parent::setUp();
        config(['takar.llm.key' => 'kunci-uji']);
        $this->folder = storage_path('framework/testing/nota-'.uniqid());
        File::ensureDirectoryExists($this->folder);
        // Gambar 1x1 cukup: isi foto tidak dibaca di tes (jawaban model dipalsukan).
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=');
        File::put($this->folder.'/01.png', $png);
        File::put($this->folder.'/02.png', $png);
        File::put($this->folder.'/expected.json', json_encode([
            '01.png' => [['produk' => 'Nastar', 'sisa' => 4, 'retur' => 0], ['produk' => 'Kastengel', 'sisa' => 2, 'retur' => 1]],
            '02.png' => [['produk' => 'Nastar', 'sisa' => 0, 'retur' => 0], ['produk' => 'Opak', 'sisa' => 7, 'retur' => 0]],
        ]));
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->folder);
        parent::tearDown();
    }

    /** Jawaban model per foto; produk_id mengikuti urutan nama produk (Kastengel 1, Nastar 2, Opak 3). */
    private function jawab(array ...$perFoto): void
    {
        $antre = Http::fakeSequence('*/chat/completions');
        foreach ($perFoto as $baris) {
            $antre->push(['choices' => [['message' => ['role' => 'assistant', 'content' => json_encode(['baris' => $baris])]]]]);
        }
    }

    public function test_semua_benar_lulus(): void
    {
        $this->jawab(
            [['produk_id' => 2, 'teks' => 'Nastar 4', 'sisa' => 4, 'retur' => 0, 'yakin' => true], ['produk_id' => 1, 'teks' => 'Kstgl 2/1', 'sisa' => 2, 'retur' => 1, 'yakin' => true]],
            [['produk_id' => 2, 'teks' => 'Nastar 0', 'sisa' => 0, 'retur' => 0, 'yakin' => true], ['produk_id' => 3, 'teks' => 'Opak 7', 'sisa' => 7, 'retur' => 0, 'yakin' => true]],
        );

        $this->artisan('takar:uji-baca-nota', ['--folder' => $this->folder])
            ->expectsOutputToContain('4 / 4 baris benar (100%)')
            ->assertExitCode(0);

        // Daftar produk dari expected.json, foto dikirim sebagai image_url base64.
        Http::assertSent(fn (Request $r) => str_contains($r['messages'][0]['content'], '"nama":"Kastengel"')
            && str_starts_with($r['messages'][1]['content'][1]['image_url']['url'], 'data:image/png;base64,'));
    }

    public function test_di_bawah_90_persen_gagal_dan_menyebut_baris_salah(): void
    {
        $this->jawab(
            [['produk_id' => 2, 'teks' => 'Nastar 4', 'sisa' => 4, 'retur' => 0, 'yakin' => true], ['produk_id' => 1, 'teks' => 'Kstgl 7/1', 'sisa' => 7, 'retur' => 1, 'yakin' => true]],
            [['produk_id' => 2, 'teks' => 'Nastar 0', 'sisa' => 0, 'retur' => 0, 'yakin' => true]],
        );

        $this->artisan('takar:uji-baca-nota', ['--folder' => $this->folder])
            ->expectsOutputToContain('2 / 4 baris benar (50%)')
            ->expectsOutputToContain('01.png Kastengel: harusnya 2/1, terbaca 7/1')
            ->expectsOutputToContain('02.png Opak: harusnya 7/0, tidak terbaca')
            ->assertExitCode(1);
    }

    public function test_tanpa_kunci_atau_folder_berhenti_dengan_pesan(): void
    {
        $this->artisan('takar:uji-baca-nota', ['--folder' => $this->folder.'/tidak-ada'])
            ->expectsOutputToContain('expected.json tidak ditemukan')
            ->assertExitCode(2);

        config(['takar.llm.key' => '']);
        $this->artisan('takar:uji-baca-nota', ['--folder' => $this->folder])
            ->expectsOutputToContain('LLM_API_KEY')
            ->assertExitCode(2);
    }
}
