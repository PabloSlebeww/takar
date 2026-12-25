<?php

namespace App\Providers;

use App\Support\GudangSesi;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Tahap frontend: data master disimpan di sesi (lihat GudangSesi).
        $this->app->scoped(GudangSesi::class, fn ($app) => new GudangSesi($app['session.store']));
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);
    }
}
