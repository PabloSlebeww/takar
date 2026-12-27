<?php

namespace App\Agent;

use App\Support\Ringkasan;
use App\Support\Rupiah;
use App\Support\Siklus;
use InvalidArgumentException;

/**
 * Tool Agen Takar: fungsi PHP murni atas data akun ($d = Gudang::semua()). Model hanya memilih tool dan
 * bulannya; semua angka dihitung di sini. Tidak ada tool yang menulis: draf tagihan ditulis AgentRunner.
 */
final class AlatAgen
{
    public const DAFTAR = ['ambil_pengiriman', 'ambil_laporan_sisa', 'hitung_rekap', 'cek_selisih', 'buat_draf_invoice', 'ajukan_persetujuan', 'hitung_rekomendasi', 'ringkas'];

    private const DESKRIPSI = [
        'ambil_pengiriman' => 'Ambil titipan yang dikirim ke toko pada satu bulan: jumlah toko, pengiriman, dan pcs.',
        'ambil_laporan_sisa' => 'Lihat toko mana yang sudah dan belum melaporkan sisa titipan pada satu bulan.',
        'hitung_rekap' => 'Hitung barang terjual dan total tagihan per toko yang datanya lengkap pada satu bulan.',
        'cek_selisih' => 'Periksa toko yang laporannya janggal (sisa + retur melebihi stok); tagihannya ditahan.',
        'buat_draf_invoice' => 'Buat draf tagihan untuk toko yang siap ditagih pada satu bulan. Tagihan yang sudah diputuskan pemilik dilewati.',
        'ajukan_persetujuan' => 'Minta pemilik memeriksa dan menyetujui draf tagihan bulan itu. Langkah terakhir tugas rekap dan tagih.',
        'hitung_rekomendasi' => 'Hitung usulan jumlah kiriman per toko untuk bulan tujuan, dari penjualan tiga bulan terakhir.',
        'ringkas' => 'Tulis satu atau dua kalimat jawaban untuk pemilik dari hasil tool sebelumnya. Langkah terakhir untuk tugas selain rekap dan tagih.',
    ];

    /** @return list<array> format `tools` (OpenAI-compatible) */
    public static function skema(): array
    {
        return array_map(fn (string $tool) => [
            'type' => 'function',
            'function' => [
                'name' => $tool,
                'description' => self::DESKRIPSI[$tool],
                'parameters' => $tool === 'ringkas'
                    ? ['type' => 'object', 'properties' => ['kalimat' => ['type' => 'string', 'description' => 'Jawaban untuk pemilik, bahasa Indonesia sederhana. Angka hanya dari hasil tool.']], 'required' => ['kalimat']]
                    : ['type' => 'object', 'properties' => ['periode' => ['type' => 'string', 'description' => 'Bulan dalam format YYYY-MM, misalnya 2026-12.']], 'required' => ['periode']],
            ],
        ], self::DAFTAR);
    }

    /**
     * @return array{judul:string, input:array, output:array, ringkas:string, berhenti:?string}
     *
     * @throws InvalidArgumentException tool tidak dikenal atau argumen salah
     */
    public static function jalankan(string $tool, array $d, array $argumen): array
    {
        if (! in_array($tool, self::DAFTAR, true)) {
            throw new InvalidArgumentException("Tool \"{$tool}\" tidak ada.");
        }
        if ($tool === 'ringkas') {
            $kalimat = is_string($argumen['kalimat'] ?? null) ? trim($argumen['kalimat']) : '';
            if ($kalimat === '') {
                throw new InvalidArgumentException('Tool ringkas butuh kalimat.');
            }

            return self::hasil('Menulis ringkasan', ['bahasa' => 'sederhana'], ['kalimat' => $kalimat], mb_substr($kalimat, 0, 600), 'selesai');
        }
        $periode = self::periode($argumen, $tool);

        $nama = fn (int $id) => $d['toko'][$id]['nama'] ?? 'Toko #'.$id;
        $rekap = fn (string $p) => array_filter(Siklus::rekap($d, $p), fn ($r) => $r['status'] !== 'kosong');

        return match ($tool) {
            'ambil_pengiriman' => self::ambilPengiriman($d, $periode, $rekap($periode)),
            'ambil_laporan_sisa' => self::ambilLaporan($rekap($periode), $nama, $periode),
            'hitung_rekap' => self::hitungRekap($rekap($periode), $periode),
            'cek_selisih' => self::cekSelisih($rekap($periode), $nama, $periode),
            'buat_draf_invoice' => self::ringkasDraf($d, $periode, Siklus::buatDrafTagihan($d, $periode, null, '')),
            'ajukan_persetujuan' => self::ajukan($d, $periode),
            'hitung_rekomendasi' => self::rekomendasi($d, $periode, $nama),
        };
    }

    /** @throws InvalidArgumentException periode tidak berformat YYYY-MM */
    public static function periode(array $argumen, string $tool = 'buat_draf_invoice'): string
    {
        $periode = $argumen['periode'] ?? null;
        if (! is_string($periode) || preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $periode) !== 1) {
            throw new InvalidArgumentException("Tool {$tool} butuh periode berformat YYYY-MM.");
        }

        return $periode;
    }

    private static function hasil(string $judul, array $input, array $output, string $ringkas, ?string $berhenti = null): array
    {
        return ['judul' => $judul, 'input' => $input, 'output' => $output, 'ringkas' => $ringkas, 'berhenti' => $berhenti];
    }

    private static function ambilPengiriman(array $d, string $periode, array $berisi): array
    {
        $kiriman = array_filter($d['kiriman'], fn ($k) => $k['status'] === 'dikirim' && Siklus::periode($k['tanggal']) === $periode);
        $pcs = array_sum(array_map(fn ($k) => array_sum(array_column($k['item'], 'qty')), $kiriman));

        return self::hasil('Mengambil data titipan', ['periode' => $periode], ['toko' => count($berisi), 'pengiriman' => count($kiriman), 'pcs' => $pcs],
            count($kiriman) ? count($kiriman).' pengiriman ke '.count($berisi).' toko, '.$pcs.' pcs.' : 'Tidak ada titipan '.Siklus::namaBulan($periode).'.');
    }

    private static function belum(array $berisi): array
    {
        return array_keys(array_filter($berisi, fn ($r) => in_array($r['status'], ['belum_lapor', 'data_kurang'], true)));
    }

    private static function ambilLaporan(array $berisi, callable $nama, string $periode): array
    {
        $belum = self::belum($berisi);

        return self::hasil('Membaca laporan sisa', ['periode' => $periode], ['sudahLapor' => count($berisi) - count($belum), 'belumLapor' => array_map($nama, $belum)],
            (count($berisi) - count($belum)).' toko sudah lapor'.($belum ? ', '.count($belum).' belum: '.implode(', ', array_map($nama, $belum)).'.' : '.'));
    }

    private static function hitungRekap(array $berisi, string $periode): array
    {
        $siap = array_filter($berisi, fn ($r) => $r['status'] === 'siap');
        $pcs = array_sum(array_column($siap, 'pcs'));
        $total = array_sum(array_column($siap, 'total'));

        return self::hasil('Menghitung terjual dan tagihan', ['periode' => $periode, 'rumus' => 'stok awal + kirim − sisa − retur'],
            ['tokoDihitung' => count($siap), 'terjualPcs' => $pcs, 'total' => $total],
            count($siap).' toko: '.$pcs.' pcs terjual, '.Rupiah::tulis($total).'.');
    }

    private static function cekSelisih(array $berisi, callable $nama, string $periode): array
    {
        $janggal = array_filter($berisi, fn ($r) => $r['status'] === 'janggal');

        return self::hasil('Memeriksa selisih', ['periode' => $periode],
            ['janggal' => array_values(array_map(fn ($r) => ['toko' => $nama($r['tokoId']), 'lapor' => $r['lapor'], 'stok' => $r['stok']], $janggal)), 'belumLapor' => count(self::belum($berisi))],
            $janggal ? count($janggal).' toko ditahan: '.implode(', ', array_map(fn ($r) => $nama($r['tokoId']).' (sisa + retur '.$r['lapor'].', stok '.$r['stok'].')', $janggal)).'.' : 'Tidak ada selisih janggal.');
    }

    /**
     * Langkah buat_draf_invoice dari hasil Siklus::buatDrafTagihan: pratinjau (jalankan) atau hasil tulis
     * sungguhan (Gudang::tulisDrafAgen), supaya jejak kerja memuat angka yang benar-benar ditulis.
     *
     * @param  int  $ditahan  tagihan yang dilewati karena pemilik memutuskannya saat agen berjalan
     */
    public static function ringkasDraf(array $d, string $periode, array $hasil, int $ditahan = 0): array
    {
        $siap = array_keys(array_filter(Siklus::rekap($d, $periode), fn ($r) => $r['status'] === 'siap'));
        $dilewati = count($hasil['dilewati']) + $ditahan;

        return self::hasil('Membuat draf tagihan', ['periode' => $periode, 'toko' => $siap],
            ['dibuat' => count($hasil['dibuat']), 'dilewati' => $dilewati, 'total' => array_sum(array_map(fn ($id) => $hasil['tagihan'][$id.'|'.$periode]['total'], $hasil['dibuat']))],
            count($hasil['dibuat']).' draf tagihan dibuat'.($dilewati ? ', '.$dilewati.' dilewati karena sudah diputuskan.' : '.'));
    }

    private static function ajukan(array $d, string $periode): array
    {
        $panggil = Ringkasan::panggil($d['pengaturan'] ?? []);
        $draf = count(array_filter($d['tagihan'], fn ($t) => $t['periode'] === $periode && $t['status'] === 'draft'));

        return self::hasil('Meminta persetujuan '.$panggil, ['tagihan' => $draf], ['status' => 'menunggu persetujuan'], $draf.' tagihan menunggu keputusan '.$panggil.'.', 'menunggu');
    }

    private static function rekomendasi(array $d, string $periode, callable $nama): array
    {
        $sumber = Siklus::geser($periode, -1);
        $dihitung = array_filter(Siklus::rekomendasi($d, $sumber), fn ($u) => $u['baris'] !== []);
        $naik = count(array_filter($dihitung, fn ($u) => $u['jan'] > $u['des'] && ! $u['berhenti']));
        $turun = count(array_filter($dihitung, fn ($u) => $u['jan'] < $u['des'] && ! $u['berhenti']));
        $berhenti = array_keys(array_filter($dihitung, fn ($u) => $u['berhenti']));

        return self::hasil('Menghitung usulan kiriman', ['dari' => $sumber, 'untuk' => $periode, 'periodeRiwayat' => 3],
            ['toko' => count($dihitung), 'naik' => $naik, 'turun' => $turun, 'berhenti' => array_map($nama, $berhenti), 'pcs' => array_sum(array_column($dihitung, 'jan'))],
            count($dihitung).' toko dihitung: '.$naik.' naik, '.$turun.' turun'.($berhenti ? ', '.count($berhenti).' disarankan berhenti titip.' : '.'));
    }
}
