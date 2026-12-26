<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shipments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('store_id')->constrained()->restrictOnDelete();
            $t->string('kode', 20);
            $t->date('tanggal');
            $t->char('periode', 7);
            $t->string('status', 10);
            $t->timestamps();
            $t->unique(['user_id', 'kode']);
            $t->index(['store_id', 'periode']);
        });

        Schema::create('shipment_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('shipment_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->constrained()->restrictOnDelete();
            $t->unsignedSmallInteger('urutan');
            $t->unsignedInteger('qty_kirim');
            $t->unique(['shipment_id', 'product_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shipment_items');
        Schema::dropIfExists('shipments');
    }
};
