<?php

namespace App\Console\Commands;

use App\Support\FotoSementara;
use App\Support\HapusData;
use Illuminate\Console\Command;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Hapus foto nota yang tidak dipakai laporan mana pun: unggahan yang ditinggalkan sebelum disimpan,
 * atau sisa hapus akun saat penyimpanan putus. Foto berumur kurang dari sehari dan foto unggahan yang belum
 * disimpan (foto_sementara) dilewati. Dijalankan harian.
 */
class BersihkanFoto extends Command
{
    protected $signature = 'takar:bersihkan-foto';

    protected $description = 'Hapus foto nota yatim berumur lebih dari sehari';

    /** Batas calon hapus per malam. Lebih dari ini berarti ada yang salah (database tertukar, data hilang), bukan unggahan yang ditinggalkan. */
    public const BATAS = 50;

    public function handle(): int
    {
        $disk = Storage::disk(HapusData::DISK_FOTO);
        FotoSementara::sapuLama();
        // Unggahan dibaca sebelum laporan: simpan yang terjadi di antara dua bacaan ini tetap tertangkap di salah satunya.
        $sementara = array_flip(FotoSementara::berkasSemua());
        $dipakai = DB::table('stock_reports')->whereNotNull('foto_path')->pluck('foto_path')->flip();
        $berkas = $disk->allFiles();
        // Cadangan hanya berisi database, bukan foto: foto yang terhapus karena database kosong tidak bisa dikembalikan.
        if ($dipakai->isEmpty() && $berkas !== []) {
            $this->warn('Dilewati: tidak ada laporan yang memakai foto, padahal penyimpanan berisi '.count($berkas).' foto. Periksa database dulu.');

            return self::SUCCESS;
        }
        $batas = now()->subDay()->getTimestamp();
        // Unggahan yang belum disimpan (barisnya belum berumur sehari) juga dipakai, meski berkasnya sudah lama (baca ulang).
        $calon = array_values(array_filter($berkas, fn ($b) => ! isset($dipakai[$b]) && ! isset($sementara[$b]) && self::umur($disk, $b) < $batas));
        if (count($calon) > self::BATAS) {
            $this->warn('Dilewati: '.count($calon).' foto yatim melebihi batas '.self::BATAS.' per malam. Periksa database dulu.');

            return self::SUCCESS;
        }
        $n = count(array_filter($calon, fn ($b) => HapusData::hapusBerkas($b)));
        $this->info($n.' foto yatim dihapus.');

        return self::SUCCESS;
    }

    /** Waktu ubah berkas; bila gagal dibaca (penyimpanan putus, berkas diganti) berkas dianggap baru dan dilewati malam ini. */
    private static function umur(Filesystem $disk, string $berkas): int
    {
        try {
            return $disk->lastModified($berkas);
        } catch (\Throwable $e) {
            report($e);

            return PHP_INT_MAX;
        }
    }
}
