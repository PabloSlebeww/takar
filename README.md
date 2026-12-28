# Takar

Pencatat titipan untuk usaha makanan rumahan: kiriman ke toko, laporan sisa, tagihan bulanan lewat WhatsApp, dan agen AI yang membantu merekap.

**Coba sekarang:** https://takar-production.up.railway.app, lalu tekan **Coba demo**. Tidak perlu daftar.

## Masalah yang diselesaikan

Usaha makanan rumahan (keripik, kue kering, sambal) sering menitipkan barang ke warung, kantin, dan koperasi. Sebulan sekali pemiliknya harus mendatangi atau menghubungi setiap toko untuk menanyakan sisa barang. Setelah itu ia menghitung yang terjual dan menagih satu per satu. Catatannya tersebar di buku, foto nota, dan chat WhatsApp, sehingga tagihan mudah terlewat atau salah hitung.

Takar menyimpan semua itu di satu tempat. Pekerjaan menghitung dan menyusun tagihan diserahkan ke agen AI, tetapi setiap tagihan tetap diperiksa dan disetujui pemilik sebelum dikirim.

## Cara mencoba (untuk juri)

1. Buka https://takar-production.up.railway.app dan tekan **Coba demo**.
2. Takar membuatkan akun demo khusus untuk Anda, berisi usaha contoh dengan 15 toko, 6 produk, dan riwayat beberapa bulan. Pengunjung lain tidak melihat atau mengubah data Anda. Akun demo dihapus otomatis setelah 7 hari.
3. Ikuti alur di bawah. Data bisa dikembalikan kapan saja lewat menu akun, **Mulai ulang data demo**.

Satu alamat IP bisa membuat 10 akun demo per jam. Pemakaian AI (tugas agen dan baca foto nota) dibatasi 40 kali per akun per hari.

## Alur utama

1. **Kiriman**: catat barang yang diantar ke tiap toko. Kalender menunjukkan jadwal antar berikutnya.
2. **Laporan sisa**: di akhir bulan, isi sisa dan retur per toko. Bisa diketik, atau difoto dari nota lalu dibaca AI dan diperiksa sebelum disimpan.
3. **Agen**: tekan **Rekap dan tagih** di Beranda atau ketik perintah. Agen mengambil kiriman dan laporan sisa, menghitung yang terjual, menahan toko yang laporannya janggal, lalu membuat draf tagihan. Setiap langkahnya terlihat di layar.
4. **Persetujuan**: periksa nota tiap toko, setujui, lalu ketuk **Kirim lewat WA**. WhatsApp terbuka dengan pesan dan tautan nota yang bisa dibuka toko tanpa akun. Tidak ada tagihan yang terkirim tanpa persetujuan pemilik.
5. **Tagihan**: pantau yang belum dibayar dan **Tandai lunas** setelah uang masuk. Toko yang lewat jatuh tempo tampil sebagai telat, dengan tombol pengingat lewat WhatsApp.

Halaman pendukung:

- **Beranda**: yang perlu dikerjakan hari ini.
- **Toko** dan **Produk**: data master, termasuk peta sebaran toko.
- **Kiriman berikutnya**: usulan jumlah kiriman per toko dari penjualan tiga bulan terakhir.
- **Riwayat**: catatan siapa mengubah apa, pemilik atau agen.
- **Pengaturan**: nama usaha, nomor WhatsApp, tempo bayar, dan teks pesan tagihan.

## Agen AI

Agen berjalan di antrean latar, jadi tetap bekerja walau halamannya ditutup. Agen hanya bisa memakai delapan alat yang sudah ditentukan, misalnya ambil kiriman, ambil laporan sisa, hitung rekap, cek selisih, buat draf tagihan, dan ajukan persetujuan. Semua angka dihitung oleh kode aplikasi, bukan dikarang model. Model hanya memilih langkah dan menulis ringkasan.

Bila layanan AI gagal atau lambat, agen berhenti dengan pesan yang jelas dan tombol **Jalankan lagi**. Tagihan yang sudah dibuat tidak ikut terhapus. Model memakai API yang kompatibel dengan format OpenAI (DeepSeek di production).

## Teknologi

- Laravel 12, Inertia 2, React 18, Tailwind 3.4.
- MySQL di Railway (region Singapura), antrean dan penjadwal Laravel.
- Bucket S3 privat untuk foto nota dan cadangan harian.
- Email verifikasi dan atur ulang kata sandi lewat Brevo.

Dokumen lain:

- `docs/DESIGN.md`: sistem desain.
- `docs/QA-production.md`: hasil uji di production, dengan tangkapan layar.
- `docs/PEMULIHAN.md`: cadangan dan pemulihan.
- `docs/DATA-DUMMY.md`: data contoh akun demo.
- `docs/NASKAH-DEMO.md`: naskah video demo.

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

### Variabel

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

### Catatan

- Domain sendiri lewat Cloudflare: pakai mode **DNS only** (awan abu-abu). Aplikasi mempercayai satu proxy (proxy tepi Railway) untuk membaca IP pengunjung; proxy Cloudflare di depannya membuat semua pengunjung tampak dari IP Cloudflare dan kuota "Coba demo" jadi bersama.
- `APP_URL` harus alamat publik HTTPS. Tautan nota di pesan WhatsApp ditandatangani tanpa domain, jadi tetap sah bila domain berganti, tapi tautan yang dibuat dari antrean atau perintah memakai `APP_URL`.
- Galat tercatat di log Railway (stderr) dengan `user_id` akun yang sedang masuk.
- Cadangan dan pemulihan: lihat `docs/PEMULIHAN.md`.
