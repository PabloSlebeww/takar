# Naskah video demo Takar

Durasi sasaran 2,5 sampai 3 menit. Satu alur utuh, dari masuk sampai tagihan dikirim. Narasi bahasa Indonesia, santai tapi jelas.

## Persiapan sebelum merekam

- Chrome, jendela 1440 × 900 (atau 1366 × 768), zoom 100%. Matikan notifikasi Windows dan tutup tab lain.
- Buka https://takar-production.up.railway.app dalam jendela samaran supaya mulai dari halaman masuk.
- Siapkan foto nota `tests/fixtures/nota/04.jpg` di desktop. Hanya foto ini yang memuat keenam produk akun demo dengan angka yang masuk akal untuk Warung Bu Sari; foto lain bisa terbaca kosong atau janggal. Kertasnya bertuliskan "Kedai Mang Ujang"; Takar hanya membaca baris produk, bukan nama toko di kertas, jadi tidak perlu disebut di narasi.
- WhatsApp Web boleh masuk atau tidak. Yang direkam cukup tab WhatsApp yang terbuka dengan pesan terisi; jangan menekan kirim ke nomor contoh.
- Rekam dulu sekali tanpa suara untuk latihan. Bila data sudah berubah, pakai menu akun, **Mulai ulang data demo**, sebelum rekaman akhir.

## Adegan

| Waktu | Layar | Yang diklik | Narasi |
|---|---|---|---|
| 0:00 | Halaman masuk | Tidak ada, biarkan adegan toko 3D bergerak | "Banyak usaha makanan rumahan menitipkan dagangan ke warung dan kantin. Tiap akhir bulan, pemiliknya harus menanyakan sisa barang ke setiap toko, menghitung, lalu menagih satu per satu." |
| 0:15 | Halaman masuk | **Coba demo** | "Takar merapikan pekerjaan itu. Juri bisa langsung mencoba lewat Coba demo; setiap pengunjung mendapat data contoh sendiri." |
| 0:25 | Beranda | Arahkan kursor ke kartu tagihan dan daftar yang perlu dikerjakan | "Beranda menunjukkan yang perlu dikerjakan hari ini: tagihan bulan lalu yang belum selesai dan toko yang belum melaporkan sisa." |
| 0:40 | Laporan sisa | Pilih **Warung Bu Sari** (belum lapor), pilih cara foto, unggah `04.jpg` | "Laporan sisa bisa diketik, atau cukup difoto. AI membaca angka di nota…" |
| 0:55 | Hasil baca foto | Periksa angka, perbaiki satu bila perlu, **Simpan laporan** | "…tapi pemilik tetap memeriksanya sebelum disimpan. Kalau AI salah baca, angkanya tinggal diubah." |
| 1:10 | Beranda | **Rekap dan tagih** | "Sekarang bagian yang paling makan waktu. Saya minta agen merekap dan menagih semua toko." |
| 1:15 | Agen | Biarkan langkah-langkah muncul; potong bagian menunggu saat menyunting | "Agen mengambil data kiriman dan laporan sisa, menghitung yang terjual, menahan toko yang laporannya janggal, lalu membuat draf tagihan. Semua angka dihitung aplikasi, bukan dikarang AI, dan setiap langkahnya terlihat." |
| 1:45 | Persetujuan | Buka satu nota, tunjuk rincian, **Setujui tagihan ini** | "Tidak ada tagihan yang terkirim tanpa persetujuan pemilik. Saya periksa notanya, lalu setujui." |
| 2:00 | Persetujuan | **Kirim lewat WA**, tampilkan tab WhatsApp yang terbuka | "Satu ketukan membuka WhatsApp dengan pesan yang sudah terisi, lengkap dengan tautan nota yang bisa dibuka toko tanpa akun." |
| 2:15 | Tagihan | Tunjuk tagihan telat dan tombol pengingat, lalu **Tandai lunas** satu tagihan | "Di halaman Tagihan, yang lewat jatuh tempo langsung terlihat dan bisa diingatkan. Begitu uang masuk, tandai lunas." |
| 2:30 | Kiriman berikutnya | Gulir pelan | "Takar juga mengusulkan jumlah kiriman bulan depan dari penjualan tiga bulan terakhir, supaya barang tidak banyak kembali." |
| 2:40 | Riwayat | Saring **Perintah agen** | "Semua perubahan tercatat, termasuk yang dikerjakan agen." |
| 2:50 | Beranda | Tidak ada | "Takar: titip jual makanan rumahan, tanpa rekap manual." |

## Bila ada kendala saat merekam

- **AI lambat membaca foto**: tunggu sampai selesai, atau pakai **Isi manual** dan katakan "kalau foto tidak jelas, angkanya bisa diketik". Potong bagian menunggu saat menyunting.
- **Agen berhenti dengan pesan galat**: rekam pesannya, tekan **Jalankan lagi**. Ini sekaligus menunjukkan bahwa kegagalan AI tidak merusak data.
- **Tombol Coba demo menolak**: batasnya 10 akun demo per jam per alamat IP. Pakai akun demo yang sudah dibuat, atau tunggu sebentar.
- **Tagihan sudah habis disetujui di rekaman latihan**: menu akun, **Mulai ulang data demo**, lalu ulangi dari Beranda.
