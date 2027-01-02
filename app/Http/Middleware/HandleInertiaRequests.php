<?php

namespace App\Http\Middleware;

use App\Support\Gudang;
use App\Support\Ringkasan;
use App\Support\Siklus;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user(),
            ],
            // Kerangka aplikasi (navigasi, badge, notifikasi) dari data akun yang masuk; tamu tidak punya.
            'aplikasi' => fn () => $request->user() ? $this->aplikasi() : null,
            'sapaan' => fn () => $request->user() ? $this->sapaan() : null,
            // Pesan sesudah simpan/ubah/arsip, tampil sebagai toast di atas tengah.
            'flash' => fn () => ['toast' => $request->session()->get('toast')],
        ];
    }

    /**
     * Data kerangka yang dipakai semua layar: pemilik, tanggal, badge navigasi, notifikasi.
     */
    /** @return array{jenis: string, panggil: string} */
    private function sapaan(): array
    {
        $p = app(Gudang::class)->pengaturan();

        return ['jenis' => $p['sapaan'], 'panggil' => Ringkasan::panggil($p)];
    }

    private function aplikasi(): array
    {
        $gudang = app(Gudang::class);
        $ringkasan = app(Ringkasan::class);
        $hari = CarbonImmutable::parse($gudang->sekarang())->locale('id');
        $k = $ringkasan->kerangka();
        $p = $gudang->pengaturan();
        $kata = array_values(array_filter(preg_split('/\s+/', trim($p['nama']))));
        // "Bu Rina" berinisial R, bukan BR.
        if (count($kata) > 1 && in_array(mb_strtolower(rtrim($kata[0], '.')), ['bu', 'ibu', 'pak', 'bapak'], true)) {
            array_shift($kata);
        }

        return [
            'pemilik' => [
                'nama' => $p['nama'],
                'inisial' => mb_strtoupper(implode('', array_map(fn ($k) => mb_substr($k, 0, 1), array_slice($kata, 0, 2))) ?: 'T'),
                'usaha' => $p['usaha'],
                'peran' => 'Pemilik',
            ],
            'hariIni' => [
                'iso' => $hari->toDateString(),
                'tanggal' => $hari->day,
                'hari' => $hari->dayName,
                'bulan' => $hari->isoFormat('MMM YYYY'),
                'namaBulan' => Siklus::namaBulan($hari->format('Y-m')),
                'jam' => (int) $hari->format('G'),
            ],
            // Bulan tagihan yang sedang dikerjakan (bulan lalu sampai urusannya selesai), untuk perintah agen siap pakai.
            'periodeAktif' => ['kode' => $aktif = $gudang->periodeAktif(), 'nama' => Siklus::namaBulan($aktif)],
            'badge' => $k['badge'],
            'notifikasi' => $k['notifikasi'],
            // Daftar toko untuk palet perintah (semua layar). Status = laporan sisa + tagihan bulan berjalan.
            'toko' => array_map(fn ($t) => [
                'id' => $t['id'],
                'nama' => $t['nama'],
                'area' => $t['area'],
                'status' => $k['status'][$t['id']] ?? 'kosong',
            ], $gudang->toko(false)),
        ];
    }
}
