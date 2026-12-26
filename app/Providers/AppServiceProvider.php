<?php

namespace App\Providers;

use App\Support\Gudang;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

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
    }
}
