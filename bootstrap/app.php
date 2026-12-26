<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            \App\Http\Middleware\HandleInertiaRequests::class,
            \Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets::class,
            \App\Http\Middleware\KonteksLog::class,
        ]);

        // Railway: permintaan datang lewat satu proxy tepi. Dari proxy hanya IP pengunjung (kuota Coba demo, batas masuk)
        // dan skema HTTPS yang dipercaya. Host tidak: header X-Forwarded-Host palsu bisa membelokkan tautan reset kata sandi.
        $middleware->trustProxies(at: '*', headers: \Illuminate\Http\Request::HEADER_X_FORWARDED_FOR | \Illuminate\Http\Request::HEADER_X_FORWARDED_PROTO);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Batas Coba demo terlampaui dari tombol (Inertia): kembali ke layar masuk dengan pesan, bukan halaman galat.
        $exceptions->render(function (\Illuminate\Http\Exceptions\ThrottleRequestsException $e, \Illuminate\Http\Request $request) {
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
        $exceptions->render(function (\Illuminate\Routing\Exceptions\InvalidSignatureException $e, \Illuminate\Http\Request $request) {
            if ($request->routeIs('nota.publik')) {
                return \App\Http\Controllers\NotaPublikController::tidakBerlaku('Tautan nota ini tidak lengkap atau sudah diubah. Minta tautan baru ke pengirim nota.')
                    ->toResponse($request)->setStatusCode(403);
            }
        });
    })->create();
