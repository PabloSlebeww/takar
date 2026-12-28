# Takar L: muat ulang halaman foto memberi alasan yang tepat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Muat ulang halaman foto setelah fotonya disimpan atau diganti di tab lain memberi alasan yang tepat, bukan "Foto nota sudah tidak tersimpan".

**Architecture:** Alamat halaman foto membawa nama berkas yang ditampilkannya (`?berkas=`). `foto()` memakai `fotoTidakBerlaku` (rencana J/K) saat baris tidak ada atau berisi foto lain. Alamat lama tanpa `berkas` dilengkapi lewat satu redirect.

**Tech Stack:** Laravel 12, PHPUnit.

**Spec:** permintaan pemilik 2026-12-28 ("gas kerjakan juga yang refresh itu"): kasus sisa rencana K, yaitu muat ulang halaman foto setelah fotonya disimpan dari tab lain menampilkan "Foto nota sudah tidak tersimpan", padahal fotonya ada di laporan.

## Global Constraints

- Teks UI bahasa Indonesia, sentence case, tanpa em dash, tanpa "Anda".
- Commit di `master`, akhiran `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Tidak push.
- Aturan pemilik: semua temuan review diperbaiki dengan tes, maksimal 2 putaran review.

## Review Focus

- Alamat foto lama (tab terbuka sejak sebelum deploy, tanpa `berkas`) tetap terbuka, tanpa redirect berulang.
- Nilai `berkas` di alamat yang dibuat-buat (path, array) tidak menjadi galat atau membuka foto akun lain.
- Halaman foto bulan lalu tetap di bulannya.

---

### Task 1: Nama berkas di alamat halaman foto

**Files:** Modify `app/Http/Controllers/LaporanController.php`; Test `tests/Feature/FotoPrivatTest.php`, `tests/Feature/KuotaAiTest.php`, `tests/Feature/PembacaFotoNotaTest.php`

**Interfaces:**
- `private function halamanFoto(int $toko, array $foto): RedirectResponse` → `laporan.foto` dengan `alamatFoto($toko, $foto['periode'] ?? periodeKonteks)` + `berkas`. Dipakai `unggah`, `foto()` (pindah bulan, melengkapi alamat), `bacaUlang` ($alamat), `fotoTidakBerlaku` (pengganti).
- `private function berkasDiminta(): ?string` membaca `berkas` dari input/kueri: teks yang cocok `[A-Za-z0-9_.-]+`, selain itu null. Dipakai `foto()` dan `bacaUlang`.
- `foto()`: tanpa baris → `berkasDiminta` ada ? `fotoTidakBerlaku` : FOTO_HILANG; baris ada dan `berkasDiminta` berbeda → `fotoTidakBerlaku`; `berkasDiminta` null atau bulan berbeda → `halamanFoto`.

- [ ] **Step 1: Tes gagal**: `test_muat_ulang_setelah_foto_disimpan_di_tab_lain_diberi_alasan_yang_tepat` (laporan `x.jpg`, tanpa baris, GET `?berkas=x.jpg` → form, FOTO_SUDAH_DISIMPAN); `test_muat_ulang_setelah_foto_diganti_menampilkan_foto_baru` (baris `y.jpg`, GET `?berkas=x.jpg` → `?berkas=y.jpg`, FOTO_DIGANTI); `test_unggah_membawa_nama_berkas_di_alamat`; `test_alamat_foto_tanpa_berkas_dilengkapi` (baris `x.jpg`, GET tanpa berkas → `?berkas=x.jpg`, sekali); `test_berkas_aneh_di_alamat_tidak_galat` (`berkas[]=a`, `berkas=../a`).
- [ ] **Step 2:** FAIL. **Step 3:** implementasi; tes lama yang mengharapkan `laporan.foto` tanpa `berkas` disesuaikan. **Step 4:** suite PASS + cek browser lokal (unggah, muat ulang, simpan di tab lain, muat ulang). **Step 5: Commit.**

## Penutup

- Review akhir opus (maksimal 2 putaran). Deploy, cek production.
