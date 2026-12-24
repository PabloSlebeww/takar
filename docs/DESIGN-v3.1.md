# Takar: Design System v3.1

> **Status:** v3.1, 23 Desember 2026. Arah "tenang": mudah dibaca penjual warung, rapi seperti referensi 2, 5, 6, 8, 9,
> dengan komponen bergaya referensi 8 (tombol hitam timbul, ubin ikon berbingkai).
> Versi lama: `DESIGN-v1.md`, `DESIGN-v2.md`, `DESIGN-v3.md` (sampelnya `design/pratinjau-v1.html`, `design/sampel-v2.html`, `design/sampel-v3.html`).
> **Acuan perilaku dan data:** `PRD Agen Konsinyasi UMKM - Tech League 2026 (4).md`.
> **Referensi gaya:** `docs/referensi-gambar-design/`.
> **Sampel hidup:** `docs/design/sampel.html`. Buka di browser, pindah layar lewat sidebar
> (`#beranda`, `#foto`, `#agen`, `#persetujuan`). Semua data sintetis sesuai skenario demo PRD.
> **Aturan untuk pembangun (manusia atau AI):** pakai token dan komponen di sini persis.
> Kalau ada yang tidak tertulis, pakai komponen terdekat, lalu catat di §14 "Celah".

---

## Aturan inti

1. **Mudah dibaca dulu, keren kemudian.** Pengguna kita penjual warung yang membuka aplikasi sambil jaga toko.
   Satu kartu = satu tugas. Angka besar tebal, label jelas, kata sehari-hari.
2. **Hitam, putih, abu, ditambah satu aksen biru kobalt.** Merah hanya untuk peringatan (janggal, telat). Tidak ada warna lain.
3. **Satu kartu biru per layar.** Biru penuh hanya untuk angka terpenting (Siap ditagih, Draf tagihan). Selebihnya biru hanya titik kecil, pil, atau tombol agen.
4. **Hitam timbul berarti aksi atau "sudah".** Tombol utama, menu aktif, langkah agen yang selesai.
5. **Arsir berarti "belum ada data"**, plus satu pengecualian: batang grafik yang tidak dipilih. Toko belum lapor tidak pernah tampil sebagai 0.
6. **Angka dihitung sistem, bukan AI.** Angka uang dan pcs tidak dianimasikan.
7. **Pola yang sama diulang.** Kepala kartu, kartu angka, baris tabel, dan pil status selalu berbentuk sama di semua layar.

---

## 1. Karakter

Rapi, tenang, dan bisa dipercaya, seperti buku kas yang bersih. Karakter datang dari **detail komponen**, bukan dari banyak warna:
tombol hitam bergradasi dengan bayangan sehingga terlihat timbul, ubin ikon putih berbingkai, batang grafik berarsir dengan satu batang hitam bergaris,
pengukur bersegmen biru, nota bergerigi, dan nota tulisan tangan yang dipindai.

---

## 2. Referensi: apa yang diambil

| No | Referensi | Yang diambil | Dipakai di |
|---|---|---|---|
| 2 | Finexy | Sapaan besar, 4 kartu angka berpola sama dengan satu kartu berwarna, tabel aktivitas dengan titik status | Beranda |
| 5 | PulseTrack | Pil status dengan titik, kartu berisi aksi bundar hitam | Pil, tombol |
| 6 | Orbix | Pencarian + pil tanggal di bilah atas, ringkasan angka dengan satu aksen | Bilah atas |
| 8 | Teknova | **Gaya komponen utama:** menu aktif hitam timbul, ubin ikon berbingkai, batang berarsir + batang hitam bergaris dengan tooltip gelap, pengukur bersegmen, tombol `••`, notifikasi pil gelap, baris pilihan berbingkai hitam | Semua |
| 9 | Analitik biru | Aksen biru kobalt, angka besar dengan pil perubahan | Warna |
| 3 | Invoice gelap | Pola daftar kiri + detail kanan | Persetujuan |
| 11 | Kasir D.CC | Stepper − / + | Konfirmasi foto, form kiriman |
| 12 | Orders D.CC | Segmen tab dengan jumlah | Persetujuan, Tagihan |
| 15 | Hiddenfolk | Struk bergerigi, gelembung pesan | Nota tagihan |

---

## 3. Token

### 3.1 Warna

| Token | Hex | Dipakai untuk |
|---|---|---|
| `latar` | `#E9EAEE` | Di luar bingkai aplikasi |
| `bingkai` | `#FFFFFF` | Bingkai aplikasi dan sidebar |
| `panel` | `#F3F4F6` | Area konten di sebelah sidebar (latar halaman di HP) |
| `kartu` | `#FFFFFF` | Kartu |
| `lekuk` | `#F5F6F8` | Kepala tabel, blok kecil, latar nota |
| `garis` | `#ECEDF0` | Pemisah baris, bingkai kartu kecil |
| `garis-2` | `#DFE1E6` | Bingkai tombol putih, ubin ikon, isian |
| `tinta` | `#111214` | Teks, tombol utama, menu aktif, kartu gelap |
| `tinta-2` | `#555963` | Teks pendukung |
| `tinta-3` | `#868B95` | Label kecil, sumbu grafik |
| `kobalt` | `#2F5BEA` (tua `#2448C8`, lembut `#EAF0FF`, muda `#8FA9FF` di atas gelap) | Aksen: kartu angka utama, tombol agen, badge, pil naik |
| `merah` | `#E5484D` (lembut `#FDEDED`, teks `#C42F34`) | Peringatan saja: janggal, telat, angka ragu, titik notifikasi |

**Gradasi dan bayangan (gaya timbul referensi 8):**

| Token | Nilai |
|---|---|
| `g-tinta` | `linear-gradient(180deg,#3C3E44 0%,#1A1B1E 52%,#0E0F11 100%)` + border `#0B0C0E` |
| `g-kobalt` | `linear-gradient(180deg,#5A7FFF 0%,#2F5BEA 55%,#2448C8 100%)` + border `#2242B8` |
| `g-putih` | `linear-gradient(180deg,#FFFFFF 0%,#F6F7F9 100%)` + border `garis-2` |
| `sh-timbul` | `inset 0 1px 0 rgba(255,255,255,.22), inset 0 -2px 0 rgba(0,0,0,.38), 0 1px 1px rgba(0,0,0,.25), 0 8px 16px -8px rgba(17,18,20,.6)` |
| `sh-kobalt` | sama, dengan warna bayangan `rgba(47,91,234,.8)` |
| `sh-putih` | `inset 0 -1px 0 rgba(17,18,20,.05), 0 1px 2px rgba(17,18,20,.07)` |
| `sh-kartu` | `0 1px 2px rgba(17,18,20,.04)` + border `rgba(17,18,20,.05)` |

**Tekstur:** arsir terang `repeating-linear-gradient(135deg, rgba(17,18,20,.10) 0 1px, transparent 1px 7px)`;
arsir gelap (di atas `g-tinta`) `rgba(255,255,255,.09) 0 1.5px, transparent 1.5px 7px`.

### 3.2 Status

| Status | Pil | Contoh |
|---|---|---|
| Draf | Putih berbingkai, titik abu | Tagihan baru dari agen |
| Disetujui | Abu `#E9EAEE`, ikon centang, teks tinta | Sudah disetujui Ibu |
| Terkirim | Kobalt lembut, ikon kirim | Sudah dikirim lewat WA |
| Lunas | Kobalt penuh, teks putih | Sudah dibayar |
| Ditahan / janggal / telat | Merah lembut, ikon peringatan | Kedai Mang Ujang |
| Belum lapor | Arsir dengan bingkai tipis, ikon jam | Warung Bu Sari |
| Ditolak | Abu, teks dicoret | Toko Berkah |

Selalu **ikon atau titik + teks**. Avatar toko ikut statusnya: janggal merah lembut, belum lapor berarsir, disetujui/terkirim hitam.

### 3.3 Tipografi

Satu keluarga: **Plus Jakarta Sans** (Google Fonts, 400–800), buatan Tokotype Jakarta. Lega di ukuran kecil, angkanya jelas.
**Caveat** hanya untuk gambar nota tulisan tangan.

| Peran | Ukuran / tinggi baris | Bobot | Spasi huruf |
|---|---|---|---|
| Sapaan sidebar, angka nota | 22/28 | 700 | −0,025em |
| Judul halaman | 24/30 (HP 22) | 700 | −0,025em |
| Angka kartu | 28/34 (HP 26) | 700 | −0,035em |
| Angka pengukur | 34/38 | 700 | −0,04em |
| Judul kartu | 15/20 | 700 | −0,01em |
| Isi, menu | 14/20 | 500 | 0 |
| Tombol | 14 (sm 13) | 600 | 0 |
| Pil, label kecil | 12–12,5 | 600 | 0 |

Angka selalu `tabular-nums`, uang rata kanan. "Rp" di kartu angka ditulis kecil (14/600) di depan angka.
Tanpa HURUF BESAR. Nama tool agen ditulis di **pil kode** (`lekuk`, bingkai `garis`, 12,5/700), bukan monospace.

### 3.4 Radius, spasi, ukuran

| Elemen | Radius | Tinggi |
|---|---|---|
| Bingkai aplikasi | 28 | – |
| Panel konten, kartu | 20 | – |
| Baris pilihan, ubin temuan, langkah agen | 14–16 | – |
| Tombol, ikon tombol, isian, menu | 12 (sm 10) | 40 (sm 32, lg 46) |
| Ubin ikon | 10 | 34×34 |
| Segmen | 12 wadah / 9 item | 38 / 32 |
| Pil | 999 | 24 |

Spasi kelipatan 4. Celah grid 12, padding kartu 18 (HP 16), kepala kartu ke isi 16.

### 3.5 Ikon

Lucide, garis 1,9, ukuran 18 (17 di ubin, 15–16 di tombol kecil). Ikon kepala kartu selalu di **ubin** putih berbingkai.

| Hal | Ikon |
|---|---|
| Menu | Beranda `layout-grid`, Laporan sisa `scan-line`, Agen `sparkles`, Persetujuan `stamp`, Tagihan `receipt-text`, Kiriman `truck`, Toko & produk `store`, Riwayat `history`, Pengaturan `settings` |
| Produk | balado `flame`, original `wheat`, nastar `cookie`, kastengel `croissant`, rempeyek `nut`, opak `disc-3` |
| Kartu angka | Siap ditagih `wallet`, Sudah lapor `clipboard-check`, Terjual `package`, Belum dibayar `hourglass` |
| Status | janggal `triangle-alert`, belum lapor `clock`, terkirim `send`, disetujui `check` |
| Tool agen | `truck`, `clipboard-list`, `calculator`, `scan-search`, `receipt-text`, `stamp` |

### 3.6 Gerak

Easing `cubic-bezier(.2,.8,.2,1)`. Gerak otomatis hanya tiga: garis pemindai di nota (sekali), simpul agen yang berjalan berdenyut biru,
dan ubin temuan yang naik pelan saat pertama muncul. Sisanya jawaban dari aksi: tombol turun 1px saat ditekan, tooltip grafik bergeser ke batang yang dipilih,
JSON langkah terbuka. `prefers-reduced-motion` mematikan semuanya.

---

## 4. Komponen

### 4.1 Tombol

| Varian | Tampilan | Pakai |
|---|---|---|
| **Utama (hitam timbul)** | `g-tinta` + `sh-timbul`, teks putih 14/600, ikon di kiri. Hover lebih terang | Satu per layar: "Rekap dan tagih", "Simpan laporan", "Tolak tagihan" (di dialog) |
| **Agen (kobalt timbul)** | `g-kobalt` + `sh-kobalt` | Meneruskan kerja agen: "Setujui 12 tagihan", "Buka persetujuan" |
| Putih | `g-putih` + `sh-putih`, bingkai `garis-2` | Sekunder: "Lihat semua", "Baca ulang", "Kirim WA", "Isi" |
| Halus | Teks `tinta-2`, hover `lekuk` | "Batal", "Isi manual" |
| Ikon | 40×40 (sm 32) gaya putih; varian hitam (✓), kobalt (kirim perintah), bundar `rd` | Filter, notifikasi (titik merah), `••`, ✓, ✕ (hover merah lembut) |

Fokus keyboard: `outline 2px kobalt`, offset 2px.

### 4.2 Kartu
- **Putih:** default. Kepala = ubin ikon + judul 15/700 (+ subjudul kecil) + aksi di kanan (segmen, tombol putih kecil, `••`, atau pil jumlah).
- **Kobalt (`feat`):** gradasi radial `#6386FF → #2F5BEA → #2244C0`, teks putih, ubin transparan. Maksimal satu per layar.
- **Gelap (`dark`):** `g-tinta` + arsir gelap. Untuk kartu Agen dan kotak gerbang persetujuan.

### 4.3 Kartu angka (Beranda)
Ubin ikon + label 13,5/600 di atas, angka 28/700, lalu kaki berisi pil perubahan dan kalimat pendek.
Empat kartu sejajar dengan tinggi sama. "Sudah lapor" punya **batang 15 segmen** (hitam = lapor, merah = janggal, arsir = belum).

### 4.4 Grafik batang per produk
6 batang (lebar maks 76, r 16) berarsir terang. **Batang terpilih = hitam bergradasi + arsir gelap**, dengan **tooltip gelap** di atasnya
(nama produk, terjual, tagihan, laku di n toko). Di dalam setiap batang ada pil persen laku: kobalt untuk paling laku, merah lembut untuk paling sepi, putih untuk lainnya.
Sumbu Y 5 garis putus-putus. Segmen **Rupiah / Pcs** mengganti ukuran. Hover, fokus, atau klik batang memindahkan sorotan.

### 4.5 Pengukur bersegmen
Setengah lingkaran 9 blok tebal bersudut bulat (sektor cincin R 76–116, sudut bulat lewat stroke 6). Blok terisi = gradasi kobalt, sisanya `#ECEEF2`.
Angka 34/700 di tengah bawah. Di bawahnya dua kotak kecil (Terjual, Masih di toko) dan **notifikasi pil gelap** yang bisa ditutup (ikon bulat merah + kalimat + ✕).

### 4.6 Tabel
Kepala tabel berupa pita `lekuk` r 12 (12,5/600 `tinta-3`). Baris tinggi 58, pemisah `garis`, hover `#FAFAFB`.
Kolom: toko (avatar 34 + nama 14/600 + area kecil), angka rata kanan 600, pil status, aksi.
Persetujuan: kotak centang hitam timbul di kiri; baris terpilih berlatar `#F7F9FF` dengan garis kobalt 3px di kiri.
HP: kolom angka sekunder dan status disembunyikan, pil status pindah ke bawah nama. Di Persetujuan, aksi ✕ ✓ ada di kolom kanan di bawah nominal, sehingga satu baris tetap dua tingkat. Area sentuh kotak centang diperluas 10px ke segala arah.

### 4.7 Daftar "Perlu tindakan"
Baris berbingkai `garis` r 14: ubin ikon (merah lembut jika janggal), nama + keterangan, pil di kanan.
**Baris pertama diberi bingkai hitam 1,5px dengan bayangan 3px di bawahnya** (gaya "Top Market" referensi 8) sebagai yang paling mendesak.

### 4.8 Kartu Agen
Kartu gelap: kepala (ubin, "Agen Takar", pil "Siap" bertitik biru muda), kalimat 20/700, kolom perintah (latar transparan, tombol ikon kobalt ↑),
chip contoh, lalu blok "12 tagihan menunggu Ibu" dengan strip jatah langkah biru muda.

### 4.9 Langkah agen
Daftar vertikal. Simpul 36 r 11: menunggu = putih, berjalan = kobalt timbul berdenyut dengan ikon berputar, selesai = hitam timbul.
Garis penghubung 2px (hitam jika selesai). Isi: pil kode tool, jam + durasi, kalimat hasil. `cek_selisih` menampilkan 15 segmen toko.
Langkah selesai bisa diklik untuk membuka **JSON** di kotak gelap. Langkah gerbang menampilkan kotak gelap "Menunggu keputusan Ibu" + tombol agen.
Jatah langkah di kepala kartu: 8 segmen (hitam terpakai, biru berjalan, arsir cadangan) + "6 dari 8 langkah".

### 4.10 Nota tagihan
Wadah `lekuk`, kertas putih dengan tepi bawah bergerigi. Isi: tanda Takar + nomor `DES-2026-01`, nama toko 20/700, baris produk
(ubin ikon 30, nama, `qty × harga`, subtotal tebal) dengan pemisah putus-putus, total 24/700. Di bawah kertas ada **pratinjau pesan WA**.

### 4.11 Isian
- **Stepper:** gaya tombol putih, tinggi 36, − dan + 30, angka 14/700. Angka ragu: bingkai merah muda + teks "Kurang jelas, 9 atau 4?".
- **Select:** bingkai merah saat produk belum dikenali.
- **Textarea:** bingkai `garis-2` r 12, fokus garis kobalt. Chip alasan cepat berupa tombol putih kecil.

### 4.12 Lain-lain
- **Segmen:** wadah `#E9EAEE`, item aktif putih berbayang kecil, jumlah di pil (aktif = kobalt).
- **Rangkaian tahap** (foto): pil putih berbingkai, nomor di kotak 28 r 9 (selesai hitam timbul, aktif kobalt timbul).
- **Dock persetujuan:** pita gelap timbul r 18 menempel di bawah: cincin biru berisi jumlah yang dicentang (penuh = semua yang siap terpilih), "12 tagihan dipilih" + total, tombol agen besar "Setujui 12 tagihan". Setelah semua diputuskan: cincin berisi centang, "Semua diputuskan", tombol putih "Ke Beranda".
- **Toast:** pil gelap timbul di **atas tengah** (tidak menimpa dock atau navigasi bawah), bulatan kobalt. Kata kerjanya sama dengan tombol.
- **Dialog:** r 20 di tengah layar (HP: lembar bawah 8px dari tepi), ubin merah lembut, alasan wajib.

---

## 5. Kerangka dan navigasi

```
 latar #E9EAEE
 ╭──────────────────────── bingkai putih r 28, padding 12 ────────────────────────╮
 │ [▮] Takar             ╭──────────── panel #F3F4F6 r 20 ─────────────────────╮ │
 │     Keripik & Kue …   │ [🔍 Cari toko atau tagihan… ⌘K] [⚙]   [28 Senin…] [🔔] [▮ Rekap dan tagih] │
 │ ─────────────         │ ┌kobalt┐ ┌──────┐ ┌──────┐ ┌──────┐                 │ │
 │ Takar › Beranda       │ └──────┘ └──────┘ └──────┘ └──────┘                 │ │
 │ Selamat siang,        │ ┌──────── grafik (8) ────────┐ ┌─ pengukur (4) ─┐   │ │
 │ Bu Rina               │ └────────────────────────────┘ └────────────────┘   │ │
 │ ─────────────         │ ┌──────── tabel (8) ─────────┐ ┌─ Agen gelap ───┐   │ │
 │ Menu                  │ │                            │ ├─ Perlu tindakan┤   │ │
 │ [▮ Beranda        ]   │ └────────────────────────────┘ └────────────────┘   │ │
 │   Laporan sisa   (2)  ╰─────────────────────────────────────────────────────╯ │
 │   …                                                                          │
 │ [BR Bu Rina  ⇥]                                                              │
 ╰──────────────────────────────────────────────────────────────────────────────╯
```

- **Sidebar 236:** merek (logo hitam timbul + nama usaha), jejak halaman dan **sapaan** 22/700, kelompok "Menu" dan "Lainnya" (judul kecil `tinta-3`),
  item 40 r 12 dengan ikon + tulisan + badge (kobalt = jumlah menunggu, merah = belum lapor). **Item aktif hitam timbul.** Kartu pengguna di dasar.
- **Bilah atas di panel:** pencarian (⌘K), tombol filter, pil tanggal, notifikasi, tombol utama halaman (hanya di Beranda).
- **Kepala halaman** (selain Beranda): judul 24/700 + kalimat penjelas, aksi atau segmen di kanan.
- **< 1100:** sidebar dan bilah atas disembunyikan. Atas: logo + sapaan + notifikasi. Bawah: **bilah navigasi gelap timbul** (64, r 20, 14 dari tepi)
  berisi 5 ikon, item aktif putih transparan, Agen di tengah berupa tombol kobalt.

---

## 6. Spesifikasi layar

Layar 9, 10, dan 7 paling sering muncul di video. Layar yang ada di sampel ditandai ★.

### 6.1 Login
Kartu putih di tengah `latar`: logo, "Masuk ke Takar", email, password, tombol utama "Masuk", lalu blok `lekuk` "Akun demo untuk juri"
(salin email dan password, tombol putih "Isi otomatis"). Di sisi kiri (desktop) kartu kobalt berisi kalimat "Takar menghitung, Ibu yang memutuskan."

### 6.2 Beranda ★
1. **4 kartu angka:** Siap ditagih (kobalt), Sudah lapor sisa (batang segmen), Terjual, Belum dibayar.
2. **Penjualan per produk (8)** §4.4 · **Tingkat laku (4)** §4.5.
3. **Tagihan Desember (8):** tabel 9 baris, toko bermasalah di atas, tombol "Lihat semua". Klik baris membuka toko itu di Persetujuan.
4. **Kolom kanan (4):** kartu Agen §4.8, lalu Perlu tindakan §4.7 (janggal, belum lapor, telat bayar dengan link pengingat WA).

### 6.3 Produk · 6.4 Toko
Empat kartu angka di atas (jumlah aktif, rata-rata harga setor, masa simpan terpendek, produk terlaris). Tabel §4.6 dengan ubin ikon produk atau avatar toko.
Form dibuka di panel kanan 440 (HP: lembar bawah penuh). Tombol utama "Simpan produk" / "Simpan toko".

### 6.5 Kiriman
Segmen Semua/Draf/Dikirim, tabel kiriman. Form: pilih toko + tanggal, baris produk dengan stepper, ringkasan menempel di kanan (total pcs, nilai setor). "Simpan kiriman".

### 6.6 Laporan sisa
Pilih toko + periode, lalu dua kartu pilihan berdampingan: **"Isi manual"** dan **"Foto nota atau rak"** (area seret bergaris putus-putus, JPG/PNG maks 5 MB).
Isi manual: tabel produk dengan stok awal (baca saja), stepper sisa dan retur. "Konfirmasi laporan" aktif setelah semua terisi.

### 6.7 Konfirmasi foto ★
Kepala dengan rangkaian tahap Unggah → Cek hasil baca → Simpan.
- **Kiri (6):** panel gelap bertitik berisi nota tulisan tangan (miring −2°). Saat dibaca, garis biru menyapu, lalu penanda bernomor muncul. Penanda merah "?" = tidak dikenali atau ragu.
- **Kanan (6):** kartu "Hasil baca agen": baris produk dengan stepper sisa/retur. Hover baris menyorot baris yang sama di nota.
- Kaki: kalimat status + "Isi manual" + tombol utama "Simpan laporan" (nonaktif sampai semua produk dikenali).
- Simpan → toast "Laporan Warung Bu Sari tersimpan · belum lapor tinggal 1", Beranda ikut berubah.

### 6.8 Agen
Kartu gelap besar berisi kolom perintah dan chip contoh, lalu tabel riwayat tugas (instruksi, pil status, jatah langkah, waktu).

### 6.9 Detail tugas agen ★
Kepala: pil "# Tugas 24 · dimulai 14.05", instruksi dalam tanda kutip 26/700, pil status, tombol putih "Putar ulang".
- **Kiri (8):** Langkah agen §4.9. Langkah baru muncul lewat polling tiap 2 detik.
- **Kanan (4), menempel:** "Yang ditemukan agen": kosong berarsir → Sudah lapor 13/15 → Tidak ikut ditagih (merah lembut) → **Draf tagihan (kartu kobalt)**
  → daftar toko yang dilewati beserta alasannya → kotak bergaris putus-putus "Ringkasan agen" (kalimat dari LLM, bukan angka).

### 6.10 Persetujuan ★
Kepala dengan segmen Semua 15 · Siap 12 · Ditahan 1 · Belum lapor 2.
- **Kiri (8):** tabel §4.6 dengan kotak centang, aksi ✕ ✓ per baris; disetujui → tombol putih "Kirim WA" (wa.me, lalu jadi Terkirim);
  belum lapor → "Isi"; janggal → "Periksa".
- **Kanan (4), menempel:** Nota tagihan §4.10. HP: memilih baris menggulir ke nota.
- **Dock** §4.12 menyetujui semua yang dicentang. Tolak membuka dialog alasan.

### 6.11 Tagihan
Segmen Semua, Draf, Disetujui, Terkirim, Lunas, Ditolak. Tabel: toko, periode, total, pil status, Kirim WA / Tandai lunas. Detail membuka nota.

### 6.12 Kiriman berikutnya (Rekomendasi)
Kartu angka naik / tetap / turun / berhenti titip. Tabel per toko-produk: batang laku kecil, kiriman terakhir, usulan (angka tebal, perkiraan berarsir tipis), alasan.
Kotak "Ringkasan agen". Tombol utama "Jadikan draf kiriman".

### 6.13 Riwayat (Audit log)
Tabel kronologis per hari: avatar pemilik atau simpul agen kecil, kalimat aksi, jam. Klik membuka "sebelum → sesudah". Segmen Semua/Agen/Pemilik.

---

## 7. Tulisan dan angka

- Indonesia sehari-hari, aktif, menyapa "Ibu". "Setujui", bukan "Approve". "Belum lapor", bukan "Pending".
- Tombol menyebut hasilnya ("Simpan laporan", "Setujui 12 tagihan"), toast memakai kata yang sama ("12 tagihan disetujui").
- Galat menjelaskan apa yang terjadi dan apa yang bisa dilakukan, tanpa minta maaf.
- **Uang** `Rp 1.250.000` tanpa desimal; sumbu grafik boleh `1,1 jt` / `750 rb`. **Jumlah** `48 pcs`. **Persen** `72%`. **Durasi** `0,4 dtk`. **Tanggal** `28 Des 2026`, **jam** `14.05`.
- Data contoh selalu sintetis sesuai PRD.

---

## 8. Responsif

| Lebar | Aturan |
|---|---|
| ≥ 1100 | Bingkai + sidebar, grid 12 sesuai §6 |
| 1200–1366 | Tabel Persetujuan tanpa kolom Terjual |
| 1100–1280 | Pil tanggal disembunyikan, pencarian menyempit, tabel Beranda tanpa kolom Terjual |
| 1100–1199 | Sidebar ringkas 68px: ikon saja (tulisan muncul sebagai tooltip), badge menempel di pojok ikon |
| 768–1099 | Tanpa sidebar, navigasi bawah. Kartu angka 2 kolom, kartu lain penuh, panel kanan tidak menempel |
| < 768 | Kartu angka 1 kolom, padding 12–16, tabel ringkas (§4.6), langkah agen tanpa chevron, dock di atas navigasi bawah. Grafik: label produk jadi ikon, pil persen dan legenda disembunyikan (info ada di tooltip). Foto: nama produk satu baris penuh, stepper Sisa/Retur berdampingan dengan label di atasnya. Dialog jadi lembar bawah. Segmen boleh digulir |
| 640–1099 | Nota tagihan maksimal 520px di tengah |

Tidak boleh ada gulir horizontal di halaman, kecuali di dalam JSON dan segmen. Sampel diuji di 1440, 1280, 1100, 1024, 768, 390, dan 360, termasuk sesudah interaksi (tolak, setujui, simpan foto). Target sentuh minimal 32×32 di desktop, 40×40 di HP.

---

## 9. Aksesibilitas

- Kontras teks minimal 4,5:1. `tinta-3` hanya untuk teks 12,5px ke atas di latar putih atau `lekuk`.
- Status selalu punya ikon/titik + teks.
- Batang grafik dan langkah agen bisa difokus; tooltip dan JSON muncul juga lewat keyboard (Enter/Spasi).
- Langkah baru diumumkan lewat `aria-live="polite"`. Kotak centang memakai `role="checkbox"` dan `aria-checked`.
- Semua tombol ikon punya `aria-label`.

---

## 10. Video demo dan cetak

- Rekam di 1280×720, zoom 100%.
- Urutan: Beranda (hover batang) → "Rekap dan tagih" → Detail tugas agen berjalan (buka JSON satu langkah) → Persetujuan (tolak Toko Berkah, setujui semua, Kirim WA) → Foto nota Bu Sari → Beranda berubah.
- Cetak nota: latar putih, tanpa gerigi dan navigasi, font 12pt.

---

## 11. Larangan

- Warna di luar tinta, abu, kobalt, dan merah peringatan.
- Lebih dari satu kartu kobalt atau satu tombol utama per layar.
- Angka 0 untuk toko yang belum lapor.
- Angka uang yang dianimasikan; grafik garis atau donat dekoratif; matriks dan visual analitis yang rumit di Beranda.
- Ikon tanpa tulisan di menu desktop.
- Label HURUF BESAR, emoji di UI (kecuali isi pesan WA), ilustrasi orang, foto stok.
- Bayangan besar pada kartu biasa (hanya untuk kartu kobalt, kartu gelap, dan elemen timbul).
- Mengubah terjual atau total secara langsung (PRD: hanya sisa dan retur).

---

## 12. Implementasi (Laravel 12 + Breeze React + Tailwind 3)

`tailwind.config.js`:

```js
theme: {
  extend: {
    fontFamily: { sans: ['"Plus Jakarta Sans"', ...defaultTheme.fontFamily.sans], tangan: ['Caveat', 'cursive'] },
    colors: {
      latar: '#E9EAEE', panel: '#F3F4F6', lekuk: '#F5F6F8', garis: { DEFAULT: '#ECEDF0', 2: '#DFE1E6' },
      tinta: { DEFAULT: '#111214', 2: '#555963', 3: '#868B95' },
      kobalt: { DEFAULT: '#2F5BEA', tua: '#2448C8', lembut: '#EAF0FF', muda: '#8FA9FF' },
      merah: { DEFAULT: '#E5484D', lembut: '#FDEDED', teks: '#C42F34' },
    },
    borderRadius: { bingkai: '28px', kartu: '20px', blok: '14px', tombol: '12px', ubin: '10px' },
    boxShadow: {
      timbul: 'inset 0 1px 0 rgba(255,255,255,.22), inset 0 -2px 0 rgba(0,0,0,.38), 0 1px 1px rgba(0,0,0,.25), 0 8px 16px -8px rgba(17,18,20,.6)',
      kobalt: 'inset 0 1px 0 rgba(255,255,255,.32), inset 0 -2px 0 rgba(0,0,0,.18), 0 1px 1px rgba(36,72,200,.45), 0 8px 16px -8px rgba(47,91,234,.8)',
      putih: 'inset 0 -1px 0 rgba(17,18,20,.05), 0 1px 2px rgba(17,18,20,.07)',
      kartu: '0 1px 2px rgba(17,18,20,.04)',
    },
    backgroundImage: {
      'g-tinta': 'linear-gradient(180deg,#3C3E44 0%,#1A1B1E 52%,#0E0F11 100%)',
      'g-kobalt': 'linear-gradient(180deg,#5A7FFF 0%,#2F5BEA 55%,#2448C8 100%)',
      'g-putih': 'linear-gradient(180deg,#FFFFFF 0%,#F6F7F9 100%)',
    },
  },
},
```

`resources/css/app.css`:

```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Caveat:wght@500;700&display=swap');
@tailwind base; @tailwind components; @tailwind utilities;
body { @apply bg-latar text-tinta antialiased font-medium; font-variant-numeric: tabular-nums; }
.arsir { background: repeating-linear-gradient(135deg,rgba(17,18,20,.10) 0 1px,transparent 1px 7px), #F5F6F8; }
.arsir-gelap { background-image: repeating-linear-gradient(135deg,rgba(255,255,255,.09) 0 1.5px,transparent 1.5px 7px), linear-gradient(180deg,#3C3E44,#1A1B1E 52%,#0E0F11); }
@layer components {
  .btn-utama { @apply h-10 px-4 rounded-tombol inline-flex items-center gap-2 font-semibold text-white bg-g-tinta shadow-timbul border border-[#0B0C0E] hover:brightness-125 active:translate-y-px; }
  .btn-agen  { @apply h-10 px-4 rounded-tombol inline-flex items-center gap-2 font-semibold text-white bg-g-kobalt shadow-kobalt border border-[#2242B8]; }
  .btn-putih { @apply h-10 px-4 rounded-tombol inline-flex items-center gap-2 font-semibold bg-g-putih shadow-putih border border-garis-2 hover:border-[#C8CBD2]; }
  .ubin      { @apply w-[34px] h-[34px] rounded-ubin grid place-items-center bg-g-putih shadow-putih border border-garis-2; }
  .kartu     { @apply bg-white rounded-kartu p-[18px] shadow-kartu border border-black/5; }
}
@media (prefers-reduced-motion: reduce) { *,*::before,*::after { animation: none !important; transition: none !important; } }
```

Komponen React (`resources/js/Components/`): `AppFrame`, `Sidebar`, `NavItem`, `TopBar`, `BottomNav`, `PageHead`, `Card`, `CardHead`, `IconTile`,
`Button` (utama/agen/putih/halus), `IconButton`, `Segmented`, `StatusPill`, `Avatar`, `StatCard`, `SegmentBar`, `BarChart`, `SegGauge`, `NoticePill`,
`DataTable`, `ActionList`, `AgentCard`, `AgentSteps`, `StepBudget`, `FindingsPanel`, `Receipt`, `ApprovalDock`, `Stepper`, `NotaScan`, `RejectDialog`, `Toast`.
Ikon `lucide-react`. Polling langkah agen: `router.reload({ only: ['steps'] })` tiap 2 detik selama `running`, berhenti di `waiting_approval`, `done`, atau `failed`.

---

## 13. Standar mutu layar baru

- [ ] Hanya tinta, abu, kobalt, dan merah untuk peringatan
- [ ] Maksimal satu kartu kobalt dan satu tombol utama
- [ ] Kartu dalam satu baris sama tinggi, kepala kartu berpola sama
- [ ] Ada keadaan kosong (arsir + kalimat ajakan), memuat, dan galat
- [ ] Tidak ada gulir horizontal di 390, 768, 1280, 1440
- [ ] Status punya ikon/titik + teks
- [ ] Navigasi keyboard berjalan dan fokusnya terlihat
- [ ] Muat di 1280×720 untuk layar 7, 9, dan 10

---

## 14. Celah yang diketahui

- Logo masih tanda sementara (tiga batang naik di ubin hitam). Perlu logo final sebelum video direkam.
- Sorot baris di foto asli bergantung pada apakah model mengembalikan koordinat. Jika tidak, sorot hanya di daftar hasil baca.
- Jika survei P9 memilih model persentase, kolom harga setor di nota diganti "harga jual × (1 − persen toko)".
- Ikon Lucide dimuat dari CDN. Jika gagal dimuat, halaman tetap jalan tanpa ikon. Di aplikasi pakai `lucide-react` agar tidak bergantung jaringan.
- Layar 6.1, 6.3–6.6, 6.8, 6.11–6.13 belum ada di sampel; ikuti komponen di §4.
