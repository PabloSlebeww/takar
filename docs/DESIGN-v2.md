# Takar: Design System v2

> **Status:** v2.1, 23 Desember 2026 (tampilan dibuat lebih dekat ke referensi: bingkai aplikasi, menu gelap, kartu lime, tombol berbulatan panah). Menggantikan `DESIGN-v1.md` (disimpan sebagai arsip).
> **Acuan perilaku dan data:** `PRD Agen Konsinyasi UMKM - Tech League 2026 (4).md`.
> **Referensi gaya:** `docs/referensi-gambar-design/` (16 gambar, lihat §2).
> **Sampel hidup:** `docs/design/sampel.html`. Buka di browser, pindah layar lewat tab di atas
> (`#beranda`, `#foto`, `#agen`, `#persetujuan`). Datanya sintetis sesuai skenario demo PRD.
> **Aturan untuk pembangun (manusia atau AI):** pakai token dan komponen di sini persis.
> Kalau ada yang tidak tertulis, pakai komponen terdekat, lalu catat di §15 "Celah".

---

## Aturan inti

1. **Tema terang dalam bingkai.** Aplikasi duduk di bingkai `#F3F4F0` bersudut 36 di atas latar `#DFE2DC`. Kartu putih bersudut 28.
2. **Satu keluarga huruf: Hanken Grotesk.** Judul dan angka besar bobot 400 dengan spasi huruf rapat, label 600, teks 400.
   Semua angka `tabular-nums`. Teks terkecil 13px.
3. **Lime adalah warna merek dan agen.** `#D3F36B` dipakai untuk menu aktif, kartu Agen, simpul langkah yang berjalan,
   hasil baca foto, dan tombol yang meneruskan kerja agen. Oranye `#FF6B2C` hanya untuk hal yang perlu perhatian (janggal, telat, notifikasi).
4. **Hitam berarti keputusanmu.** Tombol utama berupa pil hitam dengan bulatan putih berpanah di kanan. Satu layar hanya punya satu tombol utama.
5. **Arsir berarti belum ada datanya.** Toko yang belum lapor, angka perkiraan, dan slot kosong digambar dengan
   arsir diagonal, tidak pernah dengan angka 0.
6. **Status selalu berupa ikon, teks, dan warna.** Warna saja tidak pernah cukup.
7. **Agen harus terlihat bekerja.** Setiap langkah tampil sebagai simpul pada *Jalur* (§4.1), lengkap dengan
   nama tool, ringkasan input dan output, serta durasi.
8. **Angka uang tidak dianimasikan.** Angka uang selalu rata kanan dan memakai format `Rp 1.250.000`.
9. **Tidak ada data hiasan.** Persen kenaikan, grafik, dan rating hanya boleh tampil kalau berasal dari database.
10. **Dirancang di 1280×720**, ukuran rekaman video demo, lalu disesuaikan ke 390 (HP) dan 1440.

---

## 1. Karakter

Takar membantu produsen rumahan seperti Bu Rina (15 toko titipan) menakar tiga hal: berapa yang laku,
berapa yang ditagih, dan berapa yang dikirim berikutnya. Rasanya harus seperti **meja timbang yang bersih
dengan asisten yang bekerja di depan mata**. Angka dibuat lapang dan tipis, sedangkan keputusan dibuat
tegas dan hitam.

| Sifat yang diminta | Wujudnya di Takar |
|---|---|
| Modern | Bilah navigasi pil yang melayang, kartu 24px, angka tipis besar, banyak ruang kosong |
| Eksploratif | Jalur agen dengan benang yang menyebar ke 15 toko, rak toko berupa butir, arsir untuk data kosong, gerbang persetujuan bertakik |
| Mudah dipahami | Kalimat utuh di atas setiap angka, satu tombol utama, istilah sehari-hari ("belum lapor", bukan "pending") |

**Beda dengan v1:** v1 memakai sidebar, oranye, Plus Jakarta Sans, dan gelas takar.
v2.1 memakai **bingkai aplikasi**, **menu atas gelap dengan pil lime**, **kartu berwarna (lime, hitam, oranye lembut)**,
**ubin ikon**, **grafik batang berarsir dengan label pil gelap**, dan **Jalur agen** sebagai ciri utama.

---

## 2. Referensi: apa yang diambil

Latar berwarna di sekeliling mockup Dribbble adalah bingkai presentasi, jadi tidak ikut diambil.

| No | Referensi | Yang diambil | Dipakai di |
|---|---|---|---|
| 1 | Tally (Cash Flow) | Judul besar tipis dengan kalimat penjelas, baris tagihan yang bisa dibuka beserta alasan dan aksi | Beranda, Persetujuan |
| 2 | Finexy | Tombol hitam berdampingan dengan tombol sekunder, tabel tenang dengan titik status | Tagihan, Riwayat |
| 3 | Invoice gelap | Pola daftar kiri dan detail kanan, pil status kecil, satu aksen terang di atas gelap | Persetujuan, konsol agen |
| 4 | Calescence | Navigasi atas berbentuk pil, tombol ikon bundar ↗, batang membulat | Kerangka, Beranda |
| 5 | PulseTrack | Angka besar dengan titik status ("34 ● Aktif"), kartu lime untuk yang sedang berjalan | Beranda, Agen |
| 6 | Orbix | Kotak "tanya saya apa saja" | Bilah perintah agen |
| 7 | Healthsnap | Batang berarsir untuk data yang belum ada, kartu gelap bertekstur garis | Arsir, konsol agen |
| 8 | Teknova | Bayangan sangat halus, ringkasan di kanan | Beranda |
| 9 | Analitik biru | Matriks sel kecil sebagai ringkasan banyak hal | Rak toko (§4.2) |
| 10 | Product list | Strip statistik di atas daftar, pengukur kecil per baris | Produk, Kiriman berikutnya |
| 11 | Kasir D.CC | Tombol tambah dan kurang qty, panel ringkasan di kanan | Form kiriman |
| 12 | Orders D.CC | Tab filter berbentuk pil dengan jumlah | Tagihan |
| 13 | EHR | Benang melengkung dari satu titik ke banyak tujuan | Jalur agen (§4.1) |
| 14 | Fingoals | Pil gelap di atas grafik, sel bundar berarsir | Kiriman berikutnya |
| 15 | Hiddenfolk | Struk dengan format Rupiah, kartu invoice kecil | Nota tagihan (§4.4) |
| 16 | Kardiologi | Simpul ikon pada garis, kartu menempel ke simpul, takik pada judul | Jalur agen, gerbang persetujuan |

---

## 3. Token

### 3.1 Warna

| Token | Hex | Dipakai untuk |
|---|---|---|
| `latar` | `#DFE2DC` | Di luar bingkai aplikasi (desktop) |
| `bingkai` | `#F3F4F0` | Bingkai aplikasi, latar halaman di HP |
| `kartu` | `#FFFFFF` | Kartu, tombol ikon, isian |
| `lekuk` | `#F1F2EE` | Blok di dalam kartu, langkah agen, ubin ikon, tab nonaktif |
| `garis` | `#E3E5DF` | Garis pemisah, kontur tombol putih |
| `tinta` | `#141613` | Teks, tombol utama, menu atas, kartu gelap, baris terpilih |
| `tinta-2` | `#5A5F57` | Teks pendukung |
| `tinta-3` | `#7A7F76` | Label kecil (13px ke atas) |
| `lime` | `#D3F36B` (hover `#C2E655`, lembut `#F1FBD3`) | Merek, menu aktif, kartu Agen, simpul berjalan, hasil baca foto, tombol agen |
| `oranye` | `#FF6B2C` (lembut `#FFE7DC`, teks `#C8481A`) | Janggal, telat bayar, titik notifikasi, badge menu |
| `lunas` | `#1E8A4F` / `#DCF2E4` | Disetujui, lunas |
| `tunggu` | `#A87300` / `#FFF2CC` | Draf, menunggu persetujuan |
| `biru` | `#3461E0` / `#E3EAFD` | Terkirim lewat WA |

- **Warna produk** (ubin ikon produk): balado `#FF6B2C`, original `#D9A520`, nastar `#C2853A`, kastengel `#9C6B22`, rempeyek `#7D623B`, opak `#66723F`.
- **Avatar toko**: inisial putih di lingkaran berwarna (`#C2853A`, `#3461E0`, `#7C8B3A`, `#B07A2A`, `#1E8A4F`, `#6B4FD3`). Toko janggal selalu oranye, toko belum lapor putih berkontur.
- **Arsir**: `repeating-linear-gradient(135deg, rgba(20,22,19,.12) 0 1.5px, transparent 1.5px 6px)` di atas `lekuk`.
- **Bayangan** `0 1px 2px rgba(20,22,19,.04), 0 10px 30px -14px rgba(20,22,19,.14)` hanya untuk tombol ikon, pil akun, dan pemilih periode di atas bingkai.

### 3.2 Tipografi

Font **Hanken Grotesk** (Google Fonts, bobot 300, 400, 500, 600). Fallback `ui-sans-serif, system-ui`.

| Peran | Ukuran / tinggi baris | Bobot | Contoh |
|---|---|---|---|
| Angka pahlawan | 64/64 (HP 44) | 300, spasi huruf −0,03em | `Rp 5.038.000` |
| Judul halaman | 40/44 (HP 30) | 300, −0,02em | "Persetujuan tagihan" |
| Judul kartu | 20/26 | 500 | "Rak toko Desember" |
| Angka kartu | 32/36 | 300 | `12` |
| Teks | 15/22 | 400 | Kalimat penjelas |
| Teks kecil | 13/18 | 400 atau 500 | Label, meta |
| Kode tool | 13/18 | 500 + `font-variant-ligatures: none` | `hitung_rekap` |

- Huruf kapital hanya di awal kalimat. Tidak ada label HURUF BESAR.
- Nama tool agen ditulis apa adanya (`cek_selisih`) di pil `lekuk`, tanpa font monospace.
- Satuan ditulis lebih kecil di samping angka: `48` <small>pcs</small>.

### 3.3 Radius, spasi, bayangan

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `r-bingkai` | 36 | Bingkai aplikasi |
| `r-kartu` | 28 | Kartu (HP 24) |
| `r-blok` | 20–24 | Langkah agen, kartu toko, baris persetujuan |
| `r-ubin` | 13 | Ubin ikon 40×40 |
| `r-blok` | 16 | Blok di dalam kartu, foto, dropdown |
| `r-isian` | 14 | Isian, sel |
| `r-pil` | 999 | Tombol, chip, navigasi |
| Spasi | 4, 8, 12, 16, 20, 24, 32, 48 | Jarak antarkartu 16, padding kartu 24 (HP 20) |
| `bayang` | `0 1px 2px rgba(20,22,19,.04), 0 8px 24px -12px rgba(20,22,19,.10)` | Hanya untuk bilah navigasi, dropdown, dan dialog. Kartu biasa tidak berbayang |

### 3.4 Ikon

Lucide, garis 1,75px, ukuran 18 (di tombol 16). Ikon di dalam lingkaran `lekuk` berdiameter 36 dipakai untuk judul kartu (ref 1, 8).
Ikon tool agen:

| Tool | Ikon |
|---|---|
| `ambil_pengiriman` | `truck` |
| `ambil_laporan_sisa` | `clipboard-list` |
| `hitung_rekap` | `calculator` |
| `cek_selisih` | `scan-search` |
| `buat_draf_invoice` | `receipt` |
| `ajukan_persetujuan` | `hand` |
| `hitung_rekomendasi` | `sprout` |

### 3.5 Gerak

| Gerak | Durasi | Kapan |
|---|---|---|
| Tekan tombol | 120ms, `scale(.97)` | Semua tombol |
| Simpul langkah muncul | 260ms, naik 6px dan memudar masuk | Setiap langkah baru dari polling |
| Benang ke toko | 600ms, garis tergambar (`stroke-dashoffset`) | Setelah `cek_selisih` |
| Denyut simpul aktif | 1,6s berulang, cincin lime memudar | Langkah yang sedang berjalan |
| Panel dan dialog | 200ms, `cubic-bezier(.2,.8,.2,1)` | Buka dan tutup |

- `prefers-reduced-motion`: semua gerak di atas dimatikan. Benang langsung tampil utuh.
- Angka uang dan jumlah tidak pernah dihitung naik (aturan inti 8).

---

## 4. Elemen khas

### 4.1 Jalur agen (ciri utama)

Timeline vertikal untuk Detail tugas agen (layar 9). Setiap langkah adalah simpul pada satu garis.

```
  ●──  ambil_pengiriman      15 toko · 84 kiriman           0,4 dtk
  │
  ●──  ambil_laporan_sisa    13 lapor · 2 belum              0,3 dtk
  │
  ●──  hitung_rekap          12 toko dihitung               0,2 dtk
  │
  ◉──  cek_selisih           ──╮╮╮╮  ○○○○○○○○○○○○○○○        0,2 dtk
  │                            benang ke 15 butir toko
  ●──  buat_draf_invoice     12 draf · Rp 5.038.000          0,5 dtk
  │
  ▣    ajukan_persetujuan    ┌─ gerbang ──────────────────┐
                             │ Menunggu keputusanmu   [Buka]│
                             └────────────────────────────┘
```

- **Garis:** 2px `garis`. Bagian yang sudah dilewati berwarna `tinta`.
- **Simpul:** lingkaran 36, ikon tool 16 di tengah.
  - selesai: latar `tinta`, ikon putih
  - berjalan: latar `lime`, ikon `tinta`, cincin denyut (§3.5)
  - antre: kontur 1,5px `garis` putus-putus, ikon `tinta-3`
  - gagal: latar `oranye`, ikon `x`, kalimat galat di bawahnya beserta tombol "Coba lagi"
- **Baris langkah:** nama tool di pil `lekuk`, lalu satu kalimat hasil dari output (contoh: "13 toko sudah lapor, 2 belum"),
  durasi rata kanan `tinta-3`. Klik baris untuk membuka input/output JSON di blok `lekuk` (`r-blok`, 13px, tinggi maks 240, gulir).
- **Benang ke toko:** khusus `cek_selisih` dan `hitung_rekomendasi`. Dari simpul keluar 15 kurva SVG (`stroke` 1,25px)
  ke 15 butir toko (§4.2). Kurva toko bermasalah berwarna `oranye`, toko belum lapor berupa garis putus-putus
  `tinta-3`, sisanya `garis`.
- **Gerbang persetujuan:** simpul berbentuk kotak membulat (r 10) berwarna `tinta`. Di sebelahnya ada kartu gelap dengan
  **takik** di sisi kiri yang memeluk simpul (ref 16). Isinya: "Menunggu keputusanmu", ringkasan, dan
  tombol pil `lime` "Buka persetujuan". Hanya di sini tombol lime boleh menjadi tombol utama, karena tombol itu meneruskan kerja agen.
- **Jatah langkah:** di kepala jalur ada 8 strip kecil (lebar 14, tinggi 6, r-pil). Strip terisi `tinta` sesuai jumlah langkah yang dipakai,
  misalnya "6 dari 8 langkah". Ini menjelaskan batas 8 langkah dari PRD tanpa perlu kalimat panjang.

### 4.2 Rak toko (butir)

Ringkasan 15 toko dalam satu baris butir (ref 9). Dipakai di Beranda, di ujung benang Jalur, dan di Persetujuan.

| Keadaan | Butir 18×18 (r 6) |
|---|---|
| Siap ditagih | `tinta` |
| Disetujui | `lunas` |
| Menunggu | `tunggu` latar dan kontur `tunggu` |
| Selisih janggal / ditahan | `oranye` dengan tanda seru putih 10px |
| Belum lapor | arsir (§3.1) dengan kontur putus-putus |
| Ditolak | putih dengan kontur `tinta-2` dan garis miring |

- Hover atau fokus pada butir memunculkan tooltip berisi nama toko dan status. Klik membuka baris toko itu.
- Di bawah rak selalu ada legenda yang hanya memuat keadaan yang sedang muncul.

### 4.3 Meteran laku

Untuk tingkat laku (sell-through) di Kiriman berikutnya (layar 12). Bentuknya batang horizontal 120×8 dengan tiga takik
tipis di 30%, 40%, dan 85% (ambang PRD). Isi `tinta` sampai nilai laku. Angkanya ditulis di kanan, misalnya `72%`.
Panah keputusan di kolom berikutnya: `↑ naik 20%`, `= tetap`, `↓ turun 20%`, `■ berhenti titip`.
Toko yang laku di bawah 30% selama 3 periode ditandai dengan tiga titik `oranye` kecil yang mewakili tiga periode.

### 4.4 Nota tagihan

Untuk detail invoice dan pratinjau pesan wa.me. Kartu putih lebar 360 dengan tepi bawah bergerigi
(`mask` radial 8px). Isinya: nama usaha, nama toko, periode, baris produk (qty × harga setor = subtotal) rata kanan,
garis putus-putus, lalu Total 24/300. Saat dicetak, gerigi dan latar dihilangkan.

---

## 5. Komponen dasar

### 5.1 Tombol

| Varian | Tampilan | Pakai |
|---|---|---|
| Utama | Pil `tinta` tinggi 48, teks putih 15/600, **bulatan putih 34 berisi panah** di kanan | Satu per layar: "Rekap dan tagih", "Simpan laporan" |
| Agen | Pil `lime`, teks `tinta`, bulatan `tinta` 34 berisi ikon lime | "Buka persetujuan", "Setujui 12 tagihan" |
| Putih | Pil putih dengan kontur `garis` | Aksi sekunder: "Kirim WA", "Isi laporan" |
| Halus | Teks `tinta-2`, hover `lekuk` | "Tandai lunas", "Batal" |
| Ikon bundar | Lingkaran 44 putih berbayang (di atas bingkai) atau 36 berkontur (di dalam kartu). Varian gelap `tinta` dan varian `lime` | ↗ buka, panah lanjut, kirim perintah, setujui (✓) dan tolak (✕) |
| Segmen | Wadah pil `lekuk` (padding 4), item aktif `tinta` putih dengan jumlah di pil `lime` kecil | Tab filter, pemilih periode |

- Ukuran sm: tinggi 38, bulatan 28. Tekan: `scale(.97)`.
- Tombol ✓ berubah lime saat hover, tombol ✕ berubah oranye lembut.
- Fokus keyboard: `outline 2px tinta`, offset 2px. Isian memakai offset −1px.

### 5.2 Isian

Tinggi 44, latar `lekuk`, tanpa kontur. Saat fokus, latar berubah putih dengan kontur 1px `tinta`. Radius `r-isian`.
Label 13/500 di atas, jarak 6px. Pesan galat 13px `oranye` di bawah dengan ikon `alert-circle`.
Isian qty memakai tombol − dan + bundar 32 di kedua sisi (ref 11).

### 5.3 Pil status

Tinggi 26, padding 10, 13/500, ikon 14 di kiri.

| Status | Ikon | Warna |
|---|---|---|
| Draf | `file` | `tunggu` |
| Menunggu persetujuan | `hourglass` | `tunggu` |
| Disetujui | `check` | `lunas` |
| Ditolak | `x` | `tinta-2` di atas `lekuk` |
| Terkirim | `send` | `biru` |
| Lunas | `badge-check` | `lunas` |
| Ditahan: selisih janggal | `alert-triangle` | `oranye` |
| Belum lapor | `clock` | arsir dengan teks `tinta-2` |
| Tugas agen berjalan | titik lime berdenyut | `tinta` di atas `lime-lembut` |
| Tugas agen gagal | `x-circle` | `oranye` |

### 5.4 Tab filter

Deretan pil dengan latar `lekuk` (padding 4). Tab aktif berwarna putih dengan bayangan halus dan jumlah di pil kecil (ref 12).

### 5.5 Tabel dan daftar

- Baris setinggi 56, garis bawah 1px `garis`, tanpa zebra. Header 13/500 `tinta-3`, tanpa latar.
- Kolom angka dan uang rata kanan dan tabular.
- Baris yang bisa dibuka (Persetujuan) memakai chevron 16 di kanan. Saat dibuka, latarnya berubah `lekuk` dengan r-dalam.
- HP: tabel berubah menjadi daftar dua baris (nama dan status di atas, angka di bawah).

### 5.6 Kartu

- **Putih:** `r-kartu` 28, padding 22, tanpa bayangan. Kepala: ubin ikon 40 (`lekuk`, r 13), judul 19/600, aksi di kanan.
- **Lime:** khusus kartu Agen di Beranda. Di dalamnya ada kalimat 26/400, kolom perintah putih, chip contoh, dan blok tugas hitam di dasar kartu.
- **Hitam:** untuk panel hasil, yaitu "Yang ditemukan agen" dan detail tagihan di Persetujuan (ref 3, 5). Isinya ubin `rgba(255,255,255,.06)` dan satu ubin lime untuk angka terpenting.
- **Oranye lembut:** kartu toko yang janggal di "Toko perlu perhatian".
- Satu layar maksimal punya satu kartu lime dan satu kartu hitam besar.

### 5.7 Lain-lain

- **Toast:** pil `tinta`, teks putih, ikon, muncul di bawah tengah selama 4 detik. Contoh: "12 tagihan disetujui".
- **Dialog:** kartu 480, `bayang`, latar layar `rgba(20,22,19,.4)`. Tombol utama di kanan bawah.
- **Kosong:** ikon 36 dalam lingkaran `lekuk`, satu kalimat, dan satu tombol. Contoh: "Belum ada kiriman bulan ini" dengan tombol "Catat kiriman".
- **Memuat:** kerangka dengan latar `lekuk` yang berdenyut pelan. Tidak memakai spinner, kecuali di dalam tombol.
- **Galat LLM:** kartu `oranye` lembut berisi kalimat jelas ("Agen tidak bisa menghubungi DeepSeek. Saldo mungkin habis."),
  tombol "Coba lagi", dan tautan "Lihat langkah terakhir". Layar galat mentah tidak pernah ditampilkan.

---

## 6. Kerangka dan navigasi

```
 latar #DFE2DC
 ╭──────────────────────────── bingkai #F3F4F0, r 36 ─────────────────────────────╮
 │ [▮ takar]   ( ● Beranda  Laporan sisa  Agen  Persetujuan ⑫  Tagihan  Kiriman )   (🔍)(🔔)(BR Bu Rina) │
 │                     ↑ pil hitam, item aktif pil lime                                              │
 │ Judul 44/400                                             [Nov|Des 2026] [Rekap dan tagih (↗)]    │
 │ 15 ● toko   13 ● sudah lapor   2 ● belum   1 ● janggal                                         │
 │ ┌ kartu ┐ ┌ kartu lime ┐ ┌ kartu ┐  …                                                           │
 ╰────────────────────────────────────────────────────────────────────────────────╯
```

- **Bilah atas** (tinggi 64, menempel saat digulir): logo (ubin lime 40 dengan tiga batang naik dan kata "takar" 20/700),
  menu di tengah (pil `tinta`, item 14/500 putih 62%, aktif pil `lime` teks `tinta`, badge oranye), lalu tombol ikon cari dan notifikasi (titik oranye) serta pil akun (avatar lime, nama, nama usaha).
- **Menu aplikasi:** Beranda · Agen · Persetujuan · Tagihan · Kiriman · Data ▾ (Produk, Toko, Laporan sisa) · Riwayat. Sampel menaruh Laporan sisa langsung di menu supaya mudah dibuka.
- **Kepala halaman:** judul 44/400, baris KPI berupa angka 40 dengan titik warna dan label (ref 5), lalu aksi di kanan.
- **Lebar:** bingkai maks 1400, padding 24.
- **1100–1240:** menu hanya menampilkan ikon, kecuali item aktif. Pil akun hanya avatar.
- **HP (<768):** tanpa bingkai (latar `bingkai` penuh). Bilah atas hanya berisi logo, notifikasi, dan avatar. Navigasi pindah ke **bilah bawah hitam** melayang (tinggi 64, 12 dari tepi) berisi Beranda, Setujui, **Agen** (lingkaran lime 54 di tengah), Foto, dan Lainnya. Item aktif berwarna lime.

## 7. Spesifikasi layar

Layar 9, 10, dan 7 paling sering muncul di video, jadi kualitasnya diprioritaskan.

### 7.1 Login
- Dua kolom di atas kanvas. Kiri: kartu `tinta` bertekstur garis berisi logo, kalimat "Takar menghitung, kamu yang memutuskan.",
  dan rak toko contoh yang butirnya menyala satu per satu (sekali saja, tidak berulang).
- Kanan: kartu putih berisi email, password, dan tombol utama "Masuk".
- Di bawahnya ada blok `lekuk` "Akun demo untuk juri" yang berisi email dan password, masing-masing dengan tombol salin,
  serta tombol sekunder "Isi otomatis".
- HP: kartu gelap menyusut jadi pita setinggi 160 di atas form.

### 7.2 Beranda (Dashboard)
Kepala: "Selamat siang, Bu Rina", baris KPI (15 toko titip, 13 sudah lapor, 2 belum lapor, 1 janggal), segmen periode, dan tombol utama "Rekap dan tagih".
1. **Siap ditagih (5 kolom):** angka `Rp 5.038.000` 52/400, pil lime "+3% dari Nov", kalimat "dari 12 toko. 2 belum lapor, 1 ditahan, tidak ikut dihitung.",
   lalu **grafik batang terjual per produk**. Batang berarsir, produk terlaris berwarna `tinta` dengan label pil gelap "Balado · 121 pcs" di atasnya. Setiap batang memuat pil kecil persen laku.
2. **Agen Takar (4 kolom, kartu lime):** "Mau saya kerjakan apa hari ini?", kolom perintah putih dengan tombol bundar hitam ↑, dua chip contoh,
   dan di dasar kartu blok hitam "12 tagihan menunggu Ibu" berisi strip jatah langkah dan tombol panah.
3. **Tingkat laku (3 kolom):** pengukur setengah lingkaran 22 segmen (lime, tiga segmen terakhir yang terisi berwarna `tinta`), angka 73%, lalu dua ubin kecil: Terjual dan Belum dibayar.
4. **Toko perlu perhatian (7 kolom):** tiga kartu (janggal di depan, oranye lembut). Setiap kartu berisi avatar, nama, area, ubin ikon dengan status besar, tag, dan tombol bundar hitam →.
   Di bawahnya ada **rak toko besar** (15 kotak selebar kartu) beserta legenda.
5. **Tagihan untuk dikejar (5 kolom):** baris dengan ubin inisial berwarna. Baris pertama terbuka (ref 1): penjelasan, tag "2 pengingat", tombol hitam "Kirim pengingat", dan tombol halus "Tandai lunas".

### 7.3 Produk · 7.4 Toko
- Strip statistik di atas daftar (ref 10): jumlah aktif, rata-rata harga setor, dan masa simpan terpendek.
- Tabel. Produk: nama, harga setor, harga jual saran, dan masa simpan. Toko: nama, alamat, WhatsApp (pil `biru` kecil),
  serta butir status periode ini.
- Form dibuka di panel kanan selebar 440 (HP: lembar bawah penuh). Tombol utama "Simpan produk" atau "Simpan toko".

### 7.5 Kiriman
- Tab filter: Semua, Draf, Dikirim.
- Form multi-produk: kiri berisi pemilih toko dan tanggal, lalu baris produk dengan qty − / +. Kanan berisi ringkasan
  yang menempel (sticky): total pcs dan nilai setor. Tombol utama "Simpan kiriman". Status draf atau dikirim dipilih lewat tab filter kecil.

### 7.6 Laporan sisa
- Pemilih toko dan periode di atas. Di bawahnya dua kartu pilihan berdampingan: **"Isi manual"** dan **"Foto nota atau rak"**
  (kartu foto memakai ikon kamera besar dan garis putus-putus sebagai area seret dan lepas, JPG/PNG maks 5 MB).
- Isi manual: tabel produk yang punya stok dengan kolom stok awal (baca saja), sisa, dan retur.
  Tombol "Konfirmasi laporan" baru aktif setelah semua baris terisi. Di sebelahnya ada teks "3 baris belum diisi".

### 7.7 Konfirmasi foto
- Dua kolom 6/6. **Kiri:** foto nota di kartu `tinta` (padding 12), dengan tombol zoom dan putar. Saat baris di kanan
  di-hover, kotak lime tipis muncul di area foto yang sesuai jika koordinatnya tersedia.
- **Kanan:** kepala kartu "Hasil baca agen" dengan pil agen "dibaca dalam 3,2 dtk". Tabelnya berisi produk, sisa, dan retur,
  semuanya bisa diedit langsung. Baris hasil agen berlatar `lime-lembut`. Baris yang sudah dikoreksi pengguna berganti latar putih dengan
  titik `tinta` dan teks kecil "dikoreksi". Produk yang tidak dikenali tampil dengan pil `tunggu` "Pilih produk" dan dropdown.
- Tombol utama "Simpan laporan" baru aktif setelah semua produk dikenali.
  Setelah disimpan, muncul toast "Laporan Warung Bu Sari tersimpan · belum lapor tinggal 1".

### 7.8 Agen
- Bilah perintah besar di tengah atas (tinggi 64, kartu putih, ikon kilau di kiri, tombol bundar `lime` ↑ di kanan).
- Contoh instruksi berupa chip: "Rekap dan tagih semua toko bulan Desember", "Berapa yang harus dikirim ke tiap toko bulan Januari?".
- Riwayat tugas: daftar berisi instruksi, status (§5.3), jumlah langkah (strip jatah mini), dan waktu.

### 7.9 Detail tugas agen
- Kepala: instruksi ditulis dalam tanda kutip 28/300, status, dan jatah langkah (§4.1).
- **Kolom kiri (7):** Jalur agen. Langkah baru muncul lewat polling setiap 2 detik.
- **Kolom kanan (5), menempel:** kartu "Yang ditemukan agen". Isinya mulai dari kosong berarsir, lalu terisi saat langkah selesai:
  rak toko, daftar toko bermasalah dan alasannya, total draf, lalu ringkasan dari LLM di blok `lekuk`
  yang diberi label kecil "Ringkasan agen" (bukan angka).
- Setelah status `waiting_approval`, gerbang di jalur aktif dan halaman bergulir otomatis ke gerbang
  (kecuali reduced motion).

### 7.10 Persetujuan
- Baris atas: kartu **Keputusan** (angka "0 /15 disetujui" dan bar bertumpuk: lunas, menunggu, ditolak, janggal) dan kartu **"Angka dihitung sistem, bukan AI"** (ubin lime, kalimat, rak toko).
- **Kiri (7):** segmen Semua (15), Siap (12), Ditahan (1), Belum lapor (2). Setiap baris berisi avatar toko, nama, keterangan ("45 pcs terjual" atau alasan janggal), nominal, serta tombol bundar ✕ dan ✓.
  **Baris terpilih berubah hitam** (ref 3). Baris belum lapor berarsir dan punya tombol putih "Isi laporan". Baris janggal punya tag oranye "Ditahan" dan tidak punya ✓.
- **Kanan (5), menempel:** kartu hitam detail tagihan berisi avatar, nama toko 28/400, status, lalu **ubin produk** (ikon produk berwarna, qty × harga setor, subtotal),
  dan bilah putih di dasar kartu: total, tombol ubah sisa/retur, cetak, serta tombol lime "Setujui".
- **Bilah aksi** (menempel di bawah layar): pil hitam berisi tumpukan avatar toko yang siap, "12 tagihan siap · Rp 5.038.000", dan tombol agen "Setujui 12 tagihan".
- Tolak membuka dialog dengan ubin oranye dan isian alasan wajib. Setelah disetujui, baris menampilkan tombol putih **"Kirim WA"** (membuka wa.me, lalu status berubah menjadi Terkirim).

### 7.11 Tagihan
Tab filter: Semua, Draf, Disetujui, Terkirim, Lunas, Ditolak. Tabelnya berisi toko, periode, total, status, serta aksi Kirim WA dan Tandai lunas.
Detail tagihan membuka nota (§4.4) dengan tombol "Cetak".

### 7.12 Kiriman berikutnya (Rekomendasi)
Strip ringkasan: naik (n), tetap (n), turun (n), berhenti titip (n). Tabel per toko dan produk berisi meteran laku (§4.3), kiriman terakhir,
usulan (angka 32/300, perkiraan diberi latar arsir tipis), keputusan, dan alasan dari template.
Blok `lekuk` "Ringkasan agen" ada di atas tabel. Tombol utama: "Jadikan draf kiriman".

### 7.13 Riwayat (Audit log)
Daftar kronologis yang dikelompokkan per hari. Setiap baris berisi avatar (pemilik) atau simpul agen kecil (agen), kalimat aksi
("Bu Rina menolak tagihan Toko Berkah: jumlah tidak cocok dengan catatan"), dan jam. Klik untuk membuka "sebelum → sesudah"
di blok `lekuk`. Filter: Semua, Agen, Pemilik.

---

## 8. Tulisan dan angka

- **Bahasa:** Indonesia sehari-hari dan aktif. Pakai "Setujui", bukan "Approve". "Belum lapor", bukan "Pending report".
- Tombol menyebut hasilnya: "Simpan laporan", "Setujui 11 tagihan". Toast memakai kata yang sama: "11 tagihan disetujui".
- **Galat** menjelaskan apa yang terjadi dan apa yang bisa dilakukan, tanpa minta maaf.
- **Uang:** `Rp 1.250.000`, dengan spasi setelah Rp dan titik sebagai pemisah ribuan, tanpa desimal.
  Jika lebih dari 7 digit di kartu kecil, singkat menjadi `Rp 12,4 jt`. Tabel selalu menampilkan angka penuh.
- **Jumlah:** `48 pcs`. **Persen:** `72%` tanpa spasi. **Durasi:** `0,4 dtk`. **Tanggal:** `23 Des 2026`, jam `14.05`.
- **Periode:** "Desember 2026" di judul, "Des 2026" di pil.
- Data contoh selalu sintetis (Bu Rina, Warung Bu Sari, dan lainnya), sesuai PRD.

---

## 9. Responsif

| Lebar | Aturan |
|---|---|
| ≥ 1100 | Grid 12, semua kolom sesuai §7 |
| 768–1099 | Grid 6. Pasangan 8/4 dan 7/5 jadi satu kolom penuh. Menu atas hanya berupa ikon |
| < 768 | Satu kolom, bilah bawah (§6), padding 16, angka pahlawan 44, judul 30. Tabel jadi daftar dua baris. Bilah aksi Persetujuan menempel di atas bilah bawah. Jalur agen tetap vertikal, benang ke toko memakai rak 2 baris (8+7) |

- Tidak boleh ada gulir horizontal di halaman, kecuali di dalam blok JSON dan tab filter.
- Target sentuh minimal 44×44.

---

## 10. Aksesibilitas

- Kontras teks minimal 4,5:1. `tinta-3` hanya dipakai untuk teks 13px ke atas di latar putih atau `lekuk`.
- Lime tidak pernah dipakai sebagai warna teks, hanya sebagai latar teks `tinta`.
- Jalur agen memakai `role="list"`. Langkah baru diumumkan lewat `aria-live="polite"` ("Langkah 4 selesai: cek_selisih").
- Butir rak bisa difokus, punya `aria-label` berisi nama toko dan status, dan bisa digerakkan dengan panah kiri dan kanan.
- Semua ikon tanpa teks punya `aria-label`. Fokus keyboard selalu terlihat (§5.1).

---

## 11. Video demo dan cetak

- Rekam di 1280×720, zoom 100%. Pada ukuran ini, Jalur agen dan kartu "Yang ditemukan agen" muat dalam satu layar tanpa gulir.
- Kursor tidak menutupi angka penting. Toast muncul di bawah tengah supaya tidak menutupi bilah aksi.
- Cetak (nota): latar putih, tanpa navigasi dan gerigi, font 12pt.

---

## 12. Larangan

- Lime untuk dekorasi, ilustrasi, atau grafik non-agen.
- Lebih dari satu tombol utama per layar.
- Angka 0 untuk toko yang belum lapor (pakai arsir).
- Label HURUF BESAR, emoji, ilustrasi orang, dan foto stok.
- Kartu di dalam kartu, atau bayangan pada kartu biasa.
- Angka yang diketik langsung untuk terjual atau total (PRD: hanya sisa dan retur yang bisa diubah).
- Grafik garis atau donat dekoratif di Beranda.

---

## 13. Implementasi (Laravel 12 + Breeze React + Tailwind)

Proyek saat ini memakai `tailwind.config.js` (Tailwind 3) dengan font Figtree. Ganti bagian `theme.extend` menjadi:

```js
theme: {
  extend: {
    fontFamily: { sans: ['"Hanken Grotesk"', ...defaultTheme.fontFamily.sans] },
    colors: {
      latar: '#DFE2DC', bingkai: '#F3F4F0', kartu: '#FFFFFF', lekuk: '#F1F2EE', garis: '#E3E5DF',
      tinta: { DEFAULT: '#141613', 2: '#5A5F57', 3: '#7A7F76' },
      lime: { DEFAULT: '#D3F36B', tua: '#C2E655', lembut: '#F1FBD3' },
      oranye: { DEFAULT: '#FF6B2C', lembut: '#FFE7DC', teks: '#C8481A' },
      lunas: { DEFAULT: '#1E8A4F', lembut: '#DCF2E4' },
      tunggu: { DEFAULT: '#A87300', lembut: '#FFF2CC' },
      biru: { DEFAULT: '#3461E0', lembut: '#E3EAFD' },
    },
    borderRadius: { bingkai: '36px', kartu: '28px', blok: '22px', ubin: '13px', isian: '14px' },
    boxShadow: { bayang: '0 1px 2px rgba(20,22,19,.04), 0 8px 24px -12px rgba(20,22,19,.10)' },
  },
},
```

Di `resources/css/app.css` tambahkan:

```css
@import url('https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&display=swap');
body { @apply bg-latar text-tinta antialiased; font-variant-numeric: tabular-nums; }
.arsir { background: repeating-linear-gradient(135deg,rgba(20,22,19,.12) 0 1.5px,transparent 1.5px 6px), #F1F2EE; }
@media (prefers-reduced-motion: reduce) { *,*::before,*::after { animation: none !important; transition: none !important; } }
```

Komponen React yang disarankan (`resources/js/Components/`): `TopNav`, `BottomNav`, `PageHead`, `Card`, `Button`,
`StatusPill`, `StoreRack`, `AgentTrail`, `AgentStep`, `ApprovalGate`, `StepBudget`, `SellMeter`, `Receipt`, `QtyInput`, `Toast`.
Ikon: `lucide-react`. Polling timeline memakai `router.reload({ only: ['steps'] })` dari Inertia setiap 2 detik selama status
`running`, lalu berhenti di `waiting_approval`, `done`, atau `failed`.

---

## 14. Standar mutu layar baru

Sebelum layar dianggap selesai:
- [ ] Hanya satu tombol utama, dan lime hanya dipakai untuk agen
- [ ] Tidak ada gulir horizontal di 390, 768, 1280, maupun 1440
- [ ] Ada keadaan kosong, memuat, dan galat
- [ ] Angka uang rata kanan dan tabular, tanpa animasi
- [ ] Status punya ikon, teks, dan warna
- [ ] Navigasi keyboard berjalan dan fokusnya terlihat
- [ ] Muat di 1280×720 untuk layar 7, 9, dan 10

---

## 15. Celah yang diketahui

- Ilustrasi logo belum final. Sampel memakai tanda sementara (tiga batang naik dalam lingkaran) yang harus diganti sebelum video direkam.
- Koordinat kotak baca foto (§7.7) bergantung pada apakah DeepSeek mengembalikan posisi. Jika tidak, fitur sorot dilewati.
- Jika survei P9 memilih model persentase, kolom harga setor di nota diganti menjadi "harga jual × (1 − persen toko)".
