<?php

namespace App\Console\Commands;

use App\Support\HapusData;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Hapus foto nota yang tidak dipakai laporan mana pun: unggahan yang ditinggalkan sebelum disimpan,
 * atau sisa hapus akun saat penyimpanan putus. Foto berumur kurang dari sehari dilewati karena
 * mungkin masih menunggu di sesi pemiliknya. Dijalankan harian.
 */
class BersihkanFoto extends Command
{
    protected $signature = 'takar:bersihkan-foto';

    protected $description = 'Hapus foto nota yatim berumur lebih dari sehari';

    public function handle(): int
    {
        $disk = Storage::disk(HapusData::DISK_FOTO);
        $dipakai = DB::table('stock_reports')->whereNotNull('foto_path')->pluck('foto_path')->flip();
        $batas = now()->subDay()->getTimestamp();
        $n = 0;
        foreach ($disk->allFiles() as $berkas) {
            if (! isset($dipakai[$berkas]) && $disk->lastModified($berkas) < $batas && HapusData::hapusBerkas($berkas)) {
                $n++;
            }
        }
        $this->info($n.' foto yatim dihapus.');

        return self::SUCCESS;
    }
}
