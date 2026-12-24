# Takar: Design System v3

> **Status:** v3.0, 23 Desember 2026. Dibuat ulang dari nol. Versi lama disimpan sebagai `DESIGN-v1.md` dan `DESIGN-v2.md`
> (sampelnya `design/pratinjau-v1.html` dan `design/sampel-v2.html`).
> **Acuan perilaku dan data:** `PRD Agen Konsinyasi UMKM - Tech League 2026 (4).md`.
> **Referensi gaya:** `docs/referensi-gambar-design/` (16 gambar, lihat §2).
> **Sampel hidup:** `docs/design/sampel.html`. Buka di browser lalu pindah layar lewat rel ikon di kiri
> (`#beranda`, `#foto`, `#agen`, `#persetujuan`). Semua data sintetis sesuai skenario demo PRD.
> **Aturan untuk pembangun (manusia atau AI):** pakai token dan komponen di sini persis.
> Kalau ada yang tidak tertulis, pakai komponen terdekat, lalu catat di §15 "Celah".

---

## Aturan inti

1. **Dua warna saja.** Tinta `#121212` dan Cabai `#FF5A1F`, di atas abu netral. Tidak ada hijau, biru, kuning, atau ungu.
   Status dibedakan lewat **bentuk dan isian**, bukan warna tambahan (§3.2).
2. **Cabai berarti "lihat ini".** Dipakai untuk hal yang sedang berjalan atau butuh Ibu: langkah agen yang aktif,
   toko janggal, notifikasi, tombol yang meneruskan kerja agen. Dalam satu kartu, cabai maksimal satu area besar.
3. **Hitam berarti selesai atau keputusan.** Tombol utama hitam, status "disetujui/terkirim" hitam, langkah agen yang selesai hitam.
4. **Arsir berarti "belum ada data".** Toko belum lapor tidak pernah tampil sebagai 0.
5. **Angka dihitung sistem, bukan AI.** Angka uang dan pcs tidak pernah dianimasikan (tidak ada efek hitung naik).
6. **Setiap elemen data bisa disentuh.** Batang, titik matriks, langkah agen, dan kartu toko punya hover atau klik yang
   memperlihatkan isinya. Inilah yang membuat Takar terasa hidup, bukan animasi hiasan.

---

## 1. Karakter

Takar adalah buku catatan titipan yang bisa bekerja sendiri. Rasanya **hangat, rapi, dan tegas**, seperti warung yang
pembukuannya bersih. Cabai diambil dari produk Bu Rina (keripik balado), jadi aksennya punya alasan, bukan sekadar warna tren.

Ciri visual yang membedakan Takar dari dashboard lain:
- **Pita siklus bulanan** di Beranda. Satu bulan konsinyasi dipecah jadi 5 tahap dengan garis "hari ini" putus-putus.
- **Matriks laku** toko × produk berupa titik cabai bergradasi.
- **Jalur agen horizontal**: simpul ikon di atas garis, kartu menggantung di bawahnya, dan scrubber jatah langkah.
- **Nota bergerigi** dengan pratinjau gelembung WA.
- **Nota tulisan tangan** dengan garis pemindai cabai yang menyapu saat agen membaca foto.

---

## 2. Referensi: apa yang diambil

Latar berwarna di sekeliling mockup Dribbble adalah bingkai presentasi, jadi tidak ikut diambil. Warna referensi juga
tidak diambil (lime, biru, ungu). Yang diambil adalah **bentuk komponennya**.

| No | Referensi | Yang diambil | Dipakai di |
|---|---|---|---|
| 1 | Tally (Cash Flow) | Angka besar tipis + kalimat penjelas, baris yang bisa dibuka beserta aksinya | Siap ditagih, Perlu tindakan |
| 2 | Finexy | Pil tombol hitam + tombol garis, pil akun di kanan atas | Kerangka, tombol |
| 3 | Invoice gelap | Pola daftar kiri + detail kanan, panel gelap bertekstur | Persetujuan, konsol agen |
| 4 | Calescence | Tombol ikon bundar ↗, rel ikon bulat, batang berbentuk pil | Kerangka, grafik |
| 5 | PulseTrack | Pita tahap dengan avatar menumpuk, kartu status | Pita siklus, kartu toko |
| 6 | Orbix | Kolom "tanya apa saja" bulat dengan tombol kirim bundar | Kartu Agen |
| 7 | Healthsnap | Batang pil berarsir, satu batang pekat yang disorot, label melayang gelap | Grafik Siap ditagih |
| 8 | Teknova | Bayangan sangat halus, kartu putih bersudut besar | Semua kartu |
| 9 | Analitik biru | Matriks titik kecil sebagai ringkasan banyak hal | Matriks laku |
| 10 | Product list | Batang kemajuan per produk | Tingkat laku |
| 11 | Kasir D.CC | Stepper − / + | Konfirmasi foto, form kiriman |
| 12 | Orders D.CC | Tab segmen berbentuk pil dengan jumlah | Persetujuan, Tagihan |
| 13 | EHR | Grid kartu kecil seragam dengan aksi di dasar | Kartu toko di Persetujuan |
| 14 | Fingoals | Pengukur setengah lingkaran bersegmen | Tingkat laku |
| 15 | Hiddenfolk | Struk bergerigi, gelembung pesan | Nota tagihan |
| 16 | Kardiologi | Garis waktu horizontal dengan simpul ikon dan kartu menggantung | Jalur agen |

---

## 3. Token

### 3.1 Warna

| Token | Hex | Dipakai untuk |
|---|---|---|
| `latar` | `#E7E7E3` | Di luar bingkai aplikasi (desktop) |
| `bingkai` | `#F4F4F1` | Bingkai aplikasi; latar halaman penuh di HP |
| `kartu` | `#FFFFFF` | Kartu, tombol ikon, isian |
| `lekuk` | `#EFEFEB` | Blok di dalam kartu, ubin ikon, tab nonaktif, baris |
| `garis` | `#E3E3DE` | Garis putus-putus, kontur tombol garis |
| `tinta` | `#121212` | Teks, tombol utama, kartu gelap, status selesai |
| `tinta-2` | `#56564F` | Teks pendukung |
| `tinta-3` | `#77776F` | Label kecil (13px ke atas saja) |
| `cabai` | `#FF5A1F` | Aksen: aktif, janggal, notifikasi, tombol agen |
| `cabai-tua` | `#E54A10` | Hover tombol cabai |
| `cabai-lembut` | `#FFEBE2` | Latar lembut pil "menunggu", baris ragu |
| `cabai-teks` | `#C23A08` | Teks cabai di atas latar terang (kontras 4,5:1) |

**Tekstur:**
- Arsir terang: `repeating-linear-gradient(135deg, rgba(18,18,18,.14) 0 1.5px, transparent 1.5px 6px)` di atas `lekuk`.
- Arsir gelap (kartu tinta): sama, dengan `rgba(255,255,255,.09)`.
- Titik grid (panel foto): `radial-gradient(circle at 1px 1px, rgba(255,255,255,.09) 1px, transparent 0)` ukuran 20px.

**Bayangan** `0 1px 2px rgba(18,18,18,.05), 0 12px 32px -16px rgba(18,18,18,.18)` hanya untuk elemen yang mengapung di
atas bingkai: rel ikon, pencarian, pil tanggal, pil akun, tombol ikon atas, rangkaian tahap. Kartu biasa tanpa bayangan.

### 3.2 Status tanpa warna tambahan

| Status | Tampilan | Contoh |
|---|---|---|
| Draf | Pil putih, kontur `tinta-2` 1,5px | Tagihan baru dibuat agen |
| Menunggu | Pil `cabai-lembut`, teks `cabai-teks` | Menunggu persetujuan |
| Perlu perhatian | Isian `cabai` penuh, teks putih | Janggal, telat bayar, ditahan |
| Selesai | Isian `tinta` penuh, teks putih | Disetujui, terkirim, lunas |
| Belum ada data | Arsir | Belum lapor |
| Ditolak | `lekuk`, teks `tinta-3` dicoret | Ditolak dengan alasan |

Selalu sertakan **ikon + teks**, jangan hanya bentuk.

### 3.3 Tipografi

Satu keluarga: **Urbanist** (Google Fonts, 300–700). Geometris dan bulat, cocok dengan bentuk pil dan lingkaran.
Aksen tulisan tangan **Caveat** hanya untuk gambar nota di layar foto (bukan untuk UI).

| Peran | Ukuran / tinggi baris | Bobot | Spasi huruf |
|---|---|---|---|
| Angka pahlawan | 58/58 (HP 44) | 300 | −0,045em |
| Judul halaman | 46/50 (HP 34) | 400 | −0,035em |
| Kalimat besar (kutipan, kartu Agen) | 34–38 | 300 | −0,035em |
| Angka kartu | 26–36 | 300–400 | −0,03em |
| Judul kartu | 20/24 | 700 | −0,01em |
| Isi | 15/22 | 500 | 0 |
| Label, pil, tombol | 12,5–15 | 700 | 0 |
| Kecil | 13/18 | 500, `tinta-3` | 0 |

- Semua angka `tabular-nums`. Huruf "Rp" ditulis lebih kecil dan abu di depan angka pahlawan.
- Tanpa HURUF BESAR untuk label. Nama tool agen (`ambil_pengiriman`) ditulis di **pil kode** `lekuk` bobot 700, bukan monospace.

### 3.4 Radius, spasi, ukuran

| Token | Nilai | Untuk |
|---|---|---|
| `r-bingkai` | 36 | Bingkai aplikasi |
| `r-kartu` | 30 (HP 26) | Kartu |
| `r-blok` | 22 | Baris, langkah, ubin temuan, kartu toko (26) |
| `r-ubin` | 14 | Ubin ikon 42×42 |
| `r-isian` | 14 | Select, textarea |
| pil | 999 | Tombol, pil, segmen, batang, rel |

Spasi kelipatan 4: celah grid 16, padding kartu 24 (HP 18), jarak kepala kartu ke isi 20.
Tinggi: tombol 50 (sm 40), tombol ikon atas 48, tombol bundar 40 (sm 34), segmen 36, stepper 40.

### 3.5 Ikon

Lucide, garis 1,8, ukuran 18 (16 di dalam tombol kecil). Ikon kepala kartu selalu di **ubin** `lekuk` 42×42 (di kartu gelap `rgba(255,255,255,.1)`).

| Hal | Ikon |
|---|---|
| Beranda, Laporan sisa, Agen, Persetujuan | `layout-grid`, `scan-line`, `sparkles`, `stamp` |
| Tagihan, Kiriman, Toko & produk, Riwayat | `receipt-text`, `truck`, `store`, `history` |
| Produk | balado `flame`, original `wheat`, nastar `cookie`, kastengel `croissant`, rempeyek `nut`, opak `disc-3` |
| Janggal / belum lapor / telat | `triangle-alert` / `clock` / `hourglass` |
| Tool agen | `truck`, `clipboard-list`, `calculator`, `scan-search`, `receipt-text`, `stamp` |

### 3.6 Gerak

Easing `cubic-bezier(.2,.8,.2,1)`. Hanya tiga gerak otomatis, dan semuanya membawa informasi:
1. **Garis pemindai** di nota (1,5 dtk, sekali) lalu penanda baris muncul.
2. **Simpul agen yang berjalan** berdenyut cabai, dan garis jalur terisi hitam saat langkah selesai.
3. **Ubin temuan** naik pelan (0,35 dtk) saat pertama kali muncul, tidak diulang.

Gerak lain hanya sebagai jawaban dari aksi: tombol `scale(.97)`, panah di bulatan tombol berputar −45° saat hover,
baris terbuka dengan `grid-template-rows`. `prefers-reduced-motion` mematikan semuanya.

---

## 4. Elemen khas

### 4.1 Pita siklus (Beranda)
Kartu `tinta` berarsir selebar penuh, tinggi 96. Isi: label "Siklus Desember / Hari 28 dari 31", lalu 5 tahap
(Kirim titipan · Barang dijual · Lapor sisa · Rekap & setujui · Tagih lewat WA).
- Tahap selesai: blok `rgba(255,255,255,.08)` dengan centang cabai.
- **Tahap aktif:** blok `cabai` paling lebar (flex 2,6), berisi progres "13/15 toko" dan **avatar toko yang belum** menumpuk di kanan.
- Tahap berikutnya: hanya kontur.
- Garis "hari ini" putus-putus putih dengan pil tanggal di atasnya, posisinya sesuai tanggal.
- HP: tahap selesai/berikutnya menjadi lingkaran 44, tahap aktif melebar, avatar dan garis hari ini disembunyikan.

### 4.2 Grafik tagihan per toko
15 batang pil (lebar maks 34) berarsir. Toko dengan tagihan terbesar tampil **pekat `tinta`**.
Toko janggal = batang `cabai` dengan "!". Toko belum lapor = batang kontur kosong dengan "?".
Hover/fokus: batang jadi pekat dan **tooltip gelap melayang** (nama toko, nominal besar, pcs). Klik membuka toko itu di Persetujuan.
Label sumbu: inisial toko tanpa kata umum (Warung, Toko, Kantin, Kedai, Koperasi, Minimarket): "Warung Bu Sari" → **BS**.

### 4.3 Matriks laku
Grid 6 produk × 15 toko berupa titik bulat. Opasitas cabai = tingkat laku (0,14 sepi → 1 laku).
Belum lapor = titik berarsir. Ditahan = cincin cabai kosong. Segmen **Laku / Sisa** membalik skala.
Hover/fokus satu titik: baris dan kolomnya menyala, titik lain meredup, tooltip berisi "Nama toko · Produk, 72% laku, 18 terjual · 7 sisa".
HP: matriks bisa digeser horizontal di dalam kartu (satu-satunya gulir horizontal yang diizinkan selain JSON).

### 4.4 Pengukur bersegmen
Setengah lingkaran 24 segmen garis membulat (lebar 7). Segmen terisi `cabai`, sisanya `#EAEAE6`. Angka 46/300 di tengah bawah.
Di bawahnya batang per produk diurutkan dari yang paling laku. Batang teratas cabai, sisanya tinta.

### 4.5 Jalur agen
- Garis horizontal putus-putus `garis` yang menghubungkan pusat simpul pertama dan terakhir; garis hitam terisi sampai langkah terakhir yang selesai.
- **Simpul** 52 di dalam cincin putih 68: menunggu = putih berkontur, berjalan = `cabai` berdenyut, selesai = `tinta`.
  Simpul gerbang (`ajukan_persetujuan`) berbentuk kotak membulat, menjadi `cabai` saat tercapai.
- Tangkai 18 menghubungkan simpul ke **kartu langkah** (`lekuk`, r 22): pil kode tool, kalimat hasil, durasi.
  Kartu berjalan berkontur cabai. Kartu terpilih berkontur tinta 2px. Kartu gerbang menjadi `tinta` dan berisi tombol cabai "Buka persetujuan".
- `cek_selisih` menampilkan 15 titik kecil toko: hitam = aman, cabai = janggal, arsir = belum lapor.
- **Scrubber jatah langkah**: 8 slot pil di bawah jalur. Terpakai = hitam berikon, berjalan = cabai, cadangan = arsir. Teks "6 dari 8 langkah".
- Tablet: grid 3 × 2 tanpa garis. HP: vertikal, simpul di kiri, kartu di kanan.

### 4.6 Nota tagihan
Kertas putih di dalam wadah `lekuk`, tepi bawah bergerigi (mask radial 7px tiap 18px). Isi: tanda Takar + nomor `DES-2026-01`,
nama toko 26/400, baris produk (ubin ikon, nama, `qty × harga`, subtotal tebal) dengan pemisah putus-putus,
total 34/300. Di bawah kertas ada **gelembung pratinjau pesan WA** dengan avatar BR.

### 4.7 Nota foto dan pemindai
Panel `tinta` bertitik. Kertas bergaris (Caveat 25px, tinta biru tua) miring −2°. Saat dibaca, garis gradien cabai
menyapu dari atas ke bawah, lalu muncul penanda bulat bernomor di kiri tiap baris. Baris yang tidak dikenali atau ragu
diberi penanda "?" berkontur. Hover baris di tabel kanan → baris yang sama di nota disorot cabai transparan.

---

## 5. Komponen dasar

### 5.1 Tombol

| Varian | Tampilan | Pakai |
|---|---|---|
| Utama | Pil `tinta`, teks putih 15/700, **bulatan putih 36 berikon** di kanan | Satu per layar: "Rekap dan tagih", "Simpan laporan" |
| Agen | Pil `cabai`, bulatan putih berikon cabai | Meneruskan kerja agen: "Setujui 12 tagihan", "Buka persetujuan" |
| Garis | Pil putih, kontur `garis` 1,5px, hover kontur tinta | Sekunder: "Baca ulang", "Kirim WA", "Ubah sisa/retur" |
| Halus | Teks `tinta-2`, hover `lekuk` | "Batal", "Isi manual", "Tandai lunas" |
| Bundar | 40 putih berkontur; `tinta` (hover cabai); `cabai` | ↗ buka, ✓ setujui, ✕ tolak (hover cabai lembut), kirim perintah |
| Ikon atas | 48 putih berbayang, titik cabai untuk notifikasi | Lonceng, pencarian |

- Ukuran sm: tinggi 40, bulatan 30. Bulatan berputar −45° saat hover.
- Fokus keyboard: `outline 2px tinta`, offset 2px. Isian memakai offset −1px.

### 5.2 Segmen (tab)
Wadah pil `lekuk` padding 4. Item 36, aktif `tinta` teks putih dengan jumlah di pil `cabai` kecil. Bisa digeser di HP.

### 5.3 Pil
Tinggi 28, teks 12,5/700, ikon 13. Varian sesuai §3.2, plus `lekuk` netral untuk info ("45 pcs", "6 produk").
Pil kode (nama tool): tinggi 26, r 8, `lekuk`.

### 5.4 Isian
- **Stepper:** pil putih berkontur 40, tombol − dan + 32, angka 15/800 di tengah. Varian ragu: kontur dan latar cabai lembut.
- **Select:** r 14, kontur cabai saat butuh pilihan ("Pilih produk untuk “Opk bkr”").
- **Kolom perintah agen:** pil transparan di kartu gelap, tombol bundar cabai ↑.
- **Textarea:** `lekuk`, r 18, fokus berubah putih berkontur tinta. Ada chip alasan cepat di bawahnya.

### 5.5 Kartu

| Jenis | Kapan |
|---|---|
| Putih (r 30, padding 24) | Default |
| **Tinta berarsir** | Agen dan konsol: kartu Agen di Beranda, pita siklus, konsol data langkah |
| **Cabai penuh** | Hanya untuk satu hal yang butuh Ibu, misalnya kartu toko janggal |
| Berarsir | Toko belum lapor, keadaan kosong |

Kepala kartu: ubin ikon 42, judul 20/700 (opsional subjudul kecil), aksi di kanan (tombol bundar ↗, segmen, atau pil jumlah).
Satu layar maksimal punya satu kartu tinta besar dan satu kartu cabai.

### 5.6 Baris
- **Baris lipat** (Perlu tindakan): `lekuk` r 22, ubin ikon putih (cabai jika janggal), judul + keterangan, chevron.
  Terbuka: latar putih berkontur, kalimat penjelas, lalu tombol. Hanya satu yang terbuka.
- **Baris hasil baca:** nomor bulat tinta, nama produk + "stok 12 pcs · terbaca “Blado”", stepper sisa dan retur.
  Hover = kontur tinta; dikoreksi = latar putih + "dikoreksi"; tak dikenali = cabai lembut.
- **Log agen:** jam, ikon centang cabai, nama tool tebal + hasil, durasi. Baris terpilih disorot.

### 5.7 Kartu toko (Persetujuan)
Grid 3 kolom. Isi: avatar 44 dengan inisial, nama, area, menu `…`; pil pcs dan jumlah produk; nominal 26/400;
**batang komposisi** 6px (bagian per produk, hitam dan abu bergantian); kaki berisi pil status serta tombol ✕ dan ✓.
Terpilih = cincin tinta 2px. Janggal = kartu cabai penuh dengan alasan. Belum lapor = berarsir dengan tombol "Isi".
Disetujui = avatar hitam + tombol garis "Kirim WA".

### 5.8 Lain-lain
- **Tooltip melayang:** `tinta`, r 14, isi 13/600 + angka 15/700, panah ke bawah. Satu elemen dipakai bersama.
- **Toast:** pil `tinta` di bawah tengah, bulatan cabai berikon. Kata kerjanya sama dengan tombol ("disetujui", "tersimpan").
- **Dialog tolak:** r 30, ubin cabai lembut, judul "Tolak tagihan Toko Berkah?", alasan wajib, chip alasan cepat.
- **Dock persetujuan:** pil `tinta` 72 menempel di bawah, cincin progres cabai "0/12", teks, tombol agen "Setujui 12 tagihan".
- **Avatar:** lingkaran inisial di `lekuk`. Pemilik akun = cabai lembut. Toko di pita siklus = putih di atas cabai.

---

## 6. Kerangka dan navigasi

```
 latar #E7E7E3
 ╭───────────────────────── bingkai #F4F4F1, r 36 ─────────────────────────╮
 │ [▮]   Takar › Beranda          (🔍 Cari toko, tagihan… ⌘K) (28 Senin, Des 2026) (🔔) (BR Bu Rina) │
 │ ( )                                                                    │
 │ (●)   Judul 46/400                                      [Rekap dan tagih (↗)] │
 │ ( )   ┌──────────────── pita siklus (tinta) ────────────────────┐      │
 │ ( )   │ Kirim ✓ │ Dijual ✓ │ ██ Lapor sisa 13/15 ██ ┆ │ Rekap │ Tagih │  (→) │
 │  …    └─────────────────────────────────────────────────────────┘      │
 │ ( )   [kartu 5] [kartu tinta 4] [kartu 3]                              │
 │ ( )   [kartu 7]                [kartu 5]                               │
 ╰─────────────────────────────────────────────────────────────────────────╯
```

- **Rel ikon kiri** (lebar 76, menempel): logo (ubin cabai 52, tiga batang naik), pil putih berisi 8 ikon menu
  (aktif = lingkaran `tinta`, badge cabai di Persetujuan, tooltip nama saat hover), dan pil kedua di bawah (Pengaturan, Keluar).
- **Bilah atas:** jejak halaman di kiri; pencarian, pil tanggal (bulatan tinta berisi tanggal), lonceng, dan pil akun di kanan.
- **Kepala halaman:** judul 46/400 + kalimat penjelas 15px, aksi di kanan bawah.
- **Lebar:** bingkai maks 1440, padding 20–24, grid 12 kolom celah 16.
- **1100–1280:** pencarian menyempit, pil akun hanya avatar.
- **HP (< 768):** tanpa bingkai dan rel. Bilah atas berisi logo, lonceng, avatar. Navigasi pindah ke **bilah bawah `tinta`**
  melayang (tinggi 66, 14 dari tepi) berisi 5 ikon. Item aktif berupa lingkaran cabai.

---

## 7. Spesifikasi layar

Layar 9, 10, dan 7 paling sering muncul di video, jadi kualitasnya diprioritaskan.
Layar yang ada di sampel ditandai ★.

### 7.1 Login
Dua kolom di atas `bingkai`. Kiri: kartu tinta berarsir berisi logo, kalimat "Takar menghitung, Ibu yang memutuskan." dan
pita siklus mini yang tahapnya menyala satu per satu (sekali). Kanan: kartu putih dengan email, password, tombol utama "Masuk",
dan blok `lekuk` "Akun demo untuk juri" (salin email/password, tombol garis "Isi otomatis"). HP: kartu gelap jadi pita 160.

### 7.2 Beranda ★
Kepala "Selamat siang, Bu Rina" + "13 dari 15 toko sudah lapor sisa…", tombol utama "Rekap dan tagih".
1. **Pita siklus** (§4.1), selebar penuh.
2. **Siap ditagih (5):** `Rp 5.038.000` 58/300, pil cabai lembut "↗ 3% dari Nov", "dari 12 toko · 2 belum lapor · 1 ditahan", grafik §4.2 + legenda.
3. **Agen Takar (4, kartu tinta):** "Satu kalimat, satu siklus tagihan." 34/300, kolom perintah, chip contoh, riwayat 2 tugas,
   dan blok bawah "12 tagihan menunggu Ibu" dengan strip jatah langkah.
4. **Tingkat laku (3):** pengukur §4.4, batang per produk, ubin "412 pcs terjual dari 653 pcs yang dititip."
5. **Matriks laku (7):** §4.3.
6. **Perlu tindakan (5):** baris lipat untuk janggal, belum lapor (tombol "Foto nota" atau "Isi manual"), dan telat bayar
   (tombol utama kecil "Kirim pengingat" ke wa.me + "Tandai lunas"). Pil cabai "4 hal" di kepala.

### 7.3 Produk · 7.4 Toko
Strip statistik di atas (jumlah aktif, rata-rata harga setor, masa simpan terpendek). Daftar baris `lekuk` dengan ubin ikon produk
atau avatar toko. Toko menampilkan titik status periode ini (§3.2). Form dibuka di panel kanan 440 (HP: lembar bawah). Tombol "Simpan produk"/"Simpan toko".

### 7.5 Kiriman
Segmen Semua/Draf/Dikirim. Form: pemilih toko + tanggal, baris produk dengan stepper, ringkasan menempel di kanan (total pcs, nilai setor). "Simpan kiriman".

### 7.6 Laporan sisa
Pemilih toko + periode, lalu dua kartu pilihan: **"Isi manual"** dan **"Foto nota atau rak"** (area seret garis putus-putus, JPG/PNG maks 5 MB).
Isi manual: baris produk dengan stok awal (baca saja), stepper sisa dan retur. "Konfirmasi laporan" aktif setelah semua terisi.

### 7.7 Konfirmasi foto ★
Kepala dengan rangkaian tahap Unggah ✓ → Cek hasil baca (aktif cabai) → Simpan.
- **Kiri (6):** panel nota §4.7, pil nama berkas, tombol perbesar dan putar, pil cabai "6 baris terbaca".
- **Kanan (6):** kartu "Hasil baca agen", baris §5.6. Produk tak dikenali → select. Angka ragu ("9 atau 4?") → stepper ragu.
- Kaki: kalimat status ("1 baris belum dikenali. Pilih produknya dulu.") + "Isi manual" + tombol utama "Simpan laporan" (nonaktif sampai semua dikenali).
- Simpan → toast "Laporan Warung Bu Sari tersimpan · belum lapor tinggal 1", dan Beranda ikut berubah.

### 7.8 Agen
Kolom perintah besar di atas (kartu tinta), chip contoh, lalu daftar riwayat tugas (instruksi, pil status, strip jatah, waktu).

### 7.9 Detail tugas agen ★
- Kepala: pil "# Tugas 24 · dimulai 14.05", instruksi sebagai kutipan 38/300 dengan tanda kutip cabai, pil status, "Putar ulang".
- **Jalur kerja agen** selebar penuh (§4.5) + scrubber. Langkah baru muncul lewat polling tiap 2 detik.
- **Konsol (7, tinta):** log panggilan tool (§5.6) dan JSON input/output langkah terpilih (kunci cabai muda, teks putih).
- **Yang ditemukan agen (5):** kosong berarsir → ubin "Sudah lapor 13/15" → ubin cabai "Tidak ikut ditagih 3" →
  ubin tinta "Draf tagihan · 12 toko Rp 5.038.000" → kotak garis "Ringkasan agen" (kalimat dari LLM, bukan angka).

### 7.10 Persetujuan ★
- Kepala: "Persetujuan tagihan" + "Tidak ada tagihan yang keluar sebelum Ibu menyetujuinya.", segmen Semua 15 · Siap 12 · Ditahan 1 · Belum lapor 2.
- **Kiri (8):** grid kartu toko §5.7.
- **Kanan (4), menempel:** nota §4.6 + pratinjau WA + "Ubah sisa/retur" dan "Cetak". HP: memilih kartu menggulir ke nota.
- **Dock** §5.8. Setujui semua → toast "12 tagihan disetujui · link WA siap". Kirim WA membuka wa.me lalu status jadi Terkirim.
- Tolak → dialog §5.8.

### 7.11 Tagihan
Segmen Semua, Draf, Disetujui, Terkirim, Lunas, Ditolak. Baris: avatar toko, periode, total, pil status, Kirim WA / Tandai lunas. Detail membuka nota §4.6.

### 7.12 Kiriman berikutnya (Rekomendasi)
Strip ringkasan naik/tetap/turun/berhenti. Matriks §4.3 versi rekomendasi (titik pekat = naik). Baris per toko-produk:
batang laku, kiriman terakhir, usulan 32/300 (perkiraan berarsir tipis), alasan template. Kotak "Ringkasan agen". Tombol "Jadikan draf kiriman".

### 7.13 Riwayat (Audit log)
Kronologis per hari. Avatar pemilik atau simpul agen kecil, kalimat aksi ("Bu Rina menolak tagihan Toko Berkah: jumlah tidak
cocok dengan catatan"), jam. Klik membuka "sebelum → sesudah" di blok `lekuk`. Segmen Semua/Agen/Pemilik.

---

## 8. Tulisan dan angka

- **Bahasa:** Indonesia sehari-hari, aktif, menyapa "Ibu". "Setujui", bukan "Approve". "Belum lapor", bukan "Pending".
- Tombol menyebut hasilnya ("Simpan laporan", "Setujui 12 tagihan"), dan toast memakai kata yang sama ("12 tagihan disetujui").
- **Galat** menjelaskan apa yang terjadi dan apa yang bisa dilakukan, tanpa minta maaf.
- **Uang:** `Rp 1.250.000`, tanpa desimal. Kartu kecil boleh `Rp 2,1 jt`; nota dan tabel selalu penuh.
- **Jumlah** `48 pcs`, **persen** `72%`, **durasi** `0,4 dtk`, **tanggal** `28 Des 2026`, **jam** `14.05`.
- Data contoh selalu sintetis (Bu Rina, Warung Bu Sari, dan lainnya), sesuai PRD.

---

## 9. Responsif

| Lebar | Aturan |
|---|---|
| ≥ 1100 | Grid 12, kolom sesuai §7 |
| 768–1099 | Semua kartu satu kolom penuh, kecuali Agen dan Tingkat laku (berdampingan). Pencarian disembunyikan. Jalur agen 3 × 2. Kartu toko 2 kolom. Panel kanan tidak menempel |
| < 768 | Tanpa bingkai dan rel; bilah bawah (§6). Padding 16, judul 34, angka pahlawan 44. Pita siklus ringkas. Stepper 100px. Jalur agen vertikal. Kartu toko 1 kolom. Dock di atas bilah bawah |

- Tidak boleh ada gulir horizontal di halaman, kecuali matriks laku, blok JSON, dan segmen.
- Target sentuh minimal 40×40 (bilah bawah 50).

---

## 10. Aksesibilitas

- Kontras teks minimal 4,5:1. Teks cabai di latar terang memakai `cabai-teks`. Teks putih di atas `cabai` hanya untuk 13px tebal ke atas.
- Status selalu punya ikon dan teks, tidak hanya bentuk.
- Batang grafik, titik matriks, dan langkah agen bisa difokus dan punya `aria-label`. Tooltip muncul juga saat fokus.
- Langkah baru diumumkan lewat `aria-live="polite"` ("Langkah 4 selesai: cek_selisih").
- Semua tombol ikon punya `aria-label`. Fokus keyboard selalu terlihat (§5.1).

---

## 11. Video demo dan cetak

- Rekam di 1280×720, zoom 100%. Jalur agen dan scrubber muat dalam satu layar.
- Urutan yang disarankan: Beranda (hover matriks) → "Rekap dan tagih" → Detail tugas agen berjalan → Persetujuan (tolak Toko Berkah, setujui semua, Kirim WA) → Foto nota Bu Sari → Beranda berubah.
- Cetak nota: latar putih, tanpa gerigi dan navigasi, font 12pt.

---

## 12. Larangan

- Warna ketiga (hijau, biru, kuning, ungu), termasuk untuk "lunas". Pakai tinta.
- Cabai untuk dekorasi tanpa arti, atau lebih dari satu area cabai besar per kartu.
- Lebih dari satu tombol utama per layar.
- Angka 0 untuk toko yang belum lapor (pakai arsir).
- Angka uang yang dianimasikan, grafik garis atau donat dekoratif.
- Label HURUF BESAR, emoji di UI (kecuali isi pesan WA), ilustrasi orang, foto stok.
- Bayangan pada kartu biasa, kartu di dalam kartu.
- Mengubah terjual atau total secara langsung (PRD: hanya sisa dan retur yang bisa diubah).

---

## 13. Implementasi (Laravel 12 + Breeze React + Tailwind 3)

Ganti `theme.extend` di `tailwind.config.js`:

```js
theme: {
  extend: {
    fontFamily: {
      sans: ['Urbanist', ...defaultTheme.fontFamily.sans],
      tangan: ['Caveat', 'cursive'],
    },
    colors: {
      latar: '#E7E7E3', bingkai: '#F4F4F1', kartu: '#FFFFFF', lekuk: '#EFEFEB', garis: '#E3E3DE',
      tinta: { DEFAULT: '#121212', 2: '#56564F', 3: '#77776F' },
      cabai: { DEFAULT: '#FF5A1F', tua: '#E54A10', lembut: '#FFEBE2', teks: '#C23A08' },
    },
    borderRadius: { bingkai: '36px', kartu: '30px', blok: '22px', ubin: '14px', isian: '14px' },
    boxShadow: { apung: '0 1px 2px rgba(18,18,18,.05), 0 12px 32px -16px rgba(18,18,18,.18)' },
    transitionTimingFunction: { takar: 'cubic-bezier(.2,.8,.2,1)' },
  },
},
```

`resources/css/app.css`:

```css
@import url('https://fonts.googleapis.com/css2?family=Urbanist:wght@300;400;500;600;700&family=Caveat:wght@500;700&display=swap');
@tailwind base; @tailwind components; @tailwind utilities;
body { @apply bg-latar text-tinta antialiased font-medium; font-variant-numeric: tabular-nums lining-nums; }
.arsir { background: repeating-linear-gradient(135deg,rgba(18,18,18,.14) 0 1.5px,transparent 1.5px 6px), #EFEFEB; }
.arsir-gelap { background-image: repeating-linear-gradient(135deg,rgba(255,255,255,.09) 0 1.5px,transparent 1.5px 6px); }
@media (prefers-reduced-motion: reduce) { *,*::before,*::after { animation: none !important; transition: none !important; } }
```

Komponen React (`resources/js/Components/`): `AppFrame`, `IconRail`, `BottomNav`, `TopBar`, `PageHead`, `Card`, `CardHead`,
`Button`, `RoundButton`, `Segmented`, `Pill`, `Avatar`, `Stepper`, `FloatingTip`, `Toast`, `CycleStrip`, `BillBars`,
`SellMatrix`, `SegGauge`, `ActionList`, `AgentTrail`, `StepBudget`, `AgentLog`, `FindingsPanel`, `StoreCard`, `Receipt`,
`ApprovalDock`, `RejectDialog`, `NotaScan`. Ikon: `lucide-react`.
Polling jalur agen: `router.reload({ only: ['steps'] })` tiap 2 detik selama `running`, berhenti di `waiting_approval`, `done`, atau `failed`.

---

## 14. Standar mutu layar baru

- [ ] Hanya tinta dan cabai; cabai punya arti di setiap pemakaiannya
- [ ] Hanya satu tombol utama
- [ ] Setiap data visual (batang, titik, langkah) punya hover/fokus yang memperlihatkan isinya
- [ ] Ada keadaan kosong (arsir + kalimat ajakan), memuat, dan galat
- [ ] Tidak ada gulir horizontal di 390, 768, 1280, 1440 (kecuali yang diizinkan §9)
- [ ] Status punya ikon + teks
- [ ] Navigasi keyboard berjalan dan fokusnya terlihat
- [ ] Muat di 1280×720 untuk layar 7, 9, dan 10

---

## 15. Celah yang diketahui

- Logo masih tanda sementara (tiga batang naik di ubin cabai). Perlu logo final sebelum video direkam.
- Sorot baris di foto asli bergantung pada apakah model mengembalikan koordinat. Jika tidak, sorot hanya di daftar hasil baca.
- Jika survei P9 memilih model persentase, kolom harga setor di nota diganti "harga jual × (1 − persen toko)".
- Layar 7.1, 7.3–7.6, 7.8, 7.11–7.13 belum ada di sampel; ikuti komponen di §4–§5.
