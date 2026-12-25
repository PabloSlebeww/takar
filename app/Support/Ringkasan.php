<?php

namespace App\Support;

/**
 * Angka bersama untuk kerangka (badge, notifikasi, palet) dan Beranda, dihitung dari GudangSesi lewat Siklus.
 * Satu sumber supaya menyimpan laporan, menyetujui, atau menandai lunas langsung terlihat di semua layar.
 */
final class Ringkasan
{
    public function __construct(private readonly GudangSesi $gudang) {}

    /** Periode yang sedang direkap: bulan berjalan. */
    public function periode(): string
    {
        return $this->gudang->periodeBerjalan();
    }

    /** @return array<int,array{rekap:array,tagihan:?array,status:string}> kunci id toko */
    public function toko(?string $periode = null): array
    {
        $periode ??= $this->periode();
        $d = $this->gudang->semua();
        $hasil = [];
        foreach (Siklus::rekap($d, $periode) as $tid => $r) {
            $t = $d['tagihan'][$tid.'|'.$periode] ?? null;
            $hasil[$tid] = ['rekap' => $r, 'tagihan' => $t, 'status' => Siklus::statusLayar($r, $t)];
        }

        return $hasil;
    }

    /**
     * Tagihan terkirim yang belum lunas, semua periode (Beranda "Belum dibayar", tugas telat, notifikasi).
     *
     * @return list<array>
     */
    public function tagihanTerbuka(): array
    {
        $d = $this->gudang->semua();
        $hari = $this->gudang->hariIni();
        $tempo = (int) $d['pengaturan']['tempoHari'];
        $hasil = [];
        foreach ($d['tagihan'] as $t) {
            if ($t['status'] !== 'sent') {
                continue;
            }
            $k = Siklus::keadaanBayar($t, $hari, $tempo);
            $hasil[] = [...$t, ...$k, 'toko' => $d['toko'][$t['tokoId']]['nama']];
        }
        usort($hasil, fn ($a, $b) => $b['telatHari'] <=> $a['telatHari']);

        return $hasil;
    }

    /** Tautan wa.me dengan pesan terisi. */
    public static function wa(string $nomor, string $pesan): string
    {
        return 'https://wa.me/'.$nomor.'?text='.rawurlencode($pesan);
    }

    /** Pesan tagihan dari templat pengaturan (Tagihan, Persetujuan). */
    public function pesanTagihan(array $t): string
    {
        $d = $this->gudang->semua();
        $p = $d['pengaturan'];
        $rincian = implode("\n", array_map(fn ($i) => '- '.($d['produk'][$i['produkId']]['nama'] ?? 'Produk').": {$i['terjual']} × ".Rupiah::tulis($i['harga']).' = '.Rupiah::tulis($i['subtotal']),
            array_filter($t['item'], fn ($i) => $i['terjual'] > 0)));
        $tempo = Siklus::jatuhTempo([...$t, 'dikirim' => $t['dikirim'] ?? $this->gudang->sekarang()], (int) $p['tempoHari']);

        return strtr($p['pesanTagihan'], [
            '{toko}' => $d['toko'][$t['tokoId']]['nama'],
            '{periode}' => Siklus::namaPeriode($t['periode']),
            '{usaha}' => $p['usaha'],
            '{rincian}' => $rincian,
            '{total}' => Rupiah::tulis($t['total']),
            '{jatuh_tempo}' => Tanggal::sedang($tempo),
        ]);
    }

    /** Badge navigasi dan notifikasi kerangka. */
    public function kerangka(): array
    {
        $toko = $this->toko();
        $hitung = fn (string $s) => count(array_filter($toko, fn ($t) => $t['status'] === $s));
        $terbuka = $this->tagihanTerbuka();
        $telat = array_values(array_filter($terbuka, fn ($t) => $t['keadaan'] === 'telat'));
        $d = $this->gudang->semua();
        $bulan = Siklus::namaBulan($this->periode());

        $notif = [];
        foreach ($toko as $tid => $t) {
            if ($t['status'] === 'janggal') {
                $notif[] = ['id' => 'janggal-'.$tid, 'judul' => $d['toko'][$tid]['nama'].': selisih janggal', 'waktu' => 'Sisa + retur '.$t['rekap']['lapor'].', stok '.$t['rekap']['stok'], 'status' => 'janggal', 'href' => route('persetujuan.index', ['toko' => $tid])];
            }
        }
        $belum = array_keys(array_filter($toko, fn ($t) => in_array($t['status'], ['belum_lapor', 'data_kurang'], true)));
        if ($belum) {
            $notif[] = ['id' => 'belum', 'judul' => count($belum).' toko belum lapor sisa '.$bulan, 'waktu' => implode(', ', array_map(fn ($id) => $d['toko'][$id]['nama'], $belum)), 'status' => 'belum_lapor', 'href' => route('laporan.index')];
        }
        $draf = $hitung('siap');
        if ($draf) {
            $notif[] = ['id' => 'setuju', 'judul' => $draf.' tagihan '.$bulan.' menunggu persetujuan', 'waktu' => 'Dibuat agen', 'status' => 'siap', 'href' => route('persetujuan.index')];
        }
        if ($telat) {
            $notif[] = ['id' => 'telat', 'judul' => $telat[0]['toko'].' telat bayar', 'waktu' => 'Tagihan '.Siklus::namaBulan($telat[0]['periode']).', '.$telat[0]['telatHari'].' hari', 'status' => 'telat', 'href' => route('tagihan.index', ['periode' => $telat[0]['periode'], 'toko' => $telat[0]['tokoId']])];
        }

        return [
            'badge' => ['laporan' => count($belum), 'persetujuan' => $draf, 'tagihan' => count($telat)],
            'notifikasi' => $notif,
            'status' => array_map(fn ($t) => $t['status'], $toko),
        ];
    }
}
