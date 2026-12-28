# Takar J: alasan yang tepat di pesan foto nota Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tiga kasus tepi foto nota yang menyimpan data dengan benar tapi memberi alasan yang salah kini memberi alasan yang tepat.

**Architecture:** Satu pembantu di LaporanController memilih tujuan dan pesan saat foto yang dipegang halaman sudah tidak berlaku: unggahan pengganti masih tampil → halaman foto (FOTO_DIGANTI); laporan sudah berfoto lain → form laporan (LAPORAN_SUDAH_BERFOTO); selain itu → layar unggah (FOTO_HILANG). Simpan ulang foto yang sama dengan laporan memakai foto itu.

**Tech Stack:** Laravel 12, PHPUnit (SQLite `:memory:`).

**Spec:** tiga kasus di pesan akhir rencana I (2026-12-28), yang diminta pemilik ("kerjakan 3 itu"):
1. Perangkat lain menyimpan selama AI membaca ulang (±30 detik): muncul "foto tidak tersimpan", seharusnya alasan bahwa laporannya sudah disimpan dengan foto lain.
2. Unggahan ditinggalkan lebih dari sehari dan laporannya sudah berfoto lama: pesan "baru saja disimpan" tidak tepat.
3. Back lalu simpan lagi dengan foto yang sama: pesan "tanpa foto" padahal laporan tetap memakai foto itu.

## Global Constraints

- Teks UI bahasa Indonesia, sentence case, tanpa em dash, tanpa "Anda".
- Commit di `master`, akhiran `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Tidak push.
- Aturan pemilik: semua temuan review (termasuk minor) diperbaiki dengan tes, maksimal 2 putaran review.

## Review Focus

- Halaman dari sebelum deploy (tanpa `berkas`): simpan dan baca ulang seperti sekarang.
- Unggahan pengganti berumur 12–24 jam (tidak tampil di halaman foto): tidak memantul ke pesan lain.
- Simpan ulang foto yang sama tetapi berkasnya hilang dari penyimpanan: ke layar unggah, tidak tersimpan menunjuk berkas hilang.
- Tidak ada angka atau foto yang tersimpan berbeda dari perilaku rencana I.

---

### Task 1: Pembantu tujuan foto tidak berlaku, tiga kasus

**Files:** Modify `app/Http/Controllers/LaporanController.php`; Test `tests/Feature/FotoPrivatTest.php`

**Interfaces:**
- `private function fotoTidakBerlaku(int $toko, string $periode, string $berkas): RedirectResponse` dengan urutan di Architecture; dipakai `fotoDiganti()` dan `bacaUlang()` saat `gantiBila` false.
- `LAPORAN_SUDAH_BERFOTO = 'Laporan toko ini sudah tersimpan dengan foto lain. Cek angkanya sebelum menyimpan lagi.'`
- `simpan`: tanpa baris, `berkas` dikirim, `foto_path` laporan sama dengan `berkas` → `$foto = berkas` (pemeriksaan berkas masih ada tetap berlaku).

- [ ] **Step 1: Tes gagal**
  - `test_perangkat_lain_menyimpan_selama_baca_ulang_diberi_alasan_yang_tepat`: pembaca palsu, saat membaca, menghapus baris dan menyimpan laporan dengan `y.jpg`; baca ulang `berkas=x.jpg` → redirect `laporan.isi` toko, toast LAPORAN_SUDAH_BERFOTO.
  - `test_pesan_laporan_sudah_berfoto_tidak_menyebut_baru_saja`: konstanta sama dengan teks di atas.
  - `test_simpan_lagi_foto_yang_sama_tidak_menyebut_tanpa_foto`: laporan sudah `x.jpg` (berkas ada), tanpa baris, simpan `berkas=x.jpg` → toast diawali `Laporan <nama> tersimpan` tanpa "tanpa foto", `foto_path` tetap `x.jpg`.
  - `test_simpan_lagi_foto_yang_sama_tapi_berkasnya_hilang_ke_unggah` (pin Review Focus 3).
- [ ] **Step 2: Jalankan** `php artisan test --filter=FotoPrivatTest` → FAIL (tiga pertama).
- [ ] **Step 3: Implementasi.** **Step 4:** suite penuh PASS. **Step 5: Commit.**

## Penutup

- Review akhir opus (maksimal 2 putaran, semua temuan diperbaiki). Deploy, cek production.
