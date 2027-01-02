<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Di balik proxy tepi Railway, IP pengunjung dikirim lewat X-Real-IP, bukan X-Forwarded-For (yang tidak diisi Railway).
 * Tanpa ini, IP terbaca sebagai alamat proxy internal yang berganti-ganti, sehingga batas masuk dan kuota Coba demo
 * (yang dikunci per IP) menjadi longgar dan bisa terbagi antarpengunjung. Railway menimpa X-Real-IP yang dikirim klien,
 * jadi nilai ini tepercaya; X-Forwarded-For yang ada justru dari klien (Railway tidak mengirimnya) dan dibuang.
 */
class IpKlienRailway
{
    public function handle(Request $request, Closure $next): Response
    {
        $ip = $request->headers->get('X-Real-IP');
        if ($ip !== null && filter_var($ip, FILTER_VALIDATE_IP) !== false) {
            $request->server->set('REMOTE_ADDR', $ip);
            $request->headers->remove('X-Forwarded-For');
        }

        return $next($request);
    }
}
