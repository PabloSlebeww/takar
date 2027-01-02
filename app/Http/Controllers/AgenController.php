<?php

namespace App\Http\Controllers;

use App\Agent\AlatAgen;
use App\Agent\TugasBerjalan;
use App\Support\AgenTakar;
use App\Support\Gudang;
use App\Support\KuotaAiHabis;
use App\Support\Ringkasan;
use App\Support\Rupiah;
use App\Support\Siklus;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Agen (layar 8 dan 9 PRD): perintah satu kalimat, lalu detail tugas dengan pulau titipan 3D.
 * Agen tahap frontend = AgenTakar (deterministik). Polling detail tiap 2 dtk selama tugas berjalan.
 */
class AgenController extends Controller
{
    /** Pulau 3D punya 15 tempat warung. */
    private const MAKS_WARUNG = 15;

    public function index(Gudang $gudang): Response
    {
        $d = $gudang->semua();
        $berjalan = $gudang->periodeAktif();
        $tugas = $gudang->tugas();

        // Pilihan kalimat hanya untuk bulan yang punya titipan terkirim: menagih atau menghitung usulan
        // dari bulan tanpa titipan pasti berhenti di langkah pertama.
        $dikirim = array_values(array_unique(array_map(fn ($k) => Siklus::periode($k['tanggal']),
            array_filter($d['kiriman'], fn ($k) => $k['status'] === 'dikirim'))));
        rsort($dikirim);
        $dikirim = array_slice($dikirim, 0, 4);
        $pilihan = [];
        foreach (['tagih', 'rekomendasi'] as $jenis) {
            foreach ($dikirim as $sumber) {
                $p = $jenis === 'tagih' ? $sumber : Siklus::geser($sumber, 1);
                $t = collect($tugas)->first(fn ($x) => $x['jenis'] === $jenis && $x['periode'] === $p);
                $kal = AgenTakar::kalimat($jenis, $p, $berjalan);
                // Pratinjau dari tool yang sama (tidak menulis apa pun). Siap = ada yang akan dikerjakan; kalau tidak,
                // semua tagihan sudah diputuskan, atau belum ada toko yang bisa dihitung.
                $adaTitipan = AlatAgen::jalankan('ambil_pengiriman', $d, ['periode' => $jenis === 'tagih' ? $p : $sumber])['output']['toko'] > 0;
                $keluar = $jenis === 'tagih'
                    ? AlatAgen::jalankan('buat_draf_invoice', $d, ['periode' => $p])['output']
                    : AlatAgen::jalankan('hitung_rekomendasi', $d, ['periode' => $p])['output'];
                $siap = $adaTitipan && ($jenis === 'tagih' ? $keluar['dibuat'] > 0 : $keluar['toko'] > 0);
                $kosong = match (true) {
                    $siap => null,
                    $jenis === 'tagih' && $adaTitipan && $keluar['dilewati'] > 0 => 'diputuskan',
                    default => 'belumSiap',
                };
                // Jalur yang biasa ditempuh agen: berhenti setelah langkah pertama bila tidak ada titipan, dan
                // setelah draf tagihan bila tidak ada yang perlu diajukan.
                $alat = match (true) {
                    ! $adaTitipan => array_slice(AgenTakar::URUTAN[$jenis], 0, 1),
                    $jenis === 'tagih' && ! $siap => array_slice(AgenTakar::URUTAN[$jenis], 0, 5),
                    default => AgenTakar::URUTAN[$jenis],
                };
                // Kesiapan data: berapa toko yang sudah melapor sisa di bulan sumber (tagih: bulan itu, usulan: bulan sebelumnya).
                $rekapSumber = array_filter(Siklus::rekap($d, $jenis === 'tagih' ? $p : $sumber), fn ($r) => $r['status'] !== 'kosong');
                $pilihan[$jenis][] = [
                    'periode' => $p,
                    'sumber' => $jenis === 'tagih' ? $p : $sumber,
                    'lapor' => [
                        'masuk' => count(array_filter($rekapSumber, fn ($r) => in_array($r['status'], ['siap', 'janggal'], true))),
                        'total' => count($rekapSumber),
                    ],
                    'label' => AgenTakar::labelBulan($jenis, $p, $berjalan),
                    'kalimat' => $kal,
                    'alat' => $alat,
                    'kosong' => $kosong,
                    'tugas' => $t ? ['id' => $t['id'], 'status' => $t['status'], 'langkah' => count($t['langkah'])] : null,
                ];
            }
        }
        // Awal: pekerjaan terbaru yang belum pernah dikerjakan dan memang ada isinya; kalau tidak ada, tagihan bulan terbaru.
        $urut = [];
        foreach (array_keys($dikirim) as $i) {
            $urut[] = ['tagih', $i];
            $urut[] = ['rekomendasi', $i];
        }
        $awal = collect($urut)->first(fn ($x) => ($o = $pilihan[$x[0]][$x[1]] ?? null) && $o['tugas'] === null && $o['kosong'] === null) ?? ['tagih', 0];

        return Inertia::render('Agen/Index', [
            'tugas' => array_map(function ($t) use ($d) {
                $draf = $t['status'] === 'menunggu'
                    ? array_filter($d['tagihan'], fn ($g) => $g['tugasId'] === $t['id'] && $g['status'] === 'draft')
                    : [];

                return [
                    'id' => $t['id'],
                    'instruksi' => $t['instruksi'],
                    'jenis' => $t['jenis'],
                    'periode' => $t['periode'],
                    'status' => $t['status'],
                    'alat' => array_column($t['langkah'], 'tool'),
                    'langkahSelesai' => $t['langkahSelesai'],
                    'mulai' => $t['mulai'],
                    'hasil' => $t['status'] === 'gagal' ? $t['galat'] : AgenTakar::hasilKini($t['hasil'], count($draf)),
                    'draf' => count($draf),
                    'total' => array_sum(array_column($draf, 'total')),
                ];
            }, $tugas),
            'pilihan' => $pilihan,
            'awal' => ['jenis' => $awal[0], 'periode' => $pilihan[$awal[0]][$awal[1]]['periode'] ?? null],
            'kalimat' => AgenTakar::KALIMAT,
            'urutan' => AgenTakar::URUTAN,
            'batas' => AgenTakar::BATAS_LANGKAH,
        ]);
    }

    public function store(Request $request, Gudang $gudang): RedirectResponse
    {
        $request->merge(['instruksi' => trim(preg_replace('/\s+/', ' ', (string) $request->input('instruksi')))]);
        $isi = $request->validate(
            ['instruksi' => ['required', 'string', 'min:6', 'max:200']],
            [
                'instruksi.required' => 'Tulis perintah untuk agen, misalnya "Rekap dan tagih semua toko bulan Desember".',
                'instruksi.min' => 'Perintahnya terlalu pendek. Sebutkan apa yang dikerjakan dan bulannya.',
                'instruksi.max' => 'Perintah paling panjang 200 huruf.',
            ],
        );
        try {
            $t = $gudang->mulaiTugas($isi['instruksi']);
        } catch (TugasBerjalan $e) {
            // Satu tugas berjalan pada satu waktu (dicek di dalam transaksi): tunjukkan tugas yang sedang berjalan.
            return to_route('agen.show', $e->nomor)->withErrors(['instruksi' => $e->getMessage()])->with('toast', $e->getMessage());
        } catch (KuotaAiHabis $e) {
            return back()->withErrors(['instruksi' => $e->getMessage()])->with('toast', $e->getMessage());
        }

        return to_route('agen.show', $t['id']);
    }

    public function show(int $id, Gudang $gudang, Ringkasan $ringkasan): Response
    {
        $t = $gudang->cariTugas($id);
        abort_if($t === null, 404);
        $d = $gudang->semua();
        $nama = fn (int $tid) => $d['toko'][$tid]['nama'] ?? 'Toko #'.$tid;

        $toko = [];
        $sumber = null;
        if ($t['jenis'] === 'tagih') {
            $sumber = $t['periode'];
            $ditolak = 'Tagihan ditolak '.Ringkasan::panggil($d['pengaturan']);
            // Toko di luar perintah (dikecualikan, atau bukan toko yang diminta) dicatat di langkah buat_draf_invoice.
            $luar = collect($t['langkah'])->last(fn ($l) => $l['tool'] === 'buat_draf_invoice')['input']['luarPerintah'] ?? [];
            foreach (Siklus::rekap($d, $sumber) as $tid => $r) {
                if ($r['status'] === 'kosong') {
                    continue;
                }
                $tg = $d['tagihan'][$tid.'|'.$sumber] ?? null;
                [$lane, $nada, $teks, $alasan] = match (true) {
                    in_array($tid, $luar, true) => [0, 'n', 'Di luar perintah ini', null],
                    $r['status'] === 'siap' && ($tg['status'] ?? null) === 'rejected' => [2, 'w', 'Tagihan ditolak: '.($tg['alasanTolak'] ?? 'perlu dicek'), $ditolak],
                    $r['status'] === 'siap' => [1, 'k', 'Laku '.$r['pcs'].' pcs · '.Rupiah::tulis($r['total']), null],
                    $r['status'] === 'janggal' => [2, 'w', $r['selisih']['produk'].' produk: sisa + retur '.$r['selisih']['lapor'].', padahal stok awal + kirim cuma '.$r['selisih']['stok'], 'Selisih janggal, tagihan ditahan'],
                    default => [3, 'n', 'Belum lapor, tidak ikut ditagih', 'Belum lapor, stok tidak dianggap 0'],
                };
                $toko[] = ['id' => $tid, 'nama' => $nama($tid), 'lane' => $lane, 'luar' => $lane === 0, 'tolak' => $alasan === $ditolak, 'nada' => $nada, 'teks' => $teks,
                    'alasan' => $alasan, 'pcs' => $r['pcs'], 'total' => $r['total'], 'lapor' => $r['selisih']['lapor'] ?? 0, 'stok' => $r['selisih']['stok'] ?? 0, 'status' => $r['status']];
            }
        } elseif ($t['jenis'] === 'rekomendasi') {
            $sumber = Siklus::geser($t['periode'], -1);
            foreach (Siklus::rekomendasi($d, $sumber) as $tid => $u) {
                [$lane, $nada, $teks, $alasan] = match (true) {
                    $u['berhenti'] => [2, 'w', 'Sepi tiga bulan, disarankan berhenti titip', 'Laku di bawah 30% tiga bulan'],
                    $u['baris'] !== [] => [1, 'k', 'Usul '.$u['jan'].' pcs, bulan lalu '.$u['des'], null],
                    default => [3, 'n', 'Belum bisa dihitung, laporan belum ada atau ditahan', 'Laporan belum ada atau ditahan'],
                };
                $toko[] = ['id' => $tid, 'nama' => $nama($tid), 'lane' => $lane, 'tolak' => false, 'nada' => $nada, 'teks' => $teks, 'alasan' => $alasan,
                    'pcs' => $u['jan'], 'total' => 0, 'lapor' => 0, 'stok' => 0, 'status' => $u['berhenti'] ? 'berhenti' : ($u['baris'] !== [] ? 'siap' : 'belum_lapor')];
            }
        }
        $lebih = max(0, count($toko) - self::MAKS_WARUNG);
        $toko = array_slice($toko, 0, self::MAKS_WARUNG);

        // Tindak lanjut untuk toko yang tidak ikut ditagih (WA atau isi dari foto).
        $usaha = $d['pengaturan']['usaha'];
        $pemilik = $d['pengaturan']['nama'];
        foreach ($toko as &$x) {
            $wa = $d['toko'][$x['id']]['wa'] ?? null;
            $bulan = $sumber ? Siklus::namaBulan($sumber) : '';
            $x['aksi'] = match (true) {
                $x['lane'] !== 2 && $x['lane'] !== 3 => null,
                $t['jenis'] === 'tagih' && $x['status'] === 'janggal' && $wa => ['jenis' => 'wa', 'label' => 'Tanyakan lewat WA',
                    'href' => Ringkasan::wa($wa, 'Halo '.Ringkasan::sapaan($d['toko'][$x['id']] ?? $x).", laporan sisa {$bulan} sepertinya belum cocok (sisa + retur {$x['lapor']}, stok awal + kiriman {$x['stok']}). Boleh dicek lagi? Terima kasih. {$pemilik}")],
                $t['jenis'] === 'tagih' && $x['lane'] === 3 => ['jenis' => 'foto', 'label' => 'Isi laporan '.$x['nama'], 'href' => route('laporan.isi', $x['id'])],
                $t['jenis'] === 'tagih' && $x['tolak'] => ['jenis' => 'link', 'label' => 'Buka persetujuan', 'href' => route('persetujuan.index')],
                $t['jenis'] === 'rekomendasi' => ['jenis' => 'link', 'label' => 'Lihat usulan kiriman', 'href' => route('rekomendasi.index')],
                default => null,
            };
        }
        unset($x);

        $draf = $t['jenis'] === 'tagih'
            ? array_filter($d['tagihan'], fn ($g) => $g['tugasId'] === $t['id'] && $g['status'] === 'draft')
            : [];
        $legenda = $t['jenis'] === 'rekomendasi'
            ? ['Belum dicek', 'Usul dihitung', 'Disarankan berhenti', 'Belum bisa dihitung']
            : [empty($luar) ? 'Belum dicek' : 'Di luar perintah', 'Siap ditagih', 'Perlu dicek', 'Belum lapor'];

        return Inertia::render('Agen/Show', [
            'tugas' => [
                'id' => $t['id'],
                'instruksi' => $t['instruksi'],
                'jenis' => $t['jenis'],
                'periode' => $t['periode'],
                'bulan' => $sumber ? Siklus::namaBulan($sumber) : null,
                'status' => $t['status'],
                'langkah' => $t['langkah'],
                'langkahSelesai' => $t['langkahSelesai'],
                'mulai' => $t['mulai'],
                'hasil' => AgenTakar::hasilKini($t['hasil'], count($draf)),
                'galat' => $t['galat'],
                'batas' => AgenTakar::BATAS_LANGKAH,
                // Bulan aktif belum punya titipan: langkah berikutnya mencatat kiriman, apa pun jawaban agen.
                'perluKiriman' => $t['jenis'] !== 'rekomendasi' && ! array_filter($ringkasan->toko(), fn ($x) => $x['status'] !== 'kosong'),
            ],
            'toko' => $toko,
            'lebih' => $lebih,
            'legenda' => $legenda,
            'serah' => [
                'draf' => count($draf),
                'total' => array_sum(array_column($draf, 'total')),
                'ditahan' => count(array_filter($toko, fn ($x) => $x['lane'] === 2)),
                'belum' => count(array_filter($toko, fn ($x) => $x['lane'] === 3)),
            ],
            'usaha' => $usaha,
        ]);
    }
}
