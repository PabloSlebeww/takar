# Takar

**Aplikasi titip jual untuk usaha makanan rumahan.** Pemilik mencatat kiriman dan sisa barang di tiap toko, agen AI menyusun tagihannya, lalu pemilik memeriksa dan mengirimnya lewat WhatsApp.

### [Buka Takar](https://takar-production.up.railway.app) dan tekan **Coba demo**. Tidak perlu daftar.

[![Halaman masuk Takar](docs/gambar/masuk.png)](https://takar-production.up.railway.app)

## Kenapa Takar dibuat

Pembuat keripik, kue kering, atau sambal biasanya menitipkan dagangan ke warung, kantin, dan koperasi. Tiap akhir bulan mereka menanyai toko satu per satu: sisa berapa, laku berapa. Catatannya ada di buku, foto nota, dan chat WhatsApp, jadi tagihan gampang terlewat atau salah hitung.

Di akun demo, usaha contohnya menitip 6 produk ke 15 toko. Satu perintah ke agen menghasilkan 12 draf tagihan senilai Rp 5.038.000. Dua toko dilewati karena belum melapor, dan satu toko ditahan karena sisa dan returnya 9 pcs lebih banyak dari stok.

## Cara kerjanya

1. **Catat kiriman** ke tiap toko.
2. **Isi laporan sisa** di akhir bulan. Angkanya bisa diketik, atau dibaca AI dari foto nota lalu dicek pemilik sebelum disimpan.
3. **Tekan "Rekap dan tagih".** Agen menghitung barang yang terjual, menahan laporan yang janggal, dan menyiapkan draf tagihan.
4. **Periksa, setujui, kirim.** WhatsApp terbuka dengan pesan yang sudah terisi dan tautan nota. Toko bisa membuka nota itu tanpa akun.
5. **Tandai lunas** saat uang masuk. Tagihan yang lewat jatuh tempo punya tombol pengingat.

### Beranda: apa yang harus dibereskan hari ini

![Beranda dengan daftar toko yang perlu ditindak](docs/gambar/beranda.png)

### Agen: tiap toko dicek, tiap langkah tercatat

![Agen selesai merekap 15 toko](docs/gambar/agen.png)

Biru siap ditagih, merah perlu dicek, abu-abu belum lapor. Di bawah peta, pemilik bisa membuka data dari setiap langkah agen ([lihat halaman lengkapnya](docs/gambar/agen-lengkap.png)).

### Persetujuan dan tagihan

| Periksa nota sebelum dikirim | Pantau uang yang belum masuk |
|---|---|
| ![Halaman persetujuan tagihan](docs/gambar/persetujuan.png) | ![Halaman tagihan](docs/gambar/tagihan.png) |

Takar juga mengusulkan jumlah kiriman berikutnya dari penjualan tiap toko, dan menyimpan riwayat perubahan oleh pemilik maupun agen.

## Mencoba demo

Setiap pengunjung mendapat akun sendiri, jadi datanya tidak bercampur dengan pengunjung lain. Untuk mengulang dari awal, buka menu akun lalu pilih **Mulai ulang data demo**. Akun demo terhapus otomatis setelah 7 hari.

Mulailah dari **Rekap dan tagih** di Beranda, atau ketik salah satu perintah ini di halaman Agen:

- "Rekap dan tagih bulan November, tapi jangan tagih Kantin SMPN 3"
- "Tagih Kantin SMPN 3 saja bulan November"
- "Toko mana yang penjualannya paling tinggi bulan November?"

Batasnya 10 akun demo per jam untuk satu alamat IP, dan 40 pemakaian AI per akun per hari.

## Agen AI

Model bahasa memilih langkah berikutnya dan menulis ringkasan. Hitungannya dikerjakan kode PHP di [`Siklus`](app/Support/Siklus.php), dan model tidak pernah menulis angka ke database.

Agen hanya punya sepuluh alat dan paling banyak delapan langkah per tugas. Tidak ada alat untuk menyetujui, mengirim, atau menandai lunas; ketiganya hanya bisa dilakukan pemilik. Kalau nama toko di perintah tidak dikenali, agen berhenti tanpa membuat draf. Kalau layanan AI gagal, draf yang sudah jadi tetap tersimpan dan tugasnya bisa dijalankan lagi.

<details>
<summary>Daftar sepuluh alat</summary>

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

</details>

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

| Bagian | Teknologi |
|---|---|
| Aplikasi | Laravel 12, Inertia 2, React 18, Tailwind 3.4, three.js |
| Data | MySQL, bucket S3 privat untuk foto nota dan cadangan harian |
| AI | DeepSeek, lewat API berformat OpenAI |
| Hosting | Railway, region Singapura |

Kode agen ada di [`app/Agent`](app/Agent), rumus dan akses data di [`app/Support`](app/Support), dan halaman React di [`resources/js/Pages`](resources/js/Pages).

## Menjalankan di komputer sendiri

Yang dibutuhkan: PHP 8.3+ (ekstensi `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `dom`, `curl`; `pdo_sqlite` untuk tes), Composer 2, Node.js 20.19+ atau 22.12+, dan MySQL 8.

Buat database kosong bernama `takar`, lalu:

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
```

Isi `DB_USERNAME` dan `DB_PASSWORD` di `.env`. `LLM_API_KEY` hanya diperlukan untuk agen dan baca foto nota. Setelah itu:

```bash
php artisan migrate --seed
composer run dev
```

Buka http://localhost:8000 dan tekan **Coba demo**, atau masuk dengan `demo@takar.test` dan kata sandi `takar-demo`. Akun ini hanya ada di komputer sendiri.

<details>
<summary>Di Windows</summary>

`composer run dev` memerlukan ekstensi `pcntl` yang tidak tersedia di Windows. Jalankan tiga perintah ini di terminal terpisah:

```bash
php artisan serve
php artisan queue:listen --tries=1 --timeout=0
npm run dev
```

</details>

Tes dijalankan dengan `php artisan test` dan memakai SQLite di memori. Untuk mengujinya di MySQL, buat database `takar_test` (isinya akan dihapus), lalu jalankan `DB_CONNECTION=mysql DB_DATABASE=takar_test php artisan test`.

## Dokumen lain

- [Deploy ke Railway](docs/DEPLOY.md)
- [Cadangan dan pemulihan](docs/PEMULIHAN.md)
- [Hasil uji di production](docs/QA-production.md)
- [Data contoh akun demo](docs/DATA-DUMMY.md)
- [Sistem desain](docs/DESIGN.md)

## Lisensi

[MIT](LICENSE)
