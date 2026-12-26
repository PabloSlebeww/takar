<?php

namespace App\Http\Controllers;

use App\Support\Gudang;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Riwayat / audit log (layar 13 PRD, DESIGN.md §6.13): siapa melakukan apa, kapan.
 * Hanya ditambah, tidak pernah diubah. Tahap frontend: dari Gudang; nanti tabel audit_logs.
 */
class RiwayatController extends Controller
{
    public function __invoke(Gudang $gudang): Response
    {
        return Inertia::render('Riwayat/Index', [
            'riwayat' => $gudang->riwayat(),
            'hariIni' => $gudang->hariIni(),
            'pemilik' => $gudang->pengaturan()['nama'],
        ]);
    }
}
