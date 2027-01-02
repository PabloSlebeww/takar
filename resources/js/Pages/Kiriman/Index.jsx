import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import Lembar, { Konfirmasi } from '@/Components/Takar/Lembar';
import SuratJalan from '@/Components/Takar/SuratJalan';
import { HitungMundur } from '@/Components/Takar/Visual';
import { KepalaHalaman, Kosong, KotakCari, Persiapan, Sorotan } from '@/Components/Takar/Halaman';
import { bulanTahun, ribuan, rupiah, singkat, tanggalPanjang, tanggalSedang, tautanLokasi } from '@/lib/format';

/** Berapa bulan yang langsung tampil; bulan lebih lama dibuka satu per satu. */
const BULAN_AWAL = 2;

/**
 * Kiriman: catatan titipan yang diantar ke toko, dikelompokkan per bulan.
 * Draf bisa diubah, dihapus, dan ditandai dikirim. Yang sudah dikirim hanya bisa dilihat, dicetak, dan disalin.
 * Draf tampil di Sorotan paling atas (yang berangkat berikutnya); tabel di bawahnya hanya riwayat yang sudah berangkat.
 */
export default function KirimanIndex({ kiriman, produk, siap, bulanIni }) {
    const { aplikasi } = usePage().props;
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

    const draf = useMemo(() => kiriman.filter((k) => k.status === 'draf').sort((a, b) => a.tanggal.localeCompare(b.tanggal)), [kiriman]);

    const grup = useMemo(() => {
        const q = cari.trim().toLowerCase();
        const cocok = kiriman.filter((k) => k.status === 'dikirim').filter((k) => !q || `${k.toko?.nama} ${k.toko?.area} ${k.kode}`.toLowerCase().includes(q));
        const g = new Map();
        cocok.forEach((k) => {
            if (!g.has(k.periode)) g.set(k.periode, []);
            g.get(k.periode).push(k);
        });
        return [...g.entries()];
    }, [kiriman, cari]);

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
            <KepalaHalaman judul="Kiriman" aksi={!belumSiap && tombolCatat} />

            {belumSiap ? (
                <Persiapan siap={siap} />
            ) : (
                <>
                    {kiriman.length > 0 && (
                        <SorotanKiriman
                            kiriman={kiriman}
                            draf={draf}
                            produkId={produkId}
                            bulanIni={bulanIni}
                            hariIni={aplikasi.hariIni.iso}
                            tahunIni={tahunIni}
                            onBuka={setLihat}
                        />
                    )}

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
                                Catat titipan yang diantar ke toko. Laporan sisa dan tagihan dihitung dari sini.
                            </Kosong>
                        ) : (
                            <>
                                <div className="tbar">
                                    <h2 className="tbar-h">Riwayat kiriman</h2>
                                    <KotakCari value={cari} onChange={setCari} placeholder="Cari toko atau nomor" />
                                </div>

                                {terlihat.length === 0 ? (
                                    <Kosong
                                        ikon={cari ? 'search' : 'motorbike'}
                                        judul={cari ? `Tidak ada kiriman “${cari}”` : 'Belum ada kiriman yang berangkat'}
                                        kecil
                                    >
                                        {cari
                                            ? 'Coba nama toko lain atau nomor surat jalan, misalnya KRM-2612.'
                                            : 'Draf di atas masuk ke sini setelah ditandai dikirim.'}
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
                    router.post(
                        route('kiriman.kirim', dipilih.id),
                        {},
                        {
                            preserveScroll: true,
                            preserveState: true,
                            onError: (e) => setGalatKirim(e.tanggal ?? 'Kiriman belum bisa ditandai dikirim.'),
                        },
                    )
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

/**
 * Sorotan Kiriman: yang berangkat berikutnya. Draf diurut dari tanggal terdekat; yang tanggalnya sudah tiba bisa langsung ditandai dikirim
 * dari surat jalannya. Tanpa draf: ringkasan bulan berjalan dan arahan ke Kiriman berikutnya.
 */
function SorotanKiriman({ kiriman, draf, produkId, bulanIni, hariIni, tahunIni, onBuka }) {
    if (draf.length === 0) {
        const ini = kiriman.filter((k) => k.periode === bulanIni);
        const nama = bulanTahun(bulanIni).split(' ')[0];
        return (
            <Sorotan
                ikon="check"
                label="Semua kiriman sudah berangkat"
                nilai={`${ini.length} kiriman`}
                ket={
                    <>
                        Ke <b>{new Set(ini.map((k) => k.toko?.id)).size} toko</b> di bulan {nama}.
                    </>
                }
            />
        );
    }
    const awal = draf[0];
    const bareng = draf.filter((k) => k.tanggal === awal.tanggal);
    const sudahTiba = awal.tanggal <= hariIni;
    // Muatan yang perlu disiapkan: gabungan isi semua draf yang berangkat di tanggal itu, terbanyak dulu.
    const muat = {};
    bareng.forEach((k) => k.item.forEach((i) => (muat[i.produkId] = (muat[i.produkId] ?? 0) + i.qty)));
    const muatan = Object.entries(muat)
        .map(([id, qty]) => ({
            id,
            qty,
            nama: produkId[id]?.nama ?? 'Produk',
            pendek: produkId[id]?.namaPendek ?? produkId[id]?.nama ?? 'Produk',
            ikon: produkId[id]?.ikon ?? 'package',
        }))
        .sort((a, b) => b.qty - a.qty);
    const pcs = bareng.reduce((a, k) => a + k.totalPcs, 0);
    const [hari, ...tgl] = tanggalPanjang(awal.tanggal).split(', ');
    return (
        <Sorotan
            ikon="motorbike"
            label={sudahTiba ? 'Sudah waktunya berangkat' : `Berangkat hari ${hari}`}
            nilai={tgl.join(' ').replace(/ \d{4}$/, '')}
            ket={
                <>
                    <b>
                        {ribuan(pcs)} pcs{bareng.length > 1 ? ` untuk ${bareng.length} toko` : ` untuk ${awal.toko?.nama}`}
                    </b>
                    . {sudahTiba ? 'Tandai dikirim saat barangnya berangkat.' : 'Masih bisa diubah.'}
                </>
            }
            rinci={
                <dl className="sorot-dl">
                    <div>
                        <dt>Nilai setor</dt>
                        <dd className="num">{rupiah(bareng.reduce((a, k) => a + k.nilai, 0))}</dd>
                    </div>
                    <div>
                        <dt>Isi</dt>
                        <dd className="num">{muatan.length} produk</dd>
                    </div>
                </dl>
            }
            aksi={
                <button type="button" className="btn ink" onClick={() => onBuka(awal.id)}>
                    <Ikon nama={sudahTiba ? 'send' : 'file-text'} />
                    {sudahTiba ? 'Periksa dan kirim' : 'Buka surat jalan'}
                </button>
            }
            visual={
                <HitungMundur
                    hariIni={hariIni}
                    tanggal={awal.tanggal}
                    muatan={muatan}
                    tujuan={bareng.map((x) => ({ id: x.id, nama: x.toko?.nama ?? 'Toko dihapus', pcs: x.totalPcs }))}
                />
            }
            judulDaftar={bareng.length === draf.length ? `Tujuan, ${draf.length} toko` : `${draf.length} draf`}
            daftar={draf.map((k) => ({
                kunci: k.id,
                ikon: 'store',
                nada: k.tanggal <= hariIni ? 'a' : undefined,
                judul: k.toko?.nama ?? 'Toko dihapus',
                ket: `${k.tanggal !== awal.tanggal ? `${tanggalSedang(k.tanggal, tahunIni)}, ` : ''}${ribuan(k.totalPcs)} pcs, ${rupiah(k.nilai)}`,
                onClick: () => onBuka(k.id),
            }))}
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
            <span className="who" role="cell">
                <button type="button" className="tr-hit" onClick={onBuka} aria-label={`Lihat surat jalan ${k.kode}, ${k.toko?.nama}`} />
                <AvatarToko status={k.status === 'draf' ? 'belum_lapor' : undefined} />
                <span className="min-w-0">
                    <b>{k.toko?.nama ?? 'Toko dihapus'}</b>
                    <small>
                        {k.kode}
                        <span className="t-hp"> · {tanggalSedang(k.tanggal, tahunIni)}</span>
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
    const baris = x
        ? x.item.map((i) => ({ produk: produkId[i.produkId] ?? { id: i.produkId, nama: 'Produk', ikon: 'package', hargaSetor: 0 }, qty: i.qty }))
        : [];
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
                        <button
                            type="button"
                            className="btn ink"
                            onClick={onKirim}
                            disabled={nanti}
                            data-tip={nanti ? 'Tanggal kirimnya belum tiba' : undefined}
                        >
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
                            {nanti
                                ? `Dijadwalkan ${tanggalSedang(x.tanggal, Number(hariIni.slice(0, 4)))}. Tandai dikirim saat barangnya berangkat.`
                                : 'Belum dihitung di tagihan sampai ditandai dikirim.'}
                        </p>
                    )}
                    <SuratJalan kode={x.kode} toko={x.toko} tanggal={x.tanggal} baris={baris} status={x.status} className="cetak" />
                    {tautanLokasi(x.toko) && (
                        <a className="btn w sj-peta" href={tautanLokasi(x.toko)} target="_blank" rel="noreferrer">
                            <Ikon nama="map-pin" />
                            Buka lokasi di Google Maps
                        </a>
                    )}
                    <p className="sj-foot">
                        Nilai setor {singkat(x.nilai)} dihitung dari harga setor saat ini.
                    </p>
                </div>
            )}
        </Lembar>
    );
}
