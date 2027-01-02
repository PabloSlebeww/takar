<?php

namespace App\Agent;

use App\Support\Ringkasan;
use App\Support\Rupiah;
use App\Support\Siklus;
use InvalidArgumentException;

/**
 * Tool Agen Takar: fungsi PHP murni atas data akun ($d = Gudang::semua()). Model hanya memilih tool dan
 * bulannya; semua angka dihitung di sini. Tidak ada tool yang menulis: draf tagihan ditulis AgentRunner.
 */
final class AlatAgen
{
    public const DAFTAR = ['ambil_pengiriman', 'ambil_laporan_sisa', 'hitung_rekap', 'cek_selisih', 'buat_draf_invoice', 'ajukan_persetujuan', 'hitung_rekomendasi', 'rincian_toko', 'rincian_produk', 'ringkas'];

    /** Tool yang bisa dibatasi ke sebagian toko lewat argumen toko dan kecuali. */
    private const BISA_PILIH_TOKO = ['hitung_rekap', 'cek_selisih', 'buat_draf_invoice', 'hitung_rekomendasi', 'rincian_toko', 'rincian_produk'];

    private const DESKRIPSI = [
        'ambil_pengiriman' => 'Ambil titipan yang dikirim ke toko pada satu bulan: jumlah toko, pengiriman, dan pcs.',
        'ambil_laporan_sisa' => 'Lihat toko mana yang sudah dan belum melaporkan sisa titipan pada satu bulan.',
        'hitung_rekap' => 'Hitung barang terjual dan total tagihan per toko yang datanya lengkap pada satu bulan.',
        'cek_selisih' => 'Periksa toko yang laporannya janggal (sisa + retur melebihi stok); tagihannya ditahan.',
        'buat_draf_invoice' => 'Buat draf tagihan untuk toko yang siap ditagih pada satu bulan. Tagihan yang sudah diputuskan pemilik dilewati.',
        'ajukan_persetujuan' => 'Minta pemilik memeriksa dan menyetujui draf tagihan bulan itu. Langkah terakhir tugas rekap dan tagih.',
        'hitung_rekomendasi' => 'Hitung usulan jumlah kiriman per toko untuk bulan tujuan, dari penjualan tiga bulan terakhir.',
        'rincian_toko' => 'Lihat angka per toko pada satu bulan, urut dari tagihan terbesar: terjual, sisa, retur, persen laku, total, dan status tagihan. Hasil peringkat sudah mengurutkan toko menurut jumlah terjual, persen laku, dan tagihan: pakai itu untuk pertanyaan paling laris atau paling sepi. Untuk paling banyak 3 toko, rincian per produk ikut. Pakai untuk pertanyaan tentang toko tertentu atau perbandingan antar toko.',
        'rincian_produk' => 'Lihat angka per produk pada satu bulan dari toko yang laporannya lengkap: terjual, sisa, persen laku, nilai tagihan, dan untung kotor, ditambah peringkat dan jumlah semuanya. Pakai untuk pertanyaan tentang produk atau untung.',
        'ringkas' => 'Tulis satu atau dua kalimat jawaban untuk pemilik dari hasil tool sebelumnya. Langkah terakhir untuk tugas selain rekap dan tagih.',
    ];

    /** @return list<array> format `tools` (OpenAI-compatible) */
    public static function skema(): array
    {
        return array_map(fn (string $tool) => [
            'type' => 'function',
            'function' => [
                'name' => $tool,
                'description' => self::DESKRIPSI[$tool],
                'parameters' => $tool === 'ringkas'
                    ? ['type' => 'object', 'properties' => ['kalimat' => ['type' => 'string', 'description' => 'Jawaban untuk pemilik, bahasa Indonesia sederhana. Angka hanya dari hasil tool.']], 'required' => ['kalimat']]
                    : ['type' => 'object', 'properties' => [
                        'periode' => ['type' => 'string', 'description' => 'Bulan dalam format YYYY-MM, misalnya 2026-12.'],
                        ...(in_array($tool, self::BISA_PILIH_TOKO, true) ? [
                            'toko' => ['type' => 'array', 'items' => ['type' => 'string'], 'description' => 'Nama toko yang dikerjakan. Isi hanya bila pemilik menyebut toko tertentu; kosongkan untuk semua toko.'],
                            'kecuali' => ['type' => 'array', 'items' => ['type' => 'string'], 'description' => 'Nama toko yang tidak boleh ikut, sesuai perintah pemilik.'],
                        ] : []),
                        ...($tool === 'ajukan_persetujuan' ? [
                            'tidak_dikerjakan' => ['type' => 'array', 'items' => ['type' => 'string'], 'description' => 'Pekerjaan lain di perintah pemilik yang tidak ada toolnya, disalin singkat dari perintahnya. Kosongkan bila tidak ada. Menyetujui, mengirim, dan menandai lunas tidak perlu ditulis.'],
                        ] : []),
                    ], 'required' => ['periode']],
            ],
        ], self::DAFTAR);
    }

    /**
     * @return array{judul:string, input:array, output:array, ringkas:string, berhenti:?string}
     *
     * @throws InvalidArgumentException tool tidak dikenal atau argumen salah
     * @throws AgenBerhenti nama toko di perintah tidak dikenali
     */
    public static function jalankan(string $tool, array $d, array $argumen): array
    {
        if (! in_array($tool, self::DAFTAR, true)) {
            throw new InvalidArgumentException("Tool \"{$tool}\" tidak ada.");
        }
        if ($tool === 'ringkas') {
            $kalimat = is_string($argumen['kalimat'] ?? null) ? trim($argumen['kalimat']) : '';
            if ($kalimat === '') {
                throw new InvalidArgumentException('Tool ringkas butuh kalimat.');
            }

            return self::hasil('Menulis ringkasan', ['bahasa' => 'sederhana'], ['kalimat' => $kalimat], mb_substr($kalimat, 0, 600), 'selesai');
        }
        $periode = self::periode($argumen, $tool);

        $nama = fn (int $id) => $d['toko'][$id]['nama'] ?? 'Toko #'.$id;
        $rekap = fn (string $p) => array_filter(Siklus::rekap($d, $p), fn ($r) => $r['status'] !== 'kosong');
        $cakupan = in_array($tool, self::BISA_PILIH_TOKO, true) ? self::cakupan($d, $argumen) : null;
        $pilih = fn (array $perToko) => self::dalamCakupan($perToko, $cakupan);

        $h = match ($tool) {
            'ambil_pengiriman' => self::ambilPengiriman($d, $periode, $rekap($periode)),
            'ambil_laporan_sisa' => self::ambilLaporan($rekap($periode), $nama, $periode),
            'hitung_rekap' => self::hitungRekap($pilih($rekap($periode)), $periode),
            'cek_selisih' => self::cekSelisih($pilih($rekap($periode)), $nama, $periode),
            'buat_draf_invoice' => self::ringkasDraf($d, $periode, Siklus::buatDrafTagihan($d, $periode, null, '', $cakupan['ids'] ?? null), 0, $cakupan),
            'ajukan_persetujuan' => self::ajukan($d, $periode),
            'hitung_rekomendasi' => self::rekomendasi($d, $periode, $nama, $cakupan),
            'rincian_toko' => self::rincianToko($d, $periode, $pilih($rekap($periode)), $nama),
            'rincian_produk' => self::rincianProduk($d, $periode, $pilih($rekap($periode))),
        };
        if ($cakupan !== null && $tool !== 'buat_draf_invoice') {
            $h['input'] += self::inputCakupan($d, $cakupan);
        }

        return $h;
    }

    /**
     * Toko yang dikerjakan menurut argumen toko dan kecuali. Nama yang tidak dikenali menghentikan agen: lebih baik
     * bertanya lagi daripada diam-diam menagih toko yang dikecualikan pemilik.
     *
     * @return array{ids:list<int>,hanya:list<int>,kecuali:list<int>}|null null = semua toko
     *
     * @throws InvalidArgumentException isi argumen bukan daftar nama
     * @throws AgenBerhenti nama tidak ditemukan atau cocok dengan beberapa toko
     */
    public static function cakupan(array $d, array $argumen): ?array
    {
        [$hanya, $kecuali] = array_map(function (string $kunci) use ($d, $argumen) {
            $isi = $argumen[$kunci] ?? [];
            $isi = is_string($isi) ? [$isi] : $isi;
            if (! is_array($isi) || array_filter($isi, fn ($n) => ! is_string($n))) {
                throw new InvalidArgumentException("Argumen {$kunci} harus berupa daftar nama toko.");
            }
            $isi = array_filter(array_map('trim', $isi), fn ($n) => $n !== '');

            return array_values(array_unique(array_map(fn ($n) => self::cariToko($d, $n), $isi)));
        }, ['toko', 'kecuali']);
        if ($hanya === [] && $kecuali === []) {
            return null;
        }

        return ['ids' => array_values(array_diff($hanya ?: array_keys($d['toko']), $kecuali)), 'hanya' => $hanya, 'kecuali' => $kecuali];
    }

    /** Nama persis didahulukan, lalu potongan nama yang hanya cocok dengan satu toko ("Bu Sari" untuk "Warung Bu Sari"). */
    private static function cariToko(array $d, string $nama): int
    {
        $rapi = fn (string $s) => mb_strtolower(preg_replace('/\s+/u', ' ', trim($s)) ?? $s);
        $cari = $rapi($nama);
        $semua = array_map(fn ($t) => $rapi($t['nama']), $d['toko']);
        $cocok = array_keys($semua, $cari, true) ?: array_keys(array_filter($semua, fn ($n) => str_contains($n, $cari)));
        if (count($cocok) === 1) {
            return $cocok[0];
        }
        throw new AgenBerhenti($cocok === []
            ? "Toko \"{$nama}\" tidak ditemukan. Cek nama tokonya, lalu jalankan lagi."
            : "Nama \"{$nama}\" cocok dengan ".count($cocok).' toko: '.implode(', ', array_map(fn ($id) => $d['toko'][$id]['nama'], array_slice($cocok, 0, 5))).'. Tulis nama lengkapnya, lalu jalankan lagi.');
    }

    /** Kata di nama toko yang juga wajar ada di perintah umum, jadi tidak dianggap menyebut toko. */
    private const KATA_UMUM = ['toko', 'semua', 'rekap', 'tagih', 'tagihan', 'bulan', 'dan', 'yang', 'untuk', 'dari', 'ibu', 'pak', 'bapak', 'jaya', 'baru', 'lapor', 'laporan', 'sisa', 'kirim', 'titip',
        'januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];

    /**
     * Toko yang disebut di perintah pemilik, untuk memeriksa pilihan model: nama lengkap, atau kata yang hanya dimiliki
     * satu toko ("SMPN 3", "bu sari"). `kelompok` = ada kata milik beberapa toko ("kantin") bersama kata pembatas ("kecuali").
     *
     * @return array{toko:list<int>,kelompok:bool}
     */
    public static function tokoDisebut(array $d, string $instruksi): array
    {
        $kata = fn (string $s) => preg_split('/[^\p{L}\p{N}]+/u', mb_strtolower($s), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $sisa = ' '.implode(' ', $kata($instruksi)).' ';
        $nama = array_map(fn ($t) => implode(' ', $kata($t['nama'])), $d['toko']);
        uasort($nama, fn ($a, $b) => mb_strlen($b) <=> mb_strlen($a)); // nama terpanjang dulu: "Bu Sari 2" bukan "Bu Sari"
        $disebut = [];
        foreach ($nama as $tid => $n) {
            if ($n !== '' && str_contains($sisa, ' '.$n.' ')) {
                $disebut[] = $tid;
                $sisa = str_replace(' '.$n.' ', ' | ', $sisa);
            }
        }
        $pemilik = [];
        foreach ($nama as $tid => $n) {
            foreach (array_unique(explode(' ', $n)) as $k) {
                if (mb_strlen($k) >= 3 && ! ctype_digit($k) && ! in_array($k, self::KATA_UMUM, true)) {
                    $pemilik[$k][] = $tid;
                }
            }
        }
        $isi = explode(' ', trim($sisa));
        $bersama = false;
        foreach (array_intersect_key($pemilik, array_flip($isi)) as $milik) {
            count($milik) === 1 ? $disebut[] = $milik[0] : $bersama = true;
        }
        $batas = array_intersect($isi, ['kecuali', 'kecualikan', 'jangan', 'selain', 'tanpa', 'lewati', 'hanya', 'saja', 'cuma', 'khusus']) !== [];

        return ['toko' => array_values(array_unique($disebut)), 'kelompok' => $bersama && $batas];
    }

    /** Perintah menyinggung toko ini lewat sebagian nama atau areanya ("kecuali kantin", "selain yang di Dago"). */
    public static function disinggung(array $toko, string $instruksi): bool
    {
        $kata = fn (string $s) => array_filter(preg_split('/[^\p{L}\p{N}]+/u', mb_strtolower($s), -1, PREG_SPLIT_NO_EMPTY) ?: [],
            fn ($k) => mb_strlen($k) >= 3 && ! in_array($k, self::KATA_UMUM, true));

        return array_intersect($kata($toko['nama'].' '.$toko['area']), $kata($instruksi)) !== [];
    }

    /**
     * Pisahkan bagian perintah yang mengubah data (hapus, ubah, ganti, tambah, ...) dari yang bisa dikerjakan agen.
     * "Hapus Berkah dari tagihan" berarti pengecualian, jadi tidak dipisah. Bila tidak ada bagian lain, perintah dibiarkan utuh.
     *
     * @return array{bisa:string,tidak:list<string>}
     */
    public static function pisahPerintah(string $instruksi): array
    {
        $ubah = '(?:tolong )?(?:(?:hapus|ubah|ganti|tambah|arsip|edit)(?:kan|in)?|(?:naik|turun)(?:kan|in)|tele?pon|hubungi|ingatkan)\b';
        $lain = '(?:tolong )?(?:rekap|tagih|hitung|buat|siapkan|cek|periksa|lihat|setujui|kirim|tandai|berapa|toko mana|produk apa)';
        $batas = '(?:kecuali|jangan|selain|tapi|tetapi)\b';
        $dan = '(?:(?:dan|lalu|terus|kemudian|serta|sekalian|juga|setelah itu|habis itu)\s+)';
        $potong = preg_split("/(?:\s*[,;.]\s+{$dan}*|\s+{$dan}+)(?={$ubah}|{$lain}|{$batas})|\s+(?={$batas})/iu", trim($instruksi)) ?: [$instruksi];
        $bisa = $tidak = [];
        foreach ($potong as $b) {
            preg_match("/^{$ubah}/iu", $b) === 1 && preg_match('/\\bdari (?:daftar |draf |rekap )?(?:tagihan|rekap|daftar|draf)\\b/iu', $b) !== 1
                ? $tidak[] = rtrim($b, " \t\n.,;!") : $bisa[] = $b;
        }

        return $bisa === [] || $tidak === [] ? ['bisa' => $instruksi, 'tidak' => []] : ['bisa' => implode(', ', $bisa), 'tidak' => $tidak];
    }

    /** Benar bila seluruh kalimat hanya sapaan atau menanyakan kemampuan agen, tanpa perintah lain ("halo, tagih ..." bukan sapaan). */
    public static function sapaan(string $instruksi): bool
    {
        $salam = "(?:h+a+l+o+|h+a+i+|hi|he[iy]|hello|permisi|assalamu['’]?\\s?alaikum|(?:selamat )?(?:pagi|siang|sore|malam)|apa kabar|terima kasih|makasih)";
        $sebut = '(?:agen|takar|kak|min|bot|semua(?:nya)?)';
        $tanya = '(?:(?:kamu|anda) (?:itu )?siapa|siapa (?:kamu|anda)|(?:(?:kamu|anda) )?(?:bisa|dapat) (?:bantu |membantu )?(?:apa|ngapain)(?: (?:aja|saja))?)';
        $jeda = '[\\s,.!?]';

        return preg_match("/^(?:{$salam}(?:{$jeda}+(?:{$salam}|{$sebut}))*(?:{$jeda}+{$tanya})?|{$tanya}){$jeda}*$/iu", trim($instruksi)) === 1;
    }

    /** @return list<string> pekerjaan lain yang menurut model tidak ada toolnya, paling banyak tiga */
    public static function tidakDikerjakan(array $argumen): array
    {
        $isi = is_array($argumen['tidak_dikerjakan'] ?? null) ? $argumen['tidak_dikerjakan'] : [];
        $isi = array_map(fn ($x) => is_string($x) ? mb_substr(trim($x, " \t\n.\"'"), 0, 100) : '', $isi);

        // Menyetujui, mengirim, dan melunasi sudah punya kalimat sendiri di AgentRunner.
        return array_slice(array_values(array_unique(array_filter($isi, fn ($x) => $x !== '' && preg_match('/(?:s|ny)etuju|(?:k|ng)irim|lunas/iu', $x) !== 1))), 0, 3);
    }

    private static function dalamCakupan(array $perToko, ?array $cakupan): array
    {
        return $cakupan === null ? $perToko : array_intersect_key($perToko, array_flip($cakupan['ids']));
    }

    /** Nama toko pilihan untuk jejak kerja. */
    private static function inputCakupan(array $d, array $cakupan): array
    {
        $nama = fn (array $ids) => array_map(fn ($id) => $d['toko'][$id]['nama'], $ids);

        return array_filter(['hanya' => $nama($cakupan['hanya']), 'kecuali' => $nama($cakupan['kecuali'])]);
    }

    /** @throws InvalidArgumentException periode tidak berformat YYYY-MM */
    public static function periode(array $argumen, string $tool = 'buat_draf_invoice'): string
    {
        $periode = $argumen['periode'] ?? null;
        if (! is_string($periode) || preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $periode) !== 1) {
            throw new InvalidArgumentException("Tool {$tool} butuh periode berformat YYYY-MM.");
        }

        return $periode;
    }

    private static function hasil(string $judul, array $input, array $output, string $ringkas, ?string $berhenti = null): array
    {
        return ['judul' => $judul, 'input' => $input, 'output' => $output, 'ringkas' => $ringkas, 'berhenti' => $berhenti];
    }

    private static function ambilPengiriman(array $d, string $periode, array $berisi): array
    {
        $kiriman = array_filter($d['kiriman'], fn ($k) => $k['status'] === 'dikirim' && Siklus::periode($k['tanggal']) === $periode);
        $pcs = array_sum(array_map(fn ($k) => array_sum(array_column($k['item'], 'qty')), $kiriman));

        return self::hasil('Mengambil data titipan', ['periode' => $periode], ['toko' => count($berisi), 'pengiriman' => count($kiriman), 'pcs' => $pcs],
            count($kiriman) ? count($kiriman).' pengiriman ke '.count($berisi).' toko, '.$pcs.' pcs.' : 'Tidak ada titipan '.Siklus::namaBulan($periode).'.');
    }

    private static function belum(array $berisi): array
    {
        return array_keys(array_filter($berisi, fn ($r) => in_array($r['status'], ['belum_lapor', 'data_kurang'], true)));
    }

    private static function ambilLaporan(array $berisi, callable $nama, string $periode): array
    {
        $belum = self::belum($berisi);

        return self::hasil('Membaca laporan sisa', ['periode' => $periode], ['sudahLapor' => count($berisi) - count($belum), 'belumLapor' => array_map($nama, $belum)],
            (count($berisi) - count($belum)).' toko sudah lapor'.($belum ? ', '.count($belum).' belum: '.implode(', ', array_map($nama, $belum)).'.' : '.'));
    }

    private static function hitungRekap(array $berisi, string $periode): array
    {
        $siap = array_filter($berisi, fn ($r) => $r['status'] === 'siap');
        $pcs = array_sum(array_column($siap, 'pcs'));
        $total = array_sum(array_column($siap, 'total'));

        return self::hasil('Menghitung terjual dan tagihan', ['periode' => $periode, 'rumus' => 'stok awal + kirim − sisa − retur'],
            ['tokoDihitung' => count($siap), 'terjualPcs' => $pcs, 'total' => $total],
            count($siap).' toko: '.$pcs.' pcs terjual, '.Rupiah::tulis($total).'.');
    }

    private static function cekSelisih(array $berisi, callable $nama, string $periode): array
    {
        $janggal = array_filter($berisi, fn ($r) => $r['status'] === 'janggal');

        return self::hasil('Memeriksa selisih', ['periode' => $periode],
            ['janggal' => array_values(array_map(fn ($r) => ['toko' => $nama($r['tokoId']), 'produk' => $r['selisih']['produk'], 'lapor' => $r['selisih']['lapor'], 'stok' => $r['selisih']['stok']], $janggal)), 'belumLapor' => count(self::belum($berisi))],
            $janggal ? count($janggal).' toko ditahan: '.implode(', ', array_map(fn ($r) => $nama($r['tokoId']).' ('.$r['selisih']['produk'].' produk: sisa + retur '.$r['selisih']['lapor'].', stok '.$r['selisih']['stok'].')', $janggal)).'.' : 'Tidak ada selisih janggal.');
    }

    /**
     * Langkah buat_draf_invoice dari hasil Siklus::buatDrafTagihan: pratinjau (jalankan) atau hasil tulis
     * sungguhan (Gudang::tulisDrafAgen), supaya jejak kerja memuat angka yang benar-benar ditulis.
     *
     * @param  ?array  $cakupan  hasil cakupan(); toko di luarnya dicatat di input langkah (luarPerintah) untuk halaman tugas
     * @param  int  $ditahan  tagihan yang dilewati karena pemilik memutuskannya saat agen berjalan
     */
    public static function ringkasDraf(array $d, string $periode, array $hasil, int $ditahan = 0, ?array $cakupan = null): array
    {
        $rekap = array_filter(Siklus::rekap($d, $periode), fn ($r) => $r['status'] !== 'kosong');
        $dalam = self::dalamCakupan($rekap, $cakupan);
        $siap = array_keys(array_filter($dalam, fn ($r) => $r['status'] === 'siap'));
        $dilewati = count($hasil['dilewati']) + $ditahan;

        return self::hasil('Membuat draf tagihan', ['periode' => $periode, 'toko' => $siap]
            + ($cakupan === null ? [] : self::inputCakupan($d, $cakupan) + ['luarPerintah' => array_keys(array_diff_key($rekap, $dalam))]),
            ['dibuat' => count($hasil['dibuat']), 'dilewati' => $dilewati, 'total' => array_sum(array_map(fn ($id) => $hasil['tagihan'][$id.'|'.$periode]['total'], $hasil['dibuat']))],
            count($hasil['dibuat']).' draf tagihan dibuat'.($dilewati ? ', '.$dilewati.' dilewati karena sudah diputuskan.' : '.')
            .(($cakupan['kecuali'] ?? []) ? ' Tidak ikut sesuai perintah: '.implode(', ', array_map(fn ($id) => $d['toko'][$id]['nama'], $cakupan['kecuali'])).'.' : ''));
    }

    private static function ajukan(array $d, string $periode): array
    {
        $panggil = Ringkasan::panggil($d['pengaturan'] ?? []);
        $draf = count(array_filter($d['tagihan'], fn ($t) => $t['periode'] === $periode && $t['status'] === 'draft'));

        return self::hasil('Meminta persetujuan '.$panggil, ['tagihan' => $draf], ['status' => 'menunggu persetujuan'], $draf.' tagihan menunggu keputusan '.$panggil.'.', 'menunggu');
    }

    private static function rekomendasi(array $d, string $periode, callable $nama, ?array $cakupan): array
    {
        $sumber = Siklus::geser($periode, -1);
        $dihitung = array_filter(self::dalamCakupan(Siklus::rekomendasi($d, $sumber), $cakupan), fn ($u) => $u['baris'] !== []);
        $naik = count(array_filter($dihitung, fn ($u) => $u['jan'] > $u['des'] && ! $u['berhenti']));
        $turun = count(array_filter($dihitung, fn ($u) => $u['jan'] < $u['des'] && ! $u['berhenti']));
        $berhenti = array_keys(array_filter($dihitung, fn ($u) => $u['berhenti']));

        return self::hasil('Menghitung usulan kiriman', ['dari' => $sumber, 'untuk' => $periode, 'periodeRiwayat' => 3],
            ['toko' => count($dihitung), 'naik' => $naik, 'turun' => $turun, 'berhenti' => array_map($nama, $berhenti), 'pcs' => array_sum(array_column($dihitung, 'jan'))]
                + ($cakupan === null ? [] : ['rincian' => array_values(array_map(fn ($u) => ['toko' => $nama($u['tokoId']), 'kirimLalu' => $u['des'], 'usul' => $u['jan'],
                    'produk' => array_map(fn ($b) => ['nama' => $d['produk'][$b['produkId']]['nama'] ?? 'Produk', 'usul' => $b['usul'], 'alasan' => $b['alasan']], $u['baris'])], $dihitung))]),
            count($dihitung).' toko dihitung: '.$naik.' naik, '.$turun.' turun'.($berhenti ? ', '.count($berhenti).' disarankan berhenti titip.' : '.'));
    }

    /** Angka per toko, urut dari tagihan terbesar; toko yang belum bisa dihitung di akhir tanpa angka terjual. */
    private static function rincianToko(array $d, string $periode, array $berisi, callable $nama): array
    {
        uasort($berisi, fn ($a, $b) => [$b['status'] === 'siap', $b['total'], $b['pcs']] <=> [$a['status'] === 'siap', $a['total'], $a['pcs']]);
        $perProduk = count($berisi) <= 3;
        $keterangan = ['siap' => 'sudah lapor', 'janggal' => 'ditahan karena selisih janggal', 'data_kurang' => 'laporan bulan sebelumnya belum ada'];
        $rincian = [];
        foreach ($berisi as $tid => $r) {
            $siap = $r['status'] === 'siap';
            $rincian[] = [
                'toko' => $nama($tid),
                'status' => $keterangan[$r['status']] ?? 'belum lapor',
                'stok' => $r['status'] === 'data_kurang' ? null : $r['stok'],
                'terjual' => $siap ? $r['pcs'] : null,
                'sisa' => $r['laporan'] ? array_sum(array_column($r['baris'], 'sisa')) : null,
                'retur' => $r['laporan'] ? array_sum(array_column($r['baris'], 'retur')) : null,
                'persenLaku' => $siap && $r['stok'] > 0 ? (int) round($r['pcs'] / $r['stok'] * 100) : null,
                'total' => $siap ? $r['total'] : null,
                'tagihan' => ['draft' => 'menunggu persetujuan', 'approved' => 'disetujui', 'sent' => 'terkirim, belum lunas', 'paid' => 'lunas', 'rejected' => 'ditolak'][$d['tagihan'][$tid.'|'.$periode]['status'] ?? ''] ?? 'belum dibuat',
            ] + ($perProduk ? ['produk' => array_values(array_map(fn ($b) => ['nama' => $d['produk'][$b['produkId']]['nama'] ?? 'Produk', 'terjual' => $siap ? $b['terjual'] : null, 'sisa' => $b['sisa'], 'retur' => $b['retur']], $r['baris']))] : []);
        }
        $atas = $rincian[0] ?? null;
        $angka = $atas === null || $atas['terjual'] === null ? '' : $atas['toko'].', '.$atas['terjual'].' pcs, '.Rupiah::tulis($atas['total']).'.';

        $peringkat = self::peringkatToko($rincian);

        return self::hasil('Melihat rincian toko', ['periode' => $periode], ($peringkat ? ['peringkat' => $peringkat] : []) + ['rincian' => $rincian], match (true) {
            $atas === null => 'Tidak ada titipan '.Siklus::namaBulan($periode).' di toko itu.',
            $angka === '' => count($rincian) === 1 ? $atas['toko'].' '.$atas['status'].'.' : 'Belum ada toko yang bisa dihitung.',
            count($rincian) === 1 => $angka,
            default => count($rincian).' toko. '.($peringkat ? 'Paling laris: '.substr($peringkat['terjualTerbanyak'][0], 3).'. ' : '').'Tagihan terbesar: '.$angka,
        });
    }

    /** Angka per produk, urut dari yang paling banyak terjual. Rumus untung sama dengan Beranda dan Produk; tanpa harga modal = null. */
    private static function rincianProduk(array $d, string $periode, array $berisi): array
    {
        $siap = array_filter($berisi, fn ($r) => $r['status'] === 'siap');
        $rincian = [];
        foreach ($d['produk'] as $pid => $p) {
            $baris = array_filter(array_map(fn ($r) => $r['baris'][$pid] ?? null, $siap));
            if ($baris === []) {
                continue;
            }
            $terjual = array_sum(array_column($baris, 'terjual'));
            $sisa = array_sum(array_column($baris, 'sisa'));
            $rincian[] = [
                'produk' => $p['nama'],
                'terjual' => $terjual,
                'sisa' => $sisa,
                'persenLaku' => $terjual + $sisa > 0 ? (int) round($terjual / ($terjual + $sisa) * 100) : null,
                'total' => $terjual * $p['hargaSetor'],
                'untung' => $p['hargaModal'] === null ? null : $terjual * ($p['hargaSetor'] - $p['hargaModal']),
            ];
        }
        if ($rincian === []) {
            return self::hasil('Melihat rincian produk', ['periode' => $periode], ['rincian' => []], 'Belum ada penjualan '.Siklus::namaBulan($periode).' yang bisa dihitung.');
        }
        usort($rincian, fn ($a, $b) => $b['terjual'] <=> $a['terjual']);
        $untung = array_sum(array_column($rincian, 'untung'));
        $tanpaModal = array_column(array_filter($rincian, fn ($r) => $r['untung'] === null), 'produk');
        $peringkat = self::peringkat($rincian, 'produk', [
            'terjualTerbanyak' => ['terjual', false], 'terjualTersedikit' => ['terjual', true], 'persenLakuTertinggi' => ['persenLaku', false],
            'persenLakuTerendah' => ['persenLaku', true], 'untungTerbesar' => ['untung', false],
        ]);

        return self::hasil('Melihat rincian produk', ['periode' => $periode], [
            'tokoDihitung' => count($siap),
            'terjual' => array_sum(array_column($rincian, 'terjual')),
            'total' => array_sum(array_column($rincian, 'total')),
            'untungKotor' => $untung,
            ...($tanpaModal ? ['untungBelumTermasuk' => $tanpaModal] : []),
            'peringkat' => $peringkat,
            'rincian' => $rincian,
        ], count($rincian).' produk dari '.count($siap).' toko. Paling laris: '.$rincian[0]['produk'].', '.$rincian[0]['terjual'].' pcs. Untung kotor '.Rupiah::tulis($untung).'.');
    }

    /**
     * Lima teratas per ukuran, sudah diurutkan di sini supaya model tidak mengurutkan angka sendiri. Nilai sama = nomor sama.
     *
     * @return array<string,list<string>> kosong bila kurang dari dua toko yang bisa dihitung
     */
    private static function peringkatToko(array $rincian): array
    {
        $ada = array_filter($rincian, fn ($r) => $r['terjual'] !== null);
        if (count($ada) < 2) {
            return [];
        }

        return self::peringkat($ada, 'toko', [
            'terjualTerbanyak' => ['terjual', false], 'terjualTersedikit' => ['terjual', true],
            'persenLakuTertinggi' => ['persenLaku', false], 'tagihanTerbesar' => ['total', false],
        ]);
    }

    /**
     * @param  array<string,array{0:string,1:bool}>  $ukuran  nama peringkat => [kunci angka, dari terkecil]
     * @return array<string,list<string>>
     */
    private static function peringkat(array $rincian, string $nama, array $ukuran): array
    {
        return array_map(function (array $u) use ($rincian, $nama) {
            [$kunci, $naik] = $u;
            $isi = array_values(array_filter($rincian, fn ($r) => $r[$kunci] !== null));
            usort($isi, fn ($a, $b) => $naik ? $a[$kunci] <=> $b[$kunci] : $b[$kunci] <=> $a[$kunci]);
            $nilai = array_column($isi, $kunci);
            $tulis = fn (int $n) => match ($kunci) {
                'terjual' => $n.' pcs',
                'persenLaku' => $n.'% dari stok',
                default => Rupiah::tulis($n),
            };

            return array_map(fn ($r) => (array_search($r[$kunci], $nilai, true) + 1).'. '.$r[$nama].', '.$tulis($r[$kunci]), array_slice($isi, 0, 5));
        }, $ukuran);
    }
}
