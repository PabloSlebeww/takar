<?php

namespace App\Support;

use Carbon\CarbonImmutable;

/**
 * Kalkulator siklus titipan (PRD "Aturan bisnis", rancangan skema §5). Semua angka dihitung di sini, bukan oleh LLM.
 *
 * Bekerja di atas data mentah Gudang (produk, toko, kiriman, laporan, tagihan) supaya saat backend
 * dibangun, isinya bisa dipindah ke RekapService/InvoiceService tanpa mengubah layar.
 *
 * - terjual = stok awal + kirim − sisa − retur; stok awal = sisa laporan periode sebelumnya (0 jika belum pernah dititipi).
 * - Status toko per periode: belum_lapor, data_kurang, janggal, siap (dan kosong = tidak ada titipan).
 * - Tagihan per toko = Σ terjual × harga setor; harga disalin saat draf dibuat.
 */
final class Siklus
{
    public const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

    // ─── Periode ───────────────────────────────────────────────────────

    public static function periode(string $tanggal): string
    {
        return substr($tanggal, 0, 7);
    }

    public static function geser(string $periode, int $bulan): string
    {
        return CarbonImmutable::createFromFormat('Y-m-d', $periode.'-01')->addMonthsNoOverflow($bulan)->format('Y-m');
    }

    public static function namaBulan(string $periode): string
    {
        return self::BULAN[(int) substr($periode, 5, 2) - 1];
    }

    public static function namaPeriode(string $periode): string
    {
        return self::namaBulan($periode).' '.substr($periode, 0, 4);
    }

    // ─── Rekap ─────────────────────────────────────────────────────────

    /**
     * Rekap satu toko di satu periode.
     *
     * @return array{tokoId:int,periode:string,status:string,baris:array<int,array{produkId:int,stokAwal:?int,kirim:int,sisa:?int,retur:?int,terjual:?int}>,pcs:int,total:int,stok:int,lapor:int,laporan:?array}
     */
    public static function rekapToko(array $d, int $tokoId, string $periode): array
    {
        $kirim = [];
        $pernahSebelum = false;
        foreach ($d['kiriman'] as $k) {
            if ($k['tokoId'] !== $tokoId || $k['status'] !== 'dikirim') {
                continue;
            }
            $p = self::periode($k['tanggal']);
            if ($p === $periode) {
                foreach ($k['item'] as $i) {
                    $kirim[$i['produkId']] = ($kirim[$i['produkId']] ?? 0) + $i['qty'];
                }
            } elseif ($p < $periode) {
                $pernahSebelum = true;
            }
        }

        $lalu = $d['laporan'][$tokoId.'|'.self::geser($periode, -1)] ?? null;
        $laporan = $d['laporan'][$tokoId.'|'.$periode] ?? null;
        // Titipan awal (barang yang sudah ada di toko saat mulai dicatat) menjadi stok awal di bulan itu saja.
        // Bulan sesudahnya stok awal kembali diambil dari laporan sisa; tanpa laporan = data kurang, bukan 0.
        $saldo = $d['toko'][$tokoId]['saldoAwal'] ?? null;
        if ($saldo !== null) {
            if ($saldo['periode'] === $periode && $lalu === null) {
                $lalu = ['item' => array_map(fn ($q) => ['sisa' => (int) $q, 'retur' => 0], $saldo['item'])];
            } elseif ($saldo['periode'] < $periode) {
                $pernahSebelum = true;
            }
        }
        // Stok awal tidak diketahui jika pernah dititipi tapi laporan bulan lalu tidak ada (jangan anggap 0).
        $dataKurang = $lalu === null && $pernahSebelum;

        $ids = array_unique([
            ...array_keys($kirim),
            ...array_keys($lalu['item'] ?? []),
            ...array_keys($laporan['item'] ?? []),
        ]);
        sort($ids);

        $baris = [];
        $janggal = false;
        foreach ($ids as $pid) {
            $awal = $dataKurang ? null : (int) ($lalu['item'][$pid]['sisa'] ?? 0);
            $q = (int) ($kirim[$pid] ?? 0);
            $isi = $laporan['item'][$pid] ?? null;
            $terjual = ($isi !== null && $awal !== null) ? $awal + $q - $isi['sisa'] - $isi['retur'] : null;
            if ($awal === 0 && $q === 0 && ($isi === null || ($isi['sisa'] + $isi['retur']) === 0)) {
                continue; // produk ini tidak pernah ada di toko pada periode ini
            }
            $janggal = $janggal || ($terjual !== null && $terjual < 0);
            $baris[$pid] = ['produkId' => $pid, 'stokAwal' => $awal, 'kirim' => $q, 'sisa' => $isi['sisa'] ?? null, 'retur' => $isi['retur'] ?? null, 'terjual' => $terjual];
        }

        $status = match (true) {
            $baris === [] => 'kosong',
            $dataKurang => 'data_kurang',
            $laporan === null => 'belum_lapor',
            $janggal => 'janggal',
            default => 'siap',
        };

        // Selisih janggal dihitung dari produk yang salah saja: produk lain yang laku tidak boleh menutupi kelebihannya.
        $salah = $status === 'janggal' ? array_filter($baris, fn ($b) => $b['terjual'] !== null && $b['terjual'] < 0) : [];
        $lapor = array_sum(array_map(fn ($b) => $b['sisa'] + $b['retur'], $salah));
        $stok = array_sum(array_map(fn ($b) => $b['stokAwal'] + $b['kirim'], $salah));
        $selisih = $salah === [] ? null : ['produk' => count($salah), 'lapor' => $lapor, 'stok' => $stok, 'lebih' => $lapor - $stok];

        $harga = array_column($d['produk'], 'hargaSetor', 'id');
        $siap = $status === 'siap';

        return [
            'tokoId' => $tokoId,
            'periode' => $periode,
            'status' => $status,
            'baris' => $baris,
            'stok' => array_sum(array_map(fn ($b) => ($b['stokAwal'] ?? 0) + $b['kirim'], $baris)),
            'selisih' => $selisih,
            'pcs' => $siap ? array_sum(array_column($baris, 'terjual')) : 0,
            'total' => $siap ? array_sum(array_map(fn ($b) => $b['terjual'] * ($harga[$b['produkId']] ?? 0), $baris)) : 0,
            'laporan' => $laporan,
        ];
    }

    /** Rekap semua toko aktif (dan toko berhenti yang masih punya titipan di periode itu). @return array<int,array> kunci id toko */
    public static function rekap(array $d, string $periode): array
    {
        $hasil = [];
        foreach ($d['toko'] as $t) {
            $r = self::rekapToko($d, $t['id'], $periode);
            if ($t['diarsipkan'] !== null && $r['status'] === 'kosong') {
                continue;
            }
            $hasil[$t['id']] = $r;
        }

        return $hasil;
    }

    /**
     * Status toko untuk layar (Beranda, Persetujuan, palet): status laporan digabung status tagihan.
     * siap = sudah lapor, draf tagihan ada atau belum dibuat; ok = disetujui; kirim = terkirim; lunas; tolak.
     */
    public static function statusLayar(array $rekap, ?array $tagihan): string
    {
        if ($rekap['status'] !== 'siap') {
            return $rekap['status'];
        }

        return match ($tagihan['status'] ?? 'draft') {
            'approved' => 'ok',
            'sent' => 'kirim',
            'paid' => 'lunas',
            'rejected' => 'tolak',
            default => 'siap',
        };
    }

    // ─── Tagihan ───────────────────────────────────────────────────────

    /**
     * buat_draf_invoice: buat atau timpa tagihan draft/rejected untuk toko yang siap, lewati yang sudah
     * approved, sent, atau paid. Draf milik toko yang tidak lagi siap dihapus (mis. laporannya jadi janggal).
     *
     * Tidak menulis apa pun: mengembalikan tagihan yang dibuat (kunci "tokoId|periode") untuk ditulis pemanggil.
     *
     * @return array{tagihan:array<string,array>,dibuat:list<int>,dilewati:list<int>,dihapus:list<int>}
     */
    public static function buatDrafTagihan(array $d, string $periode, ?int $tugasId, string $waktu, ?array $hanyaToko = null): array
    {
        $harga = array_column($d['produk'], 'hargaSetor', 'id');
        $modal = array_column($d['produk'], 'hargaModal', 'id');
        $dibuat = $dilewati = $dihapus = [];
        $semua = $d['tagihan'];
        $baru = [];
        foreach (self::rekap($d, $periode) as $tid => $r) {
            if ($hanyaToko !== null && ! in_array($tid, $hanyaToko, true)) {
                continue;
            }
            $kunci = $tid.'|'.$periode;
            $lama = $semua[$kunci] ?? null;
            if ($lama !== null && in_array($lama['status'], ['approved', 'sent', 'paid'], true)) {
                $dilewati[] = $tid;

                continue;
            }
            if ($r['status'] !== 'siap') {
                if ($lama !== null) {
                    unset($semua[$kunci]);
                    $dihapus[] = $tid;
                }

                continue;
            }
            $item = [];
            foreach ($r['baris'] as $b) {
                $h = $harga[$b['produkId']] ?? 0;
                // Harga setor dan harga modal disalin saat tagihan dibuat: mengubah harga produk tidak mengubah tagihan atau untung lama.
                $item[] = [...$b, 'harga' => $h, 'modal' => $modal[$b['produkId']] ?? null, 'subtotal' => $b['terjual'] * $h];
            }
            $semua[$kunci] = $baru[$kunci] = [
                'kode' => $lama['kode'] ?? self::kodeTagihan($semua, $periode),
                'tokoId' => $tid,
                'periode' => $periode,
                'status' => 'draft',
                'item' => $item,
                'pcs' => $r['pcs'],
                'total' => $r['total'],
                'tugasId' => $tugasId,
                'dibuat' => $waktu,
                'diputuskan' => null,
                'alasanTolak' => null,
                'dikirim' => null,
                'lunas' => null,
            ];
            $dibuat[] = $tid;
        }

        return ['tagihan' => $baru, 'dibuat' => $dibuat, 'dilewati' => $dilewati, 'dihapus' => $dihapus];
    }

    private static function kodeTagihan(array $tagihan, string $periode): string
    {
        $awalan = 'TGH-'.substr($periode, 2, 2).substr($periode, 5, 2).'-';
        $urut = 0;
        foreach ($tagihan as $t) {
            if (str_starts_with($t['kode'] ?? '', $awalan)) {
                $urut = max($urut, (int) substr($t['kode'], strlen($awalan)));
            }
        }

        return $awalan.sprintf('%03d', $urut + 1);
    }

    /** Jatuh tempo = tanggal dikirim + n hari (asumsi, PRD belum mengatur). */
    public static function jatuhTempo(array $tagihan, int $hari): ?string
    {
        return $tagihan['dikirim'] ? CarbonImmutable::parse($tagihan['dikirim'])->addDays($hari)->toDateString() : null;
    }

    /**
     * Keadaan bayar untuk layar Tagihan: draf, siap (disetujui, belum dikirim), tunggu, telat, lunas, tolak.
     *
     * @return array{keadaan:string,jatuhTempo:?string,telatHari:int,sisaHari:int}
     */
    public static function keadaanBayar(array $tagihan, string $hariIni, int $tempoHari): array
    {
        $tempo = self::jatuhTempo($tagihan, $tempoHari);
        $keadaan = match ($tagihan['status']) {
            'draft' => 'draf',
            'rejected' => 'tolak',
            'approved' => 'siap',
            'paid' => 'lunas',
            default => $hariIni > $tempo ? 'telat' : 'tunggu',
        };
        $selisih = $tempo ? (int) CarbonImmutable::parse($hariIni)->diffInDays(CarbonImmutable::parse($tempo), false) : 0;

        return [
            'keadaan' => $keadaan,
            'jatuhTempo' => $tempo,
            'telatHari' => $keadaan === 'telat' ? -$selisih : 0,
            'sisaHari' => $keadaan === 'tunggu' ? $selisih : 0,
        ];
    }

    // ─── Rekomendasi (F3) ──────────────────────────────────────────────

    /**
     * hitung_rekomendasi untuk periode setelah $sumber. Aturan PRD F3:
     * laku = terjual ÷ (stok awal + kirim). > 85%: kirim × 1,2 dibulatkan ke atas; 40–85%: tetap; < 40%: × 0,8 dibulatkan ke bawah.
     * < 30% tiga periode berturut-turut: berhenti titip. Hasil 0, sisa 0, belum ditandai berhenti: 1 unit.
     *
     * @return array<int,array{tokoId:int,status:string,baris:list<array>,des:int,jan:int,berhenti:bool}>
     */
    public static function rekomendasi(array $d, string $sumber): array
    {
        $tiga = [self::rekap($d, $sumber), self::rekap($d, self::geser($sumber, -1)), self::rekap($d, self::geser($sumber, -2))];
        $hasil = [];
        foreach ($tiga[0] as $tid => $r) {
            if ($r['status'] === 'kosong' || ($d['toko'][$tid]['diarsipkan'] ?? null) !== null) {
                continue;
            }
            $baris = [];
            if ($r['status'] === 'siap') {
                foreach ($r['baris'] as $pid => $b) {
                    if (($d['produk'][$pid]['diarsipkan'] ?? null) !== null) {
                        continue;
                    }
                    $stok = $b['stokAwal'] + $b['kirim'];
                    $laku = $stok > 0 ? $b['terjual'] / $stok : 0.0;
                    $riwayat = array_map(function ($rk) use ($pid) {
                        $x = $rk['baris'][$pid] ?? null;
                        if ($rk['status'] !== 'siap' || $x === null) {
                            return null;
                        }
                        $s = $x['stokAwal'] + $x['kirim'];

                        return $s > 0 ? $x['terjual'] / $s : null;
                    }, array_map(fn ($p) => $p[$tid] ?? ['status' => 'kosong'], $tiga));
                    $sepi = count(array_filter($riwayat, fn ($v) => $v !== null && $v < 0.3)) === 3;
                    $k = $b['kirim'];
                    // Bulan titipan awal tanpa kiriman: dasar hitungnya titipan awal itu, bukan kiriman 0
                    // (tanpa ini toko yang laku 15 dari 20 disarankan dikirimi 0).
                    $saldo = $d['toko'][$tid]['saldoAwal'] ?? null;
                    $dariSaldo = $k === 0 && $saldo !== null && $saldo['periode'] === $sumber && ($saldo['item'][$pid] ?? 0) > 0;
                    $dasar = $dariSaldo ? (int) $saldo['item'][$pid] : $k;
                    $ket = $dariSaldo ? ' dari titipan awal' : '';
                    [$n, $alasan, $arah] = match (true) {
                        $sepi => [0, 'Laku di bawah 30% tiga bulan berturut-turut', 'berhenti'],
                        $laku > 0.85 => [(int) ceil($dasar * 1.2), 'Laku '.self::persen($laku).', hampir habis. Tambah 20%'.$ket, 'naik'],
                        $laku >= 0.4 => [$dasar, 'Laku '.self::persen($laku).($dariSaldo ? ', jumlah sama dengan titipan awal' : ', jumlah tetap'), 'tetap'],
                        default => [(int) floor($dasar * 0.8), 'Laku '.self::persen($laku).', banyak sisa. Kurangi 20%'.$ket, 'turun'],
                    };
                    if ($n === 0 && ! $sepi && $b['sisa'] === 0) {
                        [$n, $alasan] = [1, 'Habis terjual, kirim 1 untuk mencoba lagi'];
                    }
                    $baris[] = [
                        'produkId' => $pid,
                        'stokAwal' => $b['stokAwal'],
                        'kirim' => $k,
                        'terjual' => $b['terjual'],
                        'sisa' => $b['sisa'],
                        'laku' => round($laku, 3),
                        'riwayatLaku' => $riwayat,
                        'usul' => $n,
                        'arah' => $n > $k ? 'naik' : ($n < $k ? ($n === 0 ? 'berhenti' : 'turun') : 'tetap'),
                        'alasan' => $alasan,
                    ];
                }
            }
            $des = array_sum(array_column($baris, 'kirim'));
            $hasil[$tid] = [
                'tokoId' => $tid,
                'status' => $r['status'],
                'baris' => $baris,
                'des' => $r['status'] === 'siap' ? $des : array_sum(array_column($r['baris'], 'kirim')),
                'jan' => array_sum(array_column($baris, 'usul')),
                'berhenti' => $baris !== [] && count(array_filter($baris, fn ($b) => $b['arah'] === 'berhenti')) === count($baris),
            ];
        }

        return $hasil;
    }

    public static function persen(float $v): string
    {
        return round($v * 100).'%';
    }
}
