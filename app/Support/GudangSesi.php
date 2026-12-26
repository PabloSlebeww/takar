<?php

namespace App\Support;

use Illuminate\Contracts\Session\Session;
use Illuminate\Support\Carbon;

/**
 * Penyimpanan sementara seluruh data siklus (produk, toko, kiriman, laporan sisa, tagihan, tugas agen,
 * riwayat, pengaturan) di sesi pengguna.
 *
 * Tahap frontend: belum ada migrasi. Isian awal diambil dari ContohData, lalu setiap
 * simpan/ubah/arsip ditulis ke sesi supaya alur layar bisa dipakai dan direview
 * seperti aplikasi sungguhan. Saat backend dibangun, kelas ini diganti Eloquent
 * (tabel products, stores, shipments, shipment_items) dengan bentuk data yang sama.
 */
final class GudangSesi
{
    private const KUNCI = 'takar.gudang.v5';

    /** Jam dibekukan di data contoh; waktu baru berjalan maju dari sini sejak sesi dimulai. */
    private const JAM_AWAL = '2026-12-28 14:20:00';

    private ?array $cache = null;

    /** Ikon produk yang bisa dipilih (Lucide). `package` = bawaan untuk produk baru. */
    /** Tipe toko mitra (label di layar Toko). */
    public const TIPE_TOKO = ['warung' => 'Warung', 'kantin' => 'Kantin', 'koperasi' => 'Koperasi', 'kedai' => 'Kedai', 'toko' => 'Toko kelontong', 'minimarket' => 'Minimarket', 'lainnya' => 'Lainnya'];

    public const IKON_PRODUK = ['package', 'flame', 'wheat', 'cookie', 'croissant', 'nut', 'disc-3', 'candy', 'cake-slice', 'donut', 'sandwich', 'coffee', 'cup-soda', 'egg', 'popcorn', 'citrus'];

    public function __construct(private readonly Session $sesi) {}

    // ─── Produk ────────────────────────────────────────────────────────

    /** @return list<array<string,mixed>> */
    public function produk(bool $termasukArsip = true): array
    {
        $semua = $this->data()['produk'];

        return array_values($termasukArsip ? $semua : array_filter($semua, fn ($p) => $p['diarsipkan'] === null));
    }

    public function cariProduk(int $id): ?array
    {
        return $this->data()['produk'][$id] ?? null;
    }

    public function simpanProduk(?int $id, array $isi): array
    {
        $d = $this->data();
        $id ??= $d['berikut']['produk']++;
        $lama = $d['produk'][$id] ?? ['id' => $id, 'hargaModal' => null, 'diarsipkan' => null, 'dibuat' => $this->sekarang()];
        $baru = ! isset($d['produk'][$id]);
        $d['produk'][$id] = [...$lama, ...array_intersect_key($isi, array_flip(['nama', 'namaPendek', 'ikon', 'hargaModal', 'hargaSetor', 'hargaJualSaran', 'masaSimpanHari']))];
        $this->catat($d, 'pemilik', $baru ? 'produk.tambah' : 'produk.ubah', ($baru ? 'Menambah produk ' : 'Mengubah produk ').$d['produk'][$id]['nama'],
            ['jenis' => 'produk', 'id' => $id, 'label' => $d['produk'][$id]['nama']], self::beda($baru ? [] : $lama, $d['produk'][$id], ['nama' => 'Nama', 'hargaModal' => 'Harga modal', 'hargaSetor' => 'Harga setor', 'hargaJualSaran' => 'Harga jual saran', 'masaSimpanHari' => 'Masa simpan (hari)']));
        $this->tulis($d);

        return $d['produk'][$id];
    }

    public function arsipkanProduk(int $id, bool $arsip): void
    {
        $d = $this->data();
        $d['produk'][$id]['diarsipkan'] = $arsip ? $this->sekarang() : null;
        $this->catat($d, 'pemilik', $arsip ? 'produk.arsip' : 'produk.pulihkan', ($arsip ? 'Mengarsipkan ' : 'Mengaktifkan lagi ').$d['produk'][$id]['nama'], ['jenis' => 'produk', 'id' => $id, 'label' => $d['produk'][$id]['nama']]);
        $this->tulis($d);
    }

    // ─── Toko ──────────────────────────────────────────────────────────

    /** @return list<array<string,mixed>> */
    public function toko(bool $termasukArsip = true): array
    {
        $semua = $this->data()['toko'];

        return array_values($termasukArsip ? $semua : array_filter($semua, fn ($t) => $t['diarsipkan'] === null));
    }

    public function cariToko(int $id): ?array
    {
        return $this->data()['toko'][$id] ?? null;
    }

    public function simpanToko(?int $id, array $isi): array
    {
        $d = $this->data();
        $id ??= $d['berikut']['toko']++;
        $lama = $d['toko'][$id] ?? ['id' => $id, 'namaPemilik' => null, 'tipe' => 'warung', 'saldoAwal' => null, 'diarsipkan' => null, 'bergabung' => $this->hariIni()];
        $baru = ! isset($d['toko'][$id]);
        $d['toko'][$id] = [...$lama, ...array_intersect_key($isi, array_flip(['nama', 'namaPemilik', 'tipe', 'area', 'alamat', 'wa', 'lat', 'lng']))];
        // Titipan yang sudah ada di toko sebelum dicatat di Takar: hanya untuk toko yang belum punya riwayat (lihat bisaSaldoAwal).
        $rincianSaldo = [];
        if (array_key_exists('saldoAwal', $isi) && self::bisaSaldoAwal($d, $id)) {
            $item = array_filter(array_map('intval', $isi['saldoAwal'] ?? []), fn ($q) => $q > 0);
            ksort($item);
            $saldoLama = $lama['saldoAwal']['item'] ?? [];
            $d['toko'][$id]['saldoAwal'] = $item ? ['periode' => $this->periodeBerjalan(), 'item' => $item] : null;
            if ($item != $saldoLama) {
                $tulis = fn ($x) => $x ? array_sum($x).' pcs' : null;
                $rincianSaldo[] = ['label' => 'Titipan awal di toko', 'sebelum' => $tulis($saldoLama), 'sesudah' => $tulis($item) ?? 'kosong'];
            }
        }
        $rincian = [...self::beda($baru ? [] : $lama, $d['toko'][$id], ['nama' => 'Nama', 'namaPemilik' => 'Nama pemilik toko', 'tipe' => 'Tipe', 'area' => 'Area', 'alamat' => 'Alamat', 'wa' => 'WhatsApp']), ...$rincianSaldo];
        $this->catat($d, 'pemilik', $baru ? 'toko.tambah' : 'toko.ubah', ($baru ? 'Menambah toko ' : 'Mengubah data ').$d['toko'][$id]['nama'],
            ['jenis' => 'toko', 'id' => $id, 'label' => $d['toko'][$id]['nama']], $rincian);
        $this->tulis($d);

        return $d['toko'][$id];
    }

    /**
     * Titipan awal hanya boleh diisi atau diubah selama toko belum punya laporan sisa dan belum pernah dikirimi
     * sebelum bulan berjalan. Setelah itu angkanya sudah dipakai menghitung terjual dan tagihan, jadi dikunci.
     */
    public static function bisaSaldoAwal(array $d, int $tokoId): bool
    {
        $bulan = substr(Carbon::parse(self::JAM_AWAL)->addSeconds(max(0, time() - $d['jamMulai']))->toDateString(), 0, 7);
        // Titipan awal bulan lalu yang belum dilaporkan tidak boleh pindah bulan diam-diam saat data toko diubah.
        $saldo = $d['toko'][$tokoId]['saldoAwal'] ?? null;
        if ($saldo !== null && $saldo['periode'] < $bulan) {
            return false;
        }
        foreach ($d['laporan'] as $l) {
            if ($l['tokoId'] === $tokoId) {
                return false;
            }
        }
        foreach ($d['kiriman'] as $k) {
            if ($k['tokoId'] === $tokoId && $k['status'] === 'dikirim' && Siklus::periode($k['tanggal']) < $bulan) {
                return false;
            }
        }

        return true;
    }

    public function arsipkanToko(int $id, bool $arsip): void
    {
        $d = $this->data();
        $d['toko'][$id]['diarsipkan'] = $arsip ? $this->sekarang() : null;
        $this->catat($d, 'pemilik', $arsip ? 'toko.berhenti' : 'toko.pulihkan', ($arsip ? 'Berhenti menitip di ' : 'Menitip lagi di ').$d['toko'][$id]['nama'], ['jenis' => 'toko', 'id' => $id, 'label' => $d['toko'][$id]['nama']]);
        $this->tulis($d);
    }

    // ─── Kiriman ───────────────────────────────────────────────────────

    /** @return list<array<string,mixed>> Terbaru lebih dulu. */
    public function kiriman(): array
    {
        $semua = array_values($this->data()['kiriman']);
        usort($semua, fn ($a, $b) => [$b['tanggal'], $b['id']] <=> [$a['tanggal'], $a['id']]);

        return $semua;
    }

    public function cariKiriman(int $id): ?array
    {
        return $this->data()['kiriman'][$id] ?? null;
    }

    /** @param array{tokoId:int,tanggal:string,status:string,item:list<array{produkId:int,qty:int}>} $isi */
    public function simpanKiriman(?int $id, array $isi): array
    {
        $d = $this->data();
        $lama = $id !== null ? ($d['kiriman'][$id] ?? null) : null;
        $id ??= $d['berikut']['kiriman']++;
        $d['kiriman'][$id] = [
            'id' => $id,
            // Nomor surat jalan dibuat sekali saat pertama disimpan dan tidak ikut berubah walau tanggalnya diubah.
            'kode' => $d['kiriman'][$id]['kode'] ?? self::kodeBaru($d['kiriman'], $isi['tanggal']),
            'tokoId' => (int) $isi['tokoId'],
            'tanggal' => $isi['tanggal'],
            'status' => $isi['status'],
            'item' => array_values(array_map(
                fn ($x) => ['produkId' => (int) $x['produkId'], 'qty' => (int) $x['qty']],
                array_filter($isi['item'], fn ($x) => (int) $x['qty'] > 0),
            )),
        ];
        $k = $d['kiriman'][$id];
        $toko = $d['toko'][$k['tokoId']]['nama'] ?? 'toko';
        $pcs = array_sum(array_column($k['item'], 'qty'));
        [$aksi, $kal] = match (true) {
            $lama === null && $k['status'] === 'dikirim' => ['kiriman.catat', "Mencatat kiriman {$k['kode']} ke {$toko}, {$pcs} pcs"],
            $lama === null => ['kiriman.draf', "Membuat draf kiriman {$k['kode']} ke {$toko}, {$pcs} pcs"],
            $lama['status'] === 'draf' && $k['status'] === 'dikirim' => ['kiriman.kirim', "Menandai kiriman {$k['kode']} ke {$toko} sudah dikirim"],
            default => ['kiriman.ubah', "Mengubah draf kiriman {$k['kode']} ke {$toko}"],
        };
        $this->catat($d, 'pemilik', $aksi, $kal, ['jenis' => 'kiriman', 'id' => $id, 'label' => $k['kode']],
            $lama && $aksi === 'kiriman.ubah' ? [['label' => 'Jumlah', 'sebelum' => array_sum(array_column($lama['item'], 'qty')).' pcs', 'sesudah' => $pcs.' pcs'], ['label' => 'Tanggal', 'sebelum' => $lama['tanggal'], 'sesudah' => $k['tanggal']]] : []);
        $this->tulis($d);

        return $d['kiriman'][$id];
    }

    public function hapusKiriman(int $id): void
    {
        $d = $this->data();
        $k = $d['kiriman'][$id];
        unset($d['kiriman'][$id]);
        $this->catat($d, 'pemilik', 'kiriman.hapus', "Menghapus draf kiriman {$k['kode']} ke ".($d['toko'][$k['tokoId']]['nama'] ?? 'toko'), ['jenis' => 'kiriman', 'id' => $id, 'label' => $k['kode']]);
        $this->tulis($d);
    }

    // ─── Waktu ─────────────────────────────────────────────────────────

    /** Waktu sekarang: jam beku data contoh + detik yang sudah berlalu sejak sesi dimulai (urutan riwayat tetap benar). */
    public function sekarang(): string
    {
        $d = $this->data();

        return Carbon::parse(self::JAM_AWAL)->addSeconds(max(0, time() - $d['jamMulai']))->toDateTimeString();
    }

    public function hariIni(): string
    {
        return substr($this->sekarang(), 0, 10);
    }

    public function periodeBerjalan(): string
    {
        return substr($this->hariIni(), 0, 7);
    }

    /** Data mentah untuk kalkulator Siklus (baca saja). */
    public function semua(): array
    {
        return $this->data();
    }

    // ─── Pengaturan ────────────────────────────────────────────────────

    public function pengaturan(): array
    {
        return $this->data()['pengaturan'];
    }

    public function simpanPengaturan(array $isi): array
    {
        $d = $this->data();
        $lama = $d['pengaturan'];
        $d['pengaturan'] = [...$lama, ...array_intersect_key($isi, $lama)];
        $this->catat($d, 'pemilik', 'pengaturan.ubah', 'Mengubah pengaturan usaha', ['jenis' => 'pengaturan', 'id' => 1, 'label' => 'Pengaturan'],
            self::beda($lama, $d['pengaturan'], ['nama' => 'Nama pemilik', 'usaha' => 'Nama usaha', 'wa' => 'WhatsApp pemilik', 'tempoHari' => 'Jatuh tempo (hari)', 'pesanTagihan' => 'Pesan tagihan']));
        $this->tulis($d);

        return $d['pengaturan'];
    }

    // ─── Laporan sisa ──────────────────────────────────────────────────

    public function cariLaporan(int $tokoId, string $periode): ?array
    {
        return $this->data()['laporan'][$tokoId.'|'.$periode] ?? null;
    }

    /**
     * Simpan (konfirmasi) laporan sisa. Jika draf tagihan periode itu sudah pernah dibuat agen, draf toko ini
     * langsung dihitung ulang oleh PHP (bukan LLM), jadi Persetujuan ikut berubah tanpa menjalankan agen lagi.
     *
     * @param  array<int,array{sisa:int,retur:int}>  $item  kunci id produk
     * @return array{laporan:array,rekap:array}
     */
    public function simpanLaporan(int $tokoId, string $periode, array $item, string $sumber, ?string $foto = null, string $pelaku = 'pemilik'): array
    {
        $d = $this->data();
        $kunci = $tokoId.'|'.$periode;
        $lama = $d['laporan'][$kunci] ?? null;
        $d['laporan'][$kunci] = [
            'tokoId' => $tokoId,
            'periode' => $periode,
            'sumber' => $sumber,
            'foto' => $foto ?? ($lama['foto'] ?? null),
            'item' => array_map(fn ($x) => ['sisa' => (int) $x['sisa'], 'retur' => (int) $x['retur']], $item),
            'dikonfirmasi' => $this->sekarang(),
        ];
        $toko = $d['toko'][$tokoId]['nama'];
        $rekap = Siklus::rekapToko($d, $tokoId, $periode);
        $rincian = [];
        foreach ($item as $pid => $x) {
            $s0 = $lama['item'][$pid] ?? null;
            if ($s0 === null || $s0['sisa'] !== (int) $x['sisa'] || $s0['retur'] !== (int) $x['retur']) {
                $rincian[] = ['label' => $d['produk'][$pid]['namaPendek'] ?? $d['produk'][$pid]['nama'], 'sebelum' => $s0 ? "sisa {$s0['sisa']}, retur {$s0['retur']}" : null, 'sesudah' => "sisa {$x['sisa']}, retur {$x['retur']}"];
            }
        }
        $this->catat($d, $pelaku, $lama ? 'laporan.ubah' : 'laporan.konfirmasi',
            ($lama ? 'Mengoreksi laporan sisa ' : 'Mengonfirmasi laporan sisa ').$toko.' '.Siklus::namaBulan($periode).($sumber === 'foto' ? ' dari foto nota' : ''),
            ['jenis' => 'toko', 'id' => $tokoId, 'label' => $toko], $rincian);

        $adaDraf = (bool) array_filter($d['tagihan'], fn ($t) => $t['periode'] === $periode);
        if ($adaDraf) {
            $hasil = Siklus::buatDrafTagihan($d, $periode, null, $this->sekarang(), [$tokoId]);
            $d = $hasil['d'];
            if ($hasil['dibuat']) {
                $t = $d['tagihan'][$kunci];
                $this->catat($d, 'pemilik', 'tagihan.hitung', "Draf tagihan {$toko} ".Siklus::namaBulan($periode).' dihitung ulang: '.Rupiah::tulis($t['total']),
                    ['jenis' => 'tagihan', 'id' => $kunci, 'label' => $t['kode']]);
            } elseif ($hasil['dihapus']) {
                $this->catat($d, 'pemilik', 'tagihan.tahan', "Draf tagihan {$toko} ".Siklus::namaBulan($periode).' ditahan karena selisih janggal',
                    ['jenis' => 'tagihan', 'id' => $kunci, 'label' => $toko]);
            }
        }
        $this->tulis($d);

        return ['laporan' => $d['laporan'][$kunci], 'rekap' => Siklus::rekapToko($d, $tokoId, $periode)];
    }

    // ─── Tagihan ───────────────────────────────────────────────────────

    /** @return list<array> */
    public function tagihan(?string $periode = null): array
    {
        return array_values(array_filter($this->data()['tagihan'], fn ($t) => $periode === null || $t['periode'] === $periode));
    }

    public function cariTagihan(int $tokoId, string $periode): ?array
    {
        return $this->data()['tagihan'][$tokoId.'|'.$periode] ?? null;
    }

    /**
     * Ubah status tagihan. Transisi yang sah (skema §4): draft → approved/rejected, rejected → approved,
     * approved → sent/paid, sent → paid, paid → (sent|approved) hanya untuk membatalkan lunas.
     *
     * @param  list<array{0:int,1:string}>  $kunci  pasangan [tokoId, periode]
     * @return list<array> tagihan yang berubah
     */
    public function ubahStatusTagihan(array $kunci, string $ke, ?string $alasan = null): array
    {
        $sah = ['approved' => ['draft', 'rejected'], 'rejected' => ['draft'], 'sent' => ['approved'], 'paid' => ['approved', 'sent'], 'batal_lunas' => ['paid']];
        $d = $this->data();
        $waktu = $this->sekarang();
        $berubah = [];
        foreach ($kunci as [$tokoId, $periode]) {
            $k = $tokoId.'|'.$periode;
            $t = $d['tagihan'][$k] ?? null;
            if ($t === null || ! in_array($t['status'], $sah[$ke], true)) {
                continue;
            }
            $toko = $d['toko'][$tokoId]['nama'];
            $bulan = Siklus::namaBulan($periode);
            $jumlah = Rupiah::tulis($t['total']);
            [$status, $kal, $aksi] = match ($ke) {
                'approved' => ['approved', "Menyetujui tagihan {$toko} {$bulan}, {$jumlah}", 'tagihan.setujui'],
                'rejected' => ['rejected', "Menolak tagihan {$toko} {$bulan}".($alasan ? ": {$alasan}" : ''), 'tagihan.tolak'],
                'sent' => ['sent', "Mengirim tagihan {$toko} {$bulan} lewat WhatsApp", 'tagihan.kirim'],
                'paid' => ['paid', "Menandai lunas tagihan {$toko} {$bulan}, {$jumlah} masuk", 'tagihan.lunas'],
                'batal_lunas' => [$t['dikirim'] ? 'sent' : 'approved', "Membatalkan tanda lunas {$toko} {$bulan}", 'tagihan.batal_lunas'],
            };
            $sebelum = $t['status'];
            $t['status'] = $status;
            match ($ke) {
                'approved' => [$t['diputuskan'], $t['alasanTolak']] = [$waktu, null],
                'rejected' => [$t['diputuskan'], $t['alasanTolak']] = [$waktu, $alasan],
                'sent' => $t['dikirim'] = $waktu,
                'paid' => $t['lunas'] = $waktu,
                'batal_lunas' => $t['lunas'] = null,
            };
            $d['tagihan'][$k] = $t;
            $berubah[] = $t;
            $this->catat($d, 'pemilik', $aksi, $kal, ['jenis' => 'tagihan', 'id' => $k, 'label' => $t['kode']],
                [['label' => 'Status', 'sebelum' => self::NAMA_STATUS[$sebelum], 'sesudah' => self::NAMA_STATUS[$status]]]);
        }
        $this->tulis($d);

        return $berubah;
    }

    public const NAMA_STATUS = ['draft' => 'Draf', 'approved' => 'Disetujui', 'rejected' => 'Ditolak', 'sent' => 'Terkirim', 'paid' => 'Lunas'];

    // ─── Tugas agen ────────────────────────────────────────────────────

    /** @return list<array> terbaru lebih dulu */
    public function tugas(): array
    {
        $semua = array_values($this->data()['tugas']);
        usort($semua, fn ($a, $b) => $b['id'] <=> $a['id']);

        return array_map(fn ($t) => $this->keadaanTugas($t), $semua);
    }

    public function cariTugas(int $id): ?array
    {
        $t = $this->data()['tugas'][$id] ?? null;

        return $t ? $this->keadaanTugas($t) : null;
    }

    public function mulaiTugas(string $instruksi): array
    {
        $d = $this->data();
        $id = $d['berikut']['tugas']++;
        $r = AgenTakar::rencana($d, $instruksi, $this->periodeBerjalan());
        $d['tugas'][$id] = [
            'id' => $id,
            'instruksi' => $instruksi,
            ...$r,
            'mulai' => $this->sekarang(),
            'mulaiMs' => (int) floor(microtime(true) * 1000),
            'diterapkan' => false,
        ];
        $this->catat($d, 'pemilik', 'tugas.mulai', 'Memberi perintah ke agen: "'.$instruksi.'"', ['jenis' => 'tugas', 'id' => $id, 'label' => 'Tugas #'.$id], [], null, $id);
        $this->tulis($d);

        return $this->keadaanTugas($d['tugas'][$id]);
    }

    /** Lewati tayangan: tugas dianggap selesai sekarang (hasilnya sama). */
    public function lewatiTugas(int $id): void
    {
        $d = $this->data();
        if (isset($d['tugas'][$id])) {
            $total = array_sum(array_column($d['tugas'][$id]['langkah'], 'durasiMs'));
            $d['tugas'][$id]['mulaiMs'] = min($d['tugas'][$id]['mulaiMs'], (int) floor(microtime(true) * 1000) - $total);
            $this->tulis($d);
        }
    }

    /**
     * Keadaan tugas dihitung dari waktu mulai (tanpa menulis sesi saat polling):
     * jalan = langkah belum habis; setelah itu status rencana (menunggu/selesai/gagal).
     */
    private function keadaanTugas(array $t): array
    {
        $lewat = (int) floor(microtime(true) * 1000) - $t['mulaiMs'];
        $total = array_sum(array_column($t['langkah'], 'durasiMs'));
        $jalan = $lewat < $total;
        $selesai = 0;
        $akumulasi = 0;
        foreach ($t['langkah'] as $l) {
            $akumulasi += $l['durasiMs'];
            if ($akumulasi <= $lewat) {
                $selesai++;
            }
        }
        $status = $jalan ? 'jalan' : $t['status'];
        if ($status === 'menunggu') {
            // Menunggu persetujuan sampai semua tagihan buatan tugas ini sudah diputuskan.
            $draf = array_filter($this->data()['tagihan'], fn ($x) => $x['periode'] === $t['periode'] && $x['status'] === 'draft');
            $status = $draf === [] ? 'selesai' : 'menunggu';
        }

        return [...$t, 'status' => $status, 'langkahSelesai' => $jalan ? $selesai : count($t['langkah']), 'lewatMs' => min($lewat, $total), 'totalMs' => $total];
    }

    /** Terapkan hasil tugas yang sudah lewat waktunya (tulis draf tagihan + riwayat agen). */
    private function terapkanTugas(array $d): array
    {
        $kini = (int) floor(microtime(true) * 1000);
        $ubah = false;
        foreach ($d['tugas'] as $id => $t) {
            if ($t['diterapkan'] || $kini - $t['mulaiMs'] < array_sum(array_column($t['langkah'], 'durasiMs'))) {
                continue;
            }
            $ubah = true;
            $d['tugas'][$id]['diterapkan'] = true;
            $waktu = Carbon::parse($t['mulai'])->addMilliseconds(array_sum(array_column($t['langkah'], 'durasiMs')))->toDateTimeString();
            if ($t['jenis'] === 'tagih' && $t['status'] === 'menunggu') {
                $hasil = Siklus::buatDrafTagihan($d, $t['periode'], $id, $waktu);
                $d = $hasil['d'];
                $this->catat($d, 'agen', 'tagihan.draf', 'Membuat '.count($hasil['dibuat']).' draf tagihan '.Siklus::namaBulan($t['periode']).', menunggu persetujuan',
                    ['jenis' => 'tugas', 'id' => $id, 'label' => 'Tugas #'.$id], [], $waktu, $id);
            } else {
                $this->catat($d, 'agen', $t['status'] === 'gagal' ? 'tugas.gagal' : 'tugas.selesai',
                    $t['status'] === 'gagal' ? 'Tugas #'.$id.' berhenti: '.$t['galat'] : 'Menyelesaikan tugas #'.$id.': '.$t['hasil'],
                    ['jenis' => 'tugas', 'id' => $id, 'label' => 'Tugas #'.$id], [], $waktu, $id);
            }
        }
        if ($ubah) {
            $this->sesi->put(self::KUNCI, $d);
        }

        return $d;
    }

    // ─── Kiriman berikutnya ────────────────────────────────────────────

    /**
     * Jadikan usulan sebagai draf kiriman periode berikutnya. Draf yang sudah ada untuk toko itu di periode
     * yang sama diperbarui (tidak dibuat kembar); toko tanpa draf mendapat draf baru bertanggal $tanggal.
     *
     * @param  array<int,list<array{produkId:int,qty:int}>>  $perToko
     * @return array{dibuat:int,diperbarui:int,pcs:int}
     */
    public function jadikanDraf(string $periode, string $tanggal, array $perToko): array
    {
        $d = $this->data();
        $dibuat = $diperbarui = $dihapus = $pcs = 0;
        foreach ($perToko as $tokoId => $item) {
            $item = array_values(array_filter($item, fn ($x) => $x['qty'] > 0));
            $ada = null;
            foreach ($d['kiriman'] as $k) {
                if ($k['tokoId'] === $tokoId && $k['status'] === 'draf' && Siklus::periode($k['tanggal']) === $periode) {
                    $ada = $k;
                    break;
                }
            }
            if ($item === []) {
                // Berhenti titip / semua 0: draf lama bulan itu ikut dihapus supaya tidak ada peti yang terkirim diam-diam.
                if ($ada) {
                    unset($d['kiriman'][$ada['id']]);
                    $dihapus++;
                }

                continue;
            }
            $id = $ada['id'] ?? $d['berikut']['kiriman']++;
            $d['kiriman'][$id] = [
                'id' => $id,
                'kode' => $ada['kode'] ?? self::kodeBaru($d['kiriman'], $tanggal),
                'tokoId' => $tokoId,
                'tanggal' => $ada['tanggal'] ?? $tanggal,
                'status' => 'draf',
                'item' => $item,
            ];
            $ada ? $diperbarui++ : $dibuat++;
            $pcs += array_sum(array_column($item, 'qty'));
        }
        $this->catat($d, 'pemilik', 'usulan.draf', 'Menjadikan usulan '.Siklus::namaBulan($periode).' draf kiriman: '.($dibuat + $diperbarui).' toko, '.$pcs.' pcs',
            ['jenis' => 'kiriman', 'id' => 0, 'label' => 'Kiriman '.Siklus::namaBulan($periode)],
            array_values(array_filter([
                $diperbarui ? ['label' => 'Draf yang sudah ada', 'sebelum' => null, 'sesudah' => $diperbarui.' diperbarui'] : null,
                $dihapus ? ['label' => 'Draf toko yang berhenti titip', 'sebelum' => $dihapus.' draf', 'sesudah' => 'dihapus'] : null,
            ])));
        $this->tulis($d);

        return ['dibuat' => $dibuat, 'diperbarui' => $diperbarui, 'dihapus' => $dihapus, 'pcs' => $pcs];
    }

    // ─── Riwayat ───────────────────────────────────────────────────────

    /** @return list<array> terbaru lebih dulu */
    public function riwayat(): array
    {
        $r = $this->data()['riwayat'];
        usort($r, fn ($a, $b) => [$b['waktu'], $b['id']] <=> [$a['waktu'], $a['id']]);

        return $r;
    }

    private function catat(array &$d, string $pelaku, string $aksi, string $kalimat, array $subjek, array $rincian = [], ?string $waktu = null, ?int $tugasId = null): void
    {
        $d['riwayat'][] = [
            'id' => $d['berikut']['riwayat']++,
            'waktu' => $waktu ?? $this->sekarangDari($d),
            'pelaku' => $pelaku,
            'tugasId' => $tugasId,
            'aksi' => $aksi,
            'kalimat' => $kalimat,
            'subjek' => $subjek,
            'rincian' => array_values($rincian),
        ];
    }

    private function sekarangDari(array $d): string
    {
        return Carbon::parse(self::JAM_AWAL)->addSeconds(max(0, time() - $d['jamMulai']))->toDateTimeString();
    }

    /** Daftar perubahan field untuk riwayat "sebelum → sesudah". */
    private static function beda(array $lama, array $baru, array $label): array
    {
        $hasil = [];
        foreach ($label as $k => $nama) {
            $a = $lama[$k] ?? null;
            $b = $baru[$k] ?? null;
            if ($a !== $b) {
                $hasil[] = ['label' => $nama, 'sebelum' => $a === null ? null : (string) $a, 'sesudah' => $b === null ? null : (string) $b];
            }
        }

        return $hasil;
    }

    // ─── Dalam ─────────────────────────────────────────────────────────

    private function data(): array
    {
        if ($this->cache === null) {
            $d = $this->sesi->get(self::KUNCI);
            if ($d === null) {
                $d = IsiAwal::buat();
                $this->sesi->put(self::KUNCI, $d);
            }
            $this->cache = $this->terapkanTugas($d);
        }

        return $this->cache;
    }

    private function tulis(array $d): void
    {
        $this->cache = $d;
        $this->sesi->put(self::KUNCI, $d);
    }

    /** KRM-yymm-urut: urut berikutnya di bulan itu. Nomor draf yang dihapus tidak dipakai ulang. */
    public static function kodeBaru(array $kiriman, string $tanggal): string
    {
        $awalan = 'KRM-'.substr($tanggal, 2, 2).substr($tanggal, 5, 2).'-';
        $urut = 0;
        foreach ($kiriman as $k) {
            if (str_starts_with($k['kode'] ?? '', $awalan)) {
                $urut = max($urut, (int) substr($k['kode'], strlen($awalan)));
            }
        }

        return $awalan.sprintf('%03d', $urut + 1);
    }
}
