<?php

namespace App\Http\Controllers;

use App\Support\AgenTakar;
use App\Support\Gudang;
use App\Support\Ringkasan;
use App\Support\Rupiah;
use App\Support\Siklus;
use App\Support\Tanggal;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Beranda (layar 2 PRD). Semua angka dari Siklus lewat Ringkasan, jadi ikut berubah
 * begitu laporan disimpan, tagihan disetujui, atau ditandai lunas.
 */
class DashboardController extends Controller
{
    /** Toko yang sudah lapor dan tagihannya tidak ditolak: dasar angka penjualan. */
    private const SIAP = ['siap', 'ok', 'kirim', 'lunas', 'dilewati'];

    public function __invoke(Gudang $gudang, Ringkasan $ringkasan): Response
    {
        $d = $gudang->semua();
        $periode = $ringkasan->periode();
        $lalu = Siklus::geser($periode, -1);
        $toko = array_filter($ringkasan->toko($periode), fn ($t) => $t['status'] !== 'kosong');
        $siap = array_filter($toko, fn ($t) => in_array($t['status'], self::SIAP, true));
        $harga = array_column($d['produk'], 'hargaSetor', 'id');
        $modal = array_column($d['produk'], 'hargaModal', 'id');

        // Toko yang dilewati tetap dihitung penjualannya, tapi tidak masuk angka siap ditagih.
        $ditagih = array_filter($siap, fn ($t) => $t['status'] !== 'dilewati');
        $siapDitagih = array_sum(array_map(fn ($t) => $t['rekap']['total'], $ditagih));
        $siapLalu = array_sum(array_map(fn ($tid) => $d['tagihan'][$tid.'|'.$lalu]['total'] ?? 0, array_keys($ditagih)));
        $terbuka = $ringkasan->tagihanTerbuka();
        $telat = array_values(array_filter($terbuka, fn ($t) => $t['keadaan'] === 'telat'));
        // Kepala Beranda: hanya tagihan yang masih menunggu persetujuan (status siap), bukan yang sudah disetujui atau dikirim.
        $menunggu = array_filter($toko, fn ($t) => $t['status'] === 'siap' && $t['tagihan'] !== null);
        $siapRekap = count(array_filter($toko, fn ($t) => $t['status'] === 'siap' && $t['tagihan'] === null));

        $belumDikirim = $ringkasan->belumDikirim();
        $jadwal = $ringkasan->jadwalLapor($periode);

        // Belum ada titipan bulan ini: langkah pertamanya mencatat (atau mengirim draf) kiriman, bukan merekap.
        $drafKiriman = count(array_filter($d['kiriman'], fn ($k) => $k['status'] === 'draf'));

        // Penjualan per produk dan titipan terjual, hanya dari toko yang sudah lapor.
        $produk = array_values(array_filter($d['produk'], fn ($p) => $p['diarsipkan'] === null));
        $perProduk = array_map(function (array $p) use ($siap, $harga, $modal) {
            $terjual = $sisa = $laku = 0;
            foreach ($siap as $t) {
                $b = $t['rekap']['baris'][$p['id']] ?? null;
                if ($b) {
                    $terjual += $b['terjual'];
                    $sisa += $b['sisa'];
                    $laku += $b['terjual'] > 0 ? 1 : 0;
                }
            }

            return [
                'id' => $p['id'],
                'nama' => $p['namaPendek'] ?: $p['nama'],
                'namaLengkap' => $p['nama'],
                'ikon' => $p['ikon'],
                'terjual' => $terjual,
                'sisa' => $sisa,
                'rupiah' => $terjual * $harga[$p['id']],
                // Untung kotor = terjual × (harga setor − harga modal). Tanpa harga modal: null (bukan dianggap untung penuh).
                'untung' => $modal[$p['id']] === null ? null : $terjual * ($harga[$p['id']] - $modal[$p['id']]),
                'persenLaku' => (int) round($terjual / max(1, $terjual + $sisa) * 100),
                'tokoLaku' => $laku,
            ];
        }, $produk);

        $totalTerjual = array_sum(array_column($perProduk, 'terjual'));
        $totalSisa = array_sum(array_column($perProduk, 'sisa'));

        $daftarToko = [];
        foreach ($toko as $tid => $t) {
            $daftarToko[] = ['id' => $tid, 'nama' => $d['toko'][$tid]['nama'], 'area' => $d['toko'][$tid]['area'], 'status' => $t['status'] === 'data_kurang' ? 'belum_lapor' : $t['status']];
        }

        return Inertia::render('Dashboard/Index', [
            'periode' => ['kode' => $periode, 'nama' => Siklus::namaBulan($periode), 'lalu' => Siklus::namaBulan($lalu), 'lapor' => $jadwal],
            'ringkasan' => [
                'siapDitagih' => $siapDitagih,
                'tokoSiap' => count($ditagih),
                'perubahanPersen' => $siapLalu ? (int) round(($siapDitagih - $siapLalu) / $siapLalu * 100) : 0,
                'terjualPcs' => $totalTerjual,
                'untung' => array_sum(array_filter(array_column($perProduk, 'untung'), fn ($u) => $u !== null)),
                'tanpaModal' => array_values(array_column(array_filter($perProduk, fn ($p) => $p['untung'] === null && $p['terjual'] > 0), 'nama')),
                'belumDibayar' => array_sum(array_column($terbuka, 'total')),
                'tagihanTelat' => count($telat),
                'telatRupiah' => array_sum(array_column($telat, 'total')),
                'tagihanTerbuka' => count($terbuka),
                'menungguRupiah' => array_sum(array_map(fn ($t) => $t['rekap']['total'], $menunggu)),
                'tokoMenunggu' => count($menunggu),
                'belumDikirim' => $belumDikirim,
                'adaTitipan' => $toko !== [],
                'drafKiriman' => $drafKiriman,
                'siapRekap' => $siapRekap, // sudah lapor, draf tagihannya belum dibuat agen
                'belumLapor' => count(array_filter($toko, fn ($t) => in_array($t['status'], ['belum_lapor', 'data_kurang'], true))),
                'janggal' => count(array_filter($toko, fn ($t) => $t['status'] === 'janggal')),
            ],
            'toko' => $daftarToko,
            'titipan' => [
                'persenTerjual' => (int) round($totalTerjual / max(1, $totalTerjual + $totalSisa) * 100),
                'sisaPcs' => $totalSisa,
            ],
            'produk' => $perProduk,
            'tugas' => $this->tugas($d, $toko, $telat, $belumDikirim, $jadwal['waktunya'], $periode, $drafKiriman),
            'agen' => $this->agen($gudang, $toko, $d, $menunggu, $siapRekap, $jadwal['waktunya'], $belumDikirim),
        ]);
    }

    /** Kartu Agen: tugas tagih terakhir dan catatan singkatnya. */
    private function agen(Gudang $gudang, array $toko, array $d, array $antre, int $siapRekap, bool $waktunyaLapor, array $belumDikirim): array
    {
        $tugas = array_values(array_filter($gudang->tugas(), fn ($t) => $t['jenis'] === 'tagih'))[0] ?? null;
        $hitung = fn (array $s) => count(array_filter($toko, fn ($t) => in_array($t['status'], $s, true)));
        $sudah = $hitung(self::SIAP);
        $catatan = [['jenis' => 'ok', 'teks' => match (true) {
            $toko === [] => 'Belum ada titipan bulan ini',
            $sudah === 0 && ! $waktunyaLapor => count($toko).' toko sudah dititipi bulan ini',
            default => $sudah.($siapRekap ? ' toko laporannya sudah cocok' : ' toko sudah direkap'),
        }]];
        if ($n = $hitung(['janggal'])) {
            $catatan[] = ['jenis' => 'janggal', 'teks' => $n.' toko ditahan karena selisih janggal'];
        }
        $berhenti = array_keys(array_filter(Siklus::rekomendasi($d, $gudang->periodeAktif()), fn ($u) => $u['berhenti']));
        if ($berhenti) {
            $catatan[] = ['jenis' => 'turun', 'teks' => $d['toko'][$berhenti[0]]['nama'].' sepi 3 bulan'];
        } elseif ($waktunyaLapor && $n = $hitung(['belum_lapor', 'data_kurang'])) {
            $catatan[] = ['jenis' => 'janggal', 'teks' => $n.' toko belum lapor'];
        }

        return [
            'tugasId' => $tugas['id'] ?? null,
            'status' => $tugas['status'] ?? null,
            'belumDikirim' => ['jumlah' => array_sum(array_column($belumDikirim, 'jumlah')), 'periode' => $belumDikirim[0]['periode'] ?? null],
            'langkahTerpakai' => $tugas ? count($tugas['langkah']) : 0,
            'batasLangkah' => AgenTakar::BATAS_LANGKAH,
            'menunggu' => count($antre),
            'siapRekap' => $siapRekap,
            // Toko yang tagihannya menunggu persetujuan, urutan sama dengan daftar Persetujuan (toko pertama = yang dibuka pertama).
            'antre' => array_map(fn ($tid) => ['id' => $tid, 'nama' => $d['toko'][$tid]['nama']], array_slice(array_keys($antre), 0, 3)),
            'catatan' => $catatan,
            'href' => $tugas ? route('agen.show', $tugas['id']) : route('agen.index'),
            // Tugas apa pun yang sedang berjalan: perintah baru menunggu sampai selesai.
            'jalan' => collect($gudang->tugas())->firstWhere('status', 'jalan')['id'] ?? null,
        ];
    }

    /**
     * Kartu "Perlu tindakan": tagihan yang tinggal dikirim, janggal, belum lapor (bila sudah waktunya), lalu satu kartu untuk semua yang telat bayar.
     * `href` = layar tujuan di aplikasi; `tautan` = aksi di luar aplikasi (wa.me).
     */
    private function tugas(array $d, array $toko, array $telat, array $belumDikirim, bool $waktunyaLapor, string $periode, int $drafKiriman): array
    {
        $ringkas = fn (int $id, string $status) => ['id' => $id, 'nama' => $d['toko'][$id]['nama'], 'area' => $d['toko'][$id]['area'], 'status' => $status];
        $tugas = [];
        foreach ($belumDikirim as $k) {
            $tugas[] = ['id' => 'kirim-'.$k['periode'], 'jenis' => 'kirim', 'toko' => ['id' => null, 'nama' => $k['jumlah'].' tagihan '.$k['bulan'], 'area' => 'Sudah disetujui', 'status' => 'siap'], 'judul' => 'Kirim lewat WA', 'ikon' => 'send',
                'keterangan' => Rupiah::tulis($k['total']).' belum ditagih', 'ikonKeterangan' => 'wallet', 'label' => 'Belum dikirim',
                'href' => route('persetujuan.index', ['periode' => $k['periode']])];
        }
        foreach ($toko as $tid => $t) {
            if ($t['status'] === 'janggal') {
                $tugas[] = ['id' => 'janggal-'.$tid, 'jenis' => 'janggal', 'toko' => $ringkas($tid, 'janggal'), 'judul' => 'Periksa selisih', 'ikon' => 'scale',
                    'keterangan' => 'Sisa + retur lebih '.$t['rekap']['selisih']['lebih'].' pcs dari stok', 'ikonKeterangan' => 'triangle-alert', 'label' => 'Tagihan ditahan',
                    'href' => route('persetujuan.index', ['toko' => $tid])];
            }
        }
        foreach ($waktunyaLapor ? $toko : [] as $tid => $t) {
            if (in_array($t['status'], ['belum_lapor', 'data_kurang'], true)) {
                $lalu = $d['laporan'][$tid.'|'.Siklus::geser($t['rekap']['periode'], -1)]['dikonfirmasi'] ?? null;
                $tugas[] = ['id' => 'belum-'.$tid, 'jenis' => 'belum_lapor', 'toko' => $ringkas($tid, 'belum_lapor'), 'judul' => 'Isi laporan sisa', 'ikon' => 'scan-line',
                    'keterangan' => $lalu ? 'Terakhir lapor '.Tanggal::sedang($lalu) : 'Belum pernah lapor', 'ikonKeterangan' => 'calendar', 'label' => 'Belum bisa ditagih',
                    'href' => route('laporan.isi', ['toko' => $tid])];
            }
        }
        if ($toko === []) {
            $tugas[] = ['id' => 'kiriman', 'jenis' => 'kiriman', 'toko' => ['id' => null, 'nama' => 'Kiriman '.Siklus::namaBulan($periode), 'area' => $drafKiriman ? $drafKiriman.' draf belum dikirim' : 'Belum ada yang dicatat', 'status' => 'siap'],
                'judul' => $drafKiriman ? 'Kirim draf kiriman' : 'Catat kiriman', 'ikon' => 'motorbike',
                'keterangan' => 'Laporan sisa dan tagihan dihitung dari sini', 'ikonKeterangan' => 'package', 'label' => 'Langkah pertama',
                'href' => $drafKiriman ? route('kiriman.index') : route('kiriman.create')];
        }
        // Semua yang telat dalam satu kartu, supaya jumlahnya sama dengan angka "telat" di kepala Beranda dan di menu.
        if (count($telat) > 1) {
            $t = $telat[0];
            $tugas[] = ['id' => 'telat', 'jenis' => 'telat', 'toko' => ['id' => null, 'nama' => count($telat).' toko telat bayar', 'area' => 'Terlama '.$t['toko'].', '.$t['telatHari'].' hari', 'status' => 'siap'], 'judul' => 'Tagih ulang', 'ikon' => 'hourglass',
                'keterangan' => Rupiah::tulis(array_sum(array_column($telat, 'total'))).' belum masuk', 'ikonKeterangan' => 'clock', 'label' => 'Uang belum masuk',
                'href' => route('tagihan.index', ['periode' => $t['periode'], 'toko' => $t['tokoId']])];
        } elseif ($telat !== []) {
            $t = $telat[0];
            $tugas[] = ['id' => 'telat-'.$t['tokoId'], 'jenis' => 'telat', 'toko' => $ringkas($t['tokoId'], 'siap'), 'judul' => 'Tagih ulang '.Siklus::namaBulan($t['periode']), 'ikon' => 'hourglass',
                'keterangan' => Rupiah::tulis($t['total']).', telat '.$t['telatHari'].' hari', 'ikonKeterangan' => 'clock', 'label' => 'Uang belum masuk',
                'href' => route('tagihan.index', ['periode' => $t['periode'], 'toko' => $t['tokoId']])];
        }

        return $tugas;
    }
}
