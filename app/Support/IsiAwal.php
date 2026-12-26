<?php

namespace App\Support;

use Illuminate\Support\Carbon;

/**
 * Isian awal sesi dari data contoh (skenario demo PRD): Oktober sampai Desember 2026.
 *
 * - Oktober dan November: semua toko lapor, sisa 0 (cadangan ditarik sebagai retur), tagihan Oktober lunas semua,
 *   tagihan November sebagian lunas, dua telat.
 * - Desember: 12 toko siap (draf tagihan dari tugas #24 pukul 14.05), Kedai Mang Ujang janggal, 2 toko belum lapor.
 * - Riwayat dibangun dari kejadian di atas supaya layar Riwayat tidak kosong.
 *
 * Seluruh isi ini dummy. Lihat docs/DATA-DUMMY.md.
 */
final class IsiAwal
{
    public static function buat(): array
    {
        $d = [
            'produk' => self::produk(),
            'toko' => self::toko(),
            'kiriman' => [],
            'laporan' => [],
            'tagihan' => [],
            'tugas' => [],
            'riwayat' => [],
            'pengaturan' => [
                'nama' => ContohData::pemilik()['nama'],
                'usaha' => ContohData::pemilik()['usaha'],
                'wa' => '6281200000999',
                'sapaan' => 'ibu',
                'tempoHari' => 7,
                'pesanTagihan' => "Halo {pemilik}, berikut tagihan titipan {toko} untuk {periode} dari {usaha}:\n{rincian}\nTotal {total}, mohon dibayar paling lambat {jatuh_tempo}. Terima kasih.",
            ],
            'jamMulai' => time(),
        ];

        $awal = ContohData::kiriman();
        usort($awal, fn ($a, $b) => $a['id'] <=> $b['id']);
        foreach ($awal as $k) {
            $d['kiriman'][$k['id']] = [...$k, 'kode' => Gudang::kodeBaru($d['kiriman'], $k['tanggal'])];
        }

        $kejadian = [];
        $catat = function (string $waktu, string $pelaku, string $aksi, string $kalimat, array $subjek, ?int $tugas = null, array $rincian = []) use (&$kejadian) {
            $kejadian[] = compact('waktu', 'pelaku', 'aksi', 'kalimat', 'subjek', 'rincian') + ['tugasId' => $tugas];
        };
        foreach ($d['kiriman'] as $k) {
            $toko = $d['toko'][$k['tokoId']]['nama'];
            $pcs = array_sum(array_column($k['item'], 'qty'));
            $jam = $k['status'] === 'draf' ? '2026-12-27 16:'.sprintf('%02d', 10 + $k['tokoId']).':00' : $k['tanggal'].' 07:'.sprintf('%02d', 5 + $k['tokoId'] * 3).':00';
            $catat($jam, 'pemilik', $k['status'] === 'draf' ? 'kiriman.draf' : 'kiriman.catat',
                ($k['status'] === 'draf' ? 'Membuat draf kiriman ' : 'Mencatat kiriman ').$k['kode']." ke {$toko}, {$pcs} pcs", ['jenis' => 'kiriman', 'id' => $k['id'], 'label' => $k['kode']]);
        }

        // Laporan sisa Oktober & November: sisa 0, kelebihan kiriman ditarik sebagai retur.
        $terjual = ['2026-10' => ContohData::terjualOktober(), '2026-11' => array_column(ContohData::tagihanNovember(), 'qty', 'tokoId')];
        foreach ($terjual as $periode => $perToko) {
            foreach ($perToko as $tid => $q) {
                $kirim = self::kirimPeriode($d, $tid, $periode);
                $item = [];
                foreach ($kirim as $pid => $n) {
                    $item[$pid] = ['sisa' => 0, 'retur' => $n - $q[$pid - 1]];
                }
                $tanggal = Siklus::geser($periode, 1).'-0'.(1 + $tid % 2).' '.sprintf('%02d', 8 + $tid % 9).':'.sprintf('%02d', ($tid * 7) % 60).':00';
                $d['laporan'][$tid.'|'.$periode] = ['tokoId' => $tid, 'periode' => $periode, 'sumber' => $tid % 4 === 0 ? 'foto' : 'form', 'foto' => null, 'item' => $item, 'dikonfirmasi' => $tanggal];
                $catat($tanggal, 'pemilik', 'laporan.konfirmasi', 'Mengonfirmasi laporan sisa '.$d['toko'][$tid]['nama'].' '.Siklus::namaBulan($periode), ['jenis' => 'toko', 'id' => $tid, 'label' => $d['toko'][$tid]['nama']]);
            }
        }

        // Laporan sisa Desember: 12 toko siap, Kedai Mang Ujang janggal, Bu Sari dan Bang Odi belum lapor.
        foreach (ContohData::toko() as $t) {
            $item = [];
            if ($t['status'] === 'siap') {
                foreach ($t['sisa'] as $j => $s) {
                    $item[$j + 1] = ['sisa' => $s, 'retur' => 0];
                }
            } elseif ($t['status'] === 'janggal') {
                $j = ContohData::laporanJanggal();
                foreach ($j['sisa'] as $i => $s) {
                    $item[$i + 1] = ['sisa' => $s, 'retur' => $j['retur'][$i]];
                }
            } else {
                continue;
            }
            $tanggal = '2026-12-'.(24 + $t['id'] % 4).' '.sprintf('%02d', 9 + $t['id'] % 5).':'.sprintf('%02d', ($t['id'] * 11) % 60).':00';
            $d['laporan'][$t['id'].'|2026-12'] = ['tokoId' => $t['id'], 'periode' => '2026-12', 'sumber' => $t['id'] % 3 === 0 ? 'foto' : 'form', 'foto' => null, 'item' => $item, 'dikonfirmasi' => $tanggal];
            $catat($tanggal, 'pemilik', 'laporan.konfirmasi', 'Mengonfirmasi laporan sisa '.$t['nama'].' Desember', ['jenis' => 'toko', 'id' => $t['id'], 'label' => $t['nama']]);
        }

        // Tugas agen: rencana dibuat dari data, tagihan ditulis setelahnya (tugas lama tetap utuh).
        $tugas = [
            19 => ['Rekap dan tagih semua toko bulan Oktober', '2026-11-02 08:40:12'],
            20 => ['Berapa yang harus dikirim ke tiap toko bulan November?', '2026-11-02 08:52:40'],
            21 => ['Rekap dan tagih semua toko bulan November', '2026-12-02 09:10:05'],
            22 => ['Rekap dan tagih semua toko bulan November', '2026-12-02 09:14:31'],
            23 => ['Berapa yang harus dikirim ke tiap toko bulan Desember?', '2026-12-02 09:31:18'],
            24 => ['Rekap dan tagih semua toko bulan Desember', '2026-12-28 14:05:02'],
        ];
        foreach ($tugas as $id => [$instruksi, $mulai]) {
            $r = AgenTakar::rencana($d, $instruksi, Siklus::periode($mulai));
            if ($id === 21) {
                // Contoh tugas gagal: API LLM tidak menjawab di langkah ketiga (PRD: berhenti dengan pesan jelas).
                $r['langkah'] = array_slice($r['langkah'], 0, 2);
                [$r['status'], $r['hasil'], $r['galat']] = ['gagal', '', 'Layanan AI tidak menjawab dalam 30 detik di langkah 3. Tidak ada tagihan yang dibuat. Jalankan lagi perintahnya.'];
            }
            $d['tugas'][$id] = ['id' => $id, 'instruksi' => $instruksi, ...$r, 'mulai' => $mulai, 'mulaiMs' => 0, 'diterapkan' => true];
            $selesai = Carbon::parse($mulai)->addMilliseconds(array_sum(array_column($r['langkah'], 'durasiMs')))->toDateTimeString();
            $catat($mulai, 'pemilik', 'tugas.mulai', 'Memberi perintah ke agen: "'.$instruksi.'"', ['jenis' => 'tugas', 'id' => $id, 'label' => 'Tugas #'.$id], $id);
            if ($r['jenis'] !== 'tagih' || $r['status'] !== 'menunggu') {
                $catat($selesai, 'agen', $r['status'] === 'gagal' ? 'tugas.gagal' : 'tugas.selesai', $r['status'] === 'gagal' ? "Tugas #{$id} berhenti: {$r['galat']}" : "Menyelesaikan tugas #{$id}: {$r['hasil']}", ['jenis' => 'tugas', 'id' => $id, 'label' => 'Tugas #'.$id], $id);
            }
        }

        // Tagihan: Oktober (lunas semua), November (sebagian), Desember (draf).
        $nov = ContohData::tagihanNovember();
        foreach ([['2026-10', 19], ['2026-11', 22], ['2026-12', 24]] as [$periode, $tid]) {
            $waktu = Carbon::parse($d['tugas'][$tid]['mulai'])->addMilliseconds(array_sum(array_column($d['tugas'][$tid]['langkah'], 'durasiMs')))->toDateTimeString();
            $hasil = Siklus::buatDrafTagihan($d, $periode, $tid, $waktu);
            $d['tagihan'] = [...$d['tagihan'], ...$hasil['tagihan']];
            $catat($waktu, 'agen', 'tagihan.draf', 'Membuat '.count($hasil['dibuat']).' draf tagihan '.Siklus::namaBulan($periode).', menunggu persetujuan', ['jenis' => 'tugas', 'id' => $tid, 'label' => 'Tugas #'.$tid], $tid);
            if ($periode === '2026-12') {
                continue;
            }
            foreach ($hasil['dibuat'] as $i => $tokoId) {
                $k = $tokoId.'|'.$periode;
                $t = &$d['tagihan'][$k];
                $setuju = substr($waktu, 0, 10).' 19:'.sprintf('%02d', 30 + $i).':00';
                if ($periode === '2026-10') {
                    $kirim = '2026-11-03 08:'.sprintf('%02d', 10 + $i * 2).':00';
                    $lunas = '2026-11-'.sprintf('%02d', 4 + (($i * 11 + 3) % 9)).' 16:'.sprintf('%02d', 5 + $i).':00';
                } else {
                    $n = $nov[$tokoId - 1];
                    $kirim = '2026-12-'.sprintf('%02d', $n['dikirim']).' 08:'.sprintf('%02d', 10 + $i * 2).':00';
                    $lunas = $n['lunas'] ? '2026-12-'.sprintf('%02d', $n['lunas']).' 16:'.sprintf('%02d', 5 + $i).':00' : null;
                }
                $t['status'] = $lunas ? 'paid' : 'sent';
                [$t['diputuskan'], $t['dikirim'], $t['lunas']] = [$setuju, $kirim, $lunas];
                $label = ['jenis' => 'tagihan', 'id' => $k, 'label' => $t['kode']];
                $nama = $d['toko'][$tokoId]['nama'].' '.Siklus::namaBulan($periode);
                $catat($setuju, 'pemilik', 'tagihan.setujui', "Menyetujui tagihan {$nama}, ".Rupiah::tulis($t['total']), $label);
                $catat($kirim, 'pemilik', 'tagihan.kirim', "Mengirim tagihan {$nama} lewat WhatsApp", $label);
                if ($lunas) {
                    $catat($lunas, 'pemilik', 'tagihan.lunas', "Menandai lunas tagihan {$nama}, ".Rupiah::tulis($t['total']).' masuk', $label);
                }
                unset($t);
            }
        }

        usort($kejadian, fn ($a, $b) => $a['waktu'] <=> $b['waktu']);
        foreach ($kejadian as $i => $k) {
            $d['riwayat'][] = ['id' => $i + 1, ...$k, 'rincian' => $k['rincian']];
        }

        $d['berikut'] = [
            'produk' => max(array_keys($d['produk'])) + 1,
            'toko' => max(array_keys($d['toko'])) + 1,
            'kiriman' => max(array_keys($d['kiriman'])) + 1,
            'tugas' => max(array_keys($d['tugas'])) + 1,
            'riwayat' => count($d['riwayat']) + 1,
        ];

        return $d;
    }

    /** @return array<int,int> jumlah dikirim per produk */
    private static function kirimPeriode(array $d, int $tokoId, string $periode): array
    {
        $hasil = [];
        foreach ($d['kiriman'] as $k) {
            if ($k['tokoId'] === $tokoId && $k['status'] === 'dikirim' && Siklus::periode($k['tanggal']) === $periode) {
                foreach ($k['item'] as $i) {
                    $hasil[$i['produkId']] = ($hasil[$i['produkId']] ?? 0) + $i['qty'];
                }
            }
        }
        ksort($hasil);

        return $hasil;
    }

    private static function produk(): array
    {
        $detail = ContohData::produkDetail();
        $hasil = [];
        foreach (ContohData::produk() as $p) {
            $hasil[$p['id']] = [
                'id' => $p['id'],
                'nama' => $p['namaLengkap'],
                'namaPendek' => $detail[$p['id']]['namaPendek'],
                'ikon' => $p['ikon'],
                'hargaModal' => ContohData::hargaModal()[$p['id']],
                'hargaSetor' => $p['hargaSetor'],
                'hargaJualSaran' => $detail[$p['id']]['hargaJualSaran'],
                'masaSimpanHari' => $detail[$p['id']]['masaSimpanHari'],
                'diarsipkan' => null,
                'dibuat' => '2026-03-01 08:00:00',
            ];
        }

        return $hasil;
    }

    private static function toko(): array
    {
        $detail = ContohData::tokoDetail();
        $hasil = [];
        foreach (ContohData::toko() as $t) {
            $hasil[$t['id']] = [
                'id' => $t['id'],
                'nama' => $t['nama'],
                'namaPemilik' => ContohData::tokoPemilik()[$t['id']][0],
                'tipe' => ContohData::tokoPemilik()[$t['id']][1],
                'area' => $t['area'],
                'alamat' => $detail[$t['id']]['alamat'],
                'wa' => $t['wa'],
                'lat' => $detail[$t['id']]['lat'],
                'lng' => $detail[$t['id']]['lng'],
                'bergabung' => $detail[$t['id']]['bergabung'],
                'saldoAwal' => null,
                'diarsipkan' => null,
            ];
        }

        return $hasil;
    }
}
