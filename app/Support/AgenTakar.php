<?php

namespace App\Support;

/**
 * Agen Takar: batas langkah, jalur baku per jenis tugas, dan kalimat baku untuk halaman Agen. Tool-nya ada
 * di App\Agent\AlatAgen, loop-nya di App\Agent\AgentRunner (LLM memilih tool, PHP menghitung).
 */
final class AgenTakar
{
    public const BATAS_LANGKAH = 8;

    /** Urutan tool saat tugas berjalan lancar (prompt agen memakai urutan yang sama). */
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
     * Label bulan untuk kalimat baku: nama bulan saja, ditambah tahun bila tanpa tahun agen akan menebak
     * tahun yang lain (aturan yang sama ada di prompt agen).
     */
    public static function labelBulan(string $jenis, string $periode, string $periodeBerjalan): string
    {
        $bulan = Siklus::namaBulan($periode);

        // Bulan tanpa tahun dibaca sebagai bulan terdekat: yang lebih dari 6 bulan sebelum bulan berjalan jatuh di tahun berikutnya.
        $m = (int) substr($periode, 5, 2);
        $tebak = sprintf('%04d-%02d', (int) substr($periodeBerjalan, 0, 4) + ($m < (int) substr($periodeBerjalan, 5, 2) - 6 ? 1 : 0), $m);

        return $tebak === $periode ? $bulan : Siklus::namaPeriode($periode);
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
     * Kalimat hasil tugas rekap dan tagih: jumlah draf, toko yang ditahan karena selisih janggal, dan toko yang
     * belum lapor (dihitung dari data, bukan dari model).
     */
    public static function kalimatTagih(array $d, string $periode, int $dibuat, ?array $cakupan = null): string
    {
        return $dibuat.' tagihan '.Siklus::namaBulan($periode).' siap '.Ringkasan::panggil($d['pengaturan'] ?? []).' periksa.'.self::catatanTagih($d, $periode, $cakupan);
    }

    /**
     * Kalimat hasil dicatat sekali saat tugas selesai. Begitu sebagian tagihannya diputuskan, awal kalimat
     * mengikuti yang masih menunggu supaya cocok dengan total di sebelahnya.
     */
    public static function hasilKini(?string $hasil, int $menunggu): ?string
    {
        return preg_replace_callback(
            '/^(\d+) (tagihan \S+) siap (.+?) periksa\./u',
            fn ($m) => $menunggu === 0 || $menunggu === (int) $m[1] ? $m[0] : "{$menunggu} dari {$m[1]} {$m[2]} masih menunggu keputusan {$m[3]}.",
            $hasil ?? '',
        ) ?: $hasil;
    }

    /**
     * Toko yang tidak ditagih dan sebabnya, diawali spasi (kosong bila tidak ada).
     *
     * @param  ?array  $cakupan  hasil AlatAgen::cakupan(); null = semua toko
     */
    public static function catatanTagih(array $d, string $periode, ?array $cakupan = null): string
    {
        $nama = fn (int $id) => $d['toko'][$id]['nama'] ?? 'Toko #'.$id;
        $rekap = Siklus::rekap($d, $periode);
        if ($cakupan !== null) {
            $rekap = array_intersect_key($rekap, array_flip($cakupan['ids']));
        }
        $janggal = array_map($nama, array_keys(array_filter($rekap, fn ($r) => $r['status'] === 'janggal')));
        $belum = array_map($nama, array_keys(array_filter($rekap, fn ($r) => in_array($r['status'], ['belum_lapor', 'data_kurang'], true))));
        $catatan = [];
        if ($cakupan['kecuali'] ?? []) {
            $catatan[] = implode(', ', array_map($nama, $cakupan['kecuali'])).' saya lewati sesuai perintah';
        }
        if ($janggal) {
            $catatan[] = implode(', ', $janggal).' saya tahan karena sisa + retur melebihi stok';
        }
        if ($belum) {
            $catatan[] = implode(' dan ', $belum).' belum lapor sisa, jadi belum ditagih';
        }

        return $catatan ? ' '.ucfirst(implode('. ', $catatan)).'.' : '';
    }
}
