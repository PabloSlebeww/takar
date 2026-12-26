<?php

namespace App\Http\Controllers;

use App\Support\Gudang;
use App\Support\Ringkasan;
use App\Support\Rupiah;
use App\Support\Siklus;
use App\Support\Tanggal;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Tagihan (DESIGN.md §6.11 "toples takar"): uang yang sudah masuk, menagih yang belum, mencatat yang dibayar.
 * Status: draft → approved → sent → paid (rejected). Jatuh tempo = dikirim + n hari dari Pengaturan (asumsi).
 */
class TagihanController extends Controller
{
    public function __construct(private readonly Gudang $gudang, private readonly Ringkasan $ringkasan) {}

    public function index(Request $request): Response
    {
        $d = $this->gudang->semua();
        $hari = $this->gudang->hariIni();
        $tempo = (int) $d['pengaturan']['tempoHari'];
        $berjalan = $this->gudang->periodeAktif();

        $semuaPeriode = array_values(array_unique([...array_column($d['tagihan'], 'periode'), $berjalan]));
        sort($semuaPeriode);
        $semuaPeriode = array_slice($semuaPeriode, -4);

        $ringkas = [];
        foreach ($semuaPeriode as $p) {
            $tg = array_filter($d['tagihan'], fn ($t) => $t['periode'] === $p && $t['status'] !== 'rejected');
            $ditagih = array_sum(array_map(fn ($t) => in_array($t['status'], ['approved', 'sent', 'paid'], true) ? $t['total'] : 0, $tg));
            $masuk = array_sum(array_map(fn ($t) => $t['status'] === 'paid' ? $t['total'] : 0, $tg));
            $telat = count(array_filter($tg, fn ($t) => $t['status'] === 'sent' && Siklus::keadaanBayar($t, $hari, $tempo)['keadaan'] === 'telat'));
            $ringkas[] = [
                'kode' => $p,
                'pendek' => mb_substr(Siklus::namaBulan($p), 0, 3),
                'nama' => Siklus::namaPeriode($p),
                'bulan' => Siklus::namaBulan($p),
                'persen' => $ditagih ? round($masuk / $ditagih, 3) : 0,
                'telat' => $telat,
                'draf' => count(array_filter($tg, fn ($t) => $t['status'] === 'draft')),
                'terbuka' => $ditagih - $masuk,
            ];
        }
        // Periode awal: yang masih punya uang belum masuk (paling lama), bukan bulan berjalan yang masih draf.
        $awal = collect($ringkas)->first(fn ($r) => $r['terbuka'] > 0)['kode'] ?? $berjalan;
        $periode = in_array($request->query('periode'), $semuaPeriode, true) ? $request->query('periode') : $awal;

        $daftar = [];
        foreach ($d['tagihan'] as $t) {
            if ($t['periode'] !== $periode) {
                continue;
            }
            $x = $d['toko'][$t['tokoId']];
            $k = Siklus::keadaanBayar($t, $hari, $tempo);
            $pesan = $this->ringkasan->pesanTagihan($t);
            $daftar[] = [
                'id' => $t['tokoId'],
                'nama' => $x['nama'],
                'area' => $x['area'],
                'kode' => $t['kode'],
                'status' => $t['status'],
                ...$k,
                'total' => $t['total'],
                'pcs' => $t['pcs'],
                'dikirim' => $t['dikirim'] ? substr($t['dikirim'], 0, 10) : null,
                'lunas' => $t['lunas'] ? substr($t['lunas'], 0, 10) : null,
                'alasanTolak' => $t['alasanTolak'],
                'baruLunas' => $t['lunas'] && $t['lunas'] >= substr($this->gudang->sekarang(), 0, 10).' 00:00:00',
                'nota' => [
                    'kode' => $t['kode'],
                    'pcs' => $t['pcs'],
                    'total' => $t['total'],
                    'item' => array_values(array_map(fn ($i) => [
                        'produkId' => $i['produkId'],
                        'nama' => $d['produk'][$i['produkId']]['nama'] ?? 'Produk',
                        'ikon' => $d['produk'][$i['produkId']]['ikon'] ?? 'package',
                        'qty' => $i['terjual'],
                        'harga' => $i['harga'],
                        'subtotal' => $i['subtotal'],
                    ], array_filter($t['item'], fn ($i) => $i['terjual'] > 0))),
                ],
                'tagihanId' => $this->gudang->idTagihan($t['tokoId'], $t['periode']),
                'waKirim' => $t['status'] === 'approved' ? Ringkasan::wa($x['wa'], $pesan) : null,
                'waIngat' => $t['status'] === 'sent' ? Ringkasan::wa($x['wa'], 'Halo '.Ringkasan::sapaan($x).", mengingatkan tagihan titipan ".Siklus::namaPeriode($periode).' sebesar '.Rupiah::tulis($t['total'])
                    .($k['keadaan'] === 'telat' ? ' yang jatuh tempo '.Tanggal::sedang($k['jatuhTempo']) : ', jatuh tempo '.Tanggal::sedang($k['jatuhTempo'])).'. Terima kasih.') : null,
            ];
        }

        // Toko tanpa tagihan di periode berjalan (belum lapor atau ditahan).
        $tanpa = [];
        if ($periode === $berjalan) {
            foreach ($this->ringkasan->toko($periode) as $tid => $t) {
                if (in_array($t['status'], ['belum_lapor', 'data_kurang', 'janggal'], true)) {
                    $tanpa[] = ['id' => $tid, 'nama' => $d['toko'][$tid]['nama'], 'status' => $t['status'] === 'janggal' ? 'janggal' : 'belum_lapor'];
                }
            }
        }

        return Inertia::render('Tagihan/Index', [
            'periode' => collect($ringkas)->firstWhere('kode', $periode),
            'semuaPeriode' => $ringkas,
            'tagihan' => $daftar,
            'tanpa' => $tanpa,
            'umur' => $this->ringkasan->umurPiutang(),
            'hariIni' => $hari,
            'tempoHari' => $tempo,
            'awal' => $request->integer('toko') ?: null,
        ]);
    }

    /** Dipanggil hanya dari dialog "Sudah terkirim?" setelah pemilik membuka WhatsApp; membuka tautan WA sendiri tidak mengubah apa pun. */
    public function terkirim(int $invoice): RedirectResponse
    {
        [$toko, $periode] = $this->gudang->kunciTagihan($invoice) ?? abort(404);
        $ubah = $this->gudang->ubahStatusTagihan([[$toko, $periode]], 'sent');

        return back()->with('toast', $ubah ? 'Tagihan '.$this->gudang->cariToko($toko)['nama'].' ditandai terkirim' : null);
    }

    public function lunas(int $toko, string $periode): RedirectResponse
    {
        $ubah = $this->gudang->ubahStatusTagihan([[$toko, $periode]], 'paid');

        // Kembali ke periode yang sama: tanpa ini, melunasi tagihan terakhir sebulan membuat halaman pindah ke bulan lain
        // (periode awal = bulan yang masih punya uang belum masuk), dan tutup kaleng yang terpasang tidak terlihat.
        return to_route('tagihan.index', ['periode' => $periode])->with('toast', $ubah ? $this->gudang->cariToko($toko)['nama'].' lunas · '.Rupiah::tulis($ubah[0]['total']).' masuk' : null);
    }

    public function batalLunas(int $toko, string $periode): RedirectResponse
    {
        $ubah = $this->gudang->ubahStatusTagihan([[$toko, $periode]], 'batal_lunas');

        return to_route('tagihan.index', ['periode' => $periode])->with('toast', $ubah ? 'Tanda lunas '.$this->gudang->cariToko($toko)['nama'].' dibatalkan' : null);
    }
}
