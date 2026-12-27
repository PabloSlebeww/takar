<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Support\HapusData;
use Illuminate\Console\Command;

/** Hapus akun demo yang dibuat lebih dari 7 hari lalu, beserta data dan foto notanya. Dijalankan harian. */
class BersihkanDemo extends Command
{
    protected $signature = 'takar:bersihkan-demo';

    protected $description = 'Hapus akun demo berumur lebih dari 7 hari';

    public function handle(): int
    {
        $n = 0;
        User::where('is_demo', true)->where('created_at', '<', now()->subDays(7))->each(function (User $u) use (&$n) {
            $foto = HapusData::data($u);
            $u->delete();
            HapusData::hapusSemua($foto);
            $n++;
        });
        $this->info($n.' akun demo dihapus.');

        return self::SUCCESS;
    }
}
