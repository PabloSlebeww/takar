# Takar I: semua minor dari review akhir rencana H Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menutup keenam minor yang ditunda di review akhir rencana H. Aturan baru dari pemilik: minor dari review akhir rencana ini juga langsung diperbaiki, maksimal 2 putaran review.

**Architecture:** Halaman foto mengirim nama berkas server yang sedang ditampilkannya; simpan dan baca ulang menolak bila baris foto toko itu sudah berganti (perangkat lain). Sisanya perbaikan lokal di FotoSementara, BersihkanFoto, tes, dan komentar.

**Tech Stack:** Laravel 12, PHPUnit (SQLite `:memory:`), Inertia 2 + React 18.

**Spec:** "Final: minor (deferred)" review akhir rencana H (pesan akhir sesi 2026-12-28):
1. Kunci `block()` per sesi tidak melindungi toko yang sama di dua perangkat; simpan di perangkat pertama memakai foto perangkat kedua.
2. Nama berkas asli dengan UTF-8 rusak membuat `json_encode` melempar (500) setelah kuota AI terpakai.
3. Celah tes: berkas lama dengan baris yang baru diperbarui selamat dari pembersih; akun lain tidak bisa membuka foto belum disimpan; mulai ulang demo menghapus foto belum disimpan.
4. Pembersih membaca laporan sebelum `berkasSemua()`; simpan di antara dua kueri bisa membuat berkas tersapu.
5. Cabang "unggahan dari sebelum pembaca AI" di `LaporanController::foto` tidak bisa terjadi lagi.
6. Komentar basi masih menyebut sesi; docblock bertumpuk di PasswordResetTest.

## Global Constraints

- Teks UI bahasa Indonesia, sentence case, tanpa em dash, tanpa informasi ganda, sapaan bukan "Anda".
- Commit di `master`, akhiran `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Tidak push.
- Pint untuk PHP; Prettier (`--single-quote --tab-width 4 --print-width 160`) hanya untuk berkas JSX yang diubah.

## Review Focus

- Halaman foto dari sebelum deploy (JS lama, tanpa `berkas`): simpan dan baca ulang tetap jalan seperti sekarang.
- Perangkat kedua mengunggah ulang toko yang sama: perangkat pertama tidak menyimpan angka bacaan foto lama dengan foto baru, dan diberi tahu alasannya.
- Unggah ulang di perangkat yang sama lalu simpan: tidak salah ditolak.
- Nama berkas aneh tidak pernah menghabiskan kuota AI lalu galat.
- Pembersih tidak pernah menyapu berkas yang sedang dipakai laporan atau unggahan.

---

### Task 1: Simpan dan baca ulang menolak foto yang sudah diganti perangkat lain

**Files:** Modify `app/Http/Controllers/LaporanController.php`, `resources/js/Pages/Laporan/Foto.jsx`; Test `tests/Feature/FotoPrivatTest.php`

**Interfaces:**
- Prop `foto.berkas` (nama berkas server) ditambah di `LaporanController::foto`.
- `simpan` dan `bacaUlang` menerima input opsional `berkas`. Bila ada dan berbeda dari `FotoSementara::ambil(..., termasukLama: true)['berkas']`: redirect ke `laporan.foto` (bulan foto itu) dengan toast konstanta `FOTO_DIGANTI = 'Foto toko ini baru diganti dari perangkat lain. Cek hasil bacanya sebelum menyimpan.'`. Tanpa `berkas`: perilaku sekarang.

- [ ] **Step 1: Tes gagal** `test_simpan_foto_yang_sudah_diganti_perangkat_lain_ditolak` (baris berkas `baru.jpg`, post simpan `berkas=lama.jpg` → redirect `laporan.foto`, toast FOTO_DIGANTI, tidak ada laporan tersimpan), `test_baca_ulang_foto_yang_sudah_diganti_perangkat_lain_kembali_ke_foto` (sama, tanpa panggilan AI), `test_simpan_dengan_berkas_yang_sama_tetap_tersimpan` (pin), `test_halaman_foto_mengirim_nama_berkas` (prop `foto.berkas`).
- [ ] **Step 2: Jalankan** `php artisan test --filter=FotoPrivatTest` → FAIL.
- [ ] **Step 3: Implementasi**; Foto.jsx mengirim `berkas: foto.berkas` di `transform` simpan dan di body `router.post` baca ulang.
- [ ] **Step 4:** PASS + cek browser lokal (unggah, simpan berhasil; baris diganti lewat tinker lalu simpan → toast). **Step 5: Commit.**

### Task 2: Nama berkas UTF-8 rusak tidak menggagalkan unggah

**Files:** Modify `app/Support/FotoSementara.php`; Test `tests/Feature/FotoPrivatTest.php`

- [ ] **Step 1: Tes gagal** `test_nama_berkas_utf8_rusak_tetap_tersimpan`: `FotoSementara::simpan(..., ['nama' => "nota\xB1.jpg", ...])` tidak melempar; `ambil` mengembalikan `berkas` yang sama.
- [ ] **Step 2:** FAIL (`JsonException`). **Step 3:** tambah `JSON_INVALID_UTF8_SUBSTITUTE`. **Step 4:** PASS. **Step 5: Commit.**

### Task 3: Pembersih membaca unggahan sebelum laporan, plus tes pin

**Files:** Modify `app/Console/Commands/BersihkanFoto.php`; Test `tests/Feature/BersihkanFotoTest.php`, `tests/Feature/FotoPrivatTest.php`, `tests/Feature/DemoTest.php`

- [ ] **Step 1: Tes gagal** `test_simpan_di_antara_dua_kueri_pembersih_tidak_menyapu_berkasnya`: berkas `pindah.jpg` berumur 3 hari, baris foto_sementara segar; `DB::listen` pada select pertama ke `foto_sementara` atau `stock_reports` (bukan delete) memindahkan berkas itu dari foto_sementara ke `stock_reports.foto_path`; berkas harus tetap ada.
- [ ] **Step 2:** FAIL. **Step 3:** baca `berkasSemua()` sebelum kueri laporan. **Step 4:** PASS.
- [ ] **Step 5: Tes pin** (lulus sejak awal; dibuktikan dengan memutasi kode sementara lalu dikembalikan): `test_berkas_lama_dengan_baris_yang_baru_diperbarui_selamat` (BersihkanFotoTest; mutasi: buang cek `$sementara`), `test_akun_lain_tidak_bisa_membuka_foto_yang_belum_disimpan` (FotoPrivatTest; mutasi: cek milik memakai `berkasSemua()`), `test_mulai_ulang_demo_menghapus_foto_yang_belum_disimpan` (DemoTest; mutasi: buang `berkasMilik` dari `HapusData::data`).
- [ ] **Step 6: Commit.**

### Task 4: Bersihkan kode mati dan komentar basi

**Files:** Modify `app/Http/Controllers/LaporanController.php` (cabang `! isset($foto['baca'])`), `routes/web.php`, `app/Console/Commands/BersihkanFoto.php` (docblock), `tests/Feature/FotoPrivatTest.php` (docblock tes kunci), `tests/Feature/Auth/PasswordResetTest.php` (docblock bertumpuk)

- [ ] **Step 1:** hapus cabang dan perbaiki komentar. **Step 2:** suite penuh PASS. **Step 3: Commit.**

## Penutup

- Suite penuh hijau. Review akhir opus; semua temuan (termasuk minor) diperbaiki dengan TDD, review ulang sekali bila ada perbaikan; maksimal 2 putaran. Deploy, cek production.
