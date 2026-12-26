<?php

namespace App\Support;

/**
 * Agen Takar, tahap frontend: perencana langkah yang deterministik.
 *
 * Di PRD, LLM memilih tool satu per satu (batas 8 langkah) dan setiap tool dijalankan PHP. Selama backend
 * belum ada, kelas ini memilih urutan tool dari kata kunci instruksi, lalu menjalankan tool yang sama
 * (Siklus) untuk mendapatkan keluarannya. Durasi tiap langkah disimulasikan supaya jejak kerja bisa
 * diperiksa seperti tugas sungguhan. Ganti dengan agent loop + DeepSeek saat integrasi; bentuk tugas tetap.
 */
final class AgenTakar
{
    public const BATAS_LANGKAH = 8;

    /** Urutan tool saat tugas berjalan lancar; rencana() di bawah memakai urutan yang sama (diuji). */
    public const URUTAN = [
        'tagih' => ['ambil_pengiriman', 'ambil_laporan_sisa', 'hitung_rekap', 'cek_selisih', 'buat_draf_invoice', 'ajukan_persetujuan'],
        'rekomendasi' => ['ambil_pengiriman', 'ambil_laporan_sisa', 'hitung_rekomendasi', 'ringkas'],
    ];

    /** Kalimat baku per jenis: awal + tengah + bulan + akhir. Halaman Agen menampilkan potongan yang sama. */
    public const KALIMAT = [
        'tagih' => ['Rekap dan tagih', ' semua toko bulan ', ''],
        'rekomendasi' => ['Berapa yang harus dikirim', ' ke tiap toko bulan ', '?'],
    ];

    /**
     * Label bulan untuk kalimat baku: nama bulan saja, ditambah tahun bila tanpa tahun pahami() akan
     * menebak tahun yang lain.
     */
    public static function labelBulan(string $jenis, string $periode, string $periodeBerjalan): string
    {
        $bulan = Siklus::namaBulan($periode);
        [$awal, $tengah, $akhir] = self::KALIMAT[$jenis];

        return self::pahami($awal.$tengah.$bulan.$akhir, $periodeBerjalan)['periode'] === $periode ? $bulan : Siklus::namaPeriode($periode);
    }

    public static function kalimat(string $jenis, string $periode, string $periodeBerjalan): string
    {
        [$awal, $tengah, $akhir] = self::KALIMAT[$jenis];

        return $awal.$tengah.self::labelBulan($jenis, $periode, $periodeBerjalan).$akhir;
    }

    public const CONTOH = [
        'Rekap dan tagih semua toko bulan Desember',
        'Berapa yang harus dikirim ke tiap toko bulan Januari?',
        'Rekap dan tagih semua toko bulan November',
    ];

    /**
     * Pahami instruksi: jenis tugas dan periodenya.
     *
     * @return array{jenis:string,periode:?string}
     */
    public static function pahami(string $instruksi, string $periodeBerjalan): array
    {
        $t = mb_strtolower($instruksi);
        $periode = null;
        foreach (Siklus::BULAN as $i => $b) {
            if (str_contains($t, mb_strtolower($b))) {
                $bulan = sprintf('%02d', $i + 1);
                preg_match('/20\d\d/', $t, $th);
                // Tanpa tahun: bulan terdekat sebelum atau sesudah periode berjalan.
                $tahun = $th[0] ?? (string) ((int) substr($periodeBerjalan, 0, 4) + ((int) $bulan < (int) substr($periodeBerjalan, 5, 2) - 6 ? 1 : 0));
                $periode = $tahun.'-'.$bulan;
                break;
            }
        }
        if (str_contains($t, 'bulan depan')) {
            $periode = Siklus::geser($periodeBerjalan, 1);
        } elseif (str_contains($t, 'bulan ini')) {
            $periode = $periodeBerjalan;
        }

        $rekomendasi = preg_match('/(berapa|usul|rekomendasi|alokasi).*(kirim|titip)|(kirim|titip).*(berapa|bulan depan|berikutnya)/u', $t) === 1;
        $tagih = preg_match('/rekap|tagih|invoice|nota/u', $t) === 1;

        return match (true) {
            $rekomendasi => ['jenis' => 'rekomendasi', 'periode' => $periode ?? Siklus::geser($periodeBerjalan, 1)],
            $tagih => ['jenis' => 'tagih', 'periode' => $periode ?? $periodeBerjalan],
            default => ['jenis' => 'tidak_dipahami', 'periode' => $periode],
        };
    }

    /**
     * Susun langkah tugas dari data saat ini. Tidak menulis apa pun: tulis draf dilakukan saat tugas selesai.
     *
     * @return array{jenis:string,periode:?string,langkah:list<array>,hasil:string,status:string,galat:?string}
     */
    public static function rencana(array $d, string $instruksi, string $periodeBerjalan): array
    {
        ['jenis' => $jenis, 'periode' => $periode] = self::pahami($instruksi, $periodeBerjalan);
        $nama = fn (int $id) => $d['toko'][$id]['nama'] ?? 'Toko #'.$id;
        $panggil = Ringkasan::panggil($d['pengaturan'] ?? []);
        $langkah = [];
        $tambah = function (string $tool, string $judul, array $input, array $output, string $ringkas) use (&$langkah) {
            $n = count($langkah);
            // Durasi sintetis tapi stabil per tool: baca cepat, hitung sedang, LLM paling lama.
            $dasar = ['pikir' => 1600, 'ambil_pengiriman' => 420, 'ambil_laporan_sisa' => 380, 'hitung_rekap' => 640, 'cek_selisih' => 310, 'buat_draf_invoice' => 720, 'ajukan_persetujuan' => 180, 'hitung_rekomendasi' => 860, 'ringkas' => 1900][$tool] ?? 500;
            $langkah[] = ['urutan' => $n + 1, 'tool' => $tool, 'judul' => $judul, 'input' => $input, 'output' => $output, 'ringkas' => $ringkas, 'durasiMs' => $dasar + (crc32($tool.$n.json_encode($output)) % 260)];
        };

        if ($jenis === 'tidak_dipahami') {
            $tambah('ringkas', 'Memahami instruksi', ['instruksi' => $instruksi], ['jawaban' => 'tidak ada tool yang cocok'], 'Instruksi ini belum bisa dikerjakan agen.');

            return ['jenis' => $jenis, 'periode' => $periode, 'langkah' => $langkah, 'status' => 'gagal', 'hasil' => '',
                'galat' => 'Agen hanya bisa merekap dan menagih satu bulan, atau menghitung usulan kiriman bulan berikutnya. Coba tulis "Rekap dan tagih semua toko bulan Desember".'];
        }

        $sumber = $jenis === 'tagih' ? $periode : Siklus::geser($periode, -1);
        $rekap = Siklus::rekap($d, $sumber);
        $berisi = array_filter($rekap, fn ($r) => $r['status'] !== 'kosong');
        $bulan = Siklus::namaBulan($sumber);

        $kiriman = array_filter($d['kiriman'], fn ($k) => $k['status'] === 'dikirim' && Siklus::periode($k['tanggal']) === $sumber);
        $pcs = array_sum(array_map(fn ($k) => array_sum(array_column($k['item'], 'qty')), $kiriman));
        $tambah('ambil_pengiriman', 'Mengambil data titipan', ['periode' => $sumber], ['toko' => count($berisi), 'pengiriman' => count($kiriman), 'pcs' => $pcs],
            count($kiriman) ? count($kiriman).' pengiriman ke '.count($berisi).' toko, '.$pcs.' pcs.' : 'Tidak ada titipan '.$bulan.'.');

        if ($berisi === []) {
            return ['jenis' => $jenis, 'periode' => $periode, 'langkah' => $langkah, 'status' => 'gagal', 'hasil' => '',
                'galat' => 'Belum ada titipan yang dikirim di '.Siklus::namaPeriode($sumber).', jadi belum ada yang bisa '.($jenis === 'tagih' ? 'ditagih.' : 'dihitung.')];
        }

        $belum = array_keys(array_filter($berisi, fn ($r) => in_array($r['status'], ['belum_lapor', 'data_kurang'], true)));
        $tambah('ambil_laporan_sisa', 'Membaca laporan sisa', ['periode' => $sumber], ['sudahLapor' => count($berisi) - count($belum), 'belumLapor' => array_map($nama, $belum)],
            (count($berisi) - count($belum)).' toko sudah lapor'.($belum ? ', '.count($belum).' belum: '.implode(', ', array_map($nama, $belum)).'.' : '.'));

        if ($jenis === 'rekomendasi') {
            $usul = Siklus::rekomendasi($d, $sumber);
            $dihitung = array_filter($usul, fn ($u) => $u['baris'] !== []);
            $naik = count(array_filter($dihitung, fn ($u) => $u['jan'] > $u['des'] && ! $u['berhenti']));
            $turun = count(array_filter($dihitung, fn ($u) => $u['jan'] < $u['des'] && ! $u['berhenti']));
            $berhenti = array_keys(array_filter($dihitung, fn ($u) => $u['berhenti']));
            $tambah('hitung_rekomendasi', 'Menghitung usulan kiriman', ['dari' => $sumber, 'untuk' => $periode, 'periodeRiwayat' => 3],
                ['toko' => count($dihitung), 'naik' => $naik, 'turun' => $turun, 'berhenti' => array_map($nama, $berhenti), 'pcs' => array_sum(array_column($dihitung, 'jan'))],
                count($dihitung).' toko dihitung: '.$naik.' naik, '.$turun.' turun'.($berhenti ? ', '.count($berhenti).' disarankan berhenti titip.' : '.'));
            $ringkas = self::ringkasRekomendasi($dihitung, $berhenti, $nama, $periode);
            $tambah('ringkas', 'Menulis ringkasan', ['bahasa' => 'sederhana'], ['kalimat' => 1], $ringkas);

            return ['jenis' => $jenis, 'periode' => $periode, 'langkah' => $langkah, 'status' => 'selesai', 'hasil' => $ringkas, 'galat' => null];
        }

        $siap = array_filter($berisi, fn ($r) => $r['status'] === 'siap');
        $tambah('hitung_rekap', 'Menghitung terjual dan tagihan', ['periode' => $sumber, 'rumus' => 'stok awal + kirim − sisa − retur'],
            ['tokoDihitung' => count($siap), 'terjualPcs' => array_sum(array_column($siap, 'pcs')), 'total' => array_sum(array_column($siap, 'total'))],
            count($siap).' toko: '.array_sum(array_column($siap, 'pcs')).' pcs terjual, '.Rupiah::tulis(array_sum(array_column($siap, 'total'))).'.');

        $janggal = array_filter($berisi, fn ($r) => $r['status'] === 'janggal');
        $tambah('cek_selisih', 'Memeriksa selisih', ['periode' => $sumber],
            ['janggal' => array_values(array_map(fn ($r) => ['toko' => $nama($r['tokoId']), 'lapor' => $r['lapor'], 'stok' => $r['stok']], $janggal)), 'belumLapor' => count($belum)],
            $janggal ? count($janggal).' toko ditahan: '.implode(', ', array_map(fn ($r) => $nama($r['tokoId']).' (sisa + retur '.$r['lapor'].', stok '.$r['stok'].')', $janggal)).'.' : 'Tidak ada selisih janggal.');

        $coba = Siklus::buatDrafTagihan($d, $sumber, null, '');
        $tambah('buat_draf_invoice', 'Membuat draf tagihan', ['periode' => $sumber, 'toko' => array_keys($siap)],
            ['dibuat' => count($coba['dibuat']), 'dilewati' => count($coba['dilewati']), 'total' => array_sum(array_map(fn ($id) => $coba['tagihan'][$id.'|'.$sumber]['total'], $coba['dibuat']))],
            count($coba['dibuat']).' draf tagihan dibuat'.($coba['dilewati'] ? ', '.count($coba['dilewati']).' dilewati karena sudah diputuskan.' : '.'));

        if ($coba['dibuat'] === []) {
            return ['jenis' => $jenis, 'periode' => $periode, 'langkah' => $langkah, 'status' => 'selesai',
                'hasil' => 'Tidak ada tagihan '.$bulan.' yang perlu diputuskan lagi.', 'galat' => null];
        }

        $tambah('ajukan_persetujuan', 'Meminta persetujuan '.$panggil, ['tagihan' => count($coba['dibuat'])], ['status' => 'menunggu persetujuan'],
            count($coba['dibuat']).' tagihan menunggu keputusan '.$panggil.'.');

        $catatan = [];
        if ($janggal) {
            $catatan[] = implode(', ', array_map(fn ($r) => $nama($r['tokoId']), $janggal)).' saya tahan karena sisa + retur melebihi stok';
        }
        if ($belum) {
            $catatan[] = implode(' dan ', array_map($nama, $belum)).' belum lapor sisa, jadi belum ditagih';
        }

        return ['jenis' => $jenis, 'periode' => $periode, 'langkah' => $langkah, 'status' => 'menunggu', 'galat' => null,
            'hasil' => count($coba['dibuat']).' tagihan '.$bulan.' siap '.$panggil.' periksa.'.($catatan ? ' '.ucfirst(implode('. ', $catatan)).'.' : '')];
    }

    private static function ringkasRekomendasi(array $dihitung, array $berhenti, callable $nama, string $periode): string
    {
        $paling = $dihitung;
        uasort($paling, fn ($a, $b) => ($b['jan'] - $b['des']) <=> ($a['jan'] - $a['des']));
        $atas = array_key_first($paling);
        $teks = 'Kiriman '.Siklus::namaBulan($periode).' sebaiknya '.array_sum(array_column($dihitung, 'jan')).' pcs, dari '.array_sum(array_column($dihitung, 'des')).' pcs bulan lalu.';
        if ($atas !== null && $paling[$atas]['jan'] > $paling[$atas]['des']) {
            $teks .= ' '.$nama($atas).' paling laris, usulannya naik '.($paling[$atas]['jan'] - $paling[$atas]['des']).' pcs.';
        }
        if ($berhenti) {
            $teks .= ' '.implode(', ', array_map($nama, $berhenti)).' sepi tiga bulan; pertimbangkan berhenti titip.';
        }

        return $teks;
    }
}
