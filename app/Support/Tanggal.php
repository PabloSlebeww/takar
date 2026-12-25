<?php

namespace App\Support;

use Carbon\CarbonImmutable;

/** Tanggal untuk teks yang dibuat PHP (pesan WA, toast): "28 Des 2026", "Senin, 28 Desember 2026". */
final class Tanggal
{
    private const PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

    public static function sedang(?string $tanggal): string
    {
        if (! $tanggal) {
            return '';
        }
        $t = CarbonImmutable::parse($tanggal);

        return $t->day.' '.self::PENDEK[$t->month - 1].' '.$t->year;
    }
}
