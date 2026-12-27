<?php

namespace App\Support;

use App\Http\Controllers\LaporanController;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Menghapus semua data usaha satu akun (dan foto notanya di disk), dipakai "Mulai ulang data demo"
 * dan pembersihan akun demo harian. Urutannya mengikuti kunci asing: item yang memakai produk/toko
 * (restrictOnDelete) dihapus lewat induknya dulu.
 */
final class HapusData
{
    public const DISK_FOTO = LaporanController::DISK;

    /** Data usaha lalu foto notanya (mulai ulang data demo: akunnya tetap ada). */
    public static function akun(User $user, array $fotoLain = []): void
    {
        self::hapusSemua(self::data($user, $fotoLain));
    }

    /**
     * Hapus data usaha satu akun tanpa menyentuh penyimpanan. Pemanggil yang menghapus akunnya sekalian
     * menghapus baris user dulu, baru berkasnya (hapusSemua): penyimpanan yang menggantung tidak meninggalkan akun kosong.
     *
     * @param  list<string>  $fotoLain  berkas foto lain milik akun ini (mis. unggahan yang belum disimpan ke laporan)
     * @return list<string> berkas foto yang perlu dihapus
     */
    public static function data(User $user, array $fotoLain = []): array
    {
        $uid = $user->id;
        $foto = array_values(array_unique([...DB::table('stock_reports')->where('user_id', $uid)->whereNotNull('foto_path')->pluck('foto_path')->all(), ...$fotoLain]));

        DB::transaction(function () use ($uid) {
            DB::table('invoices')->where('user_id', $uid)->delete();
            DB::table('stock_reports')->where('user_id', $uid)->delete();
            DB::table('shipments')->where('user_id', $uid)->delete();
            DB::table('agent_tasks')->where('user_id', $uid)->delete();
            DB::table('audit_logs')->where('user_id', $uid)->delete();
            DB::table('store_opening_stocks')->whereIn('store_id', DB::table('stores')->where('user_id', $uid)->select('id'))->delete();
            DB::table('stores')->where('user_id', $uid)->delete();
            DB::table('products')->where('user_id', $uid)->delete();
            DB::table('pengaturan_usaha')->where('user_id', $uid)->delete();
        });

        return $foto;
    }

    /** @param  list<string>  $foto  berkas yang gagal dihapus (penyimpanan putus sebentar) disapu takar:bersihkan-foto */
    public static function hapusSemua(array $foto): void
    {
        foreach ($foto as $berkas) {
            self::hapusBerkas($berkas);
        }
    }

    /** Hapus satu foto tanpa menggagalkan pemanggil bila penyimpanan sedang bermasalah. */
    public static function hapusBerkas(string $berkas): bool
    {
        try {
            return Storage::disk(self::DISK_FOTO)->delete($berkas);
        } catch (\Throwable $e) {
            report($e);

            return false;
        }
    }
}
