<?php

namespace App\Agent;

use RuntimeException;

/** Perintah baru ditolak: agen masih mengerjakan tugas lain milik akun yang sama. */
final class TugasBerjalan extends RuntimeException
{
    public function __construct(public readonly int $nomor)
    {
        parent::__construct("Agen masih mengerjakan tugas #{$nomor}. Tunggu sampai selesai.");
    }
}
