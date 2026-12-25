import { Link, router } from '@inertiajs/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon from '@/Components/Takar/Ikon';
import Lembar from '@/Components/Takar/Lembar';
import { KepalaHalaman } from '@/Components/Takar/Halaman';
import NotaTagihan from '@/Components/Takar/NotaTagihan';
import { geraknyaDikurangi, rupiah, singkat, tanggalPendek } from '@/lib/format';

const KELAS = { lunas: 'p', telat: 't', siap: 's', tunggu: 'o', draf: 'g' };
const URUT_BUKA = { tunggu: 0, telat: 1, siap: 2, draf: 3 };
const hari = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/**
 * Tagihan (§6.11 ★ "toples takar"). Kiri: toples, satu blok per toko yang luasnya sebanding rupiahnya;
 * lunas mengendap kobalt di bawah, yang belum dibayar di atas. Kanan: daftar menurut tindakan.
 * Aksi utama: "Tandai lunas" pada tagihan yang dipilih.
 */
export default function TagihanIndex({ periode, semuaPeriode, tagihan, tanpa, hariIni, tempoHari, awal }) {
    const L = tagihan.filter((v) => ['siap', 'tunggu', 'telat', 'lunas'].includes(v.keadaan));
    const draf = tagihan.filter((v) => v.keadaan === 'draf');
    const tolak = tagihan.filter((v) => v.keadaan === 'tolak');
    const pilihAwal = (daftar) => {
        for (const k of ['telat', 'tunggu', 'siap']) {
            const a = daftar.filter((v) => v.keadaan === k).sort((x, y) => y.telatHari - x.telatHari || x.sisaHari - y.sisaHari || y.total - x.total);
            if (a.length) return a[0].id;
        }
        return null;
    };
    const [sel, setSel] = useState(() => (L.some((v) => v.id === awal) ? awal : pilihAwal(L)));
    const [bukaLunas, setBukaLunas] = useState(false);
    const [flash, setFlash] = useState(null);
    const [jatuh, setJatuh] = useState(null);
    const [nota, setNota] = useState(null);
    const [hover, setHover] = useState(null);
    const ftimer = useRef(0);
    const daftarRef = useRef(null);
    const toplesRef = useRef(null);

    // Pindah periode: pilihan kembali ke tagihan yang paling perlu ditindak.
    useEffect(() => {
        if (!L.some((v) => v.id === sel)) setSel(L.some((v) => v.id === awal) ? awal : pilihAwal(L));
        setBukaLunas(false);
    }, [periode.kode]); // eslint-disable-line react-hooks/exhaustive-deps

    const T = L.reduce((a, v) => a + v.total, 0);
    const pd = L.filter((v) => v.keadaan === 'lunas').reduce((a, v) => a + v.total, 0);
    const terbuka = L.filter((v) => v.keadaan === 'telat' || v.keadaan === 'tunggu');
    const telat = L.filter((v) => v.keadaan === 'telat');
    const siapKirim = L.filter((v) => v.keadaan === 'siap');
    const lunas = L.filter((v) => v.keadaan === 'lunas');
    const terkirim = L.filter((v) => v.dikirim);

    const kabar = (isi, lama = 8000) => {
        setFlash(isi);
        clearTimeout(ftimer.current);
        ftimer.current = setTimeout(() => setFlash(null), lama);
    };

    const tandaiLunas = (v) => {
        // Di HP toples bisa di luar layar: gulir dulu supaya jatuhnya terlihat.
        const r = toplesRef.current?.getBoundingClientRect();
        if (r && !geraknyaDikurangi() && (r.top < 0 || r.bottom > window.innerHeight - 80)) toplesRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
        setJatuh({ id: v.id, dari: KELAS[v.keadaan] });
        router.post(route('tagihan.lunas', [v.id, periode.kode]), {}, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: (pg) => {
                const sisa = pg.props.tagihan.filter((x) => x.keadaan === 'telat' || x.keadaan === 'tunggu');
                setSel(pilihAwal(pg.props.tagihan));
                kabar({ v, teks: `${v.nama} lunas. ${rupiah(v.total)} masuk${sisa.length ? '' : `, ${periode.bulan} lunas semua`}.`, batal: true });
                setTimeout(() => daftarRef.current?.querySelector('.trw.on .tkn, .tkn')?.focus({ preventScroll: true }), 50);
            },
            onFinish: () => setTimeout(() => setJatuh(null), 1000),
        });
    };
    const batalLunas = (v) => {
        router.post(route('tagihan.batal-lunas', [v.id, periode.kode]), {}, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                setSel(v.id);
                kabar({ teks: `Tanda lunas ${v.nama} dibatalkan.` }, 4000);
            },
        });
    };
    const kirimWa = (v) => {
        setTimeout(() => router.post(route('tagihan.kirim', [v.id, periode.kode]), {}, { preserveScroll: true, preserveState: true, onSuccess: () => setSel(v.id) }), 300);
    };

    const ganti = (kode) => {
        if (kode === periode.kode) return;
        setFlash(null);
        router.get(route('tagihan.index'), { periode: kode }, { preserveScroll: true, preserveState: true, replace: true });
    };

    const tgl = (iso) => (iso ? tanggalPendek(iso) : '');
    const GRUP = [
        ['telat', 'Telat dibayar', 't', (a, b) => b.telatHari - a.telatHari],
        ['tunggu', 'Menunggu dibayar', '', (a, b) => a.sisaHari - b.sisaHari],
        ['siap', 'Siap dikirim', '', (a, b) => b.total - a.total],
        ['lunas', 'Lunas', '', (a, b) => (b.lunas ?? '').localeCompare(a.lunas ?? '') || a.id - b.id],
    ];
    const semuaLunas = L.length > 0 && lunas.length === L.length;

    return (
        <TakarLayout halaman="tagihan" judul="Tagihan">
            <KepalaHalaman
                judul="Tagihan"
                aksi={
                    <div className="seg" role="tablist" aria-label="Periode tagihan">
                        {semuaPeriode.map((p) => (
                            <button
                                key={p.kode}
                                type="button"
                                role="tab"
                                aria-selected={p.kode === periode.kode}
                                aria-label={`${p.nama}${p.telat ? ', ada yang telat' : ''}`}
                                tabIndex={p.kode === periode.kode ? 0 : -1}
                                onClick={() => ganti(p.kode)}
                                onKeyDown={(e) => {
                                    const arah = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
                                    if (!arah) return;
                                    const i = semuaPeriode.findIndex((x) => x.kode === periode.kode);
                                    const n = semuaPeriode[(i + arah + semuaPeriode.length) % semuaPeriode.length];
                                    ganti(n.kode);
                                }}
                                className={p.kode === periode.kode ? 'tg-on' : undefined}
                            >
                                <i className={`mj ${p.telat ? 't' : ''}`} style={{ '--f': p.persen.toFixed(2) }} aria-hidden="true" />
                                {p.pendek}
                            </button>
                        ))}
                    </div>
                }
            >
                Uang titipan yang sudah masuk dan yang masih ditunggu.
            </KepalaHalaman>

            <div className="grid tg-g">
                <section className="card c5 jarc" aria-label="Toples tagihan" ref={toplesRef}>
                    <div className="jhd">
                        <h2>{periode.nama}</h2>
                        {!L.length ? (
                            draf.length ? (
                                <>
                                    <div className="jbig">{draf.length} tagihan masih draf</div>
                                    <p>{rupiah(draf.reduce((a, v) => a + v.total, 0))} menunggu persetujuan Ibu. Tagihan baru masuk toples setelah disetujui.</p>
                                    <Link className="btn acc" href={route('persetujuan.index')}>
                                        <Ikon nama="stamp" />
                                        Buka persetujuan
                                    </Link>
                                </>
                            ) : (
                                <>
                                    <div className="jbig">Belum ada tagihan</div>
                                    <p>Tagihan bulan ini belum dibuat. Minta agen merekap setelah laporan sisa masuk.</p>
                                    <Link className="btn w" href={route('agen.index')}>
                                        Buka Agen
                                    </Link>
                                </>
                            )
                        ) : (
                            <>
                                {pd ? (
                                    <>
                                        <div className="jbig">
                                            {rupiah(pd)}
                                            <small>sudah masuk</small>
                                        </div>
                                        <p>
                                            dari {rupiah(T)} yang ditagih. {lunas.length} dari {L.length} toko lunas.
                                        </p>
                                    </>
                                ) : terkirim.length ? (
                                    <>
                                        <div className="jbig">
                                            {rupiah(terkirim.reduce((a, v) => a + v.total, 0))}
                                            <small>menunggu dibayar</small>
                                        </div>
                                        <p>{terkirim.length} tagihan sudah dikirim lewat WA, belum ada yang lunas.</p>
                                    </>
                                ) : (
                                    <>
                                        <div className="jbig">
                                            {rupiah(T)}
                                            <small>siap ditagih</small>
                                        </div>
                                        <p>{L.length} tagihan sudah disetujui. Kirim satu per satu lewat WA dari daftar.</p>
                                    </>
                                )}
                                <div className="jpl">
                                    {semuaLunas && (
                                        <span className="jw k">
                                            <Ikon nama="circle-check" />
                                            Lunas semua, rata-rata {Math.round(lunas.reduce((a, v) => a + hari(v.dikirim, v.lunas), 0) / lunas.length)} hari setelah dikirim
                                        </span>
                                    )}
                                    {terbuka.length > 0 && (
                                        <button
                                            type="button"
                                            className={`jw ${telat.length ? 't' : ''}`}
                                            onClick={() => {
                                                const r = daftarRef.current?.querySelector('.trw');
                                                r?.scrollIntoView({ block: 'center', behavior: geraknyaDikurangi() ? 'auto' : 'smooth' });
                                                r?.querySelector('.tkn')?.focus({ preventScroll: true });
                                            }}
                                        >
                                            <Ikon nama={telat.length ? 'clock' : 'hourglass'} />
                                            {rupiah(terbuka.reduce((a, v) => a + v.total, 0))} belum masuk{telat.length ? `, ${telat.length} telat` : ''}
                                            <Ikon nama="arrow-down" />
                                        </button>
                                    )}
                                    {siapKirim.length > 0 && (
                                        <span className="jw">
                                            <Ikon nama="send" />
                                            {siapKirim.length} siap dikirim
                                        </span>
                                    )}
                                    {draf.length > 0 && (
                                        <Link className="jw" href={route('persetujuan.index')}>
                                            <Ikon nama="stamp" />
                                            {draf.length} masih draf
                                        </Link>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                    <div className="rak">
                        <Toples periode={periode.kode} L={L.length ? L : draf} sel={sel} hover={hover} setHover={setHover} jatuh={jatuh} onPilih={(id) => {
                            setSel(id);
                            if (L.find((v) => v.id === id)?.keadaan === 'lunas') setBukaLunas(true);
                            setTimeout(() => {
                                const b = daftarRef.current?.querySelector(`.tkn[data-id="${id}"]`);
                                b?.scrollIntoView({ block: 'nearest', behavior: geraknyaDikurangi() ? 'auto' : 'smooth' });
                                b?.focus({ preventScroll: true });
                            }, 0);
                        }} />
                        <div className="jlg">
                            {!L.length ? (
                                <span><i className="s" />Draf, belum ditagih</span>
                            ) : (
                                [['lunas', 'p', 'Lunas'], ['tunggu', 'o', 'Menunggu dibayar'], ['telat', 't', 'Telat'], ['siap', 's', 'Belum dikirim']]
                                    .filter(([k]) => L.some((v) => v.keadaan === k))
                                    .map(([k, c, l]) => (
                                        <span key={k}>
                                            <i className={c} />
                                            {l}
                                        </span>
                                    ))
                            )}
                        </div>
                    </div>
                </section>

                <section className="card c7" aria-labelledby="tl-j">
                    <div className="ch">
                        <span className="tile"><Ikon nama="receipt-text" /></span>
                        <div>
                            <h2 id="tl-j">Daftar tagihan</h2>
                            <small>Jatuh tempo {tempoHari} hari setelah tagihan dikirim.</small>
                        </div>
                    </div>
                    <p className="flash tf" role="status">
                        {flash && (
                            <>
                                <Ikon nama={flash.batal ? 'circle-check' : 'undo-2'} />
                                <span>{flash.teks}</span>
                                {flash.batal && (
                                    <button type="button" className="btn gh sm" onClick={() => batalLunas(flash.v)}>
                                        <Ikon nama="undo-2" />
                                        Batalkan
                                    </button>
                                )}
                            </>
                        )}
                    </p>
                    <div className="tgl" ref={daftarRef} onPointerLeave={() => setHover(null)}>
                        {!L.length && <p className="tfoot tg-kos">Belum ada tagihan yang disetujui bulan ini. Setelah Ibu menyetujui draf, tagihannya muncul di sini untuk dikirim lewat WA.</p>}
                        {draf.length > 0 && L.length > 0 && (
                            <div className="tdraf">
                                <span className="avs" aria-hidden="true">
                                    {draf.slice(0, 4).map((v) => (
                                        <span key={v.id} className="av"><Ikon nama="store" /></span>
                                    ))}
                                </span>
                                <div>
                                    <b>{draf.length} tagihan masih draf</b>
                                    <small>{rupiah(draf.reduce((a, v) => a + v.total, 0))}, menunggu persetujuan Ibu</small>
                                </div>
                                <Link className="btn w sm" href={route('persetujuan.index')}>
                                    <Ikon nama="stamp" />
                                    Buka persetujuan
                                </Link>
                            </div>
                        )}
                        {GRUP.map(([k, label, c, urut]) => {
                            const a = L.filter((v) => v.keadaan === k).sort(urut);
                            if (!a.length) return null;
                            const bisaLipat = k === 'lunas' && !semuaLunas && a.length > 3;
                            const lipat = bisaLipat && !bukaLunas && !a.some((v) => v.id === sel);
                            return (
                                <div key={k}>
                                    <div className={`tgh ${c}`}>
                                        {label}
                                        <span>{a.length}</span>
                                        {bisaLipat && (
                                            <button type="button" className="btn gh sm" aria-expanded={!lipat} onClick={() => setBukaLunas(lipat)}>
                                                {lipat ? 'Tampilkan' : 'Sembunyikan'}
                                            </button>
                                        )}
                                    </div>
                                    {!lipat &&
                                        a.map((v) => (
                                            <Baris
                                                key={v.id}
                                                v={v}
                                                buka={sel === v.id}
                                                sorot={hover === v.id}
                                                tgl={tgl}
                                                hariIni={hariIni}
                                                onBuka={() => setSel(sel === v.id ? null : v.id)}
                                                onHover={() => setHover(v.id)}
                                                onLunas={() => tandaiLunas(v)}
                                                onBatal={() => batalLunas(v)}
                                                onNota={() => setNota(v)}
                                                onKirim={() => kirimWa(v)}
                                            />
                                        ))}
                                </div>
                            );
                        })}
                        {tolak.length > 0 && (
                            <div>
                                <div className="tgh">
                                    Ditolak<span>{tolak.length}</span>
                                </div>
                                {tolak.map((v) => (
                                    <div key={v.id} className="trw rj">
                                        <div className="trh">
                                            <span className="av"><Ikon nama="store" /></span>
                                            <div className="min-w-0">
                                                <b className="tkn tg-tkn">{v.nama}</b>
                                                <small>Ditolak: {v.alasanTolak || '-'}</small>
                                            </div>
                                            <span className="amt">{rupiah(v.total)}</span>
                                            <span />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        {tanpa.length > 0 && (
                            <p className="tfoot">
                                {tanpa.map((x) => x.nama).join(', ').replace(/, ([^,]*)$/, ' dan $1')} belum punya tagihan karena{' '}
                                {tanpa.some((x) => x.status === 'belum_lapor') && tanpa.some((x) => x.status === 'janggal')
                                    ? 'belum lapor atau laporannya ditahan'
                                    : tanpa[0].status === 'belum_lapor'
                                      ? 'belum lapor'
                                      : 'laporannya ditahan'}
                                .{' '}
                                <Link className="lnk" href={route('laporan.index')}>
                                    Buka laporan sisa
                                </Link>
                            </p>
                        )}
                    </div>
                </section>
            </div>

            <Lembar
                buka={Boolean(nota)}
                onTutup={() => setNota(null)}
                judul="Nota tagihan"
                sub={nota ? `${nota.nama} · ${periode.nama}` : ''}
                label="Nota tagihan"
                lebar={460}
                kaki={
                    nota && (
                        <>
                            <button type="button" className="btn w" onClick={() => window.print()}>
                                <Ikon nama="printer" />
                                Cetak nota
                            </button>
                            {(nota.keadaan === 'telat' || nota.keadaan === 'tunggu') && (
                                <button
                                    type="button"
                                    className="btn acc"
                                    onClick={() => {
                                        const v = nota;
                                        setNota(null);
                                        tandaiLunas(v);
                                    }}
                                >
                                    <Ikon nama="check" />
                                    Tandai lunas
                                </button>
                            )}
                        </>
                    )
                }
            >
                {nota && (
                    <>
                        <div className="sj-wrap">
                            <NotaTagihan toko={nota} nota={nota.nota} periode={periode.nama} stempel={nota.keadaan === 'lunas' ? 'lunas' : nota.keadaan === 'telat' ? 'telat' : nota.keadaan === 'tunggu' ? 'kirim' : null} className="cetak" />
                        </div>
                        <dl className="shm">
                            <dt>Dikirim</dt>
                            <dd>{nota.dikirim ? tgl(nota.dikirim) : 'Belum'}</dd>
                            {nota.jatuhTempo && (
                                <>
                                    <dt>Jatuh tempo</dt>
                                    <dd>{tgl(nota.jatuhTempo)}</dd>
                                </>
                            )}
                            <dt>Status</dt>
                            <dd className={nota.keadaan === 'telat' ? 't' : undefined}>
                                {{ lunas: `Lunas ${tgl(nota.lunas)}`, telat: `Telat ${nota.telatHari} hari`, tunggu: 'Menunggu dibayar', siap: 'Belum dikirim' }[nota.keadaan]}
                            </dd>
                        </dl>
                    </>
                )}
            </Lembar>
        </TakarLayout>
    );
}

function Baris({ v, buka, sorot, tgl, hariIni, onBuka, onHover, onLunas, onBatal, onNota, onKirim }) {
    const telatBayar = v.lunas && v.jatuhTempo && v.lunas > v.jatuhTempo ? hari(v.jatuhTempo, v.lunas) : 0;
    const sub = {
        telat: (
            <small className="t">
                Telat {v.telatHari} hari<span className="tdt"> · jatuh tempo {tgl(v.jatuhTempo)}</span>
            </small>
        ),
        tunggu: (
            <small>
                <span className="tdt">Jatuh tempo {tgl(v.jatuhTempo)}, </span>
                {v.sisaHari ? `${v.sisaHari} hari lagi` : 'hari ini'}
            </small>
        ),
        siap: <small>Disetujui, belum dikirim</small>,
        lunas: (
            <small>
                Lunas {tgl(v.lunas)}
                {telatBayar ? `, telat ${telatBayar} hari` : ''}
            </small>
        ),
    }[v.keadaan];
    return (
        <div className={`trw ${buka ? 'on' : ''} ${sorot ? 'hi' : ''}`} onPointerEnter={onHover}>
            <div className="trh">
                <span className={`av ${v.keadaan === 'telat' ? 'w' : v.keadaan === 'lunas' ? 'a' : v.keadaan === 'siap' ? 'n' : ''}`} aria-hidden="true">
                    <Ikon nama="store" />
                </span>
                <div className="min-w-0">
                    <button type="button" className="tkn" data-id={v.id} aria-expanded={buka} onClick={onBuka}>
                        {v.nama}
                    </button>
                    {sub}
                </div>
                <span className="amt">{rupiah(v.total)}</span>
                <span className="chev" aria-hidden="true">
                    <Ikon nama="chevron-down" />
                </span>
            </div>
            {buka && (
                <div className="trx">
                    <Jejak v={v} tgl={tgl} hariIni={hariIni} />
                    <div className="tact">
                        {v.keadaan === 'siap' && (
                            <>
                                <a className="btn acc" href={v.waKirim} target="_blank" rel="noopener noreferrer" onClick={onKirim}>
                                    <Ikon nama="message-circle" />
                                    Kirim lewat WA
                                </a>
                                <button type="button" className="btn gh" onClick={onNota}>
                                    <Ikon nama="file-text" />
                                    Lihat nota
                                </button>
                            </>
                        )}
                        {(v.keadaan === 'telat' || v.keadaan === 'tunggu') && (
                            <>
                                <button type="button" className="btn acc" onClick={onLunas}>
                                    <Ikon nama="check" />
                                    Tandai lunas
                                </button>
                                <a className="btn w" href={v.waIngat} target="_blank" rel="noopener noreferrer">
                                    <Ikon nama="message-circle" />
                                    {v.keadaan === 'telat' ? 'Ingatkan' : 'Kirim pengingat'} lewat WA
                                </a>
                                <button type="button" className="btn gh" onClick={onNota}>
                                    <Ikon nama="file-text" />
                                    Lihat nota
                                </button>
                            </>
                        )}
                        {v.keadaan === 'lunas' && (
                            <>
                                <button type="button" className="btn w" onClick={onNota}>
                                    <Ikon nama="file-text" />
                                    Lihat nota
                                </button>
                                {v.baruLunas && (
                                    <button type="button" className="btn gh" onClick={onBatal}>
                                        <Ikon nama="undo-2" />
                                        Batalkan lunas
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

/** Jejak tagihan: Dikirim → Jatuh tempo → Hari ini/Telat → Lunas; ruas setelah jatuh tempo merah. */
function Jejak({ v, tgl, hariIni }) {
    if (v.keadaan === 'siap')
        return (
            <ol className="jr">
                <li className="d"><b>Disetujui</b>sudah</li>
                <li className="n"><b>Kirim lewat WA</b>berikutnya</li>
                <li><b>Lunas</b>&nbsp;</li>
            </ol>
        );
    if (v.keadaan === 'lunas') {
        const lewat = v.jatuhTempo && v.lunas > v.jatuhTempo;
        return (
            <ol className="jr">
                <li className="d"><b>Dikirim</b>{tgl(v.dikirim)}</li>
                <li className="p"><b>Lunas</b>{tgl(v.lunas)}</li>
                <li className={lewat ? 't' : ''}>
                    <b>{lewat ? `Telat ${hari(v.jatuhTempo, v.lunas)} hari` : `${hari(v.dikirim, v.lunas)} hari`}</b>
                    {lewat ? `jatuh tempo ${tgl(v.jatuhTempo)}` : 'setelah dikirim'}
                </li>
            </ol>
        );
    }
    if (v.keadaan === 'telat')
        return (
            <ol className="jr">
                <li className="d"><b>Dikirim</b>{tgl(v.dikirim)}</li>
                <li className="d late"><b>Jatuh tempo</b>{tgl(v.jatuhTempo)}</li>
                <li className="t"><b>Telat {v.telatHari} hari</b>sampai hari ini</li>
                <li><b>Lunas</b>&nbsp;</li>
            </ol>
        );
    return (
        <ol className="jr">
            <li className="d"><b>Dikirim</b>{tgl(v.dikirim)}</li>
            <li className="n"><b>Hari ini</b>{tgl(hariIni)}</li>
            <li><b>Jatuh tempo</b>{tgl(v.jatuhTempo)}</li>
            <li><b>Lunas</b>&nbsp;</li>
        </ol>
    );
}

/**
 * Toples (§4.17): baris berisi 3 blok lunas atau 2 blok belum lunas, tinggi baris = rupiahnya,
 * baris diseimbangkan (terberat di bawah), baris yang berisi telat paling atas. Blok dipindah, bukan dibangun ulang.
 */
function Toples({ periode, L, sel, hover, setHover, jatuh, onPilih }) {
    const box = useRef(null);
    const [ukur, setUkur] = useState({ W: 0, H: 0 });
    const [tuang, setTuang] = useState(true);
    const urutLunas = useRef({});
    // Tandai lunas: blok jatuh makin cepat ke tumpukan lunas, berubah kobalt saat mendarat, lalu memipih sebentar.
    const [fase, setFase] = useState(null);
    const lunasJatuh = jatuh && L.find((v) => v.id === jatuh.id)?.keadaan === 'lunas';
    useEffect(() => {
        if (!lunasJatuh || geraknyaDikurangi()) return undefined;
        setFase('fall');
        const a = setTimeout(() => setFase('land'), 600);
        const b = setTimeout(() => setFase(null), 960);
        return () => (clearTimeout(a), clearTimeout(b));
    }, [lunasJatuh]);

    useLayoutEffect(() => {
        const ro = new ResizeObserver(() => setUkur({ W: box.current.clientWidth, H: box.current.clientHeight }));
        ro.observe(box.current);
        return () => ro.disconnect();
    }, []);
    // Pindah periode = blok berjatuhan masuk per baris dari bawah.
    useLayoutEffect(() => {
        if (geraknyaDikurangi()) return setTuang(false);
        setTuang(true);
        const r = requestAnimationFrame(() => requestAnimationFrame(() => setTuang(false)));
        return () => cancelAnimationFrame(r);
    }, [periode]);

    const { W, H } = ukur;
    const { pos, T, pd } = useMemo(() => tataLetak(L, W, H, urutLunas.current), [L, W, H]);
    const nyata = L.length > 0 && L[0].keadaan !== 'draf';
    const yP = H - (pd / (T || 1)) * H;
    const step = T > 2.5e6 ? 1e6 : 5e5;
    const O = 10;
    const garis = [];
    for (let k = step; k < T - step * 0.35; k += step) {
        const y = O + H - (k / T) * H;
        if (Math.abs(y - (O + yP)) > 24 && y > O + 22) garis.push([k, y]);
    }
    const g = 2.5;

    return (
        <div className={`jset jar ${nyata && pd >= T && T > 0 ? 'full' : ''}`} aria-hidden="true">
            <div className="lid">
                <span className="jlb"><i /><i /><i /></span>
            </div>
            <div className="neck" />
            <div className="jbw">
                <div className="jb">
                    <div className="jin" ref={box}>
                        {W > 0 &&
                            L.map((v) => {
                                const p = pos[v.id];
                                if (!p) return null;
                                const w = Math.max(0, p.w - 2 * g);
                                const h = Math.max(0, p.h - 2 * g);
                                const jatuhIni = jatuh?.id === v.id;
                                const kelas = jatuhIni && v.keadaan !== 'lunas' ? jatuh.dari : KELAS[v.keadaan];
                                return (
                                    <div
                                        key={v.id}
                                        className={`jk ${kelas} ${sel === v.id && v.keadaan !== 'draf' ? 'hi' : ''} ${hover === v.id ? 'hv' : ''} ${jatuhIni && v.keadaan === 'lunas' && fase ? fase : ''}`}
                                        data-tip={`${v.nama} · ${rupiah(v.total)}`}
                                        onClick={() => v.keadaan !== 'draf' && onPilih(v.id)}
                                        onPointerEnter={() => setHover(v.id)}
                                        onPointerLeave={() => setHover(null)}
                                        style={{
                                            width: w,
                                            height: h,
                                            transform: tuang ? `translate(${p.x + g}px, ${-h - 30}px)` : `translate(${p.x + g}px, ${p.y + g}px)`,
                                            opacity: tuang ? 0 : 1,
                                            transitionDelay: tuang ? '0ms' : `${p.r * 80}ms`,
                                            transitionDuration: tuang ? '0ms' : undefined,
                                        }}
                                    >
                                        {w >= 28 && h >= 18 && <Ikon nama="store" />}
                                        {w >= 62 && h >= 40 && <small>{singkat(v.total)}</small>}
                                    </div>
                                );
                            })}
                        <i className="jlv" style={{ top: yP, opacity: nyata && pd > 0 && pd < T ? 1 : 0 }} />
                        {!L.length && <p className="emp">Belum ada tagihan bulan ini.</p>}
                    </div>
                </div>
                <div className="jsc">
                    {L.length > 0 && (
                        <>
                            {garis.map(([k, y]) => (
                                <span key={k} className="jt" style={{ top: y }}>
                                    {singkat(k)}
                                </span>
                            ))}
                            <span className="jc jtop" style={{ top: O }}>
                                <b>
                                    {!nyata ? 'Draf ' : L.some((v) => v.dikirim) ? 'Ditagih ' : 'Disetujui '}
                                    {singkat(T)}
                                </b>
                            </span>
                            {nyata && pd > 0 && pd < T && (
                                <span className="jc" style={{ top: O + yP }}>
                                    <b>Masuk {singkat(pd)}</b>
                                </span>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

function tataLetak(L, W, H, urutLunas) {
    const T = L.reduce((a, v) => a + v.total, 0) || 1;
    const pos = {};
    if (!W || !H) return { pos, T, pd: 0 };
    const paid = L.filter((v) => v.keadaan === 'lunas').sort((a, b) => (a.lunas ?? '').localeCompare(b.lunas ?? '') || a.id - b.id);
    const open = L.filter((v) => v.keadaan !== 'lunas').sort((a, b) => URUT_BUKA[a.keadaan] - URUT_BUKA[b.keadaan] || b.total - a.total);
    const imbang = (a, n) => {
        if (!a.length) return [];
        const rows = Array.from({ length: Math.ceil(a.length / n) }, () => ({ s: 0, v: [] }));
        [...a].sort((x, y) => y.total - x.total || x.id - y.id).forEach((v) => {
            const r = rows.filter((q) => q.v.length < n).sort((x, y) => x.s - y.s)[0];
            r.v.push(v);
            r.s += v.total;
        });
        return rows.sort((x, y) => y.s - x.s).map((r) => r.v.sort((x, y) => x.id - y.id));
    };
    const ob = imbang(open, 2).sort((x, y) => Math.max(...x.map((v) => URUT_BUKA[v.keadaan])) - Math.max(...y.map((v) => URUT_BUKA[v.keadaan])));
    // Yang baru ditandai lunas ditaruh di baris lunas teratas, jadi tumpukan lama tidak teracak.
    const baru = paid.filter((v) => v.baruLunas);
    const pb = imbang(paid.filter((v) => !v.baruLunas), 3);
    baru.forEach((v) => {
        const top = pb[pb.length - 1];
        if (top && top.length < 3) top.push(v);
        else pb.push([v]);
    });
    let y = H;
    [...pb, ...ob].forEach((row, r) => {
        const s = row.reduce((a, v) => a + v.total, 0);
        const h = (s / T) * H;
        y -= h;
        let x = 0;
        row.forEach((v) => {
            const w = (v.total / s) * W;
            pos[v.id] = { x, y, w, h, r };
            x += w;
        });
    });
    void urutLunas;
    return { pos, T, pd: paid.reduce((a, v) => a + v.total, 0) };
}
