# Deploy ke Railway

Satu proyek Railway, dua layanan (muat di kredit paket gratis):

| Layanan | Isi |
|---|---|
| `takar` | Aplikasi dari repo ini (Railpack). Pre-deploy menjalankan migrasi sekali per deploy. Kontainer yang sama menjalankan antrean (`queue:work`) dan penjadwal (`schedule:work`) di latar, lalu server web (`railway/app.sh`). |
| `MySQL` | Database (template Railway). |

Region: Southeast Asia (Singapura), dekat pengguna di Indonesia.

Pengaturan layanan `takar` disimpan di Railway (Settings), bukan di berkas, karena Config as Code (`railway.json`) berhenti didukung 1 Januari 2027:

- Start command: `bash railway/app.sh`
- Pre-deploy command: `bash railway/web-predeploy.sh`
- Healthcheck path: `/up` (timeout 300 detik), restart on failure

Foto nota dan cadangan disimpan di bucket Railway (S3, privat). Email dikirim lewat API HTTPS Brevo karena Railway menutup SMTP di paket gratis.

Deploy dari komputer sendiri: `railway up --service takar` dari folder repo ini. Bila repo GitHub dihubungkan ke layanan, setiap push ke `master` ikut men-deploy.

## Variabel

Isi di layanan `takar`. Rahasia hanya ada di sini, tidak pernah di repo.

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
AWS_ACCESS_KEY_ID=            # railway bucket credentials --bucket takar-berkas
AWS_SECRET_ACCESS_KEY=
AWS_DEFAULT_REGION=auto
AWS_BUCKET=                   # nama bucket di penyedia (privat)
AWS_ENDPOINT=                 # endpoint S3 bucket
AWS_USE_PATH_STYLE_ENDPOINT=true

MAIL_MAILER=brevo
BREVO_API_KEY=                # Brevo, SMTP & API, API keys (matikan pembatasan IP di Security, Authorised IPs)
MAIL_FROM_ADDRESS=            # pengirim yang sudah diverifikasi di Brevo
MAIL_FROM_NAME=Takar

LLM_BASE_URL=https://api.deepseek.com
LLM_MODEL=deepseek-flash
LLM_API_KEY=                  # kunci API penyedia AI (OpenAI-compatible)
LLM_MATIKAN_BERPIKIR=true     # false/off untuk model selain DeepSeek (tidak mengirim parameter thinking)

RAILPACK_SKIP_MIGRATIONS=true # migrasi hanya di pre-deploy, bukan tiap kontainer menyala
RAILPACK_DEPLOY_APT_PACKAGES=default-mysql-client   # mysqldump untuk cadangan
```

## Catatan

- Domain sendiri lewat Cloudflare: pakai mode **DNS only** (awan abu-abu). Aplikasi mempercayai satu proxy (proxy tepi Railway) untuk membaca IP pengunjung; proxy Cloudflare di depannya membuat semua pengunjung tampak dari IP Cloudflare dan kuota "Coba demo" jadi bersama.
- `APP_URL` harus alamat publik HTTPS. Tautan nota di pesan WhatsApp ditandatangani tanpa domain, jadi tetap sah bila domain berganti, tapi tautan yang dibuat dari antrean atau perintah memakai `APP_URL`.
- Galat tercatat di log Railway (stderr) dengan `user_id` akun yang sedang masuk.
- Cadangan dan pemulihan: lihat [PEMULIHAN.md](PEMULIHAN.md).
