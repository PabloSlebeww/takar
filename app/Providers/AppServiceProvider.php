<?php

namespace App\Providers;

use App\Support\Gudang;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;
use Symfony\Component\Mailer\Bridge\Brevo\Transport\BrevoTransportFactory;
use Symfony\Component\Mailer\Transport\Dsn;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Data usaha milik akun yang sedang masuk (lihat Gudang).
        // Data akun yang sedang masuk; cache per permintaan (lihat Gudang::akunMasuk).
        $this->app->singleton(Gudang::class, fn () => Gudang::akunMasuk());
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);

        // Panggilan AI (baca foto, perintah agen): 10 per menit per akun, terpisah dari batas email dan daftar.
        RateLimiter::for('ai', fn (Request $r) => Limit::perMinute(10)->by('ai|'.($r->user()?->id ?? $r->ip())));

        Mail::extend('brevo', fn () => (new BrevoTransportFactory)->create(new Dsn('brevo+api', 'default', (string) config('services.brevo.key'))));

        // Email akun berbahasa Indonesia.
        VerifyEmail::toMailUsing(fn (object $u, string $url) => (new MailMessage)
            ->subject('Pastikan email akun Takar')
            ->greeting('Halo '.$u->name.',')
            ->line('Ketuk tombol di bawah untuk memastikan email ini milik akun Takar Anda.')
            ->action('Pastikan email', $url)
            ->line('Bila Anda tidak mendaftar di Takar, abaikan email ini.')
            ->salutation('Salam, Takar'));
        ResetPassword::toMailUsing(fn (object $u, string $token) => (new MailMessage)
            ->subject('Buat kata sandi baru Takar')
            ->greeting('Halo '.$u->name.',')
            ->line('Ada permintaan membuat kata sandi baru untuk akun ini.')
            ->action('Buat kata sandi baru', route('password.reset', ['token' => $token, 'email' => $u->getEmailForPasswordReset()]))
            ->line('Tautan berlaku '.config('auth.passwords.users.expire').' menit. Bila Anda tidak memintanya, abaikan email ini; kata sandi lama tetap berlaku.')
            ->salutation('Salam, Takar'));
    }
}
