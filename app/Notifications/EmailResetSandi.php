<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;

/**
 * Email "Buat kata sandi baru Takar" lewat antrean: gangguan penyedia email tidak menjadi halaman galat,
 * dan tautannya dibuat dari APP_URL, bukan dari host permintaan. Isi email diatur di AppServiceProvider.
 */
class EmailResetSandi extends ResetPassword implements ShouldQueue
{
    use Queueable;

    public int $tries = 4;

    /** @var list<int> detik */
    public array $backoff = [10, 60, 300];
}
