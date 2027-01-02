<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Notifications\EmailResetSandi;
use App\Notifications\EmailVerifikasi;
use App\Support\Gudang;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\SendQueuedNotifications;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Temuan review akhir rencana C: host tautan, email lewat antrean, batas daftar, dan ganti email. */
class KeamananAkunTest extends TestCase
{
    use SegarkanDatabase;

    private const DAFTAR = ['name' => 'Sari', 'email' => 'sari@contoh.id', 'password' => 'rahasia123', 'password_confirmation' => 'rahasia123'];

    public function test_host_palsu_dari_header_proxy_tidak_dipakai_untuk_tautan(): void
    {
        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.1', 'HTTP_X_FORWARDED_PROTO' => 'https', 'HTTP_X_FORWARDED_HOST' => 'evil.example'])
            ->get('/login')->assertOk();

        $this->assertTrue(request()->secure());
        $this->assertNotSame('evil.example', request()->getHost());
        $this->assertStringNotContainsString('evil.example', url('/reset-password/abc'));
    }

    public function test_email_verifikasi_tidak_dikirim_di_tengah_permintaan_daftar(): void
    {
        Queue::fake();

        $this->post('/register', self::DAFTAR)->assertRedirect();

        Queue::assertPushed(SendQueuedNotifications::class, fn ($job) => $job->notification instanceof EmailVerifikasi);
    }

    public function test_email_reset_tidak_dikirim_di_tengah_permintaan_lupa_sandi(): void
    {
        Queue::fake();
        User::factory()->create(['email' => 'ada@contoh.id']);

        $this->post(route('password.email'), ['email' => 'ada@contoh.id'])->assertSessionHasNoErrors()->assertSessionHas('status');

        Queue::assertPushed(SendQueuedNotifications::class, fn ($job) => $job->notification instanceof EmailResetSandi);
    }

    public function test_email_akun_diantrekan_dengan_percobaan_ulang_dan_tetap_berbahasa_indonesia(): void
    {
        $u = User::factory()->create();

        foreach ([new EmailVerifikasi, new EmailResetSandi('token-uji')] as $n) {
            $this->assertInstanceOf(ShouldQueue::class, $n);
            $this->assertGreaterThan(1, $n->tries, 'worker berjalan --tries=1; email butuh percobaan ulang sendiri');
        }
        $this->assertInstanceOf(VerifyEmail::class, new EmailVerifikasi);
        $this->assertInstanceOf(ResetPassword::class, new EmailResetSandi('x'));
        $this->assertSame('Pastikan email akun Takar', (new EmailVerifikasi)->toMail($u)->subject);
        $this->assertSame('Buat kata sandi baru Takar', (new EmailResetSandi('x'))->toMail($u)->subject);
    }

    public function test_daftar_dibatasi_per_jaringan(): void
    {
        Notification::fake();

        for ($i = 1; $i <= 5; $i++) {
            $this->post('/register', [...self::DAFTAR, 'email' => "orang{$i}@contoh.id"])->assertRedirect();
            $this->post('/logout');
        }

        $this->post('/register', [...self::DAFTAR, 'email' => 'orang6@contoh.id'])->assertStatus(429);
        $this->assertDatabaseMissing('users', ['email' => 'orang6@contoh.id']);
    }

    public function test_lupa_sandi_dibatasi_per_jaringan(): void
    {
        Notification::fake();

        for ($i = 1; $i <= 5; $i++) {
            $this->post(route('password.email'), ['email' => "acak{$i}@contoh.id"])->assertSessionHasNoErrors();
        }

        $this->post(route('password.email'), ['email' => 'acak6@contoh.id'])->assertStatus(429);
    }

    public function test_ganti_email_mengirim_tautan_verifikasi_ke_alamat_baru(): void
    {
        Notification::fake();
        $u = User::factory()->create(['email' => 'lama@contoh.id']);
        $g = Gudang::untuk($u);
        $g->simpanPengaturan(['usaha' => 'Kue Sari', 'wa' => '6281234567890']);
        $g->selesaikanOrientasi();

        $this->actingAs($u)->patch(route('akun.update'), ['email' => 'baru@contoh.id', 'current_password' => 'password'])->assertSessionHasNoErrors();

        $this->assertNull($u->fresh()->email_verified_at);
        Notification::assertSentTo($u->fresh(), EmailVerifikasi::class);
    }

    public function test_email_salah_bisa_diganti_dari_halaman_verifikasi(): void
    {
        Notification::fake();
        $u = User::factory()->create(['email' => 'salah@contoh.id', 'email_verified_at' => null]);

        $this->actingAs($u)->from(route('verification.notice'))
            ->patch(route('verification.ganti-email'), ['email' => 'benar@contoh.id', 'current_password' => 'password'])
            ->assertRedirect(route('verification.notice'))->assertSessionHas('status', 'email-diganti');

        $this->assertSame('benar@contoh.id', $u->fresh()->email);
        $this->assertNull($u->fresh()->email_verified_at);
        Notification::assertSentTo($u->fresh(), EmailVerifikasi::class);
    }

    public function test_ganti_email_dari_verifikasi_wajib_kata_sandi(): void
    {
        Notification::fake();
        $u = User::factory()->create(['email' => 'salah@contoh.id', 'email_verified_at' => null]);

        // Tanpa kata sandi, atau kata sandi salah: email tidak berganti (sesi yang tertinggal login tidak bisa mengambil akun).
        $this->actingAs($u)->patch(route('verification.ganti-email'), ['email' => 'baru@contoh.id'])->assertSessionHasErrors('current_password');
        $this->actingAs($u)->patch(route('verification.ganti-email'), ['email' => 'baru@contoh.id', 'current_password' => 'salah'])->assertSessionHasErrors('current_password');

        $this->assertSame('salah@contoh.id', $u->fresh()->email);
        Notification::assertNothingSent();
    }

    public function test_ganti_email_dari_verifikasi_menolak_alamat_terpakai_dan_akun_demo(): void
    {
        Notification::fake();
        User::factory()->create(['email' => 'terpakai@contoh.id']);
        $u = User::factory()->create(['email_verified_at' => null]);

        $this->actingAs($u)->patch(route('verification.ganti-email'), ['email' => 'terpakai@contoh.id'])->assertSessionHasErrors('email');
        $this->actingAs($u)->patch(route('verification.ganti-email'), ['email' => 'bukan-email'])->assertSessionHasErrors('email');

        $demo = User::factory()->create(['is_demo' => true]);
        $this->actingAs($demo)->patch(route('verification.ganti-email'), ['email' => 'orang@contoh.id'])->assertForbidden();
        Notification::assertNothingSent();
    }
}
