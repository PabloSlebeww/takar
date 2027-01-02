import { Link, router, useForm } from '@inertiajs/react';
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import Lembar, { Konfirmasi } from '@/Components/Takar/Lembar';
import Segmented from '@/Components/Takar/Segmented';
import { GagalSimpan, Kolom, KolomLokasi, Masukan, Stepper } from '@/Components/Takar/Isian';
import { KepalaHalaman, Kosong, KotakCari, MenuBaris, SegmenMaster, Sorotan } from '@/Components/Takar/Halaman';
import { BULAN, GALAT_LOKASI, bacaLokasi, nomorWa, rapikanWa, rupiah, tanggalPendek, tautanLokasi, waValid, usePanggil, useTautanWa } from '@/lib/format';
import { useTinggiHalus } from '@/lib/halus';
import { SelLaku, TrenBesar, ketStatusLaku, nadaLaku } from '@/Components/Takar/Laku';
import { useKirimForm } from '@/lib/kirim';
import { NotaTelat } from '@/Components/Takar/Visual';
import { sebarTitik } from '@/lib/peta';
import { useTabDaftar } from '@/lib/tabDaftar';

const KOSONG = { nama: '', namaPemilik: '', tipe: 'warung', area: '', alamat: '', wa: '', lokasi: '', saldo: {} };
const adaTitik = (t) => t.lat != null && t.lng != null;
/** Alasan toko perlu perhatian, urut dari yang paling mendesak; null = lancar. Satu alasan per toko, yang paling mendesak. */
function perhatian(t, bulan) {
    if (t.diarsipkan) return null;
    if (t.bayar?.keadaan === 'telat')
        return {
            urut: 0,
            skor: -t.bayar.telatHari,
            ikon: 'hourglass',
            nada: 'w',
            teks: `Telat bayar ${t.bayar.telatHari} hari, ${rupiah(t.bayar.totalTerbuka)}`,
        };
    const st = t.statusLaporan === 'baru' ? 'kosong' : t.laku?.status;
    if (st === 'janggal') return { urut: 1, skor: 0, ikon: 'scale', nada: 'w', teks: 'Ditahan, selisih laporannya janggal' };
    if (st === 'belum_lapor' || st === 'data_kurang') return { urut: 2, skor: 0, ikon: 'scan-line', teks: `Belum lapor sisa ${bulan}` };
    if (t.laku?.persen != null && t.laku.persen < 40)
        return { urut: 3, skor: t.laku.persen, ikon: 'trending-down', nada: 'w', teks: `Sepi, laku ${t.laku.persen}%. Kiriman dikurangi` };
    return null;
}
const namaBulanKode = (p) => `${BULAN[Number(p.slice(5, 7)) - 1]} ${p.slice(0, 4)}`;

/**
 * Toko mitra. Nama, pemilik, tipe, area, alamat, nomor WhatsApp (tujuan tagihan), lokasi untuk kurir,
 * dan titipan awal (barang yang sudah ada di toko saat mulai dicatat).
 * Toko tidak dihapus: "berhenti dititipi", riwayat tagihannya tetap ada.
 */
export default function TokoIndex({ toko, bulan, periode, jumlahProduk, tipeToko, produk }) {
    const panggil = usePanggil();
    const [cari, setCari] = useState('');
    const [area, setArea] = useState(null);
    const [sorot, setSorot] = useState(null);
    const [lembar, setLembar] = useState(null);
    const [berhenti, setBerhenti] = useState(null);
    const [sibuk, setSibuk] = useState(false);

    // Dimemo: peta menerima daftar yang sama selama data toko tidak berubah (sorotan kursor tidak menghitung ulang posisi titik).
    const aktif = useMemo(() => toko.filter((t) => !t.diarsipkan), [toko]);
    const berhentiDaftar = useMemo(() => toko.filter((t) => t.diarsipkan), [toko]);
    const [tab, gantiTab, kartu] = useTabDaftar(berhentiDaftar.length);
    const daftar = tab === 'aktif' ? aktif : berhentiDaftar;

    const hasil = useMemo(() => {
        const q = cari.trim().toLowerCase();
        const angka = q.replace(/\D/g, '');
        return daftar
            .filter((t) => !area || t.area === area)
            .filter(
                (t) =>
                    !q ||
                    `${t.nama} ${t.area} ${t.alamat ?? ''}`.toLowerCase().includes(q) ||
                    (angka.length >= 3 && (t.wa.includes(angka) || nomorWa(t.wa).replace(/\D/g, '').includes(angka))),
            )
            .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
    }, [daftar, cari, area]);

    // Tab Aktif: toko yang perlu perhatian di atas (paling mendesak dulu), sisanya urut nama.
    const kelompok = useMemo(() => {
        if (tab !== 'aktif') return [[null, hasil]];
        const alasan = new Map(hasil.map((t) => [t.id, perhatian(t, bulan)]));
        const perlu = hasil
            .filter((t) => alasan.get(t.id))
            .sort((a, b) => alasan.get(a.id).urut - alasan.get(b.id).urut || alasan.get(a.id).skor - alasan.get(b.id).skor);
        const lancar = hasil.filter((t) => !alasan.get(t.id));
        return [
            ['Perlu perhatian', perlu],
            ['Lancar', lancar],
        ].filter(([, isi]) => isi.length);
    }, [hasil, tab, bulan]);

    const areaDaftar = useMemo(() => {
        const n = {};
        aktif.forEach((t) => (n[t.area] = (n[t.area] ?? 0) + 1));
        return Object.entries(n).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'id'));
    }, [aktif]);

    useEffect(() => {
        const q = new URLSearchParams(window.location.search);
        if (q.get('baru')) setLembar({ mode: 'ubah' });
        else if (q.get('lihat') && toko.some((t) => t.id === Number(q.get('lihat')))) setLembar({ id: Number(q.get('lihat')), mode: 'lihat' });
        if (q.size) router.replace({ url: route('toko.index'), preserveState: true, preserveScroll: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const pulihkan = (t) => router.post(route('toko.pulihkan', t.id), {}, { preserveScroll: true, preserveState: true });
    const buka = (t) => setLembar({ id: t.id, mode: 'lihat' });
    const ubah = (t) => setLembar({ id: t.id, mode: 'ubah' });

    return (
        <TakarLayout halaman="toko" judul="Toko">
            <KepalaHalaman
                judul="Toko"
                aksi={
                    <>
                        <SegmenMaster aktif="toko" jumlah={{ toko: aktif.length, produk: jumlahProduk }} />
                        <button type="button" className="btn ink" onClick={() => setLembar({ mode: 'ubah' })}>
                            <Ikon nama="plus" />
                            <span>
                                Tambah<span className="t-xs-hide"> toko</span>
                            </span>
                        </button>
                    </>
                }
            />

            {aktif.length > 0 && <SorotanToko aktif={aktif} bulan={bulan} onBuka={buka} />}

            {toko.length === 0 ? (
                <section className="card tcard">
                    <Kosong
                        ikon="store"
                        judul="Belum ada toko"
                        aksi={
                            <button type="button" className="btn w" onClick={() => setLembar({ mode: 'ubah' })}>
                                <Ikon nama="plus" />
                                Tambah toko pertama
                            </button>
                        }
                    >
                        Tambahkan warung, kantin, atau koperasi yang {panggil} titipi.
                    </Kosong>
                </section>
            ) : (
                <div className="tgrid">
                    <section className="card tcard" aria-label="Daftar toko" ref={kartu}>
                        <div className="tbar">
                            <Segmented
                                label="Status toko"
                                value={tab}
                                onChange={gantiTab}
                                options={[
                                    ['aktif', 'Aktif', aktif.length],
                                    ['berhenti', 'Berhenti', berhentiDaftar.length],
                                ].map(([value, nama, n]) => ({
                                    value,
                                    label: (
                                        <>
                                            {nama}
                                            <span>{n}</span>
                                        </>
                                    ),
                                }))}
                            />
                            <div className="r">
                                {area && (
                                    <button type="button" className="chip on" onClick={() => setArea(null)} aria-label={`Hapus saringan area ${area}`}>
                                        {area}
                                        <Ikon nama="x" />
                                    </button>
                                )}
                                <KotakCari value={cari} onChange={setCari} placeholder="Cari nama, area, atau nomor WA" />
                            </div>
                        </div>

                        {hasil.length === 0 ? (
                            <Kosong
                                ikon={cari || area ? 'search' : 'archive'}
                                judul={cari || area ? 'Tidak ada toko yang cocok' : tab === 'aktif' ? 'Tidak ada toko aktif' : 'Belum ada toko yang berhenti'}
                                kecil
                            >
                                {cari || area
                                    ? 'Coba kata lain, atau hapus saringan area.'
                                    : tab === 'aktif'
                                      ? 'Tambah toko baru, atau aktifkan lagi toko dari tab Berhenti.'
                                      : 'Toko yang tidak dititipi lagi pindah ke sini. Riwayat kiriman dan tagihannya tetap tersimpan.'}
                            </Kosong>
                        ) : (
                            <div className="tbl tt" role="table" aria-label="Toko">
                                <div className="th" role="row">
                                    <span role="columnheader">Toko</span>
                                    <span role="columnheader">Laku {bulan}</span>
                                    <span role="columnheader">Tagihan</span>
                                    <span role="columnheader" className="r">
                                        Kiriman terakhir
                                    </span>
                                    <span role="columnheader" className="sr-only">
                                        Pilihan
                                    </span>
                                </div>
                                {kelompok.map(([judul, isi]) => (
                                    <div key={judul ?? 'semua'} role="rowgroup" className="tgr">
                                        {judul && (
                                            <div className="tgh" role="row">
                                                <span role="columnheader">
                                                    {judul}
                                                    <span>{isi.length}</span>
                                                </span>
                                            </div>
                                        )}
                                        {isi.map((t) => (
                                            <BarisToko
                                                tipe={tipeToko[t.tipe]}
                                                key={t.id}
                                                t={t}
                                                lit={sorot === t.id}
                                                onSorot={setSorot}
                                                onBuka={() => buka(t)}
                                                onUbah={() => ubah(t)}
                                                onBerhenti={() => setBerhenti(t)}
                                                onPulihkan={() => pulihkan(t)}
                                            />
                                        ))}
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    {aktif.length > 0 && (
                        <PetaToko
                            toko={aktif}
                            area={area}
                            setArea={setArea}
                            areaDaftar={areaDaftar}
                            sorot={sorot}
                            setSorot={setSorot}
                            onBuka={buka}
                            onUbah={ubah}
                        />
                    )}
                </div>
            )}

            <DetailToko
                buka={lembar?.mode === 'lihat'}
                toko={lembar?.id ? toko.find((t) => t.id === lembar.id) : null}
                bulan={bulan}
                tipeToko={tipeToko}
                produk={produk}
                onTutup={() => setLembar(null)}
                onUbah={() => setLembar((l) => ({ ...l, mode: 'ubah' }))}
                onBerhenti={(t) => setBerhenti(t)}
                onPulihkan={pulihkan}
            />

            <FormToko
                buka={lembar?.mode === 'ubah'}
                toko={lembar?.id ? toko.find((t) => t.id === lembar.id) : null}
                areaDaftar={areaDaftar.map(([a]) => a)}
                tipeToko={tipeToko}
                produk={produk}
                bulan={bulan}
                onTutup={() => setLembar(null)}
                onBerhenti={(t) => setBerhenti(t)}
            />

            <Konfirmasi
                buka={berhenti !== null}
                onTutup={() => !sibuk && setBerhenti(null)}
                ikon="archive"
                judul={`Berhenti menitip di ${berhenti?.nama ?? ''}?`}
                aksi={sibuk ? 'Memproses…' : 'Berhenti titip'}
                sibuk={sibuk}
                onAksi={() =>
                    router.post(
                        route('toko.arsip', berhenti.id),
                        {},
                        {
                            preserveScroll: true,
                            preserveState: true,
                            onStart: () => setSibuk(true),
                            onFinish: () => setSibuk(false),
                            onSuccess: () => {
                                setBerhenti(null);
                                setLembar(null);
                            },
                        },
                    )
                }
            >
                Toko ini tidak muncul lagi di kiriman dan laporan sisa bulan berikutnya. Tagihan yang masih terbuka dan riwayatnya tetap tersimpan, dan toko
                bisa diaktifkan lagi.
            </Konfirmasi>
        </TakarLayout>
    );
}

/**
 * Sorotan Toko: uang yang tertahan di toko yang telat bayar (paling lama dulu), lalu toko lain yang perlu perhatian.
 * Toko yang sama tidak disebut dua kali: yang telat ada di kartu utama, sisanya di daftar.
 */
function SorotanToko({ aktif, bulan, onBuka }) {
    const telat = aktif.filter((t) => t.bayar?.keadaan === 'telat').sort((a, b) => b.bayar.telatHari - a.bayar.telatHari);
    const lain = aktif
        .map((t) => ({ t, a: perhatian(t, bulan) }))
        .filter(({ a }) => a && a.urut > 0)
        .sort((x, y) => x.a.urut - y.a.urut || x.a.skor - y.a.skor || x.t.nama.localeCompare(y.t.nama, 'id'))
        .slice(0, 4);
    const daftar = lain.map(({ t, a }) => ({ kunci: t.id, ikon: a.ikon, nada: a.nada, judul: t.nama, ket: a.teks, onClick: () => onBuka(t) }));
    return telat.length ? (
        <Sorotan
            ikon="hourglass"
            nada="w"
            label="Telat dibayar"
            nilai={rupiah(telat.reduce((a, t) => a + t.bayar.totalTerbuka, 0))}
            ket={
                <>
                    Dari <b>{telat.length} toko</b> yang lewat jatuh tempo.
                </>
            }
            rinci={<LamaTelat telat={telat} />}
            aksi={
                <Link className="btn ink" href={route('tagihan.index')}>
                    <Ikon nama="message-circle" />
                    Tagih ulang
                </Link>
            }
            visual={<NotaTelat telat={telat} />}
            judulDaftar="Perlu perhatian juga"
            daftar={daftar}
        />
    ) : (
        <Sorotan
            ikon="check"
            label="Tagihan toko"
            nilai="Tidak ada yang telat"
            ket="Semua yang jatuh tempo sudah dibayar."
            visual={<NotaTelat telat={[]} />}
            judulDaftar="Perlu perhatian"
            daftar={daftar}
        />
    );
}

/** Uang telat dibagi dua menurut lamanya, yang paling lama dulu. Satu toko masuk ke kelompok tagihannya yang paling lama telat. */
function LamaTelat({ telat }) {
    const kelompok = [
        ['lama', 'Telat lebih dari 7 hari', telat.filter((t) => t.bayar.telatHari > 7)],
        ['baru', 'Telat 1–7 hari', telat.filter((t) => t.bayar.telatHari <= 7)],
    ].map(([kunci, label, isi]) => ({ kunci, label, jumlah: isi.length, total: isi.reduce((a, t) => a + t.bayar.totalTerbuka, 0) }));
    return (
        <>
            <span className="lt-b" aria-hidden="true">
                {kelompok.map((k) => k.total > 0 && <i key={k.kunci} data-k={k.kunci} style={{ flexGrow: k.total }} />)}
            </span>
            <ul className="lt-l">
                {kelompok.map((k) => (
                    <li key={k.kunci} className={k.jumlah ? undefined : 'nol'}>
                        <i data-k={k.kunci} aria-hidden="true" />
                        <span>
                            {k.label}
                            {k.jumlah > 0 && <small>{k.jumlah} toko</small>}
                        </span>
                        {k.jumlah ? <b className="num">{rupiah(k.total)}</b> : <b>Tidak ada</b>}
                    </li>
                ))}
            </ul>
        </>
    );
}

/** Chip keadaan bayar toko: telat menang atas menunggu; toko yang belum pernah ditagih tidak disebut lunas. */
function ChipBayar({ b }) {
    if (!b?.keadaan) return <span className="pl none">Belum ditagih</span>;
    if (b.keadaan === 'telat')
        return (
            <span className="pl bad">
                <span className="d" />
                Telat {b.telatHari} hari
            </span>
        );
    if (b.keadaan === 'tunggu') return <span className="pl up">{b.sisaHari > 0 ? `Jatuh tempo ${b.sisaHari} hari lagi` : 'Jatuh tempo hari ini'}</span>;
    return (
        <span className="byr-ok">
            <Ikon nama="check" />
            Lunas
        </span>
    );
}

function BarisToko({ t, tipe, lit, onSorot, onBuka, onUbah, onBerhenti, onPulihkan }) {
    const tautanWa = useTautanWa();
    return (
        <div className={`tr ${t.diarsipkan ? 'off' : ''} ${lit ? 'lit' : ''}`} role="row" onMouseEnter={() => onSorot(t.id)} onMouseLeave={() => onSorot(null)}>
            <span className="who" role="cell">
                <button
                    type="button"
                    className="tr-hit"
                    onClick={onBuka}
                    aria-label={`Lihat ${t.nama}`}
                    onFocus={() => onSorot(t.id)}
                    onBlur={() => onSorot(null)}
                />
                <AvatarToko status={t.statusLaporan === 'baru' ? 'belum_lapor' : undefined} />
                <span className="min-w-0">
                    <b>{t.nama}</b>
                    <small>
                        <span className="t-tab">
                            {tipe ? `${tipe} · ` : ''}
                            {t.area} · {t.alamat ?? 'Alamat belum diisi'}
                        </span>
                        <span className="t-hp">
                            {/* HP: telat bayar didahulukan, baru persen laku; yang terpotong di layar sempit adalah lakunya. */}
                            {t.bayar?.keadaan === 'telat' && <span className="lak-w">Telat {t.bayar.telatHari} hari · </span>}
                            {t.laku?.persen != null ? (
                                <span className={`lak-p ${nadaLaku(t.laku.persen)}`}>{t.laku.persen}% laku</span>
                            ) : (
                                ketStatusLaku(t.laku?.status)
                            )}
                        </span>
                        {!tautanLokasi(t) && (
                            <span className="nopin" data-tip="Belum ada lokasi">
                                <Ikon nama="map-pin-off" />
                            </span>
                        )}
                    </small>
                </span>
            </span>
            <span className="t-tab" role="cell">
                <SelLaku laku={t.laku} status={t.statusLaporan === 'baru' ? 'kosong' : t.laku?.status} />
            </span>
            <span className="t-tab" role="cell">
                <ChipBayar b={t.bayar} />
            </span>
            <span className="r t-tab" role="cell">
                {t.kirimanTerakhir ? (
                    <>
                        <b className="num">{tanggalPendek(t.kirimanTerakhir.tanggal)}</b>
                        <small className="block">{t.kirimanTerakhir.pcs} pcs</small>
                    </>
                ) : (
                    <small>Belum pernah</small>
                )}
            </span>
            <span className="tr-m" role="cell">
                <MenuBaris
                    label={`Pilihan untuk ${t.nama}`}
                    item={
                        t.diarsipkan
                            ? [{ ikon: 'archive-restore', label: 'Aktifkan lagi', onClick: onPulihkan }]
                            : [
                                  { ikon: 'store', label: 'Lihat rincian toko', onClick: onBuka },
                                  { ikon: 'pencil', label: 'Ubah toko', onClick: onUbah },
                                  {
                                      ikon: 'message-circle',
                                      label: 'Buka WhatsApp',
                                      onClick: () => window.open(tautanWa(t.wa), '_blank', 'noreferrer'),
                                  },
                                  { ikon: 'motorbike', label: 'Catat kiriman', onClick: () => router.visit(route('kiriman.create', { toko: t.id })) },
                                  { ikon: 'archive', label: 'Berhenti titip', onClick: onBerhenti },
                              ]
                    }
                />
            </span>
        </div>
    );
}

/**
 * Peta toko: titik di posisi sebenarnya (dari koordinat), tanpa ubin peta.
 * Cukup untuk melihat sebaran dan merencanakan rute kurir; area di bawahnya sekaligus saringan tabel.
 */
function PetaToko({ toko, area, setArea, areaDaftar, sorot, setSorot, onBuka, onUbah }) {
    const kotak = useRef(null);
    const [rasio, setRasio] = useState(1.3);
    useLayoutEffect(() => {
        const ro = new ResizeObserver(([e]) => e.contentRect.height && setRasio(e.contentRect.width / e.contentRect.height));
        ro.observe(kotak.current);
        return () => ro.disconnect();
    }, []);

    const [semuaTanpa, setSemuaTanpa] = useState(false);
    const daftarTanpa = useTinggiHalus(semuaTanpa);
    const bertitik = useMemo(() => toko.filter(adaTitik), [toko]);
    const tanpa = useMemo(() => toko.filter((t) => !tautanLokasi(t)), [toko]);

    // Proyeksi sederhana: bujur dikali cos(lintang) supaya jarak timur-barat tidak melebar; batas dilebarkan mengikuti rasio kotak.
    const posisi = useMemo(() => {
        if (!bertitik.length) return {};
        const k = Math.cos((bertitik.reduce((a, t) => a + t.lat, 0) / bertitik.length) * (Math.PI / 180));
        const xs = bertitik.map((t) => t.lng * k);
        const ys = bertitik.map((t) => t.lat);
        let [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        let w = Math.max(x1 - x0, 0.01);
        let h = Math.max(y1 - y0, 0.01);
        if (w / h > rasio) h = w / rasio;
        else w = h * rasio;
        const cx = (x0 + x1) / 2;
        const cy = (y0 + y1) / 2;
        // Toko beralamat sama atau bertetangga dipisah sedikit supaya semua titik bisa diklik.
        return sebarTitik(
            bertitik.map((t) => ({ id: t.id, x: 50 + ((t.lng * k - cx) / w) * 84, y: 50 - ((t.lat - cy) / h) * 80 })),
            rasio,
        );
    }, [bertitik, rasio]);

    return (
        <aside className="card peta" aria-label="Peta toko">
            <div className="ch">
                <div>
                    <h2>Sebaran toko</h2>
                    <small>
                        {bertitik.length} dari {toko.length} toko tampil di peta
                    </small>
                </div>
            </div>
            <div className="pt-box" ref={kotak}>
                <span className="pt-u" aria-hidden="true">
                    U
                </span>
                {bertitik.map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        className={`pt-d ${area && t.area !== area ? 'dim' : ''} ${sorot === t.id ? 'lit' : ''} ${area === t.area ? 'on' : ''}`}
                        style={{ left: `${posisi[t.id]?.x}%`, top: `${posisi[t.id]?.y}%` }}
                        aria-label={`${t.nama}, ${t.area}`}
                        data-tip={`${t.nama} · ${t.area}`}
                        onMouseEnter={() => setSorot(t.id)}
                        onMouseLeave={() => setSorot(null)}
                        onClick={() => onBuka(t)}
                    />
                ))}
            </div>
            {tanpa.length > 0 && (
                <div className="pt-no">
                    <Ikon nama="map-pin-off" />
                    <p ref={daftarTanpa}>
                        <b>Belum ada lokasi:</b>{' '}
                        {(semuaTanpa ? tanpa : tanpa.slice(0, 3)).map((t, i, l) => (
                            <Fragment key={t.id}>
                                {/* Koma menempel pada nama, tidak pernah terlempar ke awal baris. */}
                                <span className="pt-nm">
                                    <button type="button" className="lnk" onClick={() => onUbah(t)} aria-label={`Isi lokasi ${t.nama}`}>
                                        {t.nama}
                                    </button>
                                    {i < l.length - 1 ? ',' : ''}
                                </span>{' '}
                            </Fragment>
                        ))}
                        {tanpa.length > 3 && (
                            <button type="button" className="lnk sm" onClick={() => setSemuaTanpa((x) => !x)} aria-expanded={semuaTanpa}>
                                {semuaTanpa ? 'Ringkas' : `+${tanpa.length - 3} lainnya`}
                            </button>
                        )}
                    </p>
                </div>
            )}
            <div className="pt-ar" role="group" aria-label="Saring menurut area">
                {areaDaftar.map(([a, n]) => (
                    <button key={a} type="button" className="chip" aria-pressed={area === a} onClick={() => setArea(area === a ? null : a)}>
                        {a}
                        <span>{n}</span>
                    </button>
                ))}
            </div>
        </aside>
    );
}

const KET_TAGIHAN = {
    draf: ['Draf', 'gr'],
    siap: ['Disetujui', 'gr'],
    tunggu: ['Menunggu', 'up'],
    telat: ['Telat', 'bad'],
    lunas: ['Lunas', 'ok'],
    tolak: ['Ditolak', 'rej'],
};

/**
 * Lembar rincian toko: kontak, laku tiga bulan, tagihan dan kiriman terakhir.
 * Satu tempat untuk menjawab "toko ini laris? masih punya utang?" sebelum menelepon atau mengirim.
 */
/** Sama dengan ambang Siklus::usulan (di bawah 40% dikurangi, di atas 85% ditambah), dari angka sebelum dibulatkan. */
function usulan(b) {
    const r = b.stok ? b.terjual / b.stok : 0;
    if (r < 0.4) return ' Usulan kiriman bulan depan dikurangi 20%.';
    if (r > 0.85) return ' Usulan kiriman bulan depan ditambah 20%.';
    return '';
}

function DetailToko({ buka, toko, bulan, tipeToko, produk, onTutup, onUbah, onBerhenti, onPulihkan }) {
    const tautanWa = useTautanWa();
    const terakhir = useRef(null);
    if (toko) terakhir.current = toko;
    const t = toko ?? terakhir.current;
    if (!t) return null;

    const l = t.laku;
    const b = t.bayar;
    const akhir = l?.bulan.at(-1);
    const [y, m] = (t.bergabung ?? '').split('-').map(Number);

    return (
        <Lembar
            buka={buka}
            onTutup={onTutup}
            lebar={520}
            label={`Rincian ${t.nama}`}
            judul={t.nama}
            sub={`${tipeToko[t.tipe] ?? 'Toko'} di ${t.area}${m ? ` · bergabung ${BULAN[m - 1]} ${y}` : ''}${t.diarsipkan ? ' · berhenti dititipi' : ''}`}
            kepala={<AvatarToko className="lg" status={b?.keadaan === 'telat' || l?.status === 'janggal' ? 'janggal' : undefined} />}
            kaki={
                t.diarsipkan ? (
                    <>
                        <span className="flex-1" />
                        <button type="button" className="btn ink" onClick={() => onPulihkan(t)}>
                            <Ikon nama="archive-restore" />
                            Aktifkan lagi
                        </button>
                    </>
                ) : (
                    <>
                        <button type="button" className="btn gh" onClick={() => onBerhenti(t)}>
                            <Ikon nama="archive" />
                            <span className="t-hp-hide">Berhenti titip</span>
                        </button>
                        <span className="flex-1" />
                        <Link href={route('kiriman.create', { toko: t.id })} className="btn w">
                            <Ikon nama="motorbike" />
                            <span className="t-hp-hide">Catat kiriman</span>
                        </Link>
                        <button type="button" className="btn ink" onClick={onUbah}>
                            <Ikon nama="pencil" />
                            Ubah toko
                        </button>
                    </>
                )
            }
        >
            <div className="dt-c">
                <a className="dt-wa" href={tautanWa(t.wa)} target="_blank" rel="noreferrer">
                    <span className="tile" aria-hidden="true">
                        <Ikon nama="message-circle" />
                    </span>
                    <span className="min-w-0">
                        <b>{t.namaPemilik ?? 'Pemilik belum diisi'}</b>
                        <small className="num">{nomorWa(t.wa)}</small>
                    </span>
                    <Ikon nama="external-link" className="dt-x" aria-hidden="true" />
                </a>
                <div className="dt-al">
                    <span className="tile" aria-hidden="true">
                        <Ikon nama={tautanLokasi(t) ? 'map-pin' : 'map-pin-off'} />
                    </span>
                    <span className="min-w-0">
                        <b>{t.alamat ?? 'Alamat belum diisi'}</b>
                        {tautanLokasi(t) ? (
                            <a className="lnk sm" href={tautanLokasi(t)} target="_blank" rel="noreferrer">
                                Buka di Google Maps
                            </a>
                        ) : (
                            <button type="button" className="lnk sm" onClick={onUbah}>
                                Isi lokasi
                            </button>
                        )}
                    </span>
                </div>
            </div>

            {b?.keadaan === 'telat' && (
                <div className="alert dt-a">
                    <Ikon nama="triangle-alert" />
                    <div>
                        <b>
                            {rupiah(b.totalTerbuka)} belum dibayar, telat {b.telatHari} hari
                        </b>
                        Ingatkan lewat WhatsApp dari halaman Tagihan.
                    </div>
                    <Link href={route('tagihan.index', { periode: b.riwayat.find((r) => r.keadaan === 'telat')?.periode, toko: t.id })} className="btn w sm">
                        Buka tagihan
                    </Link>
                </div>
            )}

            <section className="dt-s" aria-labelledby="dtt-tren">
                <h3 id="dtt-tren">Laku tiga bulan terakhir</h3>
                {l && l.bulan.some((x) => x.persen != null) ? (
                    <TrenBesar
                        bulan={l.bulan}
                        ket={
                            akhir?.persen != null
                                ? `${bulan}: ${akhir.terjual} dari ${akhir.stok} pcs terjual.${t.diarsipkan ? '' : usulan(akhir)}`
                                : `${bulan}: ${ketStatusLaku(l.status).toLowerCase()}, belum dihitung.`
                        }
                    />
                ) : (
                    <p className="dt-k">Belum ada laporan sisa dari toko ini.</p>
                )}
            </section>

            <section className="dt-s" aria-labelledby="dtt-tagihan">
                <h3 id="dtt-tagihan">Tagihan terakhir</h3>
                {b?.riwayat?.length ? (
                    <ul className="dt-r">
                        {b.riwayat.map((r) => {
                            const [label, nada] = KET_TAGIHAN[r.keadaan] ?? [r.keadaan, 'gr'];
                            return (
                                <li key={r.periode}>
                                    <Link href={route('tagihan.index', { periode: r.periode, toko: t.id })} className="dt-ri">
                                        <span className="min-w-0">
                                            <b>{r.bulan}</b>
                                            {r.kode && <small>{r.kode}</small>}
                                        </span>
                                        <b className="num">{rupiah(r.total)}</b>
                                        <span className={`pl ${nada}`}>
                                            {label}
                                            {r.keadaan === 'telat' ? ` ${r.telatHari} hari` : ''}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <p className="dt-k">Belum pernah ditagih.</p>
                )}
            </section>

            <section className="dt-s" aria-labelledby="dtt-kirim">
                <h3 id="dtt-kirim">Kiriman terakhir</h3>
                {t.kirimanDaftar?.length ? (
                    <ul className="dt-r">
                        {t.kirimanDaftar.map((k) => (
                            <li key={k.id}>
                                <Link href={route('kiriman.index', { lihat: k.id })} className="dt-ri">
                                    <span className="min-w-0">
                                        <b>{tanggalPendek(k.tanggal)}</b>
                                        <small>{k.kode}</small>
                                    </span>
                                    <b className="num">{k.pcs} pcs</b>
                                    <span className={`pl ${k.status === 'draf' ? 'none' : 'gr'}`}>{k.status === 'draf' ? 'Draf' : 'Dikirim'}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="dt-k">Belum pernah dikirimi.</p>
                )}
                {t.saldoAwal && (
                    <p className="dt-k">
                        <Ikon nama="package" />
                        <span>
                            Titipan awal saat mulai dicatat ({namaBulanKode(t.saldoAwal.periode)}):{' '}
                            {Object.entries(t.saldoAwal.item)
                                .map(([pid, q]) => `${produk.find((p) => p.id === Number(pid))?.namaPendek ?? 'Produk'} ${q}`)
                                .join(', ')}{' '}
                            pcs.
                        </span>
                    </p>
                )}
            </section>
        </Lembar>
    );
}

function FormToko({ buka, toko, areaDaftar, tipeToko, produk, bulan, onTutup, onBerhenti }) {
    const tautanWa = useTautanWa();
    const panggil = usePanggil();
    const form = useForm(KOSONG);
    const [kirim, gagal, hapusGagal] = useKirimForm();
    const [tanya, setTanya] = useState(false);
    const [galatLokasi, setGalatLokasi] = useState(null);

    useEffect(() => {
        if (!buka) return;
        const awal = toko
            ? {
                  nama: toko.nama,
                  namaPemilik: toko.namaPemilik ?? '',
                  tipe: toko.tipe ?? 'warung',
                  area: toko.area,
                  alamat: toko.alamat ?? '',
                  wa: nomorWa(toko.wa).replace(/-/g, ' '),
                  lokasi: adaTitik(toko) ? `${toko.lat}, ${toko.lng}` : (toko.tautanMaps ?? ''),
                  saldo: { ...(toko.saldoAwal?.item ?? {}) },
              }
            : KOSONG;
        form.setDefaults(awal);
        form.setData(awal);
        form.clearErrors();
        setGalatLokasi(null);
        hapusGagal();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [buka, toko?.id]);

    const tutup = useCallback(() => (form.isDirty ? setTanya(true) : onTutup()), [form.isDirty, onTutup]);

    const d = form.data;
    const e = form.errors;
    // Ubah isian sekaligus hapus galat kolom itu: pesan merah hilang begitu pemilik memperbaikinya.
    const isi = (k, v) => {
        form.setData(k, v);
        if (form.errors[k]) form.clearErrors(k);
    };
    const lokasi = bacaLokasi(d.lokasi);
    const wa = rapikanWa(d.wa);
    const bisaSaldo = !toko || toko.bisaSaldoAwal;
    const totalSaldo = Object.values(d.saldo).reduce((a, q) => a + (Number(q) || 0), 0);
    const saranArea = areaDaftar.filter((a) => a !== d.area && (!d.area || a.toLowerCase().includes(d.area.toLowerCase()))).slice(0, 6);

    const simpan = () => {
        if (!lokasi) {
            setGalatLokasi(GALAT_LOKASI);
            return;
        }
        setGalatLokasi(null);
        form.transform((x) => ({
            nama: x.nama,
            namaPemilik: x.namaPemilik,
            tipe: x.tipe,
            area: x.area,
            alamat: x.alamat,
            wa: x.wa,
            ...lokasi,
            // Titipan awal hanya dikirim selama masih boleh diubah; server tetap memeriksa ulang.
            ...(bisaSaldo ? { saldoAwal: x.saldo } : {}),
        }));
        kirim(form, toko ? 'put' : 'post', toko ? route('toko.update', toko.id) : route('toko.store'), { onSuccess: () => onTutup() });
    };

    return (
        <>
            <Lembar
                buka={buka}
                onTutup={tutup}
                onSubmit={simpan}
                label={toko ? `Ubah ${toko.nama}` : 'Tambah toko'}
                judul={toko ? 'Ubah toko' : 'Tambah toko'}
                sub={toko?.nama}
                kepala={<AvatarToko className="lg" />}
                kaki={
                    <>
                        {toko && !toko.diarsipkan && (
                            <button type="button" className="btn gh" onClick={() => onBerhenti(toko)}>
                                <Ikon nama="archive" />
                                <span className="t-hp-hide">Berhenti titip</span>
                            </button>
                        )}
                        <span className="flex-1" />
                        <button type="button" className="btn w" onClick={tutup}>
                            Batal
                        </button>
                        <button type="submit" className="btn ink" disabled={form.processing}>
                            {form.processing ? 'Menyimpan…' : 'Simpan toko'}
                        </button>
                    </>
                }
            >
                <div className="fgrid">
                    <Kolom label="Nama toko" galat={e.nama} >
                        {(a) => (
                            <Masukan
                                {...a}
                                value={d.nama}
                                onChange={(x) => isi('nama', x.target.value)}
                                maxLength={60}
                                placeholder="Warung Bu Sari"
                                data-autofocus
                            />
                        )}
                    </Kolom>
                    <Kolom label="Nama pemilik" opsional galat={e.namaPemilik} petunjuk="Untuk menyapa di pesan WhatsApp.">
                        {(a) => (
                            <Masukan
                                {...a}
                                value={d.namaPemilik}
                                onChange={(x) => isi('namaPemilik', x.target.value)}
                                maxLength={40}
                                placeholder="Bu Sari"
                                autoComplete="off"
                            />
                        )}
                    </Kolom>
                    <fieldset className="fl">
                        <legend className="fl-l">Tipe toko</legend>
                        <div className="chips" role="radiogroup" aria-label="Tipe toko">
                            {Object.entries(tipeToko).map(([k, label]) => (
                                <button
                                    key={k}
                                    type="button"
                                    role="radio"
                                    aria-checked={d.tipe === k}
                                    aria-pressed={d.tipe === k}
                                    className="chip"
                                    onClick={() => isi('tipe', k)}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        {e.tipe && (
                            <p className="fe" role="alert">
                                {e.tipe}
                            </p>
                        )}
                    </fieldset>
                    <Kolom label="Area" galat={e.area} petunjuk={saranArea.length ? null : 'Kecamatan atau kawasan.'}>
                        {(a) => (
                            <>
                                <Masukan {...a} value={d.area} onChange={(x) => isi('area', x.target.value)} maxLength={40} placeholder="Dago" />
                                {saranArea.length > 0 && (
                                    <div className="chips" role="group" aria-label="Area yang sudah ada">
                                        {saranArea.map((s) => (
                                            <button key={s} type="button" className="chip sm" onClick={() => isi('area', s)}>
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </Kolom>
                    <Kolom label="Alamat" galat={e.alamat}>
                        {(a) => (
                            <div className="in ta">
                                <textarea
                                    {...a}
                                    rows={2}
                                    value={d.alamat}
                                    onChange={(x) => isi('alamat', x.target.value)}
                                    maxLength={160}
                                    placeholder="Jl. Dago Barat No. 7"
                                />
                            </div>
                        )}
                    </Kolom>
                    <Kolom
                        label="Nomor WhatsApp"
                        galat={e.wa}
                        petunjuk={
                            waValid(wa) ? (
                                <span className="wa-ok">
                                    <Ikon nama="check" />
                                    Tagihan dikirim ke +{wa.slice(0, 2)} {nomorWa(wa).slice(1)}.{' '}
                                    <a href={tautanWa(wa)} target="_blank" rel="noreferrer" className="lnk">
                                        Coba buka chat
                                    </a>
                                </span>
                            ) : (
                                'Tagihan dikirim ke nomor ini.'
                            )
                        }
                    >
                        {(a) => (
                            <Masukan
                                {...a}
                                type="tel"
                                inputMode="tel"
                                value={d.wa}
                                onChange={(x) => isi('wa', x.target.value)}
                                maxLength={20}
                                placeholder="0812 3456 7890"
                            />
                        )}
                    </Kolom>
                    <KolomLokasi
                        value={d.lokasi}
                        galat={galatLokasi ?? e.lat ?? e.lng ?? e.tautanMaps}
                        onChange={(v) => {
                            isi('lokasi', v);
                            setGalatLokasi(null);
                            form.clearErrors('lat', 'lng', 'tautanMaps');
                        }}
                    />

                    {bisaSaldo ? (
                        <fieldset className="fl sa">
                            <legend className="fl-l">
                                Titipan yang sudah ada di toko <span className="fl-o">Opsional</span>
                            </legend>
                            <p className="fh">
                                Jadi stok awal {bulan}. Terkunci setelah laporan sisa pertama.
                            </p>
                            <ul className="sa-l">
                                {produk.map((p) => (
                                    <li key={p.id}>
                                        <span className="tile pt sm" aria-hidden="true">
                                            <Ikon nama={p.ikon} />
                                        </span>
                                        <span className="sa-n">{p.nama}</span>
                                        <Stepper
                                            kecil
                                            value={Number(d.saldo[p.id]) || 0}
                                            onChange={(v) => isi('saldo', { ...d.saldo, [p.id]: v })}
                                            label={`titipan awal ${p.namaPendek}`}
                                            max={9999}
                                        />
                                    </li>
                                ))}
                            </ul>
                            {(e.saldoAwal || Object.keys(e).some((k) => k.startsWith('saldoAwal.'))) && (
                                <p className="fe" role="alert">
                                    {e.saldoAwal ?? Object.entries(e).find(([k]) => k.startsWith('saldoAwal.'))[1]}
                                </p>
                            )}
                            {totalSaldo > 0 && <p className="fh">Total {totalSaldo} pcs sudah di toko.</p>}
                        </fieldset>
                    ) : (
                        toko?.saldoAwal && (
                            <p className="mgp kos-t">
                                <Ikon nama="lock" />
                                Titipan awal {Object.values(toko.saldoAwal.item).reduce((a, q) => a + q, 0)} pcs sudah dipakai di laporan sisa, tidak bisa diubah.
                            </p>
                        )
                    )}

                    <GagalSimpan jenis={gagal} onCobaLagi={() => {}} />
                </div>
            </Lembar>

            <Konfirmasi
                buka={tanya}
                onTutup={() => setTanya(false)}
                judul="Buang perubahan?"
                aksi="Buang perubahan"
                batal="Lanjut mengisi"
                onAksi={() => {
                    setTanya(false);
                    form.reset();
                    onTutup();
                }}
            >
                Isian toko ini belum disimpan dan akan hilang.
            </Konfirmasi>
        </>
    );
}
