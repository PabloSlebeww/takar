# Takar A: Data relasional, jam asli, periode aktif Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Semua data Takar tersimpan di tabel MySQL milik masing-masing akun, waktu memakai jam asli, dan siklus bulanan tetap bisa direkap setelah pergantian bulan.

**Architecture:** Tabel relasional sesuai spec §4 + amandemen (kepemilikan `user_id`). `GudangSesi` diganti `Gudang` (`App\Support\Gudang`) yang menyusun array data berbentuk sama dari Eloquent untuk dibaca rumus `Siklus`/`Ringkasan`/`Performa`, dan menulis lewat transaksi baris. Controller dan props Inertia tidak berubah kecuali bagian periode.

**Tech Stack:** Laravel 12 Eloquent + migrasi, MySQL 8 (tes: SQLite `:memory:` + satu job tes di MySQL), Carbon `setTestNow` untuk tes waktu.

**Spec:** `docs/superpowers/specs/2026-12-23-takar-arsitektur-skema-design.md` §4–5 dan "Amandemen 26 Desember 2026" butir 1–5. Menggantikan Task 4–6 di `2026-12-23-takar-mvp.md`.

## Global Constraints

- Bentuk array dari `Gudang::semua()` sama dengan `IsiAwal::buat()` sekarang (kunci `produk`, `toko`, `kiriman`, `laporan`, `tagihan`, `tugas`, `riwayat`, `pengaturan`; entitas dikunci id), kecuali `jamMulai` dan `berikut` dihapus. Angka kontrol di 79 tes lama tetap.
- Uang `BIGINT UNSIGNED` rupiah, qty `INT UNSIGNED`, periode `CHAR(7)` `YYYY-MM`, zona waktu `Asia/Jakarta`.
- Tidak ada penyimpanan seluruh array; tiap metode tulis = satu `DB::transaction` atas baris yang berubah.
- Semua query dibatasi `user_id` pemilik; rute dengan id milik akun lain → 404.
- Teks UI Bahasa Indonesia, sentence case, tanpa em dash. Commit di `master` repo Takar, akhiri pesan dengan `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; `git add -u` + path eksplisit.
- Berkas milik agen lain yang diubah (perlu persetujuan): `app/Support/GudangSesi.php`, `app/Support/ContohData.php` (hanya dipakai seeder), `docs/DATA-DUMMY.md`.

## Review Focus

- Pergantian bulan: pada 1–10 Januari, Desember yang belum selesai tetap bisa dilapor, disetujui, dan ditagih; pada 31 Januari tanpa sisa urusan Desember, periode aktif Januari. Tes di Task 4.
- Dua permintaan menulis bersamaan (dua tab, atau agen dan pemilik): kode kiriman/tagihan tidak kembar, item tidak hilang. Tes di Task 3 (`unique` + kunci).
- Akun B membuka `/toko/{id}`, `/laporan/{toko}`, `/kiriman/{id}/ubah`, `/agen/{nomor}`, `/laporan/foto/{berkas}` milik akun A → 404; form akun B tidak bisa memakai `product_id` milik akun A. Tes di Task 3.
- Produk atau toko diarsipkan setelah dipakai di tagihan: tagihan lama tetap menampilkan nama dan harga lamanya. Tes di Task 3.
- Toko baru di tengah bulan dengan titipan awal: stok awal dari `store_opening_stocks`, bukan 0. Tes golden di Task 2.

---

### Task 1: Commit pekerjaan yang ada

- [ ] **Step 1:** `php artisan test` → `79 passed`; `npm run build` → `✓ built`.
- [ ] **Step 2:** `git status --short`; pastikan `.env`, `storage/`, kredensial tidak ikut.
- [ ] **Step 3:** Dua commit: `feat: audit UI, panel samping mulus, pratinjau chat WA` (berkas sesi ini) dan `chore: pekerjaan agen lain (agen, login, logo)`; lalu `git push origin master`.

### Task 2: Skema, model, dan pengisi data contoh

**Files:**
- Create: migrasi `2026_12_27_0000xx_*` untuk `pengaturan_usaha`, `products`, `stores`, `store_opening_stocks`, `shipments`, `shipment_items`, `stock_reports`, `stock_report_items`, `invoices`, `invoice_items`, `agent_tasks`, `agent_steps`, `audit_logs`, dan kolom `users.is_demo` (boolean, default false); model `app/Models/{PengaturanUsaha,Product,Store,OpeningStock,Shipment,ShipmentItem,StockReport,StockReportItem,Invoice,InvoiceItem,AgentTask,AgentStep,AuditLog}.php`; `app/Support/IsiDemo.php`; `tests/Feature/SkemaTest.php`
- Modify: `app/Models/User.php` (relasi + `is_demo` cast)

**Interfaces:**
- Produces: `IsiDemo::isi(User $user, CarbonInterface $sekarang): void` — memasukkan data `IsiAwal::buat()` ke tabel milik `$user`, semua tanggal digeser `n` bulan dengan `n = selisih bulan 2026-12 → ($sekarang - 1 bulan)`; tanggal hari melewati panjang bulan dijepit ke hari terakhir; periode dihitung ulang dari tanggal yang digeser.
- Kolom (selain `id`, timestamps): lihat spec §4 + amandemen butir 2. Nama kolom snake_case Indonesia/Inggris persis spec (`harga_setor`, `no_whatsapp`, `qty_sisa`, …). `stock_reports`: `bacaan` longText null, `foto_path` null, `dikonfirmasi_at` null (null = draf). `invoices`: `dibuat_at`, `diputuskan_at`, `dikirim_at`, `lunas_at`, `alasan_tolak`. `agent_tasks`: `nomor` unik per user, `status` (`jalan`, `menunggu`, `selesai`, `gagal`), `hasil`, `galat`, `mulai_at`, `selesai_at`. `audit_logs`: `waktu`, `pelaku` (`pemilik`/`agen`), `aksi`, `kalimat`, `subjek_jenis`, `subjek_id`, `subjek_label`, `rincian` longText.

- [ ] **Step 1: Write the failing test** `SkemaTest::test_isi_demo_menghasilkan_data_yang_sama_dengan_contoh`: `Carbon::setTestNow('2027-01-10 09:00')`; `IsiDemo::isi($u, now())`; `Gudang::untuk($u)->semua()` dinormalkan (id dipetakan ulang berurutan; pergeseran bulan = 0 karena 2027-01-10 dikurangi 1 bulan = Desember 2026) **sama persis** dengan `IsiAwal::buat()` tanpa `jamMulai`/`berikut`. Tambah `test_isi_demo_tanpa_tanggal_masa_depan`: untuk `setTestNow` 2027-01-01, 2027-01-31, 2027-03-15, semua `tanggal`/`dikonfirmasi`/`dibuat` ≤ `now()`.
- [ ] **Step 2:** `php artisan test --filter=SkemaTest` → FAIL (tabel/kelas tidak ada).
- [ ] **Step 3:** Tulis migrasi (FK cascade untuk item; `restrictOnDelete` untuk `product_id`/`store_id` di item dan tagihan), model + relasi, `IsiDemo`.
- [ ] **Step 4:** Tes masih FAIL sampai Task 3 menyediakan `Gudang::semua()`; jalankan `php artisan migrate:fresh` di MySQL lokal → sukses.
- [ ] **Step 5:** Commit `feat: skema relasional Takar`.

### Task 3: `Gudang` membaca dan menulis tabel

**Files:**
- Rename + rewrite: `app/Support/GudangSesi.php` → `app/Support/Gudang.php`; ganti semua `GudangSesi` di `app/`, `routes/`, `tests/`
- Modify: `app/Providers/AppServiceProvider.php`, `app/Support/Siklus.php` (`buatDrafTagihan` mengembalikan rencana baris, bukan `$d`), `app/Http/Requests/*Request.php` (validasi `exists` dibatasi pemilik), rute dengan id (route binding dibatasi pemilik)
- Create: `tests/Feature/KepemilikanTest.php`

**Interfaces:**
- Consumes: model Task 2.
- Produces: `Gudang::untuk(User|int $user): self`; container `scoped(Gudang::class, fn () => Gudang::untuk(auth()->user() ?? abort(401)))`; semua metode publik lama dengan tanda tangan sama (`produk()`, `simpanProduk(?int, array)`, `arsipkanProduk`, `toko()`, `simpanToko`, `arsipkanToko`, `kiriman()`, `simpanKiriman`, `hapusKiriman`, `semua()`, `pengaturan()`, `simpanPengaturan`, `cariLaporan`, `simpanLaporan`, `tagihan()`, `cariTagihan`, `ubahStatusTagihan`, `tugas()`, `cariTugas`, `jadikanDraf`, `riwayat()`, `sekarang()`, `hariIni()`); `Siklus::buatDrafTagihan(array $d, string $periode, ?int $tugasId, string $waktu, ?array $hanyaToko = null): array{tagihan: list<array>, dibuat:list<int>, dilewati:list<int>, dihapus:list<int>}` (tanpa kunci `d`; `Gudang` yang menulis baris). `kodeBaru()` membaca kode terbesar per user per bulan di dalam transaksi yang sama dengan insert (unique index menangkap balapan; ulangi sekali bila bentrok).
- `mulaiTugas`/`lewatiTugas`/`keadaanTugas`/`terapkanTugas` dipindah apa adanya untuk sementara (masih memakai `AgenTakar::rencana`, langkah disimpan di `agent_steps`); diganti di rencana D.

- [ ] **Step 1: Write the failing tests** di `KepemilikanTest`: untuk tiap rute `toko.show`, `laporan.isi`, `kiriman.edit`, `agen.show`, `laporan.berkas` dengan data akun A, `actingAs(B)` → 404; `post(route('kiriman.store'))` akun B dengan `produkId` milik A → error validasi; `test_arsip_produk_tidak_mengubah_tagihan_lama` (arsipkan produk yang ada di tagihan November → nama/harga di nota November tetap).
- [ ] **Step 2:** `php artisan test` → FAIL (golden Task 2 + KepemilikanTest).
- [ ] **Step 3:** Implementasi. `semua()` = query semua tabel milik user dengan eager loading, dibentuk ke array lama, disimpan di properti cache instance; setiap metode tulis mengosongkan cache. Tes lama diberi `actingAs` user yang diisi `IsiDemo::isi($u, Carbon::parse('2027-01-10'))` (tanpa pergeseran) lalu `Carbon::setTestNow('2026-12-28 14:20:00')` (jam beku lama), sehingga angka kontrol tidak berubah.
- [ ] **Step 4:** `php artisan test` → semua PASS. `DB_CONNECTION=mysql php artisan test` di MySQL lokal (database `takar_test`) → semua PASS.
- [ ] **Step 5:** Browser: daftar akun, isi demo lewat tinker, buka 11 halaman di 1440 dan 390 → tampilan sama seperti sebelum migrasi (bandingkan tangkapan layar `v55/*`).
- [ ] **Step 6:** Commit `feat: Gudang membaca dan menulis tabel per akun`.

### Task 4: Jam asli dan periode aktif

**Files:**
- Modify: `app/Support/Gudang.php` (`sekarang()` = `now('Asia/Jakarta')`, hapus `JAM_AWAL`; tambah `periodeAktif()`, `bulanKalender()`, `periodeTersedia()`), controller Laporan, Persetujuan, Dashboard, Toko, Produk, Rekomendasi, Agen, Tagihan (pemakai `periodeBerjalan()`), `app/Http/Middleware/HandleInertiaRequests.php`, `resources/js/Components/Takar/Halaman.jsx` (komponen `PilihPeriode`), halaman Laporan, Persetujuan
- Create: `tests/Feature/PeriodeAktifTest.php`

**Interfaces:**
- Produces: `Gudang::periodeAktif(): string` — `bulan lalu` bila ada kiriman `dikirim` di bulan lalu dan (ada toko berstok bulan lalu tanpa laporan terkonfirmasi, atau ada tagihan bulan lalu berstatus `draft`); selain itu `bulanKalender()`. `Gudang::periodeTersedia(): list<string>` — periode yang punya kiriman `dikirim`, terbaru dulu. `periodeBerjalan()` dihapus; Kiriman memakai `bulanKalender()`, konteks rekap memakai `periodeAktif()` atau `?periode=` yang ada di `periodeTersedia()` (selain itu 404). Komponen `PilihPeriode({ periode, tersedia })` = segmented bulan, mengganti query `periode`.

- [ ] **Step 1: Write the failing tests** (data demo diisi dengan `setTestNow('2027-01-03')`, jadi data contoh = Desember 2026): pada `2027-01-03` → `periodeAktif() === '2026-12'` dan `/laporan` menampilkan Desember, `/persetujuan` berisi 12 tagihan; setelah semua laporan Desember dikonfirmasi dan semua tagihan diputuskan → `'2027-01'`; `setTestNow('2027-01-31')` dengan Desember beres → `'2027-01'`; `get('/laporan?periode=2026-11')` → November; `get('/laporan?periode=2020-01')` → 404.
- [ ] **Step 2:** `php artisan test --filter=PeriodeAktifTest` → FAIL.
- [ ] **Step 3:** Implementasi; bilah atas (HandleInertiaRequests) menampilkan tanggal asli; Laporan dan Persetujuan menampilkan `PilihPeriode` di kepala halaman bila `tersedia` > 1.
- [ ] **Step 4:** `php artisan test` → semua PASS.
- [ ] **Step 5:** Commit `feat: jam asli dan periode aktif`.
