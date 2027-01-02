<?php

namespace App\Support;

use App\Agent\AgenBerhenti;
use App\Agent\AlatAgen;
use App\Agent\TugasBerjalan;
use App\Jobs\JalankanTugasAgen;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;

/**
 * Data siklus milik satu akun (produk, toko, kiriman, laporan sisa, tagihan, tugas agen, riwayat, pengaturan).
 *
 * Dibaca dari tabel relasional dan disusun dalam bentuk array yang dipakai rumus Siklus, Ringkasan, dan
 * Performa. Setiap penulisan adalah satu transaksi atas baris yang berubah. Semua query dibatasi user_id
 * pemilik, jadi id milik akun lain tidak pernah ditemukan (controller menjawab 404).
 */
final class Gudang
{
    /** Tipe toko mitra (label di layar Toko). */
    public const TIPE_TOKO = ['warung' => 'Warung', 'kantin' => 'Kantin', 'koperasi' => 'Koperasi', 'kedai' => 'Kedai', 'toko' => 'Toko kelontong', 'minimarket' => 'Minimarket', 'lainnya' => 'Lainnya'];

    /** Ikon produk yang bisa dipilih (Lucide). `package` = bawaan untuk produk baru. */
    public const IKON_PRODUK = ['package', 'flame', 'wheat', 'cookie', 'croissant', 'nut', 'disc-3', 'candy', 'cake-slice', 'donut', 'sandwich', 'coffee', 'cup-soda', 'egg', 'popcorn', 'citrus'];

    /** Templat pesan tagihan bawaan untuk akun baru dan data contoh. */
    /** Pesan gaya Sopan. Susunannya sama dengan resources/js/lib/pesanTagihan.js. */
    public const PESAN_BAWAAN = "Halo {pemilik},\nBerikut tagihan titipan kami. Mohon dicek terlebih dahulu, ya.\n\nTagihan titipan {toko}, {periode}\n{rincian}\nTotal {total}, mohon dibayar paling lambat {jatuh_tempo}.\nLihat nota: {tautan_nota}\n\nTerima kasih atas kerja samanya.\n{usaha}";

    /** Bawaan sebelum ada gaya pesan. Akun yang masih memakainya persis ikut bawaan baru; pesan tulisan sendiri tidak disentuh. */
    public const PESAN_BAWAAN_LAMA = "Halo {pemilik}, berikut tagihan titipan {toko} untuk {periode} dari {usaha}:\n{rincian}\nTotal {total}, mohon dibayar paling lambat {jatuh_tempo}. Terima kasih.\nLihat nota: {tautan_nota}";

    /** Tagihan yang sudah diputuskan untuk ditagih: laporan sisa bulan itu tidak bisa diubah lagi. */
    public const STATUS_TERKUNCI = ['approved', 'sent', 'paid'];

    public const NAMA_STATUS = ['draft' => 'Draf', 'approved' => 'Disetujui', 'rejected' => 'Ditolak', 'sent' => 'Terkirim', 'paid' => 'Lunas'];

    private ?array $cache = null;

    /** Penanda cache: akun dan objek permintaan saat data dimuat. */
    private ?array $cacheUntuk = null;

    /** @param  int|null  $tetap  null = akun yang sedang masuk (instance container) */
    private function __construct(private readonly ?int $tetap) {}

    /** Data satu akun tertentu (perintah, tes, isi demo). */
    public static function untuk(User|int $user): self
    {
        return new self($user instanceof User ? $user->id : $user);
    }

    /**
     * Data akun yang sedang masuk. Aman disimpan controller: akun dibaca ulang setiap dipakai, dan cache
     * hanya berlaku untuk permintaan yang memuatnya.
     */
    public static function akunMasuk(): self
    {
        return new self(null);
    }

    public function uid(): int
    {
        return $this->tetap ?? (auth()->id() ?? abort(401));
    }

    // ─── Produk ────────────────────────────────────────────────────────

    /** @return list<array<string,mixed>> */
    public function produk(bool $termasukArsip = true): array
    {
        $semua = $this->semua()['produk'];

        return array_values($termasukArsip ? $semua : array_filter($semua, fn ($p) => $p['diarsipkan'] === null));
    }

    public function cariProduk(int $id): ?array
    {
        return $this->semua()['produk'][$id] ?? null;
    }

    public function simpanProduk(?int $id, array $isi): array
    {
        $lama = $id !== null ? $this->cariProduk($id) : null;
        $kolom = ['nama' => 'nama', 'namaPendek' => 'nama_pendek', 'ikon' => 'ikon', 'hargaModal' => 'harga_modal', 'hargaSetor' => 'harga_setor', 'hargaJualSaran' => 'harga_jual_saran', 'masaSimpanHari' => 'masa_simpan_hari'];
        $ubah = [];
        foreach ($kolom as $k => $c) {
            if (array_key_exists($k, $isi)) {
                $ubah[$c] = $isi[$k];
            }
        }

        return $this->transaksi(function () use ($id, $lama, $ubah) {
            if ($lama === null) {
                $id = DB::table('products')->insertGetId([...$ubah, 'user_id' => $this->uid(), 'dibuat_at' => $this->sekarang(), 'created_at' => now(), 'updated_at' => now()]);
            } else {
                DB::table('products')->where('user_id', $this->uid())->where('id', $id)->update([...$ubah, 'updated_at' => now()]);
            }
            $this->lupakan();
            $baru = $this->cariProduk($id);
            $this->catat('pemilik', $lama === null ? 'produk.tambah' : 'produk.ubah', ($lama === null ? 'Menambah produk ' : 'Mengubah produk ').$baru['nama'],
                ['jenis' => 'produk', 'id' => $id, 'label' => $baru['nama']], self::beda($lama ?? [], $baru, ['nama' => 'Nama', 'hargaModal' => 'Harga modal', 'hargaSetor' => 'Harga setor', 'hargaJualSaran' => 'Harga jual saran', 'masaSimpanHari' => 'Masa simpan (hari)']));

            return $baru;
        });
    }

    /** Produk yang pertama dicatat, yaitu yang diisi saat orientasi; null bila belum ada. */
    public function produkPertama(): ?int
    {
        return array_key_first($this->semua()['produk']);
    }

    public function arsipkanProduk(int $id, bool $arsip): void
    {
        $p = $this->cariProduk($id);
        $this->transaksi(function () use ($id, $arsip, $p) {
            DB::table('products')->where('user_id', $this->uid())->where('id', $id)->update(['diarsipkan_at' => $arsip ? $this->sekarang() : null, 'updated_at' => now()]);
            $this->catat('pemilik', $arsip ? 'produk.arsip' : 'produk.pulihkan', ($arsip ? 'Mengarsipkan ' : 'Mengaktifkan lagi ').$p['nama'], ['jenis' => 'produk', 'id' => $id, 'label' => $p['nama']]);
        });
    }

    // ─── Toko ──────────────────────────────────────────────────────────

    /** Toko yang pertama dicatat, yaitu yang diisi saat orientasi; null bila belum ada. */
    public function tokoPertama(): ?int
    {
        return array_key_first($this->semua()['toko']);
    }

    /** @return list<array<string,mixed>> */
    public function toko(bool $termasukArsip = true): array
    {
        $semua = $this->semua()['toko'];

        return array_values($termasukArsip ? $semua : array_filter($semua, fn ($t) => $t['diarsipkan'] === null));
    }

    public function cariToko(int $id): ?array
    {
        return $this->semua()['toko'][$id] ?? null;
    }

    public function simpanToko(?int $id, array $isi): array
    {
        $d = $this->semua();
        $lama = $id !== null ? ($d['toko'][$id] ?? null) : null;
        $kolom = ['nama' => 'nama', 'namaPemilik' => 'nama_pemilik', 'tipe' => 'tipe', 'area' => 'area', 'alamat' => 'alamat', 'wa' => 'no_whatsapp', 'lat' => 'lat', 'lng' => 'lng', 'tautanMaps' => 'tautan_maps'];
        $ubah = [];
        foreach ($kolom as $k => $c) {
            if (array_key_exists($k, $isi)) {
                $ubah[$c] = $isi[$k];
            }
        }

        return $this->transaksi(function () use ($id, $lama, $ubah, $isi) {
            if ($lama === null) {
                $id = DB::table('stores')->insertGetId([...$ubah, 'user_id' => $this->uid(), 'tipe' => $ubah['tipe'] ?? 'warung', 'bergabung' => $this->hariIni(), 'created_at' => now(), 'updated_at' => now()]);
            } else {
                DB::table('stores')->where('user_id', $this->uid())->where('id', $id)->update([...$ubah, 'updated_at' => now()]);
            }
            $this->lupakan();
            // Titipan yang sudah ada di toko sebelum dicatat di Takar: hanya untuk toko yang belum punya riwayat (lihat bisaSaldoAwal).
            $rincianSaldo = [];
            if (array_key_exists('saldoAwal', $isi) && self::bisaSaldoAwal($this->semua(), $id)) {
                $item = array_filter(array_map('intval', $isi['saldoAwal'] ?? []), fn ($q) => $q > 0);
                ksort($item);
                $saldoLama = $lama['saldoAwal']['item'] ?? [];
                DB::table('store_opening_stocks')->where('store_id', $id)->delete();
                foreach ($item as $pid => $q) {
                    DB::table('store_opening_stocks')->insert(['store_id' => $id, 'product_id' => $this->produkMilik($pid), 'periode' => $this->bulanKalender(), 'qty' => $q, 'created_at' => now(), 'updated_at' => now()]);
                }
                if ($item != $saldoLama) {
                    $tulis = fn ($x) => $x ? array_sum($x).' pcs' : null;
                    $rincianSaldo[] = ['label' => 'Titipan awal di toko', 'sebelum' => $tulis($saldoLama), 'sesudah' => $tulis($item) ?? 'kosong'];
                }
                $this->lupakan();
            }
            $baru = $this->cariToko($id);
            $rincian = [...self::beda($lama ?? [], $baru, ['nama' => 'Nama', 'namaPemilik' => 'Nama pemilik toko', 'tipe' => 'Tipe', 'area' => 'Area', 'alamat' => 'Alamat', 'wa' => 'WhatsApp']), ...$rincianSaldo];
            $this->catat('pemilik', $lama === null ? 'toko.tambah' : 'toko.ubah', ($lama === null ? 'Menambah toko ' : 'Mengubah data ').$baru['nama'], ['jenis' => 'toko', 'id' => $id, 'label' => $baru['nama']], $rincian);

            return $baru;
        });
    }

    /**
     * Titipan awal hanya boleh diisi atau diubah selama toko belum punya laporan sisa dan belum pernah dikirimi
     * sebelum bulan berjalan. Setelah itu angkanya sudah dipakai menghitung terjual dan tagihan, jadi dikunci.
     */
    public static function bisaSaldoAwal(array $d, int $tokoId): bool
    {
        $bulan = now('Asia/Jakarta')->format('Y-m');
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
        $t = $this->cariToko($id);
        $this->transaksi(function () use ($id, $arsip, $t) {
            DB::table('stores')->where('user_id', $this->uid())->where('id', $id)->update(['diarsipkan_at' => $arsip ? $this->sekarang() : null, 'updated_at' => now()]);
            $this->catat('pemilik', $arsip ? 'toko.berhenti' : 'toko.pulihkan', ($arsip ? 'Berhenti menitip di ' : 'Menitip lagi di ').$t['nama'], ['jenis' => 'toko', 'id' => $id, 'label' => $t['nama']]);
        });
    }

    // ─── Kiriman ───────────────────────────────────────────────────────

    /** @return list<array<string,mixed>> Terbaru lebih dulu. */
    public function kiriman(): array
    {
        $semua = array_values($this->semua()['kiriman']);
        usort($semua, fn ($a, $b) => [$b['tanggal'], $b['id']] <=> [$a['tanggal'], $a['id']]);

        return $semua;
    }

    public function cariKiriman(int $id): ?array
    {
        return $this->semua()['kiriman'][$id] ?? null;
    }

    /** @param array{tokoId:int,tanggal:string,status:string,item:list<array{produkId:int,qty:int}>} $isi */
    public function simpanKiriman(?int $id, array $isi): array
    {
        $lama = $id !== null ? $this->cariKiriman($id) : null;
        $item = array_values(array_map(
            fn ($x) => ['produkId' => (int) $x['produkId'], 'qty' => (int) $x['qty']],
            array_filter($isi['item'], fn ($x) => (int) $x['qty'] > 0),
        ));

        return $this->transaksi(function () use ($id, $lama, $isi, $item) {
            if ($lama !== null) {
                $this->pastikanDraf($id);
            }
            $id = $this->tulisKiriman($lama === null ? null : $id, (int) $isi['tokoId'], $isi['tanggal'], $isi['status'], $item);
            $k = $this->cariKiriman($id);
            $toko = $this->cariToko($k['tokoId'])['nama'] ?? 'toko';
            $pcs = array_sum(array_column($k['item'], 'qty'));
            [$aksi, $kal] = match (true) {
                $lama === null && $k['status'] === 'dikirim' => ['kiriman.catat', "Mencatat kiriman {$k['kode']} ke {$toko}, {$pcs} pcs"],
                $lama === null => ['kiriman.draf', "Membuat draf kiriman {$k['kode']} ke {$toko}, {$pcs} pcs"],
                $lama['status'] === 'draf' && $k['status'] === 'dikirim' => ['kiriman.kirim', "Menandai kiriman {$k['kode']} ke {$toko} sudah dikirim"],
                default => ['kiriman.ubah', "Mengubah draf kiriman {$k['kode']} ke {$toko}"],
            };
            $this->catat('pemilik', $aksi, $kal, ['jenis' => 'kiriman', 'id' => $id, 'label' => $k['kode']],
                $lama && $aksi === 'kiriman.ubah' ? [['label' => 'Jumlah', 'sebelum' => array_sum(array_column($lama['item'], 'qty')).' pcs', 'sesudah' => $pcs.' pcs'], ['label' => 'Tanggal', 'sebelum' => $lama['tanggal'], 'sesudah' => $k['tanggal']]] : []);

            return $k;
        });
    }

    public function hapusKiriman(int $id): void
    {
        $k = $this->cariKiriman($id);
        $this->transaksi(function () use ($id, $k) {
            $this->pastikanDraf($id);
            DB::table('shipments')->where('user_id', $this->uid())->where('id', $id)->delete();
            $this->lupakan();
            $this->catat('pemilik', 'kiriman.hapus', "Menghapus draf kiriman {$k['kode']} ke ".($this->cariToko($k['tokoId'])['nama'] ?? 'toko'), ['jenis' => 'kiriman', 'id' => $id, 'label' => $k['kode']]);
        });
    }

    // ─── Waktu ─────────────────────────────────────────────────────────

    public function sekarang(): string
    {
        return now('Asia/Jakarta')->toDateTimeString();
    }

    public function hariIni(): string
    {
        return substr($this->sekarang(), 0, 10);
    }

    /** Bulan kalender hari ini (YYYY-MM): tujuan kiriman dan titipan awal toko baru. */
    public function bulanKalender(): string
    {
        return substr($this->hariIni(), 0, 7);
    }

    /**
     * Bulan yang sedang direkap: bulan lalu selama urusannya belum selesai (ada kiriman dikirim, dan ada toko
     * berstok yang belum lapor atau tagihan yang masih draf), selain itu bulan kalender. Dipakai Laporan sisa,
     * Persetujuan, Beranda, Toko, Produk, Agen, dan usulan kiriman. Bila ada bulan yang terlewat tanpa titipan, bulan
     * terakhir yang berisi tetap ditunggu sampai selesai atau sampai ada kiriman di bulan berjalan.
     */
    public function periodeAktif(): string
    {
        $bulan = $this->bulanKalender();
        $lalu = Siklus::geser($bulan, -1);
        $d = $this->semua();
        $berisi = $this->bulanBerisi($d);
        if (! in_array($lalu, $berisi, true)) {
            $lama = array_filter($berisi, fn ($b) => $b < $lalu);
            if ($lama === [] || in_array($bulan, $berisi, true)) {
                return $bulan;
            }
            $lalu = max($lama);
        }
        // Setiap toko berstok bulan lalu harus punya tagihan yang sudah diputuskan (disetujui, terkirim, lunas,
        // atau ditolak). Belum lapor, janggal, belum dibuatkan tagihan, atau masih draf = bulan lalu belum selesai.
        foreach (Siklus::rekap($d, $lalu) as $tid => $r) {
            $t = $d['tagihan'][$tid.'|'.$lalu] ?? null;
            if ($r['status'] !== 'kosong' && ($t === null || $t['status'] === 'draft')) {
                return $lalu;
            }
        }

        return $bulan;
    }

    /** @return list<string> bulan yang punya kiriman dikirim atau titipan awal toko */
    private function bulanBerisi(array $d): array
    {
        return array_values(array_unique([
            ...array_map(fn ($k) => Siklus::periode($k['tanggal']), array_filter($d['kiriman'], fn ($k) => $k['status'] === 'dikirim')),
            ...array_filter(array_map(fn ($t) => $t['saldoAwal']['periode'] ?? null, $d['toko'])),
        ]));
    }

    /** @return list<string> bulan yang bisa dipilih di Laporan sisa dan Persetujuan, terbaru dulu (termasuk bulan aktif) */
    public function periodeTersedia(): array
    {
        $hasil = $this->bulanBerisi($this->semua());
        $hasil = array_values(array_unique([...$hasil, $this->periodeAktif()]));
        rsort($hasil);

        return $hasil;
    }

    /** Bulan halaman ini: ?periode= yang ada di periodeTersedia (selain itu 404), atau periodeAktif bila tidak diisi. */
    public function periodeKonteks(): string
    {
        $minta = request()->query('periode') ?? request()->input('periode');
        if ($minta === null || $minta === '') {
            return $this->periodeAktif();
        }
        abort_unless(is_string($minta) && in_array($minta, $this->periodeTersedia(), true), 404);

        return $minta;
    }

    /** Prop pilihan bulan + kueri yang perlu dibawa tautan dan form halaman itu. */
    public function pilihPeriode(string $periode): array
    {
        $aktif = $this->periodeAktif();

        return [
            'tersedia' => array_slice($this->periodeTersedia(), 0, 4),
            'aktif' => $aktif,
            'kueri' => $periode === $aktif ? (object) [] : ['periode' => $periode],
        ];
    }

    /** Data mentah untuk kalkulator Siklus (baca saja). */
    public function semua(): array
    {
        $untuk = [$this->uid(), $this->tetap === null ? app('request') : null];
        if ($this->cacheUntuk === null || $this->cacheUntuk[0] !== $untuk[0] || $this->cacheUntuk[1] !== $untuk[1]) {
            $this->cache = null;
        }
        if ($this->cache === null) {
            [$this->cacheUntuk, $this->cache] = [$untuk, $this->muat()];
        }

        return $this->cache;
    }

    // ─── Pengaturan ────────────────────────────────────────────────────

    public function pengaturan(): array
    {
        return $this->semua()['pengaturan'];
    }

    public function orientasiSelesai(): bool
    {
        return DB::table('pengaturan_usaha')->where('user_id', $this->uid())->whereNotNull('orientasi_selesai_at')->exists();
    }

    public function selesaikanOrientasi(): void
    {
        DB::table('pengaturan_usaha')->where('user_id', $this->uid())->update(['orientasi_selesai_at' => now(), 'updated_at' => now()]);
    }

    public function simpanPengaturan(array $isi): array
    {
        $lama = $this->pengaturan();
        $baru = [...$lama, ...array_intersect_key($isi, $lama)];

        return $this->transaksi(function () use ($lama, $baru) {
            DB::table('pengaturan_usaha')->updateOrInsert(['user_id' => $this->uid()], [
                'nama' => $baru['nama'], 'sapaan' => $baru['sapaan'], 'usaha' => $baru['usaha'], 'wa' => $baru['wa'], 'tempo_hari' => $baru['tempoHari'], 'pesan_tagihan' => $baru['pesanTagihan'], 'updated_at' => now(),
            ]);
            $this->catat('pemilik', 'pengaturan.ubah', 'Mengubah pengaturan usaha', ['jenis' => 'pengaturan', 'id' => 1, 'label' => 'Pengaturan'],
                self::beda($lama, $baru, ['nama' => 'Nama pemilik', 'sapaan' => 'Sapaan', 'usaha' => 'Nama usaha', 'wa' => 'WhatsApp pemilik', 'tempoHari' => 'Jatuh tempo (hari)', 'pesanTagihan' => 'Pesan tagihan']));

            return $this->pengaturan();
        });
    }

    // ─── Laporan sisa ──────────────────────────────────────────────────

    public function cariLaporan(int $tokoId, string $periode): ?array
    {
        return $this->semua()['laporan'][$tokoId.'|'.$periode] ?? null;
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
        $lama = $this->cariLaporan($tokoId, $periode);
        $kunci = $tokoId.'|'.$periode;
        $dulu = isset($this->semua()['toko'][$tokoId]) ? Siklus::rekapToko($this->semua(), $tokoId, $periode)['status'] : null;

        $fotoLama = null;
        $hasil = $this->transaksi(function () use ($tokoId, $periode, $item, $sumber, $foto, $pelaku, $lama, $kunci, $dulu, &$fotoLama) {
            $toko = $this->cariToko($tokoId) ?? abort(404);
            $keputusan = DB::table('invoices')->where('user_id', $this->uid())->where('store_id', $tokoId)->where('periode', $periode)->lockForUpdate()->value('status');
            abort_if(in_array($keputusan, self::STATUS_TERKUNCI, true), 409, 'Laporan ini sudah dikunci karena tagihannya sudah disetujui.');
            $ada = DB::table('stock_reports')->where('user_id', $this->uid())->where('store_id', $tokoId)->where('periode', $periode)->lockForUpdate()->first();
            // Foto baru menggantikan foto lama: berkas lama dihapus setelah transaksi berhasil.
            $fotoLama = $foto !== null && ($ada->foto_path ?? null) !== null && $ada->foto_path !== $foto ? $ada->foto_path : null;
            $baris = ['sumber' => $sumber, 'foto_path' => $foto ?? ($ada->foto_path ?? null), 'dikonfirmasi_at' => $this->sekarang(), 'updated_at' => now()];
            if ($ada) {
                DB::table('stock_reports')->where('id', $ada->id)->update($baris);
                $rid = $ada->id;
                DB::table('stock_report_items')->where('stock_report_id', $rid)->delete();
            } else {
                $rid = DB::table('stock_reports')->insertGetId([...$baris, 'user_id' => $this->uid(), 'store_id' => $tokoId, 'periode' => $periode, 'created_at' => now()]);
            }
            ksort($item);
            foreach ($item as $pid => $x) {
                DB::table('stock_report_items')->insert(['stock_report_id' => $rid, 'product_id' => $this->produkMilik($pid), 'qty_sisa' => (int) $x['sisa'], 'qty_retur' => (int) $x['retur']]);
            }
            $this->lupakan();
            $d = $this->semua();

            $rincian = [];
            foreach ($item as $pid => $x) {
                $s0 = $lama['item'][$pid] ?? null;
                if ($s0 === null || $s0['sisa'] !== (int) $x['sisa'] || $s0['retur'] !== (int) $x['retur']) {
                    $rincian[] = ['label' => $d['produk'][$pid]['namaPendek'] ?? $d['produk'][$pid]['nama'], 'sebelum' => $s0 ? "sisa {$s0['sisa']}, retur {$s0['retur']}" : null, 'sesudah' => "sisa {$x['sisa']}, retur {$x['retur']}"];
                }
            }
            $this->catat($pelaku, $lama ? 'laporan.ubah' : 'laporan.konfirmasi',
                ($lama ? 'Mengoreksi laporan sisa ' : 'Mengonfirmasi laporan sisa ').$toko['nama'].' '.Siklus::namaBulan($periode).($sumber === 'foto' ? ' dari foto nota' : ''),
                ['jenis' => 'toko', 'id' => $tokoId, 'label' => $toko['nama']], $rincian);

            $adaDraf = (bool) array_filter($d['tagihan'], fn ($t) => $t['periode'] === $periode);
            // Toko yang dikecualikan pemilik dari perintah agen tetap tanpa tagihan sampai diminta lagi.
            if ($adaDraf && (isset($d['tagihan'][$kunci]) || ! $this->dikecualikan($tokoId, $toko, $periode, $dulu === 'siap'))) {
                $hasil = Siklus::buatDrafTagihan($d, $periode, null, $this->sekarang(), [$tokoId]);
                $this->terapkanDraf($periode, $hasil);
                if ($hasil['dibuat']) {
                    $t = $this->cariTagihan($tokoId, $periode);
                    $this->catat('pemilik', 'tagihan.hitung', "Draf tagihan {$toko['nama']} ".Siklus::namaBulan($periode).' dihitung ulang: '.Rupiah::tulis($t['total']),
                        ['jenis' => 'tagihan', 'id' => $kunci, 'label' => $t['kode']]);
                } elseif ($hasil['dihapus']) {
                    $this->catat('pemilik', 'tagihan.tahan', "Draf tagihan {$toko['nama']} ".Siklus::namaBulan($periode).' ditahan karena selisih janggal',
                        ['jenis' => 'tagihan', 'id' => $kunci, 'label' => $toko['nama']]);
                }
            }

            return ['laporan' => $this->cariLaporan($tokoId, $periode), 'rekap' => Siklus::rekapToko($this->semua(), $tokoId, $periode)];
        });
        if ($fotoLama !== null) {
            HapusData::hapusBerkas($fotoLama); // laporan sudah tersimpan; bila gagal, takar:bersihkan-foto menyapunya
        }

        return $hasil;
    }

    /**
     * Keputusan terakhir agen tentang toko ini di bulan itu: true bila dikecualikan pemilik. Perintah yang hanya untuk
     * toko lain ("tagih Toko Berkah saja") bukan keputusan tentang toko ini, jadi dilihat perintah sebelumnya.
     *
     * @param  bool  $siap  toko sudah siap ditagih sebelum laporan ini. Bila belum, dan perintahnya tidak menyinggung toko ini
     *                      ("jangan tagih yang belum lapor"), alasannya hilang begitu laporannya masuk: tidak lagi dikecualikan.
     */
    private function dikecualikan(int $tokoId, array $toko, string $periode, bool $siap): bool
    {
        $langkah = DB::table('agent_steps')->join('agent_tasks', 'agent_tasks.id', '=', 'agent_steps.agent_task_id')
            ->where('agent_tasks.user_id', $this->uid())->where('agent_tasks.periode', $periode)->where('agent_steps.tool', 'buat_draf_invoice')
            ->orderByDesc('agent_tasks.nomor')->orderByDesc('agent_steps.urutan')->get(['agent_steps.input_json', 'agent_tasks.instruksi']);
        foreach ($langkah as $l) {
            $i = json_decode($l->input_json, true);
            if (($i['periode'] ?? null) !== $periode) {
                continue;
            }
            $luar = in_array($tokoId, $i['luarPerintah'] ?? [], true);
            if (in_array($toko['nama'], $i['kecuali'] ?? [], true) || ($luar && empty($i['hanya']))) {
                return $siap || AlatAgen::disinggung($toko, $l->instruksi);
            }
            if (! $luar) {
                return false;
            }
        }

        return false;
    }

    // ─── Tagihan ───────────────────────────────────────────────────────

    /** @return list<array> */
    public function tagihan(?string $periode = null): array
    {
        return array_values(array_filter($this->semua()['tagihan'], fn ($t) => $periode === null || $t['periode'] === $periode));
    }

    public function cariTagihan(int $tokoId, string $periode): ?array
    {
        return $this->semua()['tagihan'][$tokoId.'|'.$periode] ?? null;
    }

    /**
     * Ubah status tagihan. Transisi yang sah (skema): draft → approved/rejected, rejected → approved,
     * approved → sent/paid, sent → paid, paid → (sent|approved) hanya untuk membatalkan lunas,
     * approved → draft hanya untuk membatalkan persetujuan selama pesannya belum ditandai terkirim.
     *
     * @param  list<array{0:int,1:string}>  $kunci  pasangan [tokoId, periode]
     * @return list<array> tagihan yang berubah
     */
    public function ubahStatusTagihan(array $kunci, string $ke, ?string $alasan = null): array
    {
        $sah = ['approved' => ['draft', 'rejected'], 'rejected' => ['draft'], 'sent' => ['approved'], 'paid' => ['approved', 'sent'], 'batal_lunas' => ['paid'], 'batal_setuju' => ['approved']];

        return $this->transaksi(function () use ($kunci, $ke, $alasan, $sah) {
            $waktu = $this->sekarang();
            $berubah = [];
            foreach ($kunci as [$tokoId, $periode]) {
                // Baca ulang baris dengan kunci: keputusan di tab lain tidak tertimpa status lama.
                $r = DB::table('invoices')->where('user_id', $this->uid())->where('store_id', $tokoId)->where('periode', $periode)->lockForUpdate()->first();
                if ($r === null || ! in_array($r->status, $sah[$ke], true) || ($ke === 'batal_setuju' && $r->dikirim_at !== null)) {
                    continue;
                }
                $t = $this->cariTagihan($tokoId, $periode);
                $toko = $this->cariToko($tokoId)['nama'];
                $bulan = Siklus::namaBulan($periode);
                $jumlah = Rupiah::tulis($t['total']);
                [$status, $kal, $aksi] = match ($ke) {
                    'approved' => ['approved', "Menyetujui tagihan {$toko} {$bulan}, {$jumlah}", 'tagihan.setujui'],
                    'rejected' => ['rejected', "Menolak tagihan {$toko} {$bulan}".($alasan ? ": {$alasan}" : ''), 'tagihan.tolak'],
                    'sent' => ['sent', "Menandai tagihan {$toko} {$bulan} terkirim lewat WhatsApp", 'tagihan.kirim'],
                    'paid' => ['paid', "Menandai lunas tagihan {$toko} {$bulan}, {$jumlah} masuk", 'tagihan.lunas'],
                    'batal_lunas' => [$r->dikirim_at ? 'sent' : 'approved', "Membatalkan tanda lunas {$toko} {$bulan}", 'tagihan.batal_lunas'],
                    'batal_setuju' => ['draft', "Membatalkan persetujuan tagihan {$toko} {$bulan}", 'tagihan.batal_setuju'],
                };
                $ubah = ['status' => $status, 'updated_at' => now()] + match ($ke) {
                    'approved' => ['diputuskan_at' => $waktu, 'alasan_tolak' => null],
                    'rejected' => ['diputuskan_at' => $waktu, 'alasan_tolak' => $alasan],
                    'sent' => ['dikirim_at' => $waktu],
                    'paid' => ['lunas_at' => $waktu],
                    'batal_lunas' => ['lunas_at' => null],
                    'batal_setuju' => ['diputuskan_at' => null],
                };
                DB::table('invoices')->where('id', $r->id)->update($ubah);
                $this->lupakan();
                $berubah[] = $this->cariTagihan($tokoId, $periode);
                $this->catat('pemilik', $aksi, $kal, ['jenis' => 'tagihan', 'id' => $tokoId.'|'.$periode, 'label' => $t['kode']],
                    [['label' => 'Status', 'sebelum' => self::NAMA_STATUS[$r->status], 'sesudah' => self::NAMA_STATUS[$status]]]);
            }

            return $berubah;
        });
    }

    /** Id baris tagihan akun ini (untuk tautan nota dan konfirmasi terkirim). */
    public function idTagihan(int $tokoId, string $periode): ?int
    {
        $id = DB::table('invoices')->where('user_id', $this->uid())->where('store_id', $tokoId)->where('periode', $periode)->value('id');

        return $id === null ? null : (int) $id;
    }

    /** @return array{0: int, 1: string}|null [tokoId, periode] dari id tagihan akun ini */
    public function kunciTagihan(int $id): ?array
    {
        $r = DB::table('invoices')->where('user_id', $this->uid())->where('id', $id)->first(['store_id', 'periode']);

        return $r ? [(int) $r->store_id, $r->periode] : null;
    }

    /** Tautan nota publik bertanda tangan untuk toko; memuat total supaya tautan lama tidak berlaku bila angkanya berubah. */
    public function tautanNota(array $t): string
    {
        $id = $this->idTagihan($t['tokoId'], $t['periode']);

        // Tanda tangan tanpa domain (signed:relative): tautan yang sudah terkirim tetap sah bila domain atau skema berganti.
        return $id === null ? '' : url(URL::signedRoute('nota.publik', ['invoice' => $id, 't' => $t['total']], absolute: false));
    }

    // ─── Tugas agen ────────────────────────────────────────────────────

    /** @return list<array> terbaru lebih dulu */
    public function tugas(): array
    {
        $semua = array_values($this->semua()['tugas']);
        usort($semua, fn ($a, $b) => $b['id'] <=> $a['id']);

        return array_map(fn ($t) => $this->keadaanTugas($t), $semua);
    }

    public function cariTugas(int $id): ?array
    {
        $t = $this->semua()['tugas'][$id] ?? null;

        return $t ? $this->keadaanTugas($t) : null;
    }

    /**
     * Catat satu pemakaian AI (satu baca foto atau satu tugas agen) untuk hari ini (Asia/Jakarta).
     *
     * @return bool false bila batas harian (takar.llm.kuota_harian) sudah tercapai; tidak ada yang dicatat
     */
    public function pakaiKuotaAi(): bool
    {
        return $this->transaksi(function () {
            $tanggal = $this->hariIni();
            $jumlah = DB::table('ai_usages')->where('user_id', $this->uid())->where('tanggal', $tanggal)->lockForUpdate()->value('jumlah');
            if ($jumlah !== null && (int) $jumlah >= (int) config('takar.llm.kuota_harian')) {
                return false;
            }
            if ($jumlah === null) {
                DB::table('ai_usages')->insert(['user_id' => $this->uid(), 'tanggal' => $tanggal, 'jumlah' => 1, 'created_at' => now(), 'updated_at' => now()]);
            } else {
                DB::table('ai_usages')->where('user_id', $this->uid())->where('tanggal', $tanggal)->update(['jumlah' => (int) $jumlah + 1, 'updated_at' => now()]);
            }

            return true;
        });
    }

    /**
     * Tugas "jalan" tanpa kegiatan (langkah tercatat atau runner mulai, kolom updated_at) selama ini dianggap mati:
     * worker tidak menyala sama sekali. Job yang mati di tengah ditandai gagal lewat failed() setelah retry_after.
     */
    private const TUGAS_BASI_DETIK = 600;

    public const GALAT_SERVER = 'Agen berhenti karena galat server. Jalankan lagi.';

    /**
     * Mulai tugas agen: baris tugas berstatus jalan (jenis dan bulan diisi agen begitu tool pertama yang
     * menentukan dipanggil), lalu job JalankanTugasAgen dikirim setelah transaksi selesai.
     *
     * @throws TugasBerjalan satu tugas berjalan pada satu waktu, supaya dua tugas tidak menulis draf yang sama
     * @throws KuotaAiHabis satu tugas memakai satu kuota AI harian
     */
    public function mulaiTugas(string $instruksi): array
    {
        [$nomor, $tid] = $this->transaksi(function () use ($instruksi) {
            $this->tandaiTugasBasi();
            $jalan = DB::table('agent_tasks')->where('user_id', $this->uid())->where('status', 'jalan')->value('nomor');
            if ($jalan !== null) {
                throw new TugasBerjalan((int) $jalan);
            }
            if (! $this->pakaiKuotaAi()) {
                throw new KuotaAiHabis;
            }
            $nomor = (int) DB::table('agent_tasks')->where('user_id', $this->uid())->lockForUpdate()->max('nomor') + 1;
            $tid = DB::table('agent_tasks')->insertGetId([
                'user_id' => $this->uid(), 'nomor' => $nomor, 'instruksi' => $instruksi, 'jenis' => 'umum', 'periode' => null, 'status' => 'jalan',
                'hasil' => null, 'galat' => null, 'mulai_at' => $this->sekarang(), 'mulai_ms' => (int) floor(microtime(true) * 1000), 'diterapkan' => true,
                'created_at' => now(), 'updated_at' => now(),
            ]);
            $this->catat('pemilik', 'tugas.mulai', 'Memberi perintah ke agen: "'.$instruksi.'"', ['jenis' => 'tugas', 'id' => $nomor, 'label' => 'Tugas #'.$nomor], [], null, $nomor);

            return [$nomor, $tid];
        });
        JalankanTugasAgen::dispatch($this->uid(), $tid);

        return $this->cariTugas($nomor);
    }

    /**
     * Catat satu langkah agen begitu selesai (polling halaman Agen langsung melihatnya); jenis dan bulan tugas
     * ikut diperbarui bila diberikan. Juga menandai kegiatan terakhir tugas (updated_at).
     *
     * @throws AgenBerhenti tugas sudah diakhiri dari luar (tugas basi, job gagal)
     */
    public function tulisLangkahAgen(int $nomor, array $l, ?string $jenis = null, ?string $periode = null): void
    {
        $this->transaksi(function () use ($nomor, $l, $jenis, $periode) {
            $tid = $this->tugasMasihJalan($nomor);
            DB::table('agent_steps')->insert([
                'agent_task_id' => $tid, 'urutan' => $l['urutan'], 'tool' => $l['tool'], 'judul' => $l['judul'], 'input_json' => json_encode($l['input']),
                'output_json' => json_encode($l['output']), 'ringkas' => $l['ringkas'], 'durasi_ms' => $l['durasiMs'],
            ]);
            DB::table('agent_tasks')->where('id', $tid)->update([...($jenis !== null ? ['jenis' => $jenis, 'periode' => $periode] : []), 'updated_at' => now()]);
        });
    }

    /** Tandai runner mulai bekerja (kegiatan terakhir). @return bool false bila tugas sudah tidak berjalan */
    public function mulaiJalankanTugas(int $nomor): bool
    {
        // Jangan pakai jumlah baris dari UPDATE: MySQL menghitung 0 bila updated_at tidak berubah (job diambil di detik
        // yang sama dengan pembuatan tugas), sehingga runner keliru mengira tugasnya sudah diakhiri.
        $tugas = DB::table('agent_tasks')->where('user_id', $this->uid())->where('nomor', $nomor)->where('status', 'jalan');
        if (! $tugas->exists()) {
            return false;
        }
        $tugas->update(['updated_at' => now()]);

        return true;
    }

    /** @return int id tugas, dikunci sampai transaksi selesai @throws AgenBerhenti tugas sudah diakhiri */
    private function tugasMasihJalan(int $nomor): int
    {
        $t = DB::table('agent_tasks')->where('user_id', $this->uid())->where('nomor', $nomor)->lockForUpdate()->first(['id', 'status']);
        if ($t === null || $t->status !== 'jalan') {
            throw new AgenBerhenti('Tugas sudah diakhiri.');
        }

        return (int) $t->id;
    }

    /**
     * buat_draf_invoice sungguhan. Data dibaca ulang di dalam transaksi yang mengunci akun; tagihan yang sudah
     * disetujui, terkirim, atau lunas dilewati, begitu juga yang ditolak pemilik sejak tugas ini dimulai
     * (penolakan yang lebih lama boleh dibuatkan draf baru, seperti rekap ulang). Draf lama milik toko yang dikecualikan
     * pemilik ditarik, supaya tidak ikut disetujui; tagihannya bisa dibuat lagi kapan saja.
     *
     * @return array langkah AlatAgen dengan angka yang benar-benar ditulis
     *
     * @throws \InvalidArgumentException periode salah
     */
    public function tulisDrafAgen(int $nomor, array $argumen): array
    {
        return $this->transaksi(function () use ($nomor, $argumen) {
            $this->tugasMasihJalan($nomor);
            $periode = AlatAgen::periode($argumen);
            $d = $this->muat();
            $cakupan = AlatAgen::cakupan($d, $argumen);
            $boleh = $cakupan['ids'] ?? array_keys($d['toko']);
            $mulai = (string) DB::table('agent_tasks')->where('user_id', $this->uid())->where('nomor', $nomor)->value('mulai_at');
            $ditahan = array_values(array_map(fn ($t) => $t['tokoId'], array_filter($d['tagihan'],
                fn ($t) => $t['periode'] === $periode && $t['status'] === 'rejected' && (string) $t['diputuskan'] >= $mulai && in_array($t['tokoId'], $boleh, true))));
            $hasil = Siklus::buatDrafTagihan($d, $periode, $nomor, $this->sekarang(), array_values(array_diff($boleh, $ditahan)));
            $ditarik = array_values(array_filter($cakupan['kecuali'] ?? [], fn ($tid) => ($d['tagihan'][$tid.'|'.$periode]['status'] ?? null) === 'draft'));
            $hasil['dihapus'] = [...$hasil['dihapus'], ...$ditarik];
            $this->terapkanDraf($periode, $hasil);
            if ($ditarik) {
                $this->catat('agen', 'tagihan.tarik', 'Menarik draf tagihan '.Siklus::namaBulan($periode).' '.implode(', ', array_map(fn ($tid) => $d['toko'][$tid]['nama'], $ditarik)).' sesuai perintah',
                    ['jenis' => 'tugas', 'id' => $nomor, 'label' => 'Tugas #'.$nomor], [], null, $nomor);
            }
            if ($hasil['dibuat']) {
                $this->catat('agen', 'tagihan.draf', 'Membuat '.count($hasil['dibuat']).' draf tagihan '.Siklus::namaBulan($periode).', menunggu persetujuan',
                    ['jenis' => 'tugas', 'id' => $nomor, 'label' => 'Tugas #'.$nomor], [], null, $nomor);
            }

            return AlatAgen::ringkasDraf($d, $periode, $hasil, count($ditahan), $cakupan);
        });
    }

    /** Akhiri tugas yang masih berjalan, sekali saja (job gagal atau tugas basi bisa sudah mengakhirinya). @return bool ada yang diakhiri */
    public function akhiriTugas(int $nomor, string $status, string $hasil, ?string $galat): bool
    {
        return $this->transaksi(function () use ($nomor, $status, $hasil, $galat) {
            $kena = DB::table('agent_tasks')->where('user_id', $this->uid())->where('nomor', $nomor)->where('status', 'jalan')
                ->update(['status' => $status, 'hasil' => $hasil, 'galat' => $galat, 'selesai_at' => $this->sekarang(), 'updated_at' => now()]);
            // Tugas yang menunggu persetujuan sudah tercatat lewat "Membuat N draf tagihan".
            if ($kena > 0 && $status !== 'menunggu') {
                $this->catat('agen', $status === 'gagal' ? 'tugas.gagal' : 'tugas.selesai',
                    $status === 'gagal' ? 'Tugas #'.$nomor.' berhenti: '.$galat : 'Menyelesaikan tugas #'.$nomor.': '.$hasil,
                    ['jenis' => 'tugas', 'id' => $nomor, 'label' => 'Tugas #'.$nomor], [], null, $nomor);
            }

            return $kena > 0;
        });
    }

    /** Batas updated_at (ditulis now() oleh Laravel/Gudang) untuk tugas basi. */
    private function batasBasi(): string
    {
        return now()->subSeconds(self::TUGAS_BASI_DETIK)->toDateTimeString();
    }

    /** Tugas yang terlalu lama berjalan (worker mati tanpa sempat menandainya) ditulis gagal. */
    private function tandaiTugasBasi(): void
    {
        foreach (DB::table('agent_tasks')->where('user_id', $this->uid())->where('status', 'jalan')->where('updated_at', '<', $this->batasBasi())->pluck('nomor') as $n) {
            $this->akhiriTugas((int) $n, 'gagal', '', self::GALAT_SERVER);
        }
    }

    /**
     * Keadaan tugas saat dibaca (tanpa menulis): tugas basi tampil gagal; "menunggu" menjadi "selesai" begitu
     * tidak ada lagi draf tagihan milik tugas itu.
     */
    private function keadaanTugas(array $t): array
    {
        [$status, $galat] = [$t['status'], $t['galat']];
        $aktif = fn () => (string) DB::table('agent_tasks')->where('user_id', $this->uid())->where('nomor', $t['id'])->value('updated_at');
        if ($status === 'jalan' && $aktif() < $this->batasBasi()) {
            [$status, $galat] = ['gagal', self::GALAT_SERVER];
        }
        if ($status === 'menunggu') {
            $draf = array_filter($this->semua()['tagihan'], fn ($x) => $x['tugasId'] === $t['id'] && $x['status'] === 'draft');
            $status = $draf === [] ? 'selesai' : 'menunggu';
        }

        return [...$t, 'status' => $status, 'galat' => $galat, 'langkahSelesai' => count($t['langkah'])];
    }

    // ─── Kiriman berikutnya ────────────────────────────────────────────

    /**
     * Jadikan usulan sebagai draf kiriman periode berikutnya. Draf yang sudah ada untuk toko itu di periode
     * yang sama diperbarui (tidak dibuat kembar); toko tanpa draf mendapat draf baru bertanggal $tanggal.
     *
     * @param  array<int,list<array{produkId:int,qty:int}>>  $perToko
     * @return array{dibuat:int,diperbarui:int,dihapus:int,pcs:int}
     */
    public function jadikanDraf(string $periode, string $tanggal, array $perToko): array
    {
        return $this->transaksi(function () use ($periode, $tanggal, $perToko) {
            $dibuat = $diperbarui = $dihapus = $pcs = 0;
            foreach ($perToko as $tokoId => $item) {
                $item = array_values(array_filter($item, fn ($x) => $x['qty'] > 0));
                $ada = DB::table('shipments')->where('user_id', $this->uid())->where('store_id', $tokoId)->where('status', 'draf')->where('periode', $periode)
                    ->orderBy('id')->lockForUpdate()->first();
                if ($item === []) {
                    // Berhenti titip / semua 0: draf lama bulan itu ikut dihapus supaya tidak ada peti yang terkirim diam-diam.
                    if ($ada) {
                        DB::table('shipments')->where('id', $ada->id)->delete();
                        $dihapus++;
                    }

                    continue;
                }
                $this->tulisKiriman($ada->id ?? null, $tokoId, $ada->tanggal ?? $tanggal, 'draf', $item);
                $ada ? $diperbarui++ : $dibuat++;
                $pcs += array_sum(array_column($item, 'qty'));
            }
            $this->lupakan();
            $this->catat('pemilik', 'usulan.draf', 'Menjadikan usulan '.Siklus::namaBulan($periode).' draf kiriman: '.($dibuat + $diperbarui).' toko, '.$pcs.' pcs',
                ['jenis' => 'kiriman', 'id' => 0, 'label' => 'Kiriman '.Siklus::namaBulan($periode)],
                array_values(array_filter([
                    $diperbarui ? ['label' => 'Draf yang sudah ada', 'sebelum' => null, 'sesudah' => $diperbarui.' diperbarui'] : null,
                    $dihapus ? ['label' => 'Draf toko yang berhenti titip', 'sebelum' => $dihapus.' draf', 'sesudah' => 'dihapus'] : null,
                ])));

            return ['dibuat' => $dibuat, 'diperbarui' => $diperbarui, 'dihapus' => $dihapus, 'pcs' => $pcs];
        });
    }

    // ─── Riwayat ───────────────────────────────────────────────────────

    /** @return list<array> terbaru lebih dulu */
    public function riwayat(): array
    {
        $r = $this->semua()['riwayat'];
        usort($r, fn ($a, $b) => [$b['waktu'], $b['id']] <=> [$a['waktu'], $a['id']]);

        return $r;
    }

    /** KRM-yymm-urut: urut berikutnya di bulan itu, dihitung dari kiriman yang ada (dipakai juga IsiAwal). */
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

    // ─── Dalam ─────────────────────────────────────────────────────────

    /**
     * Satu transaksi tulis. Baris akun dikunci lebih dulu, jadi penulisan satu akun (dua tab, agen dan pemilik)
     * berjalan berurutan dan selalu membaca data terbaru. Deadlock diulang Laravel sampai 3 kali; bentrok indeks
     * unik diulang sampai 3 kali dengan data dibaca ulang. Di dalam transaksi lain: ikut transaksi itu tanpa ulang.
     */
    private function transaksi(callable $kerja): mixed
    {
        $jalan = function () use ($kerja) {
            DB::table('users')->where('id', $this->uid())->lockForUpdate()->value('id');
            $this->lupakan();

            return $kerja();
        };
        try {
            if (DB::transactionLevel() > 0) {
                return DB::transaction($jalan);
            }
            for ($coba = 1; ; $coba++) {
                try {
                    return DB::transaction($jalan, 3);
                } catch (UniqueConstraintViolationException $e) {
                    if ($coba >= 3) {
                        throw $e;
                    }
                }
            }
        } finally {
            $this->lupakan();
        }
    }

    private function lupakan(): void
    {
        $this->cache = null;
    }

    /** Hanya draf yang boleh diubah atau dihapus; dibaca ulang di dalam transaksi (tab lain bisa sudah menandai dikirim). */
    private function pastikanDraf(int $id): void
    {
        $r = DB::table('shipments')->where('user_id', $this->uid())->where('id', $id)->lockForUpdate()->first();
        abort_if($r === null, 404);
        abort_if($r->status !== 'draf', 409, 'Kiriman yang sudah dikirim tidak bisa diubah atau dihapus.');
    }

    /** Pastikan id produk milik akun ini (pertahanan kedua setelah validasi form). */
    private function produkMilik(int $id): int
    {
        abort_unless(isset($this->semua()['produk'][$id]), 404);

        return $id;
    }

    /** Tulis kiriman + itemnya; kode dibuat sekali saat pertama disimpan dari kode terbesar milik akun di bulan itu. */
    private function tulisKiriman(?int $id, int $tokoId, string $tanggal, string $status, array $item): int
    {
        abort_unless($this->cariToko($tokoId) !== null, 404);
        $baris = ['store_id' => $tokoId, 'tanggal' => $tanggal, 'periode' => Siklus::periode($tanggal), 'status' => $status, 'updated_at' => now()];
        if ($id === null) {
            $awalan = 'KRM-'.substr($tanggal, 2, 2).substr($tanggal, 5, 2).'-';
            $kode = self::kodeBaru(DB::table('shipments')->where('user_id', $this->uid())->where('kode', 'like', $awalan.'%')->lockForUpdate()->get(['kode'])->map(fn ($r) => (array) $r)->all(), $tanggal);
            $id = DB::table('shipments')->insertGetId([...$baris, 'user_id' => $this->uid(), 'kode' => $kode, 'created_at' => now()]);
        } else {
            DB::table('shipments')->where('user_id', $this->uid())->where('id', $id)->update($baris);
            DB::table('shipment_items')->where('shipment_id', $id)->delete();
        }
        foreach (array_values($item) as $u => $x) {
            DB::table('shipment_items')->insert(['shipment_id' => $id, 'product_id' => $this->produkMilik((int) $x['produkId']), 'urutan' => $u, 'qty_kirim' => (int) $x['qty']]);
        }
        $this->lupakan();

        return $id;
    }

    /** Tulis hasil Siklus::buatDrafTagihan: tagihan dibuat/ditimpa, draf toko yang tidak lagi siap dihapus. */
    private function terapkanDraf(string $periode, array $hasil): void
    {
        $nomorKeId = DB::table('agent_tasks')->where('user_id', $this->uid())->pluck('id', 'nomor')->all();
        foreach ($hasil['dihapus'] as $tokoId) {
            DB::table('invoices')->where('user_id', $this->uid())->where('store_id', $tokoId)->where('periode', $periode)->whereIn('status', ['draft', 'rejected'])->delete();
        }
        foreach ($hasil['tagihan'] as $t) {
            $ada = DB::table('invoices')->where('user_id', $this->uid())->where('store_id', $t['tokoId'])->where('periode', $periode)->lockForUpdate()->first();
            if ($ada && in_array($ada->status, ['approved', 'sent', 'paid'], true)) {
                continue; // sudah diputuskan di tab lain sejak data dibaca
            }
            $baris = [
                'agent_task_id' => $t['tugasId'] === null ? null : ($nomorKeId[$t['tugasId']] ?? null), 'kode' => $ada->kode ?? $t['kode'], 'status' => 'draft',
                'pcs' => $t['pcs'], 'total' => $t['total'], 'dibuat_at' => $t['dibuat'], 'diputuskan_at' => null, 'alasan_tolak' => null, 'dikirim_at' => null, 'lunas_at' => null, 'updated_at' => now(),
            ];
            if ($ada) {
                DB::table('invoices')->where('id', $ada->id)->update($baris);
                $vid = $ada->id;
                DB::table('invoice_items')->where('invoice_id', $vid)->delete();
            } else {
                $vid = DB::table('invoices')->insertGetId([...$baris, 'user_id' => $this->uid(), 'store_id' => $t['tokoId'], 'periode' => $periode, 'created_at' => now()]);
            }
            foreach (array_values($t['item']) as $u => $i) {
                DB::table('invoice_items')->insert([
                    'invoice_id' => $vid, 'product_id' => $i['produkId'], 'urutan' => $u, 'stok_awal' => $i['stokAwal'], 'qty_kirim' => $i['kirim'], 'qty_sisa' => $i['sisa'],
                    'qty_retur' => $i['retur'], 'qty_terjual' => $i['terjual'], 'harga_setor' => $i['harga'], 'harga_modal' => $i['modal'], 'subtotal' => $i['subtotal'],
                ]);
            }
        }
        $this->lupakan();
    }

    private function catat(string $pelaku, string $aksi, string $kalimat, array $subjek, array $rincian = [], ?string $waktu = null, ?int $tugasNomor = null): void
    {
        DB::table('audit_logs')->insert([
            'user_id' => $this->uid(),
            'agent_task_id' => $tugasNomor === null ? null : DB::table('agent_tasks')->where('user_id', $this->uid())->where('nomor', $tugasNomor)->value('id'),
            'waktu' => $waktu ?? $this->sekarang(),
            'pelaku' => $pelaku,
            'aksi' => $aksi,
            'kalimat' => $kalimat,
            'subjek_jenis' => $subjek['jenis'],
            'subjek_id' => (string) $subjek['id'],
            'subjek_label' => $subjek['label'],
            'rincian' => json_encode(array_values($rincian)),
            'created_at' => now(),
        ]);
        $this->lupakan();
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

    private function muat(): array
    {
        $u = $this->uid();
        $int = fn ($v) => $v === null ? null : (int) $v;

        $p = DB::table('pengaturan_usaha')->where('user_id', $u)->first();
        $pengaturan = [
            'nama' => $p->nama ?? '',
            'sapaan' => $p->sapaan ?? 'ibu',
            'usaha' => $p->usaha ?? '',
            'wa' => $p->wa ?? '',
            'tempoHari' => (int) ($p->tempo_hari ?? 7),
            'pesanTagihan' => in_array($p->pesan_tagihan ?? '', ['', self::PESAN_BAWAAN_LAMA], true) ? self::PESAN_BAWAAN : $p->pesan_tagihan,
        ];

        $produk = [];
        foreach (DB::table('products')->where('user_id', $u)->orderBy('id')->get() as $r) {
            $produk[$r->id] = [
                'id' => (int) $r->id, 'nama' => $r->nama, 'namaPendek' => $r->nama_pendek, 'ikon' => $r->ikon, 'hargaModal' => $int($r->harga_modal),
                'hargaSetor' => (int) $r->harga_setor, 'hargaJualSaran' => $int($r->harga_jual_saran), 'masaSimpanHari' => $int($r->masa_simpan_hari),
                'diarsipkan' => $r->diarsipkan_at, 'dibuat' => $r->dibuat_at,
            ];
        }

        $saldo = [];
        foreach (DB::table('store_opening_stocks as o')->join('stores as s', 's.id', '=', 'o.store_id')->where('s.user_id', $u)->orderBy('o.product_id')->get(['o.*']) as $r) {
            $saldo[$r->store_id]['periode'] = $r->periode;
            $saldo[$r->store_id]['item'][(int) $r->product_id] = (int) $r->qty;
        }
        $toko = [];
        foreach (DB::table('stores')->where('user_id', $u)->orderBy('id')->get() as $r) {
            $toko[$r->id] = [
                'id' => (int) $r->id, 'nama' => $r->nama, 'namaPemilik' => $r->nama_pemilik, 'tipe' => $r->tipe, 'area' => $r->area, 'alamat' => $r->alamat,
                'wa' => $r->no_whatsapp, 'lat' => $r->lat === null ? null : (float) $r->lat, 'lng' => $r->lng === null ? null : (float) $r->lng, 'tautanMaps' => $r->tautan_maps,
                'bergabung' => $r->bergabung, 'saldoAwal' => $saldo[$r->id] ?? null, 'diarsipkan' => $r->diarsipkan_at,
            ];
        }

        $itemKirim = [];
        foreach (DB::table('shipment_items as i')->join('shipments as s', 's.id', '=', 'i.shipment_id')->where('s.user_id', $u)->orderBy('i.urutan')->get(['i.*']) as $r) {
            $itemKirim[$r->shipment_id][] = ['produkId' => (int) $r->product_id, 'qty' => (int) $r->qty_kirim];
        }
        $kiriman = [];
        foreach (DB::table('shipments')->where('user_id', $u)->orderBy('id')->get() as $r) {
            $kiriman[$r->id] = ['id' => (int) $r->id, 'tokoId' => (int) $r->store_id, 'tanggal' => $r->tanggal, 'status' => $r->status, 'item' => $itemKirim[$r->id] ?? [], 'kode' => $r->kode];
        }

        $itemLapor = [];
        foreach (DB::table('stock_report_items as i')->join('stock_reports as r', 'r.id', '=', 'i.stock_report_id')->where('r.user_id', $u)->orderBy('i.product_id')->get(['i.*']) as $r) {
            $itemLapor[$r->stock_report_id][(int) $r->product_id] = ['sisa' => (int) $r->qty_sisa, 'retur' => (int) $r->qty_retur];
        }
        $laporan = [];
        foreach (DB::table('stock_reports')->where('user_id', $u)->whereNotNull('dikonfirmasi_at')->orderBy('id')->get() as $r) {
            $laporan[$r->store_id.'|'.$r->periode] = [
                'tokoId' => (int) $r->store_id, 'periode' => $r->periode, 'sumber' => $r->sumber, 'foto' => $r->foto_path, 'item' => $itemLapor[$r->id] ?? [], 'dikonfirmasi' => $r->dikonfirmasi_at,
            ];
        }

        $nomor = DB::table('agent_tasks')->where('user_id', $u)->pluck('nomor', 'id')->map(fn ($n) => (int) $n)->all();

        $itemTagih = [];
        foreach (DB::table('invoice_items as i')->join('invoices as v', 'v.id', '=', 'i.invoice_id')->where('v.user_id', $u)->orderBy('i.urutan')->get(['i.*']) as $r) {
            $itemTagih[$r->invoice_id][] = [
                'produkId' => (int) $r->product_id, 'stokAwal' => (int) $r->stok_awal, 'kirim' => (int) $r->qty_kirim, 'sisa' => (int) $r->qty_sisa, 'retur' => (int) $r->qty_retur,
                'terjual' => (int) $r->qty_terjual, 'harga' => (int) $r->harga_setor, 'modal' => $int($r->harga_modal), 'subtotal' => (int) $r->subtotal,
            ];
        }
        $tagihan = [];
        foreach (DB::table('invoices')->where('user_id', $u)->orderBy('id')->get() as $r) {
            $tagihan[$r->store_id.'|'.$r->periode] = [
                'kode' => $r->kode, 'tokoId' => (int) $r->store_id, 'periode' => $r->periode, 'status' => $r->status, 'item' => $itemTagih[$r->id] ?? [],
                'pcs' => (int) $r->pcs, 'total' => (int) $r->total, 'tugasId' => $r->agent_task_id === null ? null : $nomor[$r->agent_task_id],
                'dibuat' => $r->dibuat_at, 'diputuskan' => $r->diputuskan_at, 'alasanTolak' => $r->alasan_tolak, 'dikirim' => $r->dikirim_at, 'lunas' => $r->lunas_at,
            ];
        }

        $langkah = [];
        foreach (DB::table('agent_steps as l')->join('agent_tasks as t', 't.id', '=', 'l.agent_task_id')->where('t.user_id', $u)->orderBy('l.urutan')->get(['l.*']) as $r) {
            $langkah[$r->agent_task_id][] = [
                'urutan' => (int) $r->urutan, 'tool' => $r->tool, 'judul' => $r->judul, 'input' => json_decode($r->input_json, true), 'output' => json_decode($r->output_json, true),
                'ringkas' => $r->ringkas, 'durasiMs' => (int) $r->durasi_ms,
            ];
        }
        $tugas = [];
        foreach (DB::table('agent_tasks')->where('user_id', $u)->orderBy('nomor')->get() as $r) {
            $tugas[(int) $r->nomor] = [
                'id' => (int) $r->nomor, 'instruksi' => $r->instruksi, 'jenis' => $r->jenis, 'periode' => $r->periode, 'langkah' => $langkah[$r->id] ?? [],
                'status' => $r->status, 'galat' => $r->galat, 'hasil' => $r->hasil, 'mulai' => $r->mulai_at, 'mulaiMs' => (int) $r->mulai_ms, 'diterapkan' => (bool) $r->diterapkan,
            ];
        }

        $riwayat = [];
        foreach (DB::table('audit_logs')->where('user_id', $u)->orderBy('id')->get() as $r) {
            $riwayat[] = [
                'id' => (int) $r->id, 'waktu' => $r->waktu, 'pelaku' => $r->pelaku, 'aksi' => $r->aksi, 'kalimat' => $r->kalimat,
                'subjek' => ['jenis' => $r->subjek_jenis, 'id' => ctype_digit((string) $r->subjek_id) ? (int) $r->subjek_id : $r->subjek_id, 'label' => $r->subjek_label],
                'rincian' => json_decode($r->rincian, true), 'tugasId' => $r->agent_task_id === null ? null : $nomor[$r->agent_task_id],
            ];
        }

        return compact('produk', 'toko', 'kiriman', 'laporan', 'tagihan', 'tugas', 'riwayat', 'pengaturan');
    }
}
