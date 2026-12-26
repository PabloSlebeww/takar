<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pengaturan_usaha', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $t->string('nama')->default('');
            $t->string('usaha')->default('');
            $t->string('wa', 20)->default('');
            $t->unsignedSmallInteger('tempo_hari')->default(7);
            $t->text('pesan_tagihan');
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pengaturan_usaha');
    }
};
