<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProdukRequest;
use App\Support\GudangSesi;
use App\Support\Performa;
use App\Support\Ringkasan;
use App\Support\Siklus;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

/** Produk (layar 3 PRD, DESIGN.md §6.3). Produk tidak dihapus permanen, hanya diarsipkan. */
class ProdukController extends Controller
{
    public function __construct(private readonly GudangSesi $gudang) {}

    public function index(): Response
    {
        $bulan = $this->gudang->periodeBerjalan();
        $kirimanBulanIni = array_filter($this->gudang->kiriman(), fn ($k) => $k['status'] === 'dikirim' && str_starts_with($k['tanggal'], $bulan));

        // Terjual bulan ini per produk, dari laporan sisa toko yang sudah lapor dan tidak janggal.
        $terjual = [];
        foreach (app(Ringkasan::class)->toko($bulan) as $t) {
            if ($t['rekap']['status'] === 'siap') {
                foreach ($t['rekap']['baris'] as $id => $b) {
                    $terjual[$id] = ($terjual[$id] ?? 0) + $b['terjual'];
                }
            }
        }

        $laku = Performa::produk($this->gudang->semua(), Performa::rekap($this->gudang->semua(), $bulan));

        $produk = array_map(function (array $p) use ($kirimanBulanIni, $terjual, $laku) {
            $toko = [];
            $pcs = 0;
            foreach ($kirimanBulanIni as $k) {
                foreach ($k['item'] as $i) {
                    if ($i['produkId'] === $p['id']) {
                        $toko[$k['tokoId']] = true;
                        $pcs += $i['qty'];
                    }
                }
            }

            return [...$p, 'tokoBulanIni' => count($toko), 'pcsBulanIni' => $pcs, 'terjualBulanIni' => $terjual[$p['id']] ?? 0, 'laku' => $laku[$p['id']] ?? null];
        }, $this->gudang->produk());

        return Inertia::render('Produk/Index', [
            'produk' => $produk,
            'ikonPilihan' => GudangSesi::IKON_PRODUK,
            'bulan' => Siklus::namaBulan($bulan),
        ]);
    }

    public function store(ProdukRequest $request): RedirectResponse
    {
        $p = $this->gudang->simpanProduk(null, $request->validated());

        return to_route('produk.index')->with('toast', "{$p['nama']} ditambahkan.");
    }

    public function update(ProdukRequest $request, int $id): RedirectResponse
    {
        abort_unless($this->gudang->cariProduk($id), 404);
        $p = $this->gudang->simpanProduk($id, $request->validated());

        return to_route('produk.index')->with('toast', "Perubahan {$p['nama']} tersimpan.");
    }

    public function arsip(int $id): RedirectResponse
    {
        $p = $this->gudang->cariProduk($id) ?? abort(404);
        $this->gudang->arsipkanProduk($id, true);

        return to_route('produk.index')->with('toast', "{$p['nama']} diarsipkan.");
    }

    public function pulihkan(int $id): RedirectResponse
    {
        $p = $this->gudang->cariProduk($id) ?? abort(404);
        $this->gudang->arsipkanProduk($id, false);

        return to_route('produk.index')->with('toast', "{$p['nama']} aktif lagi.");
    }
}
