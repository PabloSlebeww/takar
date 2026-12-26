<?php

namespace App\Http\Controllers;

use App\Support\Gudang;
use App\Support\NomorWa;
use App\Support\Rupiah;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Pengaturan usaha (di luar PRD, dibutuhkan tagihan F4/F5): nama pemilik dan usaha, WA pemilik,
 * lama jatuh tempo, dan templat pesan tagihan WhatsApp. Perubahan dicatat di Riwayat.
 */
class PengaturanController extends Controller
{
    public const VARIABEL = ['pemilik', 'toko', 'periode', 'usaha', 'rincian', 'total', 'jatuh_tempo', 'tautan_nota'];

    public function edit(Gudang $gudang): Response
    {
        $d = $gudang->semua();
        $contoh = collect($d['tagihan'])->sortByDesc('periode')->first(fn ($t) => $t['total'] > 0);

        return Inertia::render('Pengaturan/Edit', [
            'pengaturan' => $gudang->pengaturan(),
            'variabel' => self::VARIABEL,
            // Nilai contoh untuk pratinjau pesan di browser, dari tagihan nyata terakhir.
            'contoh' => $contoh ? [
                'pemilik' => \App\Support\Ringkasan::sapaan($d['toko'][$contoh['tokoId']]),
                'toko' => $d['toko'][$contoh['tokoId']]['nama'],
                'periode' => \App\Support\Siklus::namaPeriode($contoh['periode']),
                'rincian' => implode("\n", array_map(fn ($i) => '- '.($d['produk'][$i['produkId']]['nama'] ?? 'Produk').": {$i['terjual']} × ".Rupiah::tulis($i['harga']).' = '.Rupiah::tulis($i['subtotal']),
                    array_values(array_filter($contoh['item'], fn ($i) => $i['terjual'] > 0)))),
                'total' => Rupiah::tulis($contoh['total']),
                'tanggalKirim' => $gudang->hariIni(),
                'tautan_nota' => $gudang->tautanNota($contoh),
            ] : null,
            'perubahanTerakhir' => collect($gudang->riwayat())->firstWhere('aksi', 'pengaturan.ubah')['waktu'] ?? null,
        ]);
    }

    public function update(Request $request, Gudang $gudang): RedirectResponse
    {
        $request->merge([
            'nama' => trim((string) $request->input('nama')),
            'usaha' => trim((string) $request->input('usaha')),
            'wa' => NomorWa::rapikan((string) $request->input('wa')),
            'pesanTagihan' => str_replace("\r\n", "\n", trim((string) $request->input('pesanTagihan'))),
        ]);
        $isi = $request->validate([
            'nama' => ['required', 'string', 'max:40'],
            'usaha' => ['required', 'string', 'max:60'],
            'wa' => ['required', 'regex:/^62[1-9][0-9]{7,12}$/'],
            'sapaan' => ['sometimes', Rule::in(['ibu', 'bapak', 'nama'])],
            'tempoHari' => ['required', 'integer', Rule::in([3, 7, 14, 30])],
            'pesanTagihan' => ['required', 'string', 'max:1000', function ($attr, $nilai, $gagal) {
                if (! str_contains($nilai, '{total}')) {
                    $gagal('Pesan harus memuat {total}, supaya toko tahu jumlah yang dibayar.');
                }
                preg_match_all('/\{([a-z_]+)\}/', $nilai, $m);
                $asing = array_diff($m[1], self::VARIABEL);
                if ($asing) {
                    $gagal('Isian {'.reset($asing).'} tidak dikenal. Pakai isian dari daftar di bawah kotak pesan.');
                }
            }],
        ], [
            'nama.required' => 'Isi nama pemilik usaha.',
            'sapaan.in' => 'Pilih salah satu sapaan.',
            'usaha.required' => 'Isi nama usaha. Nama ini muncul di nota dan pesan tagihan.',
            'wa.required' => 'Isi nomor WhatsApp pemilik.',
            'wa.regex' => 'Nomor WhatsApp belum benar. Tulis seperti 0812 3456 7890.',
            'tempoHari.in' => 'Pilih salah satu lama jatuh tempo.',
            'pesanTagihan.required' => 'Pesan tagihan tidak boleh kosong.',
            'pesanTagihan.max' => 'Pesan tagihan paling panjang 1000 huruf.',
        ]);
        $isi['tempoHari'] = (int) $isi['tempoHari'];
        $gudang->simpanPengaturan($isi);

        return back()->with('toast', 'Pengaturan tersimpan');
    }
}
