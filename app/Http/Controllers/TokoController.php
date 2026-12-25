<?php

namespace App\Http\Controllers;

use App\Http\Requests\TokoRequest;
use App\Support\GudangSesi;
use App\Support\Ringkasan;
use App\Support\Siklus;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

/** Toko mitra (layar 4 PRD, DESIGN.md §6.4). Toko tidak dihapus permanen, hanya berhenti dititipi. */
class TokoController extends Controller
{
    public function __construct(private readonly GudangSesi $gudang) {}

    public function index(): Response
    {
        $status = app(Ringkasan::class)->kerangka()['status'];
        $terakhir = [];
        foreach ($this->gudang->kiriman() as $k) {
            if ($k['status'] === 'dikirim' && ! isset($terakhir[$k['tokoId']])) {
                $terakhir[$k['tokoId']] = ['tanggal' => $k['tanggal'], 'pcs' => array_sum(array_column($k['item'], 'qty'))];
            }
        }

        $toko = array_map(fn (array $t) => [
            ...$t,
            // Status laporan sisa bulan berjalan; toko baru belum punya kiriman yang perlu dilaporkan.
            'statusLaporan' => match ($status[$t['id']] ?? 'kosong') {
                'kosong' => 'baru',
                'data_kurang' => 'belum_lapor',
                'ok', 'kirim', 'lunas', 'tolak' => 'siap',
                default => $status[$t['id']],
            },
            'kirimanTerakhir' => $terakhir[$t['id']] ?? null,
        ], $this->gudang->toko());

        return Inertia::render('Toko/Index', [
            'toko' => $toko,
            'bulan' => Siklus::namaBulan($this->gudang->periodeBerjalan()),
            'periode' => $this->gudang->periodeBerjalan(),
            'jumlahProduk' => count($this->gudang->produk(false)),
        ]);
    }

    public function store(TokoRequest $request): RedirectResponse
    {
        $t = $this->gudang->simpanToko(null, $request->validated());

        return to_route('toko.index')->with('toast', "{$t['nama']} ditambahkan.");
    }

    public function update(TokoRequest $request, int $id): RedirectResponse
    {
        abort_unless($this->gudang->cariToko($id), 404);
        $t = $this->gudang->simpanToko($id, $request->validated());

        return to_route('toko.index')->with('toast', "Perubahan {$t['nama']} tersimpan.");
    }

    public function arsip(int $id): RedirectResponse
    {
        $t = $this->gudang->cariToko($id) ?? abort(404);
        $this->gudang->arsipkanToko($id, true);

        return to_route('toko.index')->with('toast', "{$t['nama']} tidak dititipi lagi.");
    }

    public function pulihkan(int $id): RedirectResponse
    {
        $t = $this->gudang->cariToko($id) ?? abort(404);
        $this->gudang->arsipkanToko($id, false);

        return to_route('toko.index')->with('toast', "{$t['nama']} aktif lagi.");
    }
}
