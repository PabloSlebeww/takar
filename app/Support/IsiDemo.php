<?php

namespace App\Support;

use App\Models\AgentStep;
use App\Models\AgentTask;
use App\Models\Invoice;
use App\Models\OpeningStock;
use App\Models\PengaturanUsaha;
use App\Models\Product;
use App\Models\Shipment;
use App\Models\StockReport;
use App\Models\Store;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Isi akun dengan data contoh (IsiAwal: Oktober sampai Desember 2026) yang digeser supaya bulan
 * tagihan terbarunya = bulan lalu terhadap $sekarang. Tidak ada tanggal kejadian di masa depan.
 * Dipakai akun demo (rencana B) dan tes.
 */
final class IsiDemo
{
    private const BULAN_DATA = 2026 * 12 + 12;

    private const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

    /**
     * @param  bool  $draf  false (akun demo): draf tagihan bulan terbaru dan tugas agen yang membuatnya tidak ikut,
     *                      jadi pengunjung menjalankan agennya sendiri lewat "Rekap dan tagih"
     */
    public static function isi(User $user, CarbonInterface $sekarang, bool $draf = true): void
    {
        $d = IsiAwal::buat();
        unset($d['berikut']);
        if (! $draf) {
            $nomor = max(array_keys($d['tugas']));
            unset($d['tugas'][$nomor]);
            $d['tagihan'] = array_filter($d['tagihan'], fn ($t) => $t['tugasId'] !== $nomor);
            $d['riwayat'] = array_values(array_filter($d['riwayat'], fn ($r) => $r['tugasId'] !== $nomor));
        }
        $acuan = Carbon::instance($sekarang)->subMonthNoOverflow();
        $n = ($acuan->year * 12 + $acuan->month) - self::BULAN_DATA;
        if ($n !== 0) {
            $d = self::geser($d, $n);
        }
        // Draf kiriman selalu berangkat dua hari lagi (paling lambat akhir bulannya), bukan sudah lewat berminggu-minggu.
        $berangkat = Carbon::instance($sekarang)->timezone('Asia/Jakarta')->addDays(2)->toDateString();
        foreach ($d['kiriman'] as &$k) {
            if ($k['status'] === 'draf') {
                $bulan = substr($k['tanggal'], 0, 7);
                $k['tanggal'] = max($bulan.'-01', min($berangkat, Carbon::parse($bulan.'-01')->endOfMonth()->toDateString()));
            }
        }
        unset($k);

        DB::transaction(fn () => self::tulis($user, $d));
    }

    /** Geser semua tanggal, periode, kode (KRM-yymm / TGH-yymm), dan nama bulan di dalam data sebanyak $n bulan. */
    public static function geser(mixed $x, int $n): mixed
    {
        if (is_string($x)) {
            return self::geserTeks($x, $n);
        }
        if (! is_array($x)) {
            return $x;
        }
        $hasil = [];
        foreach ($x as $k => $v) {
            $hasil[is_string($k) ? self::geserTeks($k, $n) : $k] = self::geser($v, $n);
        }

        return $hasil;
    }

    private static function geserTeks(string $s, int $n): string
    {
        $s = preg_replace_callback('/\b(\d{4})-(\d{2})(?:-(\d{2}))?\b/', function ($m) use ($n) {
            [$y, $mo] = self::tambahBulan((int) $m[1], (int) $m[2], $n);
            if (! isset($m[3]) || $m[3] === '') {
                return sprintf('%04d-%02d', $y, $mo);
            }
            $hari = min((int) $m[3], Carbon::create($y, $mo, 1)->daysInMonth);

            return sprintf('%04d-%02d-%02d', $y, $mo, $hari);
        }, $s);
        $s = preg_replace_callback('/\b(KRM|TGH)-(\d{2})(\d{2})-/', function ($m) use ($n) {
            [$y, $mo] = self::tambahBulan(2000 + (int) $m[2], (int) $m[3], $n);

            return sprintf('%s-%02d%02d-', $m[1], $y % 100, $mo);
        }, $s);

        return preg_replace_callback('/\b('.implode('|', self::NAMA_BULAN).')(?: (\d{4}))?\b/u', function ($m) use ($n) {
            $mo = array_search($m[1], self::NAMA_BULAN, true) + 1;
            // Data contoh berisi Oktober 2026 sampai Januari 2027; nama bulan tanpa tahun dibaca di rentang itu.
            $y = isset($m[2]) && $m[2] !== '' ? (int) $m[2] : ($mo <= 6 ? 2027 : 2026);
            [$y2, $mo2] = self::tambahBulan($y, $mo, $n);

            return self::NAMA_BULAN[$mo2 - 1].(isset($m[2]) && $m[2] !== '' ? ' '.$y2 : '');
        }, $s);
    }

    /** @return array{0:int,1:int} */
    private static function tambahBulan(int $y, int $mo, int $n): array
    {
        $i = $y * 12 + ($mo - 1) + $n;

        return [intdiv($i, 12), $i % 12 + 1];
    }

    private static function tulis(User $user, array $d): void
    {
        $uid = $user->id;
        $p = $d['pengaturan'];
        PengaturanUsaha::updateOrCreate(['user_id' => $uid], [
            'nama' => $p['nama'], 'usaha' => $p['usaha'], 'wa' => $p['wa'], 'tempo_hari' => $p['tempoHari'], 'pesan_tagihan' => $p['pesanTagihan'],
            'orientasi_selesai_at' => now(),
        ]);

        $produk = [];
        ksort($d['produk']);
        foreach ($d['produk'] as $id => $x) {
            $produk[$id] = Product::create([
                'user_id' => $uid, 'nama' => $x['nama'], 'nama_pendek' => $x['namaPendek'], 'ikon' => $x['ikon'], 'harga_modal' => $x['hargaModal'],
                'harga_setor' => $x['hargaSetor'], 'harga_jual_saran' => $x['hargaJualSaran'], 'masa_simpan_hari' => $x['masaSimpanHari'],
                'dibuat_at' => $x['dibuat'], 'diarsipkan_at' => $x['diarsipkan'],
            ])->id;
        }

        $toko = [];
        ksort($d['toko']);
        foreach ($d['toko'] as $id => $x) {
            $toko[$id] = Store::create([
                'user_id' => $uid, 'nama' => $x['nama'], 'nama_pemilik' => $x['namaPemilik'], 'tipe' => $x['tipe'], 'area' => $x['area'], 'alamat' => $x['alamat'],
                'no_whatsapp' => $x['wa'], 'lat' => $x['lat'], 'lng' => $x['lng'], 'bergabung' => $x['bergabung'], 'diarsipkan_at' => $x['diarsipkan'],
            ])->id;
            foreach ($x['saldoAwal']['item'] ?? [] as $pid => $q) {
                OpeningStock::create(['store_id' => $toko[$id], 'product_id' => $produk[$pid], 'periode' => $x['saldoAwal']['periode'], 'qty' => $q]);
            }
        }

        $kiriman = [];
        ksort($d['kiriman']);
        foreach ($d['kiriman'] as $id => $x) {
            $kiriman[$id] = Shipment::create([
                'user_id' => $uid, 'store_id' => $toko[$x['tokoId']], 'kode' => $x['kode'], 'tanggal' => $x['tanggal'], 'periode' => Siklus::periode($x['tanggal']), 'status' => $x['status'],
            ])->id;
            DB::table('shipment_items')->insert(array_map(fn ($i, $u) => [
                'shipment_id' => $kiriman[$id], 'product_id' => $produk[$i['produkId']], 'urutan' => $u, 'qty_kirim' => $i['qty'],
            ], $x['item'], array_keys($x['item'])));
        }

        $tugas = [];
        ksort($d['tugas']);
        foreach ($d['tugas'] as $nomor => $x) {
            $tugas[$nomor] = AgentTask::create([
                'user_id' => $uid, 'nomor' => $nomor, 'instruksi' => $x['instruksi'], 'jenis' => $x['jenis'], 'periode' => $x['periode'], 'status' => $x['status'],
                'hasil' => $x['hasil'], 'galat' => $x['galat'], 'mulai_at' => $x['mulai'], 'mulai_ms' => $x['mulaiMs'], 'diterapkan' => $x['diterapkan'],
            ])->id;
            foreach ($x['langkah'] as $l) {
                $input = $l['input'];
                if ($l['tool'] === 'buat_draf_invoice' && isset($input['toko'])) {
                    $input['toko'] = array_map(fn ($t) => $toko[$t], $input['toko']);
                }
                AgentStep::create([
                    'agent_task_id' => $tugas[$nomor], 'urutan' => $l['urutan'], 'tool' => $l['tool'], 'judul' => $l['judul'], 'input_json' => $input,
                    'output_json' => $l['output'], 'ringkas' => $l['ringkas'], 'durasi_ms' => $l['durasiMs'],
                ]);
            }
        }

        foreach ($d['laporan'] as $x) {
            $r = StockReport::create([
                'user_id' => $uid, 'store_id' => $toko[$x['tokoId']], 'periode' => $x['periode'], 'sumber' => $x['sumber'], 'foto_path' => $x['foto'], 'dikonfirmasi_at' => $x['dikonfirmasi'],
            ]);
            DB::table('stock_report_items')->insert(array_map(fn ($pid, $i) => [
                'stock_report_id' => $r->id, 'product_id' => $produk[$pid], 'qty_sisa' => $i['sisa'], 'qty_retur' => $i['retur'],
            ], array_keys($x['item']), $x['item']));
        }

        foreach ($d['tagihan'] as $x) {
            $t = Invoice::create([
                'user_id' => $uid, 'store_id' => $toko[$x['tokoId']], 'agent_task_id' => $tugas[$x['tugasId']] ?? null, 'kode' => $x['kode'], 'periode' => $x['periode'],
                'status' => $x['status'], 'pcs' => $x['pcs'], 'total' => $x['total'], 'dibuat_at' => $x['dibuat'], 'diputuskan_at' => $x['diputuskan'],
                'alasan_tolak' => $x['alasanTolak'], 'dikirim_at' => $x['dikirim'], 'lunas_at' => $x['lunas'],
            ]);
            DB::table('invoice_items')->insert(array_map(fn ($i, $u) => [
                'invoice_id' => $t->id, 'product_id' => $produk[$i['produkId']], 'urutan' => $u, 'stok_awal' => $i['stokAwal'], 'qty_kirim' => $i['kirim'],
                'qty_sisa' => $i['sisa'], 'qty_retur' => $i['retur'], 'qty_terjual' => $i['terjual'], 'harga_setor' => $i['harga'], 'harga_modal' => $i['modal'], 'subtotal' => $i['subtotal'],
            ], $x['item'], array_keys($x['item'])));
        }

        $peta = ['produk' => $produk, 'toko' => $toko, 'kiriman' => $kiriman];
        $baris = [];
        foreach ($d['riwayat'] as $x) {
            $s = $x['subjek'];
            $sid = match (true) {
                $s['jenis'] === 'tagihan' => (function () use ($s, $toko) {
                    [$tid, $per] = explode('|', $s['id']);

                    return $toko[(int) $tid].'|'.$per;
                })(),
                isset($peta[$s['jenis']][$s['id']]) => (string) $peta[$s['jenis']][$s['id']],
                default => (string) $s['id'],
            };
            $baris[] = [
                'user_id' => $uid, 'agent_task_id' => $tugas[$x['tugasId']] ?? null, 'waktu' => $x['waktu'], 'pelaku' => $x['pelaku'], 'aksi' => $x['aksi'],
                'kalimat' => $x['kalimat'], 'subjek_jenis' => $s['jenis'], 'subjek_id' => $sid, 'subjek_label' => $s['label'],
                'rincian' => json_encode($x['rincian']), 'created_at' => now(),
            ];
        }
        foreach (array_chunk($baris, 100) as $potong) {
            DB::table('audit_logs')->insert($potong);
        }
    }
}
