<?php

namespace Tests\Feature;

use App\Http\Controllers\LaporanController;
use App\Models\User;
use App\Notifications\EmailVerifikasi;
use App\Support\FotoSementara;
use App\Support\Gudang;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use League\Flysystem\UnableToDeleteFile;
use Mockery;
use Tests\KoneksiSesiTerpisah;
use Tests\PakaiDataContoh;
use Tests\TestCase;

/** Halaman Akun (/akun): email masuk, kata sandi, hapus akun. Menggantikan halaman profil bawaan Breeze. */
class AkunTest extends TestCase
{
    use KoneksiSesiTerpisah, PakaiDataContoh, RefreshDatabase;

    private function akunSiap(array $atribut = []): User
    {
        $u = User::factory()->create($atribut);
        $g = Gudang::untuk($u);
        $g->simpanPengaturan(['usaha' => 'Kue Sari', 'wa' => '6281234567890']);
        $g->selesaikanOrientasi();

        return $u;
    }

    public function test_halaman_akun_tampil(): void
    {
        $u = $this->akunSiap(['email' => 'sari@contoh.id']);

        $this->actingAs($u)->get(route('akun.edit'))->assertOk()
            ->assertInertia(fn ($p) => $p->component('Akun/Edit')->where('akun.email', 'sari@contoh.id')->where('akun.demo', false));
    }

    public function test_alamat_profil_lama_dialihkan_ke_akun(): void
    {
        $this->actingAs($this->akunSiap())->get('/profile')->assertRedirect('/akun');
    }

    public function test_ganti_email_meminta_verifikasi_alamat_baru(): void
    {
        Notification::fake();
        $u = $this->akunSiap(['email' => 'lama@contoh.id']);

        $this->actingAs($u)->patch(route('akun.update'), ['email' => 'Baru@Contoh.id', 'current_password' => 'password'])
            ->assertSessionHasNoErrors()->assertRedirect(route('verification.notice'))->assertSessionHas('status', 'email-diganti');

        $this->assertSame(['baru@contoh.id', null], [$u->fresh()->email, $u->fresh()->email_verified_at]);
        Notification::assertSentTo($u->fresh(), EmailVerifikasi::class);
    }

    public function test_email_sama_tidak_mengubah_verifikasi(): void
    {
        Notification::fake();
        $u = $this->akunSiap(['email' => 'sari@contoh.id']);

        $this->actingAs($u)->patch(route('akun.update'), ['email' => 'sari@contoh.id', 'current_password' => 'password'])->assertSessionHasNoErrors();

        $this->assertNotNull($u->fresh()->email_verified_at);
        Notification::assertNothingSent();
    }

    public function test_email_terpakai_atau_salah_ditolak_dengan_pesan_indonesia(): void
    {
        User::factory()->create(['email' => 'dipakai@contoh.id']);
        $u = $this->akunSiap();

        $this->actingAs($u)->patch(route('akun.update'), ['email' => 'dipakai@contoh.id', 'current_password' => 'password'])
            ->assertSessionHasErrors(['email' => 'Email ini sudah dipakai akun lain.']);
        $this->actingAs($u)->patch(route('akun.update'), ['email' => 'bukan-email', 'current_password' => 'password'])
            ->assertSessionHasErrors(['email' => 'Tulis alamat email yang benar, misalnya nama@gmail.com.']);
    }

    /** Sesi yang tertinggal login (HP dipinjam) tidak boleh mengganti email lalu mengambil akun lewat lupa kata sandi. */
    public function test_ganti_email_butuh_kata_sandi_yang_benar(): void
    {
        Notification::fake();
        $u = $this->akunSiap(['email' => 'sari@contoh.id']);

        $this->actingAs($u)->patch(route('akun.update'), ['email' => 'orang@lain.id'])
            ->assertSessionHasErrors(['current_password' => 'Tulis kata sandi untuk memastikan.']);
        $this->actingAs($u)->patch(route('akun.update'), ['email' => 'orang@lain.id', 'current_password' => 'salah'])
            ->assertSessionHasErrors(['current_password' => 'Kata sandi tidak cocok.']);

        $this->assertSame('sari@contoh.id', $u->fresh()->email);
        Notification::assertNothingSent();
    }

    public function test_ganti_kata_sandi(): void
    {
        $u = $this->akunSiap();

        $this->actingAs($u)->from(route('akun.edit'))->put(route('password.update'), [
            'current_password' => 'password', 'password' => 'sandi-baru-123', 'password_confirmation' => 'sandi-baru-123',
        ])->assertSessionHasNoErrors()->assertRedirect(route('akun.edit'))->assertSessionHas('toast', 'Kata sandi sudah diganti.');

        $this->assertTrue(Hash::check('sandi-baru-123', $u->fresh()->password));
    }

    /** Tabel sesi di koneksi lain (SESSION_CONNECTION): sesi lain di sana yang dihapus, bukan di koneksi bawaan. */
    public function test_ganti_kata_sandi_memakai_koneksi_sesi(): void
    {
        $u = $this->akunSiap();
        $this->pakaiKoneksiSesiTerpisah();
        DB::connection('sesi')->table('sessions')->insert(['id' => 'sesi-lain', 'user_id' => $u->id, 'ip_address' => '1.1.1.1', 'user_agent' => 'x', 'payload' => '', 'last_activity' => time()]);

        $this->actingAs($u)->put(route('password.update'), ['current_password' => 'password', 'password' => 'sandi-baru-123', 'password_confirmation' => 'sandi-baru-123'])
            ->assertSessionHasNoErrors();

        $this->assertSame(0, DB::connection('sesi')->table('sessions')->where('id', 'sesi-lain')->count());
    }

    /** Browser lain yang masih masuk (mis. laptop bersama) keluar setelah kata sandi diganti. */
    public function test_ganti_kata_sandi_mengeluarkan_sesi_lain(): void
    {
        config(['session.driver' => 'database']);
        $u = $this->akunSiap();
        DB::table('sessions')->insert(['id' => 'sesi-lain', 'user_id' => $u->id, 'ip_address' => '1.1.1.1', 'user_agent' => 'x', 'payload' => '', 'last_activity' => time()]);

        $this->actingAs($u)->put(route('password.update'), ['current_password' => 'password', 'password' => 'sandi-baru-123', 'password_confirmation' => 'sandi-baru-123'])
            ->assertSessionHasNoErrors();

        $this->assertSame(0, DB::table('sessions')->where('id', 'sesi-lain')->count());
        $this->assertAuthenticatedAs($u);
    }

    /** Perangkat yang masuk dengan "ingat saya" tidak bisa masuk lagi lewat cookie lama setelah kata sandi diganti. */
    public function test_ganti_kata_sandi_membatalkan_cookie_ingat_saya_lama(): void
    {
        $u = $this->akunSiap();
        $u->forceFill(['remember_token' => 'token-lama'])->save();
        $cookie = $u->id.'|token-lama|'.$u->password;
        // Cookie ini memang bisa dipakai masuk sebelum kata sandi diganti.
        $this->withCookie(auth()->guard()->getRecallerName(), $cookie)->get(route('dashboard'))->assertOk();
        $this->assertAuthenticatedAs($u);
        $this->app['auth']->forgetGuards();
        $this->flushSession();

        $this->actingAs($u)->put(route('password.update'), ['current_password' => 'password', 'password' => 'sandi-baru-123', 'password_confirmation' => 'sandi-baru-123'])
            ->assertSessionHasNoErrors();
        $this->app['auth']->forgetGuards();
        $this->flushSession();

        $this->withCookie(auth()->guard()->getRecallerName(), $cookie)->get(route('dashboard'))->assertRedirect(route('login'));
        $this->assertGuest();
    }

    public function test_kata_sandi_salah_atau_pendek_ditolak_dengan_pesan_indonesia(): void
    {
        $u = $this->akunSiap();

        $this->actingAs($u)->put(route('password.update'), ['current_password' => 'salah', 'password' => 'sandi-baru-123', 'password_confirmation' => 'sandi-baru-123'])
            ->assertSessionHasErrors(['current_password' => 'Kata sandi sekarang tidak cocok.']);
        $this->actingAs($u)->put(route('password.update'), ['current_password' => 'password', 'password' => 'pendek', 'password_confirmation' => 'pendek'])
            ->assertSessionHasErrors(['password' => 'Kata sandi paling sedikit 8 huruf.']);
        $this->actingAs($u)->put(route('password.update'), ['current_password' => 'password', 'password' => 'sandi-baru-123', 'password_confirmation' => 'lain-lagi-123'])
            ->assertSessionHasErrors(['password' => 'Kata sandi dan ulangannya belum sama.']);
    }

    public function test_hapus_akun_menghapus_semua_data_dan_foto_nota(): void
    {
        Storage::fake(LaporanController::DISK);
        $u = $this->masukDenganDataContoh();
        Storage::disk(LaporanController::DISK)->put('laporan-foto/nota-a.jpg', 'x');
        DB::table('stock_reports')->where('user_id', $u->id)->limit(1)->update(['foto_path' => 'laporan-foto/nota-a.jpg']);

        $this->delete(route('akun.destroy'), ['password' => 'password'])->assertSessionHasNoErrors()->assertRedirect('/');

        $this->assertGuest();
        $this->assertNull(User::find($u->id));
        foreach (['stores', 'products', 'shipments', 'stock_reports', 'invoices', 'agent_tasks', 'audit_logs', 'pengaturan_usaha'] as $tabel) {
            $this->assertSame(0, DB::table($tabel)->where('user_id', $u->id)->count(), $tabel);
        }
        Storage::disk(LaporanController::DISK)->assertMissing('laporan-foto/nota-a.jpg');
    }

    /** Foto yang sudah diunggah tapi belum disimpan ke laporan ikut dihapus bersama akun. */
    public function test_hapus_akun_ikut_menghapus_foto_yang_belum_disimpan(): void
    {
        Storage::fake(LaporanController::DISK);
        $u = $this->masukDenganDataContoh();
        Storage::disk(LaporanController::DISK)->put('belum-simpan.jpg', 'x');
        FotoSementara::simpan($u->id, (int) DB::table('stores')->where('user_id', $u->id)->value('id'), ['berkas' => 'belum-simpan.jpg', 'nama' => 'nota.jpg', 'ulang' => 0, 'periode' => '2026-12', 'baca' => []]);

        $this->delete(route('akun.destroy'), ['password' => 'password'])->assertSessionHasNoErrors()->assertRedirect('/');

        Storage::disk(LaporanController::DISK)->assertMissing('belum-simpan.jpg');
    }

    /** Penyimpanan foto (R2) gagal sementara: akun tetap terhapus, bukan galat 500 dengan akun kosong. */
    public function test_hapus_akun_tetap_tuntas_bila_penyimpanan_foto_gagal(): void
    {
        $u = $this->masukDenganDataContoh();
        DB::table('stock_reports')->where('user_id', $u->id)->limit(1)->update(['foto_path' => 'nota-a.jpg']);
        $rusak = Mockery::mock(FilesystemAdapter::class);
        $rusak->shouldReceive('delete')->andThrow(UnableToDeleteFile::atLocation('nota-a.jpg', 'koneksi terputus'));
        Storage::set(LaporanController::DISK, $rusak);

        $this->delete(route('akun.destroy'), ['password' => 'password'])->assertRedirect('/');

        $this->assertGuest();
        $this->assertNull(User::find($u->id));
    }

    /** Penyimpanan yang menggantung tidak boleh meninggalkan akun kosong: akun sudah terhapus sebelum berkas disentuh. */
    public function test_akun_terhapus_sebelum_berkas_foto_disentuh(): void
    {
        $u = $this->masukDenganDataContoh();
        DB::table('stock_reports')->where('user_id', $u->id)->limit(1)->update(['foto_path' => 'nota-a.jpg']);
        $saatHapus = [];
        $disk = Mockery::mock(FilesystemAdapter::class);
        $disk->shouldReceive('delete')->andReturnUsing(function () use ($u, &$saatHapus) {
            $saatHapus[] = User::find($u->id) === null;

            return true;
        });
        Storage::set(LaporanController::DISK, $disk);

        $this->delete(route('akun.destroy'), ['password' => 'password'])->assertRedirect('/');

        $this->assertSame([true], $saatHapus);
    }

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

    public function test_kata_sandi_salah_dari_layar_verifikasi_kembali_ke_verifikasi(): void
    {
        $u = $this->akunSiap(['email_verified_at' => null]);
        $this->actingAs($u)->from(route('verification.notice'))->delete(route('akun.destroy'), ['password' => 'salah'])
            ->assertRedirect(route('verification.notice'))->assertSessionHasErrors(['password' => 'Kata sandi tidak cocok.']);
        $this->assertNotNull($u->fresh());
    }

    public function test_halaman_akun_tetap_menunggu_orientasi_dan_verifikasi(): void
    {
        $this->actingAs(User::factory()->create())->get(route('akun.edit'))->assertRedirect(route('orientasi.index'));
        $this->actingAs($this->akunSiap(['email_verified_at' => null]))->get(route('akun.edit'))->assertRedirect(route('verification.notice'));
    }

    public function test_hapus_akun_butuh_kata_sandi_yang_benar(): void
    {
        $u = $this->akunSiap();

        $this->actingAs($u)->from(route('akun.edit'))->delete(route('akun.destroy'), ['password' => 'salah'])
            ->assertSessionHasErrors(['password' => 'Kata sandi tidak cocok.'])->assertRedirect(route('akun.edit'));

        $this->assertNotNull($u->fresh());
    }
}
