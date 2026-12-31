<?php

namespace App\Http\Controllers;

use App\Http\Requests\KirimanRequest;
use App\Support\Gudang;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Kiriman titipan (layar 5 PRD).
 * Draf bisa diubah dan dihapus. Kiriman yang sudah dikirim hanya bisa dilihat dan dicetak,
 * karena jumlahnya sudah jadi dasar hitungan tagihan (aturan ini perlu dikonfirmasi, PRD belum mengatur).
 */
class KirimanController extends Controller
{
    public function __construct(private readonly Gudang $gudang) {}

    public function index(): Response
    {
        $toko = array_column($this->gudang->toko(), null, 'id');
        $produk = array_column($this->gudang->produk(), null, 'id');

        return Inertia::render('Kiriman/Index', [
            'kiriman' => array_map(fn ($k) => $this->bentuk($k, $toko, $produk), $this->gudang->kiriman()),
            'produk' => array_values(array_map(fn ($p) => $this->produkRingkas($p), $produk)),
            'siap' => ['toko' => count($this->gudang->toko(false)), 'produk' => count($this->gudang->produk(false))],
            'bulanIni' => $this->gudang->bulanKalender(),
        ]);
    }

    /** ?toko=id memilih toko lebih dulu; ?salin=id menyalin isi kiriman lain sebagai draf baru. */
    public function create(Request $request): Response
    {
        $awal = null;
        if ($salin = $this->gudang->cariKiriman((int) $request->query('salin'))) {
            $awal = ['tokoId' => $salin['tokoId'], 'item' => $salin['item']];
        } elseif ($request->integer('toko')) {
            $awal = ['tokoId' => $request->integer('toko'), 'item' => []];
        }

        return $this->form(null, $awal);
    }

    public function edit(int $id): Response|RedirectResponse
    {
        $k = $this->gudang->cariKiriman($id) ?? abort(404);
        if ($k['status'] !== 'draf') {
            return to_route('kiriman.index')->with('toast', 'Kiriman yang sudah dikirim tidak bisa diubah.');
        }

        return $this->form($k);
    }

    public function store(KirimanRequest $request): RedirectResponse
    {
        $k = $this->gudang->simpanKiriman(null, $request->validated());

        return to_route('kiriman.index', ['lihat' => $k['id']])->with('toast', $this->pesanSimpan($k));
    }

    public function update(KirimanRequest $request, int $id): RedirectResponse
    {
        $lama = $this->gudang->cariKiriman($id) ?? abort(404);
        abort_if($lama['status'] !== 'draf', 409, 'Kiriman yang sudah dikirim tidak bisa diubah.');
        $k = $this->gudang->simpanKiriman($id, $request->validated());

        return to_route('kiriman.index', ['lihat' => $k['id']])->with('toast', $this->pesanSimpan($k));
    }

    /** Tandai draf sebagai dikirim, dari lembar detail. */
    public function kirim(int $id): RedirectResponse
    {
        $k = $this->gudang->cariKiriman($id) ?? abort(404);
        abort_if($k['status'] !== 'draf', 409);
        if ($k['tanggal'] > $this->gudang->hariIni()) {
            return to_route('kiriman.index')->withErrors(['tanggal' => 'Tanggal kirim draf ini belum terjadi. Ubah tanggalnya dulu.']);
        }
        $this->gudang->simpanKiriman($id, [...$k, 'status' => 'dikirim']);

        return to_route('kiriman.index')->with('toast', 'Kiriman ditandai dikirim.');
    }

    public function destroy(int $id): RedirectResponse
    {
        $k = $this->gudang->cariKiriman($id) ?? abort(404);
        abort_if($k['status'] !== 'draf', 409, 'Kiriman yang sudah dikirim tidak bisa dihapus.');
        $this->gudang->hapusKiriman($id);

        return to_route('kiriman.index')->with('toast', 'Draf kiriman dihapus.');
    }

    // ─── Bantuan ───────────────────────────────────────────────────────

    private function form(?array $k, ?array $awal = null): Response
    {
        $hariIni = $this->gudang->hariIni();
        $produk = array_values(array_filter(
            $this->gudang->produk(),
            fn ($p) => $p['diarsipkan'] === null || ($k && in_array($p['id'], array_column($k['item'], 'produkId'), true)),
        ));

        // Kiriman terakhir yang sudah dikirim per toko, untuk tombol "Samakan dengan kiriman terakhir".
        $terakhir = [];
        foreach ($this->gudang->kiriman() as $x) {
            if ($x['status'] === 'dikirim' && ! isset($terakhir[$x['tokoId']]) && $x['id'] !== ($k['id'] ?? null)) {
                $terakhir[$x['tokoId']] = ['tanggal' => $x['tanggal'], 'item' => $x['item']];
            }
        }

        return Inertia::render('Kiriman/Form', [
            'kiriman' => $k,
            'toko' => array_map(fn ($t) => array_intersect_key($t, array_flip(['id', 'nama', 'area', 'alamat'])), $this->gudang->toko(false)),
            'produk' => array_map(fn ($p) => $this->produkRingkas($p), $produk),
            'terakhir' => (object) $terakhir,
            'tanggalAwal' => $hariIni,
            'awal' => $awal,
        ]);
    }

    private function produkRingkas(array $p): array
    {
        return array_intersect_key($p, array_flip(['id', 'nama', 'namaPendek', 'ikon', 'hargaSetor', 'diarsipkan']));
    }

    private function bentuk(array $k, array $toko, array $produk): array
    {
        $t = $toko[$k['tokoId']] ?? null;

        return [
            ...$k,
            'periode' => substr($k['tanggal'], 0, 7),
            'toko' => $t ? array_intersect_key($t, array_flip(['id', 'nama', 'area', 'alamat', 'lat', 'lng', 'tautanMaps', 'diarsipkan'])) : null,
            'totalPcs' => array_sum(array_column($k['item'], 'qty')),
            'nilai' => array_sum(array_map(fn ($i) => $i['qty'] * ($produk[$i['produkId']]['hargaSetor'] ?? 0), $k['item'])),
        ];
    }

    private function pesanSimpan(array $k): string
    {
        $toko = $this->gudang->cariToko($k['tokoId'])['nama'] ?? 'toko';
        $pcs = array_sum(array_column($k['item'], 'qty'));

        return $k['status'] === 'draf' ? "Draf kiriman ke {$toko} tersimpan." : "Kiriman {$pcs} pcs ke {$toko} tercatat.";
    }
}
