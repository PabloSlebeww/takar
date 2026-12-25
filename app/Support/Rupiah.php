<?php

namespace App\Support;

final class Rupiah
{
    public static function tulis(int $nilai): string
    {
        return 'Rp '.number_format($nilai, 0, ',', '.');
    }
}
