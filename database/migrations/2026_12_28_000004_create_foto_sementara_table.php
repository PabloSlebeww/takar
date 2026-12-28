<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Foto nota yang sudah diunggah tapi belum disimpan ke laporan (dulu di sesi). Satu baris per akun dan toko,
     * jadi permintaan lain yang menulis ulang sesi tidak bisa menghapusnya.
     */
    public function up(): void
    {
        Schema::create('foto_sementara', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('store_id')->constrained()->cascadeOnDelete();
            $t->json('isi');
            $t->timestamps();
            $t->unique(['user_id', 'store_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('foto_sementara');
    }
};
