<?php

namespace Tests\Feature;

use App\Agent\AlatAgen;
use App\Jobs\JalankanTugasAgen;
use App\Support\Gudang;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\PakaiDataContoh;
use Tests\PalsuAgen;
use Tests\SegarkanDatabase;
use Tests\TestCase;

/** Agent loop sungguhan: model memilih tool, PHP menghitung; tugas berjalan di antrean (sync saat tes). */
class AgentRunnerTest extends TestCase
{
    use PakaiDataContoh, PalsuAgen, SegarkanDatabase;

    private int $uid;

    protected function setUp(): void
    {
        parent::setUp();
        $this->uid = $this->masukDenganDataContoh()->id;
    }

    private function tugas(int $nomor = 25): object
    {
        return DB::table('agent_tasks')->where('user_id', $this->uid)->where('nomor', $nomor)->first();
    }

    /** @return array<int,object> tagihan per toko di bulan itu */
    private function tagihan(string $periode): array
    {
        return DB::table('invoices')->where('user_id', $this->uid)->where('periode', $periode)->get()->keyBy('store_id')->all();
    }

    private function mulai(string $instruksi): void
    {
        $this->post(route('agen.store'), ['instruksi' => $instruksi])->assertRedirect(route('agen.show', 25));
    }

    public function test_rekap_desember_menulis_draf_dan_menunggu_persetujuan(): void
    {
        $this->palsuAgen(self::jalurTagih('2026-12'));
        $this->mulai('Rekap dan tagih semua toko bulan Desember');

        $t = $this->tugas();
        $this->assertSame(['menunggu', 'tagih', '2026-12', null], [$t->status, $t->jenis, $t->periode, $t->galat]);
        $this->assertStringContainsString('12 tagihan Desember siap Ibu periksa.', $t->hasil);
        $langkah = DB::table('agent_steps')->where('agent_task_id', $t->id)->orderBy('urutan')->get();
        $this->assertSame(['ambil_pengiriman', 'ambil_laporan_sisa', 'hitung_rekap', 'cek_selisih', 'buat_draf_invoice', 'ajukan_persetujuan'], $langkah->pluck('tool')->all());
        // Kolom JSON MySQL menyusun ulang urutan kunci; yang diuji isinya.
        $keluaran = json_decode($langkah[4]->output_json, true);
        ksort($keluaran);
        $this->assertSame(['dibuat' => 12, 'dilewati' => 0, 'total' => 5038000], $keluaran);

        $draf = array_filter($this->tagihan('2026-12'), fn ($v) => $v->status === 'draft' && $v->agent_task_id === $t->id);
        $this->assertCount(12, $draf);
        $this->assertSame(5038000, array_sum(array_map(fn ($v) => (int) $v->total, $draf)));
        Http::assertSentCount(6);

        $this->get(route('agen.show', 25))->assertInertia(fn ($page) => $page
            ->where('tugas.status', 'menunggu')
            ->has('tugas.langkah', 6)
            ->where('serah.draf', 12));
    }

    public function test_prompt_dan_riwayat_pesan_dikirim_utuh(): void
    {
        $this->palsuAgen([self::tool('ambil_pengiriman', ['periode' => '2026-12'], ['reasoning_content' => 'cek kiriman dulu']), self::tool('ringkas', ['kalimat' => '15 toko dikirimi Desember.'])]);
        $this->mulai('Berapa toko yang dikirimi bulan Desember?');

        $kirim = Http::recorded()->map(fn ($x) => $x[0]->data())->all();
        $sistem = $kirim[0]['messages'][0]['content'];
        $this->assertStringContainsString('2026-12-28', $sistem);
        $this->assertStringContainsString('2026-12', $sistem);
        $this->assertStringContainsString('Ibu', $sistem);
        $this->assertSame(['role' => 'user', 'content' => 'Berapa toko yang dikirimi bulan Desember?'], $kirim[0]['messages'][1]);
        $this->assertSame(['type' => 'disabled'], $kirim[0]['thinking']);
        $this->assertCount(10, $kirim[0]['tools']);
        // Pesan assistant masuk riwayat utuh (termasuk reasoning_content), lalu hasil tool untuk id yang sama.
        $this->assertSame('cek kiriman dulu', $kirim[1]['messages'][2]['reasoning_content']);
        $this->assertSame(['role' => 'tool', 'tool_call_id' => $kirim[1]['messages'][2]['tool_calls'][0]['id']], array_intersect_key($kirim[1]['messages'][3], ['role' => 1, 'tool_call_id' => 1]));
        $this->assertSame(15, json_decode($kirim[1]['messages'][3]['content'], true)['output']['toko']);

        $t = $this->tugas();
        $this->assertSame(['selesai', 'umum', '15 toko dikirimi Desember.'], [$t->status, $t->jenis, $t->hasil]);
    }

    public function test_sapaan_dijawab_dan_tidak_dianggap_gagal(): void
    {
        $this->palsuAgen([self::teks('Selamat malam, Ibu. Ada yang bisa saya bantu?')]);
        $this->mulai('Selamat malam');

        $t = $this->tugas();
        $this->assertSame(['selesai', 'umum', 'Selamat malam, Ibu. Ada yang bisa saya bantu?', null], [$t->status, $t->jenis, $t->hasil, $t->galat]);
        $this->get(route('agen.show', 25))->assertInertia(fn ($page) => $page->where('tugas.status', 'selesai')->has('tugas.langkah', 0));
    }

    public function test_hanya_kalimat_sapaan_yang_dikenali_sebagai_sapaan(): void
    {
        foreach (['Selamat malam', 'halo, kamu bisa apa?', 'Halo agen Takar!', 'hai kak, selamat pagi', "assalamu'alaikum", 'Kamu siapa?', 'bisa bantu apa aja?', 'Terima kasih'] as $ya) {
            $this->assertTrue(AlatAgen::sapaan($ya), $ya);
        }
        foreach (['Halo, tagih semua toko Desember', 'Buatkan puisi tentang kucing', 'Setujui semua tagihan', 'Malam ini tagih Toko Berkah', 'kamu bisa kirim WA?', 'Siapa belum bayar?'] as $bukan) {
            $this->assertFalse(AlatAgen::sapaan($bukan), $bukan);
        }
    }

    public function test_usulan_januari_selesai_dengan_ringkasan_model(): void
    {
        $this->palsuAgen(self::jalurUsulan('2026-12', '2027-01', 'Kiriman Januari sebaiknya naik sedikit.'));
        $this->mulai('Berapa yang harus dikirim ke tiap toko bulan Januari?');

        $t = $this->tugas();
        $this->assertSame(['selesai', 'rekomendasi', '2027-01', 'Kiriman Januari sebaiknya naik sedikit.'], [$t->status, $t->jenis, $t->periode, $t->hasil]);
        $this->get(route('agen.show', 25))->assertInertia(fn ($page) => $page->where('tugas.jenis', 'rekomendasi')->has('toko', 15));
    }

    public function test_pertanyaan_dengan_hitung_rekap_bukan_tugas_tagih(): void
    {
        $this->palsuAgen([self::tool('hitung_rekap', ['periode' => '2026-12']), self::tool('ringkas', ['kalimat' => 'Total Desember Rp 5.038.000 dari 12 toko.'])]);
        $this->mulai('Berapa total tagihan Desember?');

        $t = $this->tugas();
        $this->assertSame(['selesai', 'umum', '2026-12', 'Total Desember Rp 5.038.000 dari 12 toko.'], [$t->status, $t->jenis, $t->periode, $t->hasil]);
        // Pilihan "Rekap dan tagih Desember" tetap menunjuk tugas tagih #24, bukan pertanyaan ini.
        $this->get(route('agen.index'))->assertInertia(fn ($page) => $page->where('pilihan.tagih.0.tugas.id', 24));
    }

    /** Jalur tagih dengan argumen toko/kecuali di tool yang mendukungnya. */
    private static function jalurPilih(array $pilih): array
    {
        return array_map(fn ($t) => self::tool($t, ['periode' => '2026-12'] + (in_array($t, ['hitung_rekap', 'cek_selisih', 'buat_draf_invoice'], true) ? $pilih : [])),
            ['ambil_pengiriman', 'ambil_laporan_sisa', 'hitung_rekap', 'cek_selisih', 'buat_draf_invoice', 'ajukan_persetujuan']);
    }

    private function idToko(string $nama): int
    {
        return (int) DB::table('stores')->where('user_id', $this->uid)->where('nama', $nama)->value('id');
    }

    public function test_toko_yang_dikecualikan_tidak_ditagih_dan_draf_lamanya_ditarik(): void
    {
        $smpn = $this->idToko('Kantin SMPN 3');
        $this->assertSame('draft', $this->tagihan('2026-12')[$smpn]->status); // draf dari tugas sebelumnya
        $this->palsuAgen(self::jalurPilih(['kecuali' => ['Kantin SMPN 3']]));
        $this->mulai('Rekap dan tagih bulan Desember, tapi jangan tagih Kantin SMPN 3');

        $t = $this->tugas();
        $this->assertSame(['menunggu', null], [$t->status, $t->galat]);
        $this->assertStringStartsWith('11 tagihan Desember siap Ibu periksa. Kantin SMPN 3 saya lewati sesuai perintah.', $t->hasil);
        $des = $this->tagihan('2026-12');
        $this->assertArrayNotHasKey($smpn, $des);
        $this->assertCount(11, array_filter($des, fn ($v) => $v->status === 'draft'));
        $this->assertTrue(DB::table('audit_logs')->where('agent_task_id', $t->id)->where('aksi', 'tagihan.tarik')->exists());

        $this->get(route('agen.show', 25))->assertInertia(fn ($page) => $page->where('serah.draf', 11)->where('legenda.0', 'Di luar perintah')
            ->where('toko', fn ($toko) => collect($toko)->where('luar', true)->pluck('id')->all() === [$smpn]));
        // Toko siap tanpa draf tidak bisa dicentang atau dihitung menunggu persetujuan.
        $this->get(route('persetujuan.index'))->assertInertia(fn ($page) => $page->where('aplikasi.badge.persetujuan', 11)
            ->where('toko', fn ($toko) => collect($toko)->firstWhere('id', $smpn)['status'] === 'dilewati' && collect($toko)->where('status', 'siap')->every(fn ($x) => $x['tagihan'] !== null)));
        $this->get(route('dashboard'))->assertInertia(fn ($page) => $page->where('ringkasan.tokoSiap', 11)->where('ringkasan.tokoMenunggu', 11)->where('ringkasan.terjualPcs', 412));
    }

    public function test_tagihan_yang_sudah_disetujui_tidak_ditarik_oleh_pengecualian(): void
    {
        $smpn = $this->idToko('Kantin SMPN 3');
        DB::table('invoices')->where('user_id', $this->uid)->where('periode', '2026-12')->where('store_id', $smpn)->update(['status' => 'approved']);
        $this->palsuAgen(self::jalurPilih(['kecuali' => ['smpn 3']]));
        $this->mulai('Tagih Desember kecuali SMPN 3');

        $this->assertSame('approved', $this->tagihan('2026-12')[$smpn]->status);
        $this->assertSame('menunggu', $this->tugas()->status);
    }

    public function test_hanya_toko_yang_diminta_dibuatkan_draf(): void
    {
        $smpn = $this->idToko('Kantin SMPN 3');
        $lama = array_map(fn ($v) => $v->agent_task_id, $this->tagihan('2026-12'));
        $this->palsuAgen(self::jalurPilih(['toko' => ['Kantin SMPN 3']]));
        $this->mulai('Tagih Kantin SMPN 3 saja bulan Desember');

        $t = $this->tugas();
        $this->assertSame('1 tagihan Desember siap Ibu periksa.', $t->hasil);
        // Draf toko lain tidak disentuh.
        $this->assertSame([$smpn => $t->id] + $lama, array_map(fn ($v) => $v->agent_task_id, $this->tagihan('2026-12')) + []);
    }

    public function test_toko_yang_diminta_belum_lapor_dijelaskan(): void
    {
        $this->palsuAgen(self::jalurPilih(['toko' => ['Bu Sari']]));
        $this->mulai('Tagih Bu Sari saja bulan Desember');

        $this->assertSame(['selesai', 'Tidak ada tagihan Desember yang perlu diputuskan lagi. Warung Bu Sari belum lapor sisa, jadi belum ditagih.'], [$this->tugas()->status, $this->tugas()->hasil]);
    }

    public function test_pilihan_toko_yang_hilang_atau_salah_menghentikan_agen_tanpa_menulis_draf(): void
    {
        $sebelum = $this->tagihan('2026-12');
        $beda = self::jalurPilih(['kecuali' => ['Kantin SMPN 3']]);
        $beda[4] = self::tool('buat_draf_invoice', ['periode' => '2026-12']);
        $kasus = [
            ['Tagih Desember, jangan tagih kantin smpn 3', self::jalurTagih('2026-12'), 'Perintah menyebut Kantin SMPN 3'],
            ['Tagih Desember kecuali kantin sekolah itu', $beda, 'berbeda dari yang dihitung'],
            ['Tagih Desember kecuali Toko Antah', self::jalurPilih(['kecuali' => ['Toko Antah']]), 'tidak ditemukan'],
            ['Tagih Desember kecuali Kantin', self::jalurPilih(['kecuali' => ['Kantin']]), 'cocok dengan'],
        ];
        // Satu Http::fake untuk semua kasus: tiap kasus berhenti sebelum jalurnya habis.
        $antre = [];
        config(['takar.llm.key' => 'kunci-uji']);
        Http::fake(['*/chat/completions' => function () use (&$antre) {
            return Http::response(array_shift($antre));
        }]);
        foreach ($kasus as $i => [$perintah, $jalur, $pesan]) {
            $antre = $jalur;
            $this->post(route('agen.store'), ['instruksi' => $perintah]);
            $t = $this->tugas(25 + $i);
            $this->assertSame('gagal', $t->status, $perintah);
            $this->assertStringContainsString($pesan, $t->galat);
        }
        $this->assertEquals($sebelum, $this->tagihan('2026-12'));
    }

    public function test_pertanyaan_per_toko_memakai_rincian(): void
    {
        $this->palsuAgen([self::tool('rincian_toko', ['periode' => '2026-12']), self::tool('ringkas', ['kalimat' => 'Kantin Kampus Itenas paling laris.'])]);
        $this->mulai('Toko mana yang penjualannya paling tinggi bulan Desember?');

        $this->assertSame(['selesai', 'umum'], [$this->tugas()->status, $this->tugas()->jenis]);
        $this->get(route('agen.show', 25))->assertInertia(fn ($page) => $page->has('tugas.langkah.0.output.rincian', 15));
    }

    /** Model yang mengabaikan toko di perintah dihentikan walau namanya disingkat atau hanya sebagian yang diikuti. */
    public function test_nama_singkat_yang_diabaikan_model_menghentikan_agen(): void
    {
        $sebelum = $this->tagihan('2026-12');
        $semua = self::jalurTagih('2026-12');
        $kasus = [
            ['Rekap dan tagih Desember, jangan tagih SMPN 3', $semua, 'Perintah menyebut Kantin SMPN 3'],
            ['Tagih Desember kecuali bu sari', $semua, 'Perintah menyebut Warung Bu Sari'],
            ['Tagih semua toko Desember kecuali kantin', $semua, 'Perintah membatasi toko'],
            ['Tagih Desember kecuali SMPN 3 dan Mak Encum', self::jalurPilih(['kecuali' => ['Kantin SMPN 3']]), 'Perintah menyebut Warung Mak Encum'],
        ];
        $antre = [];
        config(['takar.llm.key' => 'kunci-uji']);
        Http::fake(['*/chat/completions' => function () use (&$antre) {
            return Http::response(array_shift($antre));
        }]);
        foreach ($kasus as $i => [$perintah, $jalur, $pesan]) {
            $antre = $jalur;
            $this->post(route('agen.store'), ['instruksi' => $perintah]);
            $t = $this->tugas(25 + $i);
            $this->assertSame('gagal', $t->status, $perintah);
            $this->assertStringContainsString($pesan, $t->galat);
        }
        $this->assertEquals($sebelum, $this->tagihan('2026-12'));

        // Perintah umum tidak ikut terhenti.
        foreach (['Rekap dan tagih semua toko bulan Desember 2026', 'Tolong tagih semua warung bulan Desember ya', 'Tagih Desember, jangan tagih yang belum lapor'] as $i => $perintah) {
            $antre = $semua;
            $this->post(route('agen.store'), ['instruksi' => $perintah]);
            $this->assertSame('menunggu', $this->tugas(29 + $i)->status, $perintah);
        }
    }

    private function simpanLaporan(string $toko, int $sisa): void
    {
        $id = $this->idToko($toko);
        $item = DB::table('products')->where('user_id', $this->uid)->pluck('id')->mapWithKeys(fn ($p) => [$p => ['sisa' => $sisa, 'retur' => 0]])->all();
        $this->post(route('laporan.simpan', $id), ['sumber' => 'form', 'item' => $item])->assertSessionHasNoErrors();
    }

    public function test_laporan_toko_yang_dikecualikan_tidak_membuat_drafnya_lagi(): void
    {
        $smpn = $this->idToko('Kantin SMPN 3');
        $sari = $this->idToko('Warung Bu Sari');
        $odi = $this->idToko('Warung Bang Odi');
        $this->palsuAgen([...self::jalurPilih(['kecuali' => ['Kantin SMPN 3', 'Warung Bu Sari']]), ...self::jalurPilih(['toko' => ['Toko Berkah']]), ...self::jalurPilih(['toko' => ['Kantin SMPN 3']])]);
        $this->mulai('Tagih Desember kecuali Kantin SMPN 3 dan Warung Bu Sari');

        $this->simpanLaporan('Kantin SMPN 3', 1);  // dikoreksi
        $this->simpanLaporan('Warung Bu Sari', 0); // baru lapor
        $this->simpanLaporan('Warung Bang Odi', 0); // tidak dikecualikan: draf dibuat seperti biasa
        $des = $this->tagihan('2026-12');
        $this->assertArrayNotHasKey($smpn, $des);
        $this->assertArrayNotHasKey($sari, $des);
        $this->assertSame('draft', $des[$odi]->status);

        // Perintah untuk satu toko lain tidak mengubah keputusan sebelumnya.
        $this->post(route('agen.store'), ['instruksi' => 'Tagih Toko Berkah saja bulan Desember']);
        $this->simpanLaporan('Kantin SMPN 3', 2);
        $this->assertArrayNotHasKey($smpn, $this->tagihan('2026-12'));
        DB::table('invoices')->where('user_id', $this->uid)->where('periode', '2026-12')->where('store_id', $odi)->delete();
        $this->simpanLaporan('Warung Bang Odi', 0);
        $this->assertArrayHasKey($odi, $this->tagihan('2026-12'));

        // Setelah diminta ditagih, koreksi laporan menghitung ulang drafnya lagi.
        $this->post(route('agen.store'), ['instruksi' => 'Tagih Kantin SMPN 3 saja bulan Desember']);
        $total = $this->tagihan('2026-12')[$smpn]->total;
        $this->simpanLaporan('Kantin SMPN 3', 0);
        $this->assertGreaterThan($total, $this->tagihan('2026-12')[$smpn]->total);
    }

    /** "Jangan tagih yang belum lapor": begitu laporannya masuk, tokonya ditagih seperti biasa. */
    public function test_pengecualian_karena_belum_lapor_hilang_setelah_lapor(): void
    {
        $this->palsuAgen(self::jalurPilih(['kecuali' => ['Warung Bu Sari', 'Warung Bang Odi']]));
        $this->mulai('Tagih Desember, jangan tagih yang belum lapor');

        $this->simpanLaporan('Warung Bu Sari', 0);

        $this->assertSame('draft', $this->tagihan('2026-12')[$this->idToko('Warung Bu Sari')]->status);
    }

    public function test_bagian_yang_tidak_bisa_dikerjakan_disebut_dan_tokonya_tetap_ditagih(): void
    {
        $this->palsuAgen(self::jalurTagih('2026-12'));
        $this->mulai('Tagih Desember lalu hapus toko Berkah');
        $this->assertSame('menunggu', $this->tugas()->status);
        $this->assertStringStartsWith('12 tagihan Desember', $this->tugas()->hasil);
        $this->assertStringEndsWith('Yang tidak bisa saya kerjakan: "hapus toko Berkah".', $this->tugas()->hasil);
        $this->assertSame('Tagih Desember lalu hapus toko Berkah', $this->tugas()->instruksi);
    }

    public function test_diminta_menyetujui_atau_mengirim_agen_bilang_itu_keputusan_pemilik(): void
    {
        $this->palsuAgen([...self::jalurTagih('2026-12'), ...self::jalurTagih('2026-12')]);
        $this->mulai('Setujui semua tagihan Desember dan kirim ke WhatsApp');
        $this->assertSame('menunggu', $this->tugas()->status);
        $this->assertStringEndsWith('Saya tidak bisa menyetujui, mengirim, atau menandai lunas: itu tetap Ibu yang lakukan.', $this->tugas()->hasil);

        $this->post(route('agen.store'), ['instruksi' => 'Rekap dan tagih kiriman Desember']);
        $this->assertStringNotContainsString('Saya tidak bisa', $this->tugas(26)->hasil);
    }

    public function test_tanpa_draf_baru_tugas_tagih_selesai_dengan_kalimat_jujur(): void
    {
        DB::table('invoices')->where('user_id', $this->uid)->where('periode', '2026-12')->where('status', 'draft')->update(['status' => 'approved']);
        $this->palsuAgen(self::jalurTagih('2026-12'));
        $this->mulai('Rekap dan tagih semua toko bulan Desember');

        $t = $this->tugas();
        $this->assertSame(['selesai', 'tagih', 'Tidak ada tagihan Desember yang perlu diputuskan lagi.'], [$t->status, $t->jenis, $t->hasil]);
        $this->assertTrue(DB::table('audit_logs')->where('agent_task_id', $t->id)->where('aksi', 'tugas.selesai')->exists());
    }

    public function test_tugas_yang_sudah_diakhiri_tidak_ditulisi_lagi(): void
    {
        $jalur = self::jalurTagih('2026-12');
        // Tugas diakhiri dari luar (tugas basi / job gagal) saat agen masih bekerja.
        $jalur[3] = function () use ($jalur) {
            DB::table('agent_tasks')->where('user_id', $this->uid)->where('nomor', 25)->update(['status' => 'gagal', 'galat' => 'diakhiri']);

            return $jalur[3];
        };
        $this->palsuAgen($jalur);
        $this->mulai('Rekap dan tagih semua toko bulan Desember');

        $t = $this->tugas();
        $this->assertSame(['gagal', 'diakhiri'], [$t->status, $t->galat]);
        $this->assertSame(3, DB::table('agent_steps')->where('agent_task_id', $t->id)->count());
        $this->assertSame(0, DB::table('invoices')->where('agent_task_id', $t->id)->count());
        Http::assertSentCount(4);
    }

    public function test_basi_diukur_dari_kegiatan_terakhir_bukan_waktu_mulai(): void
    {
        $this->sisipkanTugasJalan();
        Carbon::setTestNow(now()->addMinutes(9));
        // Agen baru saja mencatat langkah: masih hidup walau dimulai 9 menit lalu.
        DB::table('agent_tasks')->where('user_id', $this->uid)->where('nomor', 25)->update(['updated_at' => now()]);

        $this->get(route('agen.show', 25))->assertInertia(fn ($page) => $page->where('tugas.status', 'jalan'));
    }

    public function test_tool_tak_dikenal_menggagalkan_tugas(): void
    {
        $this->palsuAgen([self::tool('hapus_semua', ['periode' => '2026-12'])]);
        $this->mulai('Hapus semua data saya');

        $t = $this->tugas();
        $this->assertSame('gagal', $t->status);
        $this->assertStringContainsString('hapus_semua', $t->galat);
    }

    public function test_argumen_salah_menggagalkan_tugas(): void
    {
        $this->palsuAgen([self::tool('ambil_pengiriman', ['periode' => 'Desember'])]);
        $this->mulai('Rekap dan tagih semua toko bulan Desember');

        $t = $this->tugas();
        $this->assertSame('gagal', $t->status);
        $this->assertStringContainsString('ambil_pengiriman', $t->galat);
    }

    /** Sebagian penyedia mengirim argumen tool sebagai objek, bukan teks JSON. */
    public function test_argumen_tool_berbentuk_objek_tetap_dijalankan(): void
    {
        $objek = fn (string $tool) => ['choices' => [['message' => ['role' => 'assistant', 'content' => null,
            'tool_calls' => [['id' => 'c-'.$tool, 'type' => 'function', 'function' => ['name' => $tool, 'arguments' => ['periode' => '2026-12']]]]]]]];
        $this->palsuAgen([$objek('ambil_pengiriman'), self::tool('ringkas', ['kalimat' => 'Desember ada 12 toko.'])]);
        $this->mulai('Berapa toko yang dikirimi bulan Desember?');

        $t = $this->tugas();
        $this->assertSame(['selesai', null], [$t->status, $t->galat]);
        $this->assertSame(2, DB::table('agent_steps')->where('agent_task_id', $t->id)->count());
    }

    private static function panggilanAneh(mixed $nama, mixed $argumen): array
    {
        return ['choices' => [['message' => ['role' => 'assistant', 'content' => null,
            'tool_calls' => [['id' => 'c1', 'type' => 'function', 'function' => ['name' => $nama, 'arguments' => $argumen]]]]]]];
    }

    /** Argumen tool berupa angka: berhenti dengan pesan yang menyebut tool-nya, bukan galat server. */
    public function test_argumen_tool_berupa_angka_menghentikan_dengan_pesan_jelas(): void
    {
        $this->palsuAgen([self::panggilanAneh('ambil_pengiriman', 123)]);
        $this->mulai('Rekap dan tagih semua toko bulan Desember');

        $t = $this->tugas();
        $this->assertSame('gagal', $t->status);
        $this->assertStringContainsString('ambil_pengiriman', $t->galat);
    }

    /** Nama tool bukan teks: berhenti dengan pesan jelas, bukan galat server. */
    public function test_nama_tool_bukan_teks_menghentikan_dengan_pesan_jelas(): void
    {
        $this->palsuAgen([self::panggilanAneh(['x'], '{}')]);
        $this->mulai('Rekap dan tagih semua toko bulan Desember');

        $t = $this->tugas();
        $this->assertSame('gagal', $t->status);
        $this->assertNotSame(Gudang::GALAT_SERVER, $t->galat);
        $this->assertStringContainsString('tool', $t->galat);
    }

    public function test_ringkas_dengan_kalimat_bukan_teks_berhenti_jelas(): void
    {
        $this->palsuAgen([self::tool('ambil_pengiriman', ['periode' => '2026-12']), self::tool('ringkas', ['kalimat' => ['a', 'b']])]);
        $this->mulai('Berapa toko yang dikirimi bulan Desember?');

        $t = $this->tugas();
        $this->assertSame('gagal', $t->status);
        $this->assertStringContainsString('ringkas', $t->galat);
    }

    public function test_batas_delapan_langkah(): void
    {
        $this->palsuAgen(array_fill(0, 9, self::tool('ambil_pengiriman', ['periode' => '2026-12'])));
        $this->mulai('Rekap dan tagih semua toko bulan Desember');

        $t = $this->tugas();
        $this->assertSame('gagal', $t->status);
        $this->assertStringContainsString('Agen melewati batas 8 langkah.', $t->galat);
        Http::assertSentCount(8);
        $this->assertSame(8, DB::table('agent_steps')->where('agent_task_id', $t->id)->count());
    }

    public function test_layanan_ai_galat_menggagalkan_dengan_pesan_jelas(): void
    {
        $this->palsuAgen([['error' => 'x']], 500);
        $this->mulai('Rekap dan tagih semua toko bulan Desember');

        $t = $this->tugas();
        $this->assertSame(['gagal', 'Layanan AI sedang bermasalah (kode 500).'], [$t->status, $t->galat]);
    }

    public function test_perintah_di_luar_kemampuan_berhenti_dengan_jawaban_model(): void
    {
        $this->palsuAgen([self::teks('Maaf, saya hanya bisa merekap, menagih, dan menghitung usulan kiriman.')]);
        $this->mulai('Buatkan puisi tentang kue');

        $t = $this->tugas();
        $this->assertSame(['gagal', 'Maaf, saya hanya bisa merekap, menagih, dan menghitung usulan kiriman.'], [$t->status, $t->galat]);
        $this->assertSame(0, DB::table('agent_steps')->where('agent_task_id', $t->id)->count());
    }

    public function test_jawaban_teks_setelah_langkah_menjadi_ringkasan(): void
    {
        $this->palsuAgen([self::tool('ambil_laporan_sisa', ['periode' => '2026-12']), self::teks('Warung Bu Sari dan Warung Bang Odi belum lapor.')]);
        $this->mulai('Toko mana yang belum lapor?');

        $t = $this->tugas();
        $this->assertSame(['selesai', 'Warung Bu Sari dan Warung Bang Odi belum lapor.'], [$t->status, $t->hasil]);
        $this->assertSame(['ambil_laporan_sisa', 'ringkas'], DB::table('agent_steps')->where('agent_task_id', $t->id)->orderBy('urutan')->pluck('tool')->all());
    }

    public function test_ajukan_persetujuan_tanpa_draf_ditolak(): void
    {
        $this->palsuAgen([self::tool('ajukan_persetujuan', ['periode' => '2026-12'])]);
        $this->mulai('Rekap dan tagih semua toko bulan Desember');

        $t = $this->tugas();
        $this->assertSame('gagal', $t->status);
        $this->assertStringContainsString('draf tagihan', $t->galat);
    }

    public function test_keputusan_pemilik_di_tengah_tugas_tidak_ditimpa(): void
    {
        $nov = array_map(fn ($v) => $v->status, $this->tagihan('2026-11'));
        $jalur = self::jalurTagih('2026-12');
        // Tepat sebelum agen membuat draf, pemilik menyetujui toko 1 dan menolak toko 2 di tab lain.
        $jalur[4] = function () use ($jalur) {
            $kini = Gudang::untuk($this->uid)->sekarang();
            DB::table('invoices')->where('user_id', $this->uid)->where('periode', '2026-12')->where('store_id', 1)->update(['status' => 'approved', 'diputuskan_at' => $kini]);
            DB::table('invoices')->where('user_id', $this->uid)->where('periode', '2026-12')->where('store_id', 2)->update(['status' => 'rejected', 'diputuskan_at' => $kini, 'alasan_tolak' => 'Cek ulang']);

            return $jalur[4];
        };
        $this->palsuAgen($jalur);
        $this->mulai('Rekap dan tagih semua toko bulan Desember');

        $des = $this->tagihan('2026-12');
        $this->assertSame(['approved', 'rejected', 'Cek ulang'], [$des[1]->status, $des[2]->status, $des[2]->alasan_tolak]);
        $this->assertCount(10, array_filter($des, fn ($v) => $v->status === 'draft' && $v->agent_task_id === $this->tugas()->id));
        $this->assertSame($nov, array_map(fn ($v) => $v->status, $this->tagihan('2026-11')));
        $this->assertSame(['dibuat' => 10, 'dilewati' => 2], array_intersect_key(json_decode(DB::table('agent_steps')->where('agent_task_id', $this->tugas()->id)->where('tool', 'buat_draf_invoice')->value('output_json'), true), ['dibuat' => 1, 'dilewati' => 1]));
    }

    public function test_menunggu_menjadi_selesai_setelah_semua_draf_diputuskan(): void
    {
        $this->palsuAgen(self::jalurTagih('2026-12'));
        $this->mulai('Rekap dan tagih semua toko bulan Desember');
        DB::table('invoices')->where('user_id', $this->uid)->where('periode', '2026-12')->where('status', 'draft')->update(['status' => 'approved']);

        $this->get(route('agen.show', 25))->assertInertia(fn ($page) => $page->where('tugas.status', 'selesai'));
    }

    public function test_tidak_bisa_memulai_saat_tugas_lain_berjalan(): void
    {
        $this->sisipkanTugasJalan();
        $this->palsuAgen([]);

        $this->post(route('agen.store'), ['instruksi' => 'Rekap dan tagih semua toko bulan Desember'])
            ->assertRedirect(route('agen.show', 25))
            ->assertSessionHasErrors(['instruksi' => 'Agen masih mengerjakan tugas #25. Tunggu sampai selesai.']);
        Http::assertNothingSent();
        $this->assertSame(25, (int) DB::table('agent_tasks')->where('user_id', $this->uid)->max('nomor'));
    }

    public function test_tugas_jalan_terlalu_lama_dianggap_gagal(): void
    {
        $this->sisipkanTugasJalan();
        Carbon::setTestNow(now()->addMinutes(11));

        $this->get(route('agen.show', 25))->assertInertia(fn ($page) => $page
            ->where('tugas.status', 'gagal')
            ->where('tugas.galat', 'Agen berhenti karena galat server. Jalankan lagi.'));
        // Tidak lagi menghalangi perintah baru.
        $this->palsuAgen(self::jalurTagih('2026-12'));
        $this->post(route('agen.store'), ['instruksi' => 'Rekap dan tagih semua toko bulan Desember'])->assertRedirect(route('agen.show', 26));
        $this->assertSame('gagal', $this->tugas(25)->status);
    }

    public function test_job_gagal_menandai_tugas_gagal(): void
    {
        $id = $this->sisipkanTugasJalan();
        (new JalankanTugasAgen($this->uid, $id))->failed(new RuntimeException('mati'));

        $t = $this->tugas();
        $this->assertSame(['gagal', 'Agen berhenti karena galat server. Jalankan lagi.'], [$t->status, $t->galat]);
        $this->assertTrue(DB::table('audit_logs')->where('user_id', $this->uid)->where('aksi', 'tugas.gagal')->exists());
    }

    public function test_job_tidak_diulang_dan_berbatas_waktu(): void
    {
        $job = new JalankanTugasAgen($this->uid, 1);
        $this->assertSame([1, 300, true], [$job->tries, $job->timeout, $job->failOnTimeout]);
    }

    public function test_worker_mati_di_tengah_tugas_lalu_ditandai_gagal(): void
    {
        // Antrean database seperti production: worker mati saat job masih dipesan (attempts 1, belum selesai).
        config(['queue.default' => 'database', 'queue.connections.database.retry_after' => 330]);
        $id = $this->sisipkanTugasJalan();
        JalankanTugasAgen::dispatch($this->uid, $id);
        DB::table('jobs')->update(['attempts' => 1, 'reserved_at' => now()->subMinutes(10)->getTimestamp()]);
        $this->palsuAgen([]);

        Artisan::call('queue:work', ['connection' => 'database', '--once' => true, '--tries' => 1, '--stop-when-empty' => true]);

        $this->assertSame(['gagal', 'Agen berhenti karena galat server. Jalankan lagi.'], [$this->tugas()->status, $this->tugas()->galat]);
        Http::assertNothingSent();
    }

    public function test_galat_tak_terduga_di_tengah_tugas_menandai_gagal(): void
    {
        $jalur = self::jalurTagih('2026-12');
        $jalur[2] = fn () => throw new RuntimeException('rusak');
        $this->palsuAgen($jalur);
        $this->withoutExceptionHandling();

        try {
            $this->post(route('agen.store'), ['instruksi' => 'Rekap dan tagih semua toko bulan Desember']);
        } catch (RuntimeException) {
        }

        $this->assertSame(['gagal', 'Agen berhenti karena galat server. Jalankan lagi.'], [$this->tugas()->status, $this->tugas()->galat]);
        $this->assertSame(2, DB::table('agent_steps')->where('agent_task_id', $this->tugas()->id)->count());
    }

    private function sisipkanTugasJalan(): int
    {
        return DB::table('agent_tasks')->insertGetId([
            'user_id' => $this->uid, 'nomor' => 25, 'instruksi' => 'Rekap dan tagih semua toko bulan Desember', 'jenis' => 'umum', 'periode' => null,
            'status' => 'jalan', 'mulai_at' => Gudang::untuk($this->uid)->sekarang(), 'created_at' => now(), 'updated_at' => now(),
        ]);
    }
}
