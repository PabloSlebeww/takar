<?php

namespace App\Support;

/** Nomor WhatsApp disimpan dalam format 62… (spesifikasi skema), apa pun cara pemilik menulisnya. */
final class NomorWa
{
    public static function rapikan(string $nomor): string
    {
        $angka = preg_replace('/\D+/', '', $nomor) ?? '';

        return match (true) {
            str_starts_with($angka, '62') => $angka,
            str_starts_with($angka, '0') => '62'.substr($angka, 1),
            str_starts_with($angka, '8') => '62'.$angka,
            default => $angka,
        };
    }
}
