<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

/**
 * Foto nota yang sudah diunggah tapi belum disimpan ke laporan: {berkas, nama, ulang, periode, baca} per akun dan toko.
 * Disimpan di tabel, bukan sesi: permintaan lain (polling agen, tab lain) menulis ulang seluruh sesi dan bisa menghapusnya.
 */
final class FotoSementara
{
    /**
     * Satu batas untuk halaman foto, simpan, baca ulang, dan penyapuan baris. Selama baris ada, takar:bersihkan-foto
     * menganggap berkasnya dipakai, jadi berkas baris yang terlihat tidak pernah tersapu.
     */
    public const UMUR_JAM = 24;

    private const TABEL = 'foto_sementara';

    /** @param  bool  $termasukLama  juga baris yang sudah lewat batas tapi belum disapu (mengenali unggahan sendiri yang kedaluwarsa) */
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

    /**
     * Ganti isi baris hanya bila fotonya masih $berkas (baca ulang yang lama tidak menimpa unggahan baru dari perangkat lain).
     *
     * @return bool false bila baris sudah hilang atau berisi foto lain
     */
    public static function gantiBila(int $userId, int $toko, string $berkas, array $isi): bool
    {
        return DB::transaction(function () use ($userId, $toko, $berkas, $isi) {
            if (! self::masihBerkas($userId, $toko, $berkas)) {
                return false;
            }
            DB::table(self::TABEL)->where('user_id', $userId)->where('store_id', $toko)
                ->update(['isi' => json_encode($isi, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR), 'updated_at' => now()]);

            return true;
        });
    }

    /** Hapus baris hanya bila fotonya masih $berkas (unggahan baru dari perangkat lain tetap ada). */
    public static function lupaBila(int $userId, int $toko, string $berkas): void
    {
        DB::transaction(function () use ($userId, $toko, $berkas) {
            if (self::masihBerkas($userId, $toko, $berkas)) {
                self::lupa($userId, $toko);
            }
        });
    }

    private static function masihBerkas(int $userId, int $toko, string $berkas): bool
    {
        $isi = DB::table(self::TABEL)->where('user_id', $userId)->where('store_id', $toko)->lockForUpdate()->value('isi');

        return $isi !== null && (json_decode($isi, true)['berkas'] ?? null) === $berkas;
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

    /** Hapus baris yang sudah lewat batas; berkasnya lalu disapu sebagai foto yatim. */
    public static function sapuLama(): int
    {
        return DB::table(self::TABEL)->where('updated_at', '<', now()->subHours(self::UMUR_JAM))->delete();
    }

    /** @param  list<string>  $isi */
    private static function berkas(array $isi): array
    {
        return array_values(array_filter(array_map(fn ($j) => json_decode($j, true)['berkas'] ?? null, $isi), 'is_string'));
    }
}
