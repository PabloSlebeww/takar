<?php

namespace App\Http\Middleware;

use App\Support\Gudang;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Akun baru (bukan demo) yang belum menyelesaikan orientasi diarahkan ke /mulai. */
class PerluOrientasi
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user && ! $user->is_demo && ! app(Gudang::class)->orientasiSelesai()) {
            return redirect()->route('orientasi.index');
        }

        return $next($request);
    }
}
