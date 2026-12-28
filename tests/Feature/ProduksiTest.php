<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Support\Facades\Context;
use Symfony\Component\Mailer\Bridge\Brevo\Transport\BrevoApiTransport;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Perilaku yang baru terlihat di balik proxy Railway: IP pengunjung, skema HTTPS, dan konteks log. */
class ProduksiTest extends TestCase
{
    use SegarkanDatabase;

    public function test_kuota_demo_dihitung_per_pengunjung_di_balik_proxy(): void
    {
        $lewat = fn (string $ip) => ['REMOTE_ADDR' => '10.0.0.1', 'HTTP_X_FORWARDED_FOR' => $ip, 'HTTP_X_FORWARDED_PROTO' => 'https'];
        for ($i = 0; $i < 10; $i++) {
            $this->withServerVariables($lewat('203.0.113.7'))->post(route('demo.mulai'))->assertRedirect();
            $this->post('/logout');
        }
        $this->withServerVariables($lewat('203.0.113.7'))->post(route('demo.mulai'))->assertStatus(429);
        // Pengunjung lain lewat proxy yang sama tidak ikut terkunci.
        $this->withServerVariables($lewat('198.51.100.9'))->post(route('demo.mulai'))->assertRedirect();
    }

    public function test_skema_https_dari_proxy_dipakai_untuk_tautan(): void
    {
        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.1', 'HTTP_X_FORWARDED_PROTO' => 'https', 'HTTP_X_FORWARDED_HOST' => 'takar.example'])
            ->get('/login')->assertOk();
        $this->assertTrue(request()->secure());
    }

    public function test_email_production_lewat_api_brevo_bukan_smtp(): void
    {
        // Railway paket gratis menutup SMTP keluar; email dikirim lewat API HTTPS Brevo.
        config(['mail.default' => 'brevo', 'services.brevo.key' => 'xkeysib-uji']);
        $transport = app('mail.manager')->mailer('brevo')->getSymfonyTransport();
        $this->assertInstanceOf(BrevoApiTransport::class, $transport);
        $this->assertSame('brevo', config('mail.mailers.brevo.transport'));
    }

    public function test_log_memuat_user_id_tanpa_data_lain(): void
    {
        $u = User::factory()->create(['is_demo' => true]);
        $this->actingAs($u)->get('/beranda')->assertOk();
        $this->assertSame($u->id, Context::get('user_id'));
        $this->assertSame(['user_id'], array_keys(Context::all()));
    }
}
