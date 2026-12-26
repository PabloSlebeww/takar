<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProdukRequest;
use App\Http\Requests\TokoRequest;
use App\Support\Gudang;
use App\Support\NomorWa;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Orientasi akun baru (/mulai): usaha, produk pertama, toko pertama, selesai.
 * Langkah aktif dihitung dari data yang sudah ada, jadi bisa ditinggal dan dilanjutkan kapan saja.
 */
class OrientasiController extends Controller
{
    public function __construct(private readonly Gudang $gudang) {}

    public function index(): Response|RedirectResponse
    {
        if ($this->gudang->orientasiSelesai()) {
            return to_route('dashboard');
        }
        $d = $this->gudang->semua();

        return Inertia::render('Orientasi/Index', [
            'langkah' => $this->langkah($d),
            'pengaturan' => $d['pengaturan'],
            'produk' => array_values(array_map(fn ($p) => ['id' => $p['id'], 'nama' => $p['nama'], 'namaPendek' => $p['namaPendek'], 'ikon' => $p['ikon'], 'hargaSetor' => $p['hargaSetor']], $d['produk'])),
            'toko' => array_values(array_map(fn ($t) => ['id' => $t['id'], 'nama' => $t['nama'], 'area' => $t['area']], $d['toko'])),
            'ikonPilihan' => Gudang::IKON_PRODUK,
            'tipeToko' => Gudang::TIPE_TOKO,
            'bulan' => $this->gudang->bulanKalender(),
        ]);
    }

    public function usaha(Request $request): RedirectResponse
    {
        $request->merge(['wa' => NomorWa::rapikan((string) $request->input('wa'))]);
        $isi = $request->validate([
            'usaha' => ['required', 'string', 'max:60'],
            'nama' => ['required', 'string', 'max:40'],
            'sapaan' => ['required', Rule::in(['ibu', 'bapak', 'nama'])],
            'wa' => ['required', 'regex:/^62[1-9][0-9]{7,12}$/'],
        ], [
            'usaha.required' => 'Isi nama usaha. Nama ini muncul di nota dan pesan tagihan.',
            'nama.required' => 'Isi nama pemilik usaha.',
            'wa.required' => 'Isi nomor WhatsApp pemilik.',
            'wa.regex' => 'Nomor WhatsApp belum benar. Tulis seperti 0812 3456 7890.',
        ]);
        $this->gudang->simpanPengaturan($isi);

        return to_route('orientasi.index');
    }

    public function produk(ProdukRequest $request): RedirectResponse
    {
        $this->gudang->simpanProduk(null, $request->validated());

        return to_route('orientasi.index');
    }

    public function toko(TokoRequest $request): RedirectResponse
    {
        $this->gudang->simpanToko(null, $request->validated());

        return to_route('orientasi.index');
    }

    public function selesai(): RedirectResponse
    {
        if ($this->langkah($this->gudang->semua()) !== 'selesai') {
            throw ValidationException::withMessages(['langkah' => 'Lengkapi data usaha, satu produk, dan satu toko dulu.']);
        }
        $this->gudang->selesaikanOrientasi();

        return to_route('dashboard')->with('toast', 'Takar siap dipakai.');
    }

    /** @return 'usaha'|'produk'|'toko'|'selesai' */
    private function langkah(array $d): string
    {
        return match (true) {
            $d['pengaturan']['usaha'] === '' || $d['pengaturan']['wa'] === '' => 'usaha',
            $d['produk'] === [] => 'produk',
            $d['toko'] === [] => 'toko',
            default => 'selesai',
        };
    }
}
