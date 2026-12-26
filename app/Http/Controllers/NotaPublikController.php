<?php

namespace App\Http\Controllers;

use App\Support\Gudang;
use App\Support\Siklus;
use App\Support\Tanggal;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Nota tagihan untuk toko (/n/{invoice}, bertanda tangan, tanpa login, tanpa kedaluwarsa). Baca saja dan tanpa
 * harga modal. Tautan memuat total saat dikirim (t): bila tagihan ditolak, belum disetujui, atau angkanya sudah
 * berubah, yang tampil hanya keterangan tidak berlaku, bukan angka lama.
 */
class NotaPublikController extends Controller
{
    public function show(Request $request, int $invoice): Response
    {
        $r = DB::table('invoices')->where('id', $invoice)->first();
        $p = $r ? DB::table('pengaturan_usaha')->where('user_id', $r->user_id)->first() : null;
        $usaha = $p->usaha ?? null;

        $berlaku = $r && in_array($r->status, ['approved', 'sent', 'paid'], true) && (int) $r->total === (int) $request->query('t');
        if (! $berlaku) {
            return self::tidakBerlaku('Nota ini sudah tidak berlaku.'.($usaha ? " Hubungi {$usaha} untuk nota terbaru." : ''), $usaha);
        }
        // Akun demo: tidak ada nomor sungguhan yang bisa dihubungi dari nota yang diteruskan ke orang lain.
        $demo = (bool) DB::table('users')->where('id', $r->user_id)->value('is_demo');

        $toko = DB::table('stores')->where('id', $r->store_id)->first();
        $item = DB::table('invoice_items as i')->join('products as p', 'p.id', '=', 'i.product_id')
            ->where('i.invoice_id', $r->id)->where('i.qty_terjual', '>', 0)->orderBy('i.urutan')
            ->get(['p.nama', 'p.ikon', 'i.qty_terjual', 'i.harga_setor', 'i.subtotal']);
        $tempo = $r->dikirim_at ? Siklus::jatuhTempo(['dikirim' => $r->dikirim_at], (int) ($p->tempo_hari ?? 7)) : null;

        return Inertia::render('NotaPublik', ['nota' => [
            'berlaku' => true,
            'usaha' => $usaha,
            'waUsaha' => $demo ? null : ($p->wa ?? null),
            'kode' => $r->kode,
            'toko' => $toko->nama,
            'area' => $toko->area,
            'periode' => Siklus::namaPeriode($r->periode),
            'status' => Gudang::NAMA_STATUS[$r->status],
            'lunas' => $r->status === 'paid',
            'item' => $item->map(fn ($i) => ['nama' => $i->nama, 'ikon' => $i->ikon, 'qty' => (int) $i->qty_terjual, 'harga' => (int) $i->harga_setor, 'subtotal' => (int) $i->subtotal])->all(),
            'pcs' => (int) $r->pcs,
            'total' => (int) $r->total,
            'jatuhTempo' => $tempo ? Tanggal::sedang($tempo) : null,
        ]]);
    }

    /** Halaman nota tidak berlaku; juga dipakai untuk tanda tangan yang tidak sah (lihat bootstrap/app.php). */
    public static function tidakBerlaku(string $pesan, ?string $usaha = null): Response
    {
        return Inertia::render('NotaPublik', ['nota' => ['berlaku' => false, 'usaha' => $usaha, 'pesan' => $pesan]]);
    }
}
