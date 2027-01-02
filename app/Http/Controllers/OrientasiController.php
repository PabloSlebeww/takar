<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProdukRequest;
use App\Http\Requests\TokoRequest;
use App\Support\Gudang;
use App\Support\NomorWa;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Orientasi akun baru (/mulai): usaha, produk pertama, toko pertama, selesai.
 * Langkah aktif dihitung dari data yang sudah ada, jadi bisa ditinggal dan dilanjutkan kapan saja. Langkah yang sudah
 * diisi bisa dibuka lagi (?langkah=produk); menyimpannya mengubah data yang sama, tidak menambah yang kedua.
 */
class OrientasiController extends Controller implements HasMiddleware
{
    private const URUTAN = ['usaha', 'produk', 'toko', 'selesai'];

    public function __construct(private readonly Gudang $gudang) {}

    /**
     * Akun yang sudah selesai (atau akun demo) tidak bisa mengirim formulir ini lagi: tab lama akan menimpa produk dan
     * toko pertama yang sudah dipakai. Dicek sebelum validasi.
     */
    public static function middleware(): array
    {
        return [new Middleware(fn (Request $request, \Closure $next) => $request->user()->is_demo || app(Gudang::class)->orientasiSelesai()
            ? to_route('dashboard')->with('toast', 'Akun ini sudah siap dipakai. Ubah datanya di halaman Toko, Produk, atau Pengaturan.')
            : $next($request), only: ['usaha', 'produk', 'toko'])];
    }

    public function index(Request $request): Response|RedirectResponse
    {
        if ($this->gudang->orientasiSelesai()) {
            return to_route('dashboard');
        }
        $d = $this->gudang->semua();
        $sampai = array_search($this->langkah($d), self::URUTAN, true);
        // Hanya langkah yang sudah dilewati; nama lain atau langkah yang belum sampai kembali ke langkah aktif.
        $minta = array_search($request->query('langkah'), self::URUTAN, true);
        $ke = $minta === false ? $sampai : min($minta, $sampai);
        $produk = $d['produk'][$this->gudang->produkPertama()] ?? null;
        $toko = $d['toko'][$this->gudang->tokoPertama()] ?? null;

        return Inertia::render('Orientasi/Index', [
            'langkah' => self::URUTAN[$ke],
            'sebelumnya' => $ke > 0 ? self::URUTAN[$ke - 1] : null,
            'isian' => [
                'produk' => $produk ? array_intersect_key($produk, array_flip(['nama', 'namaPendek', 'ikon', 'hargaSetor', 'hargaModal', 'hargaJualSaran', 'masaSimpanHari'])) : null,
                'toko' => $toko ? [...array_intersect_key($toko, array_flip(['nama', 'namaPemilik', 'tipe', 'area', 'alamat', 'wa', 'lat', 'lng', 'tautanMaps'])), 'saldo' => (object) ($toko['saldoAwal']['item'] ?? [])] : null,
            ],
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

        return $this->lanjut('usaha');
    }

    public function produk(ProdukRequest $request): RedirectResponse
    {
        $this->gudang->simpanProduk($this->gudang->produkPertama(), $request->validated());

        return $this->lanjut('produk');
    }

    public function toko(TokoRequest $request): RedirectResponse
    {
        $this->gudang->simpanToko($this->gudang->tokoPertama(), $request->validated());

        return $this->lanjut('toko');
    }

    public function selesai(): RedirectResponse
    {
        if ($this->langkah($this->gudang->semua()) !== 'selesai') {
            throw ValidationException::withMessages(['langkah' => 'Lengkapi data usaha, satu produk, dan satu toko dulu.']);
        }
        $this->gudang->selesaikanOrientasi();

        return to_route('dashboard')->with('toast', 'Takar siap dipakai.');
    }

    /** Maju satu langkah dari yang baru disimpan, juga saat langkah sesudahnya sudah pernah diisi. */
    private function lanjut(string $dari): RedirectResponse
    {
        $ke = self::URUTAN[array_search($dari, self::URUTAN, true) + 1];

        return to_route('orientasi.index', $ke === $this->langkah($this->gudang->semua()) ? [] : ['langkah' => $ke]);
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
