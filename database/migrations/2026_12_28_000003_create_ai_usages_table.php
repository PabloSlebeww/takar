<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Pemakaian AI per akun per hari (Asia/Jakarta): satu baca foto atau satu tugas agen = 1. */
    public function up(): void
    {
        Schema::create('ai_usages', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->date('tanggal');
            $t->unsignedInteger('jumlah')->default(0);
            $t->timestamps();
            $t->unique(['user_id', 'tanggal']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_usages');
    }
};
