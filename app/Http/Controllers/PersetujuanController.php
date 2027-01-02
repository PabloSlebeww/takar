<?php

namespace App\Http\Controllers;

use App\Support\Gudang;
use App\Support\Ringkasan;
use App\Support\Siklus;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Persetujuan (PRD F2 langkah 6, "meja nota"). Tidak ada tagihan terkirim sebelum disetujui;
 * link WhatsApp hanya untuk tagihan yang sudah disetujui dan dibuat PHP, bukan LLM.
 */
class PersetujuanController extends Controller
{
    public function __construct(private readonly Gudang $gudang, private readonly Ringkasan $ringkasan) {}

    public function index(Request $request): Response
    {
        $d = $this->gudang->semua();
        $periode = $this->gudang->periodeKonteks();
        $usaha = $d['pengaturan']['usaha'];
        $bulan = Siklus::namaBulan($periode);
        $toko = [];
        foreach ($this->ringkasan->toko($periode) as $tid => $t) {
            if ($t['status'] === 'kosong') {
                continue;
            }
            $x = $d['toko'][$tid];
            $tg = $t['tagihan'];
            $r = $t['rekap'];
            $toko[] = [
                'id' => $tid,
                'nama' => $x['nama'],
                'area' => $x['area'],
                'status' => $t['status'] === 'data_kurang' ? 'belum_lapor' : $t['status'],
                'tagihan' => $tg ? $this->nota($d, $tg) : null,
                'selisih' => $r['selisih'],
                'tagihanId' => $tg ? $this->gudang->idTagihan($tid, $periode) : null,
                'waKirim' => $tg && in_array($tg['status'], ['approved', 'sent'], true) ? Ringkasan::wa($x['wa'], $this->ringkasan->pesanTagihan($tg)) : null,
                'pesan' => $tg ? $this->ringkasan->pesanTagihan($tg) : null,
                // Pratinjau chat: pesan dipecah di tempat rincian produk (diganti lampiran nota), plus penerimanya.
                'pesanBagian' => $tg ? array_pad(explode("\u{1}", $this->ringkasan->pesanTagihan($tg, "\u{1}"), 2), 2, '') : null,
                'kontak' => ['nama' => Ringkasan::sapaan($x), 'wa' => self::samarWa($x['wa'])],
                'waMinta' => in_array($t['status'], ['belum_lapor', 'data_kurang'], true)
                    ? Ringkasan::wa($x['wa'], 'Halo '.Ringkasan::sapaan($x).", boleh minta laporan sisa titipan {$usaha} bulan {$bulan}? Cukup foto nota atau raknya. Terima kasih.") : null,
                'waTanya' => $t['status'] === 'janggal'
                    ? Ringkasan::wa($x['wa'], 'Halo '.Ringkasan::sapaan($x).", laporan sisa {$bulan} sepertinya belum cocok ({$r['selisih']['produk']} produk: sisa + retur {$r['selisih']['lapor']}, stok {$r['selisih']['stok']}). Boleh dicek lagi? Terima kasih.") : null,
            ];
        }

        $adaDraf = (bool) $this->gudang->tagihan($periode);
        $tugas = array_values(array_filter($this->gudang->tugas(), fn ($x) => $x['jenis'] === 'tagih' && $x['periode'] === $periode))[0] ?? null;

        return Inertia::render('Persetujuan/Index', [
            'periode' => ['kode' => $periode, 'nama' => Siklus::namaPeriode($periode), 'bulan' => $bulan],
            'pilihPeriode' => $this->gudang->pilihPeriode($periode),
            'toko' => $toko,
            'adaDraf' => $adaDraf,
            'tugas' => $tugas ? ['id' => $tugas['id'], 'status' => $tugas['status']] : null,
            'perintah' => 'Rekap dan tagih semua toko bulan '.$bulan,
            'awal' => $request->integer('toko') ?: null,
            // Bulan lain yang tagihannya sudah disetujui tapi belum dikirim.
            'belumDikirimLain' => array_values(array_filter($this->ringkasan->belumDikirim(), fn ($k) => $k['periode'] !== $periode)),
        ]);
    }

    /** Setujui satu atau beberapa tagihan sekaligus (dock atau nota). */
    public function setujui(Request $request): RedirectResponse
    {
        $isi = $request->validate(['toko' => ['required', 'array', 'min:1'], 'toko.*' => ['integer']]);
        $periode = $this->gudang->periodeKonteks();
        $ubah = $this->gudang->ubahStatusTagihan(array_map(fn ($t) => [(int) $t, $periode], $isi['toko']), 'approved');
        $d = $this->gudang->semua();
        $pesan = count($ubah) === 1
            ? 'Tagihan '.$d['toko'][$ubah[0]['tokoId']]['nama'].' disetujui · link WA siap'
            : count($ubah).' tagihan disetujui · link WA siap';

        return $this->kembali($periode)->with('toast', $ubah ? $pesan : 'Tidak ada tagihan yang berubah. Mungkin sudah diputuskan.');
    }

    public function tolak(Request $request, int $toko): RedirectResponse
    {
        $isi = $request->validate(['alasan' => ['required', 'string', 'max:200']], ['alasan.required' => 'Pilih atau tulis alasannya.']);
        $periode = $this->gudang->periodeKonteks();
        $ubah = $this->gudang->ubahStatusTagihan([[$toko, $periode]], 'rejected', trim($isi['alasan']));

        return $this->kembali($periode)->with('toast', $ubah ? 'Tagihan '.$this->gudang->cariToko($toko)['nama'].' ditolak, tercatat di riwayat' : 'Tagihan ini sudah diputuskan.');
    }

    /** Kembalikan tagihan yang terlanjur disetujui menjadi draf, selama belum ditandai terkirim. */
    public function batal(int $toko): RedirectResponse
    {
        $periode = $this->gudang->periodeKonteks();
        $ubah = $this->gudang->ubahStatusTagihan([[$toko, $periode]], 'batal_setuju');

        return $this->kembali($periode)->with('toast', $ubah ? 'Persetujuan '.$this->gudang->cariToko($toko)['nama'].' dibatalkan, tagihannya kembali jadi draf' : 'Tagihan ini sudah terkirim atau belum disetujui, jadi tidak bisa dibatalkan.');
    }

    /** Keputusan terakhir bisa memindahkan bulan aktif. Tetap di bulan yang tagihannya baru diputuskan, supaya bisa langsung dikirim. */
    private function kembali(string $periode): RedirectResponse
    {
        return $periode === $this->gudang->periodeAktif() ? back() : to_route('persetujuan.index', ['periode' => $periode]);
    }

    /** 6281200000999 → 0812 •••• 0999 (pratinjau tidak perlu nomor lengkap). */
    private static function samarWa(string $wa): string
    {
        $n = str_starts_with($wa, '62') ? '0'.substr($wa, 2) : $wa;

        return strlen($n) > 8 ? substr($n, 0, 4).' •••• '.substr($n, -4) : $n;
    }

    /** Bentuk nota yang sama dengan Tagihan (lembar nota). */
    private function nota(array $d, array $t): array
    {
        return [
            'kode' => $t['kode'],
            'status' => $t['status'],
            'pcs' => $t['pcs'],
            'total' => $t['total'],
            'alasanTolak' => $t['alasanTolak'],
            'tugasId' => $t['tugasId'],
            'item' => array_values(array_map(fn ($i) => [
                'produkId' => $i['produkId'],
                'nama' => $d['produk'][$i['produkId']]['nama'] ?? 'Produk',
                'ikon' => $d['produk'][$i['produkId']]['ikon'] ?? 'package',
                'qty' => $i['terjual'],
                'harga' => $i['harga'],
                'subtotal' => $i['subtotal'],
            ], array_filter($t['item'], fn ($i) => $i['terjual'] > 0))),
        ];
    }
}
