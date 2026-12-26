# Cadangan dan pemulihan database Takar

## Cadangan

- Perintah: `php artisan takar:cadangkan` (dijadwalkan tiap malam 02:00 WIB di layanan `cron`).
- Isi: `mysqldump --single-transaction --quick --no-tablespaces --routines`, dikompres gzip.
- Tempat: disk `cadangan`. Di production artinya bucket R2 yang sama dengan foto, folder `cadangan/`, privat. Di komputer sendiri: `storage/app/private/cadangan/`.
- Nama berkas: `takar-YYYYMMDD-HHmm.sql.gz`. 14 berkas terbaru disimpan, yang lebih lama dihapus otomatis.
- Bila mysqldump gagal, tidak ada berkas yang ditulis atau dihapus, dan perintah keluar dengan galat (terlihat di log Railway layanan `cron`).

Menjalankan sekali secara manual di Railway: buka layanan `web` atau `cron`, lalu jalankan `php artisan takar:cadangkan` dari tab shell, atau dari komputer sendiri dengan `railway run php artisan takar:cadangkan`.

## Mengunduh berkas

Cloudflare dashboard, R2, bucket Takar, folder `cadangan/`, pilih berkas terbaru, Download.

## Memulihkan

Selalu pulihkan dulu ke database terpisah, periksa, baru tukar.

1. Buat database kosong:

   ```bash
   mysql -u root -e "CREATE DATABASE takar_pulih"
   ```

2. Muat berkas:

   ```bash
   gunzip -c takar-20261227-0200.sql.gz | mysql -u root takar_pulih
   ```

3. Periksa jumlah baris tabel utama dan bandingkan dengan production (atau dengan angka terakhir yang diketahui):

   ```sql
   SELECT
     (SELECT COUNT(*) FROM takar_pulih.users)         AS users,
     (SELECT COUNT(*) FROM takar_pulih.stores)        AS stores,
     (SELECT COUNT(*) FROM takar_pulih.invoices)      AS invoices,
     (SELECT COUNT(*) FROM takar_pulih.stock_reports) AS stock_reports;
   ```

4. Bila benar, pulihkan ke database production. Hentikan dulu layanan `worker` dan `cron`, muat berkas ke database MySQL Railway (`railway connect MySQL`, lalu jalankan perintah langkah 2 ke database itu), jalankan `php artisan migrate --force` bila berkas lebih lama dari migrasi terakhir, lalu nyalakan lagi `worker` dan `cron`.

Foto nota tidak ikut di berkas ini. Foto ada di bucket R2 folder `laporan-foto/` dan tidak terhapus saat database dipulihkan.

## Uji pemulihan terakhir

| Tanggal | Sumber | Hasil |
|---|---|---|
| 26 Des 2026 | Database dev lokal (`takar`) ke `takar_pulih` | users 4, stores 32, products 14, invoices 84, stock_reports 86, shipments 94; semua sama dengan sumber |
| (isi) | Production Railway | (isi setelah deploy) |
