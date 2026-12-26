<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pengaturan_usaha', function (Blueprint $t) {
            $t->timestamp('orientasi_selesai_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('pengaturan_usaha', fn (Blueprint $t) => $t->dropColumn('orientasi_selesai_at'));
    }
};
