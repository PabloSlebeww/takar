import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import Lembar, { Konfirmasi } from '@/Components/Takar/Lembar';
import SuratJalan from '@/Components/Takar/SuratJalan';
import { KepalaHalaman, Kosong, KotakCari, Persiapan, Statistik } from '@/Components/Takar/Halaman';
import { bulanTahun, ribuan, rupiah, singkat, tanggalSedang } from '@/lib/format';

/** Berapa bulan yang langsung tampil; bulan lebih lama dibuka satu per satu. */
const BULAN_AWAL = 2;

/**
 * Kiriman (§6.5): catatan titipan yang diantar ke toko, dikelompokkan per bulan.
 * Draf bisa diubah, dihapus, dan ditandai dikirim. Yang sudah dikirim hanya bisa dilihat, dicetak, dan disalin.
 */
export default function KirimanIndex({ kiriman, produk, siap, bulanIni }) {
    const { aplikasi } = usePage().props;
    const [tab, setTab] = useState('semua');
    const [cari, setCari] = useState('');
    const [lihat, setLihat] = useState(null);
    const [bulanTampil, setBulanTampil] = useState(BULAN_AWAL);
    const [hapus, setHapus] = useState(null);
    const [galatKirim, setGalatKirim] = useState(null);

    const produkId = useMemo(() => Object.fromEntries(produk.map((p) => [p.id, p])), [produk]);
    const tahunIni = Number(aplikasi.hariIni.iso.slice(0, 4));

    // ?lihat=id sesudah menyimpan: langsung buka surat jalannya.
    useEffect(() => {
        const q = new URLSearchParams(window.location.search);
        if (q.get('lihat')) setLihat(Number(q.get('lihat')));
        if (q.size) router.replace({ url: route('kiriman.index'), preserveState: true, preserveScroll: true });
    }, [kiriman]);

    const jumlah = { semua: kiriman.length, draf: kiriman.filter((k) => k.status === 'draf').length, dikirim: kiriman.filter((k) => k.status === 'dikirim').length };

    const grup = useMemo(() => {
        const q = cari.trim().toLowerCase();
        const cocok = kiriman
            .filter((k) => tab === 'semua' || k.status === tab)
            .filter((k) => !q || `${k.toko?.nama} ${k.toko?.area} ${k.kode}`.toLowerCase().includes(q));
        const g = new Map();
        cocok.forEach((k) => {
            if (!g.has(k.periode)) g.set(k.periode, []);
            g.get(k.periode).push(k);
        });
        return [...g.entries()];
    }, [kiriman, tab, cari]);

    // Saat mencari, semua bulan ikut ditampilkan supaya hasil lama tidak tersembunyi.
    const terlihat = cari ? grup : grup.slice(0, bulanTampil);
    const sisaBulan = grup.slice(terlihat.length);
    const dipilih = kiriman.find((k) => k.id === lihat) ?? null;
    const belumSiap = siap.toko === 0 || siap.produk === 0;

    const tombolCatat = (
        <>
            <Link href={route('rekomendasi.index')} className="btn w">
                <Ikon nama="truck" />
                Kiriman berikutnya
            </Link>
            <Link href={route('kiriman.create')} className="btn ink">
                <Ikon nama="plus" />
                Catat kiriman
            </Link>
        </>
    );

    return (
        <TakarLayout halaman="kiriman" judul="Kiriman">
            <KepalaHalaman judul="Kiriman" aksi={!belumSiap && tombolCatat}>
                Titipan yang diantar ke toko. Draf masih bisa diubah sampai barangnya berangkat.
            </KepalaHalaman>

            {belumSiap ? (
                <Persiapan siap={siap} />
            ) : (
                <>
                    {kiriman.length > 0 && <StatistikKiriman kiriman={kiriman} bulanIni={bulanIni} />}

                    <section className="card tcard" aria-label="Daftar kiriman">
                        {kiriman.length === 0 ? (
                            <Kosong
                                ikon="motorbike"
                                judul="Belum ada kiriman"
                                aksi={
                                    <Link href={route('kiriman.create')} className="btn w">
                                        <Ikon nama="plus" />
                                        Catat kiriman pertama
                                    </Link>
                                }
                            >
                                Catat setiap titipan yang diantar ke toko. Jumlahnya jadi dasar hitungan laporan sisa dan tagihan.
                            </Kosong>
                        ) : (
                            <>
                                <div className="tbar">
                                    <div className="seg" role="tablist" aria-label="Status kiriman">
                                        {[
                                            ['semua', 'Semua'],
                                            ['draf', 'Draf'],
                                            ['dikirim', 'Dikirim'],
                                        ].map(([k, label]) => (
                                            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
                                                {label}
                                                <span>{jumlah[k]}</span>
                                            </button>
                                        ))}
                                    </div>
                                    <KotakCari value={cari} onChange={setCari} placeholder="Cari toko atau nomor surat jalan" />
                                </div>

                                {terlihat.length === 0 ? (
                                    <Kosong ikon={cari ? 'search' : 'motorbike'} judul={cari ? `Tidak ada kiriman “${cari}”` : tab === 'draf' ? 'Tidak ada draf' : 'Belum ada kiriman yang dikirim'} kecil>
                                        {cari ? 'Coba nama toko lain atau nomor surat jalan, misalnya KRM-2612.' : tab === 'draf' ? 'Semua kiriman sudah berangkat.' : null}
                                    </Kosong>
                                ) : (
                                    <div className="tbl tkr" role="table" aria-label="Kiriman">
                                        <div className="th" role="row">
                                            <span role="columnheader">Toko</span>
                                            <span role="columnheader" className="t-tab">
                                                Tanggal
                                            </span>
                                            <span role="columnheader" className="t-dsk">
                                                Isi
                                            </span>
                                            <span role="columnheader" className="r">
                                                Jumlah
                                            </span>
                                            <span role="columnheader" className="r">
                                                Nilai setor
                                            </span>
                                            <span role="columnheader">Status</span>
                                        </div>
                                        {terlihat.map(([periode, isi]) => (
                                            <div key={periode} role="rowgroup" className="tgr">
                                                <div className="tgh" role="row">
                                                    <span role="columnheader">
                                                        {bulanTahun(periode)}
                                                        <span>{isi.length}</span>
                                                    </span>
                                                    <small>
                                                        {ribuan(isi.reduce((a, k) => a + k.totalPcs, 0))} pcs · {rupiah(isi.reduce((a, k) => a + k.nilai, 0))}
                                                    </small>
                                                </div>
                                                {isi.map((k) => (
                                                    <BarisKiriman key={k.id} k={k} produkId={produkId} tahunIni={tahunIni} onBuka={() => setLihat(k.id)} />
                                                ))}
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {sisaBulan.length > 0 && (
                                    <button type="button" className="btn w more" onClick={() => setBulanTampil((n) => n + 1)}>
                                        Tampilkan {bulanTahun(sisaBulan[0][0])}
                                        <small>{sisaBulan[0][1].length} kiriman</small>
                                    </button>
                                )}
                            </>
                        )}
                    </section>
                </>
            )}

            <DetailKiriman
                k={dipilih}
                produkId={produkId}
                hariIni={aplikasi.hariIni.iso}
                galat={galatKirim}
                onTutup={() => {
                    setLihat(null);
                    setGalatKirim(null);
                }}
                onHapus={() => setHapus(dipilih)}
                onKirim={() =>
                    router.post(route('kiriman.kirim', dipilih.id), {}, {
                        preserveScroll: true,
                        preserveState: true,
                        onError: (e) => setGalatKirim(e.tanggal ?? 'Kiriman belum bisa ditandai dikirim.'),
                    })
                }
            />

            <Konfirmasi
                buka={hapus !== null}
                onTutup={() => setHapus(null)}
                ikon="trash-2"
                bahaya
                judul="Hapus draf kiriman ini?"
                aksi="Hapus draf"
                onAksi={() =>
                    router.delete(route('kiriman.destroy', hapus.id), {
                        preserveScroll: true,
                        onSuccess: () => {
                            setHapus(null);
                            setLihat(null);
                        },
                    })
                }
            >
                Draf ke {hapus?.toko?.nama} ({hapus?.totalPcs} pcs) dihapus. Draf belum dihitung di tagihan, jadi tidak ada angka lain yang berubah.
            </Konfirmasi>
        </TakarLayout>
    );
}

function StatistikKiriman({ kiriman, bulanIni }) {
    const ini = kiriman.filter((k) => k.periode === bulanIni && k.status === 'dikirim');
    const draf = kiriman.filter((k) => k.status === 'draf');
    const toko = new Set(ini.map((k) => k.toko?.id)).size;
    const nama = bulanTahun(bulanIni).split(' ')[0];
    const nilaiIni = ini.reduce((a, k) => a + k.nilai, 0);
    return (
        <Statistik
            item={[
                { label: `Kiriman ${nama}`, ikon: 'motorbike', nilai: ini.length, satuan: 'kiriman', ket: `ke ${toko} toko` },
                { label: `Pcs ${nama}`, ikon: 'package', nilai: ribuan(ini.reduce((a, k) => a + k.totalPcs, 0)), satuan: 'pcs', ket: `dititipkan ${nama}` },
                { label: `Nilai setor ${nama}`, ikon: 'banknote', nilai: rupiah(nilaiIni), nilaiHp: `Rp ${singkat(nilaiIni)}`, ket: 'kalau semuanya laku' },
                { label: 'Draf', ikon: 'clock', nilai: draf.length, satuan: 'draf', ket: draf.length ? 'menunggu berangkat' : 'semua sudah dikirim' },
            ]}
        />
    );
}

/** Isi kiriman: ikon produk bertumpuk + jumlah jenis. Nama lengkapnya ada di tooltip dan surat jalan. */
function IsiRingkas({ item, produkId }) {
    const urut = [...item].sort((a, b) => b.qty - a.qty);
    const ringkas = urut.map((i) => `${produkId[i.produkId]?.namaPendek ?? 'Produk'} ${i.qty}`).join(', ');
    return (
        <span className="isi" aria-label={ringkas}>
            <span className="isi-s" aria-hidden="true">
                {urut.slice(0, 4).map((i) => (
                    <span key={i.produkId} className="isi-i">
                        <Ikon nama={produkId[i.produkId]?.ikon ?? 'package'} />
                    </span>
                ))}
            </span>
            <small>{item.length} produk</small>
        </span>
    );
}

function BarisKiriman({ k, produkId, tahunIni, onBuka }) {
    return (
        <div className="tr" role="row">
            <button type="button" className="tr-hit" onClick={onBuka} aria-label={`Lihat surat jalan ${k.kode}, ${k.toko?.nama}`} />
            <span className="who" role="cell">
                <AvatarToko status={k.status === 'draf' ? 'belum_lapor' : undefined} />
                <span className="min-w-0">
                    <b>{k.toko?.nama ?? 'Toko dihapus'}</b>
                    <small>
                        {k.kode}
                        <span className="t-hp">
                            {' '}
                            · {tanggalSedang(k.tanggal, tahunIni)}
                        </span>
                    </small>
                </span>
            </span>
            <span className="t-tab" role="cell">
                {tanggalSedang(k.tanggal, tahunIni)}
            </span>
            <span className="t-dsk" role="cell">
                <IsiRingkas item={k.item} produkId={produkId} />
            </span>
            <span className="num r t-tab" role="cell">
                {ribuan(k.totalPcs)} pcs
            </span>
            <span className="r tr-v" role="cell">
                <b className="num">{rupiah(k.nilai)}</b>
                <small className="t-hp">{ribuan(k.totalPcs)} pcs</small>
            </span>
            <span role="cell" className="tr-s">
                {k.status === 'draf' ? (
                    <span className="pl out">
                        <span className="d" />
                        Draf
                    </span>
                ) : (
                    <span className="pl sent">
                        <Ikon nama="send" />
                        Dikirim
                    </span>
                )}
            </span>
        </div>
    );
}

function DetailKiriman({ k, produkId, hariIni, galat, onTutup, onHapus, onKirim }) {
    // Simpan isi terakhir supaya lembar tidak kosong selama animasi menutup.
    const [isi, setIsi] = useState(k);
    useEffect(() => {
        if (k) setIsi(k);
    }, [k]);
    const x = k ?? isi;
    const baris = x ? x.item.map((i) => ({ produk: produkId[i.produkId] ?? { id: i.produkId, nama: 'Produk', ikon: 'package', hargaSetor: 0 }, qty: i.qty })) : [];
    const nanti = x && x.tanggal > hariIni;

    return (
        <Lembar
            buka={k !== null}
            onTutup={onTutup}
            lebar={460}
            label="Surat jalan"
            judul={x?.status === 'draf' ? 'Draf kiriman' : 'Kiriman'}
            sub={x ? `${x.kode} · ${x.toko?.nama}` : ''}
            kaki={
                x?.status === 'draf' ? (
                    <>
                        <button type="button" className="btn gh" onClick={onHapus}>
                            <Ikon nama="trash-2" />
                            <span className="t-hp-hide">Hapus</span>
                        </button>
                        <span className="flex-1" />
                        <Link href={route('kiriman.edit', x.id)} className="btn w">
                            <Ikon nama="pencil" />
                            Ubah
                        </Link>
                        <button type="button" className="btn ink" onClick={onKirim} disabled={nanti} data-tip={nanti ? 'Tanggal kirimnya belum tiba' : undefined}>
                            <Ikon nama="send" />
                            Tandai dikirim
                        </button>
                    </>
                ) : (
                    x && (
                        <>
                            <Link href={route('kiriman.create', { salin: x.id })} className="btn gh">
                                <Ikon nama="copy" />
                                Salin<span className="t-xs-hide"> ke kiriman baru</span>
                            </Link>
                            <span className="flex-1" />
                            <button type="button" className="btn ink" onClick={() => window.print()}>
                                <Ikon nama="printer" />
                                Cetak
                            </button>
                        </>
                    )
                )
            }
        >
            {x && (
                <div className="sj-wrap">
                    {galat && (
                        <div className="alert" role="alert">
                            <Ikon nama="circle-alert" />
                            <div>{galat}</div>
                        </div>
                    )}
                    {x.status === 'draf' && (
                        <p className="sj-note">
                            <Ikon nama="info" />
                            {nanti ? `Dijadwalkan ${tanggalSedang(x.tanggal, Number(hariIni.slice(0, 4)))}. Tandai dikirim saat barangnya berangkat.` : 'Belum dihitung di laporan sisa dan tagihan sampai ditandai dikirim.'}
                        </p>
                    )}
                    <SuratJalan kode={x.kode} toko={x.toko} tanggal={x.tanggal} baris={baris} status={x.status} className="cetak" />
                    <p className="sj-foot">
                        Nilai setor {singkat(x.nilai)} dihitung dari harga setor saat ini. {x.status === 'dikirim' ? 'Jumlah ini dipakai untuk menghitung stok di toko.' : ''}
                    </p>
                </div>
            )}
        </Lembar>
    );
}
