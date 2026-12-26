<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Context;
use Symfony\Component\HttpFoundation\Response;

/** Setiap baris log (termasuk galat 500) memuat id akun yang sedang masuk; tidak ada data pribadi atau isi permintaan. */
class KonteksLog
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($id = $request->user()?->getAuthIdentifier()) {
            Context::add('user_id', $id);
        }

        return $next($request);
    }
}
