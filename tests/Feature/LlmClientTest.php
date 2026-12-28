<?php

namespace Tests\Feature;

use App\Services\LlmClient;
use App\Services\LlmGagal;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class LlmClientTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['takar.llm.key' => 'kunci-uji', 'takar.llm.base_url' => 'https://api.deepseek.com', 'takar.llm.model' => 'deepseek-flash']);
    }

    private function gagalDengan(string $pesan): void
    {
        try {
            app(LlmClient::class)->chat([['role' => 'user', 'content' => 'halo']]);
            $this->fail('LlmGagal tidak dilempar');
        } catch (LlmGagal $e) {
            $this->assertSame($pesan, $e->getMessage());
        }
    }

    public function test_mengirim_ke_deepseek_dan_mengembalikan_pesan_assistant_utuh(): void
    {
        Http::fake(['api.deepseek.com/*' => Http::response(['choices' => [['message' => [
            'role' => 'assistant', 'content' => 'ok', 'reasoning_content' => 'pikir', 'tool_calls' => [['id' => 't1']],
        ]]]])]);

        $pesan = app(LlmClient::class)->chat([['role' => 'user', 'content' => 'Balas: ok']], ['max_tokens' => 10]);

        $this->assertSame(['role' => 'assistant', 'content' => 'ok', 'reasoning_content' => 'pikir', 'tool_calls' => [['id' => 't1']]], $pesan);
        Http::assertSent(fn (Request $r) => $r->url() === 'https://api.deepseek.com/chat/completions'
            && $r->hasHeader('Authorization', 'Bearer kunci-uji')
            && $r['model'] === 'deepseek-flash'
            && $r['max_tokens'] === 10
            && $r['messages'][0]['content'] === 'Balas: ok');
    }

    public function test_kunci_kosong_tidak_mengirim_apa_pun(): void
    {
        config(['takar.llm.key' => '']);
        Http::fake();

        $this->gagalDengan('Kunci API AI belum diisi.');
        Http::assertNothingSent();
    }

    public function test_timeout_menjadi_pesan_30_detik(): void
    {
        Http::fake(fn () => throw new ConnectionException('timed out'));

        $this->gagalDengan('Layanan AI tidak menjawab dalam 30 detik.');
    }

    public function test_status_galat_menjadi_pesan_yang_jelas(): void
    {
        $urutan = Http::fakeSequence();
        $harapan = [
            401 => 'Layanan AI menolak kunci API.',
            402 => 'Kuota layanan AI habis atau terlalu banyak permintaan. Coba lagi sebentar lagi.',
            429 => 'Kuota layanan AI habis atau terlalu banyak permintaan. Coba lagi sebentar lagi.',
            500 => 'Layanan AI sedang bermasalah (kode 500).',
        ];
        foreach (array_keys($harapan) as $kode) {
            $urutan->push(['error' => ['message' => 'x']], $kode);
        }
        foreach ($harapan as $pesan) {
            $this->gagalDengan($pesan);
        }
    }

    public function test_tanpa_percobaan_ulang_otomatis(): void
    {
        Http::fake(['*' => Http::response([], 500)]);

        $this->gagalDengan('Layanan AI sedang bermasalah (kode 500).');
        Http::assertSentCount(1);
    }

    public function test_jawaban_tanpa_pesan_dianggap_galat_layanan(): void
    {
        Http::fake(['*' => Http::response(['choices' => []])]);

        $this->gagalDengan('Layanan AI sedang bermasalah (kode 200).');
    }

    /** "off"/"no" dari env harus mematikan, bukan terbaca true; nilai yang tidak dikenali kembali ke bawaan (true). */
    public function test_matikan_berpikir_dari_env_dibaca_seperti_boolean(): void
    {
        $atur = function (?string $nilai): bool {
            if ($nilai === null) {
                putenv('LLM_MATIKAN_BERPIKIR');
                unset($_ENV['LLM_MATIKAN_BERPIKIR'], $_SERVER['LLM_MATIKAN_BERPIKIR']);
            } else {
                putenv("LLM_MATIKAN_BERPIKIR={$nilai}");
                $_ENV['LLM_MATIKAN_BERPIKIR'] = $_SERVER['LLM_MATIKAN_BERPIKIR'] = $nilai;
            }

            return (require config_path('takar.php'))['llm']['matikan_berpikir'];
        };

        try {
            foreach (['off' => false, 'no' => false, 'false' => false, '0' => false, 'on' => true, 'true' => true, 'ngawur' => true] as $nilai => $harap) {
                $this->assertSame($harap, $atur($nilai), "LLM_MATIKAN_BERPIKIR={$nilai}");
            }
            $this->assertTrue($atur(null), 'tanpa variabel');
        } finally {
            $atur(null);
        }
    }
}
