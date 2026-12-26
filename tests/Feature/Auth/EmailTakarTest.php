<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Support\Gudang;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Notification;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Verifikasi email untuk akun sungguhan (bukan demo) dan reset kata sandi berbahasa Indonesia. */
class EmailTakarTest extends TestCase
{
    use SegarkanDatabase;

    private function akunSelesaiOrientasi(array $atribut = []): User
    {
        $u = User::factory()->create($atribut);
        $g = Gudang::untuk($u);
        $g->simpanPengaturan(['usaha' => 'Kue Sari', 'wa' => '6281234567890']);
        $g->selesaikanOrientasi();

        return $u;
    }

    public function test_akun_belum_verifikasi_diarahkan_ke_halaman_verifikasi(): void
    {
        $u = $this->akunSelesaiOrientasi(['email_verified_at' => null]);
        $this->actingAs($u)->get('/beranda')->assertRedirect(route('verification.notice'));
        $this->get(route('verification.notice'))->assertOk()->assertInertia(fn ($p) => $p->component('Auth/VerifyEmail'));
        // Orientasi tetap bisa diisi sebelum verifikasi.
        $this->actingAs(User::factory()->create(['email_verified_at' => null]))->get(route('orientasi.index'))->assertOk();
    }

    public function test_akun_demo_tidak_perlu_verifikasi(): void
    {
        $u = User::factory()->create(['email_verified_at' => null, 'is_demo' => true]);
        $this->actingAs($u)->get('/beranda')->assertOk();
        $this->assertTrue($u->hasVerifiedEmail());
    }

    public function test_daftar_mengirim_email_verifikasi_berbahasa_indonesia(): void
    {
        Notification::fake();
        $this->post('/register', ['name' => 'Sari', 'email' => 'sari@contoh.id', 'password' => 'rahasia123', 'password_confirmation' => 'rahasia123']);
        $u = User::where('email', 'sari@contoh.id')->firstOrFail();
        Notification::assertSentTo($u, \App\Notifications\EmailVerifikasi::class, function ($n) use ($u) {
            $mail = $n->toMail($u);
            $this->assertSame('Pastikan email akun Takar', $mail->subject);
            $this->assertSame('Pastikan email', $mail->actionText);

            return true;
        });

        $this->post('/logout');
        $this->post(route('demo.mulai'));
        Notification::assertCount(1);
    }

    public function test_lupa_sandi_tidak_membocorkan_email_terdaftar(): void
    {
        Notification::fake();
        $u = User::factory()->create(['email' => 'ada@contoh.id']);
        $pesan = 'Bila email itu terdaftar, tautan untuk membuat kata sandi baru sudah dikirim. Cek kotak masuk atau folder spam.';

        $this->post(route('password.email'), ['email' => 'ada@contoh.id'])->assertSessionHas('status', $pesan)->assertSessionHasNoErrors();
        $this->post(route('password.email'), ['email' => 'tidak-ada@contoh.id'])->assertSessionHas('status', $pesan)->assertSessionHasNoErrors();
        Notification::assertSentTo($u, \App\Notifications\EmailResetSandi::class, function ($n) use ($u) {
            $this->assertSame('Buat kata sandi baru Takar', $n->toMail($u)->subject);

            return true;
        });
        Notification::assertCount(1);
    }

    public function test_lupa_sandi_akun_demo_tidak_mengirim_email(): void
    {
        Notification::fake();
        User::factory()->create(['email' => 'demo-x@demo.takar', 'is_demo' => true]);
        $this->post(route('password.email'), ['email' => 'demo-x@demo.takar'])->assertSessionHasNoErrors();
        Notification::assertNothingSent();
    }

    public function test_halaman_lupa_dan_reset_bergaya_takar(): void
    {
        $this->get(route('password.request'))->assertInertia(fn ($p) => $p->component('Auth/ForgotPassword'));
        $this->get(route('login'))->assertInertia(fn ($p) => $p->where('canResetPassword', true));
    }
}
