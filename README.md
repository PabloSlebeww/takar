# Takar

Pencatat titipan untuk usaha makanan rumahan: kiriman ke toko, laporan sisa, tagihan bulanan lewat WhatsApp, dan agen yang membantu merekap.

Laravel 12, Inertia React, MySQL.

## Menjalankan di komputer sendiri

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
composer run dev
```

Tes: `php artisan test` (SQLite) atau `DB_CONNECTION=mysql DB_DATABASE=takar_test php artisan test`.

## Deploy (Railway)

Satu repo, empat layanan dalam satu proyek Railway:

| Layanan | Config file path | Tugas |
|---|---|---|
| `web` | `railway/web.json` | Aplikasi. Pre-deploy menjalankan migrasi sekali per deploy. |
| `worker` | `railway/worker.json` | Antrean tugas agen (`queue:work`). |
| `cron` | `railway/cron.json` | Penjadwal (bersihkan demo, cadangan database). |
| `MySQL` | (plugin Railway) | Database. |

Ketiga layanan aplikasi dibangun dari repo `PabloSlebeww/takar` branch `master` dengan Railpack (Composer, `npm run build`, cache Artisan). Atur **Config file path** tiap layanan di Settings sesuai tabel.

### Variabel

Isi di layanan `web`, `worker`, dan `cron` (paling mudah lewat *Shared variables*). Rahasia hanya ada di sini, tidak pernah di repo.

```
APP_NAME=Takar
APP_ENV=production
APP_DEBUG=false
APP_KEY=                      # php artisan key:generate --show
APP_URL=https://<domain publik>
APP_TIMEZONE=Asia/Jakarta
LOG_CHANNEL=stderr
LOG_LEVEL=info

DB_CONNECTION=mysql
DB_HOST=${{MySQL.MYSQLHOST}}
DB_PORT=${{MySQL.MYSQLPORT}}
DB_DATABASE=${{MySQL.MYSQLDATABASE}}
DB_USERNAME=${{MySQL.MYSQLUSER}}
DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}

SESSION_DRIVER=database
SESSION_SECURE_COOKIE=true
QUEUE_CONNECTION=database
DB_QUEUE_RETRY_AFTER=330
CACHE_STORE=database

FILESYSTEM_LAPORAN=s3
AWS_ACCESS_KEY_ID=            # token R2 (Object Read & Write, satu bucket)
AWS_SECRET_ACCESS_KEY=
AWS_DEFAULT_REGION=auto
AWS_BUCKET=                   # bucket privat, tanpa akses publik
AWS_ENDPOINT=https://<account id>.r2.cloudflarestorage.com
AWS_USE_PATH_STYLE_ENDPOINT=true

MAIL_MAILER=smtp
MAIL_HOST=
MAIL_PORT=587
MAIL_USERNAME=
MAIL_PASSWORD=
MAIL_FROM_ADDRESS=            # alamat di domain yang sudah diverifikasi penyedia email
MAIL_FROM_NAME=Takar

RAILPACK_SKIP_MIGRATIONS=true # migrasi hanya di pre-deploy web, bukan tiap kontainer menyala
RAILPACK_DEPLOY_APT_PACKAGES=default-mysql-client   # mysqldump untuk cadangan (web dan cron)
```

### Catatan

- Domain sendiri lewat Cloudflare: pakai mode **DNS only** (awan abu-abu). Aplikasi mempercayai satu proxy (proxy tepi Railway) untuk membaca IP pengunjung; proxy Cloudflare di depannya membuat semua pengunjung tampak dari IP Cloudflare dan kuota "Coba demo" jadi bersama.
- `APP_URL` harus alamat publik HTTPS. Tautan nota di pesan WhatsApp ditandatangani tanpa domain, jadi tetap sah bila domain berganti, tapi tautan yang dibuat dari worker memakai `APP_URL`.
- Galat tercatat di log Railway (stderr) dengan `user_id` akun yang sedang masuk.
- Cadangan dan pemulihan: lihat `docs/PEMULIHAN.md`.
