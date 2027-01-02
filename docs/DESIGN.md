# Sistem desain Takar

Acuan tampilan Takar ada di Wonder: **[Takar Design System](https://app.wonder.so/rieffyy/files/01a2cc60-2ee3-7c7b-a3a1-a3e892ff354e/pages/4c9024e5-2825-5b6b-806b-0b8d3b95d254)**. Isinya 74 variabel, 13 ikon, dan 25 komponen dalam 9 papan. Papan itu disusun dari aplikasi yang sudah berjalan, lalu dipakai sebagai acuan untuk perubahan berikutnya.

Dokumen ini hanya memuat hal yang tidak terlihat di papan: aturan pemakaian, susunan layar, adegan 3D, versi HP, dan aksesibilitas.

[Papan](#papan) · [Aturan inti](#aturan-inti) · [Pemakaian komponen](#pemakaian-komponen) · [Kerangka halaman](#kerangka-halaman) · [Tiap layar](#tiap-layar) · [Adegan 3D](#adegan-3d) · [Gerak](#gerak) · [Lebar layar](#lebar-layar) · [Aksesibilitas](#aksesibilitas) · [Tulisan dan angka](#tulisan-dan-angka) · [Mengubah desain](#mengubah-desain)

## Papan

Gambar di bawah adalah salinan papan per 31 Desember 2026. Klik untuk memperbesar.

| | | |
|---|---|---|
| [![Papan warna](design/papan/01-warna.png)](design/papan/01-warna.png)<br>**01 Warna** | [![Papan tipografi](design/papan/02-tipografi.png)](design/papan/02-tipografi.png)<br>**02 Tipografi** | [![Papan jarak, radius, dan bayangan](design/papan/03-jarak-radius-bayangan.png)](design/papan/03-jarak-radius-bayangan.png)<br>**03 Jarak, radius, bayangan** |
| [![Papan identitas](design/papan/04-identitas.png)](design/papan/04-identitas.png)<br>**04 Identitas** | [![Papan aksi dan pilihan](design/papan/05-aksi-dan-pilihan.png)](design/papan/05-aksi-dan-pilihan.png)<br>**05 Aksi dan pilihan** | [![Papan isian](design/papan/06-isian.png)](design/papan/06-isian.png)<br>**06 Isian** |
| [![Papan status dan kabar](design/papan/07-status-dan-kabar.png)](design/papan/07-status-dan-kabar.png)<br>**07 Status dan kabar** | [![Papan kartu dan daftar](design/papan/08-kartu-dan-daftar.png)](design/papan/08-kartu-dan-daftar.png)<br>**08 Kartu dan daftar** | [![Papan sampul](design/papan/00-sampul.png)](design/papan/00-sampul.png)<br>**Sampul** |

File logo ada di [`design/logo`](design/logo).

## Aturan inti

1. **Mudah dibaca dulu.** Penggunanya pemilik usaha rumahan yang membuka aplikasi di sela pekerjaan lain. Satu kartu berisi satu hal, dengan angka besar dan label dari kata sehari-hari.
2. **Hitam, putih, abu, dan satu aksen kobalt.** Merah hanya untuk hal yang janggal, telat, atau galat. Warna lain hanya boleh muncul pudar di adegan 3D.
3. **Hitam timbul berarti tindakan utama** atau halaman yang sedang dibuka. **Kobalt timbul berarti pekerjaan agen.**
4. **Paling banyak satu kartu kobalt per layar**, untuk hal yang paling mendesak.
5. **Status selalu ditulis dengan kata.** Warna dan ikon hanya membantu.
6. **Toko yang belum lapor tidak pernah ditampilkan sebagai 0.** Tandanya bingkai putus-putus.
7. **Angka dihitung sistem, bukan AI.** Agen menyusun pekerjaan dan kalimatnya, sedangkan rumusnya ada di kode.
8. **Agen selalu memakai maskotnya**, bukan ikon kilau yang umum dipakai untuk AI.
9. **Toko ditandai ikon warung, bukan singkatan nama**, dan nama lengkapnya tertulis di dekatnya.

## Pemakaian komponen

| Keperluan | Komponen | Catatan |
|---|---|---|
| Tindakan utama di layar | Tombol hitam | Satu per layar. Tulisannya menyebut hasil, misalnya "Simpan laporan". |
| Meneruskan kerja agen | Tombol kobalt | Misalnya "Buka persetujuan". |
| Tindakan kedua dan membatalkan | Tombol putih dan tombol halus | |
| Pekerjaan yang menunggu di Beranda | Kartu Tugas | Yang janggal didahulukan, lalu yang belum lapor, lalu yang telat bayar. |
| Status tagihan dan kiriman | Pil Status | Draf, disetujui, terkirim, lunas, janggal, ditolak. |
| Pilihan 2 sampai 5 tampilan | Segmen | Untuk nyala atau mati, pakai Saklar. |
| Jumlah barang | Stepper | Bisa ditekan atau diketik. |
| Data belum ada | Keadaan Kosong | Satu judul, satu kalimat, satu tombol. |
| Gagal memuat atau menyimpan | Kotak Galat | Ditaruh di dekat sebabnya. Isian tidak hilang dan ada "Coba lagi". |
| Kabar setelah tindakan | Toast | Kata kerjanya sama dengan tombol yang ditekan. |

Dialog, menu bawah HP, peta panas, dan kalender ada di aplikasi, tetapi belum digambar di Wonder. Acuannya masih kode di [`resources/css`](../resources/css) dan [`resources/js/Components/Takar`](../resources/js/Components/Takar).

## Kerangka halaman

- **Laptop:** menu di sisi kiri, isi di panel abu. Menu terbagi tiga: pekerjaan harian, data (toko dan produk), lalu riwayat dan pengaturan.
- **Bilah atas:** pencarian (Ctrl K), tanggal, notifikasi, dan menu akun.
- **HP dan tablet:** menu pindah ke bawah dengan lima tujuan, yaitu Beranda, Laporan, Agen, Tagihan, dan Lainnya. Tagihan punya dua tab, Perlu disetujui dan Sudah dikirim. Kiriman, Toko, Produk, Riwayat, dan Pengaturan ada di Lainnya.
- **Kepala halaman:** judul, satu kalimat penjelas, lalu tindakan utama.
- **Angka di samping menu:** merah untuk laporan yang belum masuk dan tagihan telat, kobalt untuk yang menunggu persetujuan.

## Tiap layar

Fungsi tiap tombol dijelaskan di [README](../README.md#panduan-tiap-halaman). Tabel ini mencatat apa yang harus paling menonjol.

| Layar | Pertanyaan yang dijawab | Yang ditonjolkan |
|---|---|---|
| Masuk | Bagaimana cara mencobanya? | Form, tombol "Coba demo", dan warung 3D di laptop |
| Beranda | Apa yang harus dikerjakan hari ini? | Kartu tugas, dengan yang paling mendesak berwarna kobalt |
| Laporan sisa | Toko mana yang belum beres? | Satu petak untuk tiap toko dan daftar yang belum beres |
| Agen | Apa hasil kerja agen dan apa langkah berikutnya? | Ucapan agen dengan satu tindakan di sampingnya |
| Detail tugas agen | Toko mana yang diperiksa dan apa yang ditemukan? | Pulau titipan 3D dan jejak kerja tiap langkah |
| Persetujuan | Tagihan ini benar atau tidak? | Nota kertas dengan stempel keputusan |
| Tagihan | Uang mana yang belum masuk? | Kaleng 3D yang terisi sesuai uang masuk |
| Kiriman | Apa yang berangkat berikutnya? | Surat jalan yang terisi selama jumlahnya diketik |
| Kiriman berikutnya | Berapa yang dikirim ke tiap toko? | Meja packing 3D dan daftar perubahan |
| Toko dan Produk | Mana yang perlu perhatian? | Tabel, dengan yang bermasalah didahulukan |
| Nota publik | Berapa yang harus dibayar toko ini? | Satu nota tanpa perlu masuk |

## Adegan 3D

Adegan 3D dipakai untuk memperlihatkan data dan tidak pernah jadi satu-satunya cara membacanya. Angka dan tindakannya selalu ada juga di daftar biasa.

| Adegan | Artinya |
|---|---|
| Pulau titipan (Detail tugas agen) | Satu warung untuk satu toko. Warnanya berubah sesuai hasil pemeriksaan. |
| Kaleng tagihan (Tagihan) | Satu bungkus untuk satu tagihan, tingginya sebanding dengan rupiahnya. |
| Meja packing (Kiriman berikutnya) | Satu peti untuk satu toko. Satu pak mewakili 5 pcs. |
| Warung malam (Masuk) | Hiasan. Pintunya terbuka saat form terisi. |

Tur agen di pulau titipan adalah tayangan ulang hasil pemeriksaan. Agen yang sebenarnya memeriksa semua toko sekaligus.

Three.js dimuat hanya di halaman yang memakainya. Kalau WebGL tidak tersedia atau adegannya belum siap dalam 3,5 detik, halaman memakai tampilan 2D dengan data yang sama. Kualitas gambar turun bertahap di perangkat yang lambat.

## Gerak

- Gerak menjawab tindakan pengguna, misalnya stempel jatuh saat tagihan disetujui atau bungkus masuk kaleng saat tagihan lunas.
- Tidak ada gerak yang menahan pengguna. Tayangan agen bisa dilewati.
- Pengaturan "kurangi gerakan" di perangkat dihormati.

## Lebar layar

| Lebar | Susunan |
|---|---|
| 1360 px ke atas | Menu lengkap, bisa diciutkan dengan Ctrl B |
| 1100 sampai 1359 px | Menu tinggal ikon |
| 768 sampai 1099 px | Menu di bawah, panel kanan turun ke bawah isi |
| Di bawah 768 px | Satu kolom, tabel diringkas, dialog jadi lembar dari bawah |

Halaman tidak boleh bergeser ke samping di lebar berapa pun.

## Aksesibilitas

- Teks diusahakan berkontras 4,5:1 atau lebih. Warna `tinta-3` memenuhinya hanya di atas putih, jadi di latar abu pakai `tinta-2`.
- Semua tindakan bisa dilakukan dengan keyboard, dan fokusnya terlihat sebagai garis kobalt 2 px.
- Tombol yang hanya berisi ikon punya nama untuk pembaca layar.
- Perubahan penting diumumkan ke pembaca layar, misalnya langkah agen dan hasil persetujuan.
- Adegan 3D disembunyikan dari pembaca layar kalau datanya sudah ada di daftar.

## Tulisan dan angka

- Bahasa Indonesia sehari-hari: "Setujui", bukan "Approve"; "Belum lapor", bukan "Pending".
- Pesan galat menyebut apa yang terjadi dan apa yang bisa dilakukan.
- Tidak memakai huruf besar semua dan tidak memakai emoji, kecuali di pesan WhatsApp.
- Uang ditulis `Rp 1.250.000`, jumlah `48 pcs`, persen `72%`, tanggal `28 Des 2026`, jam `14.05`.

## Mengubah desain

Wonder tidak tersambung otomatis ke kode. Urutan mengubahnya:

1. Ubah variabel atau komponen di Wonder.
2. Samakan kodenya. Variabel aplikasi ada di [`resources/css/takar.css`](../resources/css/takar.css) dan [`tailwind.config.js`](../tailwind.config.js).
3. Ekspor ulang papannya ke [`design/papan`](design/papan). Wonder tidak menyimpan riwayat versi, jadi salinan di repo ini yang menjadi catatannya.

Tiga hal di Wonder masih berbeda dengan aplikasi: bayangan digambar langsung di komponen dan bukan variabel, gradasi kartu tugas kobalt lurus dari atas ke bawah (di aplikasi miring), dan pesan galat di Kolom Isian belum berikon.
