<?php

namespace App\Http\Controllers;

use App\Http\Requests\TokoRequest;
use App\Support\GudangSesi;
use App\Support\Performa;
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
        $kirimanToko = [];
        foreach ($this->gudang->kiriman() as $k) {
            $pcs = array_sum(array_column($k['item'], 'qty'));
            if ($k['status'] === 'dikirim' && ! isset($terakhir[$k['tokoId']])) {
                $terakhir[$k['tokoId']] = ['tanggal' => $k['tanggal'], 'pcs' => $pcs];
            }
            if (count($kirimanToko[$k['tokoId']] ?? []) < 3) {
                $kirimanToko[$k['tokoId']][] = ['id' => $k['id'], 'kode' => $k['kode'], 'tanggal' => $k['tanggal'], 'pcs' => $pcs, 'status' => $k['status']];
            }
        }
        $d = $this->gudang->semua();
        $laku = Performa::toko($d, Performa::rekap($d, $this->gudang->periodeBerjalan()));
        $bayar = Performa::bayar($d, $this->gudang->hariIni());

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
            'kirimanDaftar' => $kirimanToko[$t['id']] ?? [],
            'laku' => $laku[$t['id']] ?? null,
            'bayar' => $bayar[$t['id']] ?? null,
            'bisaSaldoAwal' => GudangSesi::bisaSaldoAwal($d, $t['id']),
        ], $this->gudang->toko());

        return Inertia::render('Toko/Index', [
            'toko' => $toko,
            'bulan' => Siklus::namaBulan($this->gudang->periodeBerjalan()),
            'periode' => $this->gudang->periodeBerjalan(),
            'jumlahProduk' => count($this->gudang->produk(false)),
            'tipeToko' => GudangSesi::TIPE_TOKO,
            // Pilihan produk untuk titipan awal toko baru.
            'produk' => array_map(fn ($p) => ['id' => $p['id'], 'nama' => $p['nama'], 'namaPendek' => $p['namaPendek'], 'ikon' => $p['ikon']], $this->gudang->produk(false)),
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
