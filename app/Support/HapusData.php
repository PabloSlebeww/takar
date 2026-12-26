<?php

namespace App\Support;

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
    public const DISK_FOTO = \App\Http\Controllers\LaporanController::DISK;

    public static function akun(User $user): void
    {
        $uid = $user->id;
        $foto = DB::table('stock_reports')->where('user_id', $uid)->whereNotNull('foto_path')->pluck('foto_path')->all();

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

        foreach ($foto as $berkas) {
            Storage::disk(self::DISK_FOTO)->delete($berkas);
        }
    }
}
