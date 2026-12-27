<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

/**
 * Klien chat format OpenAI-compatible (DeepSeek). Satu permintaan per panggilan, tanpa percobaan ulang:
 * pemanggil yang memutuskan apa yang terjadi bila gagal. Kunci API tidak pernah ikut di pesan galat.
 */
class LlmClient
{
    /**
     * @param  list<array>  $pesan  riwayat pesan (role, content, ...)
     * @param  array  $opsi  digabung ke body permintaan (tools, response_format, max_tokens, ...)
     * @return array pesan assistant apa adanya (role, content, tool_calls, reasoning_content, ...)
     */
    public function chat(array $pesan, array $opsi = []): array
    {
        $c = config('takar.llm');
        if (blank($c['key'] ?? null)) {
            throw new LlmGagal('Kunci API AI belum diisi.');
        }

        // Mode berpikir DeepSeek menyala secara bawaan dan ikut menghabiskan max_tokens; agen dan pembaca nota
        // tidak membutuhkannya. Model lain bisa menolak parameter ini, jadi bisa dimatikan lewat LLM_MATIKAN_BERPIKIR=false.
        if ($c['matikan_berpikir'] ?? true) {
            $opsi['thinking'] = ['type' => 'disabled'];
        }

        try {
            $jawab = Http::withToken($c['key'])
                ->timeout((int) $c['timeout'])
                ->acceptJson()
                ->post(rtrim($c['base_url'], '/').'/chat/completions', ['model' => $c['model'], ...$opsi, 'messages' => $pesan]);
        } catch (ConnectionException) {
            throw new LlmGagal('Layanan AI tidak menjawab dalam '.(int) $c['timeout'].' detik.');
        }

        $kode = $jawab->status();
        $pesanAi = $jawab->json('choices.0.message');

        return match (true) {
            $kode === 401 => throw new LlmGagal('Layanan AI menolak kunci API.'),
            $kode === 402, $kode === 429 => throw new LlmGagal('Kuota layanan AI habis atau terlalu banyak permintaan. Coba lagi sebentar lagi.'),
            $jawab->successful() && is_array($pesanAi) => $pesanAi,
            default => throw new LlmGagal("Layanan AI sedang bermasalah (kode {$kode})."),
        };
    }
}
