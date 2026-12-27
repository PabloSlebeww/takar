# Cadangan dan pemulihan database Takar

## Cadangan

- Perintah: `php artisan takar:cadangkan` (dijadwalkan tiap malam 02:00 WIB oleh penjadwal di kontainer `takar`).
- Isi: `mysqldump --single-transaction --quick --no-tablespaces --routines`, dikompres gzip.
- Tempat: disk `cadangan`. Di production artinya bucket Railway yang sama dengan foto, folder `cadangan/`, privat. Di komputer sendiri: `storage/app/private/cadangan/`.
- Nama berkas: `takar-YYYYMMDD-HHmm.sql.gz`. 14 berkas terbaru disimpan, yang lebih lama dihapus otomatis.
- Bila mysqldump gagal, tidak ada berkas yang ditulis atau dihapus, dan perintah keluar dengan galat (terlihat di log Railway layanan `takar`).

Menjalankan sekali secara manual dari folder repo: `railway ssh --service takar -- php artisan takar:cadangkan`. (`railway run` tidak bisa: perintah itu berjalan di komputer sendiri dan tidak menjangkau MySQL di jaringan privat Railway.)

## Mengunduh berkas

Dashboard Railway, proyek `takar`, bucket `takar-berkas`, folder `cadangan/`, pilih berkas terbaru, unduh. Atau langsung di kontainer: `php artisan tinker --execute='$d=Storage::disk("cadangan"); file_put_contents("/tmp/c.sql.gz", $d->get(collect($d->files())->sort()->last()));'`.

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

4. Bila benar, pulihkan ke database production. Antrean dan penjadwal berjalan di kontainer `takar` yang sama, jadi muat berkas dari dalam kontainer (`railway ssh --service takar`, lalu perintah langkah 2 ke database production), jalankan `php artisan migrate --force` bila berkas lebih lama dari migrasi terakhir, lalu `railway service redeploy --service takar`. Hindari memulihkan sekitar pukul 03.30 WIB: saat itu pembersih foto (`takar:bersihkan-foto`) berjalan. Pembersih itu melewati malamnya bila database kosong atau calon hapus lebih dari 50, tapi cadangan hanya berisi database, jadi foto yang terhapus tidak bisa dikembalikan.

Foto nota tidak ikut di berkas ini. Foto ada di bucket Railway folder `laporan-foto/` dan tidak terhapus saat database dipulihkan.

## Uji pemulihan terakhir

| Tanggal | Sumber | Hasil |
|---|---|---|
| 26 Des 2026 | Database dev lokal (`takar`) ke `takar_pulih` | users 4, stores 32, products 14, invoices 84, stock_reports 86, shipments 94; semua sama dengan sumber |
| 26 Des 2026 | Production Railway: `takar:cadangkan` di kontainer, berkas dari bucket dipulihkan ke `takar_pulih` lalu dihapus | users 5, stores 75, products 30, invoices 210, stock_reports 215, shipments 235; semua sama dengan production |
| 26 Des 2026 (23.56 WIB) | Production Railway, uji akhir sebelum lomba: `takar:cadangkan`, berkas terbaru dari bucket dipulihkan ke `takar_pulih` lalu dihapus | users 28, stores 405, products 162, shipments 1269, stock_reports 1161, invoices 1134, agent_tasks 177, agent_steps 820, audit_logs 5105, ai_usages 13; semua sama dengan production |
