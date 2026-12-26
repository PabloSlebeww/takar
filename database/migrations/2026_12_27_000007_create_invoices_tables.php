<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invoices', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('store_id')->constrained()->restrictOnDelete();
            $t->foreignId('agent_task_id')->nullable()->constrained()->nullOnDelete();
            $t->string('kode', 20);
            $t->char('periode', 7);
            $t->string('status', 10);
            $t->unsignedInteger('pcs');
            $t->unsignedBigInteger('total');
            $t->dateTime('dibuat_at');
            $t->dateTime('diputuskan_at')->nullable();
            $t->text('alasan_tolak')->nullable();
            $t->dateTime('dikirim_at')->nullable();
            $t->dateTime('lunas_at')->nullable();
            $t->timestamps();
            $t->unique(['store_id', 'periode']);
            $t->unique(['user_id', 'kode']);
            $t->index(['periode', 'status']);
        });

        Schema::create('invoice_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('invoice_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->constrained()->restrictOnDelete();
            $t->unsignedSmallInteger('urutan');
            $t->unsignedInteger('stok_awal');
            $t->unsignedInteger('qty_kirim');
            $t->unsignedInteger('qty_sisa');
            $t->unsignedInteger('qty_retur');
            $t->unsignedInteger('qty_terjual');
            $t->unsignedBigInteger('harga_setor');
            $t->unsignedBigInteger('harga_modal')->nullable();
            $t->unsignedBigInteger('subtotal');
            $t->unique(['invoice_id', 'product_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('invoice_items');
        Schema::dropIfExists('invoices');
    }
};
