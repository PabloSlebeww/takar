<?php

use App\Http\Controllers\AgenController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DemoController;
use App\Http\Controllers\KirimanController;
use App\Http\Controllers\LaporanController;
use App\Http\Controllers\NotaPublikController;
use App\Http\Controllers\OrientasiController;
use App\Http\Controllers\PengaturanController;
use App\Http\Controllers\PersetujuanController;
use App\Http\Controllers\ProdukController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\RekomendasiController;
use App\Http\Controllers\RiwayatController;
use App\Http\Controllers\TagihanController;
use App\Http\Controllers\TokoController;
use App\Http\Middleware\PerluOrientasi;
use Illuminate\Support\Facades\Route;

// Halaman utama Takar adalah Beranda.
Route::redirect('/', '/beranda');

// Nota tagihan untuk toko: tautan bertanda tangan di pesan WhatsApp, tanpa login.
Route::get('/n/{invoice}', [NotaPublikController::class, 'show'])->whereNumber('invoice')->middleware('signed:relative')->name('nota.publik');

// Coba demo: akun demo sendiri per pengunjung (10 per jam per IP), dan mulai ulang datanya.
Route::post('/demo', [DemoController::class, 'mulai'])->middleware(['guest', 'throttle:10,60,demo'])->name('demo.mulai');
Route::post('/demo/ulang', [DemoController::class, 'ulang'])->middleware(['auth', 'throttle:20,60,demo-ulang'])->name('demo.ulang');

// Orientasi akun baru: usaha, produk pertama, toko pertama, selesai.
Route::middleware('auth')->prefix('mulai')->name('orientasi.')->controller(OrientasiController::class)->group(function () {
    Route::get('/', 'index')->name('index');
    Route::post('/usaha', 'usaha')->name('usaha');
    Route::post('/produk', 'produk')->name('produk');
    Route::post('/toko', 'toko')->name('toko');
    Route::post('/selesai', 'selesai')->name('selesai');
});

// Semua layar Takar butuh login dan orientasi yang selesai. Data usaha per akun di database (Gudang).
// Nama route `dashboard` dipertahankan karena dipakai alur login Breeze dan test-nya.
Route::middleware(['auth', PerluOrientasi::class, 'verified'])->group(function () {
    Route::get('/beranda', DashboardController::class)->name('dashboard');

    // Data master (PRD F0), disimpan lewat Gudang.
    Route::controller(ProdukController::class)->prefix('produk')->name('produk.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::post('/', 'store')->name('store');
        Route::put('/{id}', 'update')->whereNumber('id')->name('update');
        Route::post('/{id}/arsip', 'arsip')->whereNumber('id')->name('arsip');
        Route::post('/{id}/pulihkan', 'pulihkan')->whereNumber('id')->name('pulihkan');
    });

    Route::controller(TokoController::class)->prefix('toko')->name('toko.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::post('/', 'store')->name('store');
        Route::put('/{id}', 'update')->whereNumber('id')->name('update');
        Route::post('/{id}/arsip', 'arsip')->whereNumber('id')->name('arsip');
        Route::post('/{id}/pulihkan', 'pulihkan')->whereNumber('id')->name('pulihkan');
    });

    // Kiriman berikutnya (PRD F3) didaftarkan sebelum /kiriman/{id} supaya tidak tertangkap pola id.
    Route::controller(RekomendasiController::class)->prefix('kiriman/berikutnya')->name('rekomendasi.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::post('/', 'draf')->name('draf');
    });

    Route::controller(KirimanController::class)->prefix('kiriman')->name('kiriman.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::get('/baru', 'create')->name('create');
        Route::post('/', 'store')->name('store');
        Route::get('/{id}/ubah', 'edit')->whereNumber('id')->name('edit');
        Route::put('/{id}', 'update')->whereNumber('id')->name('update');
        Route::post('/{id}/kirim', 'kirim')->whereNumber('id')->name('kirim');
        Route::delete('/{id}', 'destroy')->whereNumber('id')->name('destroy');
    });

    // Siklus tagihan (PRD F1, F2).
    // Rute foto dikunci per sesi (block): dua tab pada toko yang sama diantrekan. Data foto yang belum disimpan ada di
    // tabel foto_sementara per akun dan toko; perangkat lain yang mengganti fotonya ditangkap lewat nama berkas.
    // Kunci 45 detik > batas waktu AI (30 detik) + unggah/simpan berkas; yang menunggu juga sampai 45 detik.
    Route::controller(LaporanController::class)->prefix('laporan')->name('laporan.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::get('/foto/{berkas}', 'berkas')->where('berkas', '[A-Za-z0-9_.-]+')->name('berkas');
        Route::get('/{toko}', 'isi')->whereNumber('toko')->name('isi');
        Route::post('/{toko}', 'simpan')->whereNumber('toko')->block(45, 45)->name('simpan');
        Route::post('/{toko}/foto', 'unggah')->whereNumber('toko')->middleware('throttle:ai')->block(45, 45)->name('unggah');
        Route::get('/{toko}/foto', 'foto')->whereNumber('toko')->name('foto');
        Route::post('/{toko}/foto/baca-ulang', 'bacaUlang')->whereNumber('toko')->middleware('throttle:ai')->block(45, 45)->name('baca-ulang');
    });

    Route::controller(PersetujuanController::class)->prefix('persetujuan')->name('persetujuan.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::post('/setujui', 'setujui')->name('setujui');
        Route::post('/{toko}/tolak', 'tolak')->whereNumber('toko')->name('tolak');
        Route::post('/{toko}/batal', 'batal')->whereNumber('toko')->name('batal');
    });

    Route::controller(TagihanController::class)->prefix('tagihan')->name('tagihan.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::post('/{invoice}/terkirim', 'terkirim')->whereNumber('invoice')->name('terkirim');
        Route::post('/{toko}/{periode}/lunas', 'lunas')->whereNumber('toko')->name('lunas');
        Route::post('/{toko}/{periode}/batal-lunas', 'batalLunas')->whereNumber('toko')->name('batal-lunas');
    });

    Route::controller(AgenController::class)->prefix('agen')->name('agen.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::post('/', 'store')->middleware('throttle:ai')->name('store');
        Route::get('/{id}', 'show')->whereNumber('id')->name('show');
    });

    Route::get('/riwayat', RiwayatController::class)->name('riwayat.index');
    Route::get('/pengaturan', [PengaturanController::class, 'edit'])->name('pengaturan.edit');
    Route::put('/pengaturan', [PengaturanController::class, 'update'])->name('pengaturan.update');
    Route::get('/akun', [ProfileController::class, 'edit'])->name('akun.edit');
    Route::patch('/akun', [ProfileController::class, 'update'])->name('akun.update');
});

// Hapus akun cukup login: akun yang belum selesai orientasi atau belum verifikasi email juga bisa dihapus.
Route::delete('/akun', [ProfileController::class, 'destroy'])->middleware('auth')->name('akun.destroy');

// Alamat halaman profil bawaan Breeze yang lama.
Route::redirect('/profile', '/akun');

require __DIR__.'/auth.php';
