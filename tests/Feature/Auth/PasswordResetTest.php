<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Notifications\EmailResetSandi;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\KoneksiSesiTerpisah;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use KoneksiSesiTerpisah, RefreshDatabase;

    public function test_reset_password_link_screen_can_be_rendered(): void
    {
        $response = $this->get('/forgot-password');

        $response->assertStatus(200);
    }

    public function test_reset_password_link_can_be_requested(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        $this->post('/forgot-password', ['email' => $user->email]);

        Notification::assertSentTo($user, EmailResetSandi::class);
    }

    public function test_reset_password_screen_can_be_rendered(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        $this->post('/forgot-password', ['email' => $user->email]);

        Notification::assertSentTo($user, EmailResetSandi::class, function ($notification) {
            $response = $this->get('/reset-password/'.$notification->token);

            $response->assertStatus(200);

            return true;
        });
    }

    public function test_password_can_be_reset_with_valid_token(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        $this->post('/forgot-password', ['email' => $user->email]);

        Notification::assertSentTo($user, EmailResetSandi::class, function ($notification) use ($user) {
            $response = $this->post('/reset-password', [
                'token' => $notification->token,
                'email' => $user->email,
                'password' => 'password',
                'password_confirmation' => 'password',
            ]);

            $response
                ->assertSessionHasNoErrors()
                ->assertRedirect(route('login'));

            return true;
        });
    }

    /** Tabel sesi di koneksi lain (SESSION_CONNECTION): sesi di sana yang diakhiri. */
    public function test_atur_ulang_kata_sandi_memakai_koneksi_sesi(): void
    {
        $user = User::factory()->create();
        $this->pakaiKoneksiSesiTerpisah();
        DB::connection('sesi')->table('sessions')->insert(['id' => 'hp-hilang', 'user_id' => $user->id, 'ip_address' => '1.1.1.1', 'user_agent' => 'x', 'payload' => '', 'last_activity' => time()]);

        $this->post('/reset-password', ['token' => Password::createToken($user), 'email' => $user->email, 'password' => 'sandi-baru-123', 'password_confirmation' => 'sandi-baru-123'])
            ->assertSessionHasNoErrors()->assertRedirect(route('login'));

        $this->assertSame(0, DB::connection('sesi')->table('sessions')->where('user_id', $user->id)->count());
    }

    /** Lupa kata sandi biasanya karena perangkat hilang atau dipinjam: semua sesi lama berakhir setelah diatur ulang. */
    public function test_atur_ulang_kata_sandi_mengakhiri_semua_sesi(): void
    {
        config(['session.driver' => 'database']);
        $user = User::factory()->create();
        DB::table('sessions')->insert(['id' => 'hp-hilang', 'user_id' => $user->id, 'ip_address' => '1.1.1.1', 'user_agent' => 'x', 'payload' => '', 'last_activity' => time()]);

        $this->post('/reset-password', ['token' => Password::createToken($user), 'email' => $user->email, 'password' => 'sandi-baru-123', 'password_confirmation' => 'sandi-baru-123'])
            ->assertSessionHasNoErrors()->assertRedirect(route('login'));

        $this->assertSame(0, DB::table('sessions')->where('user_id', $user->id)->count());
    }
}
