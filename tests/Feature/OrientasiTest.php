<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\Gudang;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Daftar akun baru, orientasi 4 langkah, dan akun kosong yang membuka semua halaman. */
class OrientasiTest extends TestCase
{
    use SegarkanDatabase;

    private const HALAMAN = ['dashboard', 'laporan.index', 'agen.index', 'persetujuan.index', 'tagihan.index', 'kiriman.index', 'rekomendasi.index', 'toko.index', 'produk.index', 'riwayat.index', 'pengaturan.edit'];

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-12-20 10:00:00');
    }

    private function daftar(): User
    {
        $this->post('/register', ['name' => 'Rina Marlina', 'email' => 'rina@contoh.com', 'password' => 'rahasia-rina-1', 'password_confirmation' => 'rahasia-rina-1'])
            ->assertRedirect(route('orientasi.index'));

        return User::where('email', 'rina@contoh.com')->firstOrFail();
    }

    private function langkah(string $harap): void
    {
        $this->get(route('orientasi.index'))->assertOk()->assertInertia(fn ($p) => $p->component('Orientasi/Index')->where('langkah', $harap));
    }

    public function test_daftar_akun_baru_diarahkan_ke_orientasi(): void
    {
        $u = $this->daftar();
        $this->assertFalse($u->is_demo);
        $this->assertSame('Rina Marlina', Gudang::untuk($u)->pengaturan()['nama']);
        $this->get('/beranda')->assertRedirect(route('orientasi.index'));
        $this->get('/toko')->assertRedirect(route('orientasi.index'));
        $this->langkah('usaha');
    }

    public function test_empat_langkah_sampai_beranda(): void
    {
        $u = $this->daftar();
        $this->post(route('orientasi.selesai'))->assertSessionHasErrors('langkah');

        $this->post(route('orientasi.usaha'), ['usaha' => 'Kue Bu Rina', 'nama' => 'Rina Marlina', 'sapaan' => 'bapak', 'wa' => '0812 1111 2222'])
            ->assertRedirect(route('orientasi.index'));
        $this->assertSame('6281211112222', Gudang::untuk($u)->pengaturan()['wa']);
        $this->assertSame('bapak', Gudang::untuk($u)->pengaturan()['sapaan']);
        $this->langkah('produk');

        $this->post(route('orientasi.produk'), ['nama' => 'Keripik pedas', 'namaPendek' => 'Keripik', 'ikon' => 'flame', 'hargaSetor' => 8000, 'masaSimpanHari' => 30])
            ->assertRedirect(route('orientasi.index'));
        $this->langkah('toko');
        $pid = array_key_first(Gudang::untuk($u)->semua()['produk']);

        $this->post(route('orientasi.toko'), ['nama' => 'Warung Dago', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'tipe' => 'warung', 'wa' => '0812 3333 4444', 'saldoAwal' => [$pid => 12]])
            ->assertRedirect(route('orientasi.index'));
        $this->langkah('selesai');
        $toko = array_values(Gudang::untuk($u)->semua()['toko'])[0];
        $this->assertSame(12, $toko['saldoAwal']['item'][$pid] ?? $toko['saldoAwal'][$pid] ?? null);

        $this->post(route('orientasi.selesai'))->assertRedirect(route('dashboard'));
        // Akun hasil daftar belum memastikan email: Beranda menunggu verifikasi (rencana C Task 3).
        $this->get('/beranda')->assertRedirect(route('verification.notice'));
        $u->markEmailAsVerified();
        $this->actingAs($u->fresh())->get('/beranda')->assertOk();
        $this->get(route('orientasi.index'))->assertRedirect(route('dashboard'));
    }

    public function test_toko_pertama_bisa_diberi_alamat_dan_tautan_maps(): void
    {
        $u = $this->daftar();
        $this->post(route('orientasi.toko'), ['nama' => 'Warung Dago', 'area' => 'Dago', 'wa' => '0812 3333 4444'])
            ->assertSessionHasErrors(['alamat' => 'Isi alamat toko supaya kurir tahu tujuannya.']);
        $this->post(route('orientasi.toko'), ['nama' => 'Warung Dago', 'area' => 'Dago', 'wa' => '0812 3333 4444', 'alamat' => 'Jl. Dago Barat No. 7', 'tautanMaps' => 'https://maps.app.goo.gl/AbC123xyz'])
            ->assertSessionHasNoErrors();
        $toko = array_values(Gudang::untuk($u)->semua()['toko'])[0];
        $this->assertSame('Jl. Dago Barat No. 7', $toko['alamat']);
        $this->assertSame('https://maps.app.goo.gl/AbC123xyz', $toko['tautanMaps']);
        $this->assertNull($toko['lat']);
    }

    public function test_akun_kosong_membuka_semua_halaman(): void
    {
        $u = User::factory()->create();
        DB::table('pengaturan_usaha')->insert(['user_id' => $u->id, 'nama' => 'Rina', 'usaha' => 'Kue Rina', 'wa' => '6281211112222', 'tempo_hari' => 7, 'pesan_tagihan' => Gudang::PESAN_BAWAAN, 'orientasi_selesai_at' => now(), 'created_at' => now(), 'updated_at' => now()]);
        $this->actingAs($u);

        foreach (self::HALAMAN as $nama) {
            $this->get(route($nama))->assertOk();
        }
        $this->get(route('toko.index'))->assertInertia(fn ($p) => $p->where('toko', []));
        $this->get(route('agen.index'))->assertInertia(fn ($p) => $p->where('tugas', []));
        $this->get(route('kiriman.create'))->assertOk();
        $this->get(route('laporan.index', ['periode' => '2026-12']))->assertOk();
    }

    public function test_akun_tanpa_baris_pengaturan_mendapat_templat_bawaan(): void
    {
        $u = User::factory()->create();
        $this->actingAs($u)->post(route('orientasi.usaha'), ['usaha' => 'Kue Sari', 'nama' => 'Sari', 'sapaan' => 'ibu', 'wa' => '081234567890'])->assertRedirect();
        $this->assertSame(Gudang::PESAN_BAWAAN, Gudang::untuk($u)->pengaturan()['pesanTagihan']);
    }

    public function test_akun_tanpa_pengaturan_dan_akun_demo(): void
    {
        // Akun lama tanpa baris pengaturan diarahkan ke orientasi, bukan galat.
        $this->actingAs(User::factory()->create())->get('/beranda')->assertRedirect(route('orientasi.index'));
        // Akun demo tidak pernah melewati orientasi.
        $this->actingAs(User::factory()->create(['is_demo' => true]))->get('/beranda')->assertOk();
    }

    public function test_kembali_mengubah_data_yang_sama_bukan_menambah(): void
    {
        $u = $this->daftar();
        $this->get(route('orientasi.index', ['langkah' => 'toko']))->assertInertia(fn ($p) => $p->where('langkah', 'usaha')->where('sebelumnya', null));
        $this->post(route('orientasi.usaha'), ['usaha' => 'Kue Bu Rina', 'nama' => 'Rina Marlina', 'sapaan' => 'ibu', 'wa' => '0812 1111 2222']);
        $produk = ['nama' => 'Keripik pedas', 'namaPendek' => 'Keripik', 'ikon' => 'flame', 'hargaSetor' => 8000, 'masaSimpanHari' => 45];
        $this->post(route('orientasi.produk'), $produk);
        $pid = Gudang::untuk($u)->produkPertama();

        // Dari langkah toko kembali ke produk: isian lama muncul, disimpan dengan nama yang sama.
        $this->get(route('orientasi.index', ['langkah' => 'produk']))
            ->assertInertia(fn ($p) => $p->where('langkah', 'produk')->where('sebelumnya', 'usaha')->where('isian.produk.nama', 'Keripik pedas')->where('isian.produk.masaSimpanHari', 45));
        $this->post(route('orientasi.produk'), ['hargaSetor' => 9000] + $produk)->assertSessionHasNoErrors()->assertRedirect(route('orientasi.index'));
        $this->assertCount(1, Gudang::untuk($u)->semua()['produk']);
        $this->assertSame(9000, Gudang::untuk($u)->cariProduk($pid)['hargaSetor']);

        $toko = ['nama' => 'Warung Dago', 'area' => 'Dago', 'alamat' => 'Jl. Dago Barat No. 7', 'tipe' => 'warung', 'wa' => '0812 3333 4444', 'saldoAwal' => [$pid => 12]];
        $this->post(route('orientasi.toko'), $toko);
        $this->get(route('orientasi.index', ['langkah' => 'toko']))
            ->assertInertia(fn ($p) => $p->where('isian.toko.nama', 'Warung Dago')->where("isian.toko.saldo.{$pid}", 12));
        $this->post(route('orientasi.toko'), ['saldoAwal' => [$pid => 20]] + $toko)->assertSessionHasNoErrors()->assertRedirect(route('orientasi.index'));
        $semua = array_values(Gudang::untuk($u)->semua()['toko']);
        $this->assertCount(1, $semua);
        $this->assertSame(20, $semua[0]['saldoAwal']['item'][$pid]);

        // Dari Selesai mundur ke usaha: Lanjut maju satu per satu, tidak melompat ke akhir.
        $this->post(route('orientasi.usaha'), ['usaha' => 'Kue Rina', 'nama' => 'Rina', 'sapaan' => 'ibu', 'wa' => '0812 1111 2222'])
            ->assertRedirect(route('orientasi.index', ['langkah' => 'produk']));
        $this->post(route('orientasi.produk'), $produk)->assertRedirect(route('orientasi.index', ['langkah' => 'toko']));
        $this->langkah('selesai');
        $this->post(route('orientasi.selesai'))->assertRedirect(route('dashboard'));
    }

    public function test_tab_lama_setelah_selesai_tidak_menimpa_data(): void
    {
        $u = $this->daftar();
        $this->post(route('orientasi.usaha'), ['usaha' => 'Kue Bu Rina', 'nama' => 'Rina', 'sapaan' => 'ibu', 'wa' => '0812 1111 2222']);
        $this->post(route('orientasi.produk'), ['nama' => 'Keripik pedas', 'namaPendek' => 'Keripik', 'ikon' => 'flame', 'hargaSetor' => 8000, 'masaSimpanHari' => 30]);
        $this->post(route('orientasi.toko'), ['nama' => 'Warung Dago', 'area' => 'Dago', 'alamat' => 'Jl. Dago 7', 'tipe' => 'warung', 'wa' => '0812 3333 4444']);
        $this->post(route('orientasi.selesai'));
        $data = fn () => array_intersect_key(Gudang::untuk($u)->semua(), array_flip(['pengaturan', 'produk', 'toko']));
        $sebelum = $data();

        $this->post(route('orientasi.usaha'), ['usaha' => 'Lain', 'nama' => 'Lain', 'sapaan' => 'bapak', 'wa' => '0812 9999 9999'])->assertRedirect(route('dashboard'));
        $this->post(route('orientasi.produk'), ['nama' => 'Lain', 'namaPendek' => 'Lain', 'ikon' => 'flame', 'hargaSetor' => 1000, 'masaSimpanHari' => 1])->assertRedirect(route('dashboard'));
        $this->post(route('orientasi.toko'), ['nama' => 'Lain', 'area' => 'Lain', 'alamat' => 'Lain', 'tipe' => 'warung', 'wa' => '0812 9999 9999'])->assertRedirect(route('dashboard'));
        $this->assertEquals($sebelum, $data());
    }
}
