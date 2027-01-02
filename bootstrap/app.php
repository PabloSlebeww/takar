<?php

use App\Http\Controllers\NotaPublikController;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\HeaderPengaman;
use App\Http\Middleware\IpKlienRailway;
use App\Http\Middleware\KonteksLog;
use App\Http\Middleware\WaktuRuteFoto;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Illuminate\Routing\Exceptions\InvalidSignatureException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Paling awal, sebelum TrustProxies: proxy tepercaya ditentukan dari REMOTE_ADDR. Bila IP diganti sesudahnya,
        // X-Forwarded-Proto tidak lagi dipercaya dan semua tautan serta aset menjadi http.
        $middleware->prepend(IpKlienRailway::class);
        // Global, bukan grup web: pengalihan ke halaman masuk dan halaman galat juga membawa header ini.
        $middleware->append(HeaderPengaman::class);

        $middleware->web(prepend: [WaktuRuteFoto::class], append: [
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
            KonteksLog::class,
        ]);

        // Railway: permintaan datang lewat satu proxy tepi. Dari proxy hanya IP pengunjung (kuota Coba demo, batas masuk)
        // dan skema HTTPS yang dipercaya. Host tidak: header X-Forwarded-Host palsu bisa membelokkan tautan reset kata sandi.
        $middleware->trustProxies(at: '*', headers: Request::HEADER_X_FORWARDED_FOR | Request::HEADER_X_FORWARDED_PROTO);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Tab lain masih membaca foto lebih lama dari batas tunggu kunci sesi: kembali dengan pesan, bukan galat server.
        $exceptions->render(function (LockTimeoutException $e, Request $request) {
            if ($request->routeIs('laporan.*')) {
                return back()->with('toast', 'Masih membaca foto di tab lain. Coba lagi sebentar lagi.');
            }
        });
        // Batas Coba demo terlampaui dari tombol (Inertia): kembali ke layar masuk dengan pesan, bukan halaman galat.
        $exceptions->render(function (ThrottleRequestsException $e, Request $request) {
            if ($request->routeIs('demo.mulai') && $request->header('X-Inertia')) {
                return back()->withErrors(['demo' => 'Sudah banyak demo dibuat dari jaringan ini. Coba lagi dalam satu jam, atau daftar akun.']);
            }
            // Batas AI per menit (baca foto, perintah agen) dari layar: kembali dengan pesan di kolom yang dipakai.
            if ($request->routeIs('laporan.unggah', 'laporan.baca-ulang', 'agen.store') && $request->header('X-Inertia')) {
                $pesan = 'Terlalu banyak permintaan ke AI dalam semenit. Tunggu sebentar lalu coba lagi.';

                return back()->withErrors([$request->routeIs('agen.store') ? 'instruksi' : 'foto' => $pesan])->with('toast', $pesan);
            }
        });
        // Tautan nota yang diubah atau terpotong: halaman Takar yang menjelaskan, bukan galat 403 polos.
        $exceptions->render(function (InvalidSignatureException $e, Request $request) {
            if ($request->routeIs('nota.publik')) {
                return NotaPublikController::tidakBerlaku('Tautan nota ini tidak lengkap atau sudah diubah. Minta tautan baru ke pengirim nota.')
                    ->toResponse($request)->setStatusCode(403);
            }
        });
    })->create();
