# Sistem desain Takar

Panduan tampilan Takar: warna, huruf, komponen, dan susunan tiap layar. Isinya dipakai sebagai acuan supaya semua halaman terlihat dan bekerja dengan cara yang sama, di laptop maupun HP.

Kalau hanya ingin tahu garis besarnya, baca [Aturan inti](#aturan-inti). Rincian warna dan ukuran ada di bagian 3, komponen di bagian 4, dan tiap layar di bagian 6.

Versi 3.11, 25 Desember 2026. Perubahan tiap versi ada di [Riwayat versi](#riwayat-versi).

> **Sampel interaktif:** `docs/design/sampel.html` (buka langsung di browser). Versi lama sudah dihapus; riwayatnya ada di git.
> **Acuan perilaku dan data:** PRD, dokumen kebutuhan produk milik tim (tidak ada di repo). Kode fitur di dokumen ini dan di komentar kode: F0 data master dan pengiriman, F1 siklus tagihan, F2 foto nota, F3 usulan kiriman berikutnya.
> **Sampel hidup:** `docs/design/sampel.html` (masih navigasi atas; aplikasi memakai sidebar sejak v3.11, lihat §5). Buka di browser, pindah layar lewat navigasi atas
> (`#beranda`, `#foto`, `#agen`, `#persetujuan`, `#rekomendasi`). Semua data sintetis sesuai skenario demo PRD.
> **Aturan untuk pembangun (manusia atau AI):** pakai token dan komponen di sini persis.
> Kalau ada yang tidak tertulis, pakai komponen terdekat, lalu catat di §14 "Celah".

---

## Aturan inti

1. **Mudah dibaca dulu, keren kemudian.** Pengguna kita penjual warung yang membuka aplikasi sambil jaga toko.
   Satu kartu = satu tugas. Angka besar tebal, label jelas, kata sehari-hari.
2. **Hitam, putih, abu, ditambah satu aksen biru kobalt.** Merah hanya untuk peringatan (janggal, telat). Tidak ada warna lain, kecuali air dan rumput yang sangat pudar di adegan 3D Agen (§4.18) dan satu pot tanaman sage di dapur Kiriman (§4.19).
3. **Satu kartu biru per layar.** Biru penuh hanya untuk hal terpenting di layar itu (Beranda: tugas paling mendesak; Agen: tidak ada kartu biru, panggungnya pulau 3D dengan maskot agen). Selebihnya biru hanya titik kecil, pil, atau tombol agen. Pengecualian: heatmap memakai skala biru.
4. **Hitam timbul berarti aksi atau "sudah".** Tombol utama, menu aktif, langkah agen yang selesai.
5. **Hampir tanpa arsir.** Arsir hanya dipakai di satu tempat: kotak heatmap yang belum punya laporan. "Belum lapor" di tempat lain ditandai bingkai putus-putus di latar putih. Toko belum lapor tidak pernah tampil sebagai 0.
6. **Angka dihitung sistem, bukan AI.** Angka uang dan pcs tidak dianimasikan.
7. **Pola yang sama diulang.** Kepala kartu, kartu tugas, baris tabel, dan pil status selalu berbentuk sama di semua layar.
8. **Lega.** Kartu putih tanpa bingkai, celah 16, judul dan angka besar berbobot 600 (bukan 700). Satu kartu menampilkan satu hal.
9. **Satu elemen khas per halaman.** Agen: kabar dari agen, ucapan maskot dengan satu tindakan di sampingnya (§6.8). Detail tugas agen: pulau titipan 3D dengan maskot yang berkeliling. Persetujuan: nota bertumpuk dengan stempel. Tagihan: kaleng kerupuk kaca 3D. Kiriman: meja packing 3D (daftar perubahan tetap jadi alat kerjanya). Sekitarnya tetap tenang.
10. **Agen punya wajah.** Di mana pun agen muncul, pakai maskot agen §4.15, bukan ikon bintang/kilau generik.
11. **Toko ditandai ikon warung, bukan singkatan nama.** Lihat §3 ikon dan avatar.

---

## 1. Karakter

Rapi, tenang, dan bisa dipercaya, seperti buku kas yang bersih. Karakter datang dari **detail komponen**, bukan dari banyak warna:
tombol hitam bergradasi yang terlihat timbul, **15 titik toko** yang langsung menjawab "toko mana yang belum beres",
**grid titik** titipan terjual (100 titik, 1 titik = 1%), batang abu polos dengan satu batang hitam, kartu tugas dengan tombol bulat hitam,
heatmap biru toko × produk, nota bergerigi, dan nota tulisan tangan yang dipindai.

---

## 2. Referensi: apa yang diambil

| No | Referensi | Yang diambil | Dipakai di |
|---|---|---|---|
| 2 | Finexy | **Kerangka utama:** navigasi pil di atas dengan item aktif hitam, sapaan besar, kartu putih polos, tombol hitam + putih berdampingan | Semua |
| 7 | Healthsnap | Judul besar dengan angka utama sejajar di kanan (ikon bulat + angka + label), batang dengan satu batang menonjol (diambil tanpa arsir), kartu gelap dengan tombol bulat | Beranda |
| 9 | Analitik biru | Aksen biru kobalt, heatmap biru dengan legenda skala, tombol bulat `••` di kepala kartu | Warna, Kiriman berikutnya |
| 5 | PulseTrack | **Kartu tugas:** avatar + nama + `••`, ikon bulat + judul tugas + waktu, pil status + tombol bulat hitam →; filter pil bertitik warna | Perlu tindakan |
| 8 | Teknova | Tombol dan menu aktif hitam timbul, tooltip gelap, tombol `••` | Tombol |
| – | Kartu "Total income" | Grid titik yang terisi dari kanan bawah | Titipan terjual |
| 3 | Invoice gelap | Pola daftar kiri + detail kanan | Persetujuan |
| 11 | Kasir D.CC | Stepper − / + | Konfirmasi foto, form kiriman |
| 12 | Orders D.CC | Segmen tab dengan jumlah | Persetujuan, Tagihan |
| 15 | Hiddenfolk | Struk bergerigi, gelembung pesan | Nota tagihan |

---

## 3. Token

### 3.1 Warna

| Token | Hex | Dipakai untuk |
|---|---|---|
| `latar` | `#E4E6EA` | Hanya halaman masuk. Di dalam aplikasi, luar bingkai **putih penuh** (bingkai menyatu tanpa bayangan) |
| `aplikasi` | `#F2F3F5` | Bingkai aplikasi (latar halaman di HP); kartu putih duduk di atasnya |
| `kartu` | `#FFFFFF` | Kartu |
| `lekuk` | `#F5F6F8` | Kepala tabel, blok kecil, latar nota |
| `garis` | `#ECEDF0` | Pemisah baris, bingkai kartu kecil |
| `garis-2` | `#DFE1E6` | Bingkai tombol putih, ubin ikon, isian |
| `tinta` | `#111214` | Teks, tombol utama, menu aktif, kartu gelap |
| `tinta-2` | `#50545D` | Teks pendukung |
| `tinta-3` | `#737882` | Label kecil, sumbu grafik (kontras ≥ 4,5:1 di putih) |
| `kobalt` | `#2F5BEA` (tua `#2448C8`, lembut `#EAF0FF`, muda `#8FA9FF` di atas gelap) | Aksen: kartu tugas paling mendesak, tombol agen, badge, pil naik |
| `skala-biru` | `#EEF2FF` · `#CFDAFF` · `#9DB4FF` · `#5A7FF5` · `#2448C8` | Hanya heatmap (5 tingkat persen laku) |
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
| `sh-kartu` | `0 1px 2px rgba(17,18,20,.03)`, tanpa border |

**Tekstur:** hanya satu, arsir terang `repeating-linear-gradient(135deg, rgba(17,18,20,.10) 0 1px, transparent 1px 7px)`, dan hanya untuk kotak heatmap tanpa laporan.
Permukaan gelap (kartu Agen, dock, navigasi bawah, kotak gerbang) polos `g-tinta` tanpa arsir. Panel foto nota abu muda polos `#E6E8EC`.

### 3.2 Status

| Status | Pil | Contoh |
|---|---|---|
| Draf | Putih berbingkai, titik abu | Tagihan baru dari agen |
| Disetujui | Abu `#E9EAEE`, ikon centang, teks tinta | Sudah disetujui Ibu |
| Terkirim | Kobalt lembut, ikon kirim | Sudah dikirim lewat WA |
| Lunas | Kobalt penuh, teks putih | Sudah dibayar |
| Ditahan / janggal / telat | Merah lembut, ikon peringatan | Kedai Mang Ujang |
| Belum lapor | Putih, bingkai putus-putus `#BFC3CB`, ikon jam | Warung Bu Sari |
| Ditolak | Abu, teks dicoret | Toko Berkah |

Selalu **ikon atau titik + teks**. **Avatar toko = ikon warung (Lucide `store`, 50% dari bulatan) di dalam bulatan, bukan singkatan nama** (singkatan seperti "KS" atau "MU" membingungkan). Nama toko selalu tertulis di sebelahnya atau muncul saat diarahkan. Avatar orang (Naffy) tetap inisial. Avatar toko ikut statusnya: janggal merah lembut, belum lapor putih berbingkai putus-putus, disetujui/terkirim hitam.

### 3.3 Tipografi

Satu keluarga: **Plus Jakarta Sans** (Google Fonts, 400–800), buatan Tokotype Jakarta. Lega di ukuran kecil, angkanya jelas.
**Caveat** hanya untuk gambar nota tulisan tangan.

| Peran | Ukuran / tinggi baris | Bobot | Spasi huruf |
|---|---|---|---|
| Sapaan Beranda | 38/44 (1280: 34, HP 27) | 600 | −0,035em |
| Judul halaman | 32/38 (HP 24) | 600 | −0,035em |
| Instruksi agen (kutipan) | 30/36 (HP 23) | 600 | −0,035em |
| Angka besar di kartu | 36/42 | 600 | −0,04em |
| Angka Sorotan (§4.3) | 44/50 (HP 34/40) | 600 | −0,04em |
| Judul tugas, nota toko | 17–20 | 600–700 | −0,02em |
| Judul kartu | 16/21 | 600 | −0,015em |
| Isi, menu | 14/20 | 500 | 0 |
| Tombol | 14 (sm 13) | 600 | 0 |
| Label kecil (`small`) | 13/18 | 500 | 0 |
| Pil | 12 | 600 | 0 |

Angka selalu `tabular-nums`, uang rata kanan. Satuan (pcs, / 15) ditulis kecil 13–14 di belakang angka.
Tanpa HURUF BESAR. Nama tool agen ditulis di **pil kode** (`lekuk`, bingkai `garis`, 12,5/700), bukan monospace.

### 3.4 Radius, spasi, ukuran

| Elemen | Radius | Tinggi |
|---|---|---|
| Bingkai aplikasi | 28 | – |
| Kartu | 22 | – |
| Kartu tugas | 18 | – |
| Baris pilihan, ubin temuan, langkah agen | 14–16 | – |
| Tombol, ikon tombol, isian | 12 (sm 10) | 40 (sm 32, lg 46) |
| Navigasi atas, item menu, filter pil, tombol bulat | 999 | 46 wadah / 38 item; filter 32; bulat 40–50 |
| Ubin ikon kepala kartu | 50% | 34×34 |
| Segmen | 12 wadah / 9 item | 38 / 32 |
| Pil | 999 | 24 |

Spasi kelipatan 4. Celah grid 16, padding kartu 20 (HP 16), kepala kartu ke isi 16, navigasi ke judul 30.

### 3.5 Ikon

Lucide, garis 1,9, ukuran 18 (17 di ubin, 15–16 di tombol kecil). Ikon kepala kartu selalu di **ubin bulat** abu lembut (`lekuk`, bingkai `garis`).
Menu desktop hanya tulisan (tanpa ikon), seperti referensi 2. Menu HP hanya ikon.

| Hal | Ikon |
|---|---|
| Menu HP | Beranda `layout-grid`, Laporan sisa `scan-line`, Agen = **maskot agen** §4.15 (bukan ikon Lucide), Persetujuan `stamp`, Kiriman `motorbike` (membuka §6.5) |
| Tagihan | `receipt-text` (menu akun, palet perintah) |
| Agen di tempat lain | Selalu maskot agen §4.15: tombol "Rekap dan tagih", kepala kartu Agen, palet perintah. `sparkles` tidak dipakai lagi |
| Tugas | periksa selisih `scale`, cek foto `scan-line`, minta laporan `message-circle`, tagih ulang `hourglass` |
| Produk | balado `flame`, original `wheat`, nastar `cookie`, kastengel `croissant`, rempeyek `nut`, opak `disc-3` |
| Angka utama dan kartu | Siap ditagih `wallet`, Laporan sisa `clipboard-check`, Telat dibayar `hourglass`, Belum jatuh tempo `clock`, Untung `banknote`, Draf berangkat `motorbike`, Perlu tindakan `bell-ring`, Heatmap `grid-3x3` |
| Status | janggal `triangle-alert`, belum lapor `clock`, terkirim `send`, disetujui `check` |
| Tool agen | `motorbike`, `clipboard-list`, `calculator`, `scan-search`, `receipt-text`, `stamp` |

### 3.6 Gerak

Easing `cubic-bezier(.2,.8,.2,1)`. Gerak otomatis hanya tiga: garis pemindai di nota (sekali), simpul agen yang berjalan berdenyut biru,
dan ubin temuan yang naik pelan saat pertama muncul. Sisanya jawaban dari aksi: tombol turun 1px saat ditekan, tooltip grafik bergeser ke batang yang dipilih,
JSON langkah terbuka, popover membesar dari pemicunya, sorotan segmen dan menu meluncur ke item yang dipilih, centang tergambar saat dicentang. `prefers-reduced-motion` mematikan semuanya.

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
- **Putih:** default, tanpa bingkai, r 22, padding 20. Kepala = ubin bulat + judul 16/600 (+ subjudul kecil) + aksi di kanan (segmen, tombol bulat `••`, atau filter pil).
- **Kobalt (`feat`):** gradasi radial `#6386FF → #2F5BEA → #2244C0`, teks putih. Maksimal satu per layar.
- **Gelap (`dark`):** `g-tinta` polos. Untuk kartu Agen dan kotak gerbang persetujuan.

### 4.3 Sorotan: satu hal terpenting di kepala halaman
Bukan deretan angka sama rata (ikon + angka + label berjajar membuat mata tidak tahu harus mulai dari mana). Tiap halaman menjawab pertanyaannya sendiri:
**kartu utama** (kiri, putih, padding 24) = label kecil 14 dengan ikon · **satu angka 44/600** (−0,04em, HP 34) · satu atau dua kalimat penjelas (lebar baca 500) ·
aksinya menempel di bawah (tombol hitam + putih). **Daftar** (kanan, 232–320) = judul 14/600 + 2–4 baris
(ikon bulat 36, judul satu baris, keterangan satu baris, chevron; seluruh baris bisa diklik). Tanpa daftar, kartu utama selebar penuh. **Yang mengalah saat sempit adalah daftar**: kartu utama dijaga minimal 744 (lebarnya di 1440), daftar menyempit dari 320 ke 232, baru di bawah lebar konten 992 daftar turun ke bawah kartu utama. Diukur dengan container query pada `.sorot`, jadi benar baik sidebar lebar maupun ciut.
Yang sudah disebut di kartu utama tidak diulang di daftar; angka yang sudah ada di tabel (misalnya total per bulan) tidak ditaruh di sini.
Komponen `Sorotan` di `Halaman.jsx`. Isi per halaman: Beranda §6.2, Produk dan Toko §6.3–6.4, Kiriman §6.5.

**Panel visual** (`Visual.jsx`): kartu utama dibagi dua, kolom teks lebar tetap 360 (300 di 1100–1359) dan panel abu (`--sunk`, radius 16, tinggi min 212) yang
melebar. Satu gambar per halaman yang menjelaskan angka besarnya, bukan hiasan:
- **Beranda** tidak memakai Sorotan: kepalanya tetap sapaan, dua tombol, dan tiga angka utama sejajar di kanan (§6.2.1). Jarak dan ikon angka dirapatkan (ikon 40, jarak 18) supaya tetap sebaris dari 1180 sampai 1600 dengan sidebar lebar maupun ciut; di tablet dan HP angka turun ke bawah sapaan, lalu Perlu tindakan dan kartu Agen.
- **Tekstur garis = sisa / belum** (`repeating-linear-gradient(135deg, …)`): bahasa yang sama untuk rel kapsul, sisa titipan, dan tagihan yang belum jatuh tempo. Jangan dipakai sebagai hiasan.
- **Toko**: **tali jemuran tagihan**. Tali hitam melengkung selebar panel (SVG, tebal tetap), tiang bulat di kedua ujung. Sampai 3 nota telat dijepit penjepit hitam; panjang tali gantungnya sebanding lama telat, jadi nota yang paling lama menggantung paling rendah. Nota berkertas tepi sobek (seperti surat jalan §4.10) berisi nama toko, nominal, dan cap merah "Telat n hari"; tiap nota sedikit miring dan berayun sekali saat halaman dibuka (mati bila gerak dikurangi). Keterangan: "Makin lama telat, makin turun" (+n nota lain). Tanpa yang telat: satu nota "Semua tepat waktu" dengan cap kobalt "Aman".
- **Kiriman**: **kalender sobek + boks muatan + jalur antar**. Kiri: kalender meja (cincin, kepala bulan hitam, tanggal 40/600, nama hari, pil kobalt motor "Berangkat"); di belakangnya satu lembar per hari tersisa (maks 5). Saat halaman dibuka lembar "hari ini" tersobek sekali (terangkat dan berputar ke atas). Kanan: "7 hari lagi" lalu **boks muatan motor** (bibir hitam dengan dua lubang pegangan, dinding tebal, lapis bungkus ditumpuk dari dasar setinggi jumlahnya: terbanyak hitam, lalu kobalt, kobalt muda, sisanya arsir "+n lainnya"; ikon, nama pendek, pcs); lapis jatuh ke boks setelah kalender tersobek. Bawah, selebar panel: **jalur antar** dapur → motor di jalan putus-putus (masuk dari kiri sekali) → tumpukan ikon toko tujuan (nama dan pcs di tooltip), label di bawah ikon. Semua gerak mati bila gerak dikurangi.
- **Produk**: peta kotak untung (kotak sebanding untung, terbesar hitam). Label kotak dipilih dari ukuran untuk bentuk tersempit, jadi tidak muncul-hilang saat sidebar dilipat.
Nama kelas panel diawali khusus (`vt`, `nk`, `hmd`, `tm`, `mu`, `sv`): `nt` dipakai maskot dan `hm` dipakai heatmap.

### 4.3a Titik toko
Kartu "Laporan sisa": angka besar `13 / 15`, lalu **15 lingkaran** (5 × 3, maks 46px) berisi ikon warung; nama toko muncul saat diarahkan.
Di laptop (≥ 1100) kartu ini sebaris dengan waffle yang lebih tinggi, jadi lingkaran boleh sampai 56px dan sisa tinggi dibagi rata di antara baris; tidak ada ruang kosong di atas tombol.
Hitam = sudah lapor, merah = janggal, putih berbingkai putus-putus = belum lapor. Hover/fokus menulis "Nama toko, status" di keterangan di bawahnya (`aria-live`).
Klik: toko belum lapor membuka foto nota atau menyiapkan pengingat WA; toko lain membuka tagihannya di Persetujuan. Tombol putih "Ingatkan yang belum" hilang jika semua sudah lapor.

### 4.3b Grid titik (Arc waffle-chart)
Kartu "Titipan terjual": angka besar persen + kalimat "241 pcs masih di toko · 1 titik = 1%" (angka pcs terjual sudah ada di kepala halaman, jadi tidak diulang),
lalu **10 × 10 titik** (selebar isi kartu supaya tidak ada ruang kosong di kanan; celah ikut lebar kartu, 6 sampai 10 px; di HP tetap 120 px di samping angka). Titik `tinta-2` (bukan hitam pekat, supaya kartu tidak berat) terisi dari baris bawah ke atas sebanyak persen terjual; sisanya abu `#E6E8EC`. Legenda Terjual / Masih di toko.
**Gerak (sekali, gaya Arc waffle-chart):** saat kartu pertama kali terlihat (60% masuk layar, setelah halaman selesai dimuat), titik terjual mengisi berurutan dari kiri bawah, 8 ms per titik:
  tiap titik mengecil ke 0,55 lalu kembali penuh sambil berganti warna (0,36 dtk). Angka persen naik dari 0 mengikuti titik yang sudah berwarna, total sekitar 0,9 dtk.
  Tidak diulang saat kembali ke Beranda; perubahan data setelahnya hanya mengganti warna titik (0,3 dtk). Gerak dikurangi: langsung tampil. Pembaca layar mendapat "63% titipan terjual" (angka yang bergerak disembunyikan dari pembaca layar).
HP: titik pindah ke kanan angka (kolom 120px, celah 4) dan legenda bertumpuk di bawah angka, supaya Beranda tidak terlalu panjang.
Tombol `••` di kepala kartu membuka menu kecil (§4.13).

### 4.4 Grafik batang per produk
Kartu memakai container query: di bawah 540px nama produk diganti ikon, di bawah 420px pil persen disembunyikan.
6 batang (lebar maks 72, r 16) abu polos `#EDEFF2`. **Batang terpilih = hitam bergradasi**. **Tooltip gelap** (nama produk, terjual, tagihan, laku di n toko)
**hanya muncul saat batangnya sendiri diarahkan atau diketuk, atau saat difokus dengan keyboard**; area kosong di atas batang tidak memicunya, dan hilang saat kursor keluar, supaya tidak menutupi pil persen. Di dalam setiap batang ada pil persen laku: kobalt untuk paling laku, merah lembut untuk paling sepi, putih untuk lainnya.
Sumbu Y 5 garis putus-putus. Segmen **Rupiah / Pcs** mengganti ukuran. Hover, fokus keyboard, atau klik pada batang memindahkan sorotan.

### 4.5 Heatmap toko × produk (ref 9)
Baris = 15 toko (label 13/600, toko terpilih tebal), kolom = 6 produk (ikon + nama pendek). Kotak tinggi 34 r 9, celah 5.
Warna = persen laku dalam 5 tingkat `skala-biru`: < 45%, 45–59%, 60–69%, 70–79%, ≥ 80%. Toko belum lapor atau ditahan = kotak berarsir (satu-satunya arsir di aplikasi).
Heatmap adalah **tampilan kedua** (segmen "Peta laku"), bukan yang pertama dibuka. **Hanya baris toko terpilih yang menulis persennya** (11,5/600; HP 10,5), supaya tidak jadi tembok angka.
Teks tinta di tingkat 1–4, putih hanya di tingkat 5 (putih di `#5A7FF5` kontrasnya kurang).
Hover/fokus kotak menampilkan tooltip "Toko · Produk: 82% laku".
Kotak terpilih diberi cincin tinta 2px. Legenda skala di bawah. HP: label toko 2 baris, nama produk disembunyikan (ikon saja).

### 4.6 Tabel
Kepala tabel berupa pita `lekuk` r 12 (12,5/600 `tinta-3`). Baris tinggi 58, pemisah `garis`, hover `#FAFAFB`.
Kolom: toko (avatar 34 + nama 14/600 + area kecil), angka rata kanan 600, pil status, aksi.
Persetujuan: kotak centang tinta polos di kiri; baris terpilih berlatar `#F7F9FF` dengan garis kobalt 3px di kiri.
HP: kolom angka sekunder dan status disembunyikan, pil status pindah ke bawah nama. Di Persetujuan, aksi ✕ ✓ disembunyikan di layar sentuh; menyetujui satu tagihan lewat tombol di bawah nota. Area sentuh kotak centang diperluas 10px ke segala arah.

### 4.7 Kartu tugas "Perlu tindakan" (ref 5)
Grid `auto-fill, minmax(210px, 1fr)`, celah 12. Satu kartu r 18, bingkai `garis`:
1. Kepala: avatar toko + nama (boleh 2 baris, tidak dipotong) + area.
2. Tengah: ikon dalam lingkaran berbingkai 46 + judul tugas 17/600 + keterangan kecil berikon (waktu atau angka).
3. Kaki: pil status (titik + teks) + tombol bulat hitam → yang langsung membawa ke tempat menyelesaikannya (dengan tooltip).
Urutan: janggal → belum lapor → telat bayar. **Kartu pertama = kobalt** (satu-satunya kartu biru di Beranda).
Filter pil di kepala kartu: Semua (aktif hitam timbul), Belum lapor (titik garis), Janggal (titik merah), Telat bayar (titik hitam). Filter tanpa isi disembunyikan. Saat disaring, kartu pertama tidak kobalt, dan sesudah kartu terakhir ada ubin garis putus "Tampilkan semua" (ikon grid + "n tugas lain disembunyikan") yang mengembalikan filter ke Semua.
Kosong: blok abu `lekuk` "Semua beres. Tidak ada yang perlu Ibu kerjakan."
**HP (< 768):** hanya tugas paling mendesak yang tetap kartu penuh. Sisanya **baris ringkas** (min. 44 tinggi): avatar + nama + area, judul tugas 14/600 di bawahnya,
tombol → di kanan. Ikon lingkaran, keterangan kecil, dan pil status disembunyikan (status sudah terbaca dari judul tugas dan warna avatar). Tidak memakai geser ke samping supaya tugas mendesak tidak tersembunyi.

### 4.8 Kartu Agen (ref 7 "Your Report")
Kartu gelap setinggi kartu Perlu tindakan di sebelahnya: kepala (maskot agen 34 tanpa pendar, "Agen Takar", pil "Siap"), catatan singkat hasil rekap,
lalu didorong ke bawah: kalimat besar 28/600 "12 tagihan menunggu Ibu" (`text-wrap: balance`, tidak boleh menyisakan satu kata), **siapa yang menunggu**
(tumpukan 3 ikon toko + dua baris: nama toko pertama, "dan 11 toko lain"; urutan sama dengan daftar Persetujuan, jadi toko pertama = yang dibuka pertama),
**progres tugas** ("Tugas #24 · 6 dari 8 langkah" + strip jatah langkah selebar kartu), lalu tombol berlabel: kobalt "Buka persetujuan" dan kaca "+ Perintah baru".
Ruang kosong dulu muncul di antara catatan dan kalimat besar karena kartu ditarik setinggi tetangganya; kini diisi dua baris itu (tanpa mengulang nominal yang sudah ada di kepala Beranda).
Kartu ≤ 260: kalimat 24 dan jarak dirapatkan; ≤ 230: kalimat 22, pil "Siap" dilepas, ikon toko tinggal 2.

### 4.8a Daftar perubahan kiriman
Satu **grup berbingkai** (r 14, garis pemisah `garis`) berisi baris toko, bukan kartu per baris (pola Arc). Satu baris:
kotak centang "pakai usulan" · avatar · nama (tombol, bisa dibuka dengan keyboard) + area + **chip perubahan** (maks 3 + "+n lainnya") · kanan `69 → 70 pcs` + "naik 1 pcs".
Chip: kobalt lembut dengan ↑ = ditambah, abu dengan ↓ = dikurangi, merah lembut = dikurangi lebih dari 30% atau berhenti titip.
Centang dihapus = toko itu dikirim sama seperti Desember (baris memudar). Baris terpilih berlatar `#F7F9FF` dengan garis kobalt 3px di kiri.
HP: avatar disembunyikan, chip turun ke baris sendiri.

### 4.8b Panel kiriman toko
Kepala: avatar + nama + "kiriman Januari". Lalu **saklar "Pakai usulan agen"** (Arc switch, latar `lekuk`, aktif = tinta).
Baris per produk: ubin ikon, nama + "82% laku · alasan" (atau "diubah Ibu"), kanan "Des 17" kecil + **stepper** (Arc number-field, 104 × 32) berisi jumlah Januari.
Produk yang berubah diberi bingkai stepper kobalt muda. Saklar mati = stepper nonaktif dan menampilkan jumlah Desember.
Kaki: Total Januari (besar) vs Desember; tombol halus "Kembalikan ke usulan agen" jika Ibu mengubah angka. **Tidak ada tombol utama di panel**: aksi utama ada di dock.

Aturan usulan: laku ≥ 80% tambah 25%; 60–79% tetap; 45–59% kurangi 15%; < 45% kurangi 40%; toko sepi 3 bulan dan laku < 35% = berhenti titip.
**Pengurangan kurang dari 2 pcs diabaikan** (tetap seperti Desember), karena tidak sepadan dengan repotnya mengubah kiriman. Penambahan tetap diusulkan walau hanya 1 pcs.
Urutan "perubahan terbesar" = selisih bersih total toko (naik atau turun) dari usulan agen, sama dengan angka "naik/turun n pcs" yang tampil.

### 4.9 Jejak kerja agen
Daftar vertikal. Simpul 36 r 11: berjalan = kobalt timbul berdenyut dengan ikon berputar, selesai = hitam timbul, galat = merah.
Garis penghubung 2px (hitam jika selesai). Isi: **kalimat hasil lebih dulu** (14,5/600, tinta), lalu **hasil visualnya**, lalu baris kecil kode tool (pil abu 20, 11,5/600) + jam + durasi + tombol "Lihat data".
Hasil visual per langkah:
- `ambil_pengiriman`: chip angka "84 kiriman · 1.460 pcs · 15 toko".
- `ambil_laporan_sisa`: batang kemajuan 13/15.
- `hitung_rekap`: rumus sebagai chip `stok awal + kirim − sisa − retur = terjual` (hasil hitam).
- `cek_selisih`: kotak merah lembut membandingkan dua batang (produk yang janggal saja: sisa + retur 37 vs stok + kirim 28) + kalimat sebabnya.
- `buat_draf_invoice`: chip "12 draf · Rp 5.038.000 total".

Langkah yang belum jalan **dirangkum jadi satu baris** "4 langkah lagi" + kode tool-nya (simpul putus-putus), bukan diulang "Menunggu langkah sebelumnya".
"Lihat data" (tombol, `aria-expanded`) membuka **JSON** di kotak gelap. Langkah gerbang diganti **kartu serah terima** (`lekuk`): ubin stempel, "Menunggu keputusan Ibu",
ringkasan status, dan tombol putih "Lihat tagihan". Tombol utama kobalt "Buka persetujuan" ada di **panggung** (§6.9), supaya terlihat tanpa menggulir.
Galat: simpul merah, kalimat sebabnya, tombol putih "Coba lagi dari langkah ini" (melanjutkan dari langkah itu, bukan dari awal).
Jatah langkah di kepala kartu: 8 segmen (hitam terpakai, biru berjalan, putih berbingkai = cadangan) + "6 dari 8 langkah".

### 4.10 Nota tagihan
Wadah `lekuk`, kertas putih dengan tepi bawah bergerigi. Isi: tanda Takar + nomor `DES-2026-01`, nama toko 26/700 (HP 21), baris produk
(ubin ikon 30, nama, `qty × harga`, subtotal tebal) dengan pemisah putus-putus, total 24/700. Di bawah kertas ada **pratinjau chat WA**: kepala penerima (avatar toko, nama pemilik, nama toko, nomor tersamar `0812 •••• 0999`, pil "WhatsApp"), gelembung keluar kobalt lembut (`acc-s`, sudut kanan atas 4) berisi pesan dari templat tanpa rincian produk (rincian sudah di nota di atas, diganti satu **lampiran nota**: ubin kobalt + nomor nota + jumlah produk dan pcs; diklik = nota berdenyut sekali), ikon status di sudut gelembung, lalu satu baris status kirim ("Dikirim Agen begitu Ibu setujui", "Terkirim lewat WhatsApp", dst.) dengan tautan "Lihat pesan lengkap" (teks persis yang terkirim) dan "Ubah templat" (Pengaturan, bagian pesan tagihan).
**Tumpukan:** jika masih ada tagihan siap berikutnya, lembar kedua mengintip di bawah kertas bertuliskan "Berikutnya · nama toko".
**Stempel:** nota yang sudah diputuskan diberi stempel miring −11° berbingkai 2,5px: "✓ Disetujui" kobalt, "Terkirim" tinta, "✕ Ditolak" merah.
Saat Ibu menyetujui dari nota: stempel jatuh (skala 1,9 → 1, 0,42 dtk, sedikit memantul karena ini momen yang menyenangkan), kertas bergetar halus,
lalu kertas bergeser keluar ke kanan dan lembar berikutnya maju (0,38 dtk). Fokus pindah ke tombol setuju di nota berikutnya.
Konfirmasi tertulis di tempatnya, di atas nota: "Kantin SMPN 3 disetujui. Ini tagihan berikutnya." (`role="status"`, hilang setelah 6 dtk).
Gerak dikurangi: tanpa stempel jatuh dan tanpa geser, langsung pindah.

### 4.11 Isian
- **Stepper:** gaya tombol putih, tinggi 36, − dan + 30, angka 14/700. Angka ragu: bingkai merah muda + teks "Kurang jelas, 9 atau 4?".
- **Pilihan produk:** bukan `<select>` bawaan browser, tetapi pemicu bergaya isian (tinggi 38, bingkai merah saat produk belum dikenali, ikon ⇅) yang membuka daftar pilihan (§4.13).
  Setelah memilih, fokus pindah ke stepper Sisa di baris yang sama. Tombol − dan + tetap memegang fokus setelah angka berubah.
- **Textarea:** bingkai `garis-2` r 12, fokus garis kobalt. Hanya muncul di dialog tolak jika memilih "Alasan lain".
- **Kotak centang:** tombol 20 r 6 dengan `role="checkbox"`; tercentang = tinta polos, centangnya tergambar (BeUI checkbox). "Pilih semua" bisa `aria-checked="mixed"` (garis datar). Baris yang tidak bisa dipilih memakai `disabled`.
- **Bilah gulir:** tipis (10px, ibu jari `#C9CCD3`), tidak memakai gaya bawaan Windows.

### 4.12 Lain-lain
- **Segmen:** wadah `#ECEDF0`, item aktif putih berbayang kecil yang **meluncur** ke pilihan baru (Arc segmented-control), jumlah di pil (aktif = kobalt).
- **Rangkaian tahap** (foto): pil putih berbingkai, nomor di kotak 28 r 9 (selesai hitam timbul, aktif kobalt timbul).
- **Dock persetujuan:** pita gelap timbul r 18 menempel di bawah: cincin biru berisi jumlah yang dicentang (penuh = semua yang siap terpilih), "12 tagihan dipilih" + total, tombol agen besar "Setujui 12 tagihan" (di HP cukup "Setujui", jumlahnya sudah ada di cincin dan judul; label pembaca layar tetap lengkap). Teks dock satu baris, tidak patah. Di bawah 380 px ikon tombol dock disembunyikan supaya judul muat. Setelah semua diputuskan: cincin berisi centang, "Semua diputuskan", tombol putih "Ke Beranda".
- **Toast:** pil gelap timbul di **atas tengah** (tidak menimpa dock atau navigasi bawah), bulatan kobalt. Kata kerjanya sama dengan tombol.
- **Dialog:** `<dialog>` bawaan (perangkap fokus dan Esc gratis) tetapi digayakan: r 20 di tengah layar, masuk dengan naik dan membesar sedikit (HP: lembar bawah 8px dari tepi yang naik dari bawah), ubin merah lembut.
  Alasan tolak dipilih dari **kartu pilihan** (Arc radio-cards): Jumlah tidak cocok, Retur belum dicatat, Alasan lain (membuka textarea). Panah atas/bawah berpindah pilihan. Tombol "Tolak tagihan" aktif setelah alasan dipilih.

### 4.13 Komponen dari Arc dan BeUI

Sampel memakai **versi port** (HTML + JS biasa, tanpa React dan tanpa CDN tambahan) dari komponen ini. Perilaku, keyboard, dan geraknya mengikuti dokumentasi aslinya.

| Komponen Takar | Sumber | Dipakai di | Perilaku penting |
|---|---|---|---|
| `ProductSelect` | Arc `morph-select` | Foto: baris yang tidak dikenali | Daftar membuka dari pemicu (atas jika ruang bawah sempit), ikon + nama + stok, ↑ ↓ Home End, ketik huruf untuk melompat, Esc kembali ke pemicu |
| `Tooltip` | Arc `tooltip` | Tombol ikon, kotak heatmap, nama toko terpotong, tombol tugas | Muncul setelah 300 ms (langsung jika baru saja ada tooltip lain), juga lewat fokus keyboard, tidak muncul di sentuh. Info penting tidak boleh hanya ada di tooltip |
| `AccountMenu` | Arc `user-menu` | Pil akun (desktop) dan avatar (HP) | Toko, Produk, Tagihan, Riwayat, Pengaturan, Keluar. Di bawah 640px menjadi lembar bawah dengan latar redup |
| `CardMenu` | Arc `dropdown-menu` | Tombol `••` kartu Laporan sisa dan Titipan terjual | 2 aksi singkat, sorotan meluncur antar item |
| `NotificationPopover` | BeUI `popover` + `notification-stack` | Tombol lonceng | Daftar notifikasi bertitik biru, "Tandai sudah dibaca" menghapus titik merah di lonceng |
| `CommandPalette` | BeUI `command-palette` | Tombol cari, **Ctrl K** atau `/` | Halaman, Perintah, dan Toko. Nama yang cocok tampil sebelum yang cocok di area saja. ↑ ↓ Enter Esc |
| `Segmented` | Arc `segmented-control` | Rupiah/Pcs, tab Persetujuan | Sorotan putih meluncur |
| `Checkbox` | BeUI `checkbox` | Persetujuan | Centang tergambar, keadaan campuran |
| `RejectReasons` | Arc `radio-cards` | Dialog tolak | Kartu pilihan dengan cincin terpilih |
| `DotMatrix` | Arc `waffle-chart` | Titipan terjual | 10 × 10, 1 titik = 1% |
| `Toast` | BeUI `animated-toast-stack` | Semua aksi | Pil gelap di atas tengah |

**Catatan pemasangan (sudah dicek di registry, 24 Des 2026):**
- **Arc tidak memakai Tailwind.** Komponennya `.tsx` + CSS Modules yang membaca variabel CSS (`--surface`, `--foreground`, `--border`, `--accent`, …), dengan dependensi `motion` dan `@hugeicons/react`.
  Jadi Arc **bisa dipasang sekarang** di Takar (React 18, Tailwind 3.4, `.jsx`; Vite memproses `.tsx` tanpa konfigurasi). Petakan variabel Arc ke token Takar di satu file tema.
- **BeUI memakai sintaks Tailwind v4** (mis. `border-(--color-border-strong)`), jadi baru bisa dipasang setelah Takar naik ke Tailwind 4. Sampai saat itu, komponen BeUI di-port.
- Sumber utama komponen Takar adalah **Arc**. BeUI hanya untuk yang tidak ada di Arc versi gratis. Jangan ambil efek berat dari BeUI (suara, efek cairan, 3D).
- Sampel HTML tetap versi port (tanpa React) karena hanya acuan desain.

### 4.14 Hibrida dengan Arc: apa yang diikuti, apa yang tidak

| Diikuti dari Arc | Tetap gaya Takar (sengaja berbeda dari Arc) |
|---|---|
| Rencana tiap halaman: satu tujuan, **satu tombol utama**, wilayah jelas | Tombol utama dan menu aktif **hitam timbul bergradasi** (referensi 8) |
| Aksen hanya untuk yang aktif, terpilih, kemajuan, atau data yang ditekankan | **Plus Jakarta Sans 600** untuk judul dan angka (Arc: Geist/Inter maks 500) |
| Setiap aksi dikonfirmasi **di tempatnya** (label tombol, baris, dock), toast hanya tambahan | **Ubin ikon bulat** di kepala kartu (Arc melarang ikon di ubin) |
| Keadaan kosong (satu langkah lanjut), memuat (kerangka), galat (di dekat sebabnya, ada coba lagi), §4.16 | Kartu putih tanpa bingkai di latar abu (Arc: kartu berbingkai tanpa bayangan) |
| Satu tombol utama per layar: tombol di nota dan panel jadi putih selama dock punya tombol utama | Maskot agen bergradasi dan bercahaya §4.15 |
| Daftar sejenis = satu grup berbingkai dengan garis pemisah, bukan kartu per baris | Satu kartu kobalt bergradasi per layar |
| Sudut konsentris untuk elemen bersarang (popover r 16 padding 6 → item r 10) | |
| Segmen untuk 2–5 tampilan data yang sama; saklar untuk on/off yang langsung berlaku; kartu pilihan untuk < 5 opsi | |
| Keyboard, fokus, dan gerak per komponen persis seperti dokumentasi Arc; fokus terlihat hanya dari keyboard | |
| Teks: kalimat biasa, tanpa huruf kapital semua, tanpa label kecil di atas judul, tanpa tanda pisah panjang | |

---

### 4.15 Maskot agen (ikon AI Takar)
Ikon AI milik Takar sendiri, terinspirasi gaya maskot squircle bermata dua, tetapi dengan ide Takar: **badannya gelas takar**.
- **Bentuk:** squircle (sudut 31%). Badan inti gelap `#0B1030 → #121B55`, pinggir bercahaya kobalt `#2448C8 → #8FA9FF`, kilap putih di kiri atas.
- **Isi:** cairan kobalt naik dari bawah sesuai kemajuan tugas (`--fill` 0–1; di halaman Agen = langkah selesai / 6), dengan garis permukaan biru muda.
  Tiga garis ukur kecil di kiri, seperti gelas takar.
- **Mata:** dua batang bulat putih bercahaya.
- **Keadaan:** siap (berkedip tiap ±5 dtk), bekerja (mata memindai kiri-kanan), menunggu Ibu (melayang pelan, mata melirik ke kanan atas),
  ada masalah (mata menyipit + titik merah di kanan atas), selesai (mata melengkung senang).
- **Ukuran:** 88 di panggung Agen (58 di HP), 42 di menu HP, 34 di kartu Agen, 28 di catatan agen, 20–22 di tombol dan palet perintah.
  Ukuran ≤ 28: tanpa garis ukur. **Pendar** (cahaya kobalt kabur di belakang) hanya untuk satu maskot besar per layar.
- Pengecualian aturan warna: maskot boleh bergradasi dan bercahaya karena ia identitas, bukan dekorasi kartu.
- Dibuat dengan CSS (bukan SVG ber-id gradien), satu fungsi `bot(ukuran, keadaan)`. Gerak dikurangi: semua animasi mati, bentuk tetap.
- Komponen React: `<AgentMascot size state fill glow />`.

### 4.16 Keadaan memuat, galat, gagal simpan (pola Arc)
- **Memuat:** kerangka abu `#ECEEF1` berdenyut (opasitas 1 → 0,5) dengan **bentuk tata letak akhir** (baris, avatar, chip, kertas nota), `aria-busy="true"` di wilayahnya, dock disembunyikan.
- **Galat:** kotak merah lembut di dalam kartu, dekat sebabnya: ikon, judul ("Tagihan belum bisa dimuat."), kalimat yang menenangkan ("Draf tagihan aman dan tidak ada yang terkirim."), tombol putih "Coba lagi". `role="alert"`.
- **Gagal simpan (dock):** dock tetap, ikon `wifi-off` merah lembut, "Draf belum tersimpan · Periksa koneksi lalu coba lagi", tombol utama berubah jadi "Coba lagi".
- **Agen galat:** lihat §4.9; maskot masuk keadaan "ada masalah", kalimat panggung "Agen berhenti di langkah 4…".
- **Di sampel:** kontrol "Contoh keadaan · Hanya ada di sampel ini" di bawah bingkai aplikasi (Agen: Normal/Galat; Persetujuan: Normal/Memuat/Galat;
  Kiriman: Normal/Memuat/Galat/Gagal simpan), atau parameter `?keadaan=memuat|galat|gagal`. Kontrol ini **tidak** dibuat di aplikasi.

### 4.17 Kaleng tagihan (Tagihan, 3D)
Grafik uang masuk berbentuk **kaleng kerupuk kaca** di meja warung: kaleng yang dipakai warung titipan untuk memajang keripik dan kue Naffy. Ini grafik sungguhan, bukan hiasan.
Adegan three.js memakai renderer dan kanvas yang sama dengan pulau Agen dan meja packing (§4.18, §4.19), dibangun hanya saat Tagihan pertama dibuka.
- **Ukuran:** satu kaleng = satu periode. Tiap toko satu **bungkus** yang **tingginya sebanding rupiahnya**, disusun di **dua lajur** sama lebar (lebih lebar = label terbaca).
  Garis "Ditagih" ada di tinggi total ÷ 2, garis "Sudah masuk" di tinggi uang lunas ÷ 2; keduanya dihitung dari jumlah persis, bukan dari puncak lajur.
  Penggaris di kiri kaleng: angka total rupiah tiap 1 jt (500 rb jika total kecil). Fungsi tata letak `lib/toples.js` dipakai bersama oleh 3D dan cadangan 2D.
- **Susunan:** lunas mengendap di bawah. Yang lama dibagi rata ke dua lajur (terbesar dulu, lalu ditukar sampai selisihnya terkecil), tiap lajur urut tanggal lunas.
  Yang baru ditandai lunas hari ini (`baruLunas`) ditaruh di atas lajur lunas terendah, jadi tumpukan lama tidak teracak. Di atasnya yang belum dibayar: telat, menunggu, belum dikirim / draf.
- **Isi:** lunas = bungkus kobalt (tiga nada bergantian) dengan sil atas-bawah lebih gelap. Belum dibayar = bungkus pucat dengan garis putus di muka:
  menunggu kobalt pucat, **telat merah muda bergaris merah dan sedikit miring**, belum dikirim abu, draf abu pudar. Label tercetak di muka bungkus (nama pendek tanpa "Warung/Kantin/…" + "463 rb") jika cukup tinggi.
- **Bentuk:** dasar dan rangka kaleng gelap, kaca di keempat sisi (tanpa transmission; kilap miring dipanggang ke tekstur), pelat atas dengan mulut bundar,
  tutup bundar dengan kenop kobalt. Tutup **tergeletak di meja** selama masih ada yang belum masuk, **terpasang** saat lunas semua. Bayangan di meja dipanggang (tanpa peta bayangan).
- **Gerak (hanya saat ada aksi):** Tandai lunas = bungkus muncul di atas mulut kaleng, mengecil lewat mulut, jatuh makin cepat ke lajurnya (0,62 dtk), memipih sebentar saat mendarat;
  bungkus lain bergeser (0,42 dtk), garis "Sudah masuk" naik, angka di ringkasan naik pelan. Batalkan = bungkus terangkat keluar lewat mulut, lalu bayangannya muncul di tempatnya.
  Lunas semua = tutup melompat ke atas kaleng. Pindah periode langsung tampil tanpa gerak. Kalau panggung sedang di luar layar (HP), perubahan ditahan dan diputar saat terlihat.
  Gerak dikurangi: tanpa jatuh, langsung pindah.
- **Sorot:** mengarahkan ke bungkus menyorot barisnya, dan sebaliknya; bungkus maju sedikit dan kartu nama (nama, rupiah, keadaan) muncul di kanan kaleng.
  Klik bungkus memilih barisnya. Geser dengan mouse memutar kaleng ±0,5 rad (sentuhan tetap menggulir halaman). Panggung `aria-hidden`; daftar adalah jalur keyboard.
- **Ringan:** primitif tanpa model luar, bungkus InstancedMesh, satu atlas label, digambar hanya saat ada yang bergerak (nol bingkai saat diam), berhenti saat panggung tak terlihat,
  kualitas turun bertahap di perangkat lemah. Tanpa WebGL atau belum siap 3,5 dtk: **cadangan 2D** dengan tata letak sama (kaleng datar, bungkus bertransisi CSS).
- **Satu-satunya area kobalt** di halaman ini adalah bungkus lunas (dan satu tombol utama).
- Komponen: `lib/tiga/mesin.js` (`pasangTagihan`), `lib/toples.js`, `Kaleng2D` di `Pages/Tagihan/Index.jsx`; segmen periode tetap memakai toples kecil `.mj`.


### 4.18 Pulau titipan (adegan 3D Agen)
Peta 3D kecil berisi **hanya 15 warung toko titipan** di satu pulau yang mengapung di air tenang. Bukan kota penuh gedung: tidak ada bangunan pengisi,
supaya mata langsung ke warung dan warnanya. Arah gaya: maket tanah liat yang terang, cahaya lembut, bayangan halus (referensi peta isometrik di dashboard).
- **Isi adegan:** lempeng pulau membulat (tepi tanah abu, permukaan paving `#F2F3F6`), jalan melingkar + jalan tengah dengan marka putus-putus putih,
  satu kolam, lima petak rumput dengan gerombol pohon bersegi, pohon peneduh di tepi jalan, dua bangku. Air di sekeliling = latar panggung.
- **Warna adegan (pengecualian aturan 2, hanya di dalam 3D):** air `#C9D6EE` (biru keabuan sekeluarga kobalt), rumput `#CFDAC8` dan tajuk pohon `#A9BCA3` (sage pudar).
  Tidak boleh lebih jenuh dari ini. Warna status tetap hanya kobalt dan merah.
- **Warung:** bangunan kecil dengan atap datar, tritisan, papan nama, kaca etalase, dan peti barang di depan; muka menghadap jalan.
  Warna mengikuti jalur: belum dicek putih (tritisan biru muda), siap ditagih kobalt, perlu dicek merah (ditolak merah pudar), belum lapor abu.
- **Pin:** bulatan 26 (HP 22) berisi ikon warung melayang di atas atap, berwarna sama dengan status; belum lapor = putih bergaris abu. Galat: pin toko yang gagal dibaca putih bercincin merah.
- **Maskot agen** (DOM, bukan 3D) melayang di atas adegan dengan bayangan lembut di tanah:
  - menunggu (ambil data, hitung, buat draf, selesai): di atas kolam, sedikit naik turun saat agen bekerja;
  - **tur per toko** (selama `cek_selisih`): mengunjungi **satu toko satu kali** mengikuti jalan melingkar.
    Tiap kunjungan **tepat 1,5 dtk untuk semua toko**: terbang pelan 0,65 dtk (mulai dan berhenti lembut, sedikit melengkung), berhenti tepat di kanan pin warung,
    lalu **gelembung hasil** muncul di kiri atas pin (layar sempit: di bawah pin kalau akan tertutup panel; tidak pernah keluar tepi panggung) (nama toko 13/600 + satu baris hasil dengan titik warna) selama 0,85 dtk, warung berganti warna sambil melompat kecil
    dengan cincin memudar di tanah, lalu lanjut ke toko berikutnya. Pin toko yang dikunjungi membesar halus ke 1,25.
    Isi gelembung: toko normal "Laku 45 pcs · Rp 501.000" (titik kobalt), belum lapor "Belum lapor, tidak ikut ditagih" (titik putih bergaris),
    janggal "3 produk: sisa + retur 37, padahal stok awal + kirim cuma 28" (merah). Total tur 22,5 dtk, seluruh tayangan 27,5 dtk (ambil data 0,85 + hitung 0,85 + tur + buat draf dan selesai 1,7).
    Maskot berhenti di kanan pin; kalau di kanan tidak muat (toko di tepi kanan layar sempit), di kirinya.
  - **Gelembung terikat ke tokonya:** saat maskot berangkat, gelembung lama memudar di tempatnya (tidak ikut berpindah), gelembung baru baru muncul setelah maskot tiba.
  - galat: berhenti di samping toko yang gagal dibaca, titik merah, gelembung merah "Laporan gagal dibaca". "Coba lagi" melanjutkan tur dari toko itu.
  - **Jujur soal urutan:** agen sungguhan memeriksa semua toko serentak (sekitar 2 dtk). Tur ini tayangan ulang hasil pemeriksaan supaya mudah diikuti, bukan proses yang berurutan.
- **Kamera:** ortografik isometrik (sudut 45°, kemiringan 0,62 rad), dipaskan otomatis ke area yang tidak tertutup panel. Mouse bisa menggeser memutar ±0,5 rad;
  sentuhan tidak memutar (tetap untuk menggulir halaman). Layar sempit (< 640) memutar kamera ke 1,2 rad supaya pulau lebih tegak.
- **Ringan (diukur di Intel HD 4600, juga dengan CPU diperlambat 4× dan 6× untuk meniru HP murah):**
  - three.js 0.188 (≈ 200 KB gz, dimuat hanya di halaman Agen). Objek berulang memakai `InstancedMesh`: tiap jenis potongan warung jadi satu, sekitar 50 panggilan gambar per bingkai termasuk bayangan.
  - Adegan 3D **digambar hanya saat ada yang berubah** di 3D (maskot terbang, warung melompat, cincin). Saat maskot hanya melayang, naik turunnya digeser di layar (CSS transform), tanpa menggambar ulang 3D.
  - Peta bayangan dihitung ulang sekali di akhir lompatan warung, bukan tiap bingkai. Satu cincin dipakai ulang dan programnya dikompilasi di awal.
  - Posisi pin, maskot, dan gelembung ditulis hanya kalau berubah; ukuran elemen disimpan saat panggung berubah ukuran (tidak dibaca ulang tiap bingkai).
  - Tidak memakai `backdrop-filter` atau `mask-image` di atas kanvas, karena keduanya dihitung ulang tiap kali kanvas berubah.
  - Berhenti menggambar kalau panggung tidak terlihat (IntersectionObserver) atau tab disembunyikan.
  - **Kualitas menyesuaikan perangkat:** perangkat dengan memori ≤ 4 GB atau ≤ 2 inti mulai dari rasio piksel 1,25, bayangan 1024, dan mode hemat.
    Selama berjalan, kalau rata-rata bingkai lebih dari 22 ms (45 bingkai berturut-turut), rasio piksel turun bertahap ×0,75 sampai 1 (contoh layar 2×: 2 → 1,5 → 1,13 → 1).
    Langkah terakhir lebih ketat (lebih dari 24 ms selama 120 bingkai): rasio 0,75, bayangan 512, dan **mode hemat** mematikan pendar kabur dan campuran warna maskot di peta.
    20 bingkai pertama, bingkai setelah kembali ke halaman, dan jeda lebih dari 80 ms tidak dihitung, supaya laptop normal tidak turun kualitas karena hal sesaat.
  - Hasil ukur satu tur penuh (Intel HD 4600; perlambatan CPU tidak meniru GPU lemah):
    laptop 1× → 99,8% bingkai di bawah 20 ms; laptop 1× CPU 4× → 96%, tetap rasio 1; laptop layar 2× → berhenti di rasio 1,5, 95%;
    HP layar 3× CPU 4× → 99%, di rasio 1,5; HP CPU 6× → median 60 fps tapi sekitar 40% bingkai sekitar 30 fps, 2% di atas 34 ms (mode hemat menyala).
  - Di sampel, `icons()` hanya mengubah `<i data-lucide>` yang belum jadi SVG (`createIcons` bawaan Lucide ikut membuat ulang semua ikon yang sudah jadi, 7,6 ms per panggilan).
- **Memuat:** selama three.js dimuat, panggung (Agen dan Kiriman) sudah memakai tinggi dan warna latar 3D dengan isi disembunyikan, lalu adegan muncul memudar 0,32 dtk. Cadangan 2D baru tampil kalau three.js gagal atau belum tiba setelah 3,5 dtk, jadi memuat ulang halaman tidak membuat panggung melompat dari 2D ke 3D.
  Tayangan pertama menunggu peta siap paling lama 3,5 dtk. Kalau three.js gagal dimuat, langsung jalan dengan panggung 2D tanpa menunggu.
  Kalau three.js baru tiba saat tayangan 2D sedang jalan, panggung **tidak berganti di tengah tayangan**; pulau dipasang setelah tayangan selesai.
- **Cadangan:** tanpa WebGL, gagal memuat three.js, atau di luar jaringan → panggung 2D gelap dengan empat jalur (v3.6) tetap dipakai (tanpa bilah kemajuan; jalurnya sudah menunjukkan kemajuan). Gerak dikurangi → tanpa lompatan, warna langsung berganti.
- Komponen React: `<AgentIsland lanes stores step running error />` (dimuat malas lewat `React.lazy`, cadangannya `<AgentLanes />`).

### 4.19 Meja packing (adegan 3D Kiriman)
Adegan kedua, **sengaja beda dari pulau Agen**: bukan maket yang mengapung, tapi **di dalam dapur Naffy**. Lantai dan dinding melewati tepi kanvas,
kamera lebih tinggi (kemiringan 0,8 rad) supaya isi peti terlihat, dan label peti berbentuk **tanda gantung** (persegi membulat dengan lubang tali), bukan pin bulat.
Pertanyaan halaman ini adalah **berapa banyak** yang dikirim, jadi adegannya memperlihatkan jumlah, bukan rute (rute di peta baru ada di Fase 3 PRD).
- **Isi adegan:** dinding belakang dan kiri `#F1F2F5` dengan ubin kobalt pucat `#DCE3F8` setinggi 4,5 dan list putih, lantai ubin abu muda,
  jendela dengan pot tanaman, papan tulis "Kiriman Januari" (Hitung usulan ✓, Kemas peti ✓, Muat ke motor: tercentang saat draf dibuat), jam dinding, pintu terbuka dengan keset.
  **Meja packing hitam** `#2B2F36` di tengah (kontras untuk peti putih dan kobalt), rak bawah berisi kardus lipat, di ujung meja **timbangan dengan satu pak** dan dispenser lakban.
  **Motor antar** parkir di ujung meja menghadap pintu, tanpa pengendara, helm kobalt di jok, kotak muatan putih berpita kobalt.
- **Peti = satu toko.** 12 toko yang bisa dihitung ada di meja (4 × 3, urut seperti daftar toko). 3 toko yang belum bisa dihitung = peti abu kosong di lantai, label "?".
  Warna peti mengikuti keputusan: **naik** kobalt `#3E68EF`, **tetap** putih, **turun** kobalt pucat `#BFCCF6`, **berhenti titip** merah (peti kosong). Berganti warna halus 0,34 dtk.
- **Isi peti:** pak keripik (bantal putih berpita kobalt), **1 pak = 5 pcs**, 2 pak per lapis, jadi 44 dan 88 pcs terlihat jelas bedanya.
  Pak teratas mengikuti sisa pcs (tinggi 30–100%), jadi **setiap + atau − terlihat**: pak baru jatuh ke peti, pak yang dikurangi terangkat dan mengecil,
  dan kalau jumlah pak tidak berubah, pak teratas melompat kecil. Tampilan dibatasi 40 pak (200 pcs); angka di label tetap angka sebenarnya.
- **Label peti:** angka pcs Januari. Label yang bertabrakan disembunyikan (label terpilih menang, lalu peti paling depan); petinya tetap bisa diketuk. Di HP label setinggi 26 px, tombol stepper 36 px.
  Peti terpilih: label hitam berisi nama toko + angka, peti terangkat sedikit. Label dan peti bisa diklik (memilih toko di panel kanan);
  label adalah tombol dengan `aria-label` "Nama: 69 pcs Januari, Desember 64 pcs. Pilih untuk melihat detail toko." Peti berhenti titip berlabel "Berhenti" merah.
- **Gerak (semua mengikuti keadaan, bukan linimasa):** tiap peti punya target isi, tutup, posisi, dan warna; nilai tampil selalu mengejar target dari nilainya sekarang.
  Klik cepat, membatalkan di tengah, atau pindah halaman tidak pernah membuat tampilan salah.
  - **Isi ulang** (otomatis saat halaman pertama dibuka, **sekali per sesi tab**; muat ulang langsung ke keadaan akhir; selebihnya lewat tombol "Isi ulang"): peti jatuh ke meja bergiliran 75 ms, pak berjatuhan 38 ms per pak, total sekitar 2,2 dtk. "Lewati" langsung ke akhir.
  - **Jadikan draf:** tutup putih berlakban kobalt turun ke tiap peti (bergiliran 70 ms), lalu peti terbang melengkung satu per satu (120 ms) dan **ditumpuk di motor** (dua kolom, skala 0,42).
    Lampu depan motor menyala, muncul label kobalt "12 peti, 666 pcs". Motor **tidak berangkat**: draf belum dikirim (dock: "Ubah lagi kapan saja sebelum dikirim").
  - **Ubah lagi** atau mengubah angka: peti turun dari tumpukan teratas lebih dulu, kembali ke meja, lalu tutupnya terangkat.
  - Perubahan saat panggung tidak terlihat (misalnya di HP, panel toko ada jauh di bawah) diterapkan **langsung tanpa gerak**, jadi saat panggung terlihat lagi tidak ada tayangan basi.
- **Kalimat status** (`role="status"`): toko terpilih "Kantin SMPN 3: 69 pcs, naik 5 dari Desember."; selama isi ulang "Mengisi 12 peti sesuai usulan Januari…";
  setelah draf "Draf dibuat. 12 peti dimuat ke motor, menunggu dikirim."; memuat "Menyiapkan meja packing…"; galat "Peti belum bisa diisi. Data penjualan Desember gagal dimuat."
- **Keterangan** (pil di kiri bawah): Naik n · Tetap n · Turun n · Berhenti titip n (kalau ada) · Belum bisa dihitung n · "1 pak = 5 pcs". Jumlahnya selalu sama dengan dock.
- **Satu renderer, satu kanvas** dengan pulau Agen: kanvas pindah ke halaman yang dibuka, tiap halaman punya adegan, kamera, cahaya, dan titik batas sendiri.
  Aturan ringan §4.18 berlaku sama (gambar hanya saat berubah, kualitas turun bertahap, termasuk bayangan dapur). Pak tidak menjatuhkan bayangan; peta bayangan
  dihitung ulang hanya saat peti atau tutup bergerak. Hasil ukur (isi ulang + draf + ubah lagi + 8 klik): laptop 1× 99,7% bingkai di bawah 20 ms;
  CPU 4× 98%; layar 2× 92% di rasio 1,5; HP layar 3× CPU 4× 97%; HP CPU 6× 88% dengan mode hemat menyala.
- **Cadangan:** tanpa WebGL, gagal memuat three.js, atau di luar jaringan → **kisi peti 2D** (4 kolom, HP 3) dari data yang sama: tiap kotak berbingkai warna keputusan,
  terisi dari bawah sebanding jumlah pcs, angka + nama toko. Gerak dikurangi → tanpa isi ulang dan tanpa terbang; semua keadaan langsung tampil, tombol "Isi ulang" disembunyikan.
- Komponen React: `<PackingTable stores selected done onSelect />` (dimuat malas, cadangannya `<CrateGrid />`).

## 5. Kerangka dan navigasi

```
 latar putih (bingkai menyatu), jarak tepi 12
 ╭─ bingkai putih r 28, padding 12 ──────────────────────────────────────────────────────╮
 │ [▮] Takar          │ ╭─ panel #F2F3F5 r 20, padding 16/22 ─────────────────────────╮ │
 │     Keripik & Kue  │ │ (🔍 Cari toko, produk, atau perintah  Ctrl K)  [28 Senin](🔔)│ │
 │ ────────────────── │ │                                                             │ │
 │ [▮ Beranda       ] │ │ Selamat siang, Naffy            (◎) Rp 5.038.000  (◎) 412 … │ │
 │  Laporan sisa   ②  │ │ [▮ Rekap dan tagih] [ Isi laporan sisa ]                    │ │
 │  Agen              │ │ ┌──── Perlu tindakan ─────────────────────┐ ┌ Agen ┐       │ │
 │  Persetujuan   ⑫   │ │ └──────────────────────────────────────────┘ └──────┘       │ │
 │  Tagihan        ②  │ │                                                             │ │
 │  Kiriman           │ │                                                             │ │
 │  Kiriman berikutnya│ │                                                             │ │
 │ Data               │ │                                                             │ │
 │  Toko · Produk     │ │                                                             │ │
 │ Lainnya            │ │                                                             │ │
 │  Riwayat           │ │                                                             │ │
 │  Pengaturan        │ │                                                             │ │
 │ ( N  Naffy    [⇥]) │ ╰─────────────────────────────────────────────────────────────╯ │
 ╰───────────────────────────────────────────────────────────────────────────────────────╯
```

- **Sidebar 228** (kembali dari v3.1, sejak v3.11) di bingkai putih, lengket saat menggulir. Merek di atas (logo hitam timbul + "Takar · Mengukur dengan pas", garis bawah tipis),
  lalu tiga kelompok dari `GRUP_SIDEBAR` di `lib/halaman.js`: menu kerja tanpa judul (Beranda, Laporan sisa, Agen, Persetujuan, Tagihan, Kiriman, Kiriman berikutnya),
  **Data** (Toko, Produk; nanti Stok dan Supplier), **Lainnya** (Riwayat, Pengaturan). Item 40 tinggi r 12, ikon 20, aktif = sorotan hitam timbul; Agen memakai maskot 22.
  Badge di ujung kanan: merah = belum lapor dan tagihan telat, kobalt = menunggu persetujuan. Kelompok "Lainnya" menempel di dasar sidebar; di layar pendek jaraknya kembali ke jarak antar kelompok.
- **Spacing sidebar (grid 4, aturan Arc):** logo (40) dan ikon menu (20) berpusat di **satu sumbu 30** dari tepi bingkai putih, di bentuk lebar
  maupun ikon, jadi tidak ada yang bergeser saat sidebar dilipat. Judul kelompok rata dengan tepi kiri ikon (20). Jarak antar item 4, antar kelompok 16,
  judul kelompok ke item pertama 4, merek ke menu 16 + garis. **Tidak dirapatkan di layar pendek:** pada tinggi ≤ 800 baris tetap 40 dan jarak 4; ruang didapat
  dari bingkai luar 24 → 16 dan jarak kelompok/merek 12. Sudut konsentris: bingkai r 28 dengan padding 12,
  jadi panel konten r 16 (28 − 12). Panel konten padding 16 24 32, bilah atas ke judul 24.
- **Pindah halaman terasa mulus:** kerangka (sidebar, bilah atas, dock HP) adalah layout persisten Inertia yang dipasang di `app.jsx`, jadi tidak dibangun ulang
  saat berpindah layar; halaman hanya memakai `TakarLayout` tipis untuk judul tab dan layar aktif. Latar menu aktif adalah **satu sorotan bersama** yang meluncur
  ke menu yang diklik (0,24 dtk, ease-out tanpa pantulan, berangkat saat klik tanpa menunggu server; kembali bila kunjungan batal). Tebal huruf menu aktif
  tidak berubah supaya label tidak bergeser. Menu memuat halaman lebih dulu saat diarahkan (prefetch 20 dtk); setiap simpan/ubah/hapus mengosongkan simpanan itu.
  Gerak dikurangi: sorotan pindah tanpa transisi.
- Sapaan dan jejak halaman **tidak** ada di sidebar (sudah ada di kepala halaman). Judul kelompok hanya kalimat kecil abu, tanpa tombol buka-tutup.
- **Bilah atas di panel:** kotak cari pil (membuka palet perintah, Ctrl K) di kiri; pil tanggal, notifikasi, lalu **pil akun** (tinggi 40, avatar 32 dengan tepi putih 4, nama, peran, panah) di kanan. Menunya: nama usaha, Pengaturan, Keluar. Di 1100–1279 pil akun tinggal avatar. Avatar pemilik = gambar `public/img/pemilik.jpg` (`AvatarPemilik`), bukan inisial. Tidak ada tombol aksi global: aksi utama tiap layar ada di kepala halamannya.
- **Toggle sidebar (pola beUI animated-sidebar dan Arc sidebar-rail):** tombol ikon panel di kiri kotak cari (`aria-expanded`, label "Ciutkan sidebar" /
  "Lebarkan sidebar", tooltip dengan Ctrl B) dan pintasan **Ctrl/Cmd B** (diabaikan saat mengetik atau ada dialog). Tersedia mulai **1360**, bawaan lebar.
  **1100–1359 selalu ikon** dengan isi selebar panel (lebar penuh akan menyempitkan isi). Pilihan diingat di perangkat
  (`localStorage takar:sidebar`), hanya sesudah pengguna menekan tombol.
- **Isi ikut melebar, susunannya dikunci (≥ 1360):** saat sidebar diciutkan kartu memakai ruang tambahan, tapi **susunannya tidak boleh berubah**
  (kartu pindah baris, jumlah kolom, teks terlipat beda, titik/batang membesar, label nama ↔ ikon), karena perubahan susunan tidak bisa diluncurkan:
  hanya bisa melompat atau memudar. Aturannya: yang dulu dipilih dari lebar kartu (container query) dipilih dari **lebar layar** di rentang ini,
  dan teks yang rawan terlipat diberi **lebar baca selebar bentuk tersempit** (`--k-agen`, `--k-kartu`), ukuran titik/kotak titik tetap (`--k-titik`,
  `--k-waffle`). Lebar kartu ikut layar di 1360–1487; mulai 1488 bingkai sudah maksimum (isi 1128 / 1296). Beranda sudah dikunci; halaman lain menyusul
  dengan cara yang sama. Uji: ukur semua elemen di kedua bentuk; tidak boleh ada beda tinggi, beda posisi vertikal relatif induk, atau elemen yang muncul/hilang.
- **Kerangka sidebar:** baris logo sejajar dengan bilah atas panel (tengahnya segaris dengan kotak cari dan pil akun). Grup terakhir (Riwayat, Pengaturan)
  menempel di bawah dan dibuka garis yang sama dengan garis di bawah logo, jadi atas dan bawah sidebar saling mencerminkan. Judul grup itu hanya untuk pembaca layar.
- **Bentuk ikon (60):** judul kelompok jadi garis pemisah di kotak yang sama, nama menu memudar tapi tetap terbaca pembaca layar dan jadi tooltip (hanya di bentuk ini),
  badge menempel di pojok ikon. Panel ± 956 di 1100, jadi tabel lebar punya kolom versi ringkas (mis. Produk).
- **Gerak lipat harus ringan (diuji dengan CPU 4× lebih lambat):** lebar sidebar **tidak** dianimasikan karena memicu tata letak ulang seisi halaman tiap frame.
  Lebar kolom berganti sekali saat ditekan (satu kali tata letak, kanvas 3D diukur ulang sekali), lalu panel konten meluncur 0,24 dtk dengan transform dari posisi
  lamanya di atas sidebar yang namanya memudar (FLIP). Kartu, kartu tugas, tombol, pil, titik, dan kolom grafik ikut meluncur ke tempat barunya
  dengan `translate` (dihitung relatif terhadap induk yang juga meluncur). Latar kartu/tombol yang berubah lebar dipindah sementara ke `::before` lalu direntang
  dari ukuran lama; teksnya tidak pernah ditarik. Gambar murni (bilah langkah, batang grafik, garis bantu) boleh direntang langsung. Semua posisi dan gaya dibaca
  dulu, baru ditulis (sekali hitung gaya dan tata letak). **Tidak ada pudar silang
  atau View Transition** (pernah dicoba: gambar lama dan baru tampak dobel, dan lebih berat). Tepi kanan panel diam: saat menyempit kelebihannya dipotong bingkai (`overflow: clip`), saat melebar
  celahnya diisi potongan latar. Bentuk rel dipasang ke DOM sesudah geseran tanpa render React. Gerak dikurangi: langsung berganti.
- **Bilah bawah HP tetap 5 ikon** (Beranda, Laporan sisa, Agen, Persetujuan, Kiriman). Layar lain di HP dibuka dari menu akun (avatar di kanan atas) atau palet perintah.
- **Kepala halaman:** Beranda memakai sapaan 30/600 lalu Sorotan (§4.3). Halaman lain: judul 32/600 + kalimat penjelas, aksi atau segmen di kanan.
- **< 1100:** sidebar dan bilah atas disembunyikan. Atas: logo + nama halaman + notifikasi + avatar. Bawah: **bilah navigasi gelap timbul** (64, r 20, 14 dari tepi)
  berisi 5 ikon, item aktif putih transparan, Agen di tengah berupa tombol kobalt.

---

## 6. Spesifikasi layar

Layar 9, 10, dan 7 paling sering muncul di video. Layar yang ada di sampel ditandai ★.

### 6.1 Login
Semua layar Takar butuh login (`auth`). Halaman: `Auth/Login.jsx`, gaya `takar-masuk.css` (awalan `msk-`).
- **Kanan:** kartu putih: "Masuk ke Takar" + "Pakai email dan kata sandi akun usaha Ibu.", Email (ikon surat), Kata sandi (ikon kunci, tombol mata tampil/sembunyi),
  kotak "Tetap masuk di perangkat ini", tombol utama tinta "Masuk" (lebar penuh), lalu pemisah "atau", tombol kobalt besar **"Coba demo"** (ikon sparkles;
  saat diproses "Menyiapkan demo…") dengan keterangan "Akun contoh berisi 15 toko, khusus untuk Anda. Terhapus otomatis setelah 7 hari.", dan "Belum punya akun? Daftar akun".
  Coba demo membuat akun demo sendiri per pengunjung (`DemoController`); tidak ada email dan kata sandi demo yang ditampilkan.
- **Panggung malam, Warung Takar 3D** (`lib/tiga/warung.js`, hanya layar ≥ 900px; dimuat setelah halaman tampil, three.js dibagi dengan halaman 3D lain).
  Kios dilihat lurus dari depan di antara siluet bangunan tetangga: papan nama menyala (lencana T putih + "Takar · Mengukur dengan pas"), kanopi bergaris tinta/putih,
  **rolling door = takaran form** (terbuka setengah saat kosong, email benar +20%, kata sandi +20%), maskot agen §4.15 (gradasi kobalt menyala) menjaga di balik etalase dan mengintip dari celah pintu,
  rak toples di dalam, cahaya lampu jalan dari luar bingkai, peti titipan, papan berdiri "Segera buka" → "Buka". Kios diletakkan di kolom kiri dengan ruang kosong di kanannya untuk gelembung ucapan. Intro sekali: papan nama berkedip menyala, lalu pintu naik.
  - Mata maskot mengikuti kursor (kamera ikut bergeser sedikit, parallax) atau menyusuri ketikan email (masukan terbaru menang); kata sandi diketik = mata terpejam dan menoleh;
    kata sandi ditampilkan = satu mata mengintip; salah = menggeleng, pintu tersentak turun, titik merah; siap atau akun demo terisi = mata senyum.
  - Masuk ditekan: pintu terbuka penuh, lampu dalam terang, maskot memantul, kamera maju ke dalam kios dan tirai memudar ke `latar` (POST tidak ditunda; galat membalikkan semuanya).
  - Gelembung ucapan putih menempel di kanan atas bukaan, dijepit supaya tidak tertutup kartu form.
  - Ringan: tanpa bayangan real-time, kaca transmisi, atau bloom (cahaya tumpah dan bayangan kontak = tekstur gradasi); toples dan jendela instanced; rasio piksel maks. 1,5 (perangkat lemah 1);
    digambar hanya saat ada yang bergerak (`data-gambar`), berhenti saat tab tersembunyi; dibuang bersih (renderer, tekstur, konteks GL) saat halaman ditinggal.
  - Cadangan (memuat, HP/tablet, tanpa WebGL, hemat data): maskot 2D besar (300px, pendar) dengan isi gelas yang naik seiring form terisi dan pil "Takaran n%", reaksi mata yang sama.
  - Gerak dikurangi: tanpa intro, parallax, geleng, dan kamera maju; keadaan langsung berganti.
  Di bawah kiri: "Takar menghitung, Ibu yang memutuskan." 48/600 + satu kalimat penjelas di atas aspal gelap. Kartu form putih melayang di kanan panggung.
- **Tablet dan HP (< 900):** logo → maskot kecil + gelembung berdampingan → kartu form → kalimat Takar di tengah. HP < 480: panggung penuh layar tanpa sudut.
- Galat dalam bahasa layar: "Email atau kata sandi tidak cocok. Periksa lagi, atau coba demo di bawah.", "Isi email akun usaha Ibu.", "Terlalu banyak percobaan. Coba lagi dalam n detik."
- Setelah masuk, Ibu kembali ke halaman yang tadi dibuka (bawaan `intended`), atau Beranda. "Keluar" di menu akun mengakhiri sesi. Data tersimpan di database, jadi masuk lagi membuka data yang sama; akun demo punya "Mulai ulang data demo" di menu akun.

### 6.2 Beranda ★
1. **Kepala:** sapaan 30/600 + kalimat pendek, lalu Sorotan §4.3. Kartu utama: **uang yang tinggal satu langkah lagi** = total tagihan yang menunggu persetujuan
   (status siap saja, bukan yang sudah disetujui atau dikirim), tombol "Periksa dan setujui" (ke Persetujuan) + "Isi laporan sisa". Tidak ada yang menunggu:
   total tagihan bulan ini + "Rekap dan tagih". Daftar "Uang yang belum masuk": telat dibayar (merah, lebih dulu) lalu yang belum jatuh tempo, keduanya ke Tagihan.
   Pcs terjual dan untung kotor pindah ke kepala kartu Penjualan per produk; kartu Agen tidak mengulang jumlah toko ("Menunggu persetujuan Ibu").
2. **Baris 1:** Perlu tindakan §4.7 (9) · Agen §4.8 (3). Yang harus dikerjakan tampil lebih dulu, termasuk satu-satunya kartu kobalt, sehingga di 1280×720 sudah terlihat tanpa menggulir.
3. **Baris 2:** Laporan sisa §4.3a (3) · Titipan terjual §4.3b (3) · Penjualan per produk §4.4 (6).
Urutan di HTML: tugas, Agen, Laporan sisa, Titipan, grafik; posisi tiap lebar diatur dengan `grid-template-areas` (bukan `order`).
Kartu tugas: 4 tugas = satu baris bila kartunya ≥ 900, selain itu 2 × 2 (tidak pernah 3 + 1 yang menyisakan ruang kosong); jumlah lain memakai kolom isi otomatis min 196.
Sorot kartu tugas (saat diarahkan atau dari titik toko): hanya bingkai 1 hitam transparan (ink 38%), tanpa bayangan.
Tidak ada tabel tagihan di Beranda; daftar lengkap ada di Persetujuan dan Tagihan. Setiap toko bermasalah muncul satu kali saja (di kartu tugas), titik toko hanya menunjukkan warnanya.
**Untung kotor** (terjual × (harga setor − harga modal), toko yang sudah lapor; retur tidak dikurangkan) tampil di kepala kartu Penjualan per produk bersama pcs terjual.
Produk yang terjual tapi belum punya harga modal tidak dihitung (bukan dianggap untung penuh) dan ditandai ikon peringatan kecil dengan tooltip namanya.
Penjualan per produk punya segmen ketiga **Untung**; tooltip batang selalu menampilkan baris "Untung kotor".

### 6.3 Produk · 6.4 Toko
Sorotan §4.3, lalu tabel §4.6 dengan ubin ikon produk atau avatar toko.
**Produk:** kartu utama = produk penyumbang **untung terbesar** bulan ini (terjual × untung per pcs; bukan yang persennya tertinggi) + untung kotor semua produk
(harus sama dengan Beranda). Daftar: modal kosong atau rugi, laku paling rendah (+ pcs yang masih di toko), paling laku, paling cepat basi. Tabel diurut dari untung terbesar;
kolom: Produk · Untung (pcs × untung per pcs) · Laku · Harga setor (harga jual saran kecil di bawahnya) · Masa simpan.
**Toko:** kartu utama = uang yang **telat dibayar** (jumlah + nama toko, paling lama dulu) dengan tombol "Tagih ulang" ke Tagihan; tidak ada yang telat: "Tidak ada yang telat".
Daftar "Perlu perhatian juga": ditahan (selisih janggal), belum lapor, sepi (< 40%). Tabel tab Aktif dikelompokkan **Perlu perhatian** (urutan alasan yang sama) lalu **Lancar** (urut nama).
Tagihan lunas tampil sebagai teks abu dengan centang, bukan pil.
Form dibuka di panel kanan 440 (HP: lembar bawah penuh). Panel meluncur penuh dari luar layar, hanya transform (masuk .42s `cubic-bezier(.32,.72,0,1)`, keluar .36s kurva yang sama), tanpa memudar; isi panel dibekukan selama meluncur keluar (tidak boleh kosong di tengah animasi); latar gelap mengikuti irama yang sama dan tidak boleh kembali gelap sebelum dialog dilepas. Tombol utama "Simpan produk" / "Simpan toko".

**Bersama (Produk dan Toko):** kepala = judul + kalimat penjelas, kanan segmen tautan **Toko | Produk** (dengan jumlah) + satu tombol hitam "Tambah …".
Di atas tabel: segmen Aktif/Diarsipkan (Toko: Aktif/Berhenti) + kotak cari. Seluruh baris bisa diklik untuk mengubah (tombol transparan di lapisan bawah, jadi Tab dan pembaca layar mendapat satu tombol per baris);
menu ••• di ujung baris berisi Ubah, Arsipkan/Berhenti titip, Aktifkan lagi. Tidak ada hapus permanen: konfirmasi menjelaskan bahwa riwayat kiriman dan tagihan tetap utuh.
Lembar: kolom berlabel di atas, petunjuk abu di bawah, galat merah menggantikan petunjuk dan hilang begitu kolomnya diubah. Menutup lembar yang sudah diisi menanyakan "Buang perubahan?".
Gagal jaringan atau server: kotak merah "Belum tersimpan" di atas tombol, isian tetap utuh, tombol "Coba lagi". Keadaan kosong: ikon, satu judul, satu kalimat, satu tombol.
`?baru=1` membuka lembar tambah, `?lihat=id` membuka lembar ubah (dipakai palet perintah), lalu alamatnya dibersihkan.

**Produk:** kolom Produk · Harga setor · Harga jual saran · Masa simpan · Kiriman bulan ini (≥ 1100).
- Harga jual saran memakai **batang untung toko**: bagian gelap = setor ke Ibu, bagian kobalt muda = untung toko, dengan teks "toko untung Rp 3.000 (25%)". Kosong = "Toko menentukan sendiri".
- Masa simpan memakai **penggaris**: semua produk di skala yang sama (kelipatan 30 hari di atas yang terlama), garis bantu putih tiap 30 hari, jadi produk yang cepat basi langsung terlihat pendek.
- Kolom Harga setor menampilkan baris kecil "untung Rp 3.000" (harga setor − harga modal), merah "rugi Rp …" bila modal lebih tinggi, abu "modal belum diisi" bila kosong.
- Form: nama, nama pendek (maks 14, untuk grafik dan surat jalan), ikon (16 pilihan, pola radio dengan panah), **harga modal (opsional)** + harga setor berdampingan, harga jual saran di bawahnya,
  lalu **rantai harga** satu batang: modal (abu #C9CED8) → untung Ibu (hitam) → untung toko (kobalt muda), dengan legenda nominal dan persen. Modal di atas harga setor tidak ditolak, hanya peringatan merah "Ibu rugi Rp … per pcs".
  Masa simpan + pilihan cepat 30/45/60/90.
- Harga modal disalin ke baris tagihan saat tagihan dibuat (seperti harga setor), jadi mengubahnya tidak mengubah untung tagihan lama. Harga modal tidak pernah muncul di nota, pesan WhatsApp, atau timeline agen.

**Toko:** kiri tabel (Toko + alamat · Area · WhatsApp + tombol buka chat saat diarahkan · Kiriman terakhir), kanan kartu **Sebaran toko** 340 menempel.
- Peta tanpa ubin: titik toko di posisi koordinatnya (bujur dikali cos lintang), latar kisi halus, penanda U. Arahkan ke baris = titiknya membesar kobalt, dan sebaliknya; klik titik membuka lembar toko.
- Di bawah peta: daftar toko tanpa titik (maks 3 nama + "+N lainnya", tiap nama membuka lembarnya), lalu chip area dengan jumlah yang sekaligus menyaring tabel.
- < 1100: kartu peta pindah ke atas tabel (teks kiri, peta kanan). HP: peta di bawah daftar, chip area disembunyikan (area ikut dicari di kotak cari).
- Form: nama, area (chip area yang sudah ada sebagai saran), alamat, nomor WhatsApp (ditulis bebas, disimpan 62…, petunjuk menampilkan hasil + "Coba buka chat"),
  lokasi Google Maps (opsional, `KolomLokasi`: tautan atau "lat, lng"; petunjuk menampilkan hasil baca + "Lihat di peta"). Tautan bagikan dari HP tidak memuat koordinat, jadi disimpan di `stores.tautan_maps`: bisa dibuka kurir, tetapi tidak tampil di peta sebaran.

### 6.5 Kiriman
Sorotan draf, tabel riwayat. Form: pilih toko + tanggal, baris produk dengan stepper, ringkasan menempel di kanan (total pcs, nilai setor). "Simpan kiriman".

**Daftar** (`/kiriman`): Sorotan §4.3 = **yang berangkat berikutnya**: tanggal draf terdekat (hari, tanggal), toko dan pcs-nya, tombol "Buka surat jalan"
("Periksa dan kirim" bila tanggalnya sudah tiba); daftar kanan = semua draf. Tanpa draf: "Semua kiriman sudah berangkat" + jumlah bulan ini.
Tabel **Riwayat kiriman** hanya berisi yang sudah dikirim (draf tidak diulang), dikelompokkan per bulan (judul bulan + jumlah + total pcs dan rupiah);
dua bulan terbaru tampil, bulan lebih lama dibuka satu per satu dengan tombol lebar "Tampilkan November 2026". Kolom: Toko + nomor surat jalan (KRM-yymm-urut) · Tanggal · Isi (ikon produk bertumpuk, ≥ 1100) · Jumlah · Nilai setor (tanpa kolom status, semuanya sudah dikirim).
Klik baris membuka **surat jalan** di lembar 460: kertas bertepi sobekan seperti nota (§4.10), cap miring "Dikirim" (kobalt) atau "Draf" (abu putus-putus), kolom tanda tangan pengirim dan penerima.
Draf: Hapus · Ubah · **Tandai dikirim** (nonaktif bila tanggalnya belum tiba). Dikirim: Salin ke kiriman baru · **Cetak** (hanya kertasnya yang tercetak).
Belum ada toko atau produk: kartu "Sebelum mencatat kiriman" berisi dua langkah dengan tombol ke Toko dan Produk.

**Form** (`/kiriman/baru`, `/kiriman/{id}/ubah`, halaman penuh): kiri kartu Tujuan (pilih toko = combobox cari nama atau area; tanggal = kalender Indonesia, minggu mulai Senin, panah/PageUp/PageDown) dan kartu Isi kiriman
(baris produk: ubin ikon, nama + harga setor + "terakhir n", stepper yang bisa diketik, subtotal). "Samakan dengan 3 Des" mengisi jumlah dari kiriman terakhir ke toko itu.
Kanan 384 menempel: surat jalan yang **terisi sambil mengisi** (baris produk muncul saat jumlahnya > 0), lalu "Simpan sebagai" Draf | Sudah dikirim (tanggal yang belum tiba memaksa Draf), lalu tombol hitam "Simpan kiriman".
< 1100: satu kolom, surat jalan di bawah isian, tombol simpan pindah ke **dock gelap** di atas navigasi bawah (jumlah pcs + rupiah + tombol kobalt), tetap satu tombol utama.
Pindah halaman dengan isian yang belum disimpan menanyakan "Tinggalkan kiriman ini?". `?toko=id` memilih toko lebih dulu, `?salin=id` menyalin isi kiriman lain.

### 6.6 Laporan sisa
**Papan (lebar penuh, tanpa kolom samping).** Kepala halaman tanpa tombol, tanpa strip statistik: semua angka ringkas ada di kartu Tutup buku, supaya tidak ada angka yang muncul dua kali.
- **Tutup buku:** satu kartu. Kiri: angka besar "12 dari 15 toko beres" + kalimat "n toko lagi sebelum semua tagihan bisa dibuat", lalu deret petak, satu petak satu toko (beres = hitam timbul, perlu dicek = merah dengan ikon segitiga, belum lapor = slot kosong berarsir), petak naik bergantian sekali saat halaman dibuka (tanpa animasi bila reduced motion). Legenda di bawahnya hanya menghitung yang belum beres. Kanan: "Tutup buku Desember, 3 hari lagi" dengan deret tanggal dari hari ini (bingkai hitam) sampai tanggal tutup (hitam penuh), paling banyak 7 hari. Bawah: antrian toko yang belum beres, satu baris satu toko: avatar, nama, satu kalimat masalah ("Angkanya lebih 7 pcs dari stok. Cek sisa Nastar, Rempeyek dan Opak." / "Belum lapor. 50 pcs dititipkan bulan ini."), lalu aksi (WA dan Dari foto sebagai tombol ikon, Isi laporan atau Perbaiki). Hanya baris pertama yang tombolnya hitam. Lebih dari 6 toko: 5 dulu + "Tampilkan n toko lagi". Semua beres: antrian diganti pita kobalt "n tagihan menunggu persetujuan Ibu" + Buka persetujuan. Di HP kalender pindah ke bawah petak dan aksi antrian memenuhi lebar.
- **Sisa di rak toko:** satu baris satu toko, satu kolom satu produk (ikon + nama pendek, kolom dari data). Sel = angka sisa, diwarnai menurut bagian stok yang belum terjual (sisa + retur ÷ stok): di bawah 30% polos, 30–60% abu muda, lebih dari 60% merah muda (sama dengan laku < 40%). 0 redup, tidak dititipkan "–", lebih dari stok = garis merah, titik kecil di pojok = ada retur. Legenda di atas tabel: "Sisa di bawah 30% stok", "30 sampai 60%", "Lebih dari 60%", "Melebihi stok" (hanya bila ada), "Ada retur". Kolom Laku untuk toko janggal: "Ditahan / perlu dicek" (jumlah lebihnya cukup disebut di antrian). Ujung baris: laku % (nada `nadaLaku`), tanggal dan sumber lapor, atau chip terkunci (Disetujui/Terkirim/Lunas). Seluruh baris adalah tautan ke isian. Baris kaki "Total sisa" per produk. Urutan: Paling sepi (default) / Terbaru / Nama. Tablet: kolom tanggal dilepas, kepala produk tinggal ikon. HP: kartu per toko, produk jadi deretan ikon + angka dengan legenda ikon di atas.

**Isian satu toko.** Segmen "Isi manual | Dari foto" (radiogroup) dengan satu kalimat penjelas di sampingnya.
Isi manual: tabel produk dengan stok (baca saja), stepper sisa dan retur. Sisa yang belum diisi tampil kosong (bukan 0); tombol "Habis" mengisi 0. Kartu ringkas: "Sudah diisi n dari N produk" + bilah segmen, lalu setelah lengkap "Terjual x pcs, y% dari stok". "Konfirmasi laporan" aktif setelah semua terisi. HP: isian dulu, ringkasan dan tombol di bawahnya.
Dari foto: area seret bergaris putus-putus (JPG/PNG maks 5 MB) + kartu "Supaya angkanya terbaca" (tiga kiat) di sampingnya.

### 6.7 Konfirmasi foto ★
Kepala dengan rangkaian tahap Unggah → Cek hasil baca → Simpan.
- **Kiri (6):** panel gelap bertitik berisi nota tulisan tangan (miring −2°). Saat dibaca, garis biru menyapu, lalu penanda bernomor muncul. Penanda merah "?" = tidak dikenali atau ragu.
- **Kanan (6):** kartu "Hasil baca agen": baris produk dengan stepper sisa/retur. Hover baris menyorot baris yang sama di nota.
- Kaki: kalimat status + "Isi manual" + tombol utama "Simpan laporan" (nonaktif sampai semua produk dikenali).
- Simpan → toast "Laporan Warung Bu Sari tersimpan · belum lapor tinggal 1", Beranda ikut berubah.

### 6.8 Agen ("meja kerja agen")
Tujuan: tahu apa yang perlu Ibu lakukan sekarang, lalu memberi pekerjaan tanpa harus tahu kalimat yang dipahami agen. Bukan aplikasi chat: pekerjaan agen sedikit dan hasilnya angka yang diputuskan di Persetujuan, jadi bentuknya papan tugas yang bicara seperlunya. Tiga lapis, dari atas:
- **Kabar dari agen** (kartu gelap `g-ink` + kilau kobalt, r 28; kiri ucapan, kanan panel putih 300 dengan satu tindakan). Agen bicara satu kali, sebagai gelembung (22/32 500, HP 18/27, sudut kiri atas runcing ke arah maskot 48). Isi menurut keadaan:
  - *Menunggu Ibu:* ucapan = kalimat hasil tugas; panel "Total yang akan ditagih" Rp besar + **Buka persetujuan** (kobalt, satu-satunya tombol kobalt di layar) + tautan "Lihat jejak kerja". Jumlah tagihan tidak diulang di panel karena sudah ada di ucapan.
  - *Berjalan:* "Saya sedang mengerjakan “…”. Sekarang langkah n: …", panel "n dari m langkah" dengan bilah bersegmen (hitam = selesai, kobalt berdenyut pelan = sedang; diam bila gerak dikurangi) + **Lihat agen bekerja**. Daftar dimuat ulang tiap 2 dtk.
  - *Tawaran:* pekerjaan pertama yang datanya siap dan belum pernah dikerjakan ("Kiriman Januari bisa saya hitung sekarang dari laporan sisa Desember. Mau saya buatkan usulannya?"), panel nama pekerjaan + bulan + **Ya, kerjakan** + "4 langkah, lalu Ibu memeriksa."
  - *Tidak ada apa-apa:* hanya ucapan, tanpa panel.
  - < 1100: panel di bawah ucapan, angka kiri, tombol kanan. HP: panel bertumpuk, tombol selebar panel.
- **Minta agen mengerjakan** (kartu putih): satu kartu per pekerjaan (Rekap dan tagih, Hitung usulan kiriman), berdampingan (≥ 340 px, HP bertumpuk).
  - Kepala: ikon hitam timbul 40, nama pekerjaan, pemilih bulan (Headless UI Listbox, tombol putih kecil; popover berisi bulan + apa yang sudah dikerjakan agen untuk bulan itu). Bulan hanya yang punya kiriman terkirim; pilihan awal = bulan terbaru yang belum dikerjakan dan ada isinya.
  - Kesiapan data: kartu tagih memakai bilah petak per toko "Laporan sisa Desember, 13 dari 15 toko" (sama dengan papan Laporan sisa). Kartu usulan cukup satu kalimat sumbernya, supaya bilah yang sama tidak muncul dua kali.
  - Catatan tugas sebelumnya bertitik (kobalt = menunggu/berjalan, abu = selesai, merah = berhenti) dan bertaut ke tugasnya.
  - Rencana langkah: ikon tool 34 bergaris putus dari maskot sampai lingkaran inisial Ibu, nama langkah ditulis sebagai satu kalimat di bawahnya ("…, lalu Ibu memutuskan." / "…, lalu berhenti." bila tidak ada yang baru). Langkahnya dari `AgenTakar::rencana()` atas data saat ini, jadi jujur.
  - Kaki: akibatnya dalam satu kalimat + tombol putih **Jalankan** / **Hitung ulang** (sudah pernah) / **Jalankan lagi** (berhenti). Semua tombol kartu putih: tindakan utama selalu ada di Kabar.
  - **Tulis sendiri:** satu baris di bawah kartu (pensil, kolom, tombol putih kecil). Enter menjalankan. Di bawahnya penjelasan + contoh kalimat, atau galat validasi merah.
  - Tidak ada `<form>`: Enter di tombol Listbox tidak boleh menjalankan agen. Selama ada tugas berjalan semua tombol dan pemilih dimatikan.
- **Riwayat tugas** (kartu putih), dikelompokkan per bulan dikerjakan. Baris: ikon jenis pekerjaan 36 (merah dengan segitiga bila berhenti), #id + instruksi, satu baris hasil (merah bila berhenti), pil status, tanggal dan jam. Tugas yang sedang tampil di Kabar tidak diulang di sini. Jalur langkah lengkap hanya ada di detail tugas.

### 6.9 Detail tugas agen ★
Tujuan: melihat agen bekerja lalu menyerahkan keputusan ke Ibu. Aksi utama: "Buka persetujuan" (kartu serah terima).
- **Panggung (lebar penuh, tinggi 580; panggung sempit < 900 px: 700):** elemen khas halaman ini adalah **pulau titipan 3D** (§4.18) yang memenuhi panggung.
  - **Panel melayang di kiri, tengah vertikal** (putih 96% tanpa kabur, r 22, lebar 410; sempit < 900: selebar panggung di atas).
    Tingginya tetap di semua keadaan supaya tidak bergeser: kalimat status disediakan 2 baris, baris tombol disediakan 2 baris (80).
    Isi:: pil "# Tugas 24 · dimulai 14.05", instruksi dalam tanda kutip 24/600,
    **satu kalimat apa yang sedang dikerjakan** ("Membaca laporan sisa 15 toko…", lalu "Selesai. 12 tagihan menunggu keputusan Ibu."; `role="status"`),
    pil status + tombol putih "Putar ulang" (+ "Lewati" selama bekerja). Baris kedua: **selama bekerja, kemajuan "4 dari 15 toko dicek"** dengan bilah kobalt 6;
    **setelah selesai, tombol utama kobalt "Buka persetujuan" selebar panel** (satu-satunya tombol utama di halaman, terlihat tanpa menggulir di 1280×720).
    Jika semua tagihan sudah diputuskan: pil "Selesai", maskot keadaan senang, kalimat "Selesai. Semua tagihan sudah diputuskan."
  - **Peta:** 15 warung berganti warna satu per satu saat maskot mengunjunginya (tur per toko §4.18).
    Kalimat status ikut menghitung: "Memeriksa toko 4 dari 15: Kedai Mang Ujang…". Setelah selesai: "Selesai. 12 tagihan menunggu keputusan Ibu."
    (waktu asli tiap langkah tetap tertulis di Jejak kerja). **Tombol putih "Lewati"** muncul selama agen bekerja dan langsung menampilkan hasil akhir.
    Tayangan hanya diputar saat agen sedang jalan atau saat "Putar ulang"; membuka halaman setelah selesai langsung menampilkan hasil.
    Di sampel, tayangan pembuka diputar **sekali per sesi tab** (`sessionStorage`); muat ulang halaman langsung ke hasil akhir, tab baru memutarnya lagi.
    "Yang ditemukan agen" terisi satu per satu begitu toko bermasalah dikunjungi.
  - **Legenda pil kanan bawah:** Belum dicek · Siap ditagih · Perlu dicek · Belum lapor dengan jumlahnya ("12 · Rp 5.038.000" kobalt). Jumlah 0 dipudarkan.
    Sempit: legenda 2 kolom selebar panggung, Siap ditagih satu baris penuh.
  - Kiri bawah: "Geser peta untuk memutar" 12 abu (disembunyikan di panggung sempit).
  - Cadangan 2D (tanpa WebGL): panggung gelap `g-ink` dengan maskot 88 dan empat jalur token toko, seperti v3.6.
- **Kiri (8):** Jejak kerja §4.9. Langkah baru muncul lewat polling tiap 2 detik.
- **Kanan (4), menempel:** "Yang ditemukan agen": selama bekerja, baris ringkas dengan maskot kecil "Agen sedang memeriksa…" (bukan kotak kosong besar).
  Setelah selesai: **catatan agen** sebagai gelembung dari maskot 28 (kalimat dari LLM, bukan angka, dengan tautan "Lihat usulan kiriman")
  → "Tidak ikut ditagih" + pil jumlah + daftar toko, alasan, dan tombol ikon untuk menindaklanjuti (WA atau isi dari foto).
  Total tagihan tidak diulang di sini karena sudah ada di legenda dan kartu serah terima.

### 6.10 Persetujuan ★ ("meja nota")
Tujuan: memutuskan tagihan Desember. Aksi utama: "Setujui n tagihan" (dock, satu klik untuk semua yang dicentang). Elemen khas: nota bertumpuk dengan stempel §4.10.
Kepala dengan segmen Semua 15 · Siap 12 · Ditahan 1 · Belum lapor 2. "Siap" hanya yang masih menunggu keputusan; yang sudah diputuskan ada di Semua.
- **Kiri (5), antrean:** kolom kotak centang · toko · tagihan · aksi. Nama toko adalah tombol (bisa dibuka dengan keyboard); di bawahnya keterangan status
  ("Belum lapor", "Selisih janggal", "Disetujui, belum dikirim", "Terkirim lewat WA", "Ditolak: alasan", atau area).
  Di tab Semua: **"Perlu dicek dulu" dipisah dalam kotak `lekuk`** dengan baris putih di dalamnya (tanpa centang), lalu "Siap disetujui", lalu "Sudah diputuskan".
  Hanya tombol ✕ ✓ per baris siap yang muncul saat diarahkan, difokus, atau dipilih (di layar sentuh disembunyikan; menyetujui satu per satu lewat nota).
  Tombol tindak lanjut **selalu tampil**: WA (disetujui), isi dari foto atau minta laporan lewat WA (belum lapor), periksa (ditahan).
  Baris di kotak "Perlu dicek dulu" sejajar dengan baris di bawahnya (avatar, angka, tombol). HP: angka di tengah baris jika tidak ada tombol.
  **Fokus** setelah menyetujui atau menolak: tombol setuju di nota berikutnya, lalu dock, lalu nama toko. Menolak dari nota juga maju ke tagihan berikutnya dengan konfirmasi di atas nota.
  Selama animasi stempel, klik lain di halaman ini diabaikan.
- **Kanan (7), menempel, "meja":** Nota tagihan §4.10 (tumpukan + stempel). Aksi di bawah nota **putih selama dock masih punya tombol utama**:
  siap → "Tolak" (halus) + "Setujui tagihan ini" (putih, melebar); disetujui → "Kirim lewat WA" (putih; kobalt hanya setelah semua diputuskan);
  ditahan → "Tanyakan ke toko lewat WA"; belum lapor → "Isi dari foto nota" atau "Minta laporan sisa"; ditolak/terkirim → catatan.
  Menyetujui dari nota memakai animasi stempel lalu maju ke tagihan berikutnya, jadi Ibu bisa memeriksa satu per satu tanpa kembali ke daftar.
  HP: memilih baris menggulir ke nota; stempel lebih kecil (14px) supaya tidak menutup nama toko.
- **Dock** §4.12 menyetujui semua yang dicentang. Tolak membuka dialog alasan.
- Keadaan memuat dan galat: §4.16.

**Toko (tambahan):** nama pemilik (opsional) dipakai menyapa di semua pesan WhatsApp ("Halo Bu Sari, …"; kosong = nama toko) dan sebagai variabel `{pemilik}` di templat Pengaturan.
Tipe toko (Warung, Kantin, Koperasi, Kedai, Toko kelontong, Minimarket, Lainnya) dipilih dengan chip, tampil di baris tabel ("Kantin · Coblong · alamat") dan sub judul lembar rincian.
**Titipan awal** di form: barang yang sudah ada di toko sebelum dicatat, satu stepper per produk. Menjadi stok awal bulan berjalan saja; bulan sesudahnya stok awal kembali dari laporan sisa (tanpa laporan = data kurang).
Hanya muncul untuk toko yang belum punya laporan sisa dan belum dikirimi sebelum bulan ini; setelah itu terkunci (kotak putus-putus dengan ikon gembok). Tercatat di Riwayat sebagai "Titipan awal di toko".

### 6.11 Tagihan ★ ("kaleng tagihan")
Tujuan: melihat uang mana yang sudah masuk, menagih yang belum, dan mencatat yang sudah dibayar. Aksi utama: "Tandai lunas" pada tagihan yang dipilih.
Elemen khas: kaleng tagihan 3D §4.17.
- **Kepala:** judul "Tagihan" + kalimat penjelas; di kanan segmen periode (4 bulan terakhir yang punya tagihan; data contoh Okt · Nov · Des), tiap tombol berisi **toples kecil** yang terisi sesuai persen lunas
  (bingkai merah jika ada yang telat). Periode awal = periode yang masih punya uang belum masuk (November di sampel), bukan bulan berjalan yang masih draf.
- **Susunan:** desktop kiri (5) = kartu ringkasan lalu panggung kaleng (lengket di atas saat menggulir); kanan (7) = daftar lalu **umur piutang**. Tablet: ringkasan selebar penuh, kaleng dan daftar berdampingan.
  HP: **ringkasan → daftar → umur piutang → kaleng** (urutan lewat `grid-template-areas`, bukan DOM).
- **Umur piutang (semua bulan):** tagihan terkirim yang belum lunas, total sama dengan "Belum dibayar" di Beranda. Dikelompokkan dari **jatuh tempo**, bukan tanggal kirim
  (di data contoh semua tagihan terbuka dikirim Desember, jadi kelompok dari tanggal kirim akan menumpuk di satu kelompok): Belum jatuh tempo · Telat 1–30 · 31–60 · > 60 hari.
  Satu batang bertumpuk (belum jatuh tempo = kobalt pucat berbingkai, telat = merah makin tua makin lama), lalu empat ubin kelompok (nominal + jumlah tagihan; HP 2 × 2). Kelompok kosong berbingkai tipis, pudar, "–".
  Nama toko tidak diulang di sini karena sudah ada di daftar tepat di atasnya (hanya tooltip). Tagihan disetujui tapi belum dikirim belum punya jatuh tempo, jadi disebut terpisah di bawah.
- **Untung kotor, grafik Untung:** modal kosong = batang putus-putus (bukan 0), rugi = batang merah setinggi nilai ruginya, tooltip "Rugi Rp …".
- **Ringkasan:** nama periode, angka besar "Rp 3.890.000 sudah masuk" 40/600 (naik pelan saat ada yang lunas), kalimat "dari Rp 6.030.000 yang ditagih. 11 dari 15 toko lunas.",
  pil merah "Rp 2.140.000 belum masuk, 2 telat ↓" (menggulir ke tagihan teratas) dan tombol "Ingatkan 2 toko yang telat" (hanya jika ada yang telat).
  - Belum ada yang dikirim: "Rp 5.038.000 siap ditagih". Sudah dikirim, belum ada yang lunas: "Rp X menunggu dibayar". Semua lunas: pil kobalt "Lunas semua, rata-rata 5 hari setelah dikirim".
  - Bulan berjalan yang masih draf semua: "12 tagihan masih draf", kaleng berisi bungkus draf abu, tombol kobalt "Buka persetujuan". Tagihan baru masuk kaleng setelah disetujui.
- **Ingatkan yang telat:** lembar samping berisi satu baris per toko telat (nama, rupiah, telat N hari) dengan tombol "WA" masing-masing. Satu klik tidak bisa membuka beberapa chat WA,
  jadi Ibu mengirim satu per satu. Tidak ada tanda "terkirim" karena pengingat tidak dicatat.
- **Daftar tagihan:** dikelompokkan menurut tindakan: Telat dibayar (merah) → Menunggu dibayar → Siap dikirim → Lunas (dilipat jika lebih dari 3 dan periode belum lunas semua).
  Desember juga menampilkan kotak "12 tagihan masih draf" (tautan ke Persetujuan), tagihan Ditolak (dicoret), dan catatan toko yang belum punya tagihan.
  - Baris: avatar · nama (tombol, `aria-expanded`) + keterangan ("Telat 18 hari · jatuh tempo 10 Des", "Jatuh tempo 30 Des, 2 hari lagi", "Lunas 5 Des") · jumlah · panah.
  - Baris terpilih terbuka: **jejak tagihan** (Dikirim → Jatuh tempo → Hari ini/Telat → Lunas; ruas setelah jatuh tempo merah) lalu aksi:
    telat/menunggu = kobalt "Tandai lunas" + putih "Ingatkan lewat WA" (tidak mengubah status) + "Lihat nota";
    siap dikirim = kobalt "Kirim lewat WA" (wa.me, lalu tercatat terkirim); lunas = putih "Lihat nota" + "Batalkan lunas" (hanya untuk yang baru ditandai).
  - Pindah periode memilih ulang tagihan yang paling perlu ditindak (id tagihan = id toko, jadi pilihan tidak dibawa dari bulan lain).
- **Tandai lunas:** bungkus jatuh ke kaleng (§4.17) setelah server mengonfirmasi, konfirmasi di atas daftar "Koperasi Karyawan Sinar lunas. Rp 486.000 masuk." + tombol "Batalkan" (8 dtk),
  baris berikutnya yang belum lunas terpilih dan difokus. Server kembali ke **periode yang sama** (`?periode=`), jadi melunasi tagihan terakhir sebulan tidak memindah halaman ke bulan lain dan tutup kaleng terlihat terpasang. Tombol tidak bisa mengirim dua kali selama permintaan berjalan. Halaman tidak menggulir ke kaleng (di HP Ibu tetap di daftar; kaleng memutar perubahannya saat terlihat).
  Beranda, badge Tagihan, tugas telat, dan notifikasi ikut berubah.
- **Beranda:** angka "Belum dibayar" (tombol ke Tagihan) = semua tagihan terkirim yang belum lunas. Perlu tindakan memuat **satu** tugas telat (yang paling lama) supaya baris kartu tidak menggantung;
  sisanya di Tagihan. Notifikasi "telat bayar" menampilkan toko yang paling lama telat dan hilang jika tidak ada.
- **Nota:** "Lihat nota" membuka **lembar samping** (HP: dari bawah) berisi nota yang sama dengan Persetujuan (fungsi bersama), stempel "✓ Lunas" kobalt atau "Telat" merah,
  rincian dikirim / jatuh tempo / status, tombol "Cetak nota" (`@media print` hanya mencetak nota) dan "Tandai lunas" jika belum lunas.
- **Aturan data:** status tagihan `draft → approved → sent → paid` (`rejected`). **Jatuh tempo = dikirim + 7 hari (asumsi, PRD belum mengatur; perlu dikonfirmasi)**.
  Toko belum lapor dan ditahan tidak punya tagihan. Tidak ada bayar sebagian, QRIS, atau "kirim semua" (wa.me membuka satu chat per toko).
- **Panggung:** desktop `clamp(420px, 100vh − 400px, 580px)`; tablet sampai 600; HP 460. Lebar panggung < 460 px: label "Masuk" dipendekkan, kartu nama disembunyikan, tutup boleh terpotong di tepi.
- Keadaan memuat: panggung kosong sampai mesin siap (maks. 3,5 dtk), lalu 3D atau cadangan 2D. Galat di daftar dengan "Coba lagi" (§4.16).

### 6.12 Kiriman berikutnya (Rekomendasi) ★
Tujuan: memutuskan kiriman Januari per toko. Aksi utama: **Jadikan draf kiriman** (dock).
Kepala: judul + "Usulan jumlah titip Januari dari penjualan Desember. Ibu tetap yang memutuskan." + segmen **Daftar perubahan | Peta laku**.
- **Kiri (8), paling atas: meja packing §4.19** (tinggi 460, layar laptop yang pendek (tinggi ≤ 780): 420; panggung sempit < 720 px: 560 dengan judul di atas). Diletakkan di kolom kiri, sejajar panel kanan,
  supaya tombol + dan − di panel kanan dan peti yang berubah **terlihat bersamaan** di laptop 1280 × 720 ke atas.
- **Kiri (8), tampilan Daftar:** "Perlu diubah" (§4.8a, diurutkan dari perubahan terbesar) → "Disarankan berhenti titip" (**tidak dicentang otomatis**: keputusan
  menghentikan titipan harus dipilih Ibu sendiri; tanpa centang tertulis "belum diputuskan" dan jumlah Desember dipakai) → tombol lipat "n toko tetap seperti Desember"
  → catatan toko yang belum bisa dihitung (belum lapor atau ditahan). Kosong: "Semua toko laku seperti biasa. Tidak ada kiriman yang perlu diubah."
- **Kiri (8), tampilan Peta laku:** Heatmap §4.5.
- **Kanan (4), menempel:** Panel kiriman toko §4.8b. Tinggi maks `100vh − 128px` dengan gulir sendiri supaya tidak tertutup dock. HP: memilih baris atau kotak menggulir ke panel.
  Setelah memilih, fokus keyboard tetap di nama toko atau kotak yang sama.
- **Dock:** ikon motor + "7 toko pakai usulan · Januari 666 pcs · Desember 653 pcs" + tombol kobalt "Jadikan draf kiriman" (HP: "Jadikan draf").
  Setelah ditekan, dock sendiri berubah jadi konfirmasi "Draf kiriman Januari dibuat" + tombol putih "Ubah lagi". Mengubah angka atau centang membatalkan status "dibuat".
- **Keadaan** (semua bisa dilihat di sampel lewat "Contoh keadaan", §4.16):
  memuat = kerangka abu dengan bentuk baris yang sama (5 baris) dan panel kosong berbingkai, `aria-busy` di wilayahnya;
  kosong = kalimat di atas; galat = kotak peringatan di dalam kartu "Usulan belum bisa dihitung. Coba lagi" + tombol "Coba lagi", dock disembunyikan;
  gagal membuat draf = dock tetap, teks berubah "Draf belum tersimpan. Periksa koneksi lalu coba lagi" dan tombol tetap aktif.

### 6.13 Riwayat (Audit log)
Tabel kronologis per hari: avatar pemilik atau simpul agen kecil, kalimat aksi, jam. Klik membuka "sebelum → sesudah". Segmen Semua/Agen/Pemilik.

### 6.14 Orientasi akun baru (`/mulai`)
`Orientasi/Index.jsx`. Akun baru (bukan demo) diarahkan ke sini oleh `PerluOrientasi` sampai selesai; halaman lain belum terbuka.
- Tanpa sidebar: kepala berisi logo Takar dan tautan "Keluar". Satu kolom, satu kartu per langkah, penunjuk langkah **Usaha → Produk pertama → Toko pertama → Selesai**.
- **Usaha:** nama usaha, nama pemilik, sapaan (Ibu/Bapak, menentukan sapaan di semua teks layar dan agen), WhatsApp pemilik ("Toko yang membalas pesan tagihan akan menghubungi nomor ini.").
- **Produk pertama:** nama, harga setor ("Yang ditagih ke toko per pcs."), harga modal opsional ("Untuk menghitung untung."), pilihan ikon.
- **Toko pertama:** nama, jenis toko, area, WhatsApp toko, alamat, lokasi Google Maps (opsional); lalu kartu **Titipan awal** dengan dua pilihan "Isi titipan awal" atau "Lewati dulu".
- Langkah aktif dihitung server dari data yang sudah ada, jadi orientasi bisa ditinggal dan dilanjutkan kapan saja.

### 6.15 Nota publik (`/n/{tagihan}`, tanpa login)
`NotaPublik.jsx`. Dibuka toko dari tautan di pesan WhatsApp. Tautan bertanda tangan (`signed:relative`) dan membawa total tagihan.
- Halaman putih, satu kertas nota di tengah (komponen §4.10, stempel "Lunas" bila sudah dibayar), di bawahnya jatuh tempo ("Mohon dibayar paling lambat …") atau "Tagihan ini sudah dibayar. Terima kasih.",
  lalu tombol putih "Hubungi {usaha}" ke WhatsApp pemilik (tidak tampil untuk akun demo). Kaki: "Dibuat dengan Takar".
- **Tidak berlaku** (tanda tangan salah, tagihan ditolak atau diubah sehingga totalnya beda): ubin ikon, "Nota tidak berlaku", dan kalimat "Nota ini sudah tidak berlaku. Hubungi {usaha} untuk nota terbaru."
  Angka lama tidak pernah ditampilkan.

### 6.16 Pemilih bulan (Laporan sisa, Persetujuan)
`PilihPeriode` di `Components/Takar/Halaman.jsx`: deretan tautan nama bulan di kepala halaman. Bulan aktif tanpa kueri dan diberi label kecil "aktif"; bulan lain membuka `?periode=YYYY-MM`,
dengan tahun kecil bila beda tahun. Tidak tampil bila hanya ada satu bulan. Dengan ini bulan lalu tetap bisa dilaporkan dan diputuskan setelah pergantian bulan.

### 6.17 Konfirmasi terkirim (Persetujuan, Tagihan)
`KonfirmasiTerkirim.jsx`, lembar konfirmasi §4.12 yang muncul setelah tautan WhatsApp dibuka: "Sudah terkirim ke {toko}?", ikon kirim, tombol "Sudah terkirim" dan "Belum".
Isi: "Tandai terkirim bila pesannya sudah terkirim di WhatsApp. Jatuh tempo dihitung mulai hari ini. Bila batal mengirim, pilih Belum: tagihan tetap Disetujui."
Takar tidak bisa melihat WhatsApp, jadi status Terkirim (dan jatuh tempo) hanya berubah lewat konfirmasi ini.

### 6.18 Akun (`/akun`)
`Akun/Edit.jsx`, dibuka dari menu akun (Pengaturan, **Akun**, Keluar). Kiri: kartu **Email** (alamat, "Simpan email"; mengganti email meminta verifikasi ulang) dan kartu **Kata sandi**
(sekarang, baru, ulangi; tombol mata di tiap kotak; "Ganti kata sandi" → toast "Kata sandi sudah diganti."). Kanan: kartu **Hapus akun** dengan ubin merah; lembar konfirmasi bahaya meminta kata sandi,
lalu semua data usaha dan foto nota dihapus (`HapusData::akun`). Akun demo: email terkunci dengan keterangan, kartu kata sandi diganti keterangan akun demo, dan tidak ada hapus akun.
`/profile` (halaman bawaan Breeze yang lama) dialihkan ke sini.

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
| ≥ 1360 | Bingkai + sidebar 228, grid 12 sesuai §6 |
| 1100–1359 | Sidebar ikon 60 (mulai 1360 bisa dilebarkan; susunan isi dikunci per layar), grid 12 sesuai §6 |
| ≤ 1366 | Pil tanggal disembunyikan, tabel Persetujuan tanpa kolom Terjual |
| ≤ 1280 | Pil akun hanya avatar, nama usaha disembunyikan, item menu lebih rapat, sapaan 34 |
| 1100–1279 | Beranda: Perlu tindakan penuh (4 kartu sejajar); Agen (4) + grafik (8); Laporan sisa + Titipan terjual (6 + 6, waffle maks. 248 di tengah). Agen selalu berpasangan dengan kartu yang tingginya lentur supaya tidak ada ruang kosong |
| 768–1099 | Tanpa bilah atas, navigasi bawah. Beranda: Perlu tindakan paling atas (kartu tugas 2 kolom), lalu Agen + grafik, lalu Laporan sisa + Titipan terjual. Panel kanan tidak menempel |
| < 768 | Satu kolom, padding 12–16. Sorotan bertumpuk (kartu utama dulu, tombolnya selebar kartu). Kartu tugas 1 kolom, filter pil digulir. Tabel ringkas (§4.6), langkah agen tanpa chevron, dock di atas navigasi bawah (≤ 1099: dock Persetujuan jadi kartu putih berbingkai warna `aplikasi`, supaya tidak ada dua bar hitam bertumpuk). Grafik ikut container query. Foto: nama produk satu baris penuh, stepper Sisa/Retur berdampingan. Heatmap: label toko 2 baris, ikon produk saja. Dialog jadi lembar bawah. Segmen boleh digulir |
| 640–1099 | Nota tagihan maksimal 520px di tengah |

Tidak boleh ada gulir horizontal di halaman, kecuali di dalam JSON dan segmen. Sampel diuji di 1440, 1280, 1100, 1024, 768, 390, dan 360, termasuk sesudah interaksi (tolak, setujui, simpan foto). Target sentuh minimal 32×32 di desktop, 40×40 di HP.

---

## 9. Aksesibilitas

- Kontras teks minimal 4,5:1. `tinta-3` hanya untuk teks 12,5px ke atas di latar putih atau `lekuk`.
- Status selalu punya ikon/titik + teks.
- Batang grafik dan langkah agen bisa difokus; tooltip dan JSON muncul juga lewat keyboard (Enter/Spasi).
- Langkah baru diumumkan lewat `aria-live="polite"`. Kotak centang adalah `<button role="checkbox">` dengan `aria-checked` (termasuk `mixed`).
- Popover dan menu: pemicu punya `aria-haspopup` + `aria-expanded`; ↑ ↓ Home End berpindah item, Esc menutup dan mengembalikan fokus ke pemicu, Tab menutup.
- Palet perintah: isian `role="combobox"` dengan `aria-activedescendant`; dialog tolak: `role="radiogroup"`.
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
- Angka uang yang dianimasikan; grafik garis atau donat dekoratif; pengukur setengah lingkaran.
- Angka yang sama ditampilkan dua kali di satu layar; tabel panjang di Beranda.
- Ikon tanpa tulisan di menu desktop; sidebar.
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
      latar: '#E4E6EA', aplikasi: '#F2F3F5', lekuk: '#F5F6F8', garis: { DEFAULT: '#ECEDF0', 2: '#DFE1E6' },
      tinta: { DEFAULT: '#111214', 2: '#50545D', 3: '#737882' },
      biru: { 1: '#EEF2FF', 2: '#CFDAFF', 3: '#9DB4FF', 4: '#5A7FF5', 5: '#2448C8' },
      kobalt: { DEFAULT: '#2F5BEA', tua: '#2448C8', lembut: '#EAF0FF', muda: '#8FA9FF' },
      merah: { DEFAULT: '#E5484D', lembut: '#FDEDED', teks: '#C42F34' },
    },
    borderRadius: { bingkai: '28px', kartu: '22px', tugas: '18px', blok: '14px', tombol: '12px' },
    boxShadow: {
      timbul: 'inset 0 1px 0 rgba(255,255,255,.22), inset 0 -2px 0 rgba(0,0,0,.38), 0 1px 1px rgba(0,0,0,.25), 0 8px 16px -8px rgba(17,18,20,.6)',
      kobalt: 'inset 0 1px 0 rgba(255,255,255,.32), inset 0 -2px 0 rgba(0,0,0,.18), 0 1px 1px rgba(36,72,200,.45), 0 8px 16px -8px rgba(47,91,234,.8)',
      putih: 'inset 0 -1px 0 rgba(17,18,20,.05), 0 1px 2px rgba(17,18,20,.07)',
      kartu: '0 1px 2px rgba(17,18,20,.03)',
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
body { @apply bg-latar text-tinta antialiased font-medium; font-variant-numeric: tabular-nums; } /* bingkai: bg-aplikasi */
.arsir { background: repeating-linear-gradient(135deg,rgba(17,18,20,.10) 0 1px,transparent 1px 7px), #F5F6F8; } /* hanya kotak heatmap tanpa laporan */
@layer components {
  .btn-utama { @apply h-10 px-4 rounded-tombol inline-flex items-center gap-2 font-semibold text-white bg-g-tinta shadow-timbul border border-[#0B0C0E] hover:brightness-125 active:translate-y-px; }
  .btn-agen  { @apply h-10 px-4 rounded-tombol inline-flex items-center gap-2 font-semibold text-white bg-g-kobalt shadow-kobalt border border-[#2242B8]; }
  .btn-putih { @apply h-10 px-4 rounded-tombol inline-flex items-center gap-2 font-semibold bg-g-putih shadow-putih border border-garis-2 hover:border-[#C8CBD2]; }
  .ubin      { @apply w-[34px] h-[34px] rounded-full grid place-items-center bg-lekuk border border-garis; }
  .kartu     { @apply bg-white rounded-kartu p-5 shadow-kartu; }
  .nav-pil   { @apply h-[38px] px-4 rounded-full inline-flex items-center gap-2 text-tinta-2 hover:bg-lekuk aria-[current=page]:bg-g-tinta aria-[current=page]:text-white aria-[current=page]:shadow-timbul; }
}
@media (prefers-reduced-motion: reduce) { *,*::before,*::after { animation: none !important; transition: none !important; } }
```

Komponen React (`resources/js/Components/`): `AppFrame`, `TopNav`, `AccountMenu`, `BottomNav`, `PageHead`, `HeroStats`, `Card`, `CardHead`, `IconTile`,
`Button` (utama/agen/putih/halus), `IconButton`, `Segmented`, `FilterPills`, `StatusPill`, `Avatar`, `StoreDots`, `DotMatrix`, `BarChart`,
`TaskCard`, `AgentCard`, `Heatmap`, `RestockPanel`, `DataTable`, `AgentSteps`, `StepBudget`, `FindingsPanel`, `Receipt`, `ApprovalDock`, `Stepper`, `NotaScan`, `RejectDialog`, `Toast`.
Ikon `lucide-react`. Adegan 3D: `npm i three@0.188`, dipisah ke chunk sendiri (`React.lazy(() => import('./AgentIsland'))`) supaya halaman lain tidak ikut memuatnya. Polling langkah agen: `router.reload({ only: ['steps'] })` tiap 2 detik selama `running`, berhenti di `waiting_approval`, `done`, atau `failed`.

---

## 13. Standar mutu layar baru

- [ ] Hanya tinta, abu, kobalt, dan merah untuk peringatan
- [ ] Maksimal satu kartu kobalt dan satu tombol utama
- [ ] Kartu dalam satu baris sama tinggi, kepala kartu berpola sama
- [ ] Ada keadaan kosong (blok abu + kalimat ajakan), memuat, dan galat
- [ ] Tidak ada `<select>`, `title=`, atau kotak centang bawaan browser; pakai komponen §4.13
- [ ] Tidak ada tombol mati: setiap tombol ikon membuka sesuatu atau punya tooltip
- [ ] Padding bawaan `<button>` direset ke 0 (kalau tidak, isi kotak centang dan tombol ikon bergeser ±3,5px dari tengah)
- [ ] Judul memakai `text-wrap: balance` dan tidak menyisakan satu kata di baris terakhir
- [ ] Agen tampil sebagai maskot agen §4.15
- [ ] Tidak ada gulir horizontal di 390, 768, 1280, 1440
- [ ] Status punya ikon/titik + teks
- [ ] Navigasi keyboard berjalan dan fokusnya terlihat
- [ ] Muat di 1280×720 untuk layar 7, 9, dan 10

---

## 14. Celah yang diketahui

- Logo final (25 Des 2026): huruf T putih di lencana **bulat** hitam timbul, lengan kiri terpisah sayatan miring, batang menyapu ke kiri bawah (opsi 11). Bentuk di `resources/js/lib/logo.js`,
  file sumber di `docs/design/logo/`. `sampel.html` masih memakai tanda lama (tiga batang di ubin).
- Sorot baris di foto asli bergantung pada apakah model mengembalikan koordinat. Jika tidak, sorot hanya di daftar hasil baca.
- Jika survei P9 memilih model persentase, kolom harga setor di nota diganti "harga jual × (1 − persen toko)".
- Ikon Lucide dimuat dari CDN. Jika gagal dimuat, halaman tetap jalan tanpa ikon. Di aplikasi pakai `lucide-react` agar tidak bergantung jaringan.
- Layar 6.6, 6.8, 6.13, 6.14 sampai 6.18 dan Pengaturan tidak ada di sampel; di React dibangun dari komponen §4. Daftar, lupa dan atur ulang kata sandi, dan verifikasi email memakai gaya layar masuk; hanya konfirmasi kata sandi (`ConfirmPassword.jsx`) yang masih tampilan bawaan Breeze.
- Adegan 3D (pulau agen §6.9, meja packing §6.12) di React: `resources/js/lib/tiga/mesin.js` adalah port langsung dari sampel, satu renderer dan satu canvas yang dipindah antar halaman, dimuat lewat `import()` (chunk `mesin`, ±600 KB). Jika mesin tidak siap dalam 3,5 detik atau WebGL tidak ada, halaman memakai tampilan 2D.
- Aturan yang belum diatur PRD: kiriman yang sudah **dikirim tidak bisa diubah atau dihapus** (jumlahnya dasar stok dan tagihan). Koreksi memakai kiriman baru atau fitur koreksi yang perlu diputuskan.
- Komponen §4.13 di sampel adalah port tanpa React. Saat membangun versi React, salin sumber aslinya lewat MCP Arc/BeUI dan sesuaikan ke Tailwind 3 (atau naikkan ke Tailwind 4 lebih dulu).
- Ikon `motorbike` belum ada di Lucide 0.469 yang dipakai sampel; sampel memakai SVG sendiri bergaya Lucide (garis 2, ujung bulat). Di aplikasi, pakai `Bike` atau ikon kustom yang sama.
- Meja packing tidak menampilkan rute antar. Urutan dan rute di peta masuk Fase 3 PRD; jangan menulis km, perkiraan waktu, atau "rute tercepat" sebelum datanya ada.
- Aturan usulan kiriman (§4.8b) masih aturan sederhana untuk demo; `hitung_rekomendasi` di backend yang menentukan angka finalnya.
- Beranda React (Fase 1): klik titik toko bermasalah di kartu Laporan sisa menggulir ke kartu tugasnya di Perlu tindakan dan memfokuskan tombolnya, bukan langsung membuka foto atau WA seperti §4.3a. Arahkan ke titik dan arahkan ke kartu tugas saling menyorot. Pill tren turun berwarna abu-abu (bukan kobalt), dan toast untuk layar yang belum ada memakai ikon info. Perlu diputuskan apakah perilaku ini jadi standar.

## Riwayat versi

- v3.11: navigasi pindah ke **sidebar** di kiri (§5, kembali dari v3.1): tiga kelompok (kerja, Data, Lainnya), pil akun di kanan atas, bisa dilipat jadi ikon (Ctrl B, mulai 1360; selalu ikon di 1100–1359); data usaha (harga modal, pemilik dan tipe toko, titipan awal, umur piutang; §6.2–6.4, §6.11).
- v3.10: halaman **Tagihan** dirombak jadi **kaleng tagihan 3D** (§4.17, §6.11): kaleng kerupuk kaca di meja warung, satu bungkus per toko setinggi rupiahnya, bungkus jatuh lewat mulut kaleng saat ditandai lunas, tutup terpasang saat lunas semua; lembar "Ingatkan yang telat"; urutan HP ringkasan → daftar → kaleng.
- v3.9: layar data **Produk, Toko, Kiriman** (§6.3–6.5) dibangun di React untuk produksi: tabel §4.6, lembar samping 440 (HP: lembar bawah), keadaan kosong, galat di kolom, gagal simpan dengan "Coba lagi", dan penjaga isian yang belum disimpan. Ciri tiap layar: penggaris masa simpan + batang untung toko (Produk), peta sebaran toko dari koordinat (Toko), surat jalan yang terisi sambil mengisi (Kiriman). Navigasi "Kiriman" kini membuka catatan kiriman §6.5; Kiriman berikutnya §6.12 menyusul sebagai halaman turunannya.
- v3.8: halaman Kiriman mendapat **meja packing 3D** (§4.19, §6.12): dapur Naffy dengan satu peti per toko yang isinya mengikuti jumlah Januari dan ikut berubah saat Ibu menekan + atau −. "Jadikan draf" menutup peti lalu memuatnya ke motor. Ikon kiriman diganti **motor** (`motorbike`, bukan truk).
- v3.7: toko di mana pun ditandai **ikon warung**, bukan singkatan nama. Panggung Agen jadi **pulau titipan 3D** (three.js, §4.18, §6.9): hanya 15 warung di pulau kecil, maskot berkeliling, cadangan 2D tetap ada. Tur dibuat rata 1,5 dtk per toko dengan gelembung yang terikat ke tokonya, panel di tengah vertikal dengan tinggi tetap, dan kualitas yang turun bertahap di perangkat lemah.
- v3.6: halaman **Tagihan** dengan **toples takar** (§4.17, §6.11), Tagihan masuk navigasi atas, angka "Belum dibayar" di Beranda, tugas telat, dan notifikasi diambil dari data tagihan.
- v3.5: **maskot agen** sebagai ikon AI Takar (§4.15), halaman Agen jadi "panggung" (§6.9), Persetujuan jadi "meja nota" dengan stempel (§6.10), contoh keadaan memuat dan galat bisa dilihat di sampel (§4.16).
- v3.4: **hibrida dengan Arc** (komponen, perilaku, dan aturan susun halaman dari Arc; ciri visual Takar tetap, lihat §4.14), Kiriman berikutnya dirombak jadi daftar perubahan.
- v3.3: arsiran dikurangi, elemen bawaan browser diganti komponen gaya Arc/BeUI (§4.13), Persetujuan dan Agen dirapikan.
- v3.2: Arah "clean": tata letak seperti referensi 2, 7, 9 (navigasi pil di atas, sapaan besar dengan angka utama di sebelahnya, kartu putih polos di latar abu muda), dengan detail komponen dari referensi 8 (tombol hitam timbul).
