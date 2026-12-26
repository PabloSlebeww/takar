<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\Gudang;
use Illuminate\Support\Facades\File;
use Tests\PakaiDataContoh;
use Tests\PalsuAgen;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Sapaan pemilik (Ibu, Bapak, atau nama) diatur di Pengaturan dan dipakai semua teks. */
class SapaanTest extends TestCase
{
    use PakaiDataContoh, PalsuAgen, SegarkanDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = $this->masukDenganDataContoh();
    }

    public function test_bawaan_ibu(): void
    {
        $this->get('/beranda')->assertInertia(fn ($page) => $page->where('sapaan.panggil', 'Ibu')->where('sapaan.jenis', 'ibu'));
    }

    public function test_bapak_dipakai_halaman_dan_teks_agen_dari_server(): void
    {
        Gudang::untuk($this->user)->simpanPengaturan(['sapaan' => 'bapak']);
        $this->get('/beranda')->assertInertia(fn ($page) => $page->where('sapaan.panggil', 'Bapak'));

        $this->palsuAgen(self::jalurTagih('2026-12'));
        $tugas = json_encode(Gudang::untuk($this->user)->mulaiTugas('Buat tagihan bulan ini'));
        $this->assertStringContainsString('siap Bapak periksa', $tugas);
        $this->assertStringContainsString('Bapak', $tugas);
        $this->assertStringNotContainsString('Ibu', $tugas);
    }

    public function test_nama_memakai_nama_depan_pemilik(): void
    {
        Gudang::untuk($this->user)->simpanPengaturan(['sapaan' => 'nama', 'nama' => 'Rina Marlina']);
        $this->get('/beranda')->assertInertia(fn ($page) => $page->where('sapaan.panggil', 'Rina'));
    }

    public function test_pengaturan_menyimpan_sapaan(): void
    {
        $p = Gudang::untuk($this->user)->pengaturan();
        $this->put(route('pengaturan.update'), [...$p, 'sapaan' => 'bapak'])->assertSessionHasNoErrors();
        $this->assertSame('bapak', Gudang::untuk($this->user)->pengaturan()['sapaan']);
        $this->put(route('pengaturan.update'), [...$p, 'sapaan' => 'kakak'])->assertSessionHasErrors('sapaan');
    }

    public function test_tidak_ada_ibu_tertulis_mati_di_kode(): void
    {
        $kecuali = ['resources/js/lib/format.js', 'app/Support/Ringkasan.php', 'app/Support/ContohData.php'];
        $temuan = [];
        foreach ([...File::allFiles(base_path('resources/js')), ...File::allFiles(base_path('app'))] as $f) {
            $rel = str_replace('\\', '/', $f->getRelativePathname());
            $rel = (str_contains($f->getPath(), 'resources') ? 'resources/js/' : 'app/').$rel;
            if (in_array($rel, $kecuali, true) || ! preg_match('/\.(jsx?|php)$/', $rel)) {
                continue;
            }
            foreach (preg_split('/\R/', $f->getContents()) as $i => $baris) {
                if (preg_match('/\bIbu\b/', $baris)) {
                    $temuan[] = $rel.':'.($i + 1);
                }
            }
        }
        $this->assertSame([], $temuan);
    }
}
