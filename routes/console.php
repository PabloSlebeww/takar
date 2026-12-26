<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Akun demo ("Coba demo") dihapus setelah 7 hari.
Schedule::command('takar:bersihkan-demo')->dailyAt('03:00');
