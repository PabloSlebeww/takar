<?php

namespace App\Support;

/**
 * Pembaca foto nota (tiruan). Fase 1 belum memanggil model visi, jadi hasil baca dibuat dari stok toko itu
 * dengan pola yang sama seperti hasil model sungguhan: teks pendek tulisan tangan, angka sisa/retur,
 * satu baris yang angkanya ragu, dan satu baris yang produknya tidak dikenali.
 *
 * Hasilnya tetap harus diperiksa dan disimpan oleh pemilik (PRD F1). Diganti panggilan LLM di tahap backend;
 * lihat docs/DATA-DUMMY.md.
 */
final class PembacaNota
{
    /** Singkatan tulisan tangan per ikon produk (bentuk yang biasa ditulis penjaga warung). */
    private const SINGKAT = ['flame' => 'Blado', 'wheat' => 'Ori', 'cookie' => 'Nastar', 'croissant' => 'Kastngl', 'nut' => 'Rmpyk', 'disc-3' => 'Opk'];

    /**
     * @return array{baris:list<array{produkId:?int,teks:string,angka:string,sisa:int,retur:int,ragu:?array{0:int,1:int}}>,detik:float}
     */
    public static function baca(array $d, int $tokoId, string $periode, int $ulang = 0): array
    {
        $rekap = Siklus::rekapToko($d, $tokoId, $periode);
        $baris = [];
        $n = 0;
        $tidakDikenali = null;
        foreach ($rekap['baris'] as $pid => $b) {
            $stok = ($b['stokAwal'] ?? 0) + $b['kirim'];
            $h = crc32($tokoId.'|'.$pid.'|'.$periode.'|'.$ulang);
            $sisa = $stok > 0 ? (int) round($stok * (0.04 + ($h % 23) / 100)) : 0;
            $retur = ($h >> 5) % 5 === 0 ? min(2, max(0, $stok - $sisa)) : 0;
            $produk = $d['produk'][$pid];
            $teks = self::SINGKAT[$produk['ikon']] ?? mb_substr($produk['namaPendek'] ?: $produk['nama'], 0, 7);
            $baris[] = ['produkId' => $pid, 'teks' => $teks, 'angka' => $sisa.' / '.($retur ?: '-'), 'sisa' => $sisa, 'retur' => $retur, 'ragu' => null];
            $n++;
        }
        if ($baris !== []) {
            // Angka 9 dan 4 sering tertukar di tulisan tangan: tandai satu baris sebagai ragu.
            $i = crc32($tokoId.$periode.$ulang) % count($baris);
            $b = &$baris[$i];
            if ($b['sisa'] !== 4 && $b['sisa'] !== 9) {
                $b['sisa'] = 9;
            }
            $b['ragu'] = [9, 4];
            $b['angka'] = $b['sisa'].' / '.($b['retur'] ?: '-');
            unset($b);

            // Satu baris tidak dikenali: tulisannya disingkat terlalu pendek.
            if (count($baris) > 2) {
                $j = ($i + 2) % count($baris);
                $tidakDikenali = $baris[$j]['produkId'];
                $baris[$j]['produkId'] = null;
                $baris[$j]['teks'] = mb_substr($baris[$j]['teks'], 0, 3).' bkr';
            }
        }

        return ['baris' => $baris, 'detik' => round(2.4 + (crc32($tokoId.$ulang) % 15) / 10, 1), 'tebakan' => $tidakDikenali];
    }
}
