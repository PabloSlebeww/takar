# Takar H: minor dari review akhir rencana G Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menutup empat minor yang ditunda di review akhir rencana G.

**Architecture:** Foto nota yang belum disimpan pindah dari sesi ke tabel `foto_sementara` (satu baris per akun dan toko), jadi permintaan lain yang menulis ulang sesi tidak bisa menghapusnya. Tiga sisanya perbaikan lokal: cara membaca env, urutan mulai ulang demo, koneksi tabel sesi.

**Tech Stack:** Laravel 12, PHPUnit (SQLite `:memory:`), Inertia/React.

**Spec:** daftar "Final: minor (deferred)" review akhir rencana G (pesan akhir sesi 2026-12-28):
1. `LLM_MATIKAN_BERPIKIR` belum ditulis di `.env.example` dan README; nilai "no"/"off" terbaca true.
2. Permintaan di rute tanpa kunci (mis. polling agen tiap 2 detik) tetap menulis ulang seluruh sesi; jendela beberapa ratus milidetik bisa menghapus data foto baru. Perbaikan tuntas: simpan foto belum-disimpan di cache/DB per toko.
3. Mulai ulang data demo masih menghapus berkas sebelum mengisi ulang data; penyimpanan menggantung meninggalkan demo kosong.
4. NewPasswordController (dan PasswordController) memakai koneksi DB bawaan, bukan `session.connection`.

## Global Constraints

- Teks UI bahasa Indonesia, sentence case, tanpa em dash, tanpa informasi ganda.
- Commit di `master` (keputusan pemilik sejak rencana A), akhiran `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Tidak push.
- Pint untuk PHP yang diubah. Tanpa `--seed` di production.

## Review Focus

- Unggahan dari sebelum deploy masih ada di sesi lama: setelah deploy, halaman foto mengarahkan ke unggah ulang, bukan galat.
- Hapus akun dan mulai ulang demo tetap menghapus berkas foto yang belum disimpan (kini dari tabel, bukan sesi).
- Berkas foto sementara hanya bisa dibuka akun pemiliknya (`laporan.berkas`).
- Baris foto sementara yang ditinggalkan tidak menumpuk selamanya, dan berkasnya tetap ada selama barisnya terlihat (pembersih menyapu berkas yatim berumur lebih dari 24 jam).
- Dua toko diunggah dari dua tab: keduanya tetap ada.

---

### Task 1: LLM_MATIKAN_BERPIKIR dibaca sebagai boolean dan didokumentasikan

**Files:**
- Modify: `config/takar.php`, `.env.example`, `README.md` (blok env Railway)
- Test: `tests/Feature/LlmClientTest.php`

- [ ] **Step 1: Tes gagal** `test_matikan_berpikir_dari_env_dibaca_seperti_boolean`: untuk setiap pasangan `['off'=>false,'no'=>false,'false'=>false,'0'=>false,'on'=>true,'true'=>true,'ngawur'=>true]` setel `$_ENV`/`$_SERVER`/`putenv` `LLM_MATIKAN_BERPIKIR`, `require config_path('takar.php')`, assert `['llm']['matikan_berpikir']` sama dengan nilainya; tanpa variabel → `true`. Bersihkan env di akhir.
- [ ] **Step 2: Jalankan** `php artisan test --filter=test_matikan_berpikir_dari_env` → FAIL di `off`.
- [ ] **Step 3:** `filter_var(env('LLM_MATIKAN_BERPIKIR', true), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? true`. Tambah `LLM_MATIKAN_BERPIKIR=true` dengan komentar di `.env.example` dan baris `LLM_*` di blok env README.
- [ ] **Step 4: Jalankan** → PASS. **Step 5: Commit.**

### Task 2: Foto nota belum disimpan di tabel `foto_sementara`

**Files:**
- Create: `database/migrations/2026_12_28_000004_create_foto_sementara_table.php`, `app/Support/FotoSementara.php`
- Modify: `app/Http/Controllers/LaporanController.php`, `app/Http/Controllers/ProfileController.php`, `app/Support/HapusData.php`, `app/Console/Commands/BersihkanFoto.php`
- Test: `tests/Feature/FotoPrivatTest.php`, `AkunTest.php`, `KuotaAiTest.php`, `PembacaFotoNotaTest.php`, `BersihkanFotoTest.php`

**Interfaces (Produces):**
- Tabel `foto_sementara`: `id`, `user_id` (FK users cascade), `store_id` (FK stores cascade), `isi` (json), `timestamps`, unique `(user_id, store_id)`.
- `FotoSementara::UMUR_JAM = 12` (di bawah jendela 24 jam pembersih, jadi berkasnya selalu masih ada selama barisnya terlihat).
- `FotoSementara::ambil(int $userId, int $toko): ?array` (null bila tidak ada atau `updated_at` lebih dari 12 jam), `simpan(int $userId, int $toko, array $isi): void` (upsert), `lupa(int $userId, int $toko): void`, `berkasMilik(int $userId): list<string>` (semua baris, termasuk yang kedaluwarsa).
- `$isi` sama bentuknya dengan data sesi lama: `berkas, nama, ulang, periode, baca`.

- [ ] **Step 1: Tes gagal** `test_sesi_lama_yang_menimpa_tidak_menghapus_foto_yang_baru_diunggah`: unggah foto toko A (AI dipalsukan), lalu `withSession(['takar' => []])->get(laporan.foto A)` → `assertOk()` dan komponen `Laporan/Foto`.
- [ ] **Step 2: Tes gagal** `test_foto_sementara_lebih_dari_12_jam_dianggap_tidak_ada` (simpan, `travel(13)->hours()`, `ambil` null, `berkasMilik` masih berisi berkasnya) dan di BersihkanFotoTest `test_baris_foto_sementara_lebih_dari_sehari_disapu`.
- [ ] **Step 3: Jalankan** → FAIL.
- [ ] **Step 4: Implementasi**: ganti semua `session('takar.foto…')`/`put`/`forget` di LaporanController dengan `FotoSementara` memakai `auth()->id()`; `berkas()` memakai `berkasMilik`. `HapusData::data` menambah `berkasMilik($uid)` ke daftar foto dan menghapus baris `foto_sementara` di transaksinya; ProfileController berhenti membaca sesi. BersihkanFoto menghapus baris `updated_at < now()->subDay()` sebelum menghitung berkas yatim.
- [ ] **Step 5:** Ubah tes lama yang memakai `withSession(['takar.foto'…])` / `session('takar.foto…')` ke `FotoSementara::simpan/ambil`.
- [ ] **Step 6: Jalankan** suite penuh → PASS. Kunci `->block()` di rute foto dibiarkan (masih melindungi dua tab pada toko yang sama). **Step 7: Commit.**

### Task 3: Mulai ulang demo mengisi data sebelum berkas dihapus

**Files:** Modify `app/Http/Controllers/DemoController.php`; Test `tests/Feature/DemoTest.php`

- [ ] **Step 1: Tes gagal** `test_mulai_ulang_demo_mengisi_data_sebelum_berkas_dihapus`: akun demo terisi, satu laporan diberi `foto_path`, disk dipalsukan (Mockery) yang mencatat jumlah `stores` akun itu saat `delete` dipanggil; assert setiap catatan > 0.
- [ ] **Step 2: Jalankan** → FAIL. **Step 3:** `ulang()`: `$foto = HapusData::data($user)`, `IsiDemo::isi(...)`, lalu `HapusData::hapusSemua($foto)`. **Step 4:** PASS. **Step 5: Commit.**

### Task 4: Hapus sesi lain memakai koneksi `session.connection`

**Files:** Modify `app/Http/Controllers/Auth/NewPasswordController.php`, `PasswordController.php`; Test `tests/Feature/Auth/PasswordResetTest.php`, `tests/Feature/AkunTest.php`

- [ ] **Step 1: Tes gagal** `test_atur_ulang_kata_sandi_memakai_koneksi_sesi` dan `test_ganti_kata_sandi_memakai_koneksi_sesi`: koneksi `sesi` (sqlite `:memory:` terpisah) dengan tabel `sessions`, `session.connection=sesi`, `session.driver=database`; baris sesi lain di koneksi `sesi` harus hilang.
- [ ] **Step 2: Jalankan** → FAIL. **Step 3:** `DB::connection(config('session.connection'))->table(...)`. **Step 4:** PASS. **Step 5: Commit.**

## Penutup

- Suite penuh hijau. Deploy (migrasi baru jalan di pre-deploy). Cek production: halaman Laporan, unggah foto akun demo terbuka tanpa galat konsol.
- Review akhir terpisah (opus) atas rentang rencana H.
