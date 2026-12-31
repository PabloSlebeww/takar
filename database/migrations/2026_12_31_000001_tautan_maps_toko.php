<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Tautan bagikan Google Maps dari HP tidak memuat koordinat, jadi disimpan apa adanya untuk dibuka kurir. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('stores', function (Blueprint $t) {
            $t->string('tautan_maps', 1000)->nullable()->after('lng');
        });
    }

    public function down(): void
    {
        Schema::table('stores', fn (Blueprint $t) => $t->dropColumn('tautan_maps'));
    }
};
