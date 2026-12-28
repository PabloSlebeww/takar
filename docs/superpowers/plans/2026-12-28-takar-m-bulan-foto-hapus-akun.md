# Takar M: foto tetap di bulannya, hapus akun sebelum akun siap

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Angka foto tidak pernah tersimpan ke bulan selain bulan fotonya diunggah, dan akun baru bisa dihapus dari layar orientasi dan layar verifikasi email.

**Architecture:** `LaporanController::simpan` membandingkan `periode` di baris `foto_sementara` dengan bulan form. Bila berbeda: bulan foto belum terkunci → halaman foto bulan itu; sudah terkunci → form laporan bulan itu; tidak ada yang disimpan. Rute `DELETE /akun` pindah ke luar grup `PerluOrientasi` + `verified` (cukup `auth`). Dialog hapus akun dipisah menjadi komponen bersama dan dipasang di Akun, Orientasi, dan Verifikasi email.

**Tech Stack:** Laravel 12, Inertia 2, React 18, PHPUnit (SQLite memori).

**Spec:** permintaan pemilik 2026-12-28 ("oke gas" atas dua butir): (1) putusan nomor 5 rencana L — halaman foto Desember yang unggahannya masih ada bisa menyimpan angkanya ke Januari setelah Desember ditutup; (2) minor tertunda rencana E — `/akun` ada di balik `PerluOrientasi` (dan `verified`), jadi akun baru tidak bisa dihapus sebelum orientasi dan verifikasi selesai.

## Global Constraints

- Salin teks dan pesan dalam bahasa Indonesia, sentence case, tanpa em dash, tanpa informasi ganda.
- Commit di `master`, akhiri dengan `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; `git add -u` + path eksplisit; tidak push.
- Pint untuk PHP yang diubah; Prettier (`--single-quote --tab-width 4 --print-width 160`) hanya untuk berkas JSX yang saya sentuh.
- Setiap animasi punya cabang reduced-motion (tidak ada animasi baru di rencana ini).
- Tes: `php artisan test` (SQLite memori).

## Review Focus

1. Unggahan lama tanpa kunci `periode` di baris (dari sebelum kunci itu ada) → tetap disimpan ke bulan form seperti sekarang, tanpa galat.
2. Halaman foto bulan lalu dengan `?periode=2026-12` di alamat (bulannya cocok) → tetap tersimpan normal ke Desember.
3. Kata sandi salah saat hapus akun dari layar orientasi atau verifikasi → kembali ke layar yang sama dengan pesan "Kata sandi tidak cocok.", akun tetap ada.
4. Akun demo tidak punya tombol hapus akun di layar mana pun (demo tidak melewati orientasi atau verifikasi, jadi tidak ada perubahan).
5. `GET /akun` tetap di balik orientasi dan verifikasi; hanya `DELETE` yang dibuka.

---

### Task 1: Foto disimpan hanya ke bulan fotonya

**Files:**
- Modify: `app/Http/Controllers/LaporanController.php`
- Test: `tests/Feature/PeriodeAktifTest.php`

**Interfaces:**
- Produces: `LaporanController::FOTO_BULAN_LAIN = 'Foto ini diunggah untuk laporan %s. Cek angkanya lalu simpan di sini.'` dan `LaporanController::FOTO_BULAN_TERKUNCI = 'Foto ini diunggah untuk laporan %s, yang sudah dikunci karena tagihannya sudah disetujui. Fotonya tidak disimpan.'` (`%s` = `Siklus::namaBulan(periode foto)`).

- [ ] **Step 1: Tulis tes yang gagal** di `PeriodeAktifTest` (waktu 2027-01-03, data IsiDemo):

```php
public function test_simpan_foto_desember_dari_halaman_tanpa_bulan_diarahkan_ke_desember(): void
{
    Storage::fake('laporan')->put('des.jpg', 'x');
    $toko = $this->selesaikanDesember(tolakSatu: true); // tagihan ditolak: Desember toko ini belum terkunci
    FotoSementara::simpan($this->u->id, $toko, ['berkas' => 'des.jpg', 'nama' => 'nota.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => null]);
    $isi = array_map(fn ($b) => ['sisa' => 0, 'retur' => 0], Siklus::rekapToko(Gudang::untuk($this->u)->semua(), $toko, '2027-01')['baris']);

    $this->post(route('laporan.simpan', $toko), ['item' => $isi, 'sumber' => 'foto', 'berkas' => 'des.jpg'])
        ->assertRedirect(route('laporan.foto', ['toko' => $toko, 'periode' => '2026-12', 'berkas' => 'des.jpg']))
        ->assertSessionHas('toast', sprintf(LaporanController::FOTO_BULAN_LAIN, Siklus::namaBulan('2026-12')));
    $this->assertSame(0, DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $toko)->where('periode', '2027-01')->count());
    $this->assertSame('des.jpg', FotoSementara::ambil($this->u->id, $toko)['berkas']);
}

public function test_simpan_foto_desember_yang_sudah_terkunci_tidak_disimpan_ke_januari(): void
{
    Storage::fake('laporan')->put('des.jpg', 'x');
    $this->selesaikanDesember();
    $toko = (int) DB::table('invoices')->where('user_id', $this->u->id)->where('periode', '2026-12')->where('status', 'approved')->value('store_id');
    FotoSementara::simpan($this->u->id, $toko, ['berkas' => 'des.jpg', 'nama' => 'nota.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => null]);
    $isi = array_map(fn ($b) => ['sisa' => 0, 'retur' => 0], Siklus::rekapToko(Gudang::untuk($this->u)->semua(), $toko, '2027-01')['baris']);

    $this->post(route('laporan.simpan', $toko), ['item' => $isi, 'sumber' => 'foto', 'berkas' => 'des.jpg'])
        ->assertRedirect(route('laporan.isi', ['toko' => $toko, 'periode' => '2026-12']))
        ->assertSessionHas('toast', sprintf(LaporanController::FOTO_BULAN_TERKUNCI, Siklus::namaBulan('2026-12')));
    $this->assertSame(0, DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $toko)->where('periode', '2027-01')->count());
}

public function test_simpan_foto_dengan_bulan_di_alamat_tetap_tersimpan_ke_bulan_itu(): void
{
    Storage::fake('laporan')->put('des.jpg', 'x');
    $toko = $this->selesaikanDesember(tolakSatu: true);
    FotoSementara::simpan($this->u->id, $toko, ['berkas' => 'des.jpg', 'nama' => 'nota.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => null]);
    $isi = array_map(fn ($b) => ['sisa' => 0, 'retur' => 0], Siklus::rekapToko(Gudang::untuk($this->u)->semua(), $toko, '2026-12')['baris']);

    $this->post(route('laporan.simpan', ['toko' => $toko, 'periode' => '2026-12']), ['item' => $isi, 'sumber' => 'foto', 'berkas' => 'des.jpg'])
        ->assertSessionHasNoErrors()->assertRedirectContains('/laporan');
    $this->assertSame('des.jpg', DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $toko)->where('periode', '2026-12')->value('foto_path'));
}

public function test_unggahan_lama_tanpa_bulan_tetap_tersimpan_ke_bulan_form(): void
{
    Storage::fake('laporan')->put('lama.jpg', 'x');
    $toko = $this->selesaikanDesember(tolakSatu: true);
    FotoSementara::simpan($this->u->id, $toko, ['berkas' => 'lama.jpg', 'nama' => 'nota.jpg', 'ulang' => 0, 'baca' => null]);
    $isi = array_map(fn ($b) => ['sisa' => 0, 'retur' => 0], Siklus::rekapToko(Gudang::untuk($this->u)->semua(), $toko, '2027-01')['baris']);

    $this->post(route('laporan.simpan', $toko), ['item' => $isi, 'sumber' => 'foto', 'berkas' => 'lama.jpg'])->assertSessionHasNoErrors();
    $this->assertSame('lama.jpg', DB::table('stock_reports')->where('user_id', $this->u->id)->where('store_id', $toko)->where('periode', '2027-01')->value('foto_path'));
}
```

- [ ] **Step 2: Jalankan, pastikan dua tes pertama gagal**

Run: `php artisan test --filter "test_simpan_foto_desember|test_simpan_foto_dengan_bulan|test_unggahan_lama_tanpa_bulan"`
Expected: dua tes `test_simpan_foto_desember_*` FAIL (konstanta belum ada / laporan Januari tersimpan); dua tes penjaga lainnya PASS (perilaku yang dipertahankan).

- [ ] **Step 3: Terapkan di `LaporanController::simpan`**

Tepat setelah pemeriksaan `fotoDiganti`: bila `$unggahan !== null && isset($unggahan['periode']) && $unggahan['periode'] !== $dasar['periode']['kode']`, kembalikan `$this->fotoBulanLain($toko, $unggahan)`.
Tambahkan `private function fotoBulanLain(int $toko, array $unggahan): RedirectResponse`: bulan foto terkunci (tagihan `invoices` akun + toko + periode itu berstatus `approved`, `sent`, atau `paid`, sama seperti `terkunci` di `dasar`) → `to_route('laporan.isi', $this->alamatFoto($toko, $p))` + `FOTO_BULAN_TERKUNCI`; selain itu → `$this->halamanFoto($toko, $p, $unggahan['berkas'])` + `FOTO_BULAN_LAIN`. Baris `foto_sementara` tidak dihapus.

- [ ] **Step 4: Jalankan tes, pastikan lulus**

Run: `php artisan test --filter "test_simpan_foto_desember|test_simpan_foto_dengan_bulan|test_unggahan_lama_tanpa_bulan"` lalu `php artisan test`
Expected: keempat tes PASS; seluruh suite hijau.

- [ ] **Step 5: Commit**

```bash
vendor/bin/pint app/Http/Controllers/LaporanController.php tests/Feature/PeriodeAktifTest.php
git add -u && git commit -m "fix: angka foto hanya tersimpan ke bulan fotonya diunggah"
```

### Task 2: Hapus akun dari layar orientasi dan verifikasi email

**Files:**
- Modify: `routes/web.php`
- Create: `resources/js/Components/Takar/HapusAkun.jsx`
- Modify: `resources/js/Pages/Akun/Edit.jsx`, `resources/js/Pages/Orientasi/Index.jsx`, `resources/js/Pages/Auth/VerifyEmail.jsx`
- Test: `tests/Feature/AkunTest.php`

**Interfaces:**
- Produces: `export default function HapusAkun({ buka, onTutup })` — dialog `Konfirmasi` + `useForm({ password })` + `form.delete(route('akun.destroy'))`, dipindah utuh dari `KartuHapus` (termasuk penjaga Enter ganda dan `MasukanSandi`, yang ikut dipindah dan diekspor bernama dari berkas itu bila `Akun/Edit.jsx` masih memakainya).

- [ ] **Step 1: Tulis tes yang gagal** di `AkunTest`:

```php
public function test_akun_yang_belum_selesai_orientasi_bisa_dihapus(): void
{
    $u = User::factory()->create();
    $this->actingAs($u)->delete(route('akun.destroy'), ['password' => 'password'])->assertRedirect('/');
    $this->assertNull($u->fresh());
    $this->assertGuest();
}

public function test_akun_yang_belum_verifikasi_email_bisa_dihapus(): void
{
    $u = $this->akunSiap(['email_verified_at' => null]);
    $this->actingAs($u)->delete(route('akun.destroy'), ['password' => 'password'])->assertRedirect('/');
    $this->assertNull($u->fresh());
}

public function test_kata_sandi_salah_dari_layar_orientasi_kembali_ke_orientasi(): void
{
    $u = User::factory()->create();
    $this->actingAs($u)->from(route('orientasi.index'))->delete(route('akun.destroy'), ['password' => 'salah'])
        ->assertRedirect(route('orientasi.index'))->assertSessionHasErrors(['password' => 'Kata sandi tidak cocok.']);
    $this->assertNotNull($u->fresh());
}

public function test_halaman_akun_tetap_menunggu_orientasi_dan_verifikasi(): void
{
    $this->actingAs(User::factory()->create())->get(route('akun.edit'))->assertRedirect(route('orientasi.index'));
    $this->actingAs($this->akunSiap(['email_verified_at' => null]))->get(route('akun.edit'))->assertRedirect(route('verification.notice'));
}
```

- [ ] **Step 2: Jalankan, pastikan dua tes pertama gagal**

Run: `php artisan test --filter "test_akun_yang_belum|test_kata_sandi_salah_dari_layar_orientasi|test_halaman_akun_tetap_menunggu"`
Expected: `test_akun_yang_belum_selesai_orientasi_bisa_dihapus` dan `test_kata_sandi_salah_dari_layar_orientasi_*` FAIL (dialihkan ke orientasi), `test_akun_yang_belum_verifikasi_email_bisa_dihapus` FAIL (dialihkan ke verifikasi); `test_halaman_akun_tetap_menunggu_*` PASS (penjaga).

- [ ] **Step 3: Pindahkan rute** `Route::delete('/akun', [ProfileController::class, 'destroy'])->name('akun.destroy')` keluar dari grup `['auth', PerluOrientasi::class, 'verified']` ke `->middleware('auth')` sendiri, dengan komentar satu baris alasannya. `GET`/`PATCH /akun` tetap di grup.

- [ ] **Step 4: Jalankan tes, pastikan lulus**

Run: perintah Step 2, lalu `php artisan test`
Expected: keempat tes PASS; suite hijau.

- [ ] **Step 5: Komponen dan tautan**

- `HapusAkun.jsx` berisi dialog dari `KartuHapus`; `KartuHapus` memakai `<HapusAkun buka={buka} onTutup={() => setBuka(false)} />`.
- Orientasi: di kepala, tombol `lnk` "Hapus akun" sebelum "Keluar" yang membuka `HapusAkun`.
- Verifikasi email: kalimat menjadi "Salah email? Ganti email, keluar, atau hapus akun" ("hapus akun" tombol `lnk` yang membuka `HapusAkun`).
- `npm run build` sukses.

- [ ] **Step 6: Cek browser lokal** (server lokal + akun baru lewat /register): dialog terbuka di Orientasi dan di Verifikasi email dengan gaya yang sama seperti di Akun, kata sandi salah menampilkan "Kata sandi tidak cocok.", kata sandi benar menghapus akun dan kembali ke `/`, 0 galat konsol, lebar 390 px tidak terpotong. Hapus akun di halaman Akun tetap bekerja.

- [ ] **Step 7: Commit**

```bash
vendor/bin/pint routes/web.php tests/Feature/AkunTest.php
npx prettier --write --single-quote --tab-width 4 --print-width 160 resources/js/Components/Takar/HapusAkun.jsx resources/js/Pages/Akun/Edit.jsx resources/js/Pages/Orientasi/Index.jsx resources/js/Pages/Auth/VerifyEmail.jsx
git add -u resources/js/Components/Takar/HapusAkun.jsx && git commit -m "feat: akun baru bisa dihapus dari layar orientasi dan verifikasi email"
```

## Penutup

- Review akhir satu reviewer opus; semua temuan (termasuk Minor) diperbaiki dengan tes, maksimal 2 putaran.
- Deploy ke Railway, cek production: `/laporan`, `/akun` 200 untuk akun demo, 0 galat konsol. Akun baru tidak dibuat di production (pendaftaran mengirim email verifikasi lewat Brevo ke alamat sungguhan); layar orientasi dan verifikasi diuji lokal di Step 6 Task 2.
