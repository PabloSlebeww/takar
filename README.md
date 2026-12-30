# Takar

Pencatat titipan untuk usaha makanan rumahan: kiriman ke toko, laporan sisa, tagihan bulanan lewat WhatsApp, dan agen AI yang membantu merekap.

**Coba sekarang:** https://takar-production.up.railway.app, lalu tekan **Coba demo**. Tidak perlu daftar.

![Beranda Takar](docs/qa/beranda-1440.png)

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

Agen berjalan di antrean latar, jadi tetap bekerja walau halamannya ditutup. Agen hanya bisa memakai sepuluh alat yang sudah ditentukan:

| Alat | Kegunaan |
|---|---|
| `ambil_pengiriman` | Mengambil kiriman pada satu bulan. |
| `ambil_laporan_sisa` | Mengambil laporan sisa dan daftar toko yang belum lapor. |
| `hitung_rekap` | Menghitung barang terjual dan nilai tagihan. |
| `cek_selisih` | Menandai toko yang sisa dan returnya melebihi stok. |
| `buat_draf_invoice` | Membuat draf tagihan. |
| `ajukan_persetujuan` | Menyerahkan draf ke pemilik untuk diperiksa. |
| `hitung_rekomendasi` | Menghitung usulan jumlah kiriman berikutnya. |
| `rincian_toko` | Melihat angka dan status tagihan per toko. |
| `rincian_produk` | Melihat penjualan dan untung kotor per produk. |
| `ringkas` | Menulis kalimat hasil untuk pemilik. |

Semua angka dihitung oleh kode aplikasi, bukan dikarang model. Model hanya memilih langkah dan menulis ringkasan.

Setiap langkah agen dicatat dan bisa dibuka pemilik:

![Jejak kerja agen pada satu tugas](docs/qa/agen-tugas-1440.png)

Contoh perintah yang bisa diketik di halaman Agen:

- "Rekap dan tagih bulan November, tapi jangan tagih Kantin SMPN 3"
- "Tagih Kantin SMPN 3 saja bulan November"
- "Toko mana yang penjualannya paling tinggi bulan November?"

Bila nama toko di perintah tidak dikenali, agen berhenti tanpa membuat draf.

Bila layanan AI gagal atau lambat, agen berhenti dengan pesan yang jelas dan tombol **Jalankan lagi**. Tagihan yang sudah dibuat tidak ikut terhapus. Model memakai API yang kompatibel dengan format OpenAI (DeepSeek di production).

## Arsitektur

```mermaid
flowchart LR
  B["Browser<br/>React + Inertia"] <--> C["Controller<br/>Laravel"]
  C <--> G["Gudang<br/>baca dan tulis data per akun"]
  C -->|perintah pemilik| Q["Antrean<br/>JalankanTugasAgen"]
  Q --> R["AgentRunner<br/>maksimal 8 langkah"]
  R <-->|pilih alat| L["LLM<br/>DeepSeek"]
  R --> A["AlatAgen<br/>10 alat"]
  A --> S["Siklus<br/>semua rumus"]
  R <--> G
  G <--> D[("MySQL")]
  C -->|foto nota| P["PembacaFotoNota"]
  P <--> L
  C <--> F[("Bucket S3<br/>foto nota")]
```

1. Pemilik memberi perintah. Controller menyimpannya sebagai tugas dan memasukkannya ke antrean.
2. `AgentRunner` meminta model memilih satu alat, menjalankan alat itu di PHP, mencatat hasilnya, lalu mengulang.
3. `AgentRunner` mengambil data akun lewat `Gudang`, lalu alat menghitungnya dengan rumus di `Siklus`. Model tidak pernah menulis angka ke database.
4. Agen berhenti setelah draf dibuat. Menyetujui, mengirim, dan menandai lunas hanya bisa dilakukan pemilik.

### Susunan folder

| Folder | Isi |
|---|---|
| `app/Agent` | Loop agen, sepuluh alat, dan pemisah perintah. |
| `app/Jobs` | Tugas agen yang berjalan di antrean. |
| `app/Services` | Klien LLM dan pembaca foto nota. |
| `app/Support` | `Gudang` (akses data per akun), `Siklus` (rumus rekap, tagihan, dan usulan kiriman), ringkasan, serta data contoh. |
| `app/Http` | Controller, validasi, dan middleware. |
| `app/Console` | Perintah terjadwal: cadangan, pembersihan akun demo dan foto. |
| `resources/js/Pages` | Halaman React, satu folder per menu. |
| `resources/js/Components/Takar` | Komponen tampilan yang dipakai bersama. |
| `resources/js/lib` | Fungsi bantu dan adegan 3D (`tiga`). |
| `tests` | Tes otomatis beserta contoh foto nota. |
| `railway` | Skrip untuk menjalankan aplikasi di Railway. |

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

## Menjalankan di komputer sendiri

### Prasyarat

- PHP 8.3 atau lebih baru, dengan ekstensi `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `dom`, dan `curl`. Tes juga memerlukan `pdo_sqlite`.
- Composer 2.
- Node.js 20.19 ke atas, atau 22.12 ke atas, beserta npm.
- MySQL 8.
- Kunci API layanan AI yang kompatibel dengan format OpenAI (bawaannya DeepSeek). Hanya untuk agen dan baca foto nota; bagian lain berjalan tanpa kunci ini.

### Pemasangan

1. Buat database kosong bernama `takar` di MySQL.
2. Pasang paket dan siapkan berkas `.env`:

   ```bash
   composer install
   npm install
   cp .env.example .env
   php artisan key:generate
   ```

3. Di `.env`, sesuaikan `DB_USERNAME` dan `DB_PASSWORD`, lalu isi `LLM_API_KEY`.
4. Buat tabel beserta data contoh, lalu jalankan:

   ```bash
   php artisan migrate --seed
   composer run dev
   ```

5. Buka http://localhost:8000.

Di Windows, `composer run dev` tidak bisa dipakai karena penampil log (Pail) memerlukan ekstensi `pcntl`. Jalankan tiga perintah ini di terminal terpisah:

```bash
php artisan serve
php artisan queue:listen --tries=1 --timeout=0
npm run dev
```

### Masuk ke akun demo

- Tekan **Coba demo** di halaman masuk untuk membuat akun demo baru, sama seperti di versi online.
- Atau masuk dengan akun yang dibuat `migrate --seed`: email `demo@takar.test`, kata sandi `takar-demo`. Akun ini hanya ada di komputer sendiri, tidak di versi online.

### Tes

`php artisan test` memakai SQLite di memori. Untuk MySQL, buat dulu database `takar_test`, lalu jalankan `DB_CONNECTION=mysql DB_DATABASE=takar_test php artisan test`. Isi database itu dihapus oleh tes.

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

## Lisensi

Kode Takar memakai lisensi MIT. Lihat [LICENSE](LICENSE).
