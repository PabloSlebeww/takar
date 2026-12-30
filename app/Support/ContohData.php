<?php

namespace App\Support;

use Carbon\CarbonImmutable;

/**
 * Data contoh Fase 1 (frontend): skenario demo PRD untuk usaha fiktif Naffy.
 *
 * Semua angka di sini sintetis dan sama dengan docs/design/sampel.html.
 * Saat integrasi (Fase 3), kelas ini diganti query ke database; bentuk props
 * yang dibangun controller dari data ini tidak berubah.
 */
final class ContohData
{
    /** Hari ini dibekukan supaya "telat 18 hari" dan semacamnya tetap konsisten. */
    public static function hariIni(): CarbonImmutable
    {
        return CarbonImmutable::create(2026, 12, 28, 14, 20, 0, 'Asia/Jakarta');
    }

    public static function pemilik(): array
    {
        return ['nama' => 'Naffy', 'inisial' => 'N', 'usaha' => 'Keripik & Kue Naffy', 'peran' => 'Pemilik'];
    }

    /** @return list<array{id:int,nama:string,namaLengkap:string,hargaSetor:int,ikon:string}> */
    public static function produk(): array
    {
        return [
            ['id' => 1, 'nama' => 'Balado', 'namaLengkap' => 'Keripik singkong balado', 'hargaSetor' => 9000, 'ikon' => 'flame'],
            ['id' => 2, 'nama' => 'Original', 'namaLengkap' => 'Keripik singkong original', 'hargaSetor' => 8000, 'ikon' => 'wheat'],
            ['id' => 3, 'nama' => 'Nastar', 'namaLengkap' => 'Nastar toples kecil', 'hargaSetor' => 32000, 'ikon' => 'cookie'],
            ['id' => 4, 'nama' => 'Kastengel', 'namaLengkap' => 'Kastengel toples kecil', 'hargaSetor' => 34000, 'ikon' => 'croissant'],
            ['id' => 5, 'nama' => 'Rempeyek', 'namaLengkap' => 'Rempeyek kacang', 'hargaSetor' => 7000, 'ikon' => 'nut'],
            ['id' => 6, 'nama' => 'Opak', 'namaLengkap' => 'Opak bakar', 'hargaSetor' => 6000, 'ikon' => 'disc-3'],
        ];
    }

    /**
     * Rekap Desember per toko. `terjual` dan `sisa` per produk (urut seperti produk()).
     * Toko belum lapor dan toko janggal tidak punya angka (tidak pernah tampil sebagai 0).
     *
     * @return list<array{id:int,nama:string,area:string,status:string,terjual:?list<int>,sisa:?list<int>,wa:string}>
     */
    public static function toko(): array
    {
        $mentah = [
            ['Kantin SMPN 3', 'Coblong', [14, 10, 4, 2, 9, 6]],
            ['Koperasi Guru SMA 5', 'Sukajadi', [9, 8, 5, 4, 4, 3]],
            ['Warung Bu Sari', 'Dago', 'belum_lapor'],
            ['Kedai Mang Ujang', 'Cicadas', 'janggal'],
            ['Warung Pojok Dago', 'Dago', [11, 9, 3, 2, 6, 5]],
            ['Toko Berkah', 'Antapani', [8, 6, 3, 3, 5, 2]],
            ['Kantin SDN Cibeunying', 'Cibeunying', [16, 12, 1, 1, 10, 8]],
            ['Warung Teh Iis', 'Sadang Serang', [10, 8, 4, 3, 6, 4]],
            ['Koperasi Karyawan Sinar', 'Kiaracondong', [7, 7, 6, 5, 3, 2]],
            ['Kedai Kopi Lereng', 'Lembang', [5, 4, 4, 4, 2, 1]],
            ['Warung Mak Encum', 'Cikutra', [12, 10, 2, 1, 8, 7]],
            ['Toko Sumber Rejeki', 'Ujungberung', [2, 1, 0, 1, 1, 0], 'lambat'],
            ['Kantin Kampus Itenas', 'Cibeunying', [18, 14, 3, 2, 12, 9]],
            ['Warung Bang Odi', 'Arcamanik', 'belum_lapor'],
            ['Minimarket Barokah', 'Buahbatu', [9, 9, 5, 4, 5, 3]],
        ];

        $hasil = [];
        foreach ($mentah as $i => $baris) {
            [$nama, $area, $isi] = $baris;
            $lambat = ($baris[3] ?? null) === 'lambat';
            $terjual = is_array($isi) ? $isi : null;
            $sisa = $terjual === null ? null : array_map(
                fn (int $q, int $j) => $lambat ? $q * 3 + 4 : (int) round($q * ((($i * 7 + $j * 3) % 5) * 0.11 + 0.12)) + 1,
                $terjual,
                array_keys($terjual),
            );

            $hasil[] = [
                'id' => $i + 1,
                'nama' => $nama,
                'area' => $area,
                'status' => is_array($isi) ? 'siap' : $isi,
                'terjual' => $terjual,
                'sisa' => $sisa,
                'wa' => '62812000001'.str_pad((string) $i, 2, '0', STR_PAD_LEFT),
            ];
        }

        return $hasil;
    }

    /** Harga modal per pcs (bahan + kemasan, sintetis). Kunci = id produk(). */
    public static function hargaModal(): array
    {
        return [1 => 6000, 2 => 5200, 3 => 22000, 4 => 24000, 5 => 4500, 6 => 3800];
    }

    /** Nama pemilik dan tipe toko (sintetis). Kunci = id toko(). */
    public static function tokoPemilik(): array
    {
        return [
            1 => ['Pak Dedi', 'kantin'], 2 => ['Bu Wati', 'koperasi'], 3 => ['Bu Sari', 'warung'], 4 => ['Mang Ujang', 'kedai'],
            5 => ['Pak Asep', 'warung'], 6 => ['Bu Yanti', 'toko'], 7 => ['Bu Neneng', 'kantin'], 8 => ['Teh Iis', 'warung'],
            9 => ['Pak Hendra', 'koperasi'], 10 => ['Kang Rizal', 'kedai'], 11 => ['Mak Encum', 'warung'], 12 => ['Pak Budi', 'toko'],
            13 => ['Bu Lilis', 'kantin'], 14 => ['Bang Odi', 'warung'], 15 => ['Pak Udin', 'minimarket'],
        ];
    }

    /**
     * Isian data master produk yang tidak dipakai Beranda (layar Produk, §6.3).
     * Kunci = id produk(). Harga jual saran boleh kosong (PRD: opsional).
     *
     * @return array<int, array{namaPendek:string,hargaJualSaran:?int,masaSimpanHari:int}>
     */
    public static function produkDetail(): array
    {
        return [
            1 => ['namaPendek' => 'Balado', 'hargaJualSaran' => 12000, 'masaSimpanHari' => 60],
            2 => ['namaPendek' => 'Original', 'hargaJualSaran' => 10000, 'masaSimpanHari' => 60],
            3 => ['namaPendek' => 'Nastar', 'hargaJualSaran' => 40000, 'masaSimpanHari' => 90],
            4 => ['namaPendek' => 'Kastengel', 'hargaJualSaran' => 42000, 'masaSimpanHari' => 90],
            5 => ['namaPendek' => 'Rempeyek', 'hargaJualSaran' => 9000, 'masaSimpanHari' => 30],
            6 => ['namaPendek' => 'Opak', 'hargaJualSaran' => null, 'masaSimpanHari' => 45],
        ];
    }

    /**
     * Isian data master toko (layar Toko, §6.4). Kunci = id toko().
     * Alamat dan koordinat sintetis; koordinat sengaja kosong di beberapa toko (opsional di PRD).
     *
     * @return array<int, array{alamat:string,lat:?float,lng:?float,bergabung:string}>
     */
    public static function tokoDetail(): array
    {
        $alamat = [
            1 => ['Jl. Ir. H. Juanda No. 93', -6.8862, 107.6135],
            2 => ['Jl. Sukajadi No. 140', -6.8853, 107.5966],
            3 => ['Jl. Dago Barat No. 7', -6.8835, 107.6127],
            4 => ['Jl. Cicadas Baru No. 21', -6.9049, 107.6463],
            5 => ['Jl. Dago Pojok No. 2', -6.8741, 107.6197],
            6 => ['Jl. Terusan Jakarta No. 58', -6.9137, 107.6602],
            7 => ['Jl. Cibeunying Kolot No. 11', null, null],
            8 => ['Jl. Sadang Serang No. 33', -6.8927, 107.6245],
            9 => ['Jl. Kiaracondong No. 214', -6.9231, 107.6431],
            10 => ['Jl. Raya Lembang No. 120', -6.8169, 107.6182],
            11 => ['Jl. Cikutra No. 76', null, null],
            12 => ['Jl. AH Nasution No. 305', -6.9122, 107.6997],
            13 => ['Jl. PHH Mustofa No. 23', -6.8975, 107.6359],
            14 => ['Jl. Arcamanik Endah No. 9', null, null],
            15 => ['Jl. Buahbatu No. 188', -6.9497, 107.6328],
        ];
        $bergabung = [1 => '2026-03-02', 2 => '2026-03-02', 3 => '2026-04-06', 4 => '2026-05-04', 5 => '2026-03-02', 6 => '2026-06-01', 7 => '2026-04-06', 8 => '2026-05-04', 9 => '2026-03-02', 10 => '2026-10-01', 11 => '2026-07-06', 12 => '2026-06-01', 13 => '2026-08-03', 14 => '2026-09-01', 15 => '2026-05-04'];

        $hasil = [];
        foreach ($alamat as $id => [$jalan, $lat, $lng]) {
            $hasil[$id] = ['alamat' => $jalan, 'lat' => $lat, 'lng' => $lng, 'bergabung' => $bergabung[$id]];
        }

        return $hasil;
    }

    /**
     * Kiriman titipan Oktober sampai Desember (semua sudah dikirim) dan dua draf Januari.
     * Desember = terjual + sisa per produk, sama seperti sampel ("Desember 653 pcs" untuk 12 toko siap).
     * Toko belum lapor dan toko janggal memakai stok yang tercatat di sampel.
     *
     * @return list<array{id:int,tokoId:int,tanggal:string,status:string,item:list<array{produkId:int,qty:int}>}>
     */
    public static function kiriman(): array
    {
        $desemberLain = [3 => [12, 10, 6, 4, 10, 8], 4 => [12, 10, 6, 5, 12, 10], 14 => [8, 7, 2, 2, 6, 4]];
        $november = array_column(self::tagihanNovember(), 'qty', 'tokoId');
        $bergabung = array_map(fn (array $d) => $d['bergabung'], self::tokoDetail());
        $hasil = [];
        $id = 1;

        foreach (['2026-10', '2026-11', '2026-12'] as $b => $bulan) {
            foreach (self::toko() as $i => $t) {
                if ($bergabung[$t['id']] > $bulan.'-05') {
                    continue;
                }
                $qty = match ($bulan) {
                    '2026-12' => $t['terjual'] !== null
                        ? array_map(fn ($a, $c) => $a + $c, $t['terjual'], $t['sisa'])
                        : $desemberLain[$t['id']],
                    // Oktober dan November: terjual bulan itu + cadangan yang ditarik lagi sebagai retur.
                    default => self::kirimLalu($t['id'], $b === 0 ? self::terjualOktober()[$t['id']] : $november[$t['id']], $i, $b),
                };
                $hasil[] = [
                    'id' => $id++,
                    'tokoId' => $t['id'],
                    'tanggal' => sprintf('%s-%02d', $bulan, 1 + ($i % 5)),
                    'status' => 'dikirim',
                    'item' => array_values(array_filter(
                        array_map(fn ($q, $j) => ['produkId' => $j + 1, 'qty' => $q], $qty, range(0, 5)),
                        fn ($x) => $x['qty'] > 0,
                    )),
                ];
            }
        }

        // Draf Januari yang sudah disiapkan Ibu, sama dengan usulan agen (SDN Cibeunying naik karena Original laris).
        $isi = fn (array $qty) => array_map(fn ($q, $j) => ['produkId' => $j + 1, 'qty' => $q], $qty, range(0, 5));
        $hasil[] = ['id' => $id++, 'tokoId' => 13, 'tanggal' => '2027-01-04', 'status' => 'draf', 'item' => $isi([29, 20, 4, 4, 16, 15])];
        $hasil[] = ['id' => $id++, 'tokoId' => 7, 'tanggal' => '2027-01-04', 'status' => 'draf', 'item' => $isi([22, 17, 2, 2, 17, 12])];

        return $hasil;
    }

    /**
     * Kiriman Oktober/November per produk. Toko Sumber Rejeki selalu dikirimi jauh di atas yang laku
     * (laku di bawah 30% tiga bulan berturut-turut, aturan F3 berhenti titip).
     */
    private static function kirimLalu(int $tokoId, array $terjual, int $i, int $b): array
    {
        return array_map(
            fn ($q, $j) => $tokoId === 12 ? $q * 3 + 4 : $q + 1 + (($i * 3 + $j + $b * 5) % 4),
            $terjual,
            range(0, 5),
        );
    }

    /** Terjual Oktober per toko (kunci id toko), turunan dari November supaya berbeda sedikit. */
    public static function terjualOktober(): array
    {
        $hasil = [];
        foreach (self::tagihanNovember() as $i => $t) {
            $hasil[$t['tokoId']] = array_map(
                fn ($v, $j) => max(0, $v + (($i * 11 + $j * 7 + 11) % 3) - 1 + ($j < 2 ? -1 : 0)),
                $t['qty'],
                range(0, 5),
            );
        }

        return $hasil;
    }

    /**
     * Laporan sisa Kedai Mang Ujang Desember: sisa + retur 62 pcs, padahal stok awal + kirim 55 pcs.
     * Tiga produk terjual negatif, jadi toko ini ditahan (selisih janggal): di tiga produk itu sisa + retur 37, stok 28.
     */
    public static function laporanJanggal(): array
    {
        return ['sisa' => [9, 8, 8, 5, 13, 11], 'retur' => [2, 1, 1, 0, 2, 2]];
    }

    /** Toko yang tiga bulan berturut-turut laku di bawah 30% (aturan F3). */
    public static function tokoSepi(): array
    {
        return ['id' => 12, 'nama' => 'Toko Sumber Rejeki'];
    }

    /**
     * Tagihan yang sudah dikirim tetapi belum lunas, dari semua periode.
     * Jatuh tempo = dikirim + 7 hari (asumsi DESIGN.md §6.11, PRD belum mengatur).
     * September dan Oktober sudah lunas semua; Desember masih draf (belum dikirim).
     *
     * @return list<array{tokoId:int,toko:string,periode:string,jumlah:int,status:string,telatHari:int}>
     */
    public static function tagihanTerbuka(): array
    {
        $hari = self::hariIni()->day;
        $harga = array_column(self::produk(), 'hargaSetor');
        $toko = array_column(self::toko(), 'nama', 'id');
        $hasil = [];

        foreach (self::tagihanNovember() as $t) {
            if ($t['lunas'] !== null) {
                continue;
            }
            $tempo = $t['dikirim'] + 7;
            $hasil[] = [
                'tokoId' => $t['tokoId'],
                'toko' => $toko[$t['tokoId']],
                'periode' => 'November',
                'jumlah' => array_sum(array_map(fn ($q, $h) => $q * $h, $t['qty'], $harga)),
                'status' => $hari > $tempo ? 'telat' : 'menunggu',
                'telatHari' => max(0, $hari - $tempo),
            ];
        }

        return $hasil;
    }

    /**
     * Tagihan November: qty terjual per produk, tanggal dikirim, tanggal lunas (null = belum).
     *
     * @return list<array{tokoId:int,qty:list<int>,dikirim:int,lunas:?int}>
     */
    public static function tagihanNovember(): array
    {
        $qty = [[14, 11, 3, 2, 9, 6], [9, 9, 4, 4, 4, 3], [10, 9, 2, 2, 7, 6], [8, 8, 2, 2, 6, 4], [11, 10, 2, 2, 6, 5], [8, 7, 2, 3, 5, 2], [16, 13, 0, 1, 10, 8], [10, 9, 3, 3, 6, 4], [7, 7, 6, 4, 3, 3], [5, 5, 3, 4, 2, 1], [12, 11, 1, 1, 8, 7], [3, 3, 0, 1, 1, 1], [15, 15, 8, 6, 13, 8], [6, 6, 1, 1, 4, 3], [9, 10, 4, 4, 5, 3]];
        $dikirim = [3, 24, 3, 3, 3, 3, 3, 3, 3, 12, 3, 3, 23, 5, 3];
        $lunas = [5, null, 9, 12, 6, 7, 4, 8, null, null, 10, 16, null, 10, 6];

        return array_map(fn ($q, $i) => [
            'tokoId' => $i + 1,
            'qty' => $q,
            'dikirim' => $dikirim[$i],
            'lunas' => $lunas[$i],
        ], $qty, array_keys($qty));
    }
}
