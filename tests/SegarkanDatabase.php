<?php

namespace Tests;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\RefreshDatabaseState;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * RefreshDatabase yang juga mengosongkan tabel di MySQL sebelum tiap tes. Rollback InnoDB tidak
 * mengembalikan auto-increment, sedangkan tes data contoh memakai id tetap (produk 1, toko 16 baru).
 */
trait SegarkanDatabase
{
    use RefreshDatabase {
        refreshTestDatabase as protected refreshTestDatabaseBawaan;
    }

    protected function refreshTestDatabase(): void
    {
        if (RefreshDatabaseState::$migrated && DB::connection()->getDriverName() === 'mysql') {
            Schema::disableForeignKeyConstraints();
            foreach (DB::select('SHOW TABLES') as $baris) {
                $tabel = array_values((array) $baris)[0];
                if ($tabel !== 'migrations') {
                    DB::statement("TRUNCATE TABLE `{$tabel}`");
                }
            }
            Schema::enableForeignKeyConstraints();
        }
        $this->refreshTestDatabaseBawaan();
    }
}
