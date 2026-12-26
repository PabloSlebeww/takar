<?php

namespace App\Support;

use RuntimeException;

/** Batas pemakaian AI harian akun sudah habis (config takar.llm.kuota_harian). */
final class KuotaAiHabis extends RuntimeException
{
    public function __construct()
    {
        parent::__construct('Batas pemakaian AI hari ini sudah habis. Coba lagi besok.');
    }
}
