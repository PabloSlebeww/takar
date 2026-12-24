# Takar: Design System & Spesifikasi Tampilan

> **Status:** v1.0 (23 Desember 2026). Belum diterapkan ke kode.
> **Otoritas:** dokumen ini satu-satunya acuan visual Takar. Perilaku dan data mengikuti PRD versi (4)
> dan `docs/superpowers/specs/2026-12-23-takar-arsitektur-skema-design.md`.
> **Aturan untuk siapa pun yang membangun (manusia atau AI):** ikuti angka di sini persis. Kalau
> sesuatu tidak tertulis, **jangan mengarang**: pakai komponen terdekat di dokumen ini, lalu laporkan
> celahnya ke pemilik.
> **Referensi gaya:** `docs/referensi-gambar-design/` (16 gambar, lihat §2).
> **Pratinjau:** `docs/design/pratinjau.html` dengan `#beranda-awal`, `#beranda`, `#agen`, `#persetujuan`, `#foto` (statis, data contoh, bukan kode aplikasi).

---

## Aturan inti (baca ini dulu)

1. **Tema terang saja.** Kanvas abu dingin, kartu putih, tinta hampir hitam.
2. **Satu font: Plus Jakarta Sans.** Semua angka memakai `tabular-nums`. Teks terkecil **13px**.
3. **Oranye berarti "giliranmu".** Dipakai hanya untuk hal yang menunggu tindakan pemilik (termasuk tagihan draf), titik menu aktif, garis kemajuan halaman, dan logo. Bukan hiasan.
4. **Tombol utama hitam, berbentuk pil.** Satu layar punya tepat satu tombol utama.
5. **Status selalu ikon + teks + warna.** Warna sendirian tidak pernah menyampaikan arti.
6. **Ciri khas Takar adalah takaran** (§4): gelas takar per toko, garis ukur pada batang stok, meteran laku, dan jatah langkah agen.
7. **Daftar dulu, grafik belakangan.** Grafik hanya bila menjawab pertanyaan yang tidak dijawab angka.
8. **Tidak ada data hiasan.** Tidak ada persen kenaikan, grafik, atau rating yang tidak berasal dari database.
9. **Kartu untuk mengelompokkan, bukan menghias.** Tidak ada kartu di dalam kartu.
10. **Angka uang tidak pernah dianimasikan** dan selalu rata kanan di tabel.
11. **Dirancang di 1280×720** (ukuran rekam video), lalu disesuaikan ke HP.
12. **Tidak tertulis = jangan mengarang.**

---

## 0. Cara membaca

| Bagian | Isi |
|---|---|
| §1 | Karakter |
| §2 | Referensi: apa yang diambil dari tiap gambar |
| §3 | Token: warna, tipografi, radius, spasi, garis, ikon, gerak |
| §4 | Elemen khas: gelas takar, batang takar, rak toko, benang agen, nota |
| §5 | Komponen dasar |
| §6 | Tata letak dan navigasi |
| §7 | Spesifikasi 13 layar |
| §8 | Dialog, toast, keadaan kosong, memuat, gagal |
| §9 | Tulisan dan format angka |
| §10 | Aksesibilitas |
| §11 | Aturan video demo dan cetak |
| §12 | Larangan |
| §13 | Standar mutu untuk layar baru |
| §14 | Keputusan |
| §15 | Implementasi |
| §16 | Celah yang diketahui |

Satuan px. Ukuran layar: `hp < 768`, `sedang 768–1179`, `lebar ≥ 1180`. Nilai tunggal berlaku untuk semua ukuran.

---

## 1. Karakter

Takar dipakai produsen rumahan (contoh: Bu Rina, 15 toko titipan) untuk memastikan setiap rupiah tagihan benar sebelum dikirim. Rasanya harus seperti **buku kas yang rapi dengan asisten yang cekatan**: tenang saat membaca angka, tegas saat meminta keputusan.

Kata kunci: **terukur · lapang · angka jelas · satu keputusan per layar · agen yang kelihatan bekerja.**

Tiga sifat yang diminta pemilik, dan wujud konkretnya:

| Sifat | Wujudnya |
|---|---|
| Modern dan profesional | Pil hitam, kartu putih tanpa bayangan di kanvas abu, angka tabular besar |
| Eksploratif | Gelas takar, batang stok berarsir, benang agen bertakik tab, nota bergerigi |
| Mudah dipahami | Bahasa sehari-hari, status berikon, satu tombol utama, penjelasan di samping angka |

| Lakukan | Jangan |
|---|---|
| Kanvas `#EDEEF0`, kartu putih | Latar krem, gradien dekoratif, tekstur kertas |
| Angka besar dengan label kecil di bawahnya | Deretan 4 kartu angka identik sebagai pembuka setiap halaman |
| Daftar berbaris dengan garis tipis | Setiap baris dibungkus kartu berbayang sendiri |
| Tombol pil hitam, sekunder berkontur | Tombol berwarna-warni |
| Judul bobot 500–600, huruf kapital hanya di awal | Label HURUF BESAR berjarak di atas judul |
| Kalimat lengkap yang menjelaskan | Potongan info yang disambung titik tengah |
| Ikon garis Lucide | Emoji, ikon isi tebal, ilustrasi orang |

---

## 2. Referensi: apa yang diambil

Latar berwarna di sekeliling aplikasi pada gambar referensi adalah bingkai presentasi Dribbble, **bukan** bagian desain.

| Gambar | Isinya | Yang diambil | Dipakai di |
|---|---|---|---|
| 1 | Tagihan freelancer | Grafik tiang dengan lingkaran di bawahnya; baris bisa dibuka dengan alasan dan aksi; bahasa manusiawi | Gelas takar, Beranda, Persetujuan |
| 2 | Finexy | Tombol hitam, aksen oranye yang hemat, tabel tenang | Token, Beranda, Riwayat |
| 3 | Invoice gelap | Daftar kiri dan detail kanan; bilah aksi di bawah detail | Persetujuan (versi terang) |
| 4 | Dompet | Tabel lapang, batang membulat | Beranda |
| 5 | Jadwal tim | Angka besar bertitik status; kartu "menunggu persetujuan" | Beranda, Agen |
| 6 | Orbix | Menu aktif pil hitam; ajakan bertanya | Sidebar, Agen |
| 7 | Kesehatan | Batang arsir untuk bagian yang belum jadi; pengukur bersegmen | Batang takar |
| 8 | Toko online | Badge jumlah di sidebar | Sidebar |
| 9 | Analitik | Sel kecil berderet sebagai ringkasan | Rak toko |
| 10 | Daftar produk | Baris berkolom, strip ringkasan bergaris, pengukur per baris | Toko, Produk, meteran laku |
| 11 | Kasir restoran | Tombol tambah-kurang dan panel ringkasan di kanan | Form kiriman |
| 12 | Daftar pesanan | Tab filter berjumlah, paginasi | Tagihan |
| 13 | Rekam medis | Garis penghubung antar kejadian | Benang agen |
| 14 | Keuangan biru | Matriks titik, pil hitam | Rak toko |
| 15 | Kasir kopi | Struk dan format Rupiah | Nota tagihan |
| 16 | Linimasa kardiologi | Simpul ikon di garis, kartu menempel pada simpul, pil gelap untuk angka kunci, takik tab pada judul | Benang agen |

---

## 3. Token

### 3.1 Warna

```css
/* Netral */
--kanvas:       #EDEEF0;  /* latar aplikasi */
--surface:      #FFFFFF;  /* kartu, dialog, input */
--halus:        #F6F7F8;  /* hover baris, kepala tabel, kotak di dalam kartu */
--garis:        #E3E4E8;  /* garis pemisah dekoratif */
--garis-tegas:  #868993;  /* border input dan tombol sekunder (kontras 3,49) */
--tinta:        #141519;  /* teks utama, tombol utama */
--tinta-hover:  #2A2C33;
--tinta-2:      #43464E;  /* teks paragraf (9,44) */
--muted:        #62656E;  /* label, keterangan (5,82 di putih; 5,02 di kanvas) */

/* Aksen "giliranmu" */
--takar:        #F2561D;  /* grafik, ikon, penanda; BUKAN latar teks kecil berwarna putih */
--takar-tua:    #A33708;  /* teks oranye */
--takar-muda:   #FFEDE5;  /* latar pil dan sorotan */

/* Status: latar pil, teks pil, isian grafik */
--ok-bg: #DDF3EE;      --ok-fg: #0B6557;      --ok-mark: #0FA08A;
--tunggu-bg: #FFF1CC;  --tunggu-fg: #7A5200;  --tunggu-mark: #B07800;  /* border "perlu dipilih" */
--bahaya-bg: #FDE6E8;  --bahaya-fg: #9B1824;  --bahaya-mark: #A61B29;
--kirim-bg: #E7ECFD;   --kirim-fg: #2443AE;   --kirim-mark: #3F63E0;
--netral-bg: #ECEDF0;  --netral-fg: #4A4D56;  --netral-mark: #8A8D96;

/* Batang takar */
--track: #DADCE1;
```

**Satu warna satu arti:**

| Warna | Arti | Contoh |
|---|---|---|
| Oranye | Menunggu tindakanmu | Badge Persetujuan, simpul gerbang agen, pil "Perlu disetujui", gelas takar berisi draf |
| Teal (`ok`) | Beres | Disetujui, Lunas, Selesai, Sudah dicek |
| Kuning | Belum masuk | Belum lapor, Perlu dicek, Kurangi |
| Merah | Bermasalah atau ditolak | Selisih janggal, Ditolak, Gagal, Berhenti titip |
| Biru | Sudah keluar | Terkirim |
| Abu | Netral, belum ditagih | Siap ditagih, Draf kiriman, Tetap |

Teks putih di atas oranye hanya 3,43:1, jadi **dilarang** untuk teks. Di atas oranye pakai teks `--tinta` (5,32:1).

Kuning tidak pernah dipakai sebagai isian grafik karena tidak bisa dibedakan dari oranye oleh penyandang buta warna. Di grafik, "belum lapor" digambar sebagai **garis kosong bergaris putus**.

### 3.2 Tipografi

- Font: **Plus Jakarta Sans Variable** (`@fontsource-variable/plus-jakarta-sans`, di-bundle sendiri, tanpa Google Fonts). Fallback `ui-sans-serif, system-ui, sans-serif`.
- `font-variant-numeric: tabular-nums` pada `body`.
- Bobot: 400, 500, 600, 700. Tidak ada miring.

| Token | Desktop | HP | Bobot | Tracking | Untuk |
|---|---|---|---|---|---|
| `angka-xl` | 44/48 | 34/40 | 600 | -0.035em | Total utama. Maks 1 per layar |
| `angka-l` | 28/34 | 24/30 | 600 | -0.025em | Angka ringkasan |
| `judul` | 28/36 | 22/30 | 500 | -0.025em | Judul halaman |
| `judul-bagian` | 18/26 | 17/24 | 600 | -0.01em | Judul kartu dan bagian |
| `isi` | 14/22 | 15/22 | 400 | 0 | Teks dan isi tabel |
| `isi-kuat` | 14/22 | 15/22 | 600 | 0 | Nama toko, nominal |
| `kecil` | 13/18 | 13/18 | 400 | 0 | Keterangan, kepala kolom. Ukuran terkecil |
| `tombol` | 14/20 | 15/20 | 600 | 0 | Tombol, tab, pil |

`text-wrap: balance` untuk judul. Panjang baris paragraf maks 68ch.

### 3.3 Radius

| Token | Nilai | Untuk |
|---|---|---|
| `r-pil` | 999 | Tombol, tab, pil status, search, stepper |
| `r-kartu` | 24 | Kartu utama, dialog, bilah aksi |
| `r-blok` | 16 | Blok di dalam kartu, toast |
| `r-input` | 12 | Input, select, textarea |
| `r-kecil` | 10 | Thumbnail |
| `r-tick` | 3 | Garis takar |
| `r-tabung` | 6 atas, 10 bawah | Gelas takar |
| `r-tab` | 20 atas | Takik tab benang agen |

Radius dalam = radius luar − padding. Radius berbeda menunjukkan tingkat; jangan samakan semua.

### 3.4 Spasi

Skala basis 4: `4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64`.

| Konteks | Lebar | HP |
|---|---|---|
| Padding halaman | 24 | 16 |
| Jarak antar kartu | 16 | 12 |
| Padding kartu | 24 | 16 |
| Tinggi baris daftar | 56 | 64 |
| Jarak judul bagian ke isi | 16 | 12 |

Lebar konten maksimum 1280, ditengahkan di area kanan sidebar.

### 3.5 Garis dan bayangan

- Kartu: **tanpa border, tanpa bayangan**. Pemisahnya adalah kontras putih terhadap kanvas.
- Baris daftar: garis bawah 1px `--garis`.
- Bayangan hanya untuk yang melayang (dropdown, dialog, toast, bilah aksi): `0 12px 32px -12px rgb(20 21 25 / .22)`.
- Lapisan: `sidebar 20 · bilah aksi 30 · drawer 40 · dialog 50 · toast 60`.

### 3.6 Ikon

**Lucide** (`lucide-react`), `strokeWidth={1.75}`. Ukuran 16 (tombol, pil), 20 (sidebar, simpul), 24 (keadaan kosong).

| Konsep | Ikon | Konsep | Ikon |
|---|---|---|---|
| Beranda | `layout-dashboard` | Agen | `sparkles` |
| Persetujuan | `badge-check` | Tagihan | `receipt-text` |
| Kiriman berikutnya | `route` | Kiriman | `truck` |
| Laporan sisa | `clipboard-list` | Foto | `camera` |
| Toko | `store` | Produk | `package` |
| Riwayat | `history` | Keluar | `log-out` |
| Siap, selesai | `circle-check` | Belum lapor | `clock` |
| Janggal | `triangle-alert` | Data kurang | `circle-dashed` |
| Gagal | `circle-alert` | Berhenti titip | `ban` |
| Kirim | `send` | Lunas | `banknote` |
| WhatsApp | `message-circle` | Cetak | `printer` |
| Tambah jumlah | `trending-up` | Kurangi | `trending-down` |
| Tetap | `minus` | Memuat | `loader-circle` |

Tombol ikon wajib `aria-label`.

### 3.7 Gerak

| Token | Nilai |
|---|---|
| `ease` | `cubic-bezier(.2, 0, 0, 1)` |
| `cepat` | 120ms (hover, fokus) |
| `dasar` | 200ms (dropdown, dialog, baris dibuka) |
| `lambat` | 360ms (langkah agen masuk, rak toko terisi) |

**Hanya satu momen teratur di seluruh aplikasi: agen bekerja** (§4.4): simpul muncul, benang memanjang, dan rak toko terisi. Gerak lain hanya menjawab aksi pengguna. Tidak ada animasi masuk per kartu dan tidak ada angka menghitung naik.

`prefers-reduced-motion: reduce`: semua transform dan stagger mati.

---

## 4. Elemen khas

"Takar" artinya mengukur dengan pas. Semua elemen khas lahir dari garis ukur pada gelas takar.

### 4.1 Gelas takar (ciri utama, Beranda)

Menjawab: *toko mana yang menyumbang uang bulan ini, dan sudah sampai tahap apa?* Satu tabung ukur per toko; tinggi isi = nilai tagihannya.

```
 600 ─  ┌┐  ┌┐  ┌┐  ┌┐  ┌┐        ┌┐   ┌╌┐
 400 ─  ││  ██  ██  ││  ██        ││   ╎ ╎
 200 ─  ██  ██  ██  ██  ██   …    │⚠   ╎ ╎
   0 ─  ██  ██  ██  ██  ██        └┘   └╌┘
        (WB)(KS)(KM)(KT)(TS)      (TB) (WU)
```

- Tabung lebar maks 24, tinggi 176, sudut atas 6 dan bawah 10, latar `halus` dengan garis takar tiap seperenam.
- Skala kiri dalam ribuan rupiah, mulai dari 0, batas atas dibulatkan ke kelipatan 200.
- Di bawah tabung: lingkaran 30 berisi inisial toko.
- Hover atau fokus: cincin 2px `tinta`, inisial menjadi gelap, pil gelap berisi nominal lengkap. Klik membuka notanya.
- **Isi tabung mengikuti tahap tagihan:**

| Tahap | Tampilan |
|---|---|
| Sudah dihitung, belum dibuat tagihan | arsir 45°, `netral-mark` 3px berselang putih 3px |
| Draf, menunggu persetujuan | `takar` |
| Disetujui | `ok-mark` |
| Terkirim | `kirim-mark` |
| Lunas | `ok-mark` dengan ikon `banknote` putih di dasar tabung |
| Ditolak | arsir, inisial diberi ikon `x` |
| Janggal | tabung kosong berbingkai `bahaya-mark` dengan `triangle-alert` |
| Belum lapor atau data kurang | bingkai putus-putus, kosong |

- Pemetaan ini satu-satunya warna tahap tagihan; gelas takar, rak toko, dan pil selalu sepakat.
- Legenda dengan jumlah per tahap selalu tampil.
- Nilai berasal dari `RekapService` atau tagihan, tidak dihitung di browser.
- Lebih dari 20 toko: geser mendatar di dalam kartu. HP: diganti rak toko (§4.3) dengan tahap yang sama.

### 4.2 Batang takar (komposisi stok satu produk)

Menjawab: *dari barang yang ada di toko, ke mana perginya?* Panjang penuh = `stok_awal + kirim`.

```
 ╷  ╷  ╷  ╷  ╷  ╷  ╷  ╷  ╷  ╷  ╷     garis ukur tiap 10%
 ████████████████████████  ▨▨▨▨▨▨▨  ▪▪
 25 terjual, 8 sisa, 2 retur, dari 35
```

| Segmen | Gaya |
|---|---|
| Terjual | isian `tinta` |
| Sisa | arsir 45° (`track` dan putih), border 1px `netral-mark` |
| Retur | isian `netral-mark` |

- Tinggi 12, `r-tick`, jarak antar segmen 2, garis ukur 6px di atasnya.
- Keterangan angka **selalu** ditulis di bawah batang.
- **Janggal** (`sisa + retur > stok_awal + kirim`): batang diskalakan ke `sisa + retur`; garis tegak `bahaya-mark` 2px di posisi `stok_awal + kirim`; bagian yang melewati garis berwarna `bahaya-mark`; kalimat di bawahnya: "Tercatat 3 lebih banyak dari yang pernah ada di toko."
- **Varian tingkat laku** (Kiriman berikutnya): satu isian `tinta` sepanjang persentase, dengan penanda ambang di 30%, 40%, dan 85%.
- **Meteran laku** (baris daftar): 10 garis 4×16 berjarak 2, terisi sesuai persen, angka persen di kanannya. Persen = Σ terjual / Σ (stok_awal + kirim). Disembunyikan di HP.

### 4.3 Rak toko (ringkas, satu garis per toko)

Versi kecil gelas takar tanpa nilai. **Isinya memakai tabel tahap yang sama dengan §4.1** (arsir, oranye, teal, biru).

```
 ▮ ▮ ▮ ▮ ▮ ▮ ▮ ▮ ▮ ▮ ▮ ▮ ▮ ▲▮ ▯
 13 draf                1 janggal   1 belum lapor
```

| Keadaan toko | Bentuk garis |
|---|---|
| Punya angka (belum ditagih sampai lunas) | isian penuh sesuai tahap di §4.1 |
| Janggal | isian penuh `bahaya-mark` + segitiga 6px di atasnya |
| Belum lapor atau data kurang | kosong, border putus-putus `netral-mark` |

- Garis: tinggi 40, lebar maks 14, jarak 5, `r-tick`, menyusut mengikuti wadah. Lebih dari 30 toko: membungkus.
- Tiap garis adalah tombol dengan `aria-label` "Toko Berkah, selisih janggal". Klik membuka tokonya.
- Legenda dengan jumlah selalu tampil. Dipakai di Detail tugas agen dan Beranda versi HP.

### 4.4 Benang agen (linimasa tugas)

Menjawab: *apa yang sedang dan sudah dikerjakan agen?* Selalu **vertikal**.

```
 (✓) Ambil pengiriman               15 toko, 6 produk      0,2 dtk  ⌄
  │
 (✓) Ambil laporan sisa             14 lapor, 1 belum      0,2 dtk  ⌄
  │
 (!) Cek selisih                    1 toko janggal         0,1 dtk  ⌃
  │   ┌ Toko Berkah, keripik pisang ──────────────────┐
  │   │ Sisa + retur 25, padahal hanya pernah ada 22. │
  │   └───────────────────────────────────────────────┘
 (●) Menunggu persetujuanmu                      [ Periksa tagihan ]
```

| Keadaan simpul | Tampilan |
|---|---|
| Sedang berjalan | satu simpul di ujung benang: lingkaran putih border 2 `--tinta`, `loader-circle` berputar, teks "Agen sedang memilih langkah berikutnya" |
| Selesai | lingkaran `--tinta`, ikon putih `check` |
| Menemukan masalah | lingkaran `--bahaya-bg`, `triangle-alert` `--bahaya-fg`, detail terbuka otomatis |
| Gagal | lingkaran `--bahaya-mark`, `x` putih |
| Gerbang persetujuan | lingkaran 44 `--takar`, ikon `badge-check` `--tinta`, satu-satunya simpul oranye |

- Data `agent_steps` hanya berstatus `ok` atau `error`, dan langkah berikutnya baru diketahui setelah LLM memilihnya. Karena itu **tidak ada simpul "menunggu giliran"**. Simpul berjalan diturunkan dari status tugas, gerbang dari `waiting_approval`, dan "menemukan masalah" dari output `cek_selisih`.
- Garis benang 2px `--garis-tegas`, menghubungkan pusat simpul.
- **Takik tab** (ref 16): perintah tugas ditulis pada tab putih yang menyatu dengan sudut kiri atas kartu benang (sudut atas 20, lengkung balik 20 di sisi kanan tab; sudut kiri atas kartu 0).
- Perintah bisa sampai 500 huruf: tab selalu **satu baris** dengan elipsis; teks lengkap muncul saat hover atau fokus.
- Satu angka kunci hasil langkah boleh tampil sebagai **pil gelap** (mis. total draf). Maks 1 per benang.
- Judul langkah memakai bahasa manusia; **nama tool asli** (`ambil_pengiriman`) tampil `kecil` `--muted` di bawahnya karena juri perlu melihat tool calling.
- Dibuka: blok `--halus` `r-blok` berisi Input, Output (tabel ringkas, bukan JSON mentah; tautan "Lihat JSON"), dan Durasi.
- Kepala tugas menampilkan **jatah langkah**: 8 garis takar kecil (6×16), terisi sesuai langkah terpakai, dengan teks "6 dari 8 langkah".
- **Polling 2 detik bisa membawa beberapa langkah sekaligus:** tampilkan satu per satu berjarak 400ms. Dengan reduced motion, tampil serentak.

### 4.5 Nota tagihan

Dipakai untuk rincian satu toko di Persetujuan, detail Tagihan, dan cetak.

- Kartu putih lebar 100% (maks 520), tepi atas dan bawah **bergerigi** (lingkaran radius 6 tiap 16px, dibuat dengan `mask`, bukan gambar).
- Kepala: nama toko `judul-bagian`, periode, nomor tagihan, pil status.
- Isi: satu blok per produk: nama `isi-kuat` kiri, subtotal kanan; di bawahnya "25 × Rp8.000"; di bawahnya batang takar.
- Garis putus-putus sebelum total. Total `angka-l`.

---

## 5. Komponen dasar

### 5.1 Tombol

| Varian | Default | Hover | Untuk |
|---|---|---|---|
| `utama` | bg `tinta`, teks putih | `tinta-hover` | Satu aksi utama per layar |
| `kedua` | bg surface, border `garis-tegas`, teks tinta | bg `halus` | Aksi pendukung |
| `halus` | transparan, teks `tinta-2` | bg `halus` | Aksi baris dan toolbar |
| `bahaya` | bg surface, border `garis-tegas`, teks `bahaya-fg` | bg `bahaya-bg` | Tolak, hapus (selalu lewat dialog) |
| `terang` | bg putih, teks tinta | bg `halus` | Di atas blok `tinta` |

Tinggi `sm` 32, `md` 40, `lg` 48; padding samping 14, 18, 24; ikon 16, jarak 8. Di HP minimal 44.

Disabled: opacity .45. Memuat: ikon diganti spinner, teks berubah ("Menyetujui…"), `aria-busy`. Fokus: `outline 2px var(--tinta); offset 2px` (di atas blok gelap: putih). Tekan: `scale(.98)`.

Label = kata kerja + objek: "Setujui tagihan", "Simpan laporan". Nama aksi sama dari tombol sampai toast ("Setujui" → "Disetujui").

### 5.2 Form

- Input tinggi 44, `r-input`, border 1px `garis-tegas`, padding samping 14, teks 14 (HP 16 agar iOS tidak zoom).
- Fokus: border `tinta` + ring 3px `rgb(20 21 25 / .12)`. Error: border dan ring merah, pesan `kecil` `bahaya-fg` dengan `circle-alert`, terhubung `aria-describedby`.
- Urutan: label `isi-kuat`, kontrol, bantuan `kecil` `muted`. Wajib ditandai teks "(wajib)".
- **Stepper jumlah** (ref 11): pil berisi `−`, input angka rata tengah lebar 56, `+`. Tombol 36 (HP 44). Tidak boleh di bawah 0.
- **Input rupiah:** awalan "Rp" di dalam kotak, titik ribuan otomatis, rata kanan.
- **Unggah foto:** area tinggi 200, border 1.5px putus-putus, `r-blok`, ikon `camera`; tombol "Ambil foto" (HP, `capture="environment"`) dan "Pilih berkas". Keterangan "JPG atau PNG, maksimal 5 MB".

### 5.3 Tab filter

Pil berjajar di atas daftar, tiap tab berisi nama dan jumlah ("Terkirim 4"). Aktif: bg `tinta`, teks putih. HP: geser mendatar.

### 5.4 Pil status

Tinggi 26, padding samping 10, ikon 14, teks 13/600. Label tetap:

| Objek | Nilai data | Label | Warna | Ikon |
|---|---|---|---|---|
| Toko | `siap` | Siap ditagih | netral | `circle-check` |
| | `belum_lapor` | Belum lapor | tunggu | `clock` |
| | `data_kurang` | Laporan lama kosong | tunggu | `circle-dashed` |
| | `janggal` | Selisih janggal | bahaya | `triangle-alert` |
| Laporan | `draft` | Perlu dicek | tunggu | `clock` |
| | `confirmed` | Sudah dicek | ok | `circle-check` |
| Kiriman | `draft` | Draf | netral | `circle-dashed` |
| | `dikirim` | Diantar | ok | `truck` |
| Tagihan | `draft` | Perlu disetujui | oranye (`takar-muda`, `takar-tua`) | `badge-check` |
| | `approved` | Disetujui | ok | `check` |
| | `rejected` | Ditolak | bahaya | `x` |
| | `sent` | Terkirim | kirim | `send` |
| | `paid` | Lunas | ok, **isian penuh** bg `ok-fg` teks putih | `banknote` |
| Tugas agen | `planning` | Menyiapkan | netral | `loader-circle` |
| | `running` | Berjalan | netral | `loader-circle` |
| | `waiting_approval` | Menunggu kamu | oranye | `badge-check` |
| | `executing` | Memproses | netral | `loader-circle` |
| | `done` | Selesai | ok | `circle-check` |
| | `failed` | Gagal | bahaya | `circle-alert` |
| Saran kirim | `naik` | Tambah | ok | `trending-up` |
| | `tetap` | Tetap | netral | `minus` |
| | `turun` | Kurangi | tunggu | `trending-down` |
| | `berhenti` | Berhenti titip | bahaya | `ban` |
| | `data_kurang` | Data belum lengkap | netral | `circle-dashed` |

### 5.5 Daftar dan tabel

- Di dalam kartu, padding 0. Kepala kolom tinggi 40, bg `halus`, `kecil` 600 `muted`, huruf biasa.
- Baris 56, padding samping 24, garis `garis`, hover `halus`. Angka rata kanan.
- **Baris bisa dibuka** (ref 1): chevron di kanan; isi terbuka di bawah baris berisi penjelasan satu kalimat dan aksi.
- Seluruh baris bisa diklik bila punya halaman detail; tombol di dalamnya tidak memicu klik baris.
- Paginasi 20 per halaman, hanya bila lebih dari 20.
- HP: tiap baris menjadi blok dua tingkat: nama + nominal, lalu pil + aksi.

### 5.6 Lain-lain

- **Kartu:** surface, `r-kartu`, padding 24. Judul bagian kiri, satu tautan atau tombol `halus` di kanan.
- **Blok gelap:** bg `tinta`, teks putih, `r-kartu`. Maks **1 per layar**, untuk keputusan atau ajakan utama.
- **Strip ringkasan** (ref 10): 2–4 angka dalam **satu** kartu, dipisah garis tegak, bukan kartu terpisah.
- **Chip contoh perintah:** `r-pil`, border 1px `garis-tegas`, padding 5×12, teks `kecil`. Klik mengisi kotak perintah.
- **Baris terpilih** (daftar dan nota): bg `halus`, nama `isi-kuat`, `aria-current`.
- **Select dan tanggal:** kontrol bawaan browser dengan gaya input di §5.2.
- **Favicon dan judul tab:** tiga garis takar `takar` di kotak `tinta` membulat; judul "Persetujuan, Takar".
- **Badge jumlah:** tinggi 20, min 20, bg `takar`, teks `tinta` 13/700. Hanya untuk hal yang menunggu tindakan.
- **Avatar toko:** lingkaran 36 `netral-bg`, dua huruf inisial `tinta`. Tidak ada foto orang.
- **Tooltip:** bg `tinta`, teks putih `kecil`, `r-input`, muncul pada hover dan fokus. Tidak menyimpan informasi penting satu-satunya.
- **Pemilih periode:** pil berisi `chevron-left`, "Desember 2026", `chevron-right`. Satu di kepala halaman; berlaku untuk seluruh isi halaman; disimpan di URL `?periode=2026-12`.

---

## 6. Tata letak dan navigasi

### 6.1 Kerangka

```
┌──────────┬────────────────────────────────────────────────────┐
│ ▂▄▆ takar│  Judul halaman          [‹ Desember 2026 ›] [Aksi] │ 72
│          ├────────────────────────────────────────────────────┤
│ Beranda  │                                                    │
│ Agen     │   konten (padding 24, maks 1280)                   │
│ Persetuj.│                                                    │
│ Tagihan  │                                                    │
│ Kiriman  │                                                    │
│ brktnya  │                                                    │
│ Catatan  │                                                    │
│ Data     │                                                    │
│ ──────   │                                                    │
│ akun     │                                                    │
└──────────┴────────────────────────────────────────────────────┘
    232
```

- Aplikasi memenuhi layar. **Tidak ada** bingkai membulat di sekeliling seluruh aplikasi.
- Sidebar di atas kanvas (tanpa kartu), lebar 232, sticky setinggi layar.
- Item: tinggi 40, `r-pil`, ikon 20, teks 14/600 `tinta-2`. Aktif: bg `tinta`, teks putih, **titik oranye 6px** di kanan.
- Urutan menu:
  - tanpa judul grup: Beranda, Agen, Persetujuan (badge), Tagihan, Kiriman berikutnya
  - "Catatan": Kiriman, Laporan sisa
  - "Data": Toko, Produk
  - "Lainnya": Riwayat
- Bawah: nama usaha dan pemilik, tombol Keluar. Untuk akun demo: tombol `halus sm` "Atur ulang data demo" dengan dialog konfirmasi.
- Sedang (768–1179): sidebar menjadi rel ikon 72 dengan tooltip.
- HP: bilah bawah 5 item (Beranda, Agen, Setujui, Foto, Lainnya), tinggi 64 + area aman. "Foto" langsung membuka Laporan sisa. "Lainnya" membuka lembar berisi menu sisanya dan Keluar.

### 6.2 Tata letak isi

| Pola | Dipakai di |
|---|---|
| **A. Fokus + samping** (kolom 8/4) | Beranda, Agen |
| **B. Daftar + nota** (kolom 6/6) | Persetujuan, detail tagihan |
| **C. Daftar penuh** | Toko, Produk, Kiriman, Tagihan, Riwayat, Kiriman berikutnya |
| **D. Berdampingan** | Konfirmasi foto (6/6), form kiriman (7/5) |

Grid 12 kolom, jarak 16. HP: semua satu kolom, urutan sesuai DOM.

---

## 7. Spesifikasi layar

Route dan nama props mengikuti blok **Interfaces** di `docs/superpowers/plans/2026-12-23-takar-mvp.md`. Riwayat menggabungkan `agent_steps` (aksi agen) dan `audit_logs` (aksi pemilik).

Data contoh mengikuti skenario demo: 15 toko, 6 produk, Desember 2026.

### 7.1 Login
Tujuan: juri dan pemilik masuk dalam satu klik.

```
┌───────────────────────┬──────────────────────────────┐
│ ▂▄▆ takar             │  (blok gelap)                │
│                       │                              │
│ Masuk ke Takar        │  Rekap semua toko            │
│ [ Email            ]  │  titipan dengan              │
│ [ Kata sandi    👁 ]  │  satu kalimat.               │
│ [      Masuk       ]  │                              │
│                       │  ▂▄▆  (logo besar)           │
│ Akun demo untuk juri  │                              │
│ demo@takar.test       │                              │
│ [ Pakai akun demo ]   │                              │
└───────────────────────┴──────────────────────────────┘
```
- "Pakai akun demo" mengisi form lalu masuk. Tidak ada pendaftaran.
- Gagal: "Email atau kata sandi salah." di atas form. HP: blok gelap disembunyikan.

### 7.2 Beranda
Tujuan: dalam 3 detik tahu apa yang harus dilakukan.

```
 Beranda                                     [‹ Desember 2026 ›]
┌──────────────────────────────────────────┬──────────────────┐
│ 13 tagihan menunggu persetujuanmu        │ (blok gelap)     │
│ Rp5.008.000                  [Periksa ▸] │ Tanya agen       │
│ Nilai terjual Rp5.008.000, 486 bungkus   │ [ Ketik perintah]│
│ 600┤ ▯ █ █ ▯ █ ▯ ▯ … ⚠ ┆                │ (contoh) (contoh)│
│   0┤ █ █ █ █ █ █ █ …     ┆               ├──────────────────┤
│     WB KS KM KT TS …    TB WU            │ Tagihan per bulan│
│ ■ 13 menunggu  ■ 1 janggal  ▯ 1 belum    │ Okt ████  4,31 jt│
├──────────────────────────────────────────┤ Des █████ 5,01 jt│
│ Perlu kamu cek                           ├──────────────────┤
│ Toko Berkah     Selisih janggal      ⌄   │ Belum dibayar    │
│ Warung Ujang    Belum lapor          ⌄   │ Rp0              │
└──────────────────────────────────────────┴──────────────────┘
```
- Kartu utama berisi judul keadaan, angka, satu tombol utama, lalu gelas takar (§4.1).
- **Angka besar selalu menjelaskan judulnya:** draf = total draf; siap dikirim = total yang disetujui; belum ada tagihan = nilai terjual.
- Baris di bawah angka selalu memuat total terjual periode itu (PRD): "Nilai terjual bulan ini Rp5.008.000, 486 bungkus". Bila angka besar sudah nilai terjual, cukup "Nilai terjual bulan ini, 445 bungkus". Sumbernya `RekapService`.
- Judul dan tombol berubah menurut keadaan, urut prioritas:
  1. ada draf: "13 tagihan menunggu persetujuanmu", tombol "Periksa tagihan";
  2. ada yang disetujui belum dikirim: "12 tagihan siap dikirim", tombol "Kirim tagihan";
  3. belum ada tagihan: "Belum ada tagihan untuk Desember", tombol "Minta agen merekap";
  4. semua beres: "Semua tagihan Desember sudah dikirim".
- Keadaan awal demo: keadaan 3, tabung berarsir untuk 12 toko siap, 1 janggal, 2 belum lapor.
- "Belum dibayar" menjumlahkan tagihan `approved` dan `sent` pada periode terpilih, sama dengan layar Tagihan.
- "Perlu kamu cek" (toko janggal dan belum lapor): baris bisa dibuka; isi: satu kalimat alasan dan aksi ("Buka laporan", "Isi laporan").
- Tagihan per bulan: batang mendatar satu warna; bulan terpilih `tinta`, lainnya `track`; nilai di ujung batang.
- Kosong (belum ada data): "Mulai dari menambah produk dan toko." dengan dua tombol.
- HP: urutan kartu utama (rak toko), Perlu kamu cek, Tanya agen, lainnya.

### 7.3 Produk
```
 Produk                                          [Tambah produk]
 Nama                        Harga setor   Harga jual saran   Masa simpan   ⋯
 Keripik singkong balado         Rp8.000        Rp10.000         60 hari
```
- Form di drawer kanan lebar 440: nama, harga setor (wajib), harga jual saran, masa simpan.
- Bantuan harga setor: "Jumlah yang dibayar toko per bungkus. Tagihan lama tidak ikut berubah."
- Hapus: dialog. Kosong: "Belum ada produk" + "Tambah produk pertama".

### 7.4 Toko
```
 Toko mitra                        [cari toko]        [Tambah toko]
 (WB) Warung Bu Sari   0812-xxxx   Belum lapor    Rp392.000 bulan lalu  ⋯
```
- Kolom: avatar + nama + alamat, nomor WhatsApp, status periode ini, tagihan terakhir, aksi.
- Form drawer: nama, alamat, nomor WhatsApp ("08… akan diubah ke 62…"), koordinat (opsional).
- Kosong: "Belum ada toko mitra" + "Tambah toko pertama".

### 7.5 Kiriman
Daftar: tanggal, toko, jumlah bungkus, pil status, aksi "Tandai diantar".

Form (ref 11, pola D 7/5):
```
┌ Pilih produk ──────────────────────┐┌ Ringkasan kiriman ────────┐
│ Toko [Warung Bu Sari ▾]  Tgl [   ] ││ Keripik balado   30       │
│ Keripik balado   Rp8.000  [− 30 +] ││ Kue nastar       20       │
│ Keripik original Rp8.000  [−  0 +] ││ ─────────────────────     │
│ Kue nastar       Rp12.000 [− 20 +] ││ 50 bungkus                │
│                                    ││ Nilai setor Rp480.000     │
│                                    ││ [Simpan sebagai draf]     │
│                                    ││ [Simpan sudah diantar]    │
└────────────────────────────────────┘└───────────────────────────┘
```
- Semua produk tampil dengan stepper bernilai 0; tidak ada "tambah baris".
- Jika toko punya sisa, tampil di baris: "masih ada 5 di toko".
- Saran dari F3 yang dijadikan draf ditandai "Dari saran agen".
- HP: ringkasan menjadi bilah bawah dengan total dan tombol.

### 7.6 Laporan sisa
Data: `{stores, periode, produkWajib:[{id,nama,stokAwal,kirim}], laporan}`.

```
 Laporan sisa                                  [‹ Desember 2026 ›]
┌ Toko ───────────────┐┌ Warung Bu Sari ─────────────────────────┐
│ Warung Bu Sari  🕓  ││ [ 📷 Foto nota atau rak ]                │
│ Kedai Teras     ✓   ││ atau isi sendiri                        │
│ Toko Berkah     ⚠   ││ Produk          Pernah ada  Sisa  Retur │
│ …                   ││ Keripik balado  35 (5+30)  [ 8 ] [ 2 ]  │
│                     ││ Kue nastar      20 (0+20)  [ 4 ] [ 0 ]  │
│                     ││                    [Simpan laporan]     │
└─────────────────────┘└─────────────────────────────────────────┘
```
- Daftar toko diurutkan: belum lapor di atas.
- "Pernah ada" = stok awal + kirim. Isian sisa kosong, **bukan 0**.
- Simpan dinonaktifkan sampai semua produk wajib terisi, dengan teks "2 produk belum diisi".
- `sisa + retur > pernah ada`: baris merah dengan "Lebih 3 dari yang pernah ada. Cek lagi hitungannya." Laporan tetap boleh disimpan; toko akan ditahan.
- Terkunci (tagihan sudah disetujui): semua input mati, keterangan "Tagihan periode ini sudah disetujui, laporan tidak bisa diubah."
- HP: layar utama pemilik di toko. Daftar toko → satu toko; tombol foto setinggi 56 di paling atas; stepper 44.

### 7.7 Konfirmasi foto
Data: `{foto_path, items:[{product_id,nama_terbaca,qty_sisa,qty_retur}]}`.

```
 Cek hasil baca: Warung Bu Sari
┌ Foto (sticky) ──────────────┐┌ Yang terbaca ──────────────────────┐
│                             ││ Tertulis "kripik balado"           │
│        [ foto nota ]        ││ [Keripik singkong balado ▾]        │
│                             ││                Sisa [8]  Retur [2] │
│  [−] [+] [putar]            ││ ⚠ Tertulis "nastar kj"             │
│                             ││ [Pilih produk ▾]   Sisa [4] …      │
└─────────────────────────────┘│ [Ulangi foto]    [Simpan laporan]  │
                               └────────────────────────────────────┘
```
- Membaca (bisa sampai 30 detik): foto tampil dulu, di atasnya garis pindai tipis turun-naik; di kanan skeleton baris dan teks "Sedang membaca nota. Biasanya kurang dari 30 detik."
- Baris tak dikenali: border kuning, pil "Pilih produknya", wajib dipilih atau dihapus.
- Angka tak terbaca: input kosong dengan bantuan "Tidak terbaca, isi sendiri".
- Baris yang diubah pemilik diberi teks kecil "Kamu ubah".
- Gagal: "Foto tidak bisa dibaca. Coba foto lebih dekat dan terang, atau isi sendiri." + "Ulangi foto" dan "Isi sendiri".
- Di bawah foto: tombol bulat perkecil, perbesar, putar, dan kalimat "Cocokkan angka dengan foto sebelum disimpan."
- "Simpan laporan" nonaktif selama ada produk belum dipilih, dengan teks "1 produk belum dipilih".
- Latar di belakang foto memakai `tinta-2`.
- HP: judul dan nama toko bertumpuk; foto di atas (tinggi 240, ketuk untuk memperbesar), hasil baca di bawah, tombol sticky.

### 7.8 Agen
```
 Agen
          Mau mengerjakan apa hari ini?
     ┌──────────────────────────────────────────────┐
     │ Rekap dan tagih semua toko bulan Desember  ↑ │
     └──────────────────────────────────────────────┘
      (Rekap dan tagih…) (Berapa yang dikirim Januari?)
      Agen akan berhenti dan menunggumu sebelum tagihan dibuat final.

 Tugas sebelumnya
 Rekap dan tagih semua toko…   Menunggu kamu   hari ini 09.12
```
- Kotak perintah: kartu putih `r-kartu`, textarea 2 baris, tombol bulat 44 `tinta` berikon `arrow-right`. Enter mengirim, Shift+Enter baris baru. Maks 500 huruf.
- Contoh perintah adalah chip yang mengisi kotak.
- Ada tugas berjalan: kotak dinonaktifkan, "Tunggu tugas yang sedang berjalan selesai." + tautan.

### 7.9 Detail tugas agen
Data: `{task:{status,hasil,error}, steps:[{urutan,tool,input,output,status,durasiMs}]}`.

```
 [‹ Agen]                             (Menunggu kamu)  ▮▮▮▮▮▮▯▯ 6 dari 8 langkah
╭ Rekap dan tagih semua toko ╮
│                            ╰────────┐┌ Hasil sementara (4) ───────┐
│ (✓) Ambil pengiriman                ││ ▮▮▮▮▮▮▮▮▮▮▮▮▮▲▯           │
│ (✓) Ambil laporan sisa              ││ 13 draf, 1 janggal,        │
│ (✓) Hitung rekap                    ││ 1 belum lapor              │
│ (!) Cek selisih                     ││                            │
│ (✓) Buat draf tagihan               ││ Total draf                 │
│ (●) Menunggu persetujuanmu          ││ Rp5.008.000                │
└─────────────────────────────────────┘└────────────────────────────┘
```
- Enam langkah **harus muat** di 1280×720 tanpa menggulir (saat detail tertutup).
- Panel kanan terisi mengikuti langkah: rak toko muncul kosong setelah `ambil_pengiriman`, berarsir setelah `cek_selisih`, lalu oranye dan total tampil setelah `buat_draf_invoice`.
- Tugas rekomendasi langsung `done` tanpa gerbang: tombol utama "Lihat saran kiriman".
- Selesai dengan ringkasan: kartu "Kata agen" berisi `hasil`. Ini teks LLM, **tanpa angka yang dipakai untuk tagihan**.
- Gagal: simpul merah, kalimat penyebab, "Coba lagi". Tidak pernah menampilkan jejak error mentah.
- HP: benang di atas, hasil sementara di bawahnya.

### 7.10 Persetujuan
Data: `{periode, invoices:[{id,toko,total,status,items[]}], ditahan:[{nama,status}]}`.

```
 Persetujuan                                   [‹ Desember 2026 ›]
┌ 2 toko ditahan ────────────────┐┌ Nota ──────────────────────────┐
│ Toko Berkah     Selisih janggal││ Warung Bu Sari    Perlu disetujui
│ Warung Ujang    Belum lapor    ││ Keripik balado       Rp200.000 │
└────────────────────────────────┘│ 25 × Rp8.000                   │
┌ 13 perlu disetujui      Laku ──┐│ ████████▨▨▪  25 terjual, 8 sisa│
│ Warung Bu Sari  ▮▮▮▯ Rp392.000 ││ Kue nastar           Rp192.000 │
│ Kantin SMA      ▮▮▮▮ Rp528.000 ││ Total                Rp392.000 │
│ …                              ││ [Ubah sisa] [Tolak]  [Setujui] │
└────────────────────────────────┘└────────────────────────────────┘
┌ (bilah gelap, sticky) 13 draf, Rp5.008.000   [Setujui semua 13 tagihan] ┐
└──────────────────────────────────────────────────────────────────────┘
```
- Baris: nama, meteran laku, total; hover menampilkan "Tolak". Klik membuka notanya. **Tidak ada kotak centang**: backend hanya menyediakan setujui satu dan setujui semua draf. Yang tidak ingin disetujui ditolak dulu, lalu sisanya disetujui.
- "Setujui semua" adalah tombol utama di bilah bawah dan **selalu menyebut jumlah tagihan**, dengan total rupiah di sampingnya. Karena tidak bisa dibatalkan, muncul dialog: "Setujui 12 tagihan senilai Rp4.664.000?", "Tagihan yang sudah disetujui tidak bisa diubah.", tombol "Batal" dan "Setujui 12 tagihan".
- Tagihan yang ditolak pindah ke daftar "Ditolak" di bawah, beserta alasannya.
- **Tolak** membuka dialog dengan alasan wajib dan pilihan cepat ("Jumlah tidak cocok", "Toko minta dicek").
- **Ubah sisa:** baris nota menjadi stepper sisa dan retur saja; terjual dan total dihitung server dan tidak bisa diketik. Tombol "Simpan dan hitung ulang".
- **Ditahan:** kartu terpisah **di atas** daftar draf (adegan pertama demo dan harus terlihat di 720p), judul "2 toko ditahan, tanpa tagihan", tanpa tombol setujui; aksi "Buka laporan" atau "Isi laporan". Toko janggal yang dibuka menampilkan batang yang melewati batas.
- Bilah bawah berdiri di atas alas warna `kanvas` supaya baris daftar tidak mengintip di bawahnya.
- "Ubah sisa" yang membuat terjual negatif **ditolak**: baris merah "Sisa dan retur melebihi 35 yang pernah ada.", tombol simpan nonaktif.
- Setelah disetujui: baris berpindah ke daftar "Disetujui" di bawah dengan tombol "Kirim WhatsApp"; bilah gelap berubah "12 tagihan siap dikirim".
- Total berubah karena laporan diubah: "Angkanya berubah sejak draf dibuat. Hitung ulang dulu." + tombol.
- Kosong: "Tidak ada yang menunggu persetujuan." + "Minta agen merekap".
- HP: daftar penuh; ketuk membuka nota sebagai lembar dari bawah; bilah aksi di atas bilah navigasi.

### 7.11 Tagihan
```
 Tagihan                                        [‹ Desember 2026 ›]
 Belum dibayar Rp4.664.000  │  Terkirim 4  │  Lunas 0       (strip)
 (Semua 13) (Disetujui 8) (Terkirim 4) (Lunas 0) (Ditolak 1)
 Warung Bu Sari   Rp392.000  Disetujui   [Kirim WhatsApp]
 Koperasi Melati  Rp464.000  Terkirim    [Tandai lunas]
```
- "Kirim WhatsApp" membuka **pratinjau pesan** (gelembung berisi teks dari parameter `text` pada `waLink`); tombol "Buka WhatsApp" membuka `waLink` di tab baru.
- Tagihan `approved` juga punya "Tandai lunas" sebagai tombol `halus` (toko membayar langsung).
- Sekembalinya, baris menanyakan "Sudah terkirim?" dengan tombol "Ya, tandai terkirim". Status tidak berubah sendiri.
- Detail: nota (§4.5) + riwayat status (siapa, kapan) + "Cetak".
- Kosong: "Belum ada tagihan periode ini."

### 7.12 Kiriman berikutnya
Data: `[{store_id,product_id,aksi,jumlah,alasan, terjual, tersedia, kirim_terakhir}]`.

```
 Kiriman berikutnya                              [untuk Januari 2027]
┌ Kata agen ───────────────────────────────────────────────────────┐
│ Tambah di 4 toko, kurangi di 3, dan hentikan 1.                  │
└──────────────────────────────────────────────────────────────────┘
 (Semua) (Tambah 4) (Kurangi 3) (Berhenti 1)
 ▾ Toko Sumber Rasa                                    Berhenti titip
   Keripik pisang  ┊▆▆┊┊──────────┊─  18%   30 → 0   Berhenti titip
   Laku di bawah 30% tiga bulan berturut-turut.
                                        [Jadikan draf kiriman]
```
- `jumlah` kosong (data belum lengkap) ditulis "–" dan tidak ikut dijadikan draf.
- Dikelompokkan per toko; baris produk: nama, batang tingkat laku dengan ambang, persen, "kirim terakhir → saran", pil.
- "Jadikan draf kiriman" (utama) membuat draf dari **semua** saran (backend tidak mendukung memilih sebagian); jumlahnya bisa diubah di layar Kiriman sebelum diantar. "Berhenti" menghasilkan 0.
- Kosong: "Butuh minimal satu bulan data yang sudah dilaporkan."

### 7.13 Riwayat
```
 Riwayat                                   (Semua) (Kamu) (Agen)
 Hari ini
 09.14  Kamu menyetujui 12 tagihan senilai Rp4.664.000          ⌄
 09.14  Kamu menolak tagihan Kedai Teras: jumlah tidak cocok    ⌄
 09.12  Agen membuat 13 draf tagihan                            ⌄
```
- Satu kalimat per kejadian, dengan pelaku di depan. Dibuka: data sebelum dan sesudah sebagai tabel dua kolom.
- Dikelompokkan per hari, terbaru di atas.

---

## 8. Overlay dan keadaan

**Dialog:** lebar 440, `r-kartu`, padding 24, latar `rgb(20 21 25 / .4)`. Judul berupa pertanyaan, satu kalimat akibat, tombol "Batal" lalu aksi (nama aksi, bukan "OK"). Fokus awal di "Batal", `Esc` menutup. HP: lembar dari bawah.

**Drawer form:** dari kanan, lebar 440 (HP penuh), tombol simpan sticky di bawah. Menutup dengan isian berubah: tanyakan dulu.

**Toast:** kanan bawah (HP atas), bg `tinta`, teks putih, `r-blok`, maks 2. Berhasil hilang 4 detik; gagal tetap sampai ditutup. `aria-live`.

**Memuat:** pindah halaman memakai garis kemajuan Inertia 2px `takar`. Data yang menunggu memakai skeleton berbentuk seperti isinya. Tidak ada spinner satu halaman penuh.

**Kosong:** lingkaran 56 `halus` dengan ikon 24, judul `judul-bagian`, satu kalimat yang menyuruh bertindak, satu tombol.

**Gagal:**

| Kejadian | Teks | Aksi |
|---|---|---|
| LLM tidak menjawab | "Agen tidak mendapat jawaban. Datamu aman." | Coba lagi |
| Lebih dari 8 langkah | "Agen berhenti setelah 8 langkah tanpa selesai. Tidak ada tagihan yang dikirim." | Coba lagi |
| Kuota LLM habis | "Kuota layanan AI habis. Data laporanmu tetap aman." | Coba lagi |
| Validasi | Pesan di bawah isian | Perbaiki |
| Aksi pada status salah | "Tagihan ini sudah disetujui." | Muat ulang |
| Koneksi putus saat polling | Pil "Menyambung ulang…" di kepala tugas | Otomatis |
| 404 / 500 | "Halaman tidak ditemukan" / "Ada gangguan di server" | Ke Beranda |

Pesan tidak meminta maaf dan selalu menyebut apa yang bisa dilakukan.

---

## 9. Tulisan dan angka

- Bahasa Indonesia sehari-hari yang sopan. Pemilik disapa "kamu". Kalimat aktif.
- Huruf kapital hanya di awal kalimat dan nama diri.
- Tanpa istilah sistem: "tagihan" (bukan invoice), "toko" (bukan store), "agen" untuk AI. Nama tool hanya tampil di benang agen.
- Tanpa tanda seru, emoji, dan titik tengah penyambung info. Gunakan kalimat, koma, atau kolom.

| Jenis | Format |
|---|---|
| Uang | `Rp392.000`, tanpa spasi dan desimal (`Intl.NumberFormat('id-ID')`) |
| Uang ringkas | `4,72 jt`, hanya di grafik |
| Jumlah | "25 bungkus" |
| Tanggal | "23 Des 2026"; panjang "Rabu, 23 Desember 2026" |
| Waktu | "09.12" |
| Periode | "Desember 2026" |
| Durasi agen | "0,2 dtk" |
| Telepon | tampil "0812-3456-7890", disimpan `62812…` |

**Pesan WhatsApp:**
```
Halo {nama_toko}, ini tagihan titipan {periode} dari {nama_usaha}.

{produk}: {terjual} × {harga_setor} = {subtotal}
...
Total: {total}

Terima kasih.
```

---

## 10. Aksesibilitas

- Kontras teks ≥ 4,5:1; grafik dan batas input ≥ 3:1. Semua nilai di §3.1 sudah diperiksa.
- Status tidak pernah hanya warna.
- Fokus terlihat di semua kontrol. Urutan tab mengikuti urutan baca.
- Target sentuh ≥ 44 di HP, ≥ 32 di desktop.
- Skip link "Lewati ke isi". Satu `h1` per halaman.
- Tabel memakai `<table>` dengan `<th scope>`. Batang takar punya teks pengganti lengkap.
- Langkah agen baru diumumkan lewat `aria-live="polite"`.

---

## 11. Video demo dan cetak

**Video (satu take, 720p):**
- Jendela browser berukuran isi **1280×720**, zoom 100%, bilah bookmark disembunyikan, sehingga 14px di layar = 14px di video.
- Tanpa menggulir: blok utama Beranda, seluruh benang 6 langkah, nota dan bilah setujui di Persetujuan.
- Tidak ada teks di bawah 13px dan tidak ada teks abu muda.
- Kursor tidak menutupi angka.

**Cetak (nota tagihan):** A4 potret, margin 16mm, hanya nota: nama usaha, toko, periode, tabel produk (tanpa batang takar), total, tanggal cetak. Hitam di putih, tanpa gerigi. Sembunyikan sidebar, tombol, dan toast dengan `@media print`.

---

## 12. Larangan

| Dari referensi | Alasan |
|---|---|
| Kartu promo "Unlock full version", "Join class" | Tidak ada fiturnya |
| Foto orang dan tumpukan avatar | Toko mitra bukan pengguna; foto fiktif |
| Angka "+18%", "Win rate" tanpa sumber | Data palsu |
| Grafik yang tidak menjawab pertanyaan | Hiasan |
| Teks 10–11px | Tidak terbaca di video |
| Logo, nama, ilustrasi dari gambar referensi | Milik orang lain; lomba mewajibkan orisinalitas |

Juga dilarang (tanda desain generik): gradien dekoratif, bayangan abu di setiap kartu, label huruf besar di atas judul, satu radius untuk semua, kartu di dalam kartu, ikon di setiap judul, mode gelap.

---

## 13. Standar mutu untuk layar baru

Sebelum menambah atau mengubah layar, jawab semuanya "ya":

1. Bisakah orang tahu apa yang harus dilakukan dalam 3 detik?
2. Apakah hanya ada satu tombol utama?
3. Apakah oranye hanya menandai giliran pengguna?
4. Apakah setiap status punya ikon dan teks?
5. Apakah setiap angka berasal dari database dan diberi konteks?
6. Apakah keadaan kosong, memuat, dan gagal sudah dibuat?
7. Apakah muat di 1280×720 dan nyaman di lebar 390?
8. Apakah memakai token dan komponen di dokumen ini, tanpa warna atau radius baru?
9. Apakah bisa dipakai hanya dengan keyboard?
10. Kalau satu elemen dibuang, adakah yang hilang? Kalau tidak, buang.

Elemen baru yang benar-benar dibutuhkan diusulkan dulu ke pemilik, lalu ditulis di sini sebelum dibuat.

---

## 14. Keputusan

| # | Keputusan | Alasan |
|---|---|---|
| T-01 | Terang saja | 15 dari 16 referensi terang; mode gelap di luar scope |
| T-02 | Oranye sebagai "giliranmu", tombol utama hitam | Aksen tersering di referensi; putih di atas oranye tidak cukup kontras |
| T-03 | Plus Jakarta Sans | Punya angka tabular (diperiksa); Urbanist yang mirip ref 13 dan 16 tidak punya |
| T-04 | Kanvas abu dingin | Mengikuti ref 1; krem + oranye terlihat generik |
| T-05 | Sidebar, bukan menu atas | 10 tujuan tidak muat sebagai pil atas |
| T-06 | "Belum lapor" sebagai garis kosong | Kuning dan oranye tidak terbedakan untuk buta warna |
| T-07 | Status beres memakai teal, bukan hijau daun | Hijau dan merah gagal uji deutan |
| T-08 | Takaran (garis dan gelas ukur) sebagai ciri khas | Berasal dari nama produk dan referensi 1, 7, 10 |
| T-09 | Daftar + nota di Persetujuan | Keputusan butuh rincian di samping daftar (ref 3) |
| T-10 | Benang agen vertikal | 6 langkah berurutan; terbaca di video |
| T-11 | Gelas takar di Beranda | Versi pertama (blok gelap berisi angka) terlihat generik saat discreenshot |
| T-12 | Daftar dan nota 6/6 | Pada 5/7 nama toko terlipat dua baris di 1280px |
| T-13 | Tanpa kotak centang di Persetujuan | Backend hanya menyediakan setujui satu dan setujui semua draf |

---

## 15. Implementasi

- **Terpasang:** Laravel 12, React 18 (JSX), Inertia 2, **Tailwind 3.4** lewat PostCSS. Token ditulis di `tailwind.config.js`, bukan `@theme` gaya v4.
- **Tambahan:** `npm i lucide-react @fontsource-variable/plus-jakarta-sans`.

```js
// tailwind.config.js → theme.extend
fontFamily: { sans: ['"Plus Jakarta Sans Variable"', ...defaultTheme.fontFamily.sans] },
colors: {
  kanvas: '#EDEEF0', halus: '#F6F7F8', garis: { DEFAULT: '#E3E4E8', tegas: '#868993' },
  tinta: { DEFAULT: '#141519', hover: '#2A2C33', 2: '#43464E' }, muted: '#62656E',
  takar: { DEFAULT: '#F2561D', tua: '#A33708', muda: '#FFEDE5' },
  ok: { bg: '#DDF3EE', fg: '#0B6557', mark: '#0FA08A' },
  tunggu: { bg: '#FFF1CC', fg: '#7A5200', mark: '#B07800' },
  bahaya: { bg: '#FDE6E8', fg: '#9B1824', mark: '#A61B29' },
  kirim: { bg: '#E7ECFD', fg: '#2443AE', mark: '#3F63E0' },
  netral: { bg: '#ECEDF0', fg: '#4A4D56', mark: '#8A8D96' },
  track: '#DADCE1',
},
borderRadius: { tick: '3px', kecil: '10px', input: '12px', blok: '16px', tab: '20px', kartu: '24px', tabung: '6px 6px 10px 10px' },
fontSize: {   // [ukuran, {lineHeight, letterSpacing, fontWeight}]; ukuran HP lewat prefix max-md:
  'angka-xl': ['44px', { lineHeight: '48px', letterSpacing: '-0.035em', fontWeight: '600' }],
  'angka-l': ['28px', { lineHeight: '34px', letterSpacing: '-0.025em', fontWeight: '600' }],
  judul: ['28px', { lineHeight: '36px', letterSpacing: '-0.025em', fontWeight: '500' }],
  'judul-bagian': ['18px', { lineHeight: '26px', letterSpacing: '-0.01em', fontWeight: '600' }],
  isi: ['14px', { lineHeight: '22px' }],
  kecil: ['13px', { lineHeight: '18px' }],
  tombol: ['14px', { lineHeight: '20px', fontWeight: '600' }],
},
transitionDuration: { cepat: '120ms', dasar: '200ms', lambat: '360ms' },
transitionTimingFunction: { takar: 'cubic-bezier(.2, 0, 0, 1)' },
boxShadow: { layang: '0 12px 32px -12px rgb(20 21 25 / .22)' },
```
- `app.jsx`: `import '@fontsource-variable/plus-jakarta-sans';`. `app.css`: `body { @apply bg-kanvas text-tinta; font-variant-numeric: tabular-nums; }`.

```
resources/js/
  Layouts/AppLayout.jsx          sidebar, rel, bilah bawah, kepala halaman
  Components/ui/                 Tombol, Input, Stepper, InputRupiah, Tab, PilStatus,
                                 Kartu, BlokGelap, Tabel, Dialog, Drawer, Toast,
                                 Kosong, Skeleton, PemilihPeriode, LogoTakar
  Components/takar/              GelasTakar, BatangTakar, MeteranLaku, RakToko, BenangAgen, Nota, JatahLangkah
  lib/format.js                  rupiah, tanggal, periode, telepon
  lib/status.js                  satu-satunya peta nilai → label, warna, ikon (§5.4)
```
- Komponen Breeze (`PrimaryButton`, `TextInput`, dan lainnya) diganti, bukan ditumpuk.
- **Logo:** tiga garis takar menaik (lebar 4, tinggi 8, 14, 20, jarak 3) berwarna `takar`, lalu "takar" huruf kecil 20/700, tracking -0.03em.
- **Urutan bangun:** token dan `ui/` → `AppLayout` → `takar/` → Persetujuan → Detail tugas → Beranda → Laporan dan foto → Tagihan → sisanya.

**Data tambahan yang dibutuhkan desain** (lengkapi di backend, Fase 2):

| Layar | Tambahan |
|---|---|
| Kiriman berikutnya | `terjual`, `tersedia`, `kirim_terakhir` per baris |
| Persetujuan | `items[]` memuat `stok_awal, qty_kirim, qty_sisa, qty_retur, qty_terjual, harga_setor, subtotal` (sama dengan `invoice_items`); `ditahan[]` memuat `store_id` dan `baris` untuk batang janggal |
| Detail tugas | `output.detail.toko[] = {id,nama,status}` pada `cek_selisih` |
| Beranda | per toko `{id,nama,status,total,statusTagihan}` (dari `RekapService` dan tagihan), total 3 periode, jumlah bungkus terjual |
| Form kiriman | sisa terakhir per toko dan produk ("masih ada 5 di toko") |
| Toko, Agen, Tagihan | status periode dan tagihan terakhir per toko; daftar tugas sebelumnya; riwayat status tagihan (siapa, kapan) |

---

## 16. Celah yang diketahui

- Penanda "Kamu ubah", garis pindai, meteran di HP, dan lembar nota di HP belum diuji secara visual.
- Belum ada referensi khusus untuk konfirmasi foto, login, dan keadaan gagal; desainnya diturunkan dari gaya utama.
- Nota pada pratinjau adalah gambar tiruan; foto nota asli dari tim ide bisa jauh lebih berantakan.
- Akurasi baca foto belum diuji; kalau banyak salah, layar konfirmasi perlu penanda keyakinan.
- Model tagihan persentase (bila survei memintanya) menambah satu baris potongan di nota.
- Belum diuji pada lebih dari 30 toko.
- Pratinjau statis hanya memuat Beranda (dua keadaan), Detail tugas agen, Persetujuan, dan Konfirmasi foto. Sembilan layar lain, dialog, drawer, dan keadaan kosong atau gagal baru terbukti saat dibangun di Fase 1.
- Sesudah semua tagihan disetujui dan sesudah ada yang ditolak belum dipratinjau.
- Di HP, gelas takar diganti rak toko, sehingga nilai per toko tidak tampil di Beranda.
