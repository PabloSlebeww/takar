<?php

namespace App\Console\Commands;

use App\Services\LlmGagal;
use App\Services\PembacaFotoNota;
use Illuminate\Console\Command;

/**
 * Gerbang akurasi baca foto nota (rencana D Task 2): setiap foto di folder dibaca PembacaFotoNota dengan kunci
 * asli, lalu dibandingkan dengan isi sebenarnya di expected.json:
 * {"01.jpg": [{"produk": "Nastar", "sisa": 4, "retur": 0}, ...]}. Baris benar = produk dan kedua angka cocok.
 * Daftar produk yang diberikan ke model = semua nama produk di expected.json (seperti produk titipan toko).
 */
class UjiBacaNota extends Command
{
    protected $signature = 'takar:uji-baca-nota {--folder= : folder berisi foto dan expected.json (bawaan tests/fixtures/nota)} {--batas=90 : persen minimal untuk lulus}';

    protected $description = 'Ukur akurasi baca foto nota terhadap expected.json';

    public function handle(PembacaFotoNota $pembaca): int
    {
        $folder = rtrim($this->option('folder') ?: base_path('tests/fixtures/nota'), '/\\');
        $berkas = $folder.DIRECTORY_SEPARATOR.'expected.json';
        if (! is_file($berkas)) {
            $this->error("expected.json tidak ditemukan di {$folder}.");

            return 2;
        }
        if (blank(config('takar.llm.key'))) {
            $this->error('LLM_API_KEY belum diisi di .env.');

            return 2;
        }
        $harap = json_decode((string) file_get_contents($berkas), true) ?: [];

        $nama = array_values(array_unique(array_merge(...array_map(fn ($b) => array_column($b, 'produk'), array_values($harap)))));
        sort($nama);
        $produk = array_map(fn ($n, $i) => ['id' => $i + 1, 'nama' => $n, 'namaPendek' => null], $nama, array_keys($nama));
        $idKeNama = array_column($produk, 'nama', 'id');

        $benar = $total = 0;
        $salah = [];
        foreach ($harap as $foto => $barisHarap) {
            $path = $folder.DIRECTORY_SEPARATOR.$foto;
            $total += count($barisHarap);
            if (! is_file($path)) {
                $salah[] = "{$foto}: foto tidak ditemukan";

                continue;
            }
            try {
                $hasil = $pembaca->baca((string) file_get_contents($path), mime_content_type($path) ?: 'image/jpeg', $produk);
            } catch (LlmGagal $e) {
                $salah[] = "{$foto}: {$e->getMessage()}";

                continue;
            }
            $terbaca = [];
            foreach ($hasil['baris'] as $b) {
                if ($b['produkId'] !== null) {
                    $terbaca[$idKeNama[$b['produkId']]] = $b;
                }
            }
            foreach ($barisHarap as $h) {
                $b = $terbaca[$h['produk']] ?? null;
                if ($b !== null && $b['sisa'] === (int) $h['sisa'] && $b['retur'] === (int) $h['retur']) {
                    $benar++;

                    continue;
                }
                $salah[] = "{$foto} {$h['produk']}: harusnya {$h['sisa']}/{$h['retur']}, ".($b === null ? 'tidak terbaca' : "terbaca {$b['sisa']}/{$b['retur']}");
            }
            $this->line(sprintf('%s dibaca dalam %.1f dtk', $foto, $hasil['detik']));
        }

        $persen = $total ? (int) floor($benar / $total * 100) : 0;
        $this->info("{$benar} / {$total} baris benar ({$persen}%)");
        foreach ($salah as $s) {
            $this->line('  - '.$s);
        }

        return $persen >= (int) $this->option('batas') ? self::SUCCESS : self::FAILURE;
    }
}
