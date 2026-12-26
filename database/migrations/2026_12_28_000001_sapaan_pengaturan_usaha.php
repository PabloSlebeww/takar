<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pengaturan_usaha', function (Blueprint $t) {
            $t->string('sapaan', 10)->default('ibu')->after('nama');
        });
    }

    public function down(): void
    {
        Schema::table('pengaturan_usaha', fn (Blueprint $t) => $t->dropColumn('sapaan'));
    }
};
