# Takar N: form isi manual tetap di bulannya

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Form isi manual yang dibuka lama menyimpan angka ke bulan yang ditampilkannya, bukan ke bulan aktif saat disimpan; bila bulan itu terkunci atau tidak bisa diisi, pemilik diarahkan dengan alasan yang jelas (bukan "Koneksi terputus").

**Architecture:** Form manual (`Laporan/Isi.jsx`, `Manual`) selalu mengirim `?periode=<bulan halaman>` ke `laporan.simpan`, jadi `periodeKonteks` memakai bulan halaman. Di `LaporanController::simpan`: bulan di alamat yang berbentuk YYYY-MM tetapi tidak ada di `periodeTersedia()` → form bulan aktif + `LAPORAN_BULAN_TUTUP`; bulan terkunci dengan `sumber=form` → form bulan itu + `ISIAN_TIDAK_DISIMPAN` (spanduk terkunci di form sudah menjelaskan alasannya). Halaman foto tidak berubah (rencana M).

**Tech Stack:** Laravel 12, Inertia 2, React 18, PHPUnit, Playwright (cek browser lokal).

**Spec:** permintaan pemilik 2026-12-28 ("oke gas, setelah perbaikan itu, kita nyatakan selesai") atas putusan nomor 8 rencana M: form isi manual tanpa `?periode` yang dibiarkan terbuka menyimpan angka ke bulan aktif saat disimpan.

## Global Constraints

- Bahasa Indonesia, sentence case, tanpa em dash, tanpa informasi ganda (toast tidak mengulang spanduk terkunci).
- Commit di `master` dengan `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; tidak push.
- Pint untuk PHP; Prettier (`--single-quote --tab-width 4 --print-width 160`) hanya untuk `Laporan/Isi.jsx`.

## Review Focus

1. Form bulan aktif (alamat tanpa `?periode`) tetap tersimpan normal dan kembali ke daftar Laporan sisa tanpa `?periode`.
2. Form bulan lalu yang dipilih lewat pilihan bulan (`?periode=2026-11`) tetap tersimpan ke bulan itu.
3. Halaman foto (sumber=foto) di bulan terkunci tetap memakai `FOTO_BULAN_TERKUNCI` dari rencana M, bukan pesan form.
4. `?periode` yang bukan YYYY-MM (mis. `abc`) tetap 404 seperti sekarang, bukan galat 500.
5. Tab lama yang dibuka sebelum deploy (tanpa `?periode`) berperilaku seperti sebelumnya.

---

### Task 1: Form manual menyimpan ke bulan halamannya

**Files:**
- Modify: `app/Http/Controllers/LaporanController.php`, `resources/js/Pages/Laporan/Isi.jsx`
- Test: `tests/Feature/PeriodeAktifTest.php`, browser `scratchpad/v56/form-bulan.mjs`

**Interfaces:**
- Produces: `LaporanController::ISIAN_TIDAK_DISIMPAN = 'Isian tadi tidak disimpan.'`, `LaporanController::LAPORAN_BULAN_TUTUP = 'Laporan %s saat ini tidak bisa diisi. Isian tadi tidak disimpan.'` (`%s` = `Siklus::namaBulan`).

- [ ] **Step 1: Tes yang gagal** di `PeriodeAktifTest`:
  - `test_form_manual_bulan_terkunci_diarahkan_ke_form_dengan_alasan`: `selesaikanDesember()`, toko dengan tagihan Desember `approved`; POST `laporan.simpan` `['toko' => $toko, 'periode' => '2026-12']`, `sumber=form`, semua sisa 7 → redirect `laporan.isi ['toko' => $toko, 'periode' => '2026-12']`, toast `'Isian tadi tidak disimpan.'`; tidak ada `stock_report_items` toko itu bulan Desember dengan sisa 7.
  - `test_form_manual_bulan_yang_tidak_bisa_diisi_diarahkan_ke_bulan_aktif`: susunan seperti `test_foto_bulan_yang_tidak_bisa_dibuka_lagi_tidak_disimpan` (Januari tanpa kiriman, jam 2027-02-01); POST `['toko' => $toko, 'periode' => '2027-01']`, `sumber=form` → redirect `laporan.isi ['toko' => $toko]`, toast `'Laporan Januari saat ini tidak bisa diisi. Isian tadi tidak disimpan.'`; tidak ada laporan Januari baru.
  - `test_periode_yang_bukan_bulan_tetap_404`: POST `['toko' => $toko, 'periode' => 'abc']` → 404.
  - `test_form_manual_bulan_aktif_tetap_tersimpan`: toko `belum_lapor` Januari (jam setUp, `selesaikanDesember(tolakSatu: true)` bila perlu), POST dengan `periode` = bulan aktif eksplisit → laporan tersimpan, redirect ke `laporan.index` tanpa `periode`.
- [ ] **Step 2: Jalankan** `php artisan test --filter "test_form_manual|test_periode_yang_bukan_bulan"`. Expected: dua tes pertama FAIL (409 / 404), dua lainnya PASS (penjaga).
- [ ] **Step 3: Terapkan di `simpan`:** sebelum `dasar`, bila `request()->query('periode')` cocok `/^\d{4}-\d{2}$/` dan tidak ada di `periodeTersedia()` → `to_route('laporan.isi', $this->alamatFoto($toko, periodeAktif()))` + `LAPORAN_BULAN_TUTUP`. Di cabang `terkunci` untuk `sumber !== 'foto'`: ganti `abort 409` dengan `to_route('laporan.isi', $this->alamatFoto($toko, $periode))` + `ISIAN_TIDAK_DISIMPAN`.
- [ ] **Step 4: Jalankan** perintah Step 2 lalu `php artisan test`. Expected: semua PASS.
- [ ] **Step 5: Cek browser RED** (`v56/form-bulan.mjs`, server lokal, akun demo, jam asli 2026-12-28): buka form toko `belum_lapor` Desember (bulan aktif, tanpa `?periode`), isi semua sisa, lalu lewat tinker kembalikan satu tagihan November ke `draft` (bulan aktif mundur ke November), lalu tekan Simpan. Expected sebelum perubahan JSX: angka TIDAK masuk ke laporan Desember toko itu (masuk November atau galat produk).
- [ ] **Step 6: `Manual` di `Isi.jsx`** mengirim `route('laporan.simpan', { toko: toko.id, periode: periode.kode })` (tidak lagi `useKueriPeriode`; hapus impor bila tidak terpakai). `npm run build`.
- [ ] **Step 7: Cek browser GREEN**: skrip yang sama → laporan Desember toko itu tersimpan dengan angka yang diisi, halaman kembali ke Laporan sisa Desember, 0 galat konsol. Kembalikan tagihan November ke status semula.
- [ ] **Step 8: Commit** `fix: form isi manual menyimpan ke bulan yang ditampilkannya`.

## Penutup

- Review akhir opus, temuan (termasuk Minor) diperbaiki dengan tes, maksimal 2 putaran.
- Deploy Railway; cek production akun demo: `/laporan`, form satu toko tersimpan normal, 0 galat konsol.
