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
    public static function kalimatTagih(array $d, string $periode, int $dibuat): string
    {
        $panggil = Ringkasan::panggil($d['pengaturan'] ?? []);
        $nama = fn (int $id) => $d['toko'][$id]['nama'] ?? 'Toko #'.$id;
        $rekap = Siklus::rekap($d, $periode);
        $janggal = array_map($nama, array_keys(array_filter($rekap, fn ($r) => $r['status'] === 'janggal')));
        $belum = array_map($nama, array_keys(array_filter($rekap, fn ($r) => in_array($r['status'], ['belum_lapor', 'data_kurang'], true))));
        $catatan = [];
        if ($janggal) {
            $catatan[] = implode(', ', $janggal).' saya tahan karena sisa + retur melebihi stok';
        }
        if ($belum) {
            $catatan[] = implode(' dan ', $belum).' belum lapor sisa, jadi belum ditagih';
        }

        return $dibuat.' tagihan '.Siklus::namaBulan($periode).' siap '.$panggil.' periksa.'.($catatan ? ' '.ucfirst(implode('. ', $catatan)).'.' : '');
    }
}
