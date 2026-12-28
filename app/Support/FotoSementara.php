<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

/**
 * Foto nota yang sudah diunggah tapi belum disimpan ke laporan: {berkas, nama, ulang, periode, baca} per akun dan toko.
 * Disimpan di tabel, bukan sesi: permintaan lain (polling agen, tab lain) menulis ulang seluruh sesi dan bisa menghapusnya.
 */
final class FotoSementara
{
    /** Di bawah jendela 24 jam takar:bersihkan-foto: selama baris terlihat, berkasnya pasti belum disapu. */
    public const UMUR_JAM = 12;

    private const TABEL = 'foto_sementara';

    /** @param  bool  $termasukLama  juga baris lewat 12 jam (simpan memeriksa sendiri berkasnya masih ada) */
    public static function ambil(int $userId, int $toko, bool $termasukLama = false): ?array
    {
        $isi = DB::table(self::TABEL)->where('user_id', $userId)->where('store_id', $toko)
            ->when(! $termasukLama, fn ($q) => $q->where('updated_at', '>=', now()->subHours(self::UMUR_JAM)))->value('isi');

        return $isi === null ? null : json_decode($isi, true);
    }

    public static function simpan(int $userId, int $toko, array $isi): void
    {
        $kini = now();
        DB::table(self::TABEL)->upsert(
            [['user_id' => $userId, 'store_id' => $toko, 'isi' => json_encode($isi, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR), 'created_at' => $kini, 'updated_at' => $kini]],
            ['user_id', 'store_id'],
            ['isi', 'updated_at'],
        );
    }

    public static function lupa(int $userId, int $toko): void
    {
        DB::table(self::TABEL)->where('user_id', $userId)->where('store_id', $toko)->delete();
    }

    /** @return list<string> berkas semua unggahan akun ini, termasuk yang sudah tidak ditampilkan */
    public static function berkasMilik(int $userId): array
    {
        return self::berkas(DB::table(self::TABEL)->where('user_id', $userId)->pluck('isi')->all());
    }

    /** @return list<string> berkas semua baris yang masih ada (dianggap dipakai oleh pembersih foto) */
    public static function berkasSemua(): array
    {
        return self::berkas(DB::table(self::TABEL)->pluck('isi')->all());
    }

    /** Hapus baris yang ditinggalkan lebih dari sehari; berkasnya lalu disapu sebagai foto yatim. */
    public static function sapuLama(): int
    {
        return DB::table(self::TABEL)->where('updated_at', '<', now()->subDay())->delete();
    }

    /** @param  list<string>  $isi */
    private static function berkas(array $isi): array
    {
        return array_values(array_filter(array_map(fn ($j) => json_decode($j, true)['berkas'] ?? null, $isi), 'is_string'));
    }
}
