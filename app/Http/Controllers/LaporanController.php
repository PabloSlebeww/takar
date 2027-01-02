<?php

namespace App\Http\Controllers;

use App\Services\LlmGagal;
use App\Services\PembacaFotoNota;
use App\Support\FotoSementara;
use App\Support\Gudang;
use App\Support\Ringkasan;
use App\Support\Siklus;
use App\Support\Tanggal;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use League\Flysystem\FilesystemException;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Laporan sisa (PRD F1) dan Konfirmasi foto.
 * Hanya periode berjalan yang bisa diisi; laporan yang tagihannya sudah disetujui dikunci.
 */
class LaporanController extends Controller
{
    public const DISK = 'laporan';

    public const KUOTA_HABIS = 'Batas pemakaian AI hari ini sudah habis. Coba lagi besok, atau isi laporan manual.';

    public const FOTO_HILANG = 'Foto nota sudah tidak tersimpan. Unggah ulang fotonya.';

    public const FOTO_DIGANTI = 'Foto toko ini sudah diganti dengan unggahan yang lebih baru. Cek hasil bacanya sebelum menyimpan.';

    public const FOTO_SUDAH_DISIMPAN = 'Foto ini sudah tersimpan di laporan. Cek angkanya sebelum menyimpan lagi.';

    /** %s = nama bulan foto diunggah. Halaman tanpa bulan di alamat dikirim setelah bulan aktif berganti. */
    public const FOTO_BULAN_LAIN = 'Foto ini diunggah untuk laporan %s. Cek angkanya lalu simpan di sini.';

    /** Alasan kuncinya sudah ada di spanduk form. Tentang angka, bukan foto: fotonya bisa sudah tersimpan di laporan itu. */
    public const FOTO_BULAN_TERKUNCI = 'Foto ini diunggah untuk laporan %s, yang sudah dikunci. Angka dari halaman ini tidak disimpan.';

    /** Bulan foto tidak ada di pilihan bulan (bulan tanpa kiriman yang sudah lewat, atau bulan aktif mundur ke bulan lalu). */
    public const FOTO_BULAN_TUTUP = 'Foto ini diunggah untuk laporan %s, yang saat ini tidak bisa diisi. Fotonya tidak disimpan.';

    /** Form yang terbuka sebelum tagihannya disetujui; alasan kuncinya ada di spanduk form. */
    public const ISIAN_TIDAK_DISIMPAN = 'Isian tadi tidak disimpan.';

    public const FOTO_TIDAK_DIUNGGAH = 'Foto tadi tidak diunggah.';

    /** %s = bulan di alamat form yang sudah tidak ada di pilihan bulan; diikuti ISIAN_TIDAK_DISIMPAN atau FOTO_TIDAK_DIUNGGAH. */
    public const LAPORAN_BULAN_TUTUP = 'Laporan %s saat ini tidak bisa diisi.';

    public const LAPORAN_SUDAH_BERFOTO = 'Laporan toko ini sudah tersimpan dengan foto lain. Cek angkanya sebelum menyimpan lagi.';

    public function __construct(private readonly Gudang $gudang) {}

    public function index(Request $request, Ringkasan $ringkasan): Response
    {
        $d = $this->gudang->semua();
        $periode = $this->gudang->periodeKonteks();
        $lalu = Siklus::geser($periode, -1);
        $toko = [];
        $adaProduk = [];
        foreach ($ringkasan->toko($periode) as $tid => $t) {
            if ($t['status'] === 'kosong') {
                continue;
            }
            $r = $t['rekap'];
            // Isi rak per produk: stok (null bila sisa bulan lalu tidak diketahui), sisa, retur, terjual.
            $item = [];
            foreach ($r['baris'] as $pid => $b) {
                $adaProduk[$pid] = true;
                $item[] = [
                    'produkId' => $pid,
                    'stok' => $b['stokAwal'] === null ? null : $b['stokAwal'] + $b['kirim'],
                    'sisa' => $b['sisa'],
                    'retur' => $b['retur'],
                    'terjual' => $b['terjual'],
                ];
            }
            $toko[] = [
                'id' => $tid,
                'nama' => $d['toko'][$tid]['nama'],
                'area' => $d['toko'][$tid]['area'],
                'wa' => $d['toko'][$tid]['wa'],
                'status' => $r['status'],
                'tagihan' => $t['tagihan']['status'] ?? null,
                'stok' => $r['stok'],
                'terjual' => $r['status'] === 'siap' ? $r['pcs'] : null,
                'sisa' => $r['laporan'] ? array_sum(array_map(fn ($b) => $b['sisa'] ?? 0, $r['baris'])) : null,
                'retur' => $r['laporan'] ? array_sum(array_map(fn ($b) => $b['retur'] ?? 0, $r['baris'])) : null,
                'lebih' => $r['selisih']['lebih'] ?? null,
                'persen' => $r['status'] === 'siap' && $r['stok'] > 0 ? (int) round($r['pcs'] / $r['stok'] * 100) : null,
                'item' => $item,
                'sumber' => $r['laporan']['sumber'] ?? null,
                'dikonfirmasi' => $r['laporan']['dikonfirmasi'] ?? null,
                'laluDikonfirmasi' => $d['laporan'][$tid.'|'.$lalu]['dikonfirmasi'] ?? null,
                'pengingat' => in_array($r['status'], ['belum_lapor', 'data_kurang'], true)
                    ? Ringkasan::wa($d['toko'][$tid]['wa'], 'Halo '.Ringkasan::sapaan($d['toko'][$tid]).", boleh minta laporan sisa titipan {$d['pengaturan']['usaha']} bulan ".Siklus::namaBulan($periode).'? Cukup foto nota atau raknya lalu kirim ke sini. Terima kasih.')
                    : null,
            ];
        }

        return Inertia::render('Laporan/Index', [
            'periode' => ['kode' => $periode, 'nama' => Siklus::namaPeriode($periode), 'bulan' => Siklus::namaBulan($periode)],
            'pilihPeriode' => $this->gudang->pilihPeriode($periode),
            'toko' => $toko,
            'sorot' => $request->integer('sorot') ?: null,
            // Kolom rak: produk yang ada di toko mana pun bulan ini, urut seperti daftar produk.
            'produk' => collect($d['produk'])->filter(fn ($p) => isset($adaProduk[$p['id']]))
                ->map(fn ($p) => ['id' => $p['id'], 'nama' => $p['nama'], 'namaPendek' => $p['namaPendek'] ?: $p['nama'], 'ikon' => $p['ikon']])
                ->values()->all(),
            'tutup' => $this->tutup($periode),
            'jadwal' => $ringkasan->jadwalLapor($periode),
        ]);
    }

    public function isi(int $toko): Response|RedirectResponse
    {
        return Inertia::render('Laporan/Isi', $this->dasar($toko));
    }

    public function simpan(Request $request, int $toko): RedirectResponse
    {
        $dariFoto = $request->input('sumber') === 'foto';
        // Form membawa bulan yang ditampilkannya. Bulan itu sudah tidak bisa dipilih: ke form bulan aktif, bukan 404.
        if ($tutup = $this->bulanTutup()) {
            return $dariFoto ? $this->fotoBulanTutup($toko, $tutup, $this->gudang->periodeAktif()) : $this->laporanBulanTutup($toko, $tutup, self::ISIAN_TIDAK_DISIMPAN);
        }
        $dasar = $this->dasar($toko);
        // Galat isian kembali ke form bulan yang ditampilkan, bukan Referer (tab lama bisa menunjuk bulan aktif yang baru).
        $ke = $dariFoto ? null : route('laporan.isi', $this->alamatFoto($toko, $dasar['periode']['kode']));
        $isi = $this->validasi($request, [
            'item' => ['required', 'array'],
            'item.*.sisa' => ['required', 'integer', 'min:0', 'max:9999'],
            'item.*.retur' => ['required', 'integer', 'min:0', 'max:9999'],
            'sumber' => ['required', 'in:form,foto'],
            'berkas' => ['nullable', 'string', 'max:255'],
        ], [
            'item.*.sisa.required' => 'Isi sisa untuk semua produk.',
            'item.*.retur.required' => 'Isi retur untuk semua produk (0 jika tidak ada).',
        ], $ke);
        // Foto dulu, baru kunci dan kelengkapan produk: halaman foto yang basi (bulan berganti, foto diganti) diberi alasan
        // yang tepat, bukan 409 atau galat produk dari bulan lain.
        $unggahan = $isi['sumber'] === 'foto' ? FotoSementara::ambil((int) auth()->id(), $toko) : null;
        if ($diganti = $this->fotoDiganti($unggahan, $isi['berkas'] ?? null, $toko, $dasar['periode']['kode'])) {
            return $diganti;
        }
        // Angka foto hanya masuk ke laporan bulan fotonya diunggah (unggahan lama tanpa bulan tidak diperiksa).
        if (isset($unggahan['periode']) && $unggahan['periode'] !== $dasar['periode']['kode']) {
            return $this->fotoBulanLain($toko, $unggahan, $dasar['periode']['kode']);
        }
        if ($dasar['terkunci']) {
            // Halaman yang terbuka sebelum tagihannya disetujui (form yang terkunci tidak punya tombol simpan).
            return $isi['sumber'] === 'foto'
                ? $this->fotoBulanTerkunci($toko, $dasar['periode']['kode'])
                : to_route('laporan.isi', $this->alamatFoto($toko, $dasar['periode']['kode']))->with('toast', self::ISIAN_TIDAK_DISIMPAN);
        }
        $item = [];
        foreach (array_column($dasar['baris'], 'produkId') as $pid) {
            if (! isset($isi['item'][$pid])) {
                return ($ke === null ? back() : redirect($ke))->withErrors(['item' => 'Isi sisa dan retur untuk semua produk.']);
            }
            $item[$pid] = $isi['item'][$pid];
        }
        $foto = $unggahan['berkas'] ?? null;
        // Barisnya sudah tidak ada, tapi halaman mengirim foto yang dipegangnya.
        if ($isi['sumber'] === 'foto' && $unggahan === null && ($isi['berkas'] ?? null) !== null) {
            $fotoLaporan = $this->fotoLaporan($toko, $dasar['periode']['kode']);
            if ($fotoLaporan !== $isi['berkas']) {
                // Unggahan kedaluwarsa, atau laporan sudah disimpan dengan foto lain: angka bacaan foto lama tidak disimpan.
                return $this->fotoTidakBerlaku($toko, $dasar['periode']['kode'], $isi['berkas']);
            }
            // Kembali (back) lalu simpan lagi: koreksi angka dengan foto yang sudah ada di laporan.
            $foto = $isi['berkas'];
        }
        // Halaman foto dari sebelum foto pindah dari sesi: angka yang sudah dicek pemilik tetap disimpan, fotonya tidak ikut.
        $tanpaFoto = $isi['sumber'] === 'foto' && $foto === null;
        // Laporan tidak boleh menunjuk foto yang sudah tidak ada (mis. berkas yang hilang dari penyimpanan).
        if ($foto !== null && ! $this->fotoMasihAda($foto)) {
            FotoSementara::lupa((int) auth()->id(), $toko);

            // Langsung ke layar unggah (halaman foto butuh data foto yang baru saja dilepas).
            return to_route('laporan.isi', ['cara' => 'foto', ...$this->alamatFoto($toko, $dasar['periode']['kode'])])
                ->with('toast', self::FOTO_HILANG);
        }
        $hasil = $this->gudang->simpanLaporan($toko, $dasar['periode']['kode'], $item, $isi['sumber'], $foto);
        // Hanya simpan dengan foto yang melepas unggahannya; simpan lewat form membiarkannya (tersapu setelah 24 jam).
        if ($foto !== null) {
            FotoSementara::lupaBila((int) auth()->id(), $toko, $foto);
        }

        $sisa = count(array_filter(app(Ringkasan::class)->toko($dasar['periode']['kode']), fn ($t) => in_array($t['status'], ['belum_lapor', 'data_kurang'], true)));
        $pesan = 'Laporan '.$dasar['toko']['nama'].' tersimpan'.($tanpaFoto ? ' tanpa foto karena fotonya sudah tidak ada' : '');
        $pesan .= match (true) {
            $hasil['rekap']['status'] === 'janggal' => '. Selisihnya janggal, tagihannya ditahan',
            $sisa > 0 => " · belum lapor tinggal {$sisa}",
            default => ' · semua toko sudah lapor',
        };

        return to_route('laporan.index', ['sorot' => $toko, ...(array) $dasar['pilihPeriode']['kueri']])->with('toast', $pesan);
    }

    public function unggah(Request $request, int $toko): RedirectResponse
    {
        if ($tutup = $this->bulanTutup()) {
            return $this->laporanBulanTutup($toko, $tutup, self::FOTO_TIDAK_DIUNGGAH);
        }
        $dasar = $this->dasar($toko);
        if ($dasar['terkunci']) {
            // Halaman yang terbuka sebelum tagihannya disetujui; spanduk terkunci di form menjelaskan alasannya.
            return to_route('laporan.isi', $this->alamatFoto($toko, $dasar['periode']['kode']))->with('toast', self::FOTO_TIDAK_DIUNGGAH);
        }
        $ke = route('laporan.isi', ['cara' => 'foto', ...$this->alamatFoto($toko, $dasar['periode']['kode'])]);
        $this->validasi($request, ['foto' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120']], [
            'foto.required' => 'Pilih foto nota atau rak dulu.',
            'foto.image' => 'Berkas ini bukan foto. Pilih JPG atau PNG.',
            'foto.mimes' => 'Pilih foto JPG atau PNG.',
            'foto.max' => 'Foto lebih dari 5 MB. Kecilkan dulu, atau foto ulang dengan resolusi lebih rendah.',
            'foto.uploaded' => 'Foto gagal diunggah. Coba lagi, atau pilih foto yang lebih kecil dari 5 MB.',
        ], $ke);
        $berkas = $request->file('foto');
        $nama = Str::uuid().'.'.$berkas->extension();
        try {
            $tersimpan = $berkas->storeAs('', $nama, self::DISK);
        } catch (FilesystemException $e) {
            report($e);
            $tersimpan = false;
        }
        if ($tersimpan === false) {
            return redirect($ke)->withErrors(['foto' => 'Foto belum bisa disimpan. Coba lagi.']);
        }
        $periode = $dasar['periode']['kode'];
        // Dibaca sekali di sini; halaman foto hanya menampilkan hasil yang tersimpan (muat ulang tidak memanggil AI lagi).
        $baca = $this->bacaFoto($dasar['baris'], (string) $berkas->getContent(), (string) $berkas->getMimeType());
        FotoSementara::simpan((int) auth()->id(), $toko, ['berkas' => $nama, 'nama' => $berkas->getClientOriginalName(), 'ulang' => 0, 'periode' => $periode, 'baca' => $baca]);

        return $this->halamanFoto($toko, $periode, $nama);
    }

    public function foto(int $toko): Response|RedirectResponse
    {
        $foto = FotoSementara::ambil((int) auth()->id(), $toko);
        $diminta = $this->berkasDiminta();
        // Alamat membawa foto yang ditampilkan, jadi muat ulang setelah foto itu disimpan atau diganti di tab lain tahu alasannya.
        if ($diminta !== null && $diminta !== ($foto['berkas'] ?? null)) {
            return $this->fotoTidakBerlaku($toko, $foto['periode'] ?? $this->gudang->periodeKonteks(), $diminta);
        }
        if (! $foto) {
            return to_route('laporan.isi', ['cara' => 'foto', ...$this->alamatFoto($toko, $this->gudang->periodeKonteks())])->with('toast', self::FOTO_HILANG);
        }
        if (isset($foto['periode']) && ! in_array($foto['periode'], $this->gudang->periodeTersedia(), true)) {
            return $this->fotoBulanTutup($toko, $foto['periode'], $this->gudang->periodeAktif());
        }
        // Alamat tanpa nama berkas (tab lama), atau tanpa bulan untuk foto bulan lalu: dilengkapi sekali.
        if ($diminta === null || (! request()->filled('periode') && isset($foto['periode']) && $foto['periode'] !== $this->gudang->periodeAktif())) {
            return $this->halamanFoto($toko, $foto['periode'] ?? $this->gudang->periodeKonteks(), $foto['berkas']);
        }
        $dasar = $this->dasar($toko);
        if ($dasar['terkunci']) {
            return $this->fotoBulanTerkunci($toko, $dasar['periode']['kode']);
        }

        return Inertia::render('Laporan/Foto', [
            ...$dasar,
            'foto' => ['url' => route('laporan.berkas', $foto['berkas']), 'berkas' => $foto['berkas'], 'nama' => $foto['nama'], 'ulang' => $foto['ulang']],
            'baca' => $foto['baca'],
        ]);
    }

    public function bacaUlang(int $toko): RedirectResponse
    {
        $foto = FotoSementara::ambil((int) auth()->id(), $toko);
        $dikirim = $this->berkasDiminta();
        if ($foto === null) {
            // Unggahannya kedaluwarsa atau sudah dipakai di tempat lain: kembali dengan alasan yang tepat, bukan 404.
            return $dikirim !== null
                ? $this->fotoTidakBerlaku($toko, $this->gudang->periodeKonteks(), $dikirim)
                : to_route('laporan.isi', ['cara' => 'foto', ...$this->alamatFoto($toko, $this->gudang->periodeKonteks())])->with('toast', self::FOTO_HILANG);
        }
        if ($diganti = $this->fotoDiganti($foto, $dikirim, $toko, $foto['periode'] ?? $this->gudang->periodeKonteks())) {
            return $diganti;
        }
        // Halaman tanpa bulan setelah bulan aktif berganti: dibaca dengan produk bulan fotonya, di halaman bulan itu.
        if (isset($foto['periode']) && $foto['periode'] !== $this->gudang->periodeKonteks()) {
            return $this->fotoBulanLain($toko, $foto, $this->gudang->periodeKonteks());
        }
        // Bulan yang sudah dikunci (disetujui di tab lain) tidak dibaca lagi: kuota AI tidak terpakai sia-sia.
        $dasar = $this->dasar($toko);
        if ($dasar['terkunci']) {
            return $this->fotoBulanTerkunci($toko, $dasar['periode']['kode']);
        }
        $baca = $this->bacaDariDisk($dasar['baris'], $foto['berkas']);
        $alamat = $this->halamanFoto($toko, $foto['periode'] ?? $this->gudang->periodeKonteks(), $foto['berkas']);
        // Baca ulang yang gagal (kuota habis, layanan AI mati) tidak membuang bacaan sebelumnya yang berhasil.
        if (isset($baca['galat']) && ($foto['baca']['baris'] ?? []) !== []) {
            // Selama AI mencoba membaca, foto ini bisa sudah diganti atau disimpan di tab atau perangkat lain.
            if ((FotoSementara::ambil((int) auth()->id(), $toko)['berkas'] ?? null) !== $foto['berkas']) {
                return $this->fotoTidakBerlaku($toko, $foto['periode'] ?? $this->gudang->periodeKonteks(), $foto['berkas']);
            }

            return $alamat->with('toast', $baca['galat'].' Bacaan sebelumnya tetap dipakai.');
        }
        if (! FotoSementara::gantiBila((int) auth()->id(), $toko, $foto['berkas'], [...$foto, 'ulang' => $foto['ulang'] + 1, 'baca' => $baca])) {
            // Selama AI membaca, toko ini diunggah ulang atau laporannya disimpan dari tab atau perangkat lain.
            return $this->fotoTidakBerlaku($toko, $foto['periode'] ?? $this->gudang->periodeKonteks(), $foto['berkas']);
        }

        return $alamat;
    }

    /**
     * Hasil baca untuk layar: {baris, detik} atau {baris: [], galat} bila AI gagal. Foto tetap tersimpan dan
     * pemilik bisa membaca ulang atau mengisi manual; galat AI tidak pernah menjadi halaman galat.
     */
    private function bacaFoto(array $barisToko, string $isi, string $mime): array
    {
        if (! $this->gudang->pakaiKuotaAi()) {
            return ['baris' => [], 'galat' => self::KUOTA_HABIS];
        }
        $produk = array_map(fn ($b) => ['id' => $b['produkId'], 'nama' => $b['nama'], 'namaPendek' => $b['namaPendek']], $barisToko);
        try {
            return app(PembacaFotoNota::class)->baca($isi, $mime, $produk);
        } catch (LlmGagal $e) {
            return ['baris' => [], 'galat' => $e->getMessage()];
        } catch (\Throwable $e) {
            report($e);

            return ['baris' => [], 'galat' => PembacaFotoNota::GAGAL_BACA];
        }
    }

    private function bacaDariDisk(array $barisToko, string $berkas): array
    {
        try {
            $disk = Storage::disk(self::DISK);

            return $this->bacaFoto($barisToko, $disk->get($berkas), $disk->mimeType($berkas) ?: 'image/jpeg');
        } catch (FilesystemException $e) {
            report($e);

            return ['baris' => [], 'galat' => 'Foto belum bisa dibuka dari penyimpanan. Coba lagi.'];
        }
    }

    /**
     * Halaman foto mengirim nama berkas yang sedang ditampilkannya. Bila baris toko itu sudah berisi foto lain (tab atau
     * perangkat lain), angka bacaan foto lama tidak disimpan atau dibaca ulang; tujuan dan alasannya dipilih fotoTidakBerlaku.
     * Tanpa nama berkas (halaman dari sebelum pemeriksaan ini) tidak diperiksa.
     */
    private function fotoDiganti(?array $unggahan, ?string $dikirim, int $toko, string $periode): ?RedirectResponse
    {
        if ($unggahan === null || $dikirim === null || $dikirim === $unggahan['berkas']) {
            return null;
        }

        return $this->fotoTidakBerlaku($toko, $periode, $dikirim);
    }

    /**
     * Foto yang dipegang halaman ($berkas) sudah tidak berlaku. Tujuan dan alasannya: unggahan pengganti yang masih tampil →
     * halaman foto; foto ini sudah tersimpan di laporan bulan mana pun → form laporan bulan itu; laporan bulan ini sudah tersimpan dengan foto
     * lain → form laporan; selain itu (unggahan sudah disapu) → layar unggah.
     */
    private function fotoTidakBerlaku(int $toko, string $periode, string $berkas): RedirectResponse
    {
        $pengganti = FotoSementara::ambil((int) auth()->id(), $toko);
        if ($pengganti !== null && $pengganti['berkas'] !== $berkas) {
            return $this->halamanFoto($toko, $pengganti['periode'] ?? $periode, $pengganti['berkas'])->with('toast', self::FOTO_DIGANTI);
        }
        // Dicari di semua bulan: bulannya bisa sudah ditutup sejak foto ini disimpan, dan alamat bulan aktif tidak membawa kueri.
        $tersimpanDi = DB::table('stock_reports')->where('user_id', auth()->id())->where('store_id', $toko)->where('foto_path', $berkas)->value('periode');
        if ($tersimpanDi !== null) {
            return to_route('laporan.isi', $this->alamatFoto($toko, $tersimpanDi))->with('toast', self::FOTO_SUDAH_DISIMPAN);
        }
        $fotoLaporan = $this->fotoLaporan($toko, $periode);
        // Laporan berfoto lain (disimpan di tempat lain, atau fotonya sudah diganti): ke form, bukan unggah ulang foto lama
        // yang bisa menimpa foto yang lebih baru. Kalimatnya benar juga bila unggahan halaman ini sudah disapu.
        if ($fotoLaporan !== null && $fotoLaporan !== $berkas) {
            return to_route('laporan.isi', $this->alamatFoto($toko, $periode))->with('toast', self::LAPORAN_SUDAH_BERFOTO);
        }

        return to_route('laporan.isi', ['cara' => 'foto', ...$this->alamatFoto($toko, $periode)])->with('toast', self::FOTO_HILANG);
    }

    /**
     * Unggahan untuk bulan lain dari bulan halaman ($bulanHalaman): bulan foto tidak ada lagi di pilihan bulan → form bulan
     * halaman; terkunci → form bulan foto; selain itu halaman foto bulan foto. Angkanya tidak disimpan di mana pun.
     */
    private function fotoBulanLain(int $toko, array $unggahan, string $bulanHalaman): RedirectResponse
    {
        $periode = $unggahan['periode'];
        if (! in_array($periode, $this->gudang->periodeTersedia(), true)) {
            return $this->fotoBulanTutup($toko, $periode, $bulanHalaman);
        }
        $status = DB::table('invoices')->where('user_id', auth()->id())->where('store_id', $toko)->where('periode', $periode)->value('status');
        if (in_array($status, Gudang::STATUS_TERKUNCI, true)) {
            return $this->fotoBulanTerkunci($toko, $periode);
        }

        return $this->halamanFoto($toko, $periode, $unggahan['berkas'])->with('toast', sprintf(self::FOTO_BULAN_LAIN, Siklus::namaBulan($periode)));
    }

    private function fotoBulanTerkunci(int $toko, string $periode): RedirectResponse
    {
        return to_route('laporan.isi', $this->alamatFoto($toko, $periode))->with('toast', sprintf(self::FOTO_BULAN_TERKUNCI, Siklus::namaBulan($periode)));
    }

    private function fotoBulanTutup(int $toko, string $periode, string $bulanHalaman): RedirectResponse
    {
        return to_route('laporan.isi', $this->alamatFoto($toko, $bulanHalaman))->with('toast', sprintf(self::FOTO_BULAN_TUTUP, Siklus::namaBulan($periode)));
    }

    /** Bulan di alamat (?periode) yang berbentuk bulan tetapi tidak ada di pilihan bulan. Bulan mustahil (2026-13) tetap 404 lewat periodeKonteks. */
    private function bulanTutup(): ?string
    {
        $minta = request()->query('periode');

        return is_string($minta) && preg_match('/^\d{4}-(0[1-9]|1[0-2])$/D', $minta) && ! in_array($minta, $this->gudang->periodeTersedia(), true) ? $minta : null;
    }

    private function laporanBulanTutup(int $toko, string $periode, string $kalimat): RedirectResponse
    {
        return to_route('laporan.isi', $this->alamatFoto($toko, $this->gudang->periodeAktif()))
            ->with('toast', sprintf(self::LAPORAN_BULAN_TUTUP, Siklus::namaBulan($periode)).' '.$kalimat);
    }

    /** Validasi isian; bila gagal dan $ke diisi, kembali ke $ke (halaman bulan yang ditampilkan) alih-alih Referer. */
    private function validasi(Request $request, array $aturan, array $pesan, ?string $ke): array
    {
        try {
            return $request->validate($aturan, $pesan);
        } catch (ValidationException $e) {
            throw $ke === null ? $e : $e->redirectTo($ke);
        }
    }

    private function fotoLaporan(int $toko, string $periode): ?string
    {
        return DB::table('stock_reports')->where('user_id', auth()->id())->where('store_id', $toko)->where('periode', $periode)->value('foto_path');
    }

    /** Halaman foto untuk unggahan $berkas; nama berkas di alamat membuat muat ulang tahu foto mana yang sedang dibuka. */
    private function halamanFoto(int $toko, string $periode, string $berkas): RedirectResponse
    {
        return to_route('laporan.foto', [...$this->alamatFoto($toko, $periode), 'berkas' => $berkas]);
    }

    /** Nama berkas yang dikirim halaman foto (badan atau alamat); hanya bentuk nama simpanan, selain itu dianggap tidak ada. */
    private function berkasDiminta(): ?string
    {
        $b = request()->input('berkas');

        return is_string($b) && preg_match('/^[A-Za-z0-9_-]+\.[A-Za-z0-9]+$/', $b) === 1 ? $b : null;
    }

    /** Parameter rute halaman foto; bulan aktif tanpa kueri. */
    private function alamatFoto(int $toko, string $periode): array
    {
        return ['toko' => $toko, ...($periode === $this->gudang->periodeAktif() ? [] : ['periode' => $periode])];
    }

    /** Foto nota hanya bisa dibuka oleh akun yang mengunggahnya (belum disimpan) atau yang laporannya menyimpannya. */
    public function berkas(string $berkas): StreamedResponse
    {
        // Hanya nama simpanan yang dibuat server untuk unggahan akun ini, bukan nama asli berkas.
        $milik = in_array($berkas, FotoSementara::berkasMilik((int) auth()->id()), true)
            || collect($this->gudang->semua()['laporan'])->contains(fn ($l) => ($l['foto'] ?? null) === $berkas);
        abort_unless($milik && Storage::disk(self::DISK)->exists($berkas), 404);

        return Storage::disk(self::DISK)->response($berkas, null, ['Cache-Control' => 'private, max-age=3600']);
    }

    /** Hanya "pasti tidak ada" yang menolak simpan; penyimpanan yang putus sebentar tidak boleh menggagalkan laporan. */
    private function fotoMasihAda(string $berkas): bool
    {
        try {
            return Storage::disk(self::DISK)->exists($berkas);
        } catch (FilesystemException $e) {
            report($e);

            return true;
        }
    }

    /** Hari terakhir periode dan sisa harinya dari hari ini; null untuk bulan yang sudah lewat (tidak ada hitung mundur). */
    private function tutup(string $periode): ?array
    {
        if ($periode < $this->gudang->bulanKalender()) {
            return null;
        }
        $akhir = Carbon::parse($periode.'-01')->endOfMonth()->startOfDay();
        $hari = (int) Carbon::parse($this->gudang->hariIni())->startOfDay()->diffInDays($akhir, false);

        return ['tanggal' => $akhir->day.' '.substr(Siklus::namaBulan($periode), 0, 3), 'hari' => max(0, $hari)];
    }

    /** Data bersama Isi manual dan Konfirmasi foto. */
    private function dasar(int $tokoId): array
    {
        $d = $this->gudang->semua();
        $toko = $d['toko'][$tokoId] ?? abort(404);
        $periode = $this->gudang->periodeKonteks();
        $r = Siklus::rekapToko($d, $tokoId, $periode);
        $tagihan = $d['tagihan'][$tokoId.'|'.$periode] ?? null;
        $lalu = $d['laporan'][$tokoId.'|'.Siklus::geser($periode, -1)] ?? null;
        $baris = [];
        foreach ($r['baris'] as $pid => $b) {
            $p = $d['produk'][$pid];
            $baris[] = [
                'produkId' => $pid,
                'nama' => $p['nama'],
                'namaPendek' => $p['namaPendek'] ?: $p['nama'],
                'ikon' => $p['ikon'],
                'harga' => $p['hargaSetor'],
                'stokAwal' => $b['stokAwal'],
                'kirim' => $b['kirim'],
                'sisa' => $b['sisa'],
                'retur' => $b['retur'],
            ];
        }
        // Toko lain yang masih perlu dilaporkan, untuk lanjut tanpa kembali ke daftar.
        $berikut = null;
        foreach (Siklus::rekap($d, $periode) as $tid => $x) {
            if ($tid !== $tokoId && in_array($x['status'], ['belum_lapor', 'data_kurang'], true)) {
                $berikut = ['id' => $tid, 'nama' => $d['toko'][$tid]['nama']];
                break;
            }
        }

        return [
            'toko' => ['id' => $tokoId, 'nama' => $toko['nama'], 'area' => $toko['area']],
            'periode' => ['kode' => $periode, 'nama' => Siklus::namaPeriode($periode), 'bulan' => Siklus::namaBulan($periode), 'lalu' => Siklus::namaBulan(Siklus::geser($periode, -1))],
            'pilihPeriode' => $this->gudang->pilihPeriode($periode),
            'status' => $r['status'],
            'baris' => $baris,
            'laporan' => $r['laporan'] ? ['sumber' => $r['laporan']['sumber'], 'dikonfirmasi' => $r['laporan']['dikonfirmasi']] : null,
            'laluDikonfirmasi' => $lalu ? Tanggal::sedang($lalu['dikonfirmasi']) : null,
            'terkunci' => in_array($tagihan['status'] ?? null, Gudang::STATUS_TERKUNCI, true),
            'statusTagihan' => $tagihan ? Gudang::NAMA_STATUS[$tagihan['status']] : null,
            'berikut' => $berikut,
            'cara' => request('cara') === 'foto' ? 'foto' : 'manual',
        ];
    }
}
