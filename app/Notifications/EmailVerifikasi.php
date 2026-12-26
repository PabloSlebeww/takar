<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;

/**
 * Email "Pastikan email akun Takar" lewat antrean: gangguan penyedia email tidak menggagalkan pendaftaran,
 * dan tautannya dibuat dari APP_URL, bukan dari host permintaan. Isi email diatur di AppServiceProvider.
 */
class EmailVerifikasi extends VerifyEmail implements ShouldQueue
{
    use Queueable;

    /** Worker berjalan --tries=1; email punya percobaan ulang sendiri. */
    public int $tries = 4;

    /** @var list<int> detik */
    public array $backoff = [10, 60, 300];
}
