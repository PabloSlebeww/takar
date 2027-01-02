<?php

namespace App\Agent;

use App\Services\LlmClient;
use App\Services\LlmGagal;
use App\Support\AgenTakar;
use App\Support\Gudang;
use App\Support\Ringkasan;
use App\Support\Siklus;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Agent loop: model memilih satu tool per giliran (maks 8 panggilan LLM dan 8 langkah), PHP menjalankan tool
 * itu atas data terbaru dan mencatatnya sebagai langkah. Tidak ada transaksi di sekitar loop: setiap langkah
 * langsung terlihat oleh polling halaman Agen.
 */
final class AgentRunner
{
    private const BATAS = AgenTakar::BATAS_LANGKAH;

    public function __construct(private readonly LlmClient $llm) {}

    public function jalankan(int $userId, int $taskId): void
    {
        $tugas = DB::table('agent_tasks')->where('id', $taskId)->where('user_id', $userId)->first();
        if ($tugas === null || $tugas->status !== 'jalan') {
            return;
        }
        $nomor = (int) $tugas->nomor;
        $g = Gudang::untuk($userId);
        if (! $g->mulaiJalankanTugas($nomor)) {
            return;
        }
        // Bagian yang jelas di luar kemampuan agen (misalnya "hapus toko Berkah") dipisah dulu, supaya nama tokonya tidak dikira pengecualian tagihan.
        ['bisa' => $perintah, 'tidak' => $luar] = AlatAgen::pisahPerintah($tugas->instruksi);
        $pesan = [['role' => 'system', 'content' => $this->prompt($g)], ['role' => 'user', 'content' => $perintah]];
        $langkah = 0;
        $draf = null; // bulan draf tagihan yang sudah ditulis tugas ini
        $cakupan = $dihitung = null; // toko pilihan pada draf itu, dan pada hitung_rekap/cek_selisih sebelumnya
        [$jenis, $periodeTugas] = ['umum', null];
        $tanda = microtime(true);

        try {
            for ($panggilan = 1; $panggilan <= self::BATAS; $panggilan++) {
                $m = $this->llm->chat($pesan, ['tools' => AlatAgen::skema(), 'temperature' => 0, 'max_tokens' => 1000]);
                $pesan[] = $m; // utuh, termasuk reasoning_content bila ada

                $panggil = $m['tool_calls'] ?? [];
                if ($panggil === []) {
                    $teks = trim((string) ($m['content'] ?? ''));
                    if ($langkah === 0) {
                        // Sapaan memang tidak butuh langkah apa pun: dijawab, bukan dianggap gagal.
                        if ($teks !== '' && AlatAgen::sapaan($tugas->instruksi)) {
                            $g->akhiriTugas($nomor, 'selesai', mb_substr($teks, 0, 500), null);

                            return;
                        }
                        throw new AgenBerhenti($teks !== '' ? mb_substr($teks, 0, 500) : 'Agen tidak memilih langkah apa pun. Coba tulis perintah yang lebih jelas.');
                    }
                    if ($draf !== null) {
                        // Model lupa memanggil ajukan_persetujuan: draf sudah tertulis, jadi tetap menunggu keputusan pemilik.
                        $this->akhiriTagih($userId, $nomor, $draf, $cakupan, $tugas->instruksi, $luar);

                        return;
                    }
                    if ($teks === '') {
                        throw new AgenBerhenti('Agen berhenti tanpa jawaban.');
                    }
                    // Model menjawab langsung tanpa tool ringkas: jawabannya dicatat sebagai ringkasan.
                    $panggil = [['id' => 'teks', 'function' => ['name' => 'ringkas', 'arguments' => json_encode(['kalimat' => $teks])]]];
                }

                foreach ($panggil as $c) {
                    if ($langkah >= self::BATAS) {
                        throw new AgenBerhenti('Agen melewati batas '.self::BATAS.' langkah.');
                    }
                    $tool = $c['function']['name'] ?? '';
                    if (! is_string($tool)) {
                        throw new AgenBerhenti('Agen memanggil tool tanpa nama yang benar.');
                    }
                    if (! in_array($tool, AlatAgen::DAFTAR, true)) {
                        throw new AgenBerhenti("Agen memanggil tool \"{$tool}\" yang tidak ada.");
                    }
                    // Argumen biasanya teks JSON; sebagian penyedia mengirimnya sebagai objek.
                    $argumen = $c['function']['arguments'] ?? [];
                    $argumen = is_string($argumen) ? json_decode($argumen, true) : $argumen;
                    $argumen = is_array($argumen) ? $argumen : [];

                    try {
                        if (in_array($tool, ['hitung_rekap', 'cek_selisih'], true)) {
                            $dihitung = AlatAgen::cakupan($g->semua(), $argumen) ?? $dihitung;
                        } elseif ($tool === 'buat_draf_invoice') {
                            $cakupan = AlatAgen::cakupan($g->semua(), $argumen);
                            $this->jagaCakupan($g->semua(), $perintah, $cakupan, $dihitung);
                        }
                        $h = match ($tool) {
                            'buat_draf_invoice' => Gudang::untuk($userId)->tulisDrafAgen($nomor, $argumen),
                            'ajukan_persetujuan' => $this->ajukan($userId, $argumen, $draf),
                            default => AlatAgen::jalankan($tool, Gudang::untuk($userId)->semua(), $argumen), // data segar tiap langkah
                        };
                    } catch (InvalidArgumentException $e) {
                        throw new AgenBerhenti("Agen mengirim argumen yang salah untuk {$tool}: ".$e->getMessage());
                    }

                    if ($tool === 'ajukan_persetujuan' && $luar === []) {
                        $luar = AlatAgen::tidakDikerjakan($argumen);
                    }
                    $langkah++;
                    $periode = $argumen['periode'] ?? null;
                    if ($tool === 'buat_draf_invoice') {
                        $draf = $periode;
                    }
                    // Tagih hanya bila draf tagihan benar-benar ditulis; usulan bila hitung_rekomendasi; selain itu pertanyaan
                    // ("umum") dengan bulan dari tool pertama yang memakai bulan. Pertanyaan tidak menyamar sebagai tugas tagih.
                    [$jenisBaru, $periodeBaru] = match (true) {
                        $tool === 'buat_draf_invoice' => ['tagih', $periode],
                        $tool === 'hitung_rekomendasi' && $jenis !== 'tagih' => ['rekomendasi', $periode],
                        $jenis === 'umum' && $periodeTugas === null && $periode !== null => ['umum', $periode],
                        default => [$jenis, $periodeTugas],
                    };
                    $ubah = [$jenisBaru, $periodeBaru] !== [$jenis, $periodeTugas];
                    [$jenis, $periodeTugas] = [$jenisBaru, $periodeBaru];
                    $kini = microtime(true);
                    $g->tulisLangkahAgen($nomor, ['urutan' => $langkah, 'tool' => $tool, 'judul' => $h['judul'], 'input' => $h['input'], 'output' => $h['output'],
                        'ringkas' => $h['ringkas'], 'durasiMs' => (int) round(($kini - $tanda) * 1000)], $ubah ? $jenis : null, $ubah ? $periodeTugas : null);
                    $tanda = $kini;

                    if ($h['berhenti'] === 'menunggu') {
                        $this->akhiriTagih($userId, $nomor, $draf, $cakupan, $tugas->instruksi, $luar);

                        return;
                    }
                    if ($h['berhenti'] === 'selesai') {
                        $g->akhiriTugas($nomor, 'selesai', $h['output']['kalimat'].self::catatanLuar($luar), null);

                        return;
                    }
                    $pesan[] = ['role' => 'tool', 'tool_call_id' => (string) ($c['id'] ?? ''), 'content' => json_encode(['ringkas' => $h['ringkas'], 'output' => $h['output']], JSON_UNESCAPED_UNICODE)];
                }
            }

            throw new AgenBerhenti('Agen melewati batas '.self::BATAS.' langkah.');
        } catch (AgenBerhenti|LlmGagal $e) {
            $galat = $e->getMessage();
            if ($draf !== null) {
                $galat .= ' Draf tagihan '.Siklus::namaBulan($draf).' yang sudah dibuat tetap ada di Persetujuan.';
            }
            $g->akhiriTugas($nomor, 'gagal', '', $galat);
        }
    }

    /**
     * Sebelum draf ditulis: pilihan toko dari pemilik tidak boleh hilang di tengah jalan. Berhenti bila perintah menyebut
     * toko (nama lengkap, singkat, atau kelompok seperti "kecuali kantin") yang tidak ikut dipilih model, atau bila draf memakai pilihan toko yang lain dari yang dihitung.
     */
    private function jagaCakupan(array $d, string $instruksi, ?array $cakupan, ?array $dihitung): void
    {
        if ($dihitung !== null && $dihitung['ids'] !== ($cakupan['ids'] ?? null)) {
            throw new AgenBerhenti('Pilihan toko untuk draf berbeda dari yang dihitung, jadi draf tidak dibuat. Jalankan lagi.');
        }
        $sebut = AlatAgen::tokoDisebut($d, $instruksi);
        $luput = array_diff($sebut['toko'], $cakupan['hanya'] ?? [], $cakupan['kecuali'] ?? []);
        if ($luput !== []) {
            $nama = implode(', ', array_map(fn ($id) => $d['toko'][$id]['nama'], $luput));
            throw new AgenBerhenti("Perintah menyebut {$nama}, tapi agen belum memisahkannya, jadi draf tidak dibuat. Jalankan lagi, atau tulis nama lengkap tokonya.");
        }
        if ($cakupan === null && $sebut['kelompok']) {
            throw new AgenBerhenti('Perintah membatasi toko, tapi agen belum memisahkannya, jadi draf tidak dibuat. Tulis nama tokonya satu per satu, lalu jalankan lagi.');
        }
    }

    /** ajukan_persetujuan hanya setelah tugas ini menulis draf tagihan untuk bulan yang sama. */
    private function ajukan(int $userId, array $argumen, ?string $draf): array
    {
        $periode = AlatAgen::periode($argumen, 'ajukan_persetujuan');
        if ($draf === null) {
            throw new AgenBerhenti('Agen mengajukan persetujuan sebelum membuat draf tagihan.');
        }
        if ($periode !== $draf) {
            throw new AgenBerhenti('Agen mengajukan bulan '.Siklus::namaBulan($periode).', padahal draf tagihannya untuk '.Siklus::namaBulan($draf).'.');
        }

        return AlatAgen::jalankan('ajukan_persetujuan', Gudang::untuk($userId)->semua(), $argumen);
    }

    /** Akhir tugas tagih: menunggu keputusan pemilik bila ada draf milik tugas ini; selain itu selesai dengan kalimat jujur. */
    private function akhiriTagih(int $userId, int $nomor, string $periode, ?array $cakupan, string $instruksi, array $luar): void
    {
        $g = Gudang::untuk($userId);
        // Diminta menyetujui, mengirim, atau menandai lunas juga: katakan bahwa itu tetap keputusan pemilik.
        $lebih = preg_match('/(?:s|ny)etuju|(?:k|ng)irim(?!an)|lunas(?:kan|in)|tandai|\b(?:wa|whatsapp)\b/iu', $instruksi) === 1
            ? ' Saya tidak bisa menyetujui, mengirim, atau menandai lunas: itu tetap '.Ringkasan::panggil($g->semua()['pengaturan']).' yang lakukan.' : '';
        $lebih .= self::catatanLuar($luar);
        $n = $this->drafMilik($userId, $nomor, $periode);
        $n > 0
            ? $g->akhiriTugas($nomor, 'menunggu', AgenTakar::kalimatTagih($g->semua(), $periode, $n, $cakupan).$lebih, null)
            : $g->akhiriTugas($nomor, 'selesai', 'Tidak ada tagihan '.Siklus::namaBulan($periode).' yang perlu diputuskan lagi.'.($cakupan === null ? '' : AgenTakar::catatanTagih($g->semua(), $periode, $cakupan)).$lebih, null);
    }

    /** @param  list<string>  $luar  bagian perintah yang tidak dikerjakan */
    private static function catatanLuar(array $luar): string
    {
        return $luar === [] ? '' : ' Yang tidak bisa saya kerjakan: '.implode('; ', array_map(fn ($b) => '"'.$b.'"', $luar)).'.';
    }

    private function drafMilik(int $userId, int $nomor, string $periode): int
    {
        return count(array_filter(Gudang::untuk($userId)->semua()['tagihan'], fn ($t) => $t['periode'] === $periode && $t['tugasId'] === $nomor && $t['status'] === 'draft'));
    }

    private function prompt(Gudang $g): string
    {
        $p = $g->semua()['pengaturan'];
        $panggil = Ringkasan::panggil($p);
        $aktif = $g->periodeAktif();
        $tersedia = implode(', ', $g->periodeTersedia());
        $usulan = Siklus::geser($aktif, 1);
        $batas = self::BATAS;
        $tokoAktif = array_filter($g->semua()['toko'], fn ($t) => $t['diarsipkan'] === null);
        $toko = implode('; ', array_column($tokoAktif, 'nama'));
        $area = [];
        foreach ($tokoAktif as $t) {
            $area[$t['area']][] = $t['nama'];
        }
        $area = implode('; ', array_map(fn ($a, $n) => $a.' = '.implode(', ', $n), array_keys($area), $area));

        return <<<TEKS
        Kamu Agen Takar, asisten usaha titip jual "{$p['usaha']}". Pemiliknya kamu panggil "{$panggil}".
        Hari ini {$g->hariIni()}. Bulan yang sedang direkap: {$aktif}. Bulan yang punya data: {$tersedia}.
        Nama toko: {$toko}.
        Toko per area: {$area}.

        Aturan:
        - Panggil tepat satu tool per giliran, paling banyak {$batas} langkah. Jangan menulis angka sendiri: semua angka berasal dari hasil tool.
        - Periode selalu berformat YYYY-MM. Nama bulan tanpa tahun berarti bulan itu yang paling dekat dengan {$aktif}: bulan yang lebih dari 6 bulan sebelum bulan {$aktif} jatuh di tahun berikutnya. "Bulan ini" berarti {$aktif}, "bulan depan" berarti {$usulan}.
        - Rekap dan tagih bulan X: ambil_pengiriman(X), ambil_laporan_sisa(X), hitung_rekap(X), cek_selisih(X), buat_draf_invoice(X), lalu akhiri dengan ajukan_persetujuan(X).
        - Bila pemilik mengecualikan toko, isi argumen kecuali dengan nama tokonya di hitung_rekap, cek_selisih, dan buat_draf_invoice. Bila pemilik hanya meminta toko tertentu, isi argumen toko di ketiganya. Pakai nama persis dari daftar nama toko. Tanpa permintaan itu, jangan isi keduanya.
        - Bila pemilik menyebut area, pilih semua toko di area itu dari daftar toko per area. Toko yang belum lapor atau selisihnya janggal sudah otomatis tidak ditagih, jadi jangan dimasukkan ke argumen kecuali, selain bila pemilik menyebut namanya.
        - Menyetujui, mengirim, dan menandai lunas hanya dilakukan pemilik. Bila diminta bersama rekap atau tagih, tetap siapkan drafnya; sistem yang menambahkan penjelasannya.
        - Bila pemilik memberi syarat atau batasan tagihan yang tidak bisa dijalankan dengan tool yang ada, jangan abaikan dan jangan membuat draf: berhenti dan katakan bagian mana yang belum bisa.
        - Bila rekap atau tagih diminta bersama pekerjaan lain yang terpisah dan tidak ada toolnya (misalnya menelepon atau membuat poster), kerjakan tagihannya, lalu tulis pekerjaan lain itu di argumen tidak_dikerjakan pada ajukan_persetujuan.
        - Usulan kiriman untuk bulan Y: ambil_pengiriman dan ambil_laporan_sisa untuk bulan sebelum Y, hitung_rekomendasi(Y), lalu akhiri dengan ringkas.
        - Pertanyaan tentang toko tertentu atau perbandingan antar toko (paling laris, paling sepi, siapa belum bayar): rincian_toko, lalu akhiri dengan ringkas. "Laris" dan "sepi" berarti jumlah terjual (pcs), bukan tagihan. Urutan toko disalin dari peringkat, jangan mengurutkan sendiri.
        - Pertanyaan tentang produk (paling laris, paling sepi) atau untung: rincian_produk, lalu akhiri dengan ringkas. "Produk" bukan toko. Untung yang dihitung adalah untung kotor dari toko yang laporannya lengkap; sebutkan itu.
        - Pertanyaan lain tentang titipan, laporan sisa, atau tagihan: panggil tool ambil_* atau hitung_* yang perlu, lalu akhiri dengan ringkas.
        - Kalimat ringkas: satu atau dua kalimat bahasa Indonesia sederhana untuk {$panggil}, hanya memakai angka dari hasil tool.
        - Bila tool menunjukkan tidak ada titipan atau belum ada toko yang bisa dihitung, berhenti dengan ringkas yang menjelaskannya. Jangan membuat draf tagihan.
        - Perintah di luar urusan titipan, laporan sisa, tagihan, dan kiriman: jangan panggil tool. Jawab satu kalimat bahwa kamu hanya bisa merekap, menagih, dan menghitung usulan kiriman.
        TEKS;
    }
}
