# Takar K: satu aturan untuk foto nota yang belum disimpan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tiga kasus sisa rencana J tidak lagi memberi alasan yang salah, dengan membereskan dua aturan yang menjadi sumbernya.

**Architecture:** (1) Satu batas waktu, 24 jam, untuk halaman foto, simpan, baca ulang, dan penyapuan baris (`FotoSementara::UMUR_JAM = 24`). Pembersih sudah melindungi berkas selama barisnya ada, jadi batas 12 jam tidak diperlukan lagi. (2) Simpan lewat form tidak lagi menghapus baris unggahan; hanya simpan dengan foto yang menghapus barisnya sendiri (`lupaBila`). (3) `fotoTidakBerlaku` mengenali foto yang sudah tersimpan di laporan (`foto_path === berkas`).

**Tech Stack:** Laravel 12, PHPUnit (SQLite `:memory:`).

**Spec:** tiga kasus di pesan akhir rencana J (2026-12-28), yang diminta pemilik ("oke gas kerjakan 3 poin itu"):
1. Perangkat lain menyimpan lewat form saat baca ulang: pesan "foto tidak tersimpan".
2. Baca ulang setelah foto itu sudah disimpan dari tab lain: pesan "foto tidak tersimpan", padahal fotonya ada di laporan.
3. Unggahan 12–24 jam bisa disimpan, tapi halaman foto dan baca ulang menganggapnya hilang.

## Global Constraints

- Teks UI bahasa Indonesia, sentence case, tanpa em dash, tanpa "Anda".
- Commit di `master`, akhiran `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Tidak push.
- Aturan pemilik: semua temuan review diperbaiki dengan tes, maksimal 2 putaran review.

## Review Focus

- Berkas foto tidak pernah tersapu selama barisnya masih terlihat (24 jam), termasuk antara 24 jam dan penyapuan pukul 03.30.
- Halaman dari sebelum deploy (tanpa `berkas`) tetap menyimpan seperti sekarang.
- Unggahan yang tertinggal setelah simpan lewat form tidak bisa menimpa laporan tanpa tindakan pemilik, dan tetap tersapu.
- Tidak ada angka atau foto yang tersimpan lebih buruk dari rencana J.

---

### Task 1: Satu batas 24 jam, form tidak menghapus unggahan, foto yang sudah tersimpan dikenali

**Files:** Modify `app/Support/FotoSementara.php`, `app/Http/Controllers/LaporanController.php`; Test `tests/Feature/FotoPrivatTest.php`, `tests/Feature/BersihkanFotoTest.php`

**Interfaces:**
- `FotoSementara::UMUR_JAM = 24`; `ambil()` (≤24 jam) dipakai simpan juga; `termasukLama` hanya untuk mengenali unggahan sendiri yang kedaluwarsa; `sapuLama()` memakai `UMUR_JAM`.
- `LaporanController::FOTO_SUDAH_DISIMPAN = 'Foto ini sudah tersimpan di laporan dari tab atau perangkat lain. Cek angkanya sebelum menyimpan lagi.'`
- `fotoTidakBerlaku` urutan: pengganti terlihat → FOTO_DIGANTI (halaman foto); `foto_path === berkas` → FOTO_SUDAH_DISIMPAN (form); unggahan sendiri kedaluwarsa → FOTO_HILANG (unggah); laporan berfoto lain → LAPORAN_SUDAH_BERFOTO (form); selain itu → FOTO_HILANG (unggah).
- `simpan`: tanpa baris terlihat dan `berkas` dikirim: `foto_path === berkas` → simpan dengan foto itu; selain itu → `fotoTidakBerlaku`. Simpan lewat form tidak memanggil `lupa`.

- [ ] **Step 1: Tes gagal**
  - `test_simpan_lewat_form_tidak_menghapus_unggahan_foto`: baris `x.jpg`, simpan `sumber=form` → baris masih ada.
  - `test_baca_ulang_selama_form_disimpan_tetap_berhasil`: pembaca palsu menyimpan laporan lewat form saat membaca → redirect `laporan.foto`, tanpa toast, `ulang` bertambah.
  - `test_baca_ulang_foto_yang_sudah_disimpan_dari_tab_lain_diberi_alasan_yang_tepat`: laporan `foto_path=x.jpg`, tanpa baris, baca ulang `berkas=x.jpg` → `laporan.isi`, FOTO_SUDAH_DISIMPAN.
  - `test_halaman_foto_dan_simpan_memakai_batas_waktu_yang_sama`: 20 jam → halaman foto tampil; 25 jam → simpan `berkas=x.jpg` ke unggah dengan FOTO_HILANG, tidak ada laporan.
- [ ] **Step 2:** FAIL. **Step 3: Implementasi.** Sesuaikan tes lama yang memakai 12/13 jam ke 25 jam; `test_simpan_foto_tanpa_baris_ke_laporan_tanpa_foto_tetap_tersimpan` kini berharap FOTO_HILANG (ruling: tanpa baris dan laporan tanpa foto kini hanya berarti unggahan kedaluwarsa).
- [ ] **Step 4:** suite penuh PASS. **Step 5: Commit.**

## Penutup

- Review akhir opus (maksimal 2 putaran). Deploy, cek production.
