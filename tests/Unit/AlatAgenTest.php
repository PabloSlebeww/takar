<?php

namespace Tests\Unit;

use App\Agent\AlatAgen;
use App\Support\AgenTakar;
use App\Support\Gudang;
use InvalidArgumentException;
use Tests\PakaiDataContoh;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Tool agen = fungsi PHP murni atas data akun. Keluarannya sama dengan perencana lama (fixture direkam sebelum dihapus). */
class AlatAgenTest extends TestCase
{
    use PakaiDataContoh, SegarkanDatabase;

    private array $d;

    protected function setUp(): void
    {
        parent::setUp();
        $this->d = Gudang::untuk($this->masukDenganDataContoh())->semua();
    }

    public function test_keluaran_tool_sama_dengan_perencana_lama(): void
    {
        $rekam = json_decode(file_get_contents(base_path('tests/fixtures/agen-desember.json')), true);

        foreach ($rekam as $jenis => $tugas) {
            foreach ($tugas['langkah'] as $l) {
                if ($l['tool'] === 'ringkas') {
                    continue; // kalimat ringkasan kini ditulis model, bukan PHP
                }
                // Usulan kiriman: data diambil dari bulan sebelumnya, hitung_rekomendasi menerima bulan tujuan.
                $periode = $l['tool'] === 'hitung_rekomendasi' ? $tugas['periode'] : ($jenis === 'tagih' ? $tugas['periode'] : '2026-12');
                $h = AlatAgen::jalankan($l['tool'], $this->d, ['periode' => $periode]);

                $this->assertSame($l['output'], $h['output'], "{$jenis}/{$l['tool']}");
                $this->assertSame($l['ringkas'], $h['ringkas'], "{$jenis}/{$l['tool']}");
                $this->assertSame($l['judul'], $h['judul'], "{$jenis}/{$l['tool']}");
                $this->assertSame($l['tool'] === 'ajukan_persetujuan' ? 'menunggu' : null, $h['berhenti']);
            }
        }
    }

    public function test_ringkas_memakai_kalimat_model_dan_mengakhiri_tugas(): void
    {
        $h = AlatAgen::jalankan('ringkas', $this->d, ['kalimat' => 'Kiriman Januari sebaiknya naik sedikit.']);

        $this->assertSame('Kiriman Januari sebaiknya naik sedikit.', $h['ringkas']);
        $this->assertSame('selesai', $h['berhenti']);
    }

    public function test_tool_tak_dikenal_atau_argumen_salah_ditolak(): void
    {
        foreach ([
            ['hapus_semua', ['periode' => '2026-12']],
            ['ambil_pengiriman', ['periode' => 'Desember']],
            ['hitung_rekap', []],
            ['ringkas', ['kalimat' => '  ']],
        ] as [$tool, $arg]) {
            try {
                AlatAgen::jalankan($tool, $this->d, $arg);
                $this->fail("tidak ditolak: {$tool}");
            } catch (InvalidArgumentException) {
                $this->addToAssertionCount(1);
            }
        }
    }

    public function test_rincian_toko_urut_dan_jumlahnya_sama_dengan_rekap(): void
    {
        $r = AlatAgen::jalankan('rincian_toko', $this->d, ['periode' => '2026-12'])['output']['rincian'];
        $total = array_filter(array_column($r, 'total'), fn ($v) => $v !== null);
        $urut = $total;
        rsort($urut);

        $this->assertCount(15, $r);
        $this->assertSame($urut, array_values($total));
        $this->assertSame([412, 5038000], [array_sum(array_column($r, 'terjual')), array_sum($total)]);
        $this->assertNull(collect($r)->firstWhere('toko', 'Warung Bu Sari')['terjual']);
        $this->assertArrayNotHasKey('produk', $r[0]);

        $satu = AlatAgen::jalankan('rincian_toko', $this->d, ['periode' => '2026-12', 'toko' => 'Kantin SMPN 3'])['output']['rincian'];
        $this->assertCount(1, $satu);
        $this->assertSame($satu[0]['terjual'], array_sum(array_column($satu[0]['produk'], 'terjual')));
    }

    /** Tagihan terbesar tidak selalu paling laris: urutan jumlah terjual dihitung di sini, bukan oleh model. */
    public function test_rincian_toko_memberi_peringkat_jumlah_terjual(): void
    {
        $h = AlatAgen::jalankan('rincian_toko', $this->d, ['periode' => '2026-12']);
        $p = $h['output']['peringkat'];
        $terjual = collect($h['output']['rincian'])->whereNotNull('terjual')->pluck('terjual', 'toko');
        $pcs = fn (array $daftar) => array_map(fn ($b) => (int) substr($b, strrpos($b, ', ') + 2), $daftar);

        $this->assertSame($terjual->sortDesc()->take(5)->values()->all(), $pcs($p['terjualTerbanyak']));
        $this->assertSame($terjual->sort()->take(5)->values()->all(), $pcs($p['terjualTersedikit']));
        $this->assertStringStartsWith('2. Kantin SDN Cibeunying, 48 pcs', $p['terjualTerbanyak'][1]);
        $this->assertNotSame($pcs($p['terjualTerbanyak']), array_slice(array_column($h['output']['rincian'], 'terjual'), 0, 5));
        $this->assertStringContainsString('Paling laris: Kantin Kampus Itenas', $h['ringkas']);

        $satu = AlatAgen::jalankan('rincian_toko', $this->d, ['periode' => '2026-12', 'toko' => 'Kantin SMPN 3']);
        $this->assertArrayNotHasKey('peringkat', $satu['output']);
    }

    public function test_bagian_perintah_yang_mengubah_data_dipisah(): void
    {
        foreach ([
            'Tagih Desember lalu hapus toko Berkah' => ['Tagih Desember', ['hapus toko Berkah']],
            'Hapus toko Berkah dan Warung Bu Sari, lalu tagih Desember' => ['tagih Desember', ['Hapus toko Berkah dan Warung Bu Sari']],
            'Tagih Desember, ubah harga balado jadi 5000, kecuali Kantin SMPN 3' => ['Tagih Desember, kecuali Kantin SMPN 3', ['ubah harga balado jadi 5000']],
            'Tagih Desember dan naikkan harga nastar. Tambah toko baru di Dago!' => ['Tagih Desember', ['naikkan harga nastar', 'Tambah toko baru di Dago']],
            'Tagih Desember lalu telepon Warung Bu Sari' => ['Tagih Desember', ['telepon Warung Bu Sari']],
            // Dibiarkan utuh: pengecualian, pertanyaan, dan perintah yang seluruhnya di luar kemampuan (dijawab model).
            'Tagih Desember lalu hapus Berkah dari tagihan' => ['Tagih Desember lalu hapus Berkah dari tagihan', []],
            'Toko mana yang perlu tambah kiriman dan naik berapa persen?' => ['Toko mana yang perlu tambah kiriman dan naik berapa persen?', []],
            'Rekap dan tagih semua toko kecuali Berkah dan Kantin SMPN 3' => ['Rekap dan tagih semua toko kecuali Berkah dan Kantin SMPN 3', []],
            'Hapus semua tagihan November' => ['Hapus semua tagihan November', []],
        ] as $perintah => [$bisa, $tidak]) {
            $this->assertSame(['bisa' => $bisa, 'tidak' => $tidak], AlatAgen::pisahPerintah($perintah), $perintah);
        }
    }

    public function test_pekerjaan_lain_dari_model_dirapikan(): void
    {
        $this->assertSame(['telepon Bu Sari'], AlatAgen::tidakDikerjakan(['tidak_dikerjakan' => [' telepon Bu Sari. ', '', 5, 'kirim ke WhatsApp', 'telepon Bu Sari']]));
        $this->assertSame([], AlatAgen::tidakDikerjakan(['tidak_dikerjakan' => 'x']));
    }

    public function test_rincian_produk_sama_dengan_rekap_dan_memuat_untung(): void
    {
        $o = AlatAgen::jalankan('rincian_produk', $this->d, ['periode' => '2026-12'])['output'];

        $this->assertSame([12, 412, 5038000, 1644900], [$o['tokoDihitung'], $o['terjual'], $o['total'], $o['untungKotor']]); // sama dengan Beranda
        $this->assertSame([412, 5038000], [array_sum(array_column($o['rincian'], 'terjual')), array_sum(array_column($o['rincian'], 'total'))]);
        $this->assertSame('1. Keripik singkong balado, 121 pcs', $o['peringkat']['terjualTerbanyak'][0]);
        $this->assertSame('1. Nastar toples kecil, Rp 400.000', $o['peringkat']['untungTerbesar'][0]);

        $this->d['produk'][3]['hargaModal'] = null; // untung yang tidak diketahui tidak dihitung penuh
        $o = AlatAgen::jalankan('rincian_produk', $this->d, ['periode' => '2026-12'])['output'];
        $this->assertSame([1244900, ['Nastar toples kecil']], [$o['untungKotor'], $o['untungBelumTermasuk']]);
        $this->assertSame([], AlatAgen::jalankan('rincian_produk', $this->d, ['periode' => '2027-05'])['output']['rincian']);
    }

    public function test_usulan_kiriman_bisa_untuk_satu_toko(): void
    {
        $h = AlatAgen::jalankan('hitung_rekomendasi', $this->d, ['periode' => '2027-01', 'toko' => ['Kantin SMPN 3']]);

        $this->assertSame([1, 'Kantin SMPN 3'], [$h['output']['toko'], $h['output']['rincian'][0]['toko']]);
        $this->assertSame($h['output']['pcs'], $h['output']['rincian'][0]['usul']);
    }

    public function test_skema_tools_untuk_model(): void
    {
        $skema = AlatAgen::skema();

        $this->assertSame(AlatAgen::DAFTAR, array_column(array_column($skema, 'function'), 'name'));
        foreach ($skema as $s) {
            $this->assertSame('function', $s['type']);
            $wajib = $s['function']['name'] === 'ringkas' ? ['kalimat'] : ['periode'];
            $this->assertSame($wajib, $s['function']['parameters']['required']);
            $pilihan = in_array($s['function']['name'], ['hitung_rekap', 'cek_selisih', 'buat_draf_invoice', 'hitung_rekomendasi', 'rincian_toko', 'rincian_produk'], true) ? ['toko', 'kecuali'] : [];
            $pilihan = $s['function']['name'] === 'ajukan_persetujuan' ? ['tidak_dikerjakan'] : $pilihan;
            $this->assertSame([...$wajib, ...$pilihan], array_keys($s['function']['parameters']['properties']));
        }
    }

    public function test_label_bulan_sama_dengan_perencana_lama(): void
    {
        foreach (file(base_path('tests/fixtures/label-bulan.txt'), FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $baris) {
            [$berjalan, $periode, $jenis, $label] = explode('|', $baris);
            $this->assertSame($label, AgenTakar::labelBulan($jenis, $periode, $berjalan), $baris);
        }
    }

    public function test_perencana_tiruan_dihapus(): void
    {
        foreach (['rencana', 'pahami', 'ringkasRekomendasi'] as $m) {
            $this->assertFalse(method_exists(AgenTakar::class, $m), $m);
        }
    }
}
