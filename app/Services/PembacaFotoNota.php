<?php

namespace App\Services;

/**
 * Membaca foto nota sisa titipan dengan model visi. Model hanya menyalin tulisan; setiap angka dibersihkan
 * di sini (bilangan bulat ≥ 0) dan baris yang meragukan ditandai supaya pemilik memeriksanya sebelum menyimpan.
 */
class PembacaFotoNota
{
    public const GAGAL_BACA = 'AI tidak bisa membaca foto ini. Coba foto yang lebih terang, atau isi manual.';

    public function __construct(private LlmClient $llm) {}

    /**
     * @param  list<array{id:int, nama:string, namaPendek:?string}>  $produk  produk yang dititipkan di toko itu
     * @return array{baris: list<array{produkId:?int, teks:string, angka:string, sisa:int, retur:int, ragu:?array{0:int,1:int}, cek:bool}>, detik: float}
     *
     * @throws LlmGagal
     */
    public function baca(string $isiGambar, string $mime, array $produk): array
    {
        $mulai = microtime(true);
        $pesan = $this->llm->chat([
            ['role' => 'system', 'content' => $this->prompt($produk)],
            ['role' => 'user', 'content' => [
                ['type' => 'text', 'text' => 'Baca nota sisa titipan di foto ini.'],
                ['type' => 'image_url', 'image_url' => ['url' => 'data:'.$mime.';base64,'.base64_encode($isiGambar)]],
            ]],
        ], [
            'response_format' => ['type' => 'json_object'],
            'max_tokens' => 800,
            'temperature' => 0,
        ]);

        $json = json_decode(trim((string) ($pesan['content'] ?? '')), true);
        if (! is_array($json) || ! is_array($json['baris'] ?? null)) {
            throw new LlmGagal(self::GAGAL_BACA);
        }

        $dikenal = array_flip(array_map(fn ($p) => (int) $p['id'], $produk));
        $dipakai = [];
        $baris = [];
        foreach ($json['baris'] as $b) {
            if (! is_array($b)) {
                continue;
            }
            $id = is_numeric($b['produk_id'] ?? null) ? (int) $b['produk_id'] : null;
            // Produk di luar daftar, atau produk yang sudah dipakai baris lain, dipilih sendiri oleh pemilik.
            $id = $id !== null && isset($dikenal[$id]) && ! isset($dipakai[$id]) ? $id : null;
            if ($id !== null) {
                $dipakai[$id] = true;
            }
            [$sisa, $sisaBersih] = self::angka($b['sisa'] ?? null);
            [$retur, $returBersih] = self::angka($b['retur'] ?? 0);
            [$alt, $altBersih] = self::angka($b['alternatif_sisa'] ?? null);
            $yakin = ($b['yakin'] ?? true) !== false;
            $ragu = ! $yakin && $altBersih && ($b['alternatif_sisa'] ?? null) !== null && $alt !== $sisa ? [$sisa, $alt] : null;

            $baris[] = [
                'produkId' => $id,
                'teks' => mb_substr(trim((string) ($b['teks'] ?? '')), 0, 40),
                'angka' => $sisa.' / '.($retur ?: '-'),
                'sisa' => $sisa,
                'retur' => $retur,
                'ragu' => $ragu,
                'cek' => ! $sisaBersih || ! $returBersih || (! $yakin && $ragu === null),
            ];
        }

        // Tidak ada baris (foto buram, foto rak): galat, bukan bacaan kosong yang membuat semua produk tampak laku.
        if ($baris === []) {
            throw new LlmGagal(self::GAGAL_BACA);
        }

        return ['baris' => $baris, 'detik' => round(microtime(true) - $mulai, 1)];
    }

    /**
     * Angka dari model menjadi bilangan bulat 0–9999.
     *
     * @return array{0:int, 1:bool} [nilai, bersih] — bersih = false bila nilainya harus diubah (negatif, desimal, teks, kosong)
     */
    private static function angka(mixed $v): array
    {
        if (is_int($v)) {
            return [min(9999, max(0, $v)), $v >= 0 && $v <= 9999];
        }
        if (is_float($v)) {
            return [min(9999, max(0, (int) round($v))), false];
        }
        if (is_string($v) && str_starts_with(ltrim($v), '-')) {
            return [0, false]; // "-3" bukan 3: angka negatif dibaca 0 dan ditandai untuk dicek di foto
        }
        if (is_string($v) && preg_match('/\d+/', $v, $m)) {
            return [min(9999, (int) $m[0]), ctype_digit(trim($v))];
        }

        return [0, false];
    }

    private function prompt(array $produk): string
    {
        $daftar = json_encode(array_map(fn ($p) => ['id' => (int) $p['id'], 'nama' => $p['nama'], 'singkatan' => $p['namaPendek'] ?: null], $produk), JSON_UNESCAPED_UNICODE);

        return <<<TXT
        Anda menyalin nota sisa titipan tulisan tangan dari warung atau toko kecil di Indonesia.
        Tiap baris nota berisi nama produk (sering disingkat, misalnya "Blado", "Ori", "Rmpyk") lalu angka sisa, kadang diikuti garis miring dan angka retur ("3 / 1" atau "3/-"). Tanda "-" berarti 0.

        Produk yang dititipkan di toko ini (pakai id dari daftar ini saja):
        {$daftar}

        Aturan:
        - Salin hanya yang tertulis. Jangan menebak baris yang tidak ada.
        - produk_id: id produk yang paling cocok dengan tulisan, atau null bila tidak yakin produknya.
        - sisa dan retur: bilangan bulat yang tertulis. Retur 0 bila tidak ditulis atau ditulis "-".
        - yakin: false bila angka sisa sulit dibaca. alternatif_sisa: angka lain yang mungkin dimaksud (misalnya 9 dan 4, 1 dan 7), atau null.
        - teks: tulisan nama produk persis seperti di nota.

        Jawab hanya JSON dengan bentuk:
        {"baris":[{"produk_id":3,"teks":"Nastar","sisa":4,"retur":0,"yakin":true,"alternatif_sisa":null}]}
        TXT;
    }
}
