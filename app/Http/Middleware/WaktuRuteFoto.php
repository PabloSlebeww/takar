<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Batas waktu PHP web di production 30 detik (wall clock di FrankenPHP). Rute foto bisa menunggu kunci sesi
 * (45 detik, routes/web.php) lalu membaca foto lewat AI (sampai 30 detik), jadi diberi 120 detik.
 * Dipasang sebelum StartSession, tempat kunci sesi ditunggu.
 */
class WaktuRuteFoto
{
    public const DETIK = 120;

    public function handle(Request $request, Closure $next): Response
    {
        if ($request->routeIs('laporan.unggah', 'laporan.baca-ulang', 'laporan.simpan')) {
            set_time_limit(self::DETIK);
        }

        return $next($request);
    }
}
