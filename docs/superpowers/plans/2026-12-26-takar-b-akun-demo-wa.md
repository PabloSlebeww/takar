# Takar B: Akun, orientasi, demo, dan WhatsApp yang jujur Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pemilik usaha bisa daftar dan mulai dari nol, juri bisa mencoba lewat akun demo sendiri, dan alur tagihan WhatsApp di layar sesuai yang benar-benar terjadi.

**Architecture:** Breeze register/login/reset dipakai, ditambah orientasi 4 langkah untuk akun kosong. Akun demo = `users.is_demo` yang diisi `IsiDemo` (rencana A). Sapaan ("Ibu"/"Bapak"/nama) dibagikan sebagai prop dan dipakai helper di semua teks. Tagihan WhatsApp tetap `wa.me` yang diketuk pemilik; pesan memuat tautan nota bertanda tangan untuk toko.

**Tech Stack:** Laravel 12 (Breeze, signed routes, throttle, scheduler), Inertia React, pengirim email SMTP/Resend.

**Spec:** `docs/superpowers/specs/2026-12-23-takar-arsitektur-skema-design.md` "Amandemen 26 Desember 2026" butir 6–8. Butuh rencana A selesai.

## Global Constraints

- Akun demo hanya dikenali dari `users.is_demo`, bukan pola email.
- Di akun demo, tautan WhatsApp = `https://wa.me/?text=…` (tanpa nomor). Di akun biasa = `https://wa.me/{no_whatsapp}?text=…`.
- Tidak ada teks yang menyebut agen mengirim WhatsApp sendiri.
- Teks UI Bahasa Indonesia, sentence case, tanpa em dash; ikuti `docs/DESIGN.md`.
- Commit di `master` repo Takar, akhiri dengan `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Berkas milik agen lain yang diubah (perlu persetujuan): `resources/js/Pages/Auth/Login.jsx`, `resources/js/Pages/Auth/Register.jsx`, `resources/js/Pages/Pengaturan/Edit.jsx`, `config/takar.php`, `resources/js/Components/Takar/NotaTagihan.jsx`.

## Review Focus

- Akun baru tanpa produk/toko membuka setiap halaman lewat URL langsung: tidak ada galat, ada keadaan kosong dengan langkah berikutnya. Tes di Task 2.
- Bot memanggil "Coba demo" berulang: 10 akun per jam per IP, lalu 429. Tes di Task 3.
- Tautan nota dibuka toko setelah tagihan ditolak atau diganti: menampilkan "Nota ini sudah tidak berlaku", bukan angka lama. Tes di Task 4.
- Pemilik mengetuk "Kirim lewat WA" lalu batal di WhatsApp: tagihan tetap "Disetujui" sampai pemilik mengonfirmasi terkirim. Tes di Task 4.
- Lupa kata sandi di production: email reset benar-benar terkirim. Verifikasi di rencana C Task 3.

---

### Task 1: Sapaan pemilik dari pengaturan

**Files:**
- Modify: `app/Http/Middleware/HandleInertiaRequests.php` (prop `sapaan`), `resources/js/lib/format.js` (helper), 18 berkas JSX yang memuat kata "Ibu" (`grep -rlw Ibu resources/js`), 12 teks di `app/` (`grep -rnw Ibu app`), `resources/js/Pages/Pengaturan/Edit.jsx` (pilihan sapaan), `app/Http/Controllers/PengaturanController.php`
- Test: `tests/Feature/SapaanTest.php`

**Interfaces:**
- Produces: kolom `pengaturan_usaha.sapaan` (`ibu`, `bapak`, `nama`; bawaan `ibu`); prop Inertia `sapaan: {panggil: 'Ibu'|'Bapak'|<nama>}`; helper JS `panggil(sapaan)` dan PHP `Ringkasan::panggil(array $pengaturan): string`.

- [ ] **Step 1: Write the failing test:** pengaturan sapaan `bapak` → props halaman Beranda `sapaan.panggil === 'Bapak'`; teks catatan agen dari server (mis. kartu Agen "Menunggu persetujuan …") memakai "Bapak"; `grep -rnw "Ibu" resources/js app --include=*.jsx --include=*.php` di luar helper dan data contoh = kosong (tes membaca berkas).
- [ ] **Step 2:** `php artisan test --filter=SapaanTest` → FAIL.
- [ ] **Step 3:** Implementasi; Pengaturan bagian Usaha mendapat segmented "Ibu / Bapak / Nama saya".
- [ ] **Step 4:** `php artisan test` → PASS. **Step 5:** Commit `feat: sapaan pemilik bisa diatur`.

### Task 2: Daftar akun dan orientasi untuk akun kosong

**Files:**
- Modify: `resources/js/Pages/Auth/Register.jsx` (gaya Takar seperti Login), `app/Http/Controllers/Auth/RegisteredUserController.php` (membuat `pengaturan_usaha` kosong), `routes/web.php`
- Create: `app/Http/Controllers/OrientasiController.php`, `app/Http/Middleware/PerluOrientasi.php`, `resources/js/Pages/Orientasi/Index.jsx`, `tests/Feature/OrientasiTest.php`
- Modify: setiap halaman yang belum punya keadaan kosong (cek dengan tes Step 1)

**Interfaces:**
- Produces: `GET /mulai` (`orientasi.index`), `POST /mulai/{langkah}` untuk `usaha` (nama usaha, nama, sapaan, WA), `produk` (minimal 1 produk), `toko` (minimal 1 toko, titipan awal opsional), `selesai`. Middleware `PerluOrientasi` mengarahkan akun bukan demo yang belum `pengaturan_usaha.orientasi_selesai_at` ke `/mulai`.

- [ ] **Step 1: Write the failing tests:** daftar akun baru → redirect `/mulai`; menyelesaikan 4 langkah → Beranda; akun baru dengan orientasi selesai tapi tanpa kiriman: `get` ke 11 halaman (`dashboard`, `laporan.index`, `agen.index`, `persetujuan.index`, `tagihan.index`, `kiriman.index`, `rekomendasi.index`, `toko.index`, `produk.index`, `riwayat.index`, `pengaturan.edit`) → 200 tanpa galat dan props keadaan kosong (mis. `toko` kosong, `tugas` kosong).
- [ ] **Step 2:** FAIL. **Step 3:** Implementasi orientasi satu kolom (kartu per langkah, progres 1–4, tombol "Lewati dulu" hanya untuk titipan awal). **Step 4:** PASS; cek browser 1440 dan 390 dari daftar sampai Beranda kosong.
- [ ] **Step 5:** Commit `feat: daftar akun dan orientasi`.

### Task 3: "Coba demo", mulai ulang, dan pembersihan

**Files:**
- Create: `app/Http/Controllers/DemoController.php`, `app/Console/Commands/BersihkanDemo.php`, `tests/Feature/DemoTest.php`
- Modify: `routes/web.php`, `routes/console.php`, `resources/js/Pages/Auth/Login.jsx`, `resources/js/Layouts/TakarLayout.jsx` (menu profil), `app/Support/Ringkasan.php` (`wa()` per akun), `config/takar.php`, `tests/Feature/MasukTest.php`

**Interfaces:**
- Consumes: `IsiDemo::isi(User, CarbonInterface)` (rencana A).
- Produces: `POST /demo` (`demo.mulai`, guest, `throttle:10,60`) membuat `User{name:'Naffy', email:'demo-'.Str::lower(Str::random(10)).'@demo.takar', password: acak, is_demo:true}`, mengisi data, login, redirect Beranda; `POST /demo/ulang` (`demo.ulang`, hanya `is_demo`, selain itu 403) menghapus semua data akun lalu mengisi ulang; perintah `takar:bersihkan-demo` (harian) menghapus akun demo `created_at < now()->subDays(7)` beserta berkas fotonya di disk; `Ringkasan::wa(string $nomor, string $pesan, bool $netral): string`. Akun demo tetap di `config('takar.demo')` dihapus dari layar login (diganti tombol).

- [ ] **Step 1: Write the failing tests:** dua `post('/demo')` dari dua sesi → dua akun `is_demo` berbeda, masing-masing berisi 15 toko; panggilan ke-11 per IP → 429; user biasa `post('/demo/ulang')` → 403; akun demo setelah mengubah data → `post('/demo/ulang')` → data kembali; `BersihkanDemo` menghapus akun 8 hari + barisnya + berkas `Storage::fake` miliknya, akun 1 hari tetap; `Ringkasan::wa('6281200000100','Halo', true) === 'https://wa.me/?text=Halo'` dan `false` → `'https://wa.me/6281200000100?text=Halo'`.
- [ ] **Step 2:** FAIL. **Step 3:** Implementasi. Login: tombol utama "Coba demo" + tautan "Daftar akun"; kartu kredensial demo dihapus. Menu profil akun demo: "Mulai ulang data demo" (dialog `Konfirmasi`). `MasukTest` disesuaikan (kartu demo tidak ada; keluar lalu masuk lagi → data tetap).
- [ ] **Step 4:** PASS. **Step 5:** Commit `feat: coba demo per pengunjung`.

### Task 4: Tagihan WhatsApp sesuai kenyataan

**Files:**
- Create: `app/Http/Controllers/NotaPublikController.php`, `resources/js/Pages/NotaPublik.jsx`, `tests/Feature/NotaPublikTest.php`
- Modify: `routes/web.php`, `app/Support/Ringkasan.php` (`pesanTagihan` mendukung `{tautan_nota}`), `resources/js/Pages/Persetujuan/Index.jsx` (status dan lampiran di pratinjau chat, konfirmasi terkirim), `resources/js/Pages/Tagihan/Index.jsx`, `resources/js/Pages/Pengaturan/Edit.jsx` (variabel baru), `app/Http/Controllers/PersetujuanController.php`, `app/Http/Controllers/TagihanController.php`

**Interfaces:**
- Produces: `GET /n/{invoice}` bertanda tangan (`URL::signedRoute('nota.publik', …)`, tanpa kedaluwarsa, tanpa login) menampilkan nota baca-saja (tanpa harga modal); bila tagihan `rejected` atau diganti → "Nota ini sudah tidak berlaku. Hubungi {usaha} untuk nota terbaru."; variabel templat `{tautan_nota}`; `POST /tagihan/{invoice}/terkirim` (`tagihan.terkirim`) dipanggil hanya dari dialog konfirmasi.
- Teks pratinjau chat (menggantikan `KIRIM` di Persetujuan): draf → "Terkirim setelah {panggil} setujui dan ketuk Kirim lewat WA" ({panggil} dari helper Task 1); disetujui → "Disetujui. Ketuk Kirim lewat WA untuk membuka WhatsApp"; terkirim → "Ditandai terkirim lewat WhatsApp"; lunas → "Terkirim dan sudah dibayar"; ditolak → "Ditolak, tidak dikirim". Lampiran di gelembung → "Tautan nota {kode}" (bukan file).

- [ ] **Step 1: Write the failing tests:** tautan bertanda tangan menampilkan total dan item tanpa `harga_modal`; tanda tangan diubah → 403; tagihan ditolak → teks tidak berlaku; membuka tautan WA tidak mengubah status (status tetap `approved`); `post(route('tagihan.terkirim'))` → `sent` + `dikirim_at` + riwayat; pesan tagihan memuat URL `/n/`.
- [ ] **Step 2:** FAIL. **Step 3:** Implementasi. Setelah tautan WA dibuka, tampil dialog "Sudah terkirim ke {toko}?" dengan "Sudah terkirim" dan "Belum". Templat bawaan baru menambah baris `Lihat nota: {tautan_nota}`.
- [ ] **Step 4:** PASS; cek browser: pratinjau chat, dialog konfirmasi, buka `/n/...` di jendela penyamaran (tanpa login) di 390.
- [ ] **Step 5:** Commit `feat: tagihan WhatsApp dengan tautan nota dan konfirmasi terkirim`.
