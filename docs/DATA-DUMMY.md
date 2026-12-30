# Data contoh akun demo

> Diperbarui 28 Desember 2026 (rencana E). Data pelanggan tidak pernah memakai data contoh: akun baru mulai kosong dan diisi lewat orientasi (`/mulai`).

## Akun demo

- **Dari mana:** tombol **Coba demo** di layar masuk (`POST /demo`, `DemoController::mulai`). Setiap pengunjung mendapat akun sendiri, jadi juri tidak saling menimpa data. Batasnya 10 akun per jam per IP.
- **Isi:** `IsiDemo::isi($user, now())` menulis data contoh `IsiAwal::buat()` ke tabel biasa (produk, toko, kiriman, laporan sisa, tagihan, tugas agen, pengaturan). Datanya digeser sehingga bulan tagihan terbaru = bulan lalu, dan tidak ada kejadian di masa depan.
- **Tanpa draf bulan terbaru:** 12 toko sudah lapor, tetapi draf tagihannya belum ada (`draf: false`). Pengunjung menekan **Rekap dan tagih** supaya agen membuatnya. Tes memakai data lengkap dengan 12 draf.
- **Mulai ulang:** menu akun, "Mulai ulang data demo" (`POST /demo/ulang`): hapus data akun (`HapusData::akun`), lalu isi lagi. Hanya untuk akun demo.
- **Dihapus otomatis:** `takar:bersihkan-demo` tiap hari pukul 03.00 menghapus akun demo berumur lebih dari 7 hari, beserta data dan foto notanya.
- **Penanda:** `users.is_demo = true`, email `demo-xxxxxxxxxx@demo.takar`, kata sandi acak yang tidak dipakai.

## Yang dibatasi di akun demo

- **Tanpa email:** alamatnya buatan. Akun demo dianggap sudah verifikasi, dan tidak ada reset kata sandi.
- **Tanpa orientasi:** `PerluOrientasi` melewati akun demo, jadi langsung masuk Beranda.
- **WhatsApp ke toko:** nomor toko contoh sintetis (`62812000001NN`). Semua tautan WhatsApp di akun demo (kirim tagihan, minta laporan, buka chat toko) terbuka tanpa nomor tujuan (`Ringkasan::wa`, `format.js`), sehingga tidak ada pesan yang sampai ke orang sungguhan.
- **Nota publik:** nota dari akun demo tidak menampilkan tombol "Hubungi" (`waUsaha` kosong).
- **AI sungguhan:** baca foto nota dan agen memakai DeepSeek dan kuota harian yang sama dengan akun biasa (40 per akun per hari, 10 per menit).

## Sumber data contoh

| Berkas | Isi |
|---|---|
| `app/Support/ContohData.php` | Nama dan angka contoh yang ditulis tangan: pemilik (Naffy, "Keripik & Kue Naffy"), 6 produk, 15 toko di Bandung, kiriman Oktober sampai Desember 2026, laporan janggal, toko sepi, tagihan terbuka |
| `app/Support/IsiAwal.php` | Menyusun data contoh menjadi bentuk data aplikasi, termasuk riwayat tugas agen contoh (durasi langkahnya tetap, bukan hasil AI) |
| `app/Support/IsiDemo.php` | Menggeser tanggal lalu menulis ke database |
| `database/seeders/DatabaseSeeder.php` | Satu akun demo tetap untuk komputer pengembang (`config/takar.php`, `TAKAR_DEMO_*`). **Jangan jalankan `--seed` di production.** |

`ContohData` dan `IsiAwal` hanya dipakai `IsiDemo` (dan tes). Kode aplikasi lain membaca database lewat `Gudang`.

## Jangan dipakai pelanggan

- Nama toko, pemilik, alamat, titik lokasi, dan nomor WhatsApp contoh: semuanya karangan.
- Harga setor dan harga modal contoh: karangan, bukan harga pasar.
- Riwayat tugas agen contoh: ditulis dari jalur tool yang sama dengan agen sungguhan, tetapi tanpa memanggil AI.
- Foto nota uji di `tests/fixtures/nota/`: nota tiruan untuk uji akurasi (lihat README di folder itu).

## Wajib diisi pelanggan

Diminta orientasi (`/mulai`) sebelum halaman lain terbuka: nama usaha, nama pemilik, sapaan (Ibu/Bapak), WhatsApp pemilik, minimal satu produk (nama, harga setor), dan minimal satu toko (nama, jenis, area, WhatsApp). Harga modal dan titipan awal boleh diisi belakangan.
