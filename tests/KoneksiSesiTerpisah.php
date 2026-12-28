<?php

namespace Tests;

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Tabel sesi di koneksi database sendiri (SESSION_CONNECTION), terpisah dari koneksi bawaan. */
trait KoneksiSesiTerpisah
{
    private function pakaiKoneksiSesiTerpisah(): void
    {
        config([
            'database.connections.sesi' => ['driver' => 'sqlite', 'database' => ':memory:', 'prefix' => '', 'foreign_key_constraints' => false],
            'session.driver' => 'database',
            'session.connection' => 'sesi',
        ]);
        Schema::connection('sesi')->create('sessions', function (Blueprint $t) {
            $t->string('id')->primary();
            $t->foreignId('user_id')->nullable()->index();
            $t->string('ip_address', 45)->nullable();
            $t->text('user_agent')->nullable();
            $t->longText('payload');
            $t->integer('last_activity')->index();
        });
    }
}
