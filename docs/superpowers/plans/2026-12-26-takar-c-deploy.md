# Takar C: Deploy production, foto privat, email, cadangan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Takar berjalan di URL publik HTTPS dengan database terkelola, foto nota di bucket privat, email reset kata sandi terkirim, galat tercatat, dan cadangan database yang sudah diuji pulih.

**Architecture:** Railway: layanan `web` (Laravel, build Vite), `worker` (`queue:work`), `cron` (`schedule:work`), `MySQL`. Foto di Cloudflare R2 lewat disk S3 Laravel (privat; dibaca lewat rute yang dicek pemilik). Email lewat SMTP penyedia transaksional. Cadangan: perintah `takar:cadangkan` (mysqldump terkompresi ke R2) tiap malam + uji pemulihan.

**Tech Stack:** Railway, Cloudflare R2 (S3 API) + `league/flysystem-aws-s3-v3`, SMTP (Resend/Brevo), Cloudflare DNS untuk domain (opsional).

**Spec:** `docs/superpowers/specs/2026-12-23-takar-arsitektur-skema-design.md` "Amandemen 26 Desember 2026" butir 10. Butuh rencana A dan B selesai.

## Global Constraints

- Rahasia (`APP_KEY`, `DB_*`, `AWS_*`, `MAIL_*`, `LLM_API_KEY`) hanya di variabel Railway; `.env` tidak pernah di-commit.
- `APP_ENV=production`, `APP_DEBUG=false`, `LOG_CHANNEL=stderr`, `SESSION_SECURE_COOKIE=true`, `APP_URL` = URL publik HTTPS.
- Disk foto: `laporan` → driver `s3` (R2), visibilitas privat; tidak ada URL publik bucket.
- Langkah yang butuh akun pengguna (Railway, Cloudflare, penyedia email, domain) dikerjakan pemilik proyek; rencana menulis nilai yang harus diisi.
- Commit di `master`, akhiri dengan `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- Deploy baru saat ada pengguna aktif: migrasi berjalan sekali sebelum web baru menerima permintaan; tidak ada data hilang. Verifikasi di Task 2 Step 4.
- Worker mati atau restart di tengah tugas agen: tugas ditandai gagal, bukan "jalan" selamanya. Verifikasi di Task 2 Step 5 (dan rencana D Task 4).
- Bucket R2 sementara tidak bisa dihubungi saat unggah foto: pesan "Foto belum bisa disimpan. Coba lagi." dan laporan tidak rusak. Tes di Task 1.
- Cadangan berjalan tapi berkasnya rusak: uji pemulihan ke database terpisah membuktikan berkas bisa dipakai. Task 4 Step 4.
- Galat 500 di production: tercatat di log Railway dengan konteks user id, tanpa data sensitif. Task 2 Step 6.

---

### Task 1: Disk foto privat (R2) dan rute berkas

**Files:**
- Modify: `config/filesystems.php` (disk `laporan`), `app/Http/Controllers/LaporanController.php` (`DISK`, `unggah`, `berkas`), `composer.json`
- Test: `tests/Feature/FotoPrivatTest.php`

**Interfaces:**
- Produces: disk `laporan` (lokal: driver `local` di `storage/app/private/laporan-foto`; production: `s3` dengan `AWS_ENDPOINT` R2, `AWS_USE_PATH_STYLE_ENDPOINT=true`); `stock_reports.foto_path` = path di disk; rute `laporan.berkas` men-stream dari disk setelah cek pemilik.

- [ ] **Step 1: Write the failing tests:** `Storage::fake('laporan')`; unggah → berkas ada di disk `laporan` dan `foto_path` tersimpan di laporan draf; akun lain `get(route('laporan.berkas', …))` → 404; disk melempar exception saat `put` → redirect dengan galat "Foto belum bisa disimpan. Coba lagi." dan tidak ada baris laporan baru.
- [ ] **Step 2:** FAIL. **Step 3:** `composer require league/flysystem-aws-s3-v3`; implementasi. **Step 4:** PASS. **Step 5:** Commit `feat: foto nota di disk privat`.

### Task 2: Layanan Railway

**Files:**
- Create: `railway/web-predeploy.sh` (`php artisan migrate --force && php artisan optimize`), `railway/worker.sh` (`php artisan queue:work --timeout=300 --tries=1 --max-time=3600`), `railway/cron.sh` (`php artisan schedule:work`), `railway.json` atau konfigurasi per layanan, `README.md` (bagian Deploy)
- Modify: `bootstrap/app.php` (`trustProxies(at: '*')`), `config/logging.php` bila perlu konteks user

- [ ] **Step 1:** Pemilik proyek: buat proyek Railway, hubungkan repo `PabloSlebeww/takar` branch `master`, tambah plugin MySQL; buat bucket R2 + token akses (Cloudflare); daftar penyedia email dan verifikasi domain pengirim.
- [ ] **Step 2:** Layanan `web` (build `composer install --no-dev --optimize-autoloader && npm ci && npm run build`, pre-deploy `railway/web-predeploy.sh`, start bawaan PHP Railway), `worker`, `cron` dari repo yang sama.
- [ ] **Step 3:** Variabel: `APP_KEY`, `APP_URL`, `APP_ENV=production`, `APP_DEBUG=false`, `LOG_CHANNEL=stderr`, `DB_*` (referensi MySQL), `SESSION_DRIVER=database`, `SESSION_SECURE_COOKIE=true`, `QUEUE_CONNECTION=database`, `CACHE_STORE=database`, `FILESYSTEM_LAPORAN=s3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION=auto`, `AWS_BUCKET`, `AWS_ENDPOINT`, `AWS_USE_PATH_STYLE_ENDPOINT=true`, `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME=Takar`.
- [ ] **Step 4:** Verifikasi di URL publik: HTTPS; daftar akun → orientasi → Beranda; "Coba demo"; unggah foto → tampil lagi setelah redeploy; redeploy kedua saat sesi terbuka → sesi tetap, data tetap.
- [ ] **Step 5:** Hentikan layanan `worker` selama tugas agen uji berjalan → setelah `retry_after` (330 dtk) tugas tampil "gagal" dengan tombol Jalankan lagi (bergantung rencana D Task 4; tandai untuk diulang di rencana E bila D belum ada).
- [ ] **Step 6:** Picu galat uji (rute sementara di luar production, atau `php artisan tinker` melempar exception lewat job) → muncul di log Railway dengan `user_id`; hapus pemicu.
- [ ] **Step 7:** Commit `chore: deploy Railway` dan tulis URL + cara deploy di `README.md`.

### Task 3: Email reset kata sandi dan verifikasi

**Files:**
- Modify: `resources/views/` (templat email bermerek Takar bila Breeze bawaan dipakai), `app/Models/User.php` (`MustVerifyEmail` untuk akun bukan demo), `routes/web.php` (`verified` pada rute aplikasi kecuali orientasi)
- Test: `tests/Feature/Auth/*` (sesuaikan)

- [ ] **Step 1: Write the failing test:** akun baru bukan demo yang belum verifikasi diarahkan ke halaman verifikasi; akun demo tidak.
- [ ] **Step 2:** FAIL. **Step 3:** Implementasi; halaman lupa sandi, reset, dan verifikasi bergaya Takar (Bahasa Indonesia). **Step 4:** PASS.
- [ ] **Step 5:** Production: "Lupa kata sandi" ke email asli pemilik proyek → email tiba < 1 menit → reset berhasil → masuk.
- [ ] **Step 6:** Commit `feat: email verifikasi dan reset kata sandi`.

### Task 4: Cadangan database dan uji pemulihan

**Files:**
- Create: `app/Console/Commands/Cadangkan.php`, `docs/PEMULIHAN.md`, `tests/Feature/CadangkanTest.php`
- Modify: `routes/console.php` (jadwal `dailyAt('02:00')`), `config/filesystems.php` (disk `cadangan` → R2, folder `cadangan/`)

**Interfaces:**
- Produces: `php artisan takar:cadangkan` → `cadangan/takar-YYYYMMDD-HHmm.sql.gz` di disk `cadangan`; menyimpan 14 berkas terbaru, sisanya dihapus.

- [ ] **Step 1: Write the failing test:** dengan `Storage::fake('cadangan')` dan `Process::fake()`, perintah memanggil `mysqldump --single-transaction` dan menulis satu berkas `.sql.gz`; dengan 16 berkas lama, tersisa 14.
- [ ] **Step 2:** FAIL. **Step 3:** Implementasi (`Process` + `gzencode`; mysqldump tersedia di image web/cron, pasang lewat paket Nixpacks bila perlu). **Step 4:** PASS.
- [ ] **Step 5:** Production: jalankan sekali; unduh berkas; pulihkan ke database MySQL lokal kosong (`gunzip -c … | mysql takar_pulih`); `SELECT COUNT(*) FROM stores` sama dengan production. Tulis langkahnya di `docs/PEMULIHAN.md`.
- [ ] **Step 6:** Commit `feat: cadangan database harian`.
