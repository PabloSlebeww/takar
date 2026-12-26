<?php

namespace Tests;

use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

/** Jawaban DeepSeek palsu untuk agent loop: satu tool call (atau teks) per permintaan, berurutan. */
trait PalsuAgen
{
    protected static function tool(string $tool, array $argumen, array $tambahan = []): array
    {
        static $n = 0;
        $n++;

        return ['choices' => [['message' => ['role' => 'assistant', 'content' => null, ...$tambahan,
            'tool_calls' => [['id' => 'call_'.$n, 'type' => 'function', 'function' => ['name' => $tool, 'arguments' => json_encode($argumen)]]]]]]];
    }

    protected static function teks(string $isi): array
    {
        return ['choices' => [['message' => ['role' => 'assistant', 'content' => $isi]]]];
    }

    /** @return list<array> jalur rekap dan tagih bulan $p */
    protected static function jalurTagih(string $p): array
    {
        return array_map(fn ($t) => self::tool($t, ['periode' => $p]), ['ambil_pengiriman', 'ambil_laporan_sisa', 'hitung_rekap', 'cek_selisih', 'buat_draf_invoice', 'ajukan_persetujuan']);
    }

    /** @return list<array> jalur usulan kiriman bulan $tujuan (data dari bulan sebelumnya) */
    protected static function jalurUsulan(string $sumber, string $tujuan, string $kalimat): array
    {
        return [self::tool('ambil_pengiriman', ['periode' => $sumber]), self::tool('ambil_laporan_sisa', ['periode' => $sumber]),
            self::tool('hitung_rekomendasi', ['periode' => $tujuan]), self::tool('ringkas', ['kalimat' => $kalimat])];
    }

    /**
     * @param  list<array|callable>  $jawaban  isi badan jawaban, atau fn(int $ke): array untuk efek samping di antara langkah
     */
    protected function palsuAgen(array $jawaban, int $status = 200): void
    {
        config(['takar.llm.key' => 'kunci-uji']);
        $ke = 0;
        Http::fake(['*/chat/completions' => function (Request $r) use (&$ke, $jawaban, $status) {
            $j = $jawaban[$ke] ?? self::teks('jawaban habis');
            $ke++;

            return Http::response(is_callable($j) ? $j($ke) : $j, $status);
        }]);
    }
}
