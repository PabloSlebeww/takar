# QA production Takar

Uji akhir sebelum Tech League 2026 terhadap https://takar-production.up.railway.app (Railway, MySQL, bucket S3, DeepSeek, Brevo).
Rencana: `docs/superpowers/plans/2026-12-26-takar-e-qa.md`. Tanggal uji: 26 sampai 27 Desember 2026.

Keterangan hasil: **Lulus**, **Temuan** (sudah diperbaiki, lalu diulang sampai lulus), **Menunggu** (butuh pemilik atau tanggal tertentu).

## Ringkasan

| Bagian | Hasil |
|---|---|
| Suite tes SQLite dan MySQL | Lulus (SQLite 214 + 1 lewati; MySQL 210/210 di Task 1) |
| Alur juri di laptop 1366 | Lulus setelah 2 temuan diperbaiki |
| Pengguna baru sungguhan (email, WA, Kirim) | Menunggu pemilik |
| Kegagalan layanan AI | Lulus (diuji lokal, lihat catatan) |
| Lupa kata sandi lewat email | Menunggu pemilik (butuh kotak masuk sungguhan) |
| Isolasi dua akun | Lulus |
| Pergantian bulan 1 Januari 2027 | Menunggu tanggal |
| Redeploy dan worker dihentikan di tengah tugas | Lulus |
| Cadangan dan pemulihan | Lulus |
| Pemindaian browser (kelancaran, semua tombol, 8 lebar layar) | Lulus setelah 6 temuan diperbaiki |

## Task 1: bersih dari sisa prototipe

- **Temuan (MySQL):** 19 tes gagal di MySQL. `Gudang::mulaiJalankanTugas` memakai jumlah baris hasil UPDATE, padahal MySQL menghitung 0 bila `updated_at` tidak berubah (tugas diambil worker di detik yang sama dengan dibuat). Akibatnya runner agen diam dan tugas menggantung sampai dianggap basi. Diperbaiki: cek ada dulu, baru perbarui. Setelahnya MySQL 210/210.
- Sisa prototipe (`PembacaNota`, `jamMulai`, `GudangSesi`, `LLM_TIRUAN`, durasi tiruan) sudah tidak ada. `docs/DATA-DUMMY.md` dan `docs/DESIGN.md` diperbarui.

## Task 2: alur pengguna di URL publik

### Juri (laptop 1366, "Coba demo")

Lulus: 13 halaman terbuka dengan data, Agen "Rekap dan tagih November" membuat 12 draf, 12 disetujui, tautan WhatsApp terbuka tanpa nomor tujuan, nota publik terbuka tanpa login.

- **Temuan:** Beranda kosong (TypeError) setelah "Mulai ulang data demo". Penyebab: navigasi Inertia mempertahankan state lama yang menunjuk produk yang sudah tidak ada. Diulang di production (gagal), diperbaiki (`preserveState: false` dan pilihan produk jatuh ke produk terlaris), diulang di production (lulus, toast tampil).
- **Temuan:** tidak ada jalan di Takar untuk mengganti email, mengganti kata sandi, atau menghapus akun. Yang ada hanya halaman `/profile` bawaan Breeze yang tidak ditautkan dan berbahasa Inggris, dan menghapus akun di sana tidak ikut menghapus data usaha dan foto nota di bucket. Diperbaiki: halaman **Akun** (`/akun`) di menu akun, pesan berbahasa Indonesia, hapus akun lewat `HapusData` (data dan foto nota). `/profile` dialihkan. 9 tes baru (`AkunTest`).
- **Temuan:** Beranda galat bila semua produk diarsipkan (daftar produk kosong). Diperbaiki di kartu penjualan produk.

Tangkapan: [Beranda 1440](qa/beranda-1440.png), [Persetujuan 1440](qa/persetujuan-1440.png), [Tugas agen 1440](qa/agen-tugas-1440.png), [Akun demo](qa/akun-demo-1440.png), [Nota publik di HP](qa/nota-publik-390.png).

### Pengguna baru sungguhan (HP 390)

Menunggu pemilik: butuh alamat email yang bisa dibuka, nomor WhatsApp tim untuk toko uji, dan ketukan Kirim di WhatsApp. Langkahnya ada di rencana E Task 2 Step 1.

### Kegagalan

- **Layanan AI menolak kunci** (diuji lokal dengan kunci salah sungguhan, DeepSeek menjawab 401):
  - Baca foto: foto tetap tersimpan, kotak merah "Agen belum bisa membaca foto ini. Layanan AI menolak kunci API.", tombol Isi manual dan Coba baca lagi.
  - Agen: tugas berhenti dengan "Agen berhenti. Layanan AI menolak kunci API." dan tombol Jalankan lagi; tidak ada draf setengah jadi.
  - Kunci production tidak dimatikan karena akan mengganggu juri yang sedang mencoba. Kode dan layanan AI-nya sama.
  - Tangkapan: [baca foto gagal](qa/gagal-baca-foto.png), [agen berhenti](qa/gagal-agen.png).
- **Lupa kata sandi:** menunggu pemilik (email harus tiba di kotak masuk sungguhan). Pengiriman email verifikasi lewat Brevo sudah terbukti di rencana C.

## Task 3: waktu, isolasi, ketahanan

- **Isolasi dua akun (production, dua akun demo):** lulus. Tidak ada ID yang sama. Akun B membuka laporan, ubah kiriman, dan berkas foto milik A: 404. Semua perubahan dari B ke data A: 404 atau dialihkan tanpa efek. Data A tidak berubah.
- **Pergantian bulan:** `PeriodeAktifTest` hijau di SQLite dan MySQL. Pemeriksaan di production pada 1 Januari 2027 (Laporan sisa dan Persetujuan akun demo masih menampilkan Desember dan bisa diproses) menunggu tanggalnya.
- **Redeploy saat agen bekerja:** 8 tugas melewati pergantian kontainer; semuanya selesai, tidak ada `failed_jobs`.
- **Worker dihentikan di tengah tugas (SIGTERM):**
  - Dihentikan sebelum langkah pertama: tugas tetap menunggu dan diambil worker baru, tidak gagal.
  - Dihentikan saat langkah pertama: worker menyelesaikan tugas dulu (pcntl, batas 300 detik), hasil 12 draf menunggu keputusan; worker baru langsung berjalan.
- **Cadangan dan pemulihan:** `takar:cadangkan` di kontainer (283 KB), berkas dari bucket dipulihkan ke `takar_pulih`, 10 tabel sama persis dengan production, lalu `takar_pulih` dihapus. Dicatat di `docs/PEMULIHAN.md`.

## Task 4: pemindaian browser

Skrip uji Playwright: fase A (kelancaran pindah halaman dan buka-tutup sidebar), B (klik semua tombol dan tautan di tiap halaman), C (pindai tumpuk, terpotong, keluar kartu, geser samping, galat konsol). Dijalankan di server lokal dengan build yang sama, lalu A dan C diulang di URL publik setelah perbaikan dideploy. B hanya lokal karena mengklik setujui, hapus, dan kirim (di production itu menghabiskan kuota Coba demo).

| Fase | Tempat | Hasil |
|---|---|---|
| A | URL publik | Lulus: 0 galat; pindah halaman 0,2 sampai 0,4 detik; frame patah 1 sampai 2 kali hanya saat adegan 3D dimuat |
| B | Lokal | Lulus: 16 halaman ditambah bilah atas, 0 galat konsol |
| C | Lokal dan URL publik | Lulus: 128 kombinasi (15 halaman ditambah login, lebar 1920, 1440, 1366, 1280, 1024, 768, 390, 320), 0 galat konsol, 0 halaman bergeser ke samping |

Tangkapan layar penuh semua halaman di 1440 dan 390 (termasuk orientasi, nota publik, Riwayat, Agen, Pengaturan, Akun) dibuka satu per satu.

### Temuan dan perbaikan

- **Tombol Rekap dan tagih memakai bulan yang salah.** Tombol di Beranda dan perintah di palet memakai bulan kalender. Pada 27 Desember tombol itu meminta agen merekap Desember, yang belum punya laporan sisa, padahal bulan tagihan yang sedang dikerjakan November. Kini memakai bulan tagihan aktif (tes `test_semua_halaman_menerima_bulan_tagihan_aktif`; perintah yang terkirim dicek di browser).
- **Login tidak bisa di HP 320.** Saat Masuk ditekan, kotak kata sandi lepas fokus dan ucapan maskot berganti. Balon ucapan pindah dari samping ke bawah maskot, form bergeser di tengah ketukan, dan Masuk tidak terklik. Kini balon berlebar tetap dan tingginya dicadangkan; login dicek di 320, 340, 360, 375, 390, 414, 480, dan 768. [Tangkapan login 320](qa/login-320.png).
- **Jatuh tempo pratinjau mundur satu hari.** Pratinjau pesan di Pengaturan menulis 2 Jan untuk tagihan 27 Des dengan tempo 7 hari (konversi zona waktu di browser WIB). Kini 3 Jan, sama dengan Persetujuan.
- **Draf kiriman yang lewat tanggal ditulis "Berangkat hari ini".** Kini "Lewat N hari" berwarna merah. [Tangkapan](qa/kiriman-lewat-tanggal.png).
- **Kepala Beranda menulis "November hampir selesai" di akhir Desember.** Kini "Tagihan November belum selesai." bila bulan tagihan sudah lewat.
- **Layar 320:** balon pesan WhatsApp di Persetujuan melebar keluar kartu (halaman bergeser 6 px ke samping), dan alasan berhenti titip di Kiriman berikutnya terpotong. Keduanya diperbaiki dan dipindai ulang.

### Bukan masalah (sudah diperiksa)

- Label toko di adegan 3D Kiriman berikutnya yang tidak bisa diklik: label yang bertabrakan sengaja disembunyikan dan muncul lagi saat difokus keyboard.
- Baris chip filter Beranda melewati tepi layar HP: baris itu memang digeser ke samping.
- Alamat dan status toko di daftar Toko terpotong dengan elipsis di 320: disengaja, status telat didahulukan.
- Dua titik toko di peta Toko berimpit sehingga satu tidak bisa diklik (minor, ditunda): tokonya tetap bisa dibuka dari daftar.

## Yang masih menunggu

1. **Pemilik:** uji pengguna baru sungguhan (Task 2 Step 1) dan lupa kata sandi. Butuh email yang bisa dibuka, nomor WhatsApp tim, dan ketukan Kirim.
2. **1 Januari 2027:** buka Laporan sisa dan Persetujuan akun demo di production; bulan Desember harus masih tampil dan bisa diproses.

