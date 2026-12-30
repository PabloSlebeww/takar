<?php

namespace App\Http\Controllers;

use App\Support\Gudang;
use App\Support\Siklus;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Kiriman berikutnya (layar 12 PRD, F3, DESIGN.md §6.12): usulan jumlah titip bulan depan dari penjualan bulan ini.
 * Aturan usulan ada di Siklus::rekomendasi (laku > 85% naik 20%, 40–85% tetap, < 40% turun 20%, < 30% tiga bulan berhenti).
 * Pemilik tetap yang memutuskan: tiap toko bisa dipakai usulannya, diubah, atau tetap seperti bulan ini.
 */
class RekomendasiController extends Controller
{
    public function index(Gudang $gudang): Response
    {
        $d = $gudang->semua();
        $sumber = $gudang->periodeAktif();
        $tujuan = Siklus::geser($sumber, 1);
        $usul = Siklus::rekomendasi($d, $sumber);

        $produk = array_values(array_map(fn ($p) => [
            'id' => $p['id'],
            'nama' => $p['nama'],
            'pendek' => $p['namaPendek'] ?: $p['nama'],
            'ikon' => $p['ikon'],
        ], array_filter($d['produk'], fn ($p) => $p['diarsipkan'] === null)));

        $drafAda = [];
        foreach ($d['kiriman'] as $k) {
            if ($k['status'] === 'draf' && Siklus::periode($k['tanggal']) === $tujuan) {
                $drafAda[$k['tokoId']] = [
                    'kode' => $k['kode'],
                    'item' => (object) array_column($k['item'], 'qty', 'produkId'),
                ];
            }
        }

        $toko = [];
        foreach ($usul as $tid => $u) {
            $t = $d['toko'][$tid];
            $diDraf = (array) ($drafAda[$tid]['item'] ?? []);
            $toko[] = [
                'id' => $tid,
                'nama' => $t['nama'],
                'area' => $t['area'],
                'status' => $u['status'],
                'berhenti' => $u['berhenti'],
                'des' => $u['des'],
                'baris' => array_map(fn ($b) => [
                    'produkId' => $b['produkId'],
                    'kirim' => $b['kirim'],
                    'terjual' => $b['terjual'],
                    'usul' => $b['usul'],
                    'laku' => $b['laku'],
                    'alasan' => $b['alasan'],
                    'arah' => $b['arah'],
                ], array_values(array_filter($u['baris'], fn ($b) => $b['kirim'] > 0 || $b['usul'] > 0 || isset($diDraf[$b['produkId']])))),
                'draf' => $drafAda[$tid] ?? null,
            ];
        }

        return Inertia::render('Rekomendasi/Index', [
            'periode' => [
                'sumber' => Siklus::namaBulan($sumber),
                'tujuan' => Siklus::namaBulan($tujuan),
                'kode' => $tujuan,
            ],
            'produk' => $produk,
            'toko' => $toko,
            'drafAda' => count($drafAda),
        ]);
    }

    public function draf(Request $request, Gudang $gudang): RedirectResponse
    {
        $isi = $request->validate([
            'toko' => ['required', 'array', 'min:1'],
            'toko.*' => ['array'],
            'toko.*.*.produkId' => ['required', 'integer'],
            'toko.*.*.qty' => ['required', 'integer', 'min:0', 'max:9999'],
        ], ['toko.required' => 'Belum ada toko yang bisa dijadikan draf kiriman.']);

        $d = $gudang->semua();
        $perToko = [];
        foreach ($isi['toko'] as $tid => $item) {
            if (! isset($d['toko'][(int) $tid]) || $d['toko'][(int) $tid]['diarsipkan'] !== null) {
                continue;
            }
            $perToko[(int) $tid] = array_values(array_filter(
                array_map(fn ($i) => ['produkId' => (int) $i['produkId'], 'qty' => (int) $i['qty']], $item),
                fn ($i) => isset($d['produk'][$i['produkId']]),
            ));
        }
        $tujuan = Siklus::geser($gudang->periodeAktif(), 1);
        // Draf dijadwalkan awal bulan, atau hari ini bila bulannya sudah berjalan, supaya tidak langsung tertulis lewat tanggal.
        $tanggal = min(max($tujuan.'-01', $gudang->hariIni()), Carbon::parse($tujuan.'-01')->endOfMonth()->toDateString());
        $hasil = $gudang->jadikanDraf($tujuan, $tanggal, $perToko);
        $n = $hasil['dibuat'] + $hasil['diperbarui'];
        $bulan = Siklus::namaBulan($tujuan);
        $pesan = $n ? 'Draf kiriman '.$bulan.' dibuat: '.$n.' toko, '.$hasil['pcs'].' pcs' : '';
        if ($hasil['dihapus']) {
            $pesan .= $n ? ', '.$hasil['dihapus'].' draf toko berhenti dihapus' : $hasil['dihapus'].' draf kiriman '.$bulan.' dihapus';
        }

        return back()->with('toast', $pesan ?: 'Tidak ada kiriman '.$bulan.' yang perlu dijadikan draf');
    }
}
