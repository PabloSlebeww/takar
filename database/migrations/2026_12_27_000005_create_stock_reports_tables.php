<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_reports', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('store_id')->constrained()->restrictOnDelete();
            $t->char('periode', 7);
            $t->string('sumber', 10);
            $t->string('foto_path')->nullable();
            $t->longText('bacaan')->nullable();
            $t->dateTime('dikonfirmasi_at')->nullable();
            $t->timestamps();
            $t->unique(['store_id', 'periode']);
        });

        Schema::create('stock_report_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('stock_report_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->constrained()->restrictOnDelete();
            $t->unsignedInteger('qty_sisa');
            $t->unsignedInteger('qty_retur');
            $t->unique(['stock_report_id', 'product_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_report_items');
        Schema::dropIfExists('stock_reports');
    }
};
