<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Data siklus milik satu akun, dibaca dari tabel relasional dan disusun dalam bentuk array yang dipakai
 * rumus Siklus, Ringkasan, dan Performa. Semua query dibatasi user_id pemilik.
 */
final class Gudang
{
    private ?array $cache = null;

    private function __construct(public readonly int $userId) {}

    public static function untuk(User|int $user): self
    {
        return new self($user instanceof User ? $user->id : $user);
    }

    /** Data mentah untuk kalkulator Siklus (baca saja). */
    public function semua(): array
    {
        return $this->cache ??= $this->muat();
    }

    protected function lupakan(): void
    {
        $this->cache = null;
    }

    private function muat(): array
    {
        $u = $this->userId;
        $int = fn ($v) => $v === null ? null : (int) $v;

        $p = DB::table('pengaturan_usaha')->where('user_id', $u)->first();
        $pengaturan = [
            'nama' => $p->nama ?? '',
            'usaha' => $p->usaha ?? '',
            'wa' => $p->wa ?? '',
            'tempoHari' => (int) ($p->tempo_hari ?? 7),
            'pesanTagihan' => $p->pesan_tagihan ?? '',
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
                'wa' => $r->no_whatsapp, 'lat' => $r->lat === null ? null : (float) $r->lat, 'lng' => $r->lng === null ? null : (float) $r->lng,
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
