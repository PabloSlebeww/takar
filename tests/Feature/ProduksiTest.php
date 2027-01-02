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

    public function test_ip_pengunjung_dibaca_dari_x_real_ip_railway(): void
    {
        // Railway mengirim IP asli lewat X-Real-IP; REMOTE_ADDR adalah proxy internal yang berganti tiap permintaan.
        $railway = fn (string $realIp, ?string $xffPalsu = null) => array_filter([
            'REMOTE_ADDR' => '100.64.0.'.random_int(1, 254),
            'HTTP_X_REAL_IP' => $realIp,
            'HTTP_X_FORWARDED_FOR' => $xffPalsu,
            'HTTP_X_FORWARDED_PROTO' => 'https',
        ], fn ($v) => $v !== null);

        for ($i = 0; $i < 10; $i++) {
            $this->withServerVariables($railway('203.0.113.50'))->post(route('demo.mulai'))->assertRedirect();
            $this->post('/logout');
        }
        // Pengunjung sama (meski REMOTE_ADDR proxy berubah) tetap terkunci karena IP dibaca dari X-Real-IP.
        $this->withServerVariables($railway('203.0.113.50'))->post(route('demo.mulai'))->assertStatus(429);
        // X-Forwarded-For palsu dari klien diabaikan saat X-Real-IP ada: pengunjung lain tidak ikut terkunci.
        $this->withServerVariables($railway('198.51.100.77', '203.0.113.50'))->post(route('demo.mulai'))->assertRedirect();
    }

    public function test_https_tetap_terbaca_saat_ip_diambil_dari_x_real_ip(): void
    {
        // Bentuk permintaan Railway yang sebenarnya: aset http di halaman https diblokir browser.
        $r = $this->withServerVariables(['REMOTE_ADDR' => '100.64.0.9', 'HTTP_X_REAL_IP' => '203.0.113.50', 'HTTP_X_FORWARDED_FOR' => '203.0.113.50, 152.233.0.7', 'HTTP_X_FORWARDED_PROTO' => 'https'])
            ->get('http://takar.example/beranda');

        $this->assertStringStartsWith('https://', (string) $r->headers->get('Location'));
        $r->assertHeader('Strict-Transport-Security');
        $this->assertSame('203.0.113.50', request()->ip());
    }

    public function test_batas_percobaan_tiap_tombol_dihitung_sendiri(): void
    {
        // Beberapa orang di satu Wi-Fi menghabiskan kuota Coba demo: lupa sandi, atur ulang, dan daftar tetap bisa dipakai.
        for ($i = 0; $i < 10; $i++) {
            $this->post(route('demo.mulai'))->assertRedirect();
            $this->post('/logout');
        }
        $this->post(route('demo.mulai'))->assertStatus(429);
        foreach (['/forgot-password', '/reset-password', '/register'] as $url) {
            $this->postJson($url, [])->assertStatus(422);
        }

        // Setelah masuk: mulai ulang demo tidak menghabiskan kuota ganti kata sandi.
        $u = User::factory()->create();
        for ($i = 0; $i < 7; $i++) {
            $this->actingAs($u)->post(route('demo.ulang'))->assertForbidden();
        }
        $this->actingAs($u)->putJson(route('password.update'), [])->assertStatus(422);
    }

    public function test_header_pengaman_dipasang_di_setiap_halaman(): void
    {
        $r = $this->get('/login');
        $r->assertHeader('X-Frame-Options', 'DENY');
        $r->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->assertStringContainsString("frame-ancestors 'none'", (string) $r->headers->get('Content-Security-Policy'));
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
