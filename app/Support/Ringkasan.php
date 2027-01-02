<?php

namespace App\Support;

use Carbon\CarbonImmutable;

/**
 * Angka bersama untuk kerangka (badge, notifikasi, palet) dan Beranda, dihitung dari Gudang lewat Siklus.
 * Satu sumber supaya menyimpan laporan, menyetujui, atau menandai lunas langsung terlihat di semua layar.
 */
final class Ringkasan
{
    public function __construct(private readonly Gudang $gudang) {}

    /** Periode yang sedang direkap: bulan berjalan. */
    public function periode(): string
    {
        return $this->gudang->periodeAktif();
    }

    /** @return array<int,array{rekap:array,tagihan:?array,status:string}> kunci id toko */
    public function toko(?string $periode = null): array
    {
        $periode ??= $this->periode();
        $d = $this->gudang->semua();
        $hasil = [];
        $adaTagihan = in_array($periode, array_column($d['tagihan'], 'periode'), true);
        foreach (Siklus::rekap($d, $periode) as $tid => $r) {
            $t = $d['tagihan'][$tid.'|'.$periode] ?? null;
            $status = Siklus::statusLayar($r, $t);
            // Toko lain sudah ditagih, yang ini tidak punya draf (misalnya dikecualikan dari perintah agen): tidak ada yang bisa disetujui.
            $hasil[$tid] = ['rekap' => $r, 'tagihan' => $t, 'status' => $status === 'siap' && $t === null && $adaTagihan ? 'dilewati' : $status];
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

    /** Laporan sisa baru diminta mulai sekian hari sebelum akhir bulan. Sebelum itu boleh diisi, tapi belum jadi tugas. */
    public const HARI_LAPOR = 7;

    /**
     * Kapan laporan sisa satu bulan diminta: bulan lalu selalu sudah waktunya, bulan berjalan mulai HARI_LAPOR hari sebelum akhir bulan.
     *
     * @return array{waktunya:bool,mulai:string} mulai = "24 Januari"
     */
    public function jadwalLapor(string $periode): array
    {
        $mulai = CarbonImmutable::parse($periode.'-01')->endOfMonth()->subDays(self::HARI_LAPOR);

        return ['waktunya' => $this->gudang->hariIni() >= $mulai->toDateString(), 'mulai' => $mulai->day.' '.Siklus::namaBulan($periode)];
    }

    /**
     * Tagihan yang sudah disetujui tapi belum dikirim, per bulan (bulan lama dulu). Bulan aktif berganti begitu semua
     * tagihan diputuskan, jadi yang belum dikirim harus tetap terlihat walau bulannya sudah lewat.
     *
     * @return list<array{periode:string,bulan:string,jumlah:int,total:int}>
     */
    public function belumDikirim(): array
    {
        $hasil = [];
        foreach ($this->gudang->semua()['tagihan'] as $t) {
            if ($t['status'] !== 'approved') {
                continue;
            }
            $p = $t['periode'];
            $hasil[$p] ??= ['periode' => $p, 'bulan' => Siklus::namaBulan($p), 'jumlah' => 0, 'total' => 0];
            $hasil[$p]['jumlah']++;
            $hasil[$p]['total'] += $t['total'];
        }
        ksort($hasil);

        return array_values($hasil);
    }

    /** Kelompok umur piutang, dihitung dari tanggal jatuh tempo (bukan tanggal kirim). */
    public const UMUR = [
        'belum' => 'Belum jatuh tempo',
        't30' => 'Telat 1–30 hari',
        't60' => 'Telat 31–60 hari',
        'lama' => 'Telat > 60 hari',
    ];

    /**
     * Umur piutang semua bulan: tagihan yang sudah dikirim dan belum lunas (sama dengan "Belum dibayar" di Beranda).
     * Tagihan yang baru disetujui tapi belum dikirim belum punya jatuh tempo, jadi dihitung terpisah.
     *
     * @return array{total:int,jumlah:int,kelompok:list<array{kunci:string,label:string,total:int,jumlah:int,toko:list<array>}>,belumDikirim:array{total:int,jumlah:int,bulan:list<array>}}
     */
    public function umurPiutang(): array
    {
        $kelompok = array_map(fn ($label) => ['label' => $label, 'total' => 0, 'jumlah' => 0, 'toko' => []], self::UMUR);
        $terbuka = $this->tagihanTerbuka();
        foreach ($terbuka as $t) {
            $k = match (true) {
                $t['keadaan'] !== 'telat' => 'belum',
                $t['telatHari'] <= 30 => 't30',
                $t['telatHari'] <= 60 => 't60',
                default => 'lama',
            };
            $kelompok[$k]['total'] += $t['total'];
            $kelompok[$k]['jumlah']++;
            $kelompok[$k]['toko'][] = ['id' => $t['tokoId'], 'nama' => $t['toko'], 'periode' => $t['periode'], 'bulan' => Siklus::namaBulan($t['periode']), 'total' => $t['total'], 'telatHari' => $t['telatHari'], 'sisaHari' => $t['sisaHari']];
        }
        $disetujui = $this->belumDikirim();

        return [
            'total' => array_sum(array_column($terbuka, 'total')),
            'jumlah' => count($terbuka),
            'kelompok' => array_values(array_map(fn ($k, $v) => ['kunci' => $k, ...$v], array_keys($kelompok), $kelompok)),
            'belumDikirim' => ['total' => array_sum(array_column($disetujui, 'total')), 'jumlah' => array_sum(array_column($disetujui, 'jumlah')), 'bulan' => $disetujui],
        ];
    }

    /**
     * Tautan wa.me. Netral (akun demo) = tanpa nomor: pemilik memilih sendiri penerimanya, jadi nomor contoh
     * tidak pernah dihubungi. null = ikut akun yang masuk.
     */
    public static function wa(string $nomor, string $pesan, ?bool $netral = null): string
    {
        $netral ??= (bool) auth()->user()?->is_demo;

        return 'https://wa.me/'.($netral ? '' : $nomor).'?text='.rawurlencode($pesan);
    }

    /** Panggilan untuk pemilik di semua teks: Ibu, Bapak, atau nama depannya (pengaturan sapaan). */
    public static function panggil(array $pengaturan): string
    {
        return match ($pengaturan['sapaan'] ?? 'ibu') {
            'bapak' => 'Bapak',
            'nama' => strtok(trim($pengaturan['nama'] ?? ''), ' ') ?: 'Ibu',
            default => 'Ibu',
        };
    }

    /** Sapaan di pesan WhatsApp: nama pemilik toko, atau nama toko bila pemiliknya belum diisi. */
    public static function sapaan(array $toko): string
    {
        return ($toko['namaPemilik'] ?? null) ?: $toko['nama'];
    }

    /** Pesan tagihan dari templat pengaturan (Tagihan, Persetujuan). $rincian mengganti daftar produk (misalnya penanda untuk memecah pesan). */
    public function pesanTagihan(array $t, ?string $rincian = null): string
    {
        $d = $this->gudang->semua();
        $p = $d['pengaturan'];
        $daftar = implode("\n", array_map(fn ($i) => '- '.($d['produk'][$i['produkId']]['nama'] ?? 'Produk').": {$i['terjual']} × ".Rupiah::tulis($i['harga']).' = '.Rupiah::tulis($i['subtotal']),
            array_filter($t['item'], fn ($i) => $i['terjual'] > 0)));
        $tempo = Siklus::jatuhTempo([...$t, 'dikirim' => $t['dikirim'] ?? $this->gudang->sekarang()], (int) $p['tempoHari']);

        return strtr($p['pesanTagihan'], [
            '{pemilik}' => self::sapaan($d['toko'][$t['tokoId']]),
            '{toko}' => $d['toko'][$t['tokoId']]['nama'],
            '{periode}' => Siklus::namaPeriode($t['periode']),
            '{usaha}' => $p['usaha'],
            '{rincian}' => $rincian ?? $daftar,
            '{total}' => Rupiah::tulis($t['total']),
            '{jatuh_tempo}' => Tanggal::sedang($tempo),
            '{tautan_nota}' => str_contains($p['pesanTagihan'], '{tautan_nota}') ? $this->gudang->tautanNota($t) : '',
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
                $notif[] = ['id' => 'janggal-'.$tid, 'judul' => $d['toko'][$tid]['nama'].': selisih janggal', 'waktu' => $t['rekap']['selisih']['produk'].' produk: sisa + retur '.$t['rekap']['selisih']['lapor'].', stok '.$t['rekap']['selisih']['stok'], 'status' => 'janggal', 'href' => route('persetujuan.index', ['toko' => $tid])];
            }
        }
        $belum = array_keys(array_filter($toko, fn ($t) => in_array($t['status'], ['belum_lapor', 'data_kurang'], true)));
        $waktunya = $this->jadwalLapor($this->periode())['waktunya'];
        if ($belum && $waktunya) {
            $notif[] = ['id' => 'belum', 'judul' => count($belum).' toko belum lapor sisa '.$bulan, 'waktu' => implode(', ', array_map(fn ($id) => $d['toko'][$id]['nama'], $belum)), 'status' => 'belum_lapor', 'href' => route('laporan.index')];
        }
        // Siap tanpa tagihan = agen belum merekap bulan ini: belum ada yang bisa disetujui.
        $draf = count(array_filter($toko, fn ($t) => $t['status'] === 'siap' && $t['tagihan'] !== null));
        if ($rekap = $hitung('siap') - $draf) {
            $notif[] = ['id' => 'rekap', 'judul' => $rekap.' toko siap ditagih '.$bulan, 'waktu' => 'Minta agen membuat drafnya', 'status' => 'siap', 'href' => route('agen.index')];
        }
        if ($draf) {
            $notif[] = ['id' => 'setuju', 'judul' => $draf.' tagihan '.$bulan.' menunggu persetujuan', 'waktu' => 'Dibuat agen', 'status' => 'siap', 'href' => route('persetujuan.index')];
        }
        $kirim = $this->belumDikirim();
        foreach ($kirim as $k) {
            $notif[] = ['id' => 'kirim-'.$k['periode'], 'judul' => $k['jumlah'].' tagihan '.$k['bulan'].' belum dikirim', 'waktu' => Rupiah::tulis($k['total']).', sudah disetujui', 'status' => 'siap', 'href' => route('persetujuan.index', ['periode' => $k['periode']])];
        }
        if ($telat) {
            $notif[] = ['id' => 'telat', 'judul' => count($telat) > 1 ? count($telat).' toko telat bayar' : $telat[0]['toko'].' telat bayar', 'waktu' => (count($telat) > 1 ? 'Terlama '.$telat[0]['toko'] : 'Tagihan '.Siklus::namaBulan($telat[0]['periode'])).', '.$telat[0]['telatHari'].' hari', 'status' => 'telat', 'href' => route('tagihan.index', ['periode' => $telat[0]['periode'], 'toko' => $telat[0]['tokoId']])];
        }

        return [
            // laporan = toko yang belum beres (sama dengan "n toko lagi" di Laporan sisa); kirim = disetujui tapi belum dikirim.
            'badge' => ['laporan' => ($waktunya ? count($belum) : 0) + $hitung('janggal'), 'persetujuan' => $draf, 'kirim' => array_sum(array_column($kirim, 'jumlah')), 'tagihan' => count($telat)],
            'notifikasi' => $notif,
            'status' => array_map(fn ($t) => $t['status'], $toko),
        ];
    }
}
