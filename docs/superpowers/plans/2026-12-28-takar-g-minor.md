# Takar G: tutup semua minor tertunda (D, E, F) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Selesaikan sepuluh minor tertunda dan dua catatan reviewer, lalu hapus 7 foto sisa uji di production (izin pemilik 28 Des 2026).

**Architecture:** Perbaikan lokal di klien AI, agent loop, pembaca foto, LaporanController, alur akun, pembersih foto, peta Toko, dan `railway/app.sh`. Tidak ada tabel baru.

**Tech Stack:** Laravel 12, Inertia 2 + React 18, PHPUnit (SQLite), bash, Playwright-core.

**Spec:** daftar minor tertunda yang dikirim ke pemilik 28 Des 2026 (D: thinking, argumen non-string, "-3", tab Foto asli, balapan sesi, TERM ganda; F: urutan hapus akun, lastModified, ketergantungan SESSION_LIFETIME, memo peta; reviewer: reset kata sandi dan sesi lain, kalimat ganda di verifikasi) dan izin hapus 7 foto sisa.

## Global Constraints

- Teks Indonesia, sentence case, tanpa em dash, tanpa informasi ganda; teks di dalam aplikasi memakai sapaan (`usePanggil`), bukan "Anda".
- Prettier hanya untuk berkas sendiri (`--single-quote --tab-width 4 --print-width 160`); jangan pada `Persetujuan/Index.jsx` atau `Pengaturan/Edit.jsx`. Pint hanya berkas yang diubah.
- Commit di `master`, akhiri dengan `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Jangan push.
- Kunci API tidak pernah dicetak. Jangan `--seed` di production.

## Review Focus

- Model lain (bukan DeepSeek) dipasang lewat env: agen dan baca foto tetap jalan tanpa parameter `thinking`.
- AI mengirim argumen tool sebagai objek, angka, atau null: tugas berhenti dengan pesan yang menyebut tool-nya, bukan "galat server".
- Dua tab menyimpan laporan atau membaca ulang foto bersamaan: data foto di sesi tidak hilang.
- Penyimpanan foto menggantung saat hapus akun: akun sudah terhapus sebelum berkas disentuh.
- Penghapusan 7 foto production hanya menyentuh berkas yang tidak dipakai laporan mana pun.

---

### Task 1: Klien AI, agent loop, pembaca foto

**Files:** Modify `config/takar.php`, `app/Services/LlmClient.php`, `app/Agent/AgentRunner.php`, `app/Services/PembacaFotoNota.php`. Test `tests/Feature/AgentRunnerTest.php`, `tests/Feature/PembacaFotoNotaTest.php`.

**Interfaces:** Produces `config('takar.llm.matikan_berpikir')` (env `LLM_MATIKAN_BERPIKIR`, bawaan `true`); `LlmClient::chat` menambah `thinking: {type: disabled}` hanya bila true; pemanggil tidak lagi mengirim `thinking`.

- [ ] Tes gagal: `test_parameter_thinking_hanya_dikirim_bila_dinyalakan` (Http::assertSent: ada `thinking` secara bawaan, tidak ada saat config false); `test_argumen_tool_berbentuk_objek_tetap_dijalankan` (arguments array `['periode'=>'2026-12']` → langkah tercatat, tugas tidak gagal); `test_argumen_tool_bukan_teks_menghentikan_dengan_nama_tool` (arguments `123`, nama tool array → galat menyebut tool, bukan `Gudang::GALAT_SERVER`); `test_ringkas_dengan_kalimat_bukan_teks_berhenti_jelas`; di PembacaFotoNotaTest `test_angka_negatif_dibaca_nol_dan_ditandai` ("-3" dan -3 → sisa 0, baris `cek`).
- [ ] Jalankan → gagal. Implementasi: normalisasi `arguments` (string → json_decode, array → apa adanya, lainnya → AgenBerhenti "Agen mengirim argumen yang salah untuk {tool}"); nama tool non-string → AgenBerhenti; `ringkas` dengan kalimat non-string → InvalidArgumentException; `angka()` string diawali `-` → `[0, false]`.
- [ ] Tes lulus, suite hijau. Commit `fix: klien AI tanpa thinking paksa, argumen tool aneh berhenti jelas, angka negatif nol`.

### Task 2: Foto nota (tab setelah baca ulang, kunci sesi, foto kedaluwarsa)

**Files:** Modify `resources/js/Pages/Laporan/Foto.jsx`, `routes/web.php`, `app/Http/Controllers/LaporanController.php`. Test `tests/Feature/FotoPrivatTest.php`.

- [ ] Tes gagal: `test_rute_foto_yang_menulis_sesi_dikunci` (`laporan.unggah`, `laporan.baca-ulang`, `laporan.simpan` punya `locksFor()` tidak null); `test_simpan_dengan_foto_sesi_yang_sudah_hilang_ditolak` (berkas sesi tidak ada di disk → error `foto` "Foto nota sudah tidak tersimpan. Unggah ulang fotonya.", tidak ada laporan baru).
- [ ] Implementasi: `->block(10, 10)` pada tiga rute; cek `Storage::disk(self::DISK)->exists($foto)` sebelum simpan. `Foto.jsx`: efek bacaan baru memakai `setTampil(baca.galat ? 'asli' : 'baca')`.
- [ ] Browser lokal dengan server AI tiruan (401 lalu sukses): setelah "Coba baca lagi" berhasil tab kembali ke hasil baca. Commit `fix: foto nota (tab hasil baca setelah baca ulang, sesi dikunci, foto hilang ditolak)`.

### Task 3: Akun dan penyimpanan

**Files:** Modify `app/Support/HapusData.php`, `app/Http/Controllers/ProfileController.php`, `app/Console/Commands/BersihkanDemo.php`, `app/Http/Controllers/Auth/NewPasswordController.php`, `app/Console/Commands/BersihkanFoto.php`, `resources/js/Pages/Auth/VerifyEmail.jsx`. Test `AkunTest`, `BersihkanFotoTest`, `tests/Feature/Auth/PasswordResetTest.php`.

**Interfaces:** `HapusData::data(User $user, array $fotoLain = []): list<string>` (hapus data, kembalikan daftar foto); `HapusData::hapusSemua(array $foto): void`; `HapusData::akun()` tetap (data lalu berkas) untuk reset demo.

- [ ] Tes gagal: `test_akun_terhapus_sebelum_berkas_foto_disentuh` (mock disk `delete` memeriksa `User::find($id)` null); `test_atur_ulang_kata_sandi_mengakhiri_semua_sesi` (baris sessions milik user hilang); `test_satu_berkas_bermasalah_tidak_menghentikan_pembersihan` (mock `lastModified` melempar untuk satu berkas, berkas lain tetap dihapus).
- [ ] Implementasi: ProfileController & BersihkanDemo → `data()`, `$user->delete()`, lalu `hapusSemua()` (controller lewat `defer`); NewPasswordController menghapus semua baris `sessions` user bila driver database; BersihkanFoto membungkus `lastModified` per berkas (galat → lewati + report).
- [ ] VerifyEmail: baris status tidak mengulang "tautan dikirim" yang sudah ada di subjudul (cek browser). Commit `fix: hapus akun sebelum berkas, reset kata sandi mengakhiri sesi, pembersih tahan galat`.

### Task 4: Peta dan skrip start

**Files:** Modify `resources/js/Pages/Toko/Index.jsx`, `railway/app.sh`. Test: skrip bash tiruan di scratchpad (ruling).

- [ ] Uji gagal: harness menjalankan salinan `app.sh` dengan `php` dan `/start-container.sh` tiruan yang mencatat setiap SIGTERM; kirim satu TERM → setiap proses tiruan menerima tepat 1 TERM.
- [ ] Implementasi: `henti()` hanya sekali (bendera). `Toko/Index.jsx`: `bertitik`/`tanpa` di-`useMemo` pada `toko`.
- [ ] Harness lulus; browser: peta 12/12 bisa diklik. Commit `fix: TERM sekali saat deploy, peta tidak dihitung ulang saat hover`.

## Penutup

- Suite penuh hijau; deploy; di production hapus foto yang tidak dipakai laporan (hitung dulu = 7, tampilkan nama sebelum hapus); cek singkat dengan akun demo.
