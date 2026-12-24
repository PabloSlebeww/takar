# EcoQuest — Design System & Style Spec

> **Status:** v1.4 (29 Nov 2026). Belum diterapkan ke kode.
> - v2.2: notifikasi balasan aspirasi + "Pesan saya" (DS-27).
> - v2.1: Info penting dengan durasi, hentikan, hapus, riwayat (DS-25); editor baris di Kontak & situs (DS-26).
> - v2.0: card putih berurutan digabung (DS-23), notifikasi darurat Web Push (DS-24).
> - v1.9: darurat & peringatan dini, laporan dengan foto + titik lokasi, tanya jawab baru, belanja "dari setiap Rp100", asisten Tanya Desa (DS-22).
> - v1.8: info penting, unduh data CSV, dana desa (APBDes), teks besar, QR website, aplikasi (PWA) (DS-21).
> - v1.7: agenda desa, direktori UMKM, aspirasi warga (DS-20).
> - v1.6: peta desa, cuaca, Desa dalam angka, pencarian situs (DS-19).
> - v1.5: motion hidup (angka menghitung naik, batang tumbuh, reveal grup), Gambaran umum Profil baru, Statistik admin berbasis kartu (DS-16).
> - v1.4: peta halaman admin (§5.8) dan editor jadwal layanan untuk E6 (§5.9, DS-13).
> - v1.3: ringkasan aturan inti di atas, tema terang saja (DS-12).
> - v1.2: momen eksploratif E1–E7 dan anggaran kejutan (§7.6).
> - v1.1: revisi dari pratinjau visual (ritme panel, momen tumpang, label per kelompok, scrim hero, kata ulang di judul).
>
> **Pratinjau visual:** https://claude.ai/artifact/XoueDD9mUYnWgPGoiM8jby
> **Otoritas:** dokumen ini adalah SATU-SATUNYA acuan visual (PRD Addendum A6, `CLAUDE.md`).
> **Aturan untuk agent/skill:** ikuti angka di sini persis. Kalau sesuatu tidak tertulis, **jangan
> mengarang**: pakai komponen terdekat yang sudah ada di dokumen ini, lalu laporkan celahnya ke user.
>
> **Referensi gaya:**
> - **Komponen & admin:** Brickwise (landing real-estate), D.CC (dashboard order restoran).
> - **Layout publik (foto-dulu, bento eksploratif):** Agrone (drone pertanian), Aeline (lingkungan),
>   Vespa Matic, Sunrock (energi surya), laporan agrikultur "54,7", Mountain Harder Kulm (dashboard
>   trail), CUBO (bento agensi), hero kanopi pohon.

---

## Aturan inti (baca ini dulu)

Kalau hanya sempat membaca satu bagian, baca ini. Detail dan angka pastinya ada di bagian yang dirujuk.

1. **Tema terang saja.** Tidak ada mode gelap, tidak ada `prefers-color-scheme: dark`, tidak ada tombol ganti tema (DS-12).
2. **Satu font: Geist** (400/500/600). Judul berbobot 500, bukan bold. Tidak ada serif (§2.2).
3. **Netral + satu aksen hijau daun `#1F7A4D`**, hanya untuk sinyal kecil. **Tombol primer selalu hitam** dan berbentuk pil (§2.1, §3.1).
4. **Foto dulu.** Situs publik adalah panggung foto dokumentasi dalam bento yang bervariasi, bukan grid kartu seragam (§1, §7.3–7.4, §8).
5. **Kartu secukupnya (DS-32, menggantikan "panel bertumpuk").** Section duduk langsung di kanvas, dipisah ruang kosong dan kepala section, **bukan** dibungkus panel putih. Kartu hanya untuk item berulang, form, hasil/status, grafik, dan ubin bento. **Tidak ada kartu di dalam kartu** (§3.12, §7.1).
6. **Data secukupnya (DS-32).** Satu section menjawab satu pertanyaan warga. Beranda maksimal 4 angka; data lengkap tinggal di Profil (§3.12).
7. **Anggaran kejutan:** per halaman tepat 1 momen besar dan maksimal 2 momen kecil. Navbar, menu, kontak, form, dan isi artikel tanpa efek (§7.6).
8. **Teks di atas foto selalu di atas scrim atau kaca**, kontras ≥ 4,5:1 (§4.5, §10).
9. **Konten contoh diberi tahu sekali saja:** satu pemberitahuan demo di footer (DS-14), tanpa label "Data contoh" / "Foto ilustrasi" di ubin atau foto. Rating, avatar, logo partner, dan newsletter dari referensi tetap dilarang (§11).
10. **Semua animasi** hanya `transform`/`opacity`/`clip-path`/`background-position`, dan mati saat `prefers-reduced-motion` (§2.8).
11. **Tidak tertulis = jangan mengarang.** Pakai komponen terdekat di dokumen ini, lalu laporkan celahnya ke user.

---

## 0. Cara membaca dokumen ini

| Bagian | Isi |
|---|---|
| §1 | Karakter, apa yang boleh dan tidak |
| §2 | Token (warna, tipe, radius, spasi, elevasi, z-index, ikon, motion) |
| §3 | Komponen dasar (tombol, form, pil, tab, kartu, dsb.) |
| §4 | Komponen situs publik (navbar, wordmark, footer, menu mobile, komponen di atas foto) |
| §5 | Komponen admin (layout, sidebar, tabel, form, login) + peta halaman admin & editor jadwal (§5.8–5.9) |
| §6 | Overlay (dialog, toast, lightbox) & state (kosong, memuat, error) |
| §7 | Layout: panel, bento, resep section, peta halaman |
| §8 | Fotografi |
| §9 | Tulisan & microcopy |
| §10 | Aksesibilitas |
| §11 | Larangan meniru elemen referensi |
| §12 | Keputusan |
| §13 | Implementasi |

Satuan: px. Breakpoint: `mobile < 768`, `tablet 768–1023`, `desktop ≥ 1024`. Bila satu nilai
saja yang ditulis, nilai itu berlaku untuk semua ukuran layar.

---

## 1. Karakter

Dua lapis yang sengaja dibedakan:

1. **Panggung (situs publik): foto dokumentasi + bento eksploratif.** Foto desa adalah isi utama.
   Tiap section punya komposisi berbeda: ubin beragam ukuran, kartu mengambang di atas foto, sesekali
   angka raksasa. Tujuannya: pengunjung berhenti menggulir karena layout-nya tidak biasa.
2. **Perangkat (navbar, tombol, form, kartu, admin): tenang, netral, presisi.** Hitam-abu-putih,
   bentuk pil, garis hairline. Lapisan ini yang membuat panggung yang ramai tetap rapi.

Kata kunci: **foto dulu · bento bervariasi · section lega tanpa bingkai · kartu secukupnya · pil · hairline.**

| Lakukan | Jangan |
|---|---|
| Foto dokumentasi besar, ubin bento beragam ukuran | Grid kartu seragam 3 kolom berulang di setiap section |
| Kartu putih / kaca mengambang di atas foto | Teks langsung di atas foto tanpa scrim atau kaca |
| Section sebagai panel putih membulat bertumpuk di atas kanvas abu | Latar krem/linen, tekstur, gradien dekoratif (scrim foto boleh) |
| Warna solid **hanya** di: ubin tint bento (§2.1 warna ubin), menu aktif sidebar admin, tombol primer (hitam) | Latar section penuh berwarna, tombol hijau, teks berwarna-warni |
| Aksen hijau daun hanya untuk sinyal kecil (§2.1 aturan aksen) | Aksen dipakai sebagai dekorasi atau latar luas |
| Tombol bentuk pil | Tombol kotak / radius kecil |
| Border 1px tipis, bayangan nyaris tak terlihat | Bayangan tebal, drop-shadow gelap |
| Judul besar bobot 500, tracking rapat | Judul bold 700+, serif, huruf miring |
| Ikon garis 1.5px (Lucide) | Ikon isi tebal, emoji sebagai ikon |

---

## 2. Token

### 2.1 Warna

```css
/* Netral */
--color-canvas:      #F4F4F5;  /* latar di luar panel */
--color-surface:     #FFFFFF;  /* panel, kartu, navbar, input */
--color-subtle:      #FAFAFA;  /* hover baris, skeleton, ubin bento putih-kedua */
--color-line:        #ECECEE;  /* border kartu, divider hairline */
--color-line-strong: #DEDEE1;  /* border input, tombol sekunder */
--color-line-hover:  #C9C9CE;  /* border saat hover */

--color-ink:         #111113;  /* teks utama, tombol primer */
--color-ink-hover:   #27272A;  /* hover tombol primer */
--color-ink-2:       #3F3F46;  /* teks paragraf */
--color-muted:       #71717A;  /* label, meta, placeholder (kontras 4.9:1 di putih) */
--color-faint:       #A1A1AA;  /* HANYA hint non-esensial (⌘K, penghitung). Bukan teks isi */

/* Aksen: hijau daun */
--color-accent:       #1F7A4D;  /* kontras 5.3:1 di putih */
--color-accent-hover: #186340;
--color-accent-soft:  #E8F3EC;
--color-accent-ink:   #FFFFFF;

/* Warna ubin: HANYA untuk ubin tint bento (§7.4), bukan tombol, teks, atau latar section */
--color-forest:   #1E3A2B;  /* ubin gelap; teks putih */
--color-forest-2: #2B4F3B;  /* hover ubin gelap */
--color-lime:     #D9F07A;  /* ubin sorotan; teks --color-forest */
--color-sage:     #E7EEE5;  /* ubin lembut; teks ink */

/* Status: pil latar pucat + teks berwarna */
--status-published-bg: #ECFDF3;  --status-published-fg: #15803D;  /* Terbit */
--status-draft-bg:     #F4F4F5;  --status-draft-fg:     #52525B;  /* Draf */
--status-archived-bg:  #FFF7ED;  --status-archived-fg:  #C2410C;  /* Arsip */
--status-info-bg:      #EFF6FF;  --status-info-fg:      #1D4ED8;
--status-danger-bg:    #FEF2F2;  --status-danger-fg:    #B91C1C;
--status-sample-bg:    #FEFCE8;  --status-sample-fg:    #A16207;  /* "Data contoh" / "Foto ilustrasi" */

/* Di atas foto */
--on-photo:        #FFFFFF;
--on-photo-muted:  rgb(255 255 255 / 0.80);
--scrim-bottom:    linear-gradient(180deg, rgb(0 0 0 / 0) 40%, rgb(0 0 0 / 0.60) 100%);
--scrim-full:      rgb(10 20 14 / 0.38);     /* HANYA untuk foto kecil di balik tombol (lembar komponen), bukan hero */
--scrim-hero:      linear-gradient(90deg, rgb(8 16 11 / 0.62) 0%, rgb(8 16 11 / 0.30) 42%, rgb(8 16 11 / 0) 68%),
                   linear-gradient(0deg, rgb(8 16 11 / 0.45) 0%, rgb(8 16 11 / 0) 45%);  /* desktop/tablet: gelap di sisi teks + dasar */
--scrim-hero-mobile: linear-gradient(0deg, rgb(8 16 11 / 0.72) 0%, rgb(8 16 11 / 0.35) 55%, rgb(8 16 11 / 0.10) 100%);
--glass-bg:        rgb(255 255 255 / 0.16);
--glass-bg-strong: rgb(255 255 255 / 0.24);  /* hover kaca */
--glass-line:      rgb(255 255 255 / 0.32);
--glass-blur:      16px;
--glass-fallback:  rgb(20 30 24 / 0.62);     /* bila backdrop-filter tidak didukung */
--overlay:         rgb(17 17 19 / 0.40);     /* latar dialog */
--overlay-dark:    rgb(10 12 11 / 0.94);     /* latar lightbox */
```

**Aturan aksen (`--color-accent`)**, hanya untuk:
1. item navigasi aktif (garis bawah navbar publik, latar menu aktif sidebar admin);
2. eyebrow teks section (§3.10);
3. sorotan kata di judul (§2.2), maks 1 per section;
4. link teks di paragraf;
5. ring fokus;
6. ikon di dalam lingkaran putih pada kartu foto.

**Tombol primer selalu hitam (`--color-ink`), tidak pernah hijau.**

**Aturan ubin tint:** per section maks **1 ubin lime** dan **1 ubin forest**. Sage boleh lebih dari satu.

### 2.2 Tipografi

- **Font:** `Geist` (Google Fonts, `wght@400;500;600`, `display=swap`), fallback
  `ui-sans-serif, system-ui, sans-serif`. Satu keluarga saja, tanpa font kedua.
- Angka (statistik, tabel, tanggal di tabel): `font-variant-numeric: tabular-nums;`
- `text-wrap: balance` untuk judul, `text-wrap: pretty` untuk paragraf.
- **Kata ulang di judul tidak boleh pecah di tanda hubung.** Semua judul (`display`, `h1`, `h2`, `h3`)
  mengganti tanda hubung di antara huruf ("tangan-tangan", "kupu-kupu") dengan tanda hubung tak-putus
  U+2011 (`&#8209;`). Di Blade, gunakan helper `nb()` pada setiap judul yang berasal dari database.
  Judul juga diberi `hyphens: manual`.

| Token | Desktop | Tablet | Mobile | Bobot | Tracking | Pakai untuk |
|---|---|---|---|---|---|---|
| `mega` | 160/144 | 112/104 | 80/76 | 400 | -0.05em | Satu angka raksasa di atas foto (resep H3). Maks 1 per halaman |
| `display` | 64/64 | 52/54 | 40/44 | 500 | -0.035em | Judul hero |
| `h1` | 44/48 | 36/40 | 30/34 | 500 | -0.03em | Judul section |
| `h2` | 28/34 | 26/32 | 24/30 | 500 | -0.02em | Judul halaman admin, sub-section |
| `h3` | 20/28 | 20/28 | 18/26 | 500 | -0.01em | Judul kartu |
| `stat` | 44/48 | 40/44 | 36/40 | 400 | -0.03em | Angka di ubin statistik publik |
| `stat-admin` | 40/44 | 40/44 | 32/36 | 600 | -0.03em | Angka kartu ringkasan admin |
| `body-lg` | 18/28 | 18/28 | 17/26 | 400 | 0 | Subjudul hero, isi artikel |
| `body` | 16/26 | 16/26 | 16/26 | 400 | 0 | Paragraf |
| `body-sm` | 14/22 | 14/22 | 14/22 | 400 | 0 | Isi kartu, deskripsi |
| `label` | 14/20 | 14/20 | 14/20 | 500 | 0 | Tombol md/lg, tab, label form |
| `label-sm` | 13/18 | 13/18 | 13/18 | 500 | 0 | Tombol sm, menu navbar |
| `caption` | 12/16 | 12/16 | 12/16 | 400 | 0 | Meta (tanggal, sumber), pil |
| `overline` | 11/14 | 11/14 | 11/14 | 500 | 0.08em UPPERCASE | Label statistik, label ubin info |

Notasi `64/64` = ukuran/line-height.

**Sorotan kata di judul** (gaya Aeline "Save **Nature**,"): bungkus 1–3 kata dengan
`<span class="hl">` → warna `--color-accent`, bobot dan gaya sama (tidak miring, tidak tebal). Maks 1
per section. Jangan dipakai di judul di atas foto.

### 2.3 Radius

| Token | Nilai | Pakai untuk |
|---|---|---|
| `--radius-xs` | 8 | Tombol paginasi, kotak `kbd`, thumbnail tabel |
| `--radius-sm` | 12 | Input, textarea, select, item sidebar, gambar inset di kartu admin |
| `--radius-md` | 16 | Gambar inset di kartu artikel publik, kartu kecil admin |
| `--radius-lg` | 20 | Kartu, ubin bento, kartu mengambang, toast |
| `--radius-xl` | 24 | Dialog, panel di mobile, lightbox image |
| `--radius-2xl` | 32 | Panel section di tablet/desktop, panel admin |
| `--radius-pill` | 999 | Tombol, tab, search, pil status, chip |

**Aturan radius bersarang:** radius dalam = radius luar − padding. Contoh: kartu 20 dengan padding 8
→ gambar inset 12 (pakai `--radius-sm`).

### 2.4 Spasi

Skala (basis 4): `4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 56 · 64 · 96 · 128`.

| Konteks | Desktop | Tablet | Mobile |
|---|---|---|---|
| Margin kanvas → panel | 16 | 16 | 8 |
| Jarak antar panel | 12 | 12 | 8 |
| Padding panel section (atas-bawah / kiri-kanan) | 64 / 56 | 48 / 32 | 40 / 20 |
| Gap grid bento | 16 | 12 | 12 |
| Padding kartu publik | 24 | 24 | 20 |
| Padding kartu admin | 20 | 20 | 16 |
| Jarak judul section → konten | 40 | 32 | 24 |

- Lebar maksimum panel: **1440**, ditengahkan. Lebar konten di dalam panel: **1200**.
- Lebar teks paragraf: maks **68ch**. Subjudul hero: maks **44ch**.

### 2.5 Elevasi

```css
--shadow-0: none;
--shadow-1: 0 1px 2px rgb(17 17 19 / 0.04);
--shadow-2: 0 8px 24px -8px rgb(17 17 19 / 0.12);
--shadow-3: 0 24px 48px -12px rgb(17 17 19 / 0.20);
--shadow-accent: 0 6px 16px -6px rgb(31 122 77 / 0.45);  /* menu aktif sidebar */
```

| Elemen | Elevasi |
|---|---|
| Panel section, kartu biasa, ubin bento | border 1px `--color-line` + `shadow-0` |
| Navbar ringkas (setelah scroll), kartu ringkasan admin | `shadow-1` |
| Kartu mengambang di atas foto, dropdown, search bar hero | `shadow-2` |
| Dialog, toast, lightbox | `shadow-3` |

### 2.6 Z-index

`navbar 50 · drawer/menu mobile 60 · dialog 70 · toast 80 · lightbox 90 · skip-link 100`

### 2.7 Ikon

- Set: **Lucide**, SVG inline lewat komponen Blade `<x-icon name="…" />`, `stroke-width="1.5"`,
  `fill="none"`, warna `currentColor`.
- Ukuran: **16** (dalam tombol sm/md, meta), **20** (sidebar, tombol ikon, item info),
  **24** (lingkaran ikon kartu, empty state).
- Ikon dekoratif: `aria-hidden="true"`. Tombol ikon saja: wajib `aria-label`.
- Ikon brand media sosial: **Simple Icons** (CC0) SVG inline monokrom, 18px.

**Peta ikon (wajib, jangan pilih ikon lain):**

| Konsep | Ikon Lucide | Konsep | Ikon Lucide |
|---|---|---|---|
| A Geografi | `mountain` | H Ekonomi | `coins` |
| B Pemerintahan | `landmark` | I Infrastruktur | `route` |
| C Kependudukan | `users` | J Budaya & kesenian | `drama` |
| D Agama | `heart-handshake` | K Wisata | `trees` |
| E Pendidikan | `graduation-cap` | L Organisasi | `handshake` |
| F Kesehatan | `heart-pulse` | M UMKM | `store` |
| G Pertanian | `wheat` | Tanggal | `calendar` |
| Waktu/jam | `clock` | Lokasi/alamat | `map-pin` |
| Telepon | `phone` | Email | `mail` |
| Cari | `search` | Menu | `menu` |
| Tutup | `x` | Lanjut (tombol) | `chevron-right` |
| Panah link | `arrow-right` | Panah keluar/eksternal | `arrow-up-right` |
| Sebelumnya/berikutnya | `arrow-left` / `arrow-right` | Dropdown | `chevron-down` |
| Unggah | `upload` | Gambar/galeri | `images` |
| Edit | `pencil` | Hapus | `trash-2` |
| Lihat di situs | `external-link` | Sukses | `circle-check` |
| Error/peringatan | `circle-alert` | Info | `info` |
| Dasbor | `layout-dashboard` | Artikel | `newspaper` |
| Statistik | `chart-column` | Profil desa | `file-text` |
| Kontak & situs | `settings` | Keluar | `log-out` |
| Mark wordmark | logo M-Warga (`<x-logo>`) | Opsi lainnya | `ellipsis-vertical` |
| Tambah ke Layar Utama (iPhone, DS-30) | `square-plus` | Pasang aplikasi (Android, DS-30) | `smartphone` |
| Bank sampah | `recycle` | | |

### 2.8 Motion

| Token | Nilai |
|---|---|
| `--ease` | `cubic-bezier(0.2, 0, 0, 1)` |
| `--dur-fast` | 120ms: hover warna/border |
| `--dur-base` | 200ms: buka/tutup dropdown, menu, dialog |
| `--dur-slow` | 320ms: masuk ubin |

| Interaksi | Perilaku persis |
|---|---|
| Hover tombol | ganti warna latar, `--dur-fast` |
| Tekan tombol | `transform: scale(0.98)` |
| Hover kartu publik | border → `--color-line-hover`; gambar di dalamnya `scale(1.03)` 320ms (overflow hidden). Kartu tidak bergeser atau terangkat |
| Hover ubin foto | gambar `scale(1.04)` 320ms; tombol panah bulat muncul (opacity 0→1) |
| Panah di link "Selengkapnya →" | `translateX(2px)` saat hover |
| Masuk ubin bento | berlaku untuk anak langsung `.bento`, `.strip`, `.b3__tiles`, `.b5`, `.articles-grid`, `.services`, `.faq`, `.cat-grid`, `.ov-facts`, `.ov-notes`, `.sc-grid` + blok tunggal `.head`, `.ov-media`. Elemen yang sudah terlihat saat halaman dibuka **tidak** dianimasikan; elemen yang terlewati scroll cepat langsung tampil. Sekali saat masuk viewport (IntersectionObserver, threshold 0.15): `opacity 0→1`, `translateY(12px→0)`, `--dur-slow`, stagger 60ms per ubin, maks 6 ubin di-stagger |
| Angka menghitung naik | `.stat`, `.mega`, `.stat-admin`, `[data-countup]` berformat angka Indonesia (`6.200`, `5,8`): 0 → nilai, 700–1400ms ease-out kubik, sekali saat 60% terlihat. Teks bukan angka dan pratinjau form (`[data-out]`) tidak disentuh. HTML selalu berisi nilai akhir. |
| Batang/meter tumbuh | `.bars` dan `.meter`: lebar 0 → nilai, 900ms `--ease`, sekali saat terlihat (termasuk saat ubin E4 dibuka) |
| Foto hero | saat load: `scale(1.04→1)` 1200ms `--ease` |
| Dialog | overlay fade 200ms; kotak `opacity 0→1` + `translateY(8px→0)` 200ms |
| Menu mobile | panel `translateY(-8px→0)` + fade 200ms |
| Toast | masuk dari bawah `translateY(16px→0)` + fade 200ms; keluar fade 160ms |

`prefers-reduced-motion: reduce` → semua transform/animasi di atas mati, hanya perubahan warna/opacity instan.

---

## 3. Komponen dasar

### 3.1 Tombol (selalu bentuk pil)

| Ukuran | Tinggi | Padding-x | Teks | Ikon | Gap |
|---|---|---|---|---|---|
| `sm` | 32 | 14 | `label-sm` | 16 | 6 |
| `md` (default) | 40 | 18 | `label` | 16 | 8 |
| `lg` | 48 | 24 | `label` | 16 | 8 |

| Varian | Default | Hover | Pakai untuk |
|---|---|---|---|
| `primary` | bg `ink`, teks putih | bg `ink-hover` | 1 aksi utama per area |
| `secondary` | bg surface, border 1px `line-strong`, teks ink | bg `subtle`, border `line-hover` | Aksi kedua |
| `ghost` | transparan, teks `ink-2` | bg `subtle` | Aksi tersier, toolbar |
| `danger` | bg surface, border `line-strong`, teks `danger-fg` | bg `danger-bg` | Hapus di toolbar (selalu membuka dialog) |
| `danger-solid` | bg `danger-fg`, teks putih | bg `#991B1B` | **Hanya** tombol konfirmasi di dialog hapus |
| `on-photo` | bg surface, teks ink | bg `#F4F4F5` | Tombol utama di atas foto |
| `glass` | bg `glass-bg`, border `glass-line`, teks putih, blur | bg `glass-bg-strong` | Tombol kedua di atas foto |
| `pill-arrow` | pil putih, teks ink, padding-kiri 20, kanan 4; di ujung kanan lingkaran 32 bg `ink` berisi `arrow-up-right` 16 putih | lingkaran berputar 45° | CTA hero (gaya Sunrock "Let's Talk ↗") |
| `icon` | lingkaran 40 (sm 32, lg 48); varian `primary` / `secondary` / `ghost` / `glass` | sesuai varian | Tombol ikon saja, panah carousel, cari |

- Chevron `›` (`chevron-right` 16) di kanan tombol hanya untuk tombol yang **berpindah halaman**.
- **Disabled:** opacity 0.45, `cursor: not-allowed`, tanpa hover.
- **Loading:** ikon diganti spinner 16 (lingkaran 2px, putar 800ms linear), teks jadi bentuk progresif
  ("Menyimpan…"), `aria-busy="true"`, tombol disabled.
- **Fokus:** `outline: 2px solid var(--color-accent); outline-offset: 2px`. Di atas foto: outline putih.
- **Lebar penuh:** hanya di mobile untuk aksi utama form dan di kartu login.

### 3.2 Input, textarea, select

| Properti | Nilai |
|---|---|
| Tinggi input/select | 44 |
| Radius | `--radius-sm` (12) |
| Padding-x | 14 |
| Font | 16px mobile (mencegah zoom iOS), 14px tablet/desktop |
| Border | 1px `line-strong`; hover `line-hover` |
| Fokus | border `accent` + `box-shadow: 0 0 0 3px var(--color-accent-soft)` |
| Error | border `danger-fg` + `box-shadow: 0 0 0 3px var(--status-danger-bg)` |
| Disabled | bg `subtle`, teks `muted` |
| Placeholder | `muted` |
| Textarea | min-height 160 (isi artikel: 360), `resize: vertical`, padding 12/14 |
| Select | native `<select>`, `appearance: none`, ikon `chevron-down` 16 muted di kanan 14 |

**Struktur field (urutan tetap):**
1. Label `label` ink, margin-bawah 6. Penanda wajib: teks `(wajib)` `caption` muted setelah label, bukan bintang merah.
2. Kontrol.
3. Teks bantu `caption` muted, margin-atas 6.
4. Pesan error menggantikan teks bantu: `caption` `danger-fg` + ikon `circle-alert` 14, terhubung lewat `aria-describedby`.

Jarak antar field: 20. Grup field diberi judul `h3` + divider hairline di atasnya (kecuali grup pertama).

**Checkbox & toggle:**
- Checkbox: kotak 18, radius 5, border `line-strong`; tercentang bg `ink` + centang putih.
- Toggle (untuk boolean seperti `is_public`): 36×20, pil, off bg `line-strong`, on bg `accent`, knob putih 16. Label teks di kanan, wajib ada.

**Unggah foto (dropzone):**
- Kotak tinggi 168, radius `--radius-lg`, border 1.5px dashed `line-strong`, bg `subtle`.
- Isinya di tengah: lingkaran 40 bg surface + ikon `upload` 20, teks `label` "Seret foto ke sini atau **pilih file**" (kata "pilih file" bergaya link), lalu `caption` muted "JPG, PNG, atau WebP · foto besar dikecilkan otomatis" (browser mengecilkan ke 1600 px sebelum diunggah; batas server 2 MB).
- Hover/dragover: border `accent`, bg `accent-soft`.
- Setelah pilih: pratinjau gambar 16:9 radius `--radius-sm` + nama file + ukuran + tombol `ghost sm` "Ganti" dan `danger sm` "Hapus".
- Field **Teks alternatif (alt)** wajib muncul tepat di bawah pratinjau.

### 3.3 Search

- Pil tinggi 44, bg surface, border 1px `line`, padding-kiri 44.
- Ikon `search` 18 muted di kiri 16. Placeholder: "Cari informasi…" (publik) / "Cari judul…" (admin).
- Hint kanan: kotak `kbd` 22 tinggi, radius `--radius-xs`, border `line`, `caption` faint, isi `Ctrl K` (atau `⌘K` bila `navigator.platform` Mac). Disembunyikan di mobile.
- Fokus: seperti input. Tombol bersihkan `x` 16 muncul bila ada isi.
- Perilaku: submit GET `?q=`. Tidak ada hasil instan (tanpa JS fetch).

**Search bar besar (Brickwise, opsional di halaman Informasi):**
- Pil putih tinggi 72, `shadow-2`, padding 8/8/8/24.
- 2–3 kolom dipisah divider vertikal 1px `line` setinggi 32. Tiap kolom: `caption` muted (label) di atas `label` ink (nilai) + `chevron-down` 16.
- Tombol `icon lg primary` (`search`) di ujung kanan.
- Mobile: kolom bertumpuk dalam kartu radius 20, tombol lebar penuh.

### 3.4 Segmented tab / filter

- Wadah: pil, padding 4, bg surface, border 1px `line`.
- Tab: tinggi 36, padding-x 16, `label-sm` `muted`.
  - Aktif: bg `accent-soft`, teks `accent` 500.
  - Hover: teks ink.
- Implementasi: `<a>` dengan `aria-current="page"` bila mengubah URL (filter kategori/status). `role="tablist"` hanya bila konten berganti tanpa navigasi.
- Mobile: scroll horizontal, `scroll-snap`, fade 24px di tepi kanan, scrollbar tersembunyi.

### 3.5 Pil status & badge

| Jenis | Tinggi | Padding-x | Teks | Bentuk |
|---|---|---|---|---|
| Pil status | 24 | 10 | `caption` 500 | pill, latar & teks dari token status |
| Badge angka | 20 | 6 (min-width 20) | 11/500 | pill, bg `ink`, teks putih |

- Pil status **selalu berisi teks**, tanpa titik warna. Label tetap: `Terbit` · `Draf` · `Arsip` · `Data contoh` · `Foto ilustrasi`.

> **Diganti oleh DS-14 (29 Nov 2026):** label per kelompok di bawah ini **tidak dipakai lagi** di situs publik. Yang berlaku: satu pemberitahuan demo di footer (`.demo-notice`, `data-demo-notice`), dimatikan lewat `DEMO_NOTICE=false` setelah data asli masuk. Tabel di bawah hanya berlaku bila suatu saat situs berisi campuran data asli dan contoh.

**Aturan label `Data contoh` & `Foto ilustrasi`: satu label per kelompok.** Label tetap wajib (PRD §5.3), tetapi tidak boleh dipasang di setiap ubin.

| Kondisi | Penempatan label |
|---|---|
| Semua angka/foto dalam satu section adalah contoh/ilustrasi | **Satu** pil di kepala section, di kanan judul (desktop) atau di bawah judul (mobile). Teks: `Data contoh` / `Foto ilustrasi` / `Data contoh · Foto ilustrasi` |
| Kelompok tanpa kepala section (B1 strip angka, hero) | **Satu** pil di bawah kelompok, rata kanan, jarak 12 |
| Section campuran (sebagian asli, sebagian contoh) | Pil hanya di ubin/foto yang contoh |
| Satu item berdiri sendiri (kartu angka kaca di hero, angka H3, halaman detail artikel) | Pil di item itu |
| Lightbox | Selalu sebut "Foto ilustrasi" di caption foto yang bersangkutan |

### 3.6 Chip

| Varian | Tampilan | Pakai |
|---|---|---|
| `chip` | tinggi 28, padding-x 12, pill, bg surface, border `line`, `caption` 500 ink | Filter galeri, tag |
| `chip--active` | bg `ink`, teks putih, tanpa border | Chip filter terpilih |
| `chip--on-photo` | bg `rgb(255 255 255 / 0.92)`, teks ink, tanpa border | Label kategori di pojok foto (12 dari tepi) |
| `chip--glass` | bg `glass-bg`, border `glass-line`, blur, teks putih | Label di atas foto gelap |

### 3.7 Paginasi

- Kiri: `caption` muted "Halaman 1 dari 16".
- Tengah/kanan: tombol kotak 36×36 radius `--radius-xs`, border 1px `line`, `label-sm`.
  - Aktif: bg `subtle`, teks ink 500, `aria-current="page"`.
  - Sebelumnya/berikutnya: ikon `chevron-left`/`chevron-right` dengan `aria-label`.
  - Elipsis "…" tidak bisa diklik.
- Admin saja: select "8 per halaman" (pilihan 8 / 16 / 32) di paling kanan.
- Mobile: hanya sebelumnya, "1 / 16", berikutnya.

### 3.8 Kartu dasar

- bg surface, radius `--radius-lg` (20), border 1px `line`, padding 24 (publik) / 20 (admin).
- Divider di dalam kartu: 1px `line`, melebar penuh sampai tepi padding.
- Kartu yang seluruhnya bisa diklik: satu `<a>` dengan pola stretched-link (`::after` inset 0). Tombol lain di dalamnya diberi `position: relative; z-index: 1`.

### 3.9 Breadcrumb

- `caption` muted, pemisah `/` faint dengan spasi 6, item terakhir ink, tanpa link.
- Contoh: `Informasi / Gotong royong bersih saluran irigasi`. Dipotong elipsis di mobile (maks 1 baris).

### 3.10 Eyebrow & kepala section

**Eyebrow chip** (hero dan kepala section dalam panel; gaya Aeline):
- Pil tinggi 28, padding-x 12, bg `sage`, ikon 14 `accent`, teks `overline` `forest`.
- Contoh: [`sprout`] `DESA MARGA MULYA`.

**Eyebrow teks** (kepala section di dalam bento; gaya Brickwise "– Reason to choose us"):
- `label-sm` `accent`, diawali "– ".
- Contoh: `– Potensi desa`.

Satu section hanya boleh memakai **satu** jenis eyebrow.

**Kepala section** (urutan tetap):
1. eyebrow;
2. judul `h1` (maks 2 baris di desktop);
3. paragraf `body` `ink-2` maks 52ch (opsional);
4. di kanan sejajar judul (desktop): link `label` "Lihat semua →" dan/atau tombol `icon sm secondary` ← → untuk carousel.

Di mobile, elemen kanan pindah ke bawah judul.

### 3.11 Avatar inisial

Lingkaran 40 (sm 32), bg `sage`, teks `label` `forest`, 2 huruf inisial. Hanya untuk akun admin.
**Tidak ada avatar orang di situs publik** (§11).

### 3.12 Aturan kartu & kepadatan data (DS-32)

Kartu adalah alat untuk **memisahkan item yang setara**, bukan hiasan. Sebelum membuat kotak, tanya: *"Apakah ini satu dari beberapa item yang sejenis, atau sesuatu yang harus menonjol sendiri?"* Kalau bukan, jangan dikotakkan.

**Bukan berarti polos.** DS-32 hanya membuang *bungkus*, bukan kualitas. Yang **tetap wajib dipertahankan**:

- **Foto dulu**: hero foto besar, ubin foto jangkar di bento, galeri. Foto justru harus lebih menonjol setelah kotak di sekitarnya hilang.
- **Bento** (maks 1 per halaman) dengan ubin `forest`/`lime`/`sage` sebagai titik fokus.
- **Tipografi besar**: judul Geist 500 dengan kata sorotan (`.hl`), angka besar `stat`.
- **Motion halus** §2.8: angka menghitung, batang tumbuh, reveal saat scroll.
- **Detail rapi**: tombol pil, garis hairline, chip kaca di atas foto, grafik batang/donat, nomor dalam lingkaran, ikon.
- **Struktur pengganti kotak**: setiap kotak yang dihapus diganti ruang lega, garis pemisah 1px, nomor/ikon, atau perbedaan tipografi. Menghapus border lalu membiarkan isinya mengambang tanpa struktur **dilarang**.

Setiap perubahan DS-32 pada halaman yang sudah ada wajib dibandingkan **sebelum/sesudah** di desktop dan HP; bila hasilnya terasa lebih polos atau kehilangan titik fokus, perbaiki dulu sebelum lanjut ke halaman lain.

**Boleh memakai kartu** (`.card`, ubin bento, atau kotak bergaris §3.8):

| Pemakaian | Contoh | Catatan |
|---|---|---|
| Item berulang yang bisa diklik | Artikel, agenda, UMKM, foto galeri, hasil pencarian | Grid atau carousel; seluruh kartu satu tautan |
| Ubin bento | Section bento §7.3 | **Maks 1 bento per halaman**, beranda maks 2 |
| Form | Aspirasi, cek kode, form CMS | Satu kartu membungkus satu form |
| Hasil atau status yang harus menonjol | Saldo tabungan, status aspirasi, info penting | Satu kartu per hasil |
| Grafik / data visual | Donat lahan, batang anggaran | Satu kartu per grafik |

**Dilarang memakai kartu:**

- **Section halaman.** Section publik duduk langsung di kanvas (§7.1), tanpa panel putih.
- **Kepala section, judul, pengantar, paragraf.**
- **Deretan langkah atau cara kerja** (1-2-3). Pakai nomor dalam lingkaran + teks, tanpa kotak.
- **Daftar dan tabel sederhana** (jam layanan, kontak, FAQ, riwayat transaksi, persyaratan). Pakai baris dengan garis pemisah 1px `line`.
- **Kartu di dalam kartu.** Dilarang mutlak. Isi kartu dibedakan dengan garis pemisah, jarak, atau tipografi, bukan kotak lagi. Pengecualian satu-satunya: QR putih di atas foto/ubin (§4.5).
- **Kartu menu** yang mengulang isi navbar atau sidebar.
- **Kartu kategori.** Kategori atau sub-bagian halaman memakai **tab/segmented** (§3.4), di halaman panjang dibuat **sticky** di bawah navbar.

**Kepadatan data:**

1. Satu section menjawab **satu pertanyaan warga** ("Ada kabar apa?", "Kapan setor sampah?"). Kalau tidak bisa ditulis sebagai satu pertanyaan, pecah atau buang.
2. **Beranda maksimal 4 angka.** Angka lain tinggal di Profil → Desa dalam angka.
3. Data yang tidak dipakai warga untuk bertindak atau memutuskan **tidak tampil di beranda**.
4. Setiap section beranda punya **satu jalan keluar** ("Lihat semua →" atau satu tombol), bukan beberapa.
5. Paragraf pengantar maks **2 kalimat**; selebihnya pindah ke halaman detail.

**CMS (admin):**

- Dasbor: **satu baris** ringkasan (maks 4 angka, §5.3) lalu **satu daftar** "Perlu ditindaklanjuti". Tanpa kartu yang mengulang menu sidebar. Detail: DS-43.
- Halaman daftar memakai tabel/list §5.4, bukan grid kartu (kecuali galeri, DS-03).
- Form panjang dibagi dengan **judul grup + garis pemisah** di dalam satu kartu form, bukan banyak kartu bertumpuk.

---

## 4. Komponen situs publik

### 4.1 Wordmark

- **Logo:** lockup persis dari papan identitas (`<x-logo full>`): ikon **M-Warga** + tulisan `margamulya` (Inter Bold, path asli) + ®, **tanpa kotak**. Warna `forest` di latar terang, putih di atas foto. Tinggi 28 (nav, menu, login, error), 26 (nav ringkas, sidebar admin), 30 (footer). Ikon saja (`<x-logo>`) dipakai di chip eyebrow hero dan favicon. Wordmark raksasa E7 di footer rata tengah.
- **Teks:** "Marga Mulya", 17/500, tracking -0.02em, ink, jarak dari mark 10.
- **Varian di atas foto:** mark bg putih + ikon `forest`; teks putih.
- **Favicon:** mark yang sama (SVG).
- Ini **bukan logo resmi desa**. Jangan diberi label "logo resmi". Bila desa memberi logo resmi berizin, logo itu menggantikan mark (tinggi 32), teks tetap.

### 4.2 Navbar

Ada dua varian. Halaman dengan hero foto (resep H1/H3) memakai `overlay`; halaman lain memakai `bar`.

**Navbar `bar`** (Brickwise), di dalam panel pertama:

| Properti | Nilai |
|---|---|
| Tinggi | 72 |
| Kiri | wordmark |
| Tengah | menu 5 item, gap 32, `label-sm` `muted`; hover ink; aktif ink + garis bawah 2px ink menempel di tepi bawah navbar, selebar teks |
| Kanan | tombol `primary sm` "Hubungi desa" + `chevron-right` |
| Bawah | divider 1px `line` selebar panel |

**Navbar `overlay`** (Sunrock + Agrone), melayang di atas foto hero dengan jarak 16 dari tepi panel:

| Properti | Nilai |
|---|---|
| Kiri | wordmark varian foto |
| Tengah | grup pil kaca (bg `glass-bg`, border `glass-line`, blur, padding 4). Item tinggi 36, padding-x 16, `label-sm` putih. Aktif: bg putih, teks ink. Hover: bg `glass-bg-strong` |
| Kanan | tombol `on-photo sm` "Hubungi desa" |

**Saat scroll > 80px (kedua varian):** navbar berubah jadi pil ringkas yang fixed di atas.
- Posisi: jarak 12 dari atas, lebar maks 1200, ditengahkan.
- Tampilan: tinggi 56, bg `rgb(255 255 255 / 0.88)`, `backdrop-filter: blur(12px)`, border `line`, `shadow-1`.
- Isi: wordmark normal, menu `label-sm` ink-2 dengan aktif = pil `accent-soft` teks `accent`.
- Transisi 200ms.

**Item menu (urutan tetap):** Beranda · Profil desa · Informasi · Galeri · Kontak.

**Mobile/tablet < 1024:** menu tengah disembunyikan, diganti tombol `icon` (`menu`):
- varian `glass` di atas foto;
- varian `secondary` di navbar `bar`.

Tombol "Hubungi desa" juga disembunyikan; ia muncul di dalam menu mobile.

### 4.3 Menu mobile

- Dibuka oleh tombol `menu`. `aria-expanded`, `aria-controls`.
- Panel: fixed di atas, inset 8, bg surface, radius `--radius-xl`, `shadow-3`, padding 20, z-index 60. Latar belakang halaman: `--overlay`.
- Baris atas: wordmark + tombol `icon secondary` `x` ("Tutup menu").
- Daftar menu: tiap item tinggi 56, teks `h2` (24/30 mobile) ink, ikon `arrow-up-right` 20 muted di kanan, divider `line` antar item. Item aktif: teks `accent` + teks kecil `caption` "Halaman ini" di bawahnya.
- Bawah: tombol `primary lg` lebar penuh "Hubungi desa", lalu `caption` muted telepon & jam layanan dari pengaturan (hanya bila ada isinya).
- Perilaku:
  - fokus terkunci di panel;
  - `Esc` dan klik overlay menutup;
  - scroll body dikunci;
  - fokus kembali ke tombol pemicu setelah ditutup.

### 4.4 Footer (gaya Aeline)

Footer adalah panel terakhir: bg surface, radius panel, padding 56/56 (mobile 40/20).

**Baris atas** (desktop grid 12 kolom):

| Kolom | Isi |
|---|---|
| 1–4 | wordmark; di bawahnya 1 kalimat `body-sm` muted maks 36ch (contoh: "Informasi resmi, kegiatan, dan potensi Desa Marga Mulya, diperbarui oleh pemerintah desa.") |
| 5–6 | **Jelajahi**: 5 link menu |
| 7–9 | **Kontak**: alamat, telepon, email (dari `site_settings`), masing-masing dengan ikon 16 muted |
| 10–12 | **Jam layanan** (teks dari pengaturan); di bawahnya **Ikuti**: ikon sosial dalam lingkaran 36 border `line`, hanya untuk URL sosial yang terisi |

- Judul kolom: `label` ink, margin-bawah 16. Link: `body-sm` `muted`, hover ink, jarak antar link 10.

**Baris bawah:** divider `line`, padding-atas 24. Kiri: `caption` muted "© 2026 Desa Marga Mulya". Kanan:
link `caption` muted "Kredit foto" (ke `/kredit`) dan "Masuk admin", jarak antar link 16.

**Kolom kosong:** bila pengaturan kosong, kolom itu disembunyikan. Jangan pakai teks pengganti seperti "-".

**Mobile:** satu kolom dengan urutan wordmark → Kontak → Jam layanan → Jelajahi (2 kolom link) → Ikuti → baris bawah bertumpuk.

### 4.5 Komponen di atas foto

| Komponen | Spesifikasi persis | Referensi |
|---|---|---|
| **Kartu mengambang solid** | lebar 280; bg surface; radius 20; `shadow-2`; padding 8. Isi baris: thumbnail 64×64 radius 12 + teks (padding-kanan 8): `label` ink (2 baris maks) + `caption` muted (tanggal/1 baris). Bisa diklik (stretched-link) | Aeline (Reforestation…) |
| **Kartu kaca** | lebar 360 (mobile: penuh); bg `glass-bg`; border `glass-line`; blur 16; radius 20; padding 24. Isi: kotak ikon 32 radius 8 bg putih + ikon 16 `accent`; judul `h3` putih margin-atas 16; `body-sm` `on-photo-muted` maks 3 baris | Sunrock |
| **Kartu angka kaca** | seperti kartu kaca, isinya angka `stat` putih + `caption` `on-photo-muted` + pil `Data contoh` bila perlu | Agrone (4.9★, tanpa bintang) |
| **Kartu foto berteks** | foto penuh tinggi; radius 20; `scrim-bottom`; padding 24. Di bawah: lingkaran 44 bg putih + ikon 20 `accent`, judul `h3` putih (margin-atas 16), `body-sm` `on-photo-muted` 2 baris maks | Aeline (mission cards) |
| **Tombol panah bulat** | `icon` 44; varian `on-photo` (putih + ikon ink) atau `primary`; posisi pojok kanan-atas ubin, jarak 16 | Agrone, Vespa |
| **Penanda titik** | lingkaran 64, bg `rgb(30 58 43 / 0.7)`, border 2px putih, titik putih 14 di tengah | Laporan agrikultur |
| **Garis lengkung** | SVG `path` stroke putih 3px, tanpa fill, melintas foto dari kiri ke kanan melalui penanda titik; garis silang tipis 1px `rgb(255 255 255 / 0.3)` horizontal + vertikal melalui penanda | Laporan agrikultur |
| **Label vertikal** | `overline` putih diputar `-90deg` di dalam pil kaca vertikal lebar 32, menempel tepi kiri foto 16 | Vespa ("VESPA MATIC") |
| **Penghitung** | `h2` ink dengan format `2/15`: angka sekarang ukuran `h2`, "/15" ukuran `caption` muted | Vespa |

**Aturan teks di atas foto:** selalu di atas `scrim-*` atau kartu kaca/solid. Kontras minimum 4.5:1
diuji pada bagian foto paling terang di bawah teks.

### 4.6 Kartu artikel publik

- Wadah: bg surface, radius 20, border `line`, padding 8, seluruh kartu bisa diklik.
- **Gambar:** rasio 4:3, radius 12 (inset), `object-fit: cover`. Di pojok kiri-bawah gambar ada `chip--on-photo` berisi nama kategori.
- **Teks** (padding 12/12/16):
  1. meta `caption` muted: ikon `calendar` 14 + tanggal format pendek ("9 Okt 2026");
  2. judul `h3` ink, margin-atas 8, maks 2 baris (`line-clamp: 2`);
  3. ringkasan `body-sm` muted, margin-atas 6, maks 2 baris;
  4. link `label-sm` ink "Selengkapnya" + `arrow-right` 16, margin-atas 16.
- Tanpa gambar sampul: area gambar diganti ubin `sage` 4:3 dengan ikon kategori 32 `forest` di tengah.

**Varian `featured`** (artikel pertama di halaman 1 Informasi):
- membentang 2 kolom; gambar kiri 58% (rasio 4:3), teks kanan dengan judul `h2`, ringkasan 3 baris, tombol `secondary sm` "Baca informasi".
- Mobile: sama dengan kartu biasa.

### 4.7 Ubin statistik publik

- Wadah: ubin bento ukuran `S` atau `M`, bg surface, border `line`, radius 20, padding 24.
- **Atas:** ikon kategori 20 `muted` di kiri. Pil `Data contoh` di kanan **hanya** di section campuran (§3.5); selain itu label ada di level kelompok.
- **Bawah** (didorong ke dasar ubin):
  - angka `stat` ink + satuan `label` muted di sebelah kanan angka (baseline sama);
  - di bawahnya label `body-sm` ink-2 (contoh: "Jumlah penduduk");
  - di bawahnya `caption` muted "Sumber: {source_note} · {period_label}".
- Format angka Indonesia: `1.250`, `54,7`.
- Varian `tint`: bg `forest`, semua teks putih/`on-photo-muted`. Varian `lime`: teks `forest`.
- Statistik tanpa nilai: **jangan ditampilkan**. Jangan tampilkan "0" atau "-".

### 4.8 Halaman detail artikel

1. **Panel 1** (navbar `bar`):
   - breadcrumb;
   - `chip` kategori;
   - judul `display` (tablet 44, mobile 32) maks 20 kata;
   - meta `caption` muted (ikon `calendar` + tanggal panjang "Kamis, 9 Oktober 2026");
   - gambar sampul 16:9, radius 20, lebar konten penuh, margin-atas 40. Di bawahnya caption `caption` muted, plus pil `Foto ilustrasi` bila perlu.
2. **Panel 2:**
   - isi artikel `body-lg` ink-2, kolom maks 68ch, rata kiri, ditengahkan di panel;
   - jarak antar paragraf 20.
3. **Panel 3:** resep B5 dengan judul "Informasi lainnya" (3 artikel terbaru lain, tanpa ubin lime).

---

## 5. Komponen admin (gaya D.CC)

### 5.1 Layout

- body bg `canvas`, padding 16.
- Grid: sidebar 264 + konten `1fr`, gap 16.
- Area konten berisi kartu-kartu (bukan satu panel besar), gap 16.
- **Kartu kepala halaman:** radius 20, padding 20/24.
  - Kiri: judul `h2` + deskripsi `body-sm` muted (1 kalimat).
  - Kanan: tombol `secondary sm` "Lihat situs" + `arrow-up-right`, dan tombol `primary sm` aksi utama halaman (mis. "Tulis artikel").
- Lebar maksimum konten: 1200.

### 5.2 Sidebar

- Panel surface, radius 24, padding 20, tinggi `calc(100vh - 32px)`, sticky top 16.
- Atas: wordmark + `caption` muted "Admin" di bawahnya.
- **Grup:** label `caption` muted ("Menu", "Lainnya"), margin-atas 24, margin-bawah 8.
- **Item:** tinggi 44, padding-x 12, radius 12, gap 12, ikon 20, teks `body` (15/22) `ink-2`.
  - Hover: bg `subtle`.
  - Aktif: bg `accent`, teks & ikon putih 500, `shadow-accent`, `aria-current="page"`.
- **Menu (urutan tetap):**
  - "Menu": Dasbor · Artikel · Statistik · Profil desa · Galeri.
  - "Lainnya": Kontak & situs.
- **Bawah sidebar:** divider `line`, lalu baris akun: avatar inisial 40 + nama `label` + `caption` muted "Administrator", dan tombol `icon ghost sm` `ellipsis-vertical`. Tombol itu membuka dropdown (radius 16, `shadow-2`, padding 6) berisi item "Keluar" (`log-out`), yang mengirim POST logout.
- **< 1024:** sidebar jadi drawer dari kiri (lebar 288, `--overlay` di belakang, fokus terkunci, `Esc` menutup). Kartu kepala halaman menampilkan tombol `icon secondary` `menu` di kiri judul.

### 5.3 Kartu ringkasan

- Grid `repeat(auto-fit, minmax(168px, 1fr))`, gap 16.
- Kartu: radius 20, padding 20, `shadow-1`.
  - Angka `stat-admin` ink.
  - Label `body-sm` muted di bawahnya, margin-atas 12.
- Kartu yang mewakili status (Terbit/Draf/Arsip) adalah link ke daftar yang terfilter.
- Isi kartu Dasbor: lihat §5.8 (6 kartu, sesuai data `DashboardController`).

### 5.4 Tabel/list admin

- Dibungkus kartu radius 20, padding 0, overflow hidden.
- **Toolbar** (padding 16, divider bawah): kiri segmented tab status (Semua · Terbit · Draf · Arsip, dengan badge jumlah), kanan search admin lebar 280.
- **Header kolom:** tinggi 40, bg `subtle`, `overline` muted, padding-x 16.
- **Baris:** tinggi 64, padding-x 16, divider `line`, hover bg `subtle`.

**Kolom artikel:**

| Kolom | Isi |
|---|---|
| Sampul | thumbnail 56×42, radius 8 (ubin `sage` + ikon bila kosong) |
| Judul | `label` ink 1 baris elipsis; di bawahnya `caption` muted kategori |
| Status | pil status |
| Tanggal | `body-sm` tabular, format "9 Okt 2026"; draf: "Diubah 9 Okt" |
| Aksi | tombol `icon ghost sm`: `external-link` (hanya bila terbit), `pencil`, `trash-2` (memicu dialog). Masing-masing punya `aria-label` + `title` |

- Seluruh judul juga link ke halaman edit.
- Kolom tabel lain (statistik, profil) mengikuti pola yang sama: kolom utama tebal di kiri, pil di tengah, aksi di kanan.
- **Mobile < 768:** tiap baris jadi kartu bertumpuk (padding 16, divider): baris 1 judul + pil di kanan, baris 2 meta, baris 3 aksi rata kanan.
- Paginasi di bawah tabel, di dalam kartu, dengan padding 16 dan divider atas.

### 5.5 Grid galeri admin

- Grid `repeat(auto-fill, minmax(220px, 1fr))`, gap 16.
- Kartu: radius 20, padding 8, border `line`.
  - Gambar 4:3 radius 12.
  - Di bawah (padding 8/8/4): caption `label-sm` 1 baris; baris pil status + tombol `icon ghost sm` `pencil` dan `trash-2`.
- Foto tanpa alt text: pil `danger` "Alt kosong" di pojok gambar.

### 5.6 Form edit (artikel; pola untuk semua form admin)

- **Kartu kepala:** link `ghost sm` "← Kembali ke artikel"; judul `h2` "Tulis artikel" / "Ubah artikel"; pil status di sebelah judul.
- **Kanan kartu kepala:**
  - artikel baru: `secondary` "Simpan draf" + `primary` "Terbitkan";
  - artikel terbit: `secondary` "Jadikan draf" + `primary` "Simpan perubahan".
- **Grid desktop:** kolom utama `1fr` + kolom samping 320, gap 16.
  - **Utama** (kartu padding 24): Judul (input, `h3`-size 18), Slug (input + `caption` "Alamat: /informasi/{slug}"), Ringkasan (textarea 3 baris, penghitung `caption` faint "0/200"), Isi (textarea 360).
  - **Samping** (kartu-kartu terpisah, gap 16):
    - kartu "Status" (select status + tanggal terbit);
    - kartu "Kategori" (select);
    - kartu "Sampul" (dropzone + alt);
    - untuk artikel lama: kartu "Bahaya" berisi tombol `danger` lebar penuh "Hapus artikel".
- **Mobile:** satu kolom, urutan utama → samping. Bar aksi sticky di bawah (bg surface, border-atas `line`, padding 12 + safe-area) berisi kedua tombol aksi yang dibagi sama lebar.
- **Validasi:** error server muncul di field (§3.2), plus satu banner error di atas form: kartu `danger-bg`, teks `danger-fg` "Periksa {n} isian yang ditandai." dengan link ke field pertama.
- **Peringatan keluar:** bila ada perubahan belum disimpan, `beforeunload` memberi peringatan.

### 5.7 Halaman login admin

- **Desktop:** dua kolom dalam panel radius 32 di kanvas (margin 16).
  - Kiri 55%: foto desa penuh + scrim + wordmark varian foto di kiri-atas + kalimat `h2` putih di kiri-bawah ("Kelola informasi desa dari satu tempat.").
  - Kanan: kartu form lebar maks 380, ditengahkan.
- **Form:**
  - judul `h2` "Masuk admin" + `body-sm` muted "Khusus pengelola situs desa.";
  - field Email, Kata sandi (tombol `icon ghost sm` `eye` / `eye-off` untuk tampilkan sandi), checkbox "Ingat saya";
  - tombol `primary lg` lebar penuh "Masuk".
- **Error login:** banner `danger` di atas form "Email atau kata sandi salah." (generik, sesuai PRD ADM-001).
- **Mobile:** foto disembunyikan, kartu form di tengah kanvas.

### 5.8 Peta halaman admin

Semua halaman admin memakai layout §5.1. Teks kepala halaman ditulis persis seperti di tabel ini.

| Halaman | Route | Judul `h2` / deskripsi | Aksi kanan kepala |
|---|---|---|---|
| Dasbor | `/admin` | "Dasbor" / "Ringkasan isi situs desa." | `secondary sm` "Lihat situs ↗" · `primary sm` "Tulis artikel" |
| Artikel | `/admin/articles` | "Artikel" / "Kelola pengumuman dan kabar desa." | "Lihat situs ↗" · "Tulis artikel" |
| Statistik | `/admin/statistics` | "Statistik" / "Data desa per kategori A–M." | "Lihat situs ↗" · "Tambah statistik" |
| Profil desa | `/admin/profile` | "Profil desa" / "Bagian-bagian halaman Profil." | "Lihat situs ↗" |
| Galeri | `/admin/gallery` | "Galeri" / "Foto kegiatan dan potensi desa." | "Lihat situs ↗" · "Unggah foto" |
| Kontak & situs | `/admin/settings` | "Kontak & situs" / "Identitas desa, kontak, dan jam layanan." | "Lihat situs ↗" |

#### Dasbor

1. **Kartu ringkasan** (§5.3), urutan tetap: Artikel terbit · Artikel draf · Foto galeri terbit · Statistik desa · Statistik masih data contoh · Bagian profil masih contoh.
   - Dua kartu "masih data contoh" bila nilainya > 0: angka berwarna `--status-sample-fg` + pil `Data contoh` di kanan-atas. Klik membuka daftar terfilter.
2. **Di bawahnya, grid 12 kolom** (gap 16):
   - **Kiri 1/9: kartu "Terakhir diubah".** Kepala kartu `h3` + link `label-sm` "Lihat semua artikel →" di kanan. Isi: 5 artikel terakhir diubah sebagai daftar ringkas: judul `label` 1 baris elipsis, pil status, `caption` muted "Diubah 28 Nov, 14.05". Baris tinggi 56, divider hairline. Kosong: state kosong §6.4 "Belum ada artikel".
   - **Kanan 9/13: kartu "Perlu dilengkapi"** (checklist yang dihitung server). Setiap item: ikon `circle-alert` 16 `--status-archived-fg` + teks `body-sm` + link `label-sm` "Lengkapi →". Item yang mungkin muncul:
     - "{n} statistik masih data contoh";
     - "{n} bagian profil masih contoh";
     - "Alamat / telepon / jam layanan belum diisi" (satu item per kunci kosong);
     - "{n} foto belum punya teks alternatif".

     Bila semuanya lengkap: lingkaran 40 `--status-published-bg` + ikon `circle-check` `--status-published-fg` + `h3` "Semua sudah lengkap".
   - Mobile: kanan pindah ke atas kiri. Yang perlu dilengkapi tampil lebih dulu.

#### Statistik

Versi kartu (DS-16), urutan dari atas:
1. **Ringkasan** 4 kartu `.st-sum`: Total data · Sudah terisi (% + `.meter`) · Data contoh (link toggle filter, angka warna `sample-fg`) · Disembunyikan. 4 / 2 kolom.
2. **Ubin kategori** `.st-cats`: "Semua kategori" + A–I. Isi: `ico-box` ikon kategori, kode, nama (maks 2 baris), "{terisi}/{total} terisi" + `.meter--sm`. Aktif = border + bg `accent-soft`, ikon putih di atas `accent`. 5 kolom (2 baris penuh) sampai tablet; mobile jadi strip geser horizontal (snap, kartu 150px).
3. **Bar cari** `.st-bar`: search "Cari label…" kiri; kanan chip filter aktif (bisa dihapus ×) + chip toggle `Hanya data contoh`.
4. **Satu `adm-card` per kategori** `.st-group`: kepala = ikon, "C · Nama" `h3` + "{n} data", tombol secondary `+ Tambah` (langsung memilih kategori itu). Di dalamnya subjudul `group_label` (overline) lalu grid kartu `.sc-grid` (auto-fill min 220px; mobile 2 kolom).
5. **Kartu statistik `.sc`**: label (seluruh kartu = link ke edit), nilai besar 30px tabular + satuan muted (atau teks 16px; "Belum diisi" warna `sample-fg` + border putus-putus), meta: periode, pil `Disembunyikan` (kartu bg `subtle`, border putus-putus, nilai muted) dan `Data contoh`. Ikon ubah/hapus di pojok kanan atas (mobile: di bawah).

**Form statistik:** kategori dipilih lewat 9 ubin radio `.cat-pick` (ikon + kode + nama, 3 / 2 kolom), nilai angka memakai input besar `.input--xl`, pratinjau ubin ikut mengganti ikon kategori.

#### Profil desa

- **Daftar, bukan tabel:** satu kartu per bagian (§3.8, padding 20, gap 12), urut `sort_order`.
  - Isi kartu: judul `h3` · cuplikan isi `body-sm` muted 2 baris · baris pil (`Publik`/`Disembunyikan`, `Data contoh`) · `caption` muted "Diubah 28 Nov".
  - Kanan kartu: `secondary sm` "Ubah".
  - Tidak ada tombol tambah atau hapus, karena bagian profil tetap (`section_key` dari seeder).
- **Form edit** (pola §5.6):
  - Utama: Judul, Isi (textarea 480, bantuan: "Pisahkan paragraf dengan satu baris kosong.").
  - Samping: kartu "Sumber" (Sumber, Tanggal sumber) dan kartu "Tampilan" (toggle `is_public`, toggle `is_sample`).
  - Aksi kepala: `primary` "Simpan perubahan". Tidak ada kartu Bahaya.

#### Kontak & situs

Satu halaman form, grid utama `1fr` + samping 320.

- **Kolom utama: kartu-kartu bertajuk `h3`**, gap 16:
  1. **Identitas:** Nama desa, Tagline (penghitung `0/80`).
  2. **Kontak:**
     - Alamat (textarea 3 baris);
     - Telepon;
     - WhatsApp (bantuan "Format 08… atau +62…");
     - Email.
  3. **Jam layanan:**
     - editor jadwal §5.9;
     - di bawahnya textarea "Catatan jam layanan" (`office_hours`, 2 baris; contoh: "Istirahat 12.00–13.00 WIB").
  4. **Media sosial & peta:** URL Instagram, Facebook, YouTube, Google Maps. Masing-masing input dengan ikon 16 muted di kiri; bantuan: "Kosongkan bila tidak ada. Harus diawali https://."
- **Kolom samping (sticky top 16): kartu "Tampil di mana?"**, daftar `body-sm`:
  - Nama & tagline → navbar, footer, judul tab;
  - Kontak → halaman Kontak, footer, menu mobile;
  - Jam layanan → ubin "Buka sekarang", footer;
  - Media sosial → Kontak, footer.
- Simpan: `primary` "Simpan perubahan" di kepala halaman. Di mobile, tombol simpan ada di bar aksi sticky bawah (§5.6).

### 5.9 Editor jadwal layanan (untuk E6)

**Perubahan data (wajib sebelum E6 dipakai):**
- Kunci pengaturan baru `service_hours`, disimpan sebagai JSON: `{"mon":["08:00","15:00"],"tue":…,"sat":null,"sun":null}`.
- Tambahkan ke `SiteSetting::EDITABLE` dengan label "Jadwal layanan".
- Validasi server per hari: `null` atau dua jam format `HH:MM`, dan jam tutup harus setelah jam buka.
- `office_hours` (teks) tetap ada sebagai catatan tambahan.

**UI** (di dalam kartu Jam layanan, `<fieldset>` dengan `<legend class="sr-only">Jadwal layanan</legend>`):
- **Baris atas:**
  - `caption` muted "Waktu Indonesia Barat (WIB)";
  - di kanan: `ghost sm` "Salin Senin ke hari kerja", yang menyalin jam Senin ke Selasa–Jumat.
- **7 baris, Senin s.d. Minggu.** Tinggi 52, divider hairline. Kolom:

  | Kolom | Isi |
  |---|---|
  | Hari | `label`, lebar 88 |
  | Buka/tutup | toggle (§3.2) dengan teks "Buka"/"Tutup" di kanannya |
  | Jam buka | `<input type="time" step="900">` lebar 120 |
  | Pemisah | "–" muted |
  | Jam tutup | `<input type="time" step="900">` lebar 120 |

  Toggle mati → kedua input disembunyikan dan diganti teks `body-sm` muted "Tutup sepanjang hari".
- **Error per baris** (di bawah baris, `caption` danger): "Jam tutup harus setelah jam buka."
- **Pratinjau status** di bawah tabel: titik + teks persis seperti ubin E6, mis. "● Buka sekarang · tutup 15.00 WIB". Dihitung dari isian form, belum disimpan.
- **Mobile:** tiap hari jadi 2 baris: (hari + toggle) di atas, (jam buka – jam tutup) di bawah.
- **Fallback publik:** bila `service_hours` kosong, ubin E6 dan footer menampilkan `office_hours` apa adanya, tanpa status hidup (§7.6 E6).

---

## 6. Overlay & state

### 6.1 Dialog konfirmasi

- Elemen native `<dialog>` dengan `showModal()`. Backdrop `--overlay` + `backdrop-filter: blur(4px)`.
- Kotak: lebar 440 (mobile: penuh − 16, menempel bawah sebagai sheet, radius atas 24), radius 24, padding 24, `shadow-3`.
- **Isi (urutan):**
  1. lingkaran 44 bg `danger-bg` + ikon `trash-2` 20 `danger-fg`;
  2. judul `h3` margin-atas 16 ("Hapus artikel ini?");
  3. `body-sm` muted margin-atas 8: "**{judul item}** akan dihapus permanen dan tidak bisa dikembalikan." Untuk artikel, tambahkan saran: "Pilih *Arsipkan* bila hanya ingin menyembunyikannya.";
  4. baris tombol rata kanan margin-atas 24, gap 8: `secondary` "Batal" lalu `danger-solid` "Hapus". Bila tersedia: `secondary` "Arsipkan" di antara keduanya.
- **Fokus awal:** tombol "Batal". `Esc` = batal. Fokus kembali ke pemicu.
- Dialog non-hapus (mis. "Terbitkan sekarang?"): pola sama, ikon `info` dengan `info-bg/fg`, tombol utama `primary`.

### 6.2 Toast

- **Posisi:** kanan-bawah, jarak 24 (mobile: tengah-bawah, jarak 16 + safe-area). Maks 3 ditumpuk, gap 8, terbaru di bawah.
- **Kotak:** lebar maks 380, bg `ink`, teks putih, radius 16, padding 12/12/12/16, `shadow-3`.
- **Isi:** ikon 20 di kiri, pesan `body-sm` putih (maks 2 baris), tombol `icon ghost sm` `x` putih di kanan. Opsional ada link aksi `label-sm` `lime` ("Lihat").
  - Sukses: ikon `circle-check` warna `#4ADE80`.
  - Error: ikon `circle-alert` warna `#F87171`.
  - Info: ikon `info` warna `#93C5FD`.
- **Durasi:** sukses/info hilang setelah 4 detik (jeda saat hover/fokus); error tetap sampai ditutup.
- **ARIA:** region `aria-live="polite"`; error memakai `role="alert"`.
- **Sumber:** flash session Laravel (`session('status')`, `session('error')`).
- **Contoh pesan:** "Artikel diterbitkan." · "Perubahan disimpan." · "Foto diunggah." · "Gagal menyimpan. Coba lagi."

### 6.3 Lightbox galeri

- Fullscreen, bg `--overlay-dark`, z-index 90. Dibuka dari ubin galeri (elemen `<button>` di atas gambar).
- Gambar: ditengahkan, maks `90vw × 78vh`, `object-fit: contain`, radius 24.
- **Atas:** kiri penghitung `label` putih "3 / 24", kanan tombol `icon glass` `x` ("Tutup").
- **Kiri/kanan** (desktop): tombol `icon glass lg` `arrow-left` / `arrow-right`, jarak 24 dari tepi, vertikal tengah.
- **Bawah:** pil kaca lebar maks 640 berisi caption `body-sm` putih + `caption` `on-photo-muted` tanggal/kredit + pil `Foto ilustrasi` bila perlu.
- **Keyboard:** ← → navigasi, `Esc` tutup, fokus terkunci. **Sentuh:** swipe horizontal 40px.
- Gambar tetangga di-preload. Tanpa JS, ubin galeri menjadi link ke file gambar (progressive enhancement).

### 6.4 State kosong

- Di dalam kartu/area konten: padding 48, teks ditengahkan.
- Lingkaran 48 bg `subtle` + ikon 24 `muted`; judul `h3` margin-atas 16; `body-sm` muted maks 40ch margin-atas 6; tombol (opsional) margin-atas 20.

| Tempat | Ikon | Judul | Teks | Tombol |
|---|---|---|---|---|
| Publik Informasi | `newspaper` | Belum ada informasi | Informasi dan pengumuman desa akan tampil di sini. | — |
| Publik hasil cari | `search` | Tidak ada hasil untuk "{q}" | Coba kata lain atau lihat semua informasi. | `secondary` "Lihat semua" |
| Publik Galeri | `images` | Galeri masih kosong | Foto kegiatan desa akan tampil di sini. | — |
| Admin Artikel | `newspaper` | Belum ada artikel | Tulis artikel pertama untuk situs desa. | `primary` "Tulis artikel" |
| Admin filter kosong | `search` | Tidak ada artikel {status} | — | `secondary` "Lihat semua" |
| Admin Galeri | `images` | Belum ada foto | Unggah foto kegiatan atau potensi desa. | `primary` "Unggah foto" |

Section beranda yang datanya kosong **disembunyikan seluruhnya**, tanpa state kosong.

### 6.5 Memuat (skeleton)

- Hanya untuk konten yang dimuat JS (lightbox, gambar). Halaman Blade biasa tidak butuh skeleton.
- Gambar: bg `subtle`, lalu gambar fade-in 200ms setelah `load`.
- Blok skeleton: bg `subtle`, radius sesuai elemen, shimmer gradien `#FAFAFA → #F1F1F2 → #FAFAFA` 1200ms (mati saat reduced-motion).

### 6.6 Halaman error (404/500)

- Satu panel di kanvas dengan navbar `bar`. Isi ditengahkan, padding 96:
  - eyebrow chip `ERROR 404`;
  - judul `h1` "Halaman tidak ditemukan" (500: "Terjadi gangguan");
  - `body` muted 1 kalimat;
  - tombol `primary` "Kembali ke beranda".
- Tanpa ilustrasi.

---

## 7. Layout

### 7.1 Section di kanvas (publik, DS-32)

> **Berubah 8 Des 2026 (DS-32).** Aturan lama "panel bertumpuk" (setiap section dibungkus panel putih, maks 2 panel putih berturut-turut) **tidak berlaku lagi**. Halaman yang masih memakai `panel` putih dirapikan bertahap; halaman baru dan halaman yang disentuh wajib mengikuti aturan di bawah.

- Setiap section = `<section>` **tanpa bg dan tanpa border** langsung di `--color-canvas` (setara `panel--clear`), padding-x tetap §2.4 supaya tepi konten sejajar.
- Pemisah antar-section: **ruang kosong** (`--pad-y` atas dan bawah) + kepala section §3.10. Garis 1px `line` selebar konten boleh dipakai bila dua section berisi daftar bertemu.
- **Hero foto** tetap foto penuh berradius panel (`panel--photo`): foto bukan kartu.
- Warna latar section hanya kanvas. Ubin `forest`/`lime`/`sage` tetap hanya di dalam bento (DS-07).
- **Ritme:** selang-seling section "visual" (foto, bento, galeri, grafik) dan section "daftar" (artikel, agenda, FAQ). Dua section daftar tidak boleh berurutan tanpa section visual di antaranya, kecuali di halaman daftar itu sendiri.
- **Momen tumpang** tidak lagi wajib. Bila dipakai, hanya satu per halaman dan hanya pada hero (B1 menumpuk hero atau kartu mengambang H2).
- Sub-bagian halaman panjang (Profil, Informasi, Kontak) memakai **tab sticky** di bawah navbar (§3.4, §3.12), bukan kartu kategori.

### 7.2 Admin

Frame D.CC: §5.1.

### 7.3 Sistem bento

**Grid:** 12 kolom, `grid-auto-rows: 120px`, gap §2.4, radius ubin 20.

**Ukuran ubin** (kolom × baris, desktop):

| Kode | Desktop | Tablet (8 kolom) | Mobile (2 kolom, tinggi auto) |
|---|---|---|---|
| `S` | 3×2 | 4×2 | 1 kolom, aspek 1:1 |
| `M` | 4×2 | 4×2 | 2 kolom, tinggi konten |
| `W` | 6×2 | 8×2 | 2 kolom, aspek 16:9 |
| `T` | 3×4 | 4×4 | 1 kolom, aspek 3:4 |
| `L` | 6×4 | 8×4 | 2 kolom, aspek 4:3 |
| `F` | 12×5 | 8×5 | 2 kolom, aspek 4:5 |

**Jenis ubin:**

| Jenis | Isi |
|---|---|
| `photo` | foto penuh, opsional chip + tombol panah |
| `photo-text` | foto + `scrim-bottom` + teks (= kartu foto berteks §4.5) |
| `stat` | ubin statistik §4.7 |
| `text` | judul + paragraf + tombol, bg surface |
| `tint` | bg `forest` / `lime` / `sage` + teks/angka/tombol |
| `info` | label `overline` + ikon + nilai (kontak, jam layanan) |

**Aturan komposisi untuk resep bento** (resep B2, B6, B7; resep lain punya aturan sendiri di §7.4):
1. Tepat 1 ubin jangkar foto (`L` atau `F`) per bento.
2. Minimal 40% luas bento berisi `photo`/`photo-text`.
3. Maks 1 ubin `lime` dan 1 ubin `forest` (§2.1).
4. Dua ubin bersebelahan tidak boleh berjenis dan berukuran sama.
5. Kartu yang menumpuk di atas foto adalah kartu mengambang (§4.5) dan diposisikan di dalam ubin foto. Kartu itu bukan ubin grid tersendiri.

**Pengecualian tinggi di mobile:** ubin berjenis `stat`, `text`, `tint`, dan `info` tidak memakai
aspek tetap. Tingginya mengikuti isi, dengan tinggi minimal 152 (`S`) atau 168 (lainnya). Aspek tetap
hanya untuk ubin `photo`/`photo-text`.

**Aturan variasi halaman:** dua panel berurutan tidak boleh memakai resep yang sama.

**Mobile:** urutan baca = urutan DOM. Jangan memakai `order` CSS untuk mengubah urutan.

### 7.4 Resep section

Posisi ditulis `kolom-awal/kolom-akhir × baris-awal/baris-akhir` (desktop, 12 kolom).

**H1. Hero foto** (Agrone, Sunrock, kanopi) — Beranda:
- Panel tanpa padding, tinggi `min(88vh, 860px)`, minimal 600 (mobile: `78svh`, minimal 560).
- Foto `cover` + `--scrim-hero` (mobile: `--scrim-hero-mobile`). **Jangan** `scrim-full` rata: hanya sisi teks yang digelapkan, sisa foto tetap hidup. Navbar `overlay` di atas.
- Foto hero wajib memenuhi art direction hero (§8).
- **Konten kiri** (padding 56; mobile 20), ditempatkan di 60% bawah:
  - eyebrow `chip--glass`;
  - judul `display` putih maks 14 kata;
  - subjudul `body-lg` `on-photo-muted` maks 44ch, margin-atas 16;
  - tombol margin-atas 32: `pill-arrow` "Lihat informasi" + `glass` "Profil desa".
- **Kanan-bawah** (jarak 32 dari tepi; desktop saja): tumpukan vertikal gap 12 berisi kartu angka kaca (1 statistik unggulan) di atas kartu mengambang solid "Informasi terbaru" (artikel terbit terakhir).
- **Mobile:** kartu-kartu itu pindah ke bawah foto, di dalam panel yang sama, dengan padding 20.

**H2. Hero split** (Aeline, Vespa) — Informasi:
- Grid 12 kolom.
- Kiri 1/6: eyebrow chip, judul `display`, paragraf `body-lg` muted, tombol.
- Kanan 7/13: ubin foto tinggi 520 radius 24 dengan 2 kartu mengambang solid bertumpuk di tepi kirinya. Kartu itu keluar −32px dari foto (overlap ke kolom kiri), hanya di desktop.
- Mobile: foto di bawah teks (aspek 4:3), kartu mengambang di bawah foto.

**H3. Angka raksasa** (laporan agrikultur) — Profil:
- Panel tanpa padding, tinggi 680 (mobile 560), foto lanskap `cover` + `scrim-bottom`.
- Kiri-atas (32): judul `h2` putih maks 2 baris.
- Garis lengkung + penanda titik + garis silang (§4.5), melintas sekitar 45% tinggi.
- Kanan-bawah (48): label `h3` putih di atas angka `mega` putih; di kanannya satuan dalam `h2` uppercase 2 baris + pil `Data contoh` bila perlu.
- Kiri-bawah (48): angka sekunder `h1` putih + `caption` `on-photo-muted` maks 30ch.
- Hanya tampil bila statistik yang dipilih admin ada nilainya. Kalau tidak ada, resep ini diganti H2.

**B1. Strip angka** (Aeline, Brickwise):
- Grid 4 kolom sama lebar (mobile 2×2), gap bento.
- Isi 4 ubin `stat` (§4.7) tinggi 168. Ubin ke-4 boleh varian `tint` forest.
- **Varian `B1 menumpuk hero`** (wajib di Beranda, langsung setelah H1):
  - tidak di dalam panel (tanpa bg/border pembungkus);
  - ubin memakai `shadow-2`;
  - grid lebar 1200, ditengahkan, padding-x sama dengan konten hero (56 desktop, 32 tablet);
  - `margin-top: -56px` (tablet −40px) dan `position: relative; z-index: 3`, sehingga setengah ubin menumpuk tepi bawah foto hero;
  - konten kiri-bawah hero diberi padding-bawah ekstra 56px (tablet 40px) supaya tidak tertutup;
  - mobile: `margin-top: 0`, ubin langsung di kanvas tanpa bayangan;
  - label `Data contoh` sekali di bawah strip, rata kanan (§3.5).
- Kurang dari 4 statistik: pakai sebanyak yang ada (min 2), grid menyesuaikan. Kurang dari 2: section disembunyikan.

**B2. Bento campur** (CUBO, Mountain Harder Kulm):

| Ubin | Posisi | Jenis |
|---|---|---|
| 1 | 1/7 × 1/5 (`L`) | `photo` + chip + kartu mengambang solid di kiri-bawah |
| 2 | 7/10 × 1/3 (`S`) | `stat` |
| 3 | 10/13 × 1/3 (`S`) | `stat` |
| 4 | 7/13 × 3/5 (`W`) | `tint` lime: judul `h3` + `body-sm` + tombol `primary sm` |

Opsional baris kedua: 3 ubin `M` (1/5, 5/9, 9/13 × 5/7) berisi `stat` atau `text`, salah satunya boleh `forest`.

**B3. Kartu foto tinggi** (Aeline mission):
- Grid 12 kolom.
- Kiri 1/5: kepala section (§3.10) + tombol `primary` + `ghost`.
- Kanan 5/13: 3 ubin `photo-text` sama lebar, tinggi 480, gap bento, masing-masing dengan ikon kategori.
- Mobile: kepala di atas, ubin jadi carousel horizontal (lebar 78%, aspek 3:4, `scroll-snap`).

**B4. Strip foto geser** (Vespa, Aeline initiatives):
- Kepala section dengan penghitung `2/15` dan tombol ← →.
- Baris ubin foto lebar 280, aspek 4:5, radius 20, gap 16, scroll horizontal + `scroll-snap-align: start`, scrollbar tersembunyi.
- Tiap ubin: pil putih di tengah-bawah (jarak 12) berisi `label-sm` judul kegiatan (gaya Vespa "Classic").
- Tombol ← → menggulir sebanyak 1 ubin, disabled di ujung.

**B5. Artikel + sorotan** (Aeline):
- Kepala section + link "Lihat semua informasi →".
- Grid 4 kolom: 3 kartu artikel (§4.6) + 1 ubin `tint` lime setinggi kartu berisi judul `h3` forest "Ada pertanyaan untuk kantor desa?", `body-sm` forest, dan tombol `primary` "Hubungi desa".
- Mobile: kartu bertumpuk, ubin lime paling akhir.
- Di halaman detail artikel: tanpa ubin lime, 3 kolom.

**B6. Galeri bento** (CUBO) — pola 8 ubin yang diulang:

| # | Posisi | # | Posisi |
|---|---|---|---|
| 1 | 1/7 × 1/5 (`L`) | 5 | 1/4 × 5/9 (`T`) |
| 2 | 7/13 × 1/3 (`W`) | 6 | 4/10 × 5/7 (`W`) |
| 3 | 7/10 × 3/5 (`S`) | 7 | 10/13 × 5/9 (`T`) |
| 4 | 10/13 × 3/5 (`S`) | 8 | 4/10 × 7/9 (`W`) |

- Setiap ubin = `<button>` pembuka lightbox, berisi foto `cover`.
- Saat hover/fokus: `scrim-bottom` + caption `label-sm` putih muncul.
- Sisa foto yang tidak genap 8 diisi dari pola awal (1, 2, 3…).

**B7. Dashboard info** (Mountain Harder Kulm) — Kontak:

| Ubin | Posisi | Isi |
|---|---|---|
| 1 | 1/7 × 1/5 (`L`) | `photo` kantor/lanskap desa + chip "Kantor desa" |
| 2 | 7/13 × 1/3 (`W`) | `info` ALAMAT: ikon `map-pin` + alamat `h3` + tombol `secondary sm` "Buka peta" (hanya bila URL peta terverifikasi ada) |
| 3 | 7/10 × 3/5 (`S`) | `info` TELEPON: `phone` + nomor sebagai link `tel:` |
| 4 | 10/13 × 3/5 (`S`) | `info` EMAIL: `mail` + email sebagai link `mailto:` |
| 5 | 1/7 × 5/7 (`W`) | `info` JAM LAYANAN: `clock` + teks jam |
| 6 | 7/13 × 5/7 (`W`) | `tint` forest: "Ikuti kabar desa" + ikon sosial putih (hanya yang terisi) |

- Ubin `info`: bg surface, border `line`, padding 24. Label `overline` muted di kiri-atas dengan ikon 16. Nilai di bawah dalam `h3` ink.
- Ubin tanpa data: disembunyikan, sisanya melebar mengisi baris.

### 7.5 Peta halaman publik

| Halaman | Urutan panel |
|---|---|
| Beranda | H1 + **E3** (`panel--photo`) → B1 menumpuk hero (tanpa panel) → B2 (`panel`) → B3 (`panel--clear`) → B5 dengan judul **E2** (`panel`) → footer **E7** |
| Profil | H3 (atau H2) → **Gambaran umum** (`.ov`: kiri judul `h1` + paragraf pembuka 24px + sisa paragraf, kanan foto `r-xl` dengan chip nama desa; 4 ubin angka kunci, ubin pertama `forest`; bento catatan 7/5: Sejarah `subtle` + foto di bawah, Visi & Misi `forest` dengan visi 22px dan misi bernomor 01–0n) → **E4** bento kategori A–I (`panel`) → B4 (kegiatan, `panel--clear`) → footer **E7** |
| Informasi | H2 dengan judul **E2** → panel filter (segmented tab kategori + search) → panel grid artikel (halaman 1: `featured` + 6 kartu; halaman berikutnya: 9 kartu, grid 3 kolom) + paginasi → footer **E7** |
| Detail artikel | §4.8 (sampul menerima **E1** dari kartu) → footer **E7** |
| Galeri | panel kepala (eyebrow chip + `h1` + chip filter) → **E5** linimasa kegiatan → panel B6 (`panel--clear`) → footer **E7** |
| Kontak | panel kepala (`h1` + `body` muted) → panel B7 dengan ubin **E6** → footer **E7** |
| Kredit foto | panel tunggal: `h1` + daftar (judul foto, fotografer, lisensi sebagai link) → footer |

Halaman tanpa hero foto memakai navbar `bar`.

### 7.6 Momen eksploratif (E1–E7)

Tujuannya: halaman terasa hidup dan jarang ditemui, **tanpa** mengganggu pencarian informasi.
Semua pola memakai CSS/JS murni, hanya menganimasikan `transform`, `opacity`, `clip-path`, atau
`background-position`, dan wajib punya fallback statis yang lengkap.

#### Anggaran kejutan (wajib)

| Kelas | Pola | Batas per halaman |
|---|---|---|
| **Besar** | E3 hero membuka, E5 linimasa terkunci, H3 angka raksasa | **Tepat 1** (halaman Kontak, detail artikel, dan Kredit boleh 0) |
| **Kecil** | E2 foto di judul, E4 bento mengembang, E6 ubin hidup, B1 menumpuk hero, kartu tumpang H2 | **Maks 2** |
| **Global** (tidak dihitung) | E1 transisi halaman, E7 wordmark footer | Selalu aktif |

**Zona tanpa efek:** navbar, menu mobile, isi artikel, form, dan semua informasi kontak (alamat, telepon, email) tidak boleh dianimasikan, ditutupi, atau disembunyikan di balik interaksi.

**`prefers-reduced-motion: reduce`:**
- E3, E5, dan E7 jadi statis;
- E1 jadi ganti halaman instan;
- E4 mengembang tanpa animasi;
- denyut titik E6 mati.

Konten tetap lengkap dan terbaca.

#### E1. Transisi antarhalaman (View Transitions)

- CSS global: `@view-transition { navigation: auto; }`.
- Transisi default root: halaman lama fade-out 160ms, halaman baru fade-in + `translateY(8px→0)` 240ms, `--ease`.
- **Sampul artikel morph:** gambar kartu artikel dan gambar sampul di detail diberi `view-transition-name: cover-{id}` yang sama. Gambar "terbang" dan membesar ke posisi sampul, 320ms.
- **Navbar tetap diam:** `view-transition-name: site-nav`, tanpa animasi.
- Nama transisi harus unik per halaman. Hanya kartu yang terlihat di layar yang diberi nama (Blade: per kartu di daftar).
- Fallback: browser tanpa dukungan berpindah halaman biasa. Tanpa polyfill.

#### E2. Foto di dalam judul

- Gaya Brickwise ("to Grow [foto] Your Future") dan Vespa.
- Elemen `<img class="title-photo" alt="">` di dalam `display`/`h1`, di antara kata.
- Ukuran mengikuti teks: tinggi `0.78em`, lebar `1.9em`, `border-radius: 999px`, `object-fit: cover`, `vertical-align: -0.08em`, margin-x `0.12em`.
- Foto dekoratif (alt kosong), diambil dari foto section yang sama di CMS.
- Hover (desktop): foto melebar ke `2.6em` 320ms.
- Maks **1 per halaman**. Tidak boleh di judul yang berada di atas foto.
- Contoh: "Kabar dari [foto] kantor desa".

#### E3. Hero yang membuka saat di-scroll

- Hero H1 dirender **full-bleed** (`margin-inline: calc(-1 * margin kanvas)`) lalu "dibingkai" dengan `clip-path: inset(0 var(--margin) round 32px)`.
- Saat halaman di-scroll dari 0 ke 60vh, `clip-path` beranimasi menjadi `inset(0 0 round 0)`, sehingga hero melebar sampai tepi layar dan sudutnya hilang.
- Foto di dalamnya `scale(1 → 1.06)`, dan teks hero `translateY(0 → -24px)`. Teks tidak di-fade, supaya tetap terbaca.
- Implementasi: `view-timeline` pada pembungkus hero + `animation-range: exit 0% exit 45%`, di dalam `@supports (animation-timeline: view())`. Animasi berjalan tepat saat hero mulai keluar dari atas layar, di posisi mana pun hero berada. Tanpa dukungan: hero statis berbingkai.
- Mobile < 768: tidak aktif (hero sudah hampir full-bleed).

#### E4. Bento kategori yang mengembang (Profil)

- Panel berisi grid 12 kolom. Tiap kategori A–I yang punya data = satu `<button>` ubin `S` (3×2): ikon kategori 24 + nama kategori `h3` + 1 angka utama `stat` + `caption` jumlah indikator ("4 data").
- **Ubin aktif mengembang jadi `L` (6×4)** dan berisi:
  - judul kategori `h2`;
  - hingga 6 baris statistik (label `body-sm` kiri, nilai tabular + satuan kanan, divider hairline);
  - grafik batang horizontal mini (lihat di bawah);
  - sumber `caption`.
- Ubin lain mengalir ulang. Morph memakai `document.startViewTransition()` (same-document), 320ms. Tanpa dukungan: berganti instan.
- Satu ubin terbuka pada satu waktu; default ubin pertama. `aria-expanded` di tombol, `aria-controls` ke isi. Fokus pindah ke judul isi saat dibuka.
- Kategori tanpa data tidak ditampilkan.
- **Grafik batang mini:**
  - hanya untuk kategori dengan ≥ 2 nilai satuan sama (mis. jumlah penduduk per kelompok umur);
  - track `sage` tinggi 8 radius pill, isi `forest`, nilai di kanan;
  - skala dari 0;
  - tanpa animasi tumbuh saat reduced-motion.
- Mobile: daftar akordeon (ubin penuh lebar, isi terbuka di bawah ubin).
- Label `Data contoh` mengikuti aturan per kelompok (§3.5).

#### E5. Linimasa kegiatan terkunci (Galeri)

- Section setinggi `(jumlah kartu × 320px) + 100svh`. Di dalamnya ada wadah `position: sticky; top: 0; height: 100svh`.
- Isi wadah:
  - kepala kiri: eyebrow + `h1` "Kegiatan sepanjang tahun" + penghitung `2/12`;
  - **track kartu horizontal** yang digeser `translateX` sesuai progres scroll vertikal section (scroll-driven `view-timeline`; fallback JS `requestAnimationFrame`).
- Kartu: lebar 300, foto 4:5 radius 20, di atasnya `overline` bulan ("MARET 2026"), di bawahnya judul `h3` 2 baris + `caption` tanggal. Kartu adalah link ke artikel/album.
- Bar progres 2px di bawah track: track `line`, isi `ink`.
- Maks 12 kartu (kegiatan terbaru per bulan dari CMS).
- **Keyboard:** saat kartu mendapat fokus, halaman di-scroll ke posisi yang membuat kartu itu terlihat.
- **Mobile < 768 dan reduced-motion:** jadi carousel geser biasa (resep B4), tanpa sticky.

#### E6. Ubin "Buka sekarang" (Kontak)

- Ubin `info` JAM LAYANAN menampilkan status hidup berdasarkan jadwal terstruktur di pengaturan, mis. `service_hours`: `{"mon":["08:00","15:00"], …, "sat":null, "sun":null}`, dihitung dalam **Asia/Jakarta**.
- **Buka:** titik 8px `#16A34A` dengan denyut (ring 0→8px, opacity 0.4→0, 2s, berulang) + `h3` "Buka sekarang" + `body-sm` muted "Tutup pukul 15.00 WIB".
- **Tutup:** titik `--color-faint` tanpa denyut + `h3` "Tutup" + "Buka lagi Senin, 08.00 WIB".
- Di bawahnya: jadwal lengkap per hari (`body-sm`, hari ini ditebalkan 500) dan `caption` muted "Jadwal hari libur nasional bisa berbeda."
- Status awal dirender server (Carbon, Asia/Jakarta). JS memperbarui tiap 60 detik.
- Bila jadwal terstruktur kosong: ubin menampilkan teks jam layanan biasa, tanpa status.
- Status juga ditulis sebagai teks; warna titik bukan satu-satunya penanda.

#### E7. Wordmark raksasa berisi foto (footer, global)

- Elemen **terakhir** di panel footer, setelah baris bawah (©, Kredit foto): teks "Marga Mulya" dalam satu baris. Panel footer tanpa padding-bawah.
- Tipografi: `font-size: clamp(56px, 13.5vw, 200px)`, bobot 600, tracking -0.05em, `line-height: 0.82`, margin-atas 40, margin-bawah −0.1em (huruf terpotong tepi panel). Mobile: `22vw`, dua baris ("Marga" / "Mulya"). Ukuran ini sudah dihitung agar satu baris muat di panel 1200–1440px tanpa meluber.
- Isi huruf: `background: url(foto lanskap) center/cover; -webkit-background-clip: text; background-clip: text; color: transparent`.
- Saat footer masuk layar, `background-position-y` bergeser 30% → 70% (scroll-driven `view()`).
- Fallback tanpa `background-clip: text`: warna `--color-forest`.
- `aria-hidden="true"`, karena duplikat wordmark.
- Foto: pilih foto lanskap dengan kontras hijau-langit yang kuat (dikelola admin, sama dengan pilihan hero atau terpisah).

---

## 8. Fotografi

**Syarat wajib sebelum implementasi penuh:**
- Kebutuhan minimum **±25–40 foto dokumentasi desa**: hero 2–3, potensi/UMKM/wisata 8–12, kegiatan 10–15, profil/lanskap 5.
- Stok saat ini: ±6 foto Wikimedia Commons yang **bukan dari Desa Marga Mulya**.
- Foto yang bukan dari desa wajib diberi label `Foto ilustrasi` sesuai aturan satu-label-per-kelompok (§3.5) dan tercantum di halaman Kredit (PRD §5.3, §9.4). Untuk foto tunggal, pil di pojok kiri-atas (jarak 12). Jangan pakai sebagai bukti fakta desa.
- **Satu set foto, satu gaya:** foto dalam satu section harus senada (siang semua atau sore semua, warna alami). Jangan campur foto panggung malam dengan foto sawah siang dalam satu bento.

**Art direction foto hero (wajib):**
- Lanskap lebar minimal 1600px, warna hijau hidup, cahaya pagi atau sore.
- **Sisi kiri foto (≥ 45% lebar) relatif kosong:** langit, hamparan sawah, atau air. Di situ teks diletakkan.
- Subjek utama (orang, rumah, pohon besar) di sepertiga kanan.
- Tidak ada penghalang vertikal (tiang, batang pohon, kabel) yang memotong tengah foto.
- Tanpa teks, watermark, atau logo di dalam foto.
- Admin bisa memilih foto hero dari galeri. Foto yang tidak memenuhi syarat ini tidak dipakai untuk hero.
- Semua foto berasal dari CMS (`media_assets`) dengan alt text. Tidak ada foto yang di-hardcode di Blade, kecuali foto login admin.

**Art direction:**
- Prioritas foto:
  - lanskap dari atas/jauh (sawah, sungai, jalan desa);
  - orang beraktivitas, bukan berpose;
  - detail produk UMKM close-up.
- Cahaya pagi/sore, warna alami. Tanpa filter, tanpa teks di dalam foto.
- Wajah warga yang bisa dikenali hanya dengan izin.

**Rasio per ubin:**
- hero 16:9 (mobile 4:5);
- `T` 3:4;
- `W` 16:9;
- `S` 1:1;
- kartu artikel 4:3;
- strip B4 4:5.

Semua memakai `object-fit: cover; object-position: center`.

**Teknis:**
- Varian 500 / 960 / 1600 webp + `srcset` & `sizes`.
- Hero: `fetchpriority="high"`, tanpa lazy. Foto lain: `loading="lazy" decoding="async"`.
- Atribut `width`/`height` wajib (mencegah layout shift).

**Ubin cadangan tanpa foto:** ubin berubah jadi `tint` sage dengan ikon kategori 32 `forest` di tengah + judul `h3` ink. Jangan pernah tampil kotak abu kosong atau gambar rusak.

---

## 9. Tulisan & microcopy

- **Bahasa:** Indonesia baku tapi ramah, kalimat pendek.
  - Situs publik: hindari kata ganti orang; bila perlu, pakai "Anda".
  - Admin: kalimat perintah tanpa kata ganti ("Unggah foto", "Periksa isian").
- **Label tombol:** kata kerja di depan, 1–3 kata, huruf kapital hanya di awal ("Lihat informasi", "Simpan draf", "Terbitkan", "Hubungi desa"). Tanpa "Klik di sini", tanpa tanda seru.
- **Judul:** huruf kapital hanya di awal kalimat dan nama diri ("Potensi desa", bukan "Potensi Desa"), kecuali nama "Desa Marga Mulya".
- **Tanggal:**
  - panjang "Kamis, 9 Oktober 2026";
  - pendek "9 Okt 2026";
  - waktu "09.30 WIB".
- **Angka:** pemisah ribuan titik, desimal koma ("1.250 jiwa", "54,7 ha"). Satuan setelah angka dengan spasi.
- **Pesan error:** sebut yang salah + cara memperbaiki ("Ukuran foto maksimal 2 MB. Pilih foto yang lebih kecil.").
- **Teks link:** deskriptif ("Selengkapnya", "Lihat semua informasi"). Untuk pembaca layar, tambahkan judul lewat teks visually-hidden ("Selengkapnya<span class="sr-only">: {judul}</span>").
- **Dilarang:**
  - lorem ipsum;
  - label UI berbahasa Inggris di situs publik ("Read more", "Learn more", "Get involved");
  - klaim yang tidak bersumber ("desa terbaik", "ribuan wisatawan");
  - tanda seru di UI;
  - emoji.

---

## 10. Aksesibilitas (tidak bisa ditawar)

- Kontras teks ≥ 4.5:1, teks besar (≥ 24px atau ≥ 19px 500) ≥ 3:1. `--color-faint` hanya untuk hint non-esensial.
- Status tidak hanya disampaikan lewat warna; selalu ada teks.
- Fokus terlihat di semua elemen interaktif (§3.1). Di atas foto, outline putih.
- Target sentuh minimal 40×40. Ikon 16 di dalam tombol tetap memakai area tombol ≥ 32 (sm) dengan jarak antar target ≥ 8.
- **Skip link** "Lewati ke konten": pil `primary sm` yang muncul di kiri-atas (jarak 12) saat fokus, z-index 100.
- Landmark: `header`, `nav` (`aria-label="Utama"`), `main`, `footer`. Satu `h1` per halaman (judul hero/halaman).
- Carousel (B3 mobile, B4): bisa digulir dengan keyboard, tombol ← → punya `aria-label`, tanpa autoplay.
- Gambar informatif wajib alt; gambar dekoratif `alt=""`.
- `prefers-reduced-motion` dihormati (§2.8).

---

## 11. Larangan meniru elemen referensi

Referensi dipakai untuk **gaya visual**, bukan isinya. Elemen berikut ada di gambar referensi tapi
**DILARANG** di EcoQuest karena palsu, di luar scope, atau menyiratkan data yang tidak ada:

| Elemen di referensi | Contoh | Alasan / pengganti |
|---|---|---|
| Rating & ulasan | Agrone "4.9★ 1200+ Customers Review" | Data palsu. Ganti dengan kartu angka kaca berisi statistik desa dari DB |
| Tumpukan avatar orang | Aeline "Join 15,000+ people", Vespa | Orang fiktif. Tidak ada pengganti |
| Logo partner / "Trusted by" | Aeline, hero kanopi | Klaim kemitraan palsu. Dihapus |
| Form email / newsletter | Aeline "Stay Inspired", "Join Us" | Fitur tidak ada di scope. Ganti dengan ubin lime "Hubungi desa" |
| Tombol putar video | Aeline "Watch Our Story" | Tidak ada video. Hanya bila admin mengunggah video (bukan Tahap 1) |
| Peta dengan pin lokasi | Brickwise | Lokasi belum terverifikasi (DS-01) |
| Widget cuaca / ketinggian / grafik rute | Mountain Harder Kulm | Data tidak tersedia. Ambil polanya (ubin info) saja |
| Angka pemanis ("100% for the planet", "+8%") | Aeline, laporan agrikultur | Hanya angka dari `village_statistics` dengan sumber |
| Badge notifikasi "8+" | D.CC | Tidak ada fitur notifikasi |
| Keranjang belanja, harga, rating produk | Agrone, Vespa, Brickwise | Bukan toko |
| Bendera / pemilih bahasa | Sunrock | Situs satu bahasa (Indonesia) |
| Objek 3D, foto model stok | CUBO | Bukan dokumentasi desa |

---

## 12. Keputusan

| # | Topik | Keputusan | Alasan |
|---|---|---|---|
| DS-01 | Hero beranda | Resep H1: foto desa penuh panel + kartu mengambang. **Tanpa peta.** | Lokasi administratif belum terverifikasi (Addendum A1). |
| DS-02 | Bingkai | *(Publik diganti DS-32: section tanpa panel.)* Publik: **panel bertumpuk** di kanvas (§7.1), juga di mobile (margin 8, radius 24). Admin: frame D.CC (§5.1). | Ciri terkuat referensi. |
| DS-03 | Daftar artikel admin | Tabel/list bergaya D.CC. Grid kartu hanya untuk galeri admin. | Judul panjang, perlu dipindai cepat. |
| DS-04 | Teknologi styling | CSS murni + custom properties di `public/assets/ds.css`. Tanpa Tailwind. | PRD §14.1, tanpa build Node di `vercel-php`. |
| DS-05 | Kit lama | Ganti total kit taste-skill (Literata, linen, biru). | Bertentangan dengan arah baru. |
| DS-06 | Gaya publik | Foto-dulu + bento eksploratif. Komponen tetap netral-pil-hairline. | Web profil desa: foto dokumentasi adalah daya tarik utama. |
| DS-07 | Warna ubin | `forest`, `lime`, `sage` hanya untuk ubin tint. Aksen UI tetap hijau daun. | Titik fokus tanpa mengotori UI. |
| DS-08 | Elemen palsu dari referensi | Dilarang (§11). | PRD §5.3: tidak mengarang fakta. |
| DS-09 | Nilai tunggal | Setiap token punya satu nilai per breakpoint, tanpa rentang. | Mencegah AI menebak. |
| DS-10 | Momen eksploratif | Tambah E1–E7 (§7.6) dengan anggaran kejutan: tepat 1 besar, maks 2 kecil per halaman, zona tanpa efek untuk navigasi, kontak, dan isi artikel. | User ingin layout se-eksploratif mungkin. Anggaran menjaga informasi tetap mudah dicari (bobot relevansi 40%). |
| DS-29 | Bahan cetak | Menu CMS "Bahan cetak": 4 kartu ringkasan §5.3 (berita terbit, agenda mendatang, nomor darurat, info penting aktif) lalu 2 kartu pola §5.5 berisi pratinjau langsung lembarnya (iframe `?pratinjau=1` tanpa bilah cetak, skala ±0,3). **Kabar Desa** (A4, `/admin/cetak/kabar-desa`): kepala logo + "Edisi {pekan ISO} · tanggal", judul `display` 64/500 "Kabar <span class=hl>Desa</span>" dengan dek kanan; info penting (bila aktif) memakai warna status (info/perhatian/darurat), bukan ubin; bento 12 kolom: ubin jangkar foto berita utama (sampul artikel, cadangan foto hero desa, pil "Foto ilustrasi" bila perlu; scrim, chip kategori, judul 30px), 1 ubin `forest` angka laporan warga selesai bulan ini + bar putih, ubin `sage` berita lain, ubin putih bergaris agenda (angka tanggal 40px), 1 ubin `lime` nomor darurat; kaki QR + alamat pendek. `?besar=1`: 1 berita lain, 3 agenda sebagai daftar, teks ≥17px. **Kartu warga** (`/admin/cetak/kartu-warga`): 10 kartu 85 × 55 mm per A4 dengan garis potong; kiri logo, "Simpan {desa} di layar HP kamu" (sorotan accent), 2 langkah bernomor, 2 nomor darurat; kanan foto hero desa inset radius 2,6 mm + scrim dengan QR di kartu putih mengambang (§4.5) dan alamat. QR digambar sekali lalu disalin. Tombol Cetak menunggu QR siap. Tanpa gradien dekoratif/animasi. | Permintaan user 7 Des: web juga terasa secara fisik oleh warga. Desain ulang 7 Des: ikut aturan bento (foto jangkar, maks 1 forest/1 lime) agar tidak terasa polos. |
| DS-30 | Ajakan notifikasi: kartu kecil khusus HP (≤767px, layar sentuh) di atas tombol Tanya Desa, muncul 6 dtk setelah halaman dibuka dan hilang sendiri setelah 60 dtk. Langkah 1 pasang aplikasi (prompt Android atau petunjuk manual / iPhone), langkah 2 di dalam aplikasi: aktifkan notifikasi darurat (izin browser hanya diminta lewat tombol). Tidak tampil lagi bila sudah aktif atau diblokir; Tombol tutup (x)/habis waktu menunda 3 hari. Versi ringkas ±110 px: satu baris teks, petunjuk pasang berikon (Bagikan `upload`, Tambah ke Layar Utama `square-plus`, menu `ellipsis-vertical`, `smartphone`, `plus`) dalam chip 28 px bg subtle, terlipat di balik tombol "Cara pasang". Semua HP: pasang aplikasi dulu; notifikasi diaktifkan dari kartu pembuka di dalam aplikasi. Kartu Darurat di /kontak dan "Kabari saya" tetap bisa berlangganan langsung di browser. Satu lingkaran lime untuk ikon lonceng. Pembukaan pertama dari Layar Utama: kartu di tengah layar (latar digelapkan 45%), lonceng 56 px, judul 20 px, satu tombol besar "Aktifkan notifikasi" dan tautan "Lewati"; muncul langsung tanpa jeda dan mengabaikan penundaan 3 hari, tidak pernah mengunci isi situs. |
| DS-31 | Bank sampah | **CMS** (menu "Bank sampah"): catat setoran (jenis, jumlah kg/liter, poin disalin dari tarif saat dicatat), kelola nasabah (nama panggilan, RT, HP opsional, kode `BS-` + 6 karakter otomatis tanpa 0/O/1/I), atur tarif poin per jenis, dan tukar poin dengan kunci agar saldo tidak bisa minus saat dua penukaran bersamaan; setoran yang poinnya sudah ditukar tidak bisa dihapus. **Kartu nasabah** 85 × 55 mm (pola kartu warga §DS-29) dengan QR ke `/layanan?bs=KODE#bank-sampah` (tautan lama `/kontak?bs=` diteruskan 301). **Cek tabungan** di `/layanan` (bagian "Bank sampah", lihat DS-34): masukkan kode atau pindai QR, tampil saldo poin, total kg, dan riwayat; dibatasi 20 permintaan/menit, nomor HP tidak pernah ditampilkan. **Beranda**: section "Dampak hijau desa" di antara Agenda dan Kabar, bento dengan 1 ubin foto jangkar, 1 ubin `forest` (total kg bulan ini), 1 ubin putih bergaris, 1 tombol `lime` ("Cek tabungan"), ubin `sage` peringkat RT; hanya satuan kg, tanpa nama nasabah. Data contoh berpil "Data contoh" dan dibuat lewat `php artisan db:seed --class=WasteBankSampleSeeder` (tidak ikut `DatabaseSeeder`). Ikon `recycle` (§2.7). | Permintaan user 8 Des: bank sampah desa yang bisa dicek warga dan dikelola admin lewat CMS tanpa mengorbankan privasi nasabah. |
| DS-32 | Kartu & kepadatan data | Kartu hanya untuk item berulang, ubin bento (maks 1 bento per halaman, beranda maks 2), form, hasil/status, dan grafik. Section publik tanpa panel putih, langsung di kanvas, dipisah ruang kosong dan kepala section (§7.1). Dilarang: kartu di dalam kartu, kartu untuk judul/paragraf/langkah/daftar sederhana, kartu menu yang mengulang navigasi, kartu kategori (ganti tab sticky). Beranda maks 4 angka; satu section = satu pertanyaan warga; satu jalan keluar per section. CMS: dasbor satu baris ringkasan + satu daftar tindak lanjut; daftar pakai tabel; form panjang = satu kartu dengan grup bergaris (§3.12). Menggantikan aturan panel bertumpuk DS-02 untuk situs publik. | Feedback juri IIT 2026 untuk tim 1234: landing page terlalu banyak data, CMS terlalu banyak kartu, kategori artikel sebaiknya tab. Pembanding: situs finalis yang dinilai "clean, compact" memakai section tanpa bingkai dan kartu hanya untuk item. Keputusan user 8 Des 2026. |
| DS-33 | Header halaman dalam | Setiap halaman dalam punya header bergambar dengan satu ide sendiri, bukan pola "judul di atas, foto di bawah": teks kiri (eyebrow, `display`, lead) + media kanan dalam grid `5fr / 7fr` (`.ph`). **Kontak** kartu pos: foto kantor `r-2xl` + cap pos `lime` berputar (22 dtk, teks melingkar nama desa) + kartu kaca status/telepon/email. **Layanan** tiket antrean: tiga tiket miring (putih, `lime`, `forest`) dengan takik dan garis sobek, berisi angka langsung, tegak saat hover. **UMKM** etalase berjalan: dua kolom foto produk bergerak berlawanan (28 dtk, berhenti saat hover) + label `lime` "Pesan via WhatsApp". **Galeri** polaroid: judul di tengah, 6 foto terbaru miring berbingkai putih dengan pin `lime`, jatuh berurutan. Beranda/Profil/Informasi tetap dengan headernya. Semua gerak mati pada `prefers-reduced-motion`; di HP media turun ke bawah teks (Galeri: 4 polaroid 2 kolom). Tanpa token baru. | Permintaan user 8 Des 2026: header Kontak, Layanan, UMKM, Galeri terasa janggal dibanding Beranda/Profil/Informasi; diminta desain eksploratif yang tidak seragam. |
| DS-34 | Halaman Layanan warga | `/layanan` (menu "Layanan", di antara UMKM dan Kontak) memuat yang *dikerjakan* warga: layanan surat, aspirasi (kirim + cek status `?kode=`, QR titik `?titik=`), dan cek tabungan bank sampah (`?bs=`) + daftar jenis sampah & poin, dengan tab sticky Surat · Aspirasi · Bank sampah. `/kontak` hanya cara menghubungi desa: alamat, jam, darurat, peta, tanya jawab. Tautan lama `/kontak?bs|kode|titik` diteruskan 301, anchor `#layanan/#aspirasi/#bank-sampah` diteruskan skrip di `<head>`. | Keputusan user 8 Des 2026: layanan, aspirasi, dan bank sampah kurang cocok di Kontak. |
| DS-35 | Profil untuk warga | Gaya DS-33/DS-32 tetap. Album **sejarah** (strip geser + chip tahun), **cita-cita** (visi + misi berbutir), **kompas wilayah** (batas 4 arah + fakta luas/dusun), **bagan perangkat desa**, **lembaga** (kartu berfoto + ajakan ikut), **fasilitas** (kartu berfoto, chip filter per jenis, tombol rute). Semua dari CMS (RowFields). Foto tiap bagian tidak saling mengulang di satu halaman. |
| DS-36 | Statistik desa | Kepala berfoto + angka di kaca. Satu blok grafik per bentuk data (StatShapes): kolom, cincin, waffle, piktogram, piramida usia (tahap usia di bawah grafik). Setiap grafik punya kalimat ringkas; tabel data bisa dilipat; kategori dikelompokkan per subjudul (DS-36b/c). |
| DS-37 | Halaman Potensi desa | `/potensi` (di luar navbar; dibuka dari Beranda "Kekayaan desa", footer, pencarian, Tanya Desa; `/profil#potensi|budaya|wisata|organisasi|umkm` dialihkan skrip). **Header** label hasil bumi: foto `r-2xl` + 3 label gantung (putih, `lime`, `forest`; lubang tali, potongan sudut, berayun 6 dtk, tegak saat hover; HP 2 label). **Unggulan** "Apa yang dihasilkan, berapa banyak, dan kapan?": indeks bernomor bergaris 1px (foto 96px `r` 18, jenis overline accent, nama, keterangan, angka 44px + satuan) + strip 12 bulan (musim `#A8C686`, bulan ini `forest`/garis accent) dan teks musim ("Mar–Apr", "Sepanjang tahun"); kotak `sage` "Bulan ini bisa ditemui". **Cerita** bento foto (wisata tinggi + budaya + organisasi) dengan chip putih "Waktu terbaik"/"Tampil" dari bulan musim; narasi UMKM tidak diulang. **Produk** 4 kartu UMKM (foto, harga, "Pesan via WhatsApp") + "Semua N usaha". **Peluang** ubin `forest` + tombol `lime` "Bicarakan dengan desa" dan daftar bernomor. Isi CMS Profil desa: daftar baris `unggulan` (nama \| jenis \| angka \| satuan \| bulan 1–12 \| keterangan) dan `peluang` (judul \| kebutuhan); bagian kosong disembunyikan. Gerak mati pada `prefers-reduced-motion`. Tanpa token baru. | Permintaan user 9 Des 2026: halaman potensi yang eksploratif dan informatif (apa, berapa, kapan, di mana membeli); navbar tetap 7 menu. |
| DS-38 | Halaman Informasi | **Header** split semula: teks + foto, 2 kartu tumpang kabar terbaru. Lalu bar tab kategori + kotak cari, **grid kartu 3 kolom**; halaman 1 tanpa filter: kartu pertama lebar (2 kolom, foto kiri + teks kanan). 14 kabar per halaman (halaman 1 genap 5 baris). Agenda di bawah grid. Artikel tanpa sampul memakai foto cadangan tetap per id (`foto.slots.artikel`). **Isi artikel**: garis kemajuan baca 3px accent, "Baca juga" mendahulukan kategori sama. Section di kanvas tanpa panel putih (DS-32). Tanpa token baru. | Permintaan user 9 Des 2026: papan pengumuman dan linimasa dibatalkan, kembali ke header semula + grid kartu; feedback juri (kategori sebagai tab). |
| DS-39 | Detail UMKM `/umkm/{id}` | **Head** split 6/6: "← Semua UMKM", eyebrow kategori, nama `display`, pemilik, cerita, daftar fakta (Jam buka, Lokasi, Cara pesan; garis atas `line`), tombol "Pesan lewat WhatsApp" + "Lihat menu"; foto 4:5 `r-2xl` dengan label harga `lime`. **Menu** "Mau pesan apa?": 2 kolom (HP 1), baris = nama + keterangan, garis titik, harga tebal, tombol WA bulat per item (pesan terisi nama item). **Usaha warga lainnya**: 3 kartu foto, kategori sama didahulukan. Kartu di /umkm mendapat tautan "Lihat menu · n pilihan". Label: Menu (kuliner), Daftar produk, Layanan & tarif (jasa). Diisi dari Admin › UMKM (satu baris "Nama \| Harga \| Keterangan"). Tanpa token baru. | Permintaan user 9 Des 2026: isi menu makanan dan pendalaman isi UMKM. |
| DS-40 | Layanan: isi & alur | Gaya DS-33/DS-32 tetap. **Surat**: alur 4 langkah (bulatan `lime` 40px bernomor + garis putus, HP vertikal; status buka/tutup di langkah 2), setiap surat `<details>` di daftar bergaris: nama, pil lama proses, pil "Gratis" (`accent-soft`), pil "n syarat" → "x/n siap" (`lime` bila lengkap); isi: "Dipakai untuk", **checklist syarat** (tersimpan di HP, localStorage), catatan, tombol "Tanya lewat WhatsApp". **Aspirasi**: 3 angka di panel hijau (pesan masuk, % ditanggapi, rata-rata hari dibalas `lime`), daftar "Suara warga yang sudah dijawab" (2 kolom: kutipan pesan / balasan dengan garis kiri `lime`), hanya yang ditandai admin dan sudah dibalas, tanpa identitas. **Bank sampah**: "Cara ikut" 4 langkah vertikal + jadwal setor (baris ber-ikon `lime`) di kiri, "Tukar poin dengan apa?" (daftar bergaris + bar `lime` sesuai poin) di kanan. Tab **Tanya jawab** menuju `/kontak#tanya` (FAQ hanya satu, gaya DS-22 di Kontak). CMS: `services` jadi `Nama \| Syarat \| Lama \| Biaya \| Dipakai untuk \| Catatan` (format lama tetap terbaca), `waste_days`, `waste_rewards`, centang contoh di Admin › Aspirasi. Tanpa token baru. | Permintaan user 9 Des 2026: alur jelas dan pendalaman isi Layanan, desain dipertahankan. |
| DS-41 | Galeri: album & keterangan | Gaya DS-33/E5/bento tetap. Foto galeri punya **album, tanggal foto, tempat** (opsional, admin; album saran `MediaAsset::ALBUMS`). Strip kartu album (sampul, jumlah, rentang bulan; `?album=`, aktif = garis lime, geser di HP). "Semua" = bento; satu album = grid rata 4 kolom urut tanggal dengan pil tanggal. Keterangan foto + tanggal · tempat; lightbox meta "Album · tanggal · tempat". Penutup: 3 poin foto yang dicari + tombol ke formulir warga di Layanan. |
| DS-42 | Beranda: jalan pintas warga | Bagian lama tetap. Baru: **Butuh apa hari ini?** (6 pintasan, grid bergaris 3 kolom / 2 di HP, ikon bulat `lime`, angka dari data) di bawah strip angka; **Jajan dan belanja di desa** (4 usaha dengan menu terbanyak: foto + harga menu pertama `lime`, "Lihat menu"); **Suara warga didengar** (panel hijau `.asp__stats` + 1 contoh `.asp-ex` tanpa identitas); **Album kegiatan** (kartu `.gal-album` dari Galeri) sebelum footer. Bagian kosong disembunyikan. Partial bersama: `asp-example`, `gallery-albums`; data: `Aspiration::publicStats/publicExamples`, `MediaAsset::galleryAlbums`. |
| DS-43 | CMS ringkas (feedback juri) | **Dasbor**: panel `forest` (tanggal, sapaan, 1 kalimat jumlah tugas) berisi **4 angka** yang menjadi link daftar terfilter (aspirasi menunggu balasan, dalam `lime` bila >0; artikel draf; agenda 7 hari; data masih contoh), lalu **satu** kartu "Perlu ditindaklanjuti" (aspirasi menunggu balasan terlama dulu, aspirasi diproses, draf, item belum lengkap; tiap baris satu tombol aksi). **Artikel**: kategori = sub-menu kiri (HP: chip geser), bukan kartu. **Editor isi tanpa Markdown**: kotak WYSIWYG (Paragraf · Subjudul · Daftar poin · urungkan) yang tetap menyimpan format teks yang sama (`## `, `- `); tempel teks dibersihkan. **Form**: satu kartu tulis + satu kartu samping dengan grup bergaris (`.side-grp`/`.fgrp`); kategori artikel berupa pil pilihan. **Kontak & situs**: satu kartu form + menu lompat sticky (menandai bagian aktif, menyebut di mana tampil). **Aspirasi**: percakapan (pesan warga abu, balasan `forest`), status notifikasi HP pengirim, balasan cepat, tombol "Kirim balasan" dan "Kirim & tandai selesai"; membalas pesan Diterima otomatis jadi Diproses; pesan sukses menjelaskan apakah notifikasi terkirim. Deret angka di halaman lain = satu strip bergaris, bukan kartu terpisah. Zona hapus = baris garis putus, bukan kartu. |
| DS-44 | Surat online (warga) | Section sendiri `#surat-online` sebelum daftar surat kantor: satu ubin `forest` (pil lime "Baru", judul, 3 langkah, tombol lime "Ajukan surat online" + "Cek status surat", mock HP WhatsApp berisi surat jadi + tiket status lime); tab halaman "Surat online". Tombol "Ajukan online" juga di tiap surat `#layanan`. Formulir `/layanan/surat/ajukan`: satu kartu putih, tiga grup bergaris (surat apa · data pemohon · keperluan & lampiran), pil pilihan surat yang membuka syaratnya; samping panel `forest` 3 langkah berilustrasi + catatan `sage`. Setelah kirim: kode SR- besar + salin. Cek status menerima MM-/SR-: 3 langkah (Diajukan · Diperiksa/Perlu perbaikan · Siap), catatan petugas sebagai gelembung, unduh dengan 4 angka terakhir NIK. NIK/WA tidak pernah tampil publik. |
| DS-45 | Surat online (CMS) | Menu "Surat online" + badge; tab di dasbor. Kotak masuk = baris inbox aspirasi dengan pil status (token info/danger/sage). Detail: kiri data pemohon (NIK lengkap hanya di sini) + lampiran; kanan panel sticky: status (catatan wajib untuk Perbaikan) → 1 Cetak draf berkop → 2 Unggah surat jadi (PDF/foto ≤4 MB) → Kirim lewat WhatsApp (link unduh bertoken, tampil sekali; link baru membatalkan yang lama). |
| DS-28 | QR lapor per titik | Admin menambah tempat di Kontak & situs ("Nama \| koordinat", koordinat opsional, maks 20). QR berisi alamat pendek `/lapor/{slug}` yang membuka formulir aspirasi dengan catatan `sage` tenang (lingkaran putih + ikon pin accent, overline "Dilaporkan dari titik QR", nama tempat, tautan "Bukan di sini?"; tanpa tekstur/gerak karena zona formulir) dan pin peta terisi. Menu CMS "QR lapor": 3 kartu ringkasan §5.3 (laporan lewat QR, titik terpasang /20, persen + meter), kartu "Laporan per titik" berisi baris peringkat bernomor dengan meter (bar teratas accent, "Titik lama" pakai `pill--draft`), lalu lembar "Kode QR siap cetak" pola §5.5 (kartu padding 8, panggung gambar radius 12, QR putih dengan sudut pemindai tipis, pill jumlah laporan, tombol ikon Cetak/Salin; QR umum di panggung `sage`; kartu "Tambah titik" garis putus). Hover kartu hanya mengganti garis. Poster A4 bento: 1 ubin `forest` (judul 72px weight 500 "Ada yang rusak di sekitar sini?"), ubin QR putih bergaris dengan sudut pemindai, 1 ubin `lime` nama tempat, ubin `sage` 3 langkah bernomor, kaki halaman alamat pendek; tanpa gradien/animasi; tombol Cetak menunggu QR siap. | Permintaan user 7 Des: laporan langsung dari tempat kejadian, bahan demo final. Desain ulang 7 Des agar patuh aturan ubin (maks 1 forest/1 lime) dan tanpa tekstur. |
| DS-27 | Notifikasi balasan aspirasi | Formulir aspirasi: kotak `accent-soft` "Kabari saya lewat notifikasi saat dibalas" (ikon lonceng forest+lime, tercentang). Saat admin membalas/mengubah status, HP pengirim menerima "Pengaduan MM-XXXX sudah dibalas" / "sedang diproses" / "selesai ditindaklanjuti"; isi balasan tidak lewat layanan push, notifikasi membuka Kontak dengan kode terisi. Kartu terkirim dan kartu status punya tombol "Kabari saya" untuk pesan lama. Panel hijau menampilkan chip "Pesan saya di HP ini" (5 kode terakhir, localStorage). Tombol "Matikan notifikasi darurat" hanya mencabut siaran darurat. | Warga tahu kapan dibalas tanpa mengecek kode. |
| DS-26 | Editor baris CMS | Daftar di Kontak & situs (nomor darurat, layanan, tips, titik peta, APBDes, tanya jawab) diisi per baris: kartu abu dengan nomor urut sage, label kecil di atas tiap kolom, tombol naik/turun/hapus, tombol "+ Tambah …" dan hitungan n/maks. Nominal rupiah otomatis bertitik. Penyimpanan tetap teks "a \| b" (`App\Support\RowFields`), sehingga halaman publik tidak berubah. Pesan galat menyebut barisnya: "Pos ke-2: …". | Admin tidak perlu menghafal format garis tegak. |
| DS-25 | Info penting + riwayat | Menu CMS sendiri: kartu "Sedang tayang" (garis kiri warna tingkat, tombol Hentikan sekarang), pilihan durasi berupa ubin (30 menit … 7 hari, tanggal & jam, sampai dihentikan; terpilih = forest), pratinjau bar langsung, riwayat dengan status Tayang/Selesai/Dihentikan dan tombol hapus berkonfirmasi. Info baru menggantikan yang sedang tayang. Kontak #darurat: garis waktu "Riwayat info penting" (5 terakhir). | Admin mudah mengatur kapan info berakhir. |
| DS-24 | Notifikasi darurat | Kartu `forest` + ikon lonceng lime di bawah nomor darurat: Android langsung minta izin; iPhone yang belum dipasang ke Layar Utama melihat 3 langkah (Safari → Bagikan → Tambahkan ke Layar Utama). Push tanpa isi: service worker mengambil `/info-penting.json` lalu menampilkan judul "Darurat · Desa Marga Mulya" + pesan. CMS: centang "Kirim juga sebagai notifikasi" (default aktif), tiap info dikirim sekali. Hanya alamat layanan push (Google, Mozilla, Apple, Microsoft) yang diterima. | Permintaan user 1 Des: info darurat langsung sampai ke HP warga. |
| DS-23 | Card digabung | Bagian putih berurutan memakai satu `.panel-group` (garis tipis antarbagian): Beranda agenda+kabar, Informasi agenda+daftar, Kontak darurat..peta dan aspirasi+tanya jawab. Hero, footer, dan bagian transparan tetap terpisah. Panel hijau Suara warga setinggi formulir, diisi tips laporan. | Mengurangi kesan terlalu banyak card. |
| DS-22 | Keselamatan, laporan & asisten | **Darurat & peringatan dini** (Kontak `#darurat`): ubin merah `danger-fg` untuk nomor utama (112) dengan cincin berdenyut, ubin putih per nomor (CMS `emergency_numbers`, "Nama \| nomor"), kantor desa ubin sage; panel peringatan dini dari `/peringatan-dini.json` (Open-Meteo + BMKG, cache 20 menit): lencana Aman hijau / Waspada kuning / Siaga merah, 6 ubin indikator; panas/UV hanya menaikkan status di tingkat Siaga; satu baris status di kartu cuaca Beranda. **QR** menuju `/kontak#aspirasi`. **Laporan**: ubin putus-putus "Tambah foto" & "Tandai lokasi" (peta Leaflet, pin merah), foto dikodekan ulang di browser dan metadata JPEG dibuang di server, foto privat (hanya CMS). **Tanya jawab**: daftar pertanyaan bernomor (aktif = sage) + panggung jawaban `forest` besar dengan nomor raksasa lime 10%; di HP akordeon. **Belanja per bidang**: kalimat "Dari setiap Rp100 … RpN untuk …" dengan sorotan lime + grafik 100 kotak (pembulatan sisa terbesar), legenda menyorot kotaknya. **Tanya Desa** `/tanya-desa`: tata letak tenang (bukan gelembung warna-warni), topik di kiri, percakapan di kanan; pesan warga gelembung `ink`, jawaban teks biasa dengan avatar logo sage; tombol pelucur `forest` + ikon lime di kanan bawah halaman lain. | Permintaan user 30 Nov: keselamatan warga, laporan kerusakan, AI yang tidak norak. |
| DS-21 | Keterbukaan & akses | **Info penting** (bar bulat di atas semua halaman, dari Kontak & situs: pesan ≤200, tingkat Info `forest`/Perhatian `sample`/Darurat `danger` dengan denyut ikon, tanggal akhir WIB, bisa ditutup dan muncul lagi bila isinya berubah). **Unduh data (CSV)** di `#data-desa` (UTF-8 BOM, pemisah `;`, desimal koma). **Dana desa (APBDes)** di Profil `#apbdes` dari baris "Pendapatan/Belanja \| pos \| nominal": ubin `forest` pendapatan vs belanja + sisa/defisit lime, donat belanja per bidang (palet `VillageCharts::COLOURS`), batang sumber pendapatan; tanpa label contoh per bagian (DS-14). **Teks besar** (tombol di footer dan menu HP, `zoom:1.15` untuk isi, navbar tetap; peta membatalkan zoom). **QR website** di Kontak (kartu sage, QR `forest` SVG, unduh PNG 1024 untuk dicetak). **PWA** (manifest + ikon M-Warga, service worker: halaman selalu dari jaringan dulu, salinan offline; CMS, formulir, data warga `no-store` tidak disimpan). | Fitur tambahan 30 Nov: transparansi (SDG 16), akses warga lanjut usia, promosi offline di balai desa. |
| DS-20 | Warga & usaha | **Agenda desa** (tabel `agendas`; bento `.agd`: agenda terdekat besar di ubin `forest` dengan ubin tanggal lime + hitung mundur, berikutnya ubin tanggal `accent-soft`; tombol Simpan ke kalender Google; di Beranda 3, di Informasi sampai 8; lewat = otomatis hilang; jam WIB). **Direktori UMKM** `/umkm` (tabel `businesses`; kartu foto, kartu pertama yang terlihat melebar 2 kolom, label produk `accent-soft`, harga, lokasi, tombol Pesan ke WhatsApp; filter kategori tanpa muat ulang + ?kategori; CTA `forest` daftar usaha). **Aspirasi warga** (Kontak `#aspirasi`, tabel `aspirations`; ubin `forest` alur 3 langkah + cek status kode MM-XXXXXX dengan progres lime dan balasan; formulir kategori ubin radio, pesan wajib 15–2000 huruf, nama/kontak/RT opsional dan tidak pernah tampil; jebakan bot + batas 5/jam; CMS kotak masuk berstatus dengan lencana jumlah baru). | Fitur nomor 5–7: memperkuat SDG 8 dan 16 dan menyamai/melampaui fitur peserta lain. |
| DS-19 | Fitur hidup | **Peta desa** (Kontak, panel `.vmap`: daftar bernomor + jarak dari titik pertama + rute Google Maps, peta Leaflet/OSM dimuat saat mendekati layar, penanda pin bernomor `forest`/`lime`; titik dari pengaturan `map_points`, pusat `map_center`). **Cuaca** (kartu kaca `.wx` di hero Beranda, Open-Meteo dari browser untuk `map_center`; gagal = tersembunyi). **Desa dalam angka** (Profil, bento `.dna`: donat lahan, perbandingan total + 2 bagian di ubin `forest`, batang; dipilih dari bentuk data, palet papan identitas). **Pencarian** `/cari` (pil cari besar, saran dari data, hasil berkelompok, `<mark>` lime; ikon cari di pil navigasi, Ctrl K, kolom cari di menu HP). | Bersaing dengan peserta lain lewat fitur yang terasa hidup tanpa AI dan tanpa tabel baru. |
| DS-18 | Konten Kontak dari CMS | Tips "Sebelum datang" (`visit_tips`, satu per baris) dan tanya jawab (`faq`, "Pertanyaan \| Jawaban" per baris, maks. 10) pindah dari template ke Pengaturan → Kontak & situs. Baris dibuat otomatis dengan isi awal bila belum ada; dikosongkan = bagian disembunyikan. | Ketentuan lomba: konten dikelola lewat CMS, tidak di-hardcode. |
| DS-17 | Logo M-Warga | Wordmark diganti lockup logo persis dari papan identitas user (ikon + `margamulya` Inter Bold + ®), tanpa kotak, warna `forest`/putih. Judul hero: "**[Kabar]** Marga Mulya / di satu tempat" (baris pertama `nowrap`; lebar kata meluncur 0,55s agar nama desa tidak melompat; di HP ukuran judul = min(40px, (100vw − 56px) / 9,6) supaya baris terpanjang muat) dengan kata tebal 700 yang bergantian Kabar → Data → Potensi tiap 2,6 detik (gaya *rotating text*): huruf jatuh dari atas satu per satu (stagger 30ms, pegas 0,6s), kata lama keluar ke bawah. Kalimat lengkap ada di `sr-only`; reduced motion = kata pertama diam. Isi artikel mendukung `## ` subjudul dan label tebal di daftar. | Permintaan user: logo web diganti identitas baru. |
| DS-16 | Motion & kartu statistik | Motion §2.8 diperluas: angka menghitung naik, batang tumbuh, reveal grup. Gambaran umum Profil jadi layout `.ov`. Statistik admin dari tabel ke ringkasan + ubin kategori + kartu (§5.8). | Permintaan user: web terasa hidup, Gambaran umum kurang tertata, Statistik admin terlalu klasik dan nilai tersembunyi di mobile. |
| DS-15 | Kontak eksploratif | Kontak = kepala + aksi cepat (telepon, email, petunjuk arah) → panel foto besar dengan alamat sebagai judul + kartu kaca (status hidup, telepon, email) → grafik minggu jam layanan (pita 06.00–18.00, hari ini disorot, garis "Sekarang") → daftar layanan bernomor + kartu lime "Sebelum datang" → tanya jawab (`<details>`) + kartu forest kabar desa. Daftar layanan dikelola admin lewat pengaturan `services` ("Nama | Persyaratan" per baris). | Permintaan user: Kontak kurang eksploratif. Layanan & persyaratan menambah relevansi bagi warga (bobot 40%). |
| DS-14 | Pemberitahuan konten contoh | **Satu** pemberitahuan di footer (kotak sage, ikon `info`): semua angka, teks, kontak, jadwal, pengumuman adalah contoh dan foto adalah ilustrasi Unsplash, plus tautan Kredit foto. Tidak ada pil/label per ubin, per foto, atau per section. Konten kosong diisi teks contoh. | Keputusan user: label di banyak tempat mengganggu desain. Kejujuran tetap terjaga lewat pemberitahuan tunggal yang muncul di setiap halaman. |
| DS-13 | Halaman admin & jadwal | Peta halaman admin lengkap (§5.8). Jam layanan disimpan terstruktur di kunci baru `service_hours` (JSON per hari) dengan editor §5.9. `office_hours` jadi catatan tambahan. | E6 butuh jadwal yang bisa dihitung. Tanpa peta halaman, AI harus menebak isi Dasbor, Statistik, Profil, dan Pengaturan. |
| DS-12 | Tema | **Terang saja.** Tanpa mode gelap, tanpa `prefers-color-scheme: dark`, tanpa toggle tema. Atur `color-scheme: light` di `:root` dan `<meta name="color-scheme" content="light">`. | Foto, scrim, kaca, dan ubin lime dirancang untuk latar terang. Mode gelap butuh desain ulang tersendiri, di luar scope lomba. |
| DS-11 | Sumber foto pratinjau | Pratinjau memakai foto Unsplash (lisensi Unsplash), tetap berlabel "Foto ilustrasi" + kredit. Situs produksi tetap memakai foto desa dari CMS. | Stok Wikimedia kurang cocok untuk menguji art direction. |

---

## 13. Implementasi

- **Pratinjau visual v1.0:** https://claude.ai/artifact/XoueDD9mUYnWgPGoiM8jby (H1, B1, B2, B3, B5, H3, B6, B7, footer, lembar komponen, admin). Diuji di 1366px dan 375px.
- **Pelajaran dari pratinjau:**
  - reset wajib berisi `[hidden]{display:none!important}`, karena tanpa itu lightbox/drawer ber-`display:flex` langsung tampil;
  - sel tabel/grid yang berisi teks elipsis wajib `min-width:0`;
  - kartu ringkasan admin di mobile 2 kolom;
  - aturan span ubin bento wajib dibatasi ke `.bento .tile`, bukan `.tile` global. Kalau tidak, ubin di grid lain (strip B1, ubin lime B5) ikut melebar dan membuat kolom bayangan di mobile;
  - setiap pembungkus panel (mis. `<main>` di dalam `.page`) wajib memakai flex-column + gap yang sama (12/8px). Tanpa itu, panel di dalamnya menempel 0px sementara panel di luarnya berjarak, sehingga jaraknya tampak tidak konsisten;
  - E1/E4 (View Transitions) dan E5 sudah diuji di Chrome. Status E6 dihitung dengan `Intl.DateTimeFormat` zona `Asia/Jakarta`.
- **File CSS:** `public/assets/ds.css`, urutan: token → reset → tipografi → komponen dasar → komponen publik → komponen admin → overlay → layout/bento → utilitas `.sr-only`. Dimuat oleh `site/layout` dan `admin/layout`; file CSS lama dilepas.
- **Font:** `<link>` Google Fonts Geist `wght@400;500;600&display=swap` + `preconnect`.
- **Ikon:** komponen Blade `resources/views/components/icon.blade.php` berisi map nama → path SVG Lucide (hanya ikon di §2.7).
- **Kelas (BEM ringan, tanpa utility class):** `.panel`, `.btn .btn--primary .btn--sm`, `.field .field__label .field__help .field__error`, `.input`, `.search`, `.tabs .tabs__item`, `.pill .pill--published`, `.chip .chip--on-photo`, `.card`, `.card-article`, `.tile .tile--S .tile--photo`, `.bento .bento--b2`, `.float-card`, `.glass-card`, `.nav .nav--overlay`, `.footer`, `.sidebar`, `.table`, `.dialog`, `.toast`, `.lightbox`, `.empty`.
- **JavaScript** (vanilla, satu file `public/assets/ds.js`, `defer`):
  - navbar scroll;
  - menu mobile & drawer admin;
  - dialog;
  - toast;
  - lightbox;
  - carousel ← →;
  - shortcut `Ctrl K`;
  - reveal ubin;
  - E4 bento mengembang, E5 fallback rAF + fokus keyboard, E6 status jam layanan (E1, E3, dan E7 cukup CSS);
  - peringatan form belum disimpan.

  Semua fitur harus tetap bisa dipakai tanpa JS (progressive enhancement).
- **Urutan kerja:**
  1. token + komponen dasar;
  2. panel + navbar + footer;
  3. Beranda;
  4. admin (layout, sidebar, dasbor, tabel, form);
  5. halaman publik lain;
  6. overlay.
- **Verifikasi tiap halaman:**
  - uji lebar 360, 430, 768, 1366, 1440;
  - tidak ada scroll horizontal;
  - kontras teks di atas foto lulus;
  - navigasi keyboard lengkap.
