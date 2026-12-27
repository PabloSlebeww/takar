<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Akun demo ("Coba demo") dihapus setelah 7 hari.
Schedule::command('takar:bersihkan-demo')->dailyAt('03:00');

// Foto nota yang tidak dipakai laporan mana pun (unggahan ditinggalkan, sisa hapus akun) dan berumur lebih dari sehari.
Schedule::command('takar:bersihkan-foto')->dailyAt('03:30');

// Cadangan database ke disk cadangan (R2 di production); 14 berkas terbaru disimpan. Lihat docs/PEMULIHAN.md.
Schedule::command('takar:cadangkan')->dailyAt('02:00');
