<?php

namespace App\Support;

/**
 * Persen laku per produk dan per toko untuk layar Produk dan Toko, beberapa bulan ke belakang.
 *
 * Laku = terjual ÷ stok (stok awal + kirim), aturan PRD F3. Untuk Desember hasilnya sama dengan Beranda
 * (retur Desember 0); untuk bulan lama, sisa yang ditarik dicatat sebagai retur sehingga rumus ini tetap benar.
 * Hanya toko berstatus siap (sudah lapor, tidak janggal) yang dihitung: toko lain tidak pernah tampil 0%.
 */
final class Performa
{
    /** Periode dari yang terlama ke yang terbaru, berakhir di $periode. @return list<string> */
    public static function deret(string $periode, int $jumlah = 3): array
    {
        return array_map(fn ($i) => Siklus::geser($periode, $i - $jumlah + 1), range(0, $jumlah - 1));
    }

    /**
     * @return array{periode:list<string>,rekap:array<string,array<int,array>>}
     */
    public static function rekap(array $d, string $periode, int $jumlah = 3): array
    {
        $deret = self::deret($periode, $jumlah);
        $rekap = [];
        foreach ($deret as $p) {
            $rekap[$p] = Siklus::rekap($d, $p);
        }

        return ['periode' => $deret, 'rekap' => $rekap];
    }

    /** Persen dibulatkan, atau null bila stok 0. */
    public static function persen(int $terjual, int $stok): ?int
    {
        return $stok > 0 ? (int) round($terjual / $stok * 100) : null;
    }

    /**
     * Per produk: laku tiap bulan (semua toko siap) dan rincian per toko di bulan terbaru.
     *
     * @return array<int,array{bulan:list<array>,persen:?int,nilai:?float,terjual:int,stok:int,sisa:int,perToko:list<array>,belum:list<array>}>
     */
    public static function produk(array $d, array $hasil): array
    {
        $terbaru = end($hasil['periode']);
        $out = [];
        foreach ($d['produk'] as $p) {
            $pid = $p['id'];
            $bulan = [];
            foreach ($hasil['periode'] as $per) {
                $terjual = $stok = 0;
                foreach ($hasil['rekap'][$per] as $r) {
                    $b = $r['baris'][$pid] ?? null;
                    if ($r['status'] === 'siap' && $b) {
                        $terjual += $b['terjual'];
                        $stok += ($b['stokAwal'] ?? 0) + $b['kirim'];
                    }
                }
                $bulan[] = ['periode' => $per, 'label' => mb_substr(Siklus::namaBulan($per), 0, 3), 'terjual' => $terjual, 'stok' => $stok, 'persen' => self::persen($terjual, $stok)];
            }

            $perToko = [];
            $belum = [];
            $sisa = 0;
            foreach ($hasil['rekap'][$terbaru] as $tid => $r) {
                $b = $r['baris'][$pid] ?? null;
                if (! $b) {
                    continue;
                }
                $toko = $d['toko'][$tid];
                if ($r['status'] !== 'siap') {
                    $belum[] = ['tokoId' => $tid, 'nama' => $toko['nama'], 'status' => $r['status']];

                    continue;
                }
                $stok = ($b['stokAwal'] ?? 0) + $b['kirim'];
                $sisa += (int) $b['sisa'];
                $perToko[] = [
                    'tokoId' => $tid, 'nama' => $toko['nama'], 'area' => $toko['area'],
                    'terjual' => $b['terjual'], 'stok' => $stok, 'sisa' => (int) $b['sisa'], 'retur' => (int) $b['retur'],
                    'persen' => self::persen($b['terjual'], $stok), 'nilai' => $stok > 0 ? $b['terjual'] / $stok : null,
                ];
            }
            usort($perToko, fn ($a, $b) => ($b['nilai'] ?? -1) <=> ($a['nilai'] ?? -1) ?: strcmp($a['nama'], $b['nama']));

            $akhir = end($bulan);
            $out[$pid] = [
                'bulan' => $bulan,
                'persen' => $akhir['persen'],
                'nilai' => $akhir['stok'] > 0 ? $akhir['terjual'] / $akhir['stok'] : null,
                'terjual' => $akhir['terjual'],
                'stok' => $akhir['stok'],
                'sisa' => $sisa,
                'perToko' => array_map(fn ($t) => array_diff_key($t, ['nilai' => 0]), $perToko),
                'belum' => $belum,
            ];
        }

        return $out;
    }

    /**
     * Per toko: laku tiap bulan dan status laporan bulan terbaru.
     *
     * @return array<int,array{bulan:list<array>,persen:?int,status:string}>
     */
    public static function toko(array $d, array $hasil): array
    {
        $terbaru = end($hasil['periode']);
        $out = [];
        foreach ($d['toko'] as $t) {
            $tid = $t['id'];
            $bulan = [];
            foreach ($hasil['periode'] as $per) {
                $r = $hasil['rekap'][$per][$tid] ?? null;
                $siap = $r && $r['status'] === 'siap';
                $terjual = $siap ? (int) $r['pcs'] : 0;
                $stok = $siap ? (int) $r['stok'] : 0;
                $bulan[] = ['periode' => $per, 'label' => mb_substr(Siklus::namaBulan($per), 0, 3), 'status' => $r['status'] ?? 'kosong', 'terjual' => $terjual, 'stok' => $stok, 'persen' => $siap ? self::persen($terjual, $stok) : null];
            }
            $akhir = end($bulan);
            $out[$tid] = ['bulan' => $bulan, 'persen' => $akhir['persen'], 'status' => $hasil['rekap'][$terbaru][$tid]['status'] ?? 'kosong'];
        }

        return $out;
    }

    /**
     * Keadaan bayar per toko dari semua tagihan: telat menang atas menunggu; lunas hanya bila tagihan
     * terakhir yang pernah dikirim sudah dibayar; toko yang belum pernah ditagih: null.
     *
     * @return array<int,array{keadaan:?string,telatHari:int,sisaHari:int,terbuka:int,totalTerbuka:int,riwayat:list<array>}>
     */
    public static function bayar(array $d, string $hariIni): array
    {
        $tempo = (int) $d['pengaturan']['tempoHari'];
        $per = [];
        foreach ($d['tagihan'] as $t) {
            $per[$t['tokoId']][] = $t;
        }
        $out = [];
        foreach ($d['toko'] as $toko) {
            $daftar = $per[$toko['id']] ?? [];
            usort($daftar, fn ($a, $b) => strcmp($b['periode'], $a['periode']));
            $telat = $tunggu = [];
            $terkirim = null;
            $riwayat = [];
            foreach ($daftar as $t) {
                $k = Siklus::keadaanBayar($t, $hariIni, $tempo);
                if ($k['keadaan'] === 'telat') {
                    $telat[] = $k + ['total' => $t['total']];
                } elseif ($k['keadaan'] === 'tunggu') {
                    $tunggu[] = $k + ['total' => $t['total']];
                }
                if ($terkirim === null && in_array($t['status'], ['sent', 'paid'], true)) {
                    $terkirim = $t;
                }
                $riwayat[] = ['periode' => $t['periode'], 'bulan' => Siklus::namaPeriode($t['periode']), 'kode' => $t['kode'] ?? null, 'total' => $t['total'], ...$k];
            }
            $keadaan = match (true) {
                $telat !== [] => 'telat',
                $tunggu !== [] => 'tunggu',
                $terkirim !== null && $terkirim['status'] === 'paid' => 'lunas',
                default => null,
            };
            $terbuka = [...$telat, ...$tunggu];
            $out[$toko['id']] = [
                'keadaan' => $keadaan,
                'telatHari' => $telat ? max(array_column($telat, 'telatHari')) : 0,
                'sisaHari' => $tunggu ? min(array_column($tunggu, 'sisaHari')) : 0,
                'terbuka' => count($terbuka),
                'totalTerbuka' => array_sum(array_column($terbuka, 'total')),
                'riwayat' => array_slice($riwayat, 0, 4),
            ];
        }

        return $out;
    }
}
