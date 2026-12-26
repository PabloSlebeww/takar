<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('nama');
            $t->string('nama_pendek')->nullable();
            $t->string('ikon', 40)->default('package');
            $t->unsignedBigInteger('harga_modal')->nullable();
            $t->unsignedBigInteger('harga_setor');
            $t->unsignedBigInteger('harga_jual_saran')->nullable();
            $t->unsignedInteger('masa_simpan_hari')->nullable();
            $t->dateTime('dibuat_at');
            $t->dateTime('diarsipkan_at')->nullable();
            $t->timestamps();
        });

        Schema::create('stores', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('nama');
            $t->string('nama_pemilik')->nullable();
            $t->string('tipe', 20)->default('warung');
            $t->string('area')->nullable();
            $t->string('alamat')->nullable();
            $t->string('no_whatsapp', 20)->default('');
            $t->double('lat')->nullable();
            $t->double('lng')->nullable();
            $t->date('bergabung')->nullable();
            $t->dateTime('diarsipkan_at')->nullable();
            $t->timestamps();
        });

        Schema::create('store_opening_stocks', function (Blueprint $t) {
            $t->id();
            $t->foreignId('store_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->constrained()->restrictOnDelete();
            $t->char('periode', 7);
            $t->unsignedInteger('qty');
            $t->timestamps();
            $t->unique(['store_id', 'product_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_opening_stocks');
        Schema::dropIfExists('stores');
        Schema::dropIfExists('products');
    }
};
