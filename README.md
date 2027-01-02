# Takar

**Aplikasi titip jual untuk usaha makanan rumahan.** Pemilik mencatat kiriman dan sisa barang di tiap toko, agen AI menyusun tagihannya, lalu pemilik memeriksa dan mengirimnya lewat WhatsApp.

### [Buka Takar](https://takar-production.up.railway.app) dan tekan **Coba demo**. Tidak perlu daftar.

[![Halaman masuk Takar](docs/gambar/masuk.png)](https://takar-production.up.railway.app)

**Isi halaman ini:** [Kenapa dibuat](#kenapa-takar-dibuat) · [Alur sebulan](#alur-sebulan) · [Mencoba demo](#mencoba-demo) · [Panduan tiap halaman](#panduan-tiap-halaman) · [Cara menghitung](#cara-menghitung) · [Agen AI](#agen-ai) · [Keamanan data](#keamanan-data) · [Arsitektur](#arsitektur) · [Sistem desain](#sistem-desain) · [Menjalankan sendiri](#menjalankan-di-komputer-sendiri)

## Kenapa Takar dibuat

Pembuat keripik, kue kering, atau sambal biasanya menitipkan dagangan ke warung, kantin, dan koperasi. Toko baru membayar barang yang laku. Jadi tiap akhir bulan pemilik usaha menanyai toko satu per satu: sisa berapa, laku berapa. Catatannya ada di buku, foto nota, dan chat WhatsApp, sehingga tagihan gampang terlewat atau salah hitung.

Takar dipakai oleh pemilik usahanya. Toko tidak perlu memasang aplikasi atau membuat akun; mereka cukup menerima tagihan di WhatsApp.

Di akun demo, usaha contohnya menitip 6 produk ke 15 toko. Satu perintah ke agen menghasilkan 12 draf tagihan senilai Rp 5.038.000. Dua toko dilewati karena belum melapor, dan satu toko ditahan karena sisa dan returnya 9 pcs lebih banyak dari stok.

### Istilah yang dipakai

| Istilah | Artinya |
|---|---|
| Titip jual | Barang ditaruh di toko dulu, dibayar setelah laku. |
| Sisa | Barang yang belum laku dan masih ada di rak toko. |
| Retur | Barang yang ditarik dari toko karena rusak atau kedaluwarsa. |
| Harga setor | Harga per pcs yang ditagih pemilik ke toko. |
| Selisih janggal | Sisa ditambah retur melebihi stok, jadi pasti ada angka yang keliru. |

## Alur sebulan

1. **Catat kiriman** ke tiap toko.
2. **Isi laporan sisa** di akhir bulan, diketik atau difoto dari nota.
3. **Minta agen merekap.** Agen menghitung barang yang terjual, menahan laporan yang janggal, dan menyiapkan draf tagihan.
4. **Periksa dan setujui** tiap nota, lalu kirim lewat WhatsApp.
5. **Tandai lunas** saat uang masuk, dan ingatkan toko yang telat.
6. **Siapkan kiriman berikutnya** dari usulan yang dihitung Takar.

## Mencoba demo

Setiap pengunjung mendapat akun sendiri, jadi datanya tidak bercampur dengan pengunjung lain. Untuk mengulang dari awal, buka menu akun lalu pilih **Mulai ulang data demo**. Akun demo terhapus otomatis setelah 7 hari.

Halaman **Persetujuan** sudah berisi 12 draf tagihan yang bisa langsung diperiksa. Untuk melihat agen bekerja, ketik salah satu perintah ini di halaman Agen. Draf yang belum diputuskan akan ditulis ulang.

- "Rekap dan tagih bulan Desember, tapi jangan tagih Kantin SMPN 3"
- "Tagih Kantin SMPN 3 saja bulan Desember"
- "Toko mana yang penjualannya paling tinggi bulan Desember?"

Batasnya 10 akun demo per jam untuk satu alamat IP, dan 40 pemakaian AI per akun per hari.

## Panduan tiap halaman

Menu ada di sisi kiri, atau di bawah layar kalau dibuka di HP atau tablet. Angka di samping menu menunjukkan jumlah yang perlu ditangani.

### Masuk dan daftar

| Tombol | Gunanya |
|---|---|
| **Coba demo** | Membuat akun contoh dan langsung masuk. |
| **Masuk** | Masuk dengan email dan kata sandi. |
| **Daftar akun** | Membuat akun usaha sendiri. Emailnya dipastikan dulu lewat tautan. |
| **Lupa kata sandi?** | Mengirim tautan untuk membuat kata sandi baru. |

Akun baru dipandu mengisi data usaha, produk pertama, dan toko pertama. Barang yang sudah terlanjur ada di toko bisa dicatat sebagai titipan awal.

### Beranda

![Beranda dengan daftar toko yang perlu ditindak](docs/gambar/beranda.png)

Ringkasan bulan yang sedang ditagih: nilai yang siap ditagih, untung kotor, barang terjual, dan uang yang belum masuk. Kartu **Perlu tindakan** mengurutkan masalah dari yang paling mendesak. Di bawahnya ada kemajuan laporan sisa, persen titipan yang laku, dan grafik penjualan per produk.

| Tombol | Gunanya |
|---|---|
| **Rekap dan tagih** | Menyuruh agen merekap semua toko dan membuat draf tagihan. |
| **Isi laporan sisa** | Membuka halaman Laporan sisa. |
| **Kirim tagihan / Catat kiriman** | Menggantikan **Rekap dan tagih** saat langkah berikutnya adalah mengirim tagihan yang sudah disetujui atau mencatat kiriman. |
| **Belum dikirim / Belum lapor / Janggal / Telat bayar** | Menyaring kartu Perlu tindakan. |
| Panah di tiap kartu | Membuka tempat masalah itu dibereskan. |
| **Buka persetujuan** | Membuka draf yang sudah disiapkan agen. |
| **Perintah baru** | Membuka halaman Agen untuk menulis perintah lain. |
| **Ingatkan yang belum** | Membuka Laporan sisa, tempat pesan WhatsApp untuk toko yang belum lapor. |
| **Rupiah / Pcs / Untung** | Mengganti ukuran di grafik penjualan. |

### Laporan sisa

![Papan laporan sisa](docs/gambar/laporan.png)

Papan ini menunjukkan toko yang sudah beres, perlu dicek, dan belum lapor. Tabel **Sisa di rak toko** memperlihatkan sisa tiap produk di tiap toko; merah muda berarti lebih dari 60% stoknya belum laku, dan garis merah berarti angkanya melebihi stok. Kartu hitam di bawah tabel menjumlahkan sisa semua toko. Bulan lain bisa dipilih di bagian atas.

| Tombol | Gunanya |
|---|---|
| **Isi laporan** | Mengisi sisa dan retur satu toko. |
| Ikon kamera | Mengisi laporan dari foto nota. |
| Ikon WhatsApp | Meminta toko mengirim laporannya. |
| **Perbaiki** | Membuka laporan yang angkanya janggal. |
| **Paling sepi / Terbaru / Nama** | Mengurutkan tabel. |

![Mengisi laporan sisa satu toko](docs/gambar/isi-laporan.png)

Saat mengisi, stok tiap produk sudah terhitung dan jumlah terjual muncul sendiri. **Habis** berarti sisanya 0. **Konfirmasi laporan** baru aktif setelah semua produk terisi. Laporan yang janggal tetap bisa disimpan, tetapi tagihannya ditahan. Setelah tagihan disetujui, laporannya terkunci. Kuncinya terbuka lagi kalau persetujuannya dibatalkan.

Pilihan **Dari foto** menerima JPG atau PNG sampai 5 MB; di HP kamera langsung terbuka. AI menyalin angka di nota, lalu pemilik mencocokkannya dengan foto. Angka yang kurang jelas ditandai, produk yang tidak dikenali dipilih sendiri, dan semuanya bisa diubah sebelum **Simpan laporan**. Kalau fotonya gagal dibaca, ada **Baca ulang** dan **Isi manual**.

### Agen

![Halaman Agen untuk menulis perintah](docs/gambar/agen-perintah.png)

Tempat memberi perintah dengan kalimat biasa atau memilih pekerjaan yang sudah siap. Agen tetap bekerja walau halamannya ditutup.

| Tombol | Gunanya |
|---|---|
| **Jalankan** | Mengirim perintah yang diketik. |
| **Rekap dan tagih** | Membuat draf tagihan untuk bulan yang dipilih. |
| **Hitung usulan kiriman** | Menghitung jumlah titipan untuk bulan berikutnya. |
| **Lihat jejak kerja** | Membuka langkah-langkah tugas terakhir. |
| Daftar tugas di bawah | Membuka hasil tugas sebelumnya. |

![Agen selesai merekap 15 toko](docs/gambar/agen.png)

Halaman tugas menampilkan toko sebagai peta 3D. Biru siap ditagih, merah perlu dicek, abu-abu belum lapor. **Putar ulang** mengulang animasinya, dan **Lihat data** menampilkan angka yang dipakai di setiap langkah ([contoh halaman lengkapnya](docs/gambar/agen-lengkap.png)). Kalau tugas gagal, muncul **Jalankan lagi**.

### Persetujuan

![Halaman persetujuan tagihan](docs/gambar/persetujuan.png)

Antrean draf ada di kiri. Nota dan pratinjau pesan WhatsApp untuk toko yang dipilih ada di kanan.

| Tombol | Gunanya |
|---|---|
| **Semua / Siap / Ditahan / Belum lapor** | Menyaring antrean. |
| Kotak centang | Memilih beberapa tagihan sekaligus. |
| Tanda centang | Menyetujui satu tagihan. |
| Tanda silang | Menolak tagihan dengan alasan. Draf dibuat ulang setelah laporannya diperbaiki. |
| **Setujui 12 tagihan** | Menyetujui semua yang dicentang. Angkanya mengikuti pilihan. |
| **Kirim lewat WA** | Membuka WhatsApp dengan pesan yang sudah terisi. Muncul setelah tagihan disetujui. |
| **Batal setuju** | Mengembalikan tagihan yang sudah disetujui menjadi draf. Hanya bisa selama belum ditandai terkirim. |
| Ikon printer | Mencetak nota. |

Pesan tetap dikirim oleh pemilik dari WhatsApp. Sesudahnya Takar bertanya apakah pesannya sudah terkirim. Kalau **Sudah terkirim** ditekan, jatuh tempo mulai dihitung hari itu; kalau **Belum**, tagihannya tetap berstatus disetujui.

Tautan di pesan membuka nota tanpa login. Isinya rincian barang, total, dan batas bayar. Kalau tagihannya ditolak atau totalnya berubah, tautan lama menampilkan keterangan bahwa nota tidak berlaku.

### Tagihan

![Halaman tagihan](docs/gambar/tagihan.png)

Uang yang sudah masuk dibandingkan dengan yang ditagih, per bulan. Kaleng 3D di kiri berisi satu bungkus per toko: biru sudah lunas, merah telat. **Umur piutang** mengelompokkan tagihan yang belum dibayar menurut lamanya telat.

| Tombol | Gunanya |
|---|---|
| **Tandai lunas** | Mencatat bahwa toko sudah membayar. |
| **Batalkan lunas** | Membatalkan tanda lunas yang dibuat hari itu. |
| **Ingatkan lewat WA** | Membuka WhatsApp dengan pesan pengingat untuk satu toko. |
| **Ingatkan toko yang telat** | Menampilkan semua toko yang telat untuk diingatkan satu per satu. |
| **Lihat nota** | Membuka rincian tagihan. |

### Kiriman

![Halaman kiriman](docs/gambar/kiriman.png)

Kiriman yang akan berangkat ada di atas, riwayat per bulan di bawah. Setiap kiriman punya surat jalan bernomor otomatis.

| Tombol | Gunanya |
|---|---|
| **Catat kiriman** | Memilih toko, tanggal, dan jumlah tiap produk. |
| **Draf / Sudah dikirim** | Menentukan status saat menyimpan. Draf masih bisa diubah dan belum dihitung di tagihan. |
| **Tandai dikirim** | Mengubah draf jadi terkirim. Setelah itu isinya tidak bisa diubah. |
| **Ubah** dan **Hapus** | Hanya untuk draf. |
| **Salin ke kiriman baru** | Membuat kiriman baru dengan isi yang sama. |
| **Buka surat jalan** | Membuka surat jalan. Yang sudah dikirim bisa dicetak. |

### Kiriman berikutnya

![Usulan kiriman berikutnya](docs/gambar/kiriman-berikutnya.png)

Usulan jumlah titipan bulan depan untuk tiap toko, lengkap dengan alasannya. Meja packing 3D menunjukkan satu peti per toko, dan isinya berubah saat jumlahnya diubah.

| Tombol | Gunanya |
|---|---|
| **Pakai usulan agen** | Memakai usulan, atau kembali ke jumlah bulan lalu. |
| **−** dan **+** | Mengubah jumlah per produk. |
| **Daftar perubahan / Peta laku** | Berganti antara daftar toko dan peta produk yang laku. |
| **Jadikan draf kiriman** | Menyimpan semuanya sebagai draf di halaman Kiriman. |

### Toko dan Produk

| Toko | Produk |
|---|---|
| ![Halaman toko](docs/gambar/toko.png) | ![Halaman produk](docs/gambar/produk.png) |

**Toko** menyimpan nama, pemilik, tipe, area, alamat, nomor WhatsApp, dan lokasi Google Maps. Lokasinya opsional: tempel tautan dari tombol Bagikan di Google Maps, lalu kurir bisa membukanya dari halaman Toko atau rincian kiriman. Daftarnya menampilkan persen laku dan status tagihan, ditambah peta sebaran toko. Toko yang bermasalah tampil lebih dulu.

**Produk** menyimpan harga modal, harga setor, harga jual saran, dan masa simpan. Halamannya menunjukkan untung tiap produk serta produk yang paling laku dan paling banyak sisa.

| Tombol | Gunanya |
|---|---|
| **Tambah toko / Tambah produk** | Menambah data baru. |
| Menu titik tiga | Melihat rincian, mengubah, atau menghentikan. Untuk toko, ada juga pintasan WhatsApp dan catat kiriman. |
| **Berhenti titip** / **Arsipkan** | Menyembunyikan toko atau produk tanpa menghapus riwayatnya. |
| **Aktifkan lagi** | Mengembalikan yang sudah dihentikan atau diarsipkan. |
| **Tagih ulang** | Membuka tagihan yang telat. |
| **Lihat laku per toko** | Menampilkan penjualan satu produk di tiap toko. |

### Riwayat, Pengaturan, dan Akun

| Riwayat | Pengaturan |
|---|---|
| ![Halaman riwayat](docs/gambar/riwayat.png) | ![Halaman pengaturan](docs/gambar/pengaturan.png) |

- **Riwayat** mencatat siapa melakukan apa dan kapan, baik pemilik maupun agen. Catatannya bisa dicari dan disaring, tetapi tidak bisa diubah dari aplikasi.
- **Pengaturan** berisi nama usaha, sapaan, nomor WhatsApp, lama jatuh tempo (3, 7, 14, atau 30 hari), dan pesan tagihan. Pilih gaya Sopan, Santai, atau Singkat, lalu ubah Pembuka dan Penutupnya kalau perlu. Nama toko, rincian, total, jatuh tempo, dan tautan nota terisi otomatis. Hasilnya langsung terlihat di pratinjau.
- **Akun** dipakai untuk mengganti email dan kata sandi, atau menghapus akun.

### Ada di semua halaman

| Tombol | Gunanya |
|---|---|
| Kotak cari (<kbd>Ctrl</kbd> <kbd>K</kbd> atau <kbd>/</kbd>) | Mencari halaman dan toko, atau langsung menulis perintah untuk agen. |
| Lonceng | Menampilkan laporan janggal, toko yang belum lapor, draf yang menunggu, dan tagihan telat. |
| Ikon panel (<kbd>Ctrl</kbd> <kbd>B</kbd>) | Melipat menu di kiri. |
| Nama atau foto profil di kanan atas | Membuka Pengaturan, Akun, dan **Keluar**. Di akun demo ada **Mulai ulang data demo**. |
| Menu bawah (di HP dan tablet) | Berisi Beranda, Laporan, Agen, Tagihan, dan Lainnya. Persetujuan menjadi tab **Perlu disetujui** di Tagihan. **Lainnya** berisi Kiriman, Kiriman berikutnya, Toko, Produk, Riwayat, dan Pengaturan. |

## Cara menghitung

```text
stok awal    = sisa di laporan bulan sebelumnya
terjual      = stok awal + kiriman − sisa − retur
tagihan      = terjual × harga setor
jatuh tempo  = hari tagihan ditandai terkirim + lama jatuh tempo
```

Kalau hasil terjual ada yang minus, laporannya dianggap janggal dan tagihan toko itu ditahan. Toko yang belum lapor tidak pernah dianggap sisanya 0.

Usulan kiriman dihitung per produk di tiap toko, dari persen stok yang laku:

| Laku | Usulan |
|---|---|
| Di atas 85% | Tambah 20%, dibulatkan ke atas |
| 40% sampai 85% | Jumlah tetap |
| Di bawah 40% | Kurangi 20%, dibulatkan ke bawah |
| Di bawah 30% selama tiga bulan berturut-turut | Berhenti dititipkan |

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

## Keamanan data

- Data setiap akun terpisah, dan semua halaman usaha memerlukan login.
- Tautan nota ditandatangani, jadi alamatnya tidak bisa diubah untuk mengintip nota lain. Harga modal tidak ditampilkan di nota.
- Foto nota disimpan di penyimpanan privat.
- Database dicadangkan setiap hari, dan 14 cadangan terbaru disimpan.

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

## Sistem desain

Warna, huruf, ukuran, dan komponen Takar tersusun di Wonder: 74 variabel, 13 ikon, dan 25 komponen dalam 9 papan.

**[Buka Takar Design System di Wonder](https://app.wonder.so/rieffyy/files/01a2cc60-2ee3-7c7b-a3a1-a3e892ff354e/pages/4c9024e5-2825-5b6b-806b-0b8d3b95d254)**

| Warna | Aksi dan pilihan | Kartu dan daftar |
|---|---|---|
| [![Papan warna](docs/design/papan/01-warna.png)](docs/design/papan/01-warna.png) | [![Papan aksi dan pilihan](docs/design/papan/05-aksi-dan-pilihan.png)](docs/design/papan/05-aksi-dan-pilihan.png) | [![Papan kartu dan daftar](docs/design/papan/08-kartu-dan-daftar.png)](docs/design/papan/08-kartu-dan-daftar.png) |

Semua papan dan aturan pemakaiannya ada di [docs/DESIGN.md](docs/DESIGN.md).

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
- [Aturan sistem desain](docs/DESIGN.md)

## Lisensi

[MIT](LICENSE)
