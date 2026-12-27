# Takar F: rapikan minor review E, README juri, naskah demo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tutup minor tertunda dari review akhir rencana E dan siapkan bahan juri (README dan naskah video demo).

**Architecture:** Perubahan kecil di jalur Akun (redirect, sesi lain, dialog hapus), penghapusan foto yang tahan galat plus perintah harian pembersih foto yatim, pemisahan titik peta Toko lewat fungsi murni di `resources/js/lib/`, dan dua dokumen Markdown.

**Tech Stack:** Laravel 12, Inertia 2 + React 18, PHPUnit (SQLite), Node (skrip uji fungsi murni), Playwright-core untuk cek browser.

**Spec:** daftar minor di `.superpowers/sdd/2026-12-26-takar-e-qa/progress.md` (baris `Final: minor (deferred)`) dan permintaan pemilik 27 Des 2026: "rapikan minor, README untuk juri, naskah video demo".

## Global Constraints

- Teks antarmuka bahasa Indonesia, sentence case, tanpa em dash, tanpa informasi ganda.
- Palet ink/abu/kobalt/merah; latar putih penuh; setiap animasi punya cabang reduced-motion.
- Prettier hanya untuk berkas sendiri: `npx prettier --single-quote --tab-width 4 --print-width 160 --write`. Jangan pernah pada `Persetujuan/Index.jsx` atau `Pengaturan/Edit.jsx`.
- Pint hanya pada berkas yang diubah: `vendor/bin/pint <files>`.
- Commit di `master` (aturan proyek A–E), diakhiri `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Jangan push; pemilik yang push.
- Jangan `--seed` di production. Rahasia (kunci DeepSeek/Brevo) tidak pernah masuk berkas, README, atau log.

## Review Focus

- Pengguna mengganti email lalu memuat ulang: harus tetap di halaman verifikasi yang menyebut alamat baru, bukan tersesat atau melihat toast hilang.
- Penghapusan berkas di R2 gagal sementara saat hapus akun: akun tetap terhapus dan pengguna sampai di halaman awal, bukan galat 500 dengan akun kosong.
- Pembersih foto yatim tidak boleh menghapus foto yang masih dipakai laporan atau yang baru saja diunggah dan masih di sesi (umur < 24 jam).
- Dua toko dengan koordinat identik di peta: keduanya bisa diklik, tidak ada titik yang keluar kotak.
- README tidak memuat rahasia, email pemilik, atau data Klyvo.

---

### Task 1: Alur Akun (ganti email, sesi lain, dialog hapus)

**Files:**
- Modify: `app/Http/Controllers/ProfileController.php`, `app/Http/Controllers/Auth/PasswordController.php`, `resources/js/Pages/Akun/Edit.jsx`
- Test: `tests/Feature/AkunTest.php`

**Interfaces:**
- Produces: setelah ganti email, `PATCH /akun` mengarah ke `route('verification.notice')` dengan flash `status = 'email-diganti'` (VerifyEmail.jsx sudah menampilkan kalimatnya).

- [ ] **Step 1: Tes gagal**

```php
// test_ganti_email_meminta_verifikasi_alamat_baru: ganti assertRedirect(route('akun.edit')) menjadi
->assertRedirect(route('verification.notice'))->assertSessionHas('status', 'email-diganti');

public function test_ganti_kata_sandi_mengeluarkan_sesi_lain(): void
{
    config(['session.driver' => 'database']);
    $u = $this->akunSiap();
    DB::table('sessions')->insert(['id' => 'sesi-lain', 'user_id' => $u->id, 'ip_address' => '1.1.1.1', 'user_agent' => 'x', 'payload' => '', 'last_activity' => time()]);
    $this->actingAs($u)->put(route('password.update'), ['current_password' => 'password', 'password' => 'sandi-baru-123', 'password_confirmation' => 'sandi-baru-123'])->assertSessionHasNoErrors();
    $this->assertSame(0, DB::table('sessions')->where('id', 'sesi-lain')->count());
    $this->assertAuthenticatedAs($u);
}
```

- [ ] **Step 2:** `php artisan test --filter=AkunTest` → 2 gagal (redirect ke /akun; baris sesi-lain masih ada).
- [ ] **Step 3:** `ProfileController::update` (cabang email berubah) → `to_route('verification.notice')->with('status', 'email-diganti')`. `PasswordController::update` → bila `config('session.driver') === 'database'`, hapus baris `sessions` milik user dengan `id != $request->session()->getId()`.
- [ ] **Step 4:** `Edit.jsx`: petunjuk email (non-demo) menjadi `Setelah diganti, Takar terkunci sampai Anda membuka tautan verifikasi yang kami kirim ke alamat baru.`; handler kirim dialog hapus diabaikan bila `form.processing`.
- [ ] **Step 5:** `php artisan test --filter=AkunTest` → lulus; cek browser lokal: ganti email → halaman verifikasi dengan kalimat "Email sudah diganti…"; Enter dua kali di dialog hapus → satu DELETE.
- [ ] **Step 6:** Commit `fix: alur akun (verifikasi setelah ganti email, sesi lain keluar, hapus sekali)`.

### Task 2: Foto nota (hapus tahan galat, pembersih foto yatim)

**Files:**
- Modify: `app/Support/HapusData.php`, `routes/console.php`
- Create: `app/Console/Commands/BersihkanFoto.php`
- Test: `tests/Feature/AkunTest.php`, `tests/Feature/BersihkanFotoTest.php`

**Interfaces:**
- Produces: perintah `takar:bersihkan-foto`, dijadwalkan `dailyAt('03:30')`, menulis `"N foto yatim dihapus."`.

- [ ] **Step 1: Tes gagal**

```php
// AkunTest
public function test_hapus_akun_tetap_tuntas_bila_penyimpanan_foto_gagal(): void
// disk laporan dipalsukan dengan Mockery: delete() melempar UnableToDeleteFile; foto_path diisi.
// delete(route('akun.destroy'), ['password' => 'password']) → assertRedirect('/'), assertGuest(), User::find($id) null.

// BersihkanFotoTest
public function test_hanya_foto_yatim_berumur_lebih_dari_sehari_yang_dihapus(): void
// Storage::fake('laporan'); berkas: dipakai.jpg (direferensikan stock_reports.foto_path, umur 3 hari),
// yatim-lama.jpg (umur 3 hari), yatim-baru.jpg (umur 1 jam). Umur diatur dengan touch() pada path disk palsu.
// artisan('takar:bersihkan-foto')->expectsOutput('1 foto yatim dihapus.')->assertSuccessful();
// assertExists dipakai.jpg dan yatim-baru.jpg; assertMissing yatim-lama.jpg.
```

- [ ] **Step 2:** `php artisan test --filter='AkunTest|BersihkanFotoTest'` → gagal (500 / perintah tidak ada).
- [ ] **Step 3:** `HapusData::akun`: tiap `delete` berkas dibungkus `try { … } catch (\Throwable $e) { report($e); }`. `BersihkanFoto::handle()`: `Storage::disk(HapusData::DISK_FOTO)->allFiles()`, lewati yang ada di `stock_reports.foto_path` atau `lastModified` > `now()->subDay()`, hapus sisanya (tiap hapus tahan galat). Jadwal di `routes/console.php` dengan komentar satu baris.
- [ ] **Step 4:** tes di atas lulus; suite penuh hijau.
- [ ] **Step 5:** Commit `fix: hapus foto tahan galat dan pembersih foto yatim harian`.

### Task 3: Peta Toko dan satu sumber bulan di Beranda

**Files:**
- Create: `resources/js/lib/peta.js`
- Modify: `resources/js/Pages/Toko/Index.jsx`, `resources/js/Pages/Dashboard/Partials/HeroBeranda.jsx`
- Test: skrip node `scratchpad/uji-peta.mjs` (proyek tidak punya test runner JS; ruling di ledger)

**Interfaces:**
- Produces: `export function sebarTitik(titik, rasio, jarak = 6)`; `titik: {id, x, y}[]` dalam persen kotak; mengembalikan `{[id]: {x, y}}` dengan jarak antar titik (dalam satuan lebar, `dx*rasio` vs `dy`… dinormalisasi ke persen lebar) ≥ `jarak`, terjepit di 4–96.

- [ ] **Step 1: Uji gagal** — skrip node impor `sebarTitik`; dua titik identik `{x:50,y:50}` → jarak hasil ≥ 6 dan keduanya di dalam 4–96; titik yang sudah berjauhan tidak berpindah.
- [ ] **Step 2:** jalankan → gagal (modul tidak ada).
- [ ] **Step 3:** implementasi relaksasi pasangan (maks 40 putaran; titik identik dipisah dengan sudut menurut urutan indeks, deterministik). `Toko/Index.jsx` memakai `sebarTitik` setelah proyeksi. `HeroBeranda.jsx`: instruksi tombol memakai `periode.nama` (prop yang sama dengan subjudul), bukan `aplikasi.periodeAktif`.
- [ ] **Step 4:** uji node lulus; `npm run build`; cek browser lokal: Kantin SMPN 3 dan Warung Bu Sari keduanya bisa diklik; Beranda tombol tetap mengirim "Rekap dan tagih semua toko bulan November".
- [ ] **Step 5:** Commit `fix: titik toko berimpit di peta dipisah, bulan Beranda satu sumber`.

### Task 4: README juri dan naskah video demo

**Files:**
- Modify: `README.md`
- Create: `docs/NASKAH-DEMO.md`

- [ ] **Step 1:** README: satu paragraf masalah (titip jual makanan rumahan, rekap sisa dan tagih tiap bulan manual), tautan production, cara coba (tombol "Coba demo", data contoh terisolasi per pengunjung, dihapus 7 hari), alur utama 5 langkah, agen AI (apa yang dikerjakan, persetujuan pemilik sebelum WhatsApp), teknologi, bagian pengembang yang sudah ada dipertahankan, dokumen lain (`docs/DESIGN.md`, `docs/QA-production.md`, `docs/PEMULIHAN.md`).
- [ ] **Step 2:** `docs/NASKAH-DEMO.md`: video 2–3 menit, tabel adegan (waktu, layar, aksi klik, narasi), persiapan sebelum rekam, catatan cadangan bila AI lambat.
- [ ] **Step 3:** Cek: `grep -nE "xkeysib|sk-|@gmail|Klyvo|—" README.md docs/NASKAH-DEMO.md` → tidak ada hasil; setiap rute/teks tombol yang disebut ada di kode (`grep`).
- [ ] **Step 4:** Commit `docs: README untuk juri dan naskah video demo`.

## Penutup

- Suite penuh: `php artisan test` → semua lulus.
- Deploy production (`railway up`, guard folder Takar) dan cek singkat Akun, Toko, Beranda di production dengan akun demo, 0 galat konsol.
