import { Link, router } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import BukaTutup, { Kabar } from '@/Components/Takar/BukaTutup';
import Ikon from '@/Components/Takar/Ikon';
import Lembar from '@/Components/Takar/Lembar';
import KonfirmasiTerkirim from '@/Components/Takar/KonfirmasiTerkirim';
import { KepalaHalaman, SegmenTagihan } from '@/Components/Takar/Halaman';
import NotaTagihan from '@/Components/Takar/NotaTagihan';
import { geraknyaDikurangi, rupiah, singkat, tanggalPendek, usePanggil } from '@/lib/format';
import { useLuncur } from '@/lib/luncur';
import { LAJUR, namaPendek, tataKaleng } from '@/lib/toples';
import { mesinSiap, tungguMesin } from '@/lib/tiga/muat';

const hari = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const LEGENDA = [
    ['lunas', 'Lunas'],
    ['tunggu', 'Menunggu dibayar'],
    ['telat', 'Telat'],
    ['siap', 'Belum dikirim'],
    ['draf', 'Draf, belum ditagih'],
];

/** Angka yang naik pelan ke nilai barunya saat ada aksi; kalau kuncinya (periode + arti angka) berganti, langsung tampil nilai baru. */
function useHitung(nilai, kunci) {
    const [v, setV] = useState(nilai);
    const kini = useRef(nilai);
    const k0 = useRef(kunci);
    useEffect(() => {
        if (k0.current !== kunci || geraknyaDikurangi()) {
            k0.current = kunci;
            kini.current = nilai;
            setV(nilai);
            return undefined;
        }
        const a = kini.current;
        if (a === nilai) return undefined;
        const t0 = performance.now() + 420;
        let raf = 0;
        const f = (t) => {
            const e = Math.min(1, Math.max(0, (t - t0) / 640));
            const x = e >= 1 ? nilai : Math.round((a + (nilai - a) * (1 - Math.pow(1 - e, 3))) / 1000) * 1000;
            kini.current = x;
            setV(x);
            if (e < 1) raf = requestAnimationFrame(f);
        };
        raf = requestAnimationFrame(f);
        return () => cancelAnimationFrame(raf);
    }, [nilai, kunci]);
    // Kunci berganti: tampilkan nilai baru di render ini juga, jangan sebingkai angka lama.
    return k0.current !== kunci ? nilai : v;
}

/**
 * Tagihan ("kaleng tagihan"). Kiri: kaleng kerupuk kaca 3D, satu bungkus per toko setinggi rupiahnya;
 * lunas mengendap kobalt di bawah, yang belum dibayar menunggu di atasnya. Kanan: daftar menurut tindakan.
 * Aksi utama: "Tandai lunas" pada tagihan yang dipilih. Kaleng hanya gambar (aria-hidden); daftar adalah jalur papan ketik.
 */
export default function TagihanIndex({ periode, semuaPeriode, tagihan, tanpa, umur, hariIni, tempoHari, awal }) {
    const panggil = usePanggil();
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
    const [nota, setNota] = useState(null);
    const [ingat, setIngat] = useState(false);
    const [hover, setHover] = useState(null);
    // Satu aksi status sekali jalan: klik ganda tidak mengirim dua kali.
    const [sibuk, setSibuk] = useState(false);
    const [konfirmasiKirim, setKonfirmasiKirim] = useState(null);
    const ftimer = useRef(0);
    const daftarRef = useRef(null);

    // Pindah periode: pilihan kembali ke tagihan yang paling perlu ditindak.
    useEffect(() => {
        // id tagihan = id toko, jadi sama di tiap bulan: pilihan tidak dibawa dari bulan sebelumnya.
        setSel(L.some((v) => v.id === awal) ? awal : pilihAwal(L));
        setBukaLunas(false);
        setHover(null);
    }, [periode.kode]); // eslint-disable-line react-hooks/exhaustive-deps

    const T = L.reduce((a, v) => a + v.total, 0);
    const pd = L.filter((v) => v.keadaan === 'lunas').reduce((a, v) => a + v.total, 0);
    const terbuka = L.filter((v) => v.keadaan === 'telat' || v.keadaan === 'tunggu');
    const telat = L.filter((v) => v.keadaan === 'telat').sort((a, b) => b.telatHari - a.telatHari);
    const siapKirim = L.filter((v) => v.keadaan === 'siap');
    const lunas = L.filter((v) => v.keadaan === 'lunas');
    const terkirim = L.filter((v) => v.dikirim);
    const semuaLunas = L.length > 0 && lunas.length === L.length;
    const angka = pd ? pd : terkirim.length ? terkirim.reduce((a, v) => a + v.total, 0) : T;
    const hitung = useHitung(angka, `${periode.kode}:${pd ? 'masuk' : terkirim.length ? 'menunggu' : 'siap'}`);

    const kabar = (isi, lama = 8000) => {
        setFlash(isi);
        clearTimeout(ftimer.current);
        ftimer.current = setTimeout(() => setFlash(null), lama);
    };
    useEffect(() => () => clearTimeout(ftimer.current), []);

    const tandaiLunas = (v) => {
        if (sibuk) return;
        setSibuk(true);
        router.post(
            route('tagihan.lunas', [v.id, periode.kode]),
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: (pg) => {
                    const sisa = pg.props.tagihan.filter((x) => x.keadaan === 'telat' || x.keadaan === 'tunggu');
                    setSel(pilihAwal(pg.props.tagihan));
                    kabar({ v, teks: `${v.nama} lunas. ${rupiah(v.total)} masuk${sisa.length ? '' : `, ${periode.bulan} lunas semua`}.`, batal: true });
                    setTimeout(() => daftarRef.current?.querySelector('.trw.on .tkn, .tkn')?.focus({ preventScroll: true }), 50);
                },
                onFinish: () => setSibuk(false),
            },
        );
    };
    const batalLunas = (v) => {
        if (sibuk) return;
        setSibuk(true);
        router.post(
            route('tagihan.batal-lunas', [v.id, periode.kode]),
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    setSel(v.id);
                    kabar({ teks: `Tanda lunas ${v.nama} dibatalkan.` }, 4000);
                },
                onFinish: () => setSibuk(false),
            },
        );
    };
    // wa.me terbuka di tab lain; status baru berubah setelah pemilik memastikan pesannya terkirim.
    const kirimWa = (v) => setTimeout(() => setKonfirmasiKirim(v), 600);
    const bulan = useRef(null);
    const luncur = useLuncur(bulan, '[aria-selected="true"]', periode.kode);
    const ganti = (kode) => {
        if (kode === periode.kode) return;
        setFlash(null);
        router.get(route('tagihan.index'), { periode: kode }, { preserveScroll: true, preserveState: true, replace: true });
    };
    const keDaftar = (id) => {
        const b = daftarRef.current?.querySelector(id != null ? `.tkn[data-id="${id}"]` : '.trw .tkn');
        b?.scrollIntoView({ block: id != null ? 'nearest' : 'center', behavior: geraknyaDikurangi() ? 'auto' : 'smooth' });
        b?.focus({ preventScroll: true });
    };

    /* ── panggung kaleng: three.js kalau ada, cadangan 2D kalau tidak (atau belum siap dalam 3,5 dtk) ── */
    const isiKaleng = L.length ? L : draf;
    const atas = !L.length ? 'Draf' : terkirim.length ? 'Ditagih' : 'Disetujui';
    const snap = useRef(null);
    snap.current = {
        kode: periode.kode,
        sel,
        atas,
        items: isiKaleng.map((v) => ({
            id: v.id,
            nama: v.nama,
            pendek: namaPendek(v.nama),
            total: v.total,
            keadaan: v.keadaan,
            baruLunas: v.baruLunas,
            lunas: v.lunas,
            telatHari: v.telatHari,
        })),
    };
    const pilihRef = useRef(null);
    pilihRef.current = (id) => {
        setSel(id);
        const lunas = L.find((v) => v.id === id)?.keadaan === 'lunas';
        const perluBuka = lunas && !bukaLunas;
        if (lunas) setBukaLunas(true);
        setTimeout(() => keDaftar(id), perluBuka ? 370 : 0); // tunggu grup Lunas selesai membuka, baru digulir
    };
    const stage = useRef(null);
    const api = useRef(null);
    const [mode, setMode] = useState('tunggu');
    useEffect(() => {
        const el = stage.current;
        el.classList.add('k3w');
        let hidup = true;
        const pasang = (m, target) =>
            m.pasangTagihan(target, {
                ambil: () => snap.current,
                sorot: (id) => hidup && setHover(id),
                pilih: (id) => pilihRef.current(id),
            });
        const lepas = tungguMesin(
            (m) => {
                if (!hidup) return;
                if (m) {
                    api.current = pasang(m, el);
                    setMode('tiga');
                } else setMode('2d');
                el.classList.remove('k3w');
            },
            (m) => {
                if (!hidup || !stage.current) return;
                api.current = pasang(m, stage.current);
                setMode('tiga');
            },
        );
        return () => {
            hidup = false;
            lepas();
            mesinSiap()?.lepasTagihan(el);
            api.current = null;
        };
    }, []);
    const kunci = JSON.stringify([periode.kode, sel, snap.current.items.map((x) => [x.id, x.keadaan, x.total, x.baruLunas])]);
    useEffect(() => {
        api.current?.sync();
    }, [kunci, mode]);
    useEffect(() => {
        api.current?.sorot(hover);
    }, [hover, mode]);

    const tgl = (iso) => (iso ? tanggalPendek(iso) : '');
    const GRUP = [
        ['telat', 'Telat dibayar', 't', (a, b) => b.telatHari - a.telatHari],
        ['tunggu', 'Menunggu dibayar', '', (a, b) => a.sisaHari - b.sisaHari],
        ['siap', 'Siap dikirim', '', (a, b) => b.total - a.total],
        ['lunas', 'Lunas', '', (a, b) => (b.lunas ?? '').localeCompare(a.lunas ?? '') || a.id - b.id],
    ];
    const ada = new Set(isiKaleng.map((v) => v.keadaan));

    return (
        <TakarLayout halaman="tagihan" judul="Tagihan">
            <SegmenTagihan aktif="tagihan" />
            <KepalaHalaman
                judul="Tagihan"
                aksi={
                    <div className="seg" role="tablist" aria-label="Periode tagihan" ref={bulan}>
                        {luncur && <span className="seg-glide" aria-hidden="true" style={{ width: luncur.w, transform: `translateX(${luncur.x}px)` }} />}
                        {semuaPeriode.map((p) => (
                            <button
                                key={p.kode}
                                type="button"
                                role="tab"
                                aria-selected={p.kode === periode.kode}
                                tabIndex={p.kode === periode.kode ? 0 : -1}
                                onClick={() => ganti(p.kode)}
                                onKeyDown={(e) => {
                                    const arah = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
                                    if (!arah) return;
                                    const i = semuaPeriode.findIndex((x) => x.kode === periode.kode);
                                    ganti(semuaPeriode[(i + arah + semuaPeriode.length) % semuaPeriode.length].kode);
                                }}
                                className={p.kode === periode.kode ? 'tg-on' : undefined}
                            >
                                <i className={`mj ${p.telat ? 't' : ''}`} style={{ '--f': p.persen.toFixed(2) }} aria-hidden="true" />
                                {p.pendek}
                                <span className="sr-only">
                                    {` ${p.nama.split(' ')[1] ?? ''}${p.telat ? ', ada yang telat' : ''}`}
                                </span>
                            </button>
                        ))}
                    </div>
                }
            />

            <div className="tgx">
                <section className="card tgx-sum" aria-labelledby="tgx-h">
                    <h2 id="tgx-h">{periode.nama}</h2>
                    {!L.length ? (
                        draf.length ? (
                            <>
                                <p className="tgx-big">
                                    <b>{draf.length} tagihan</b> masih draf
                                </p>
                                <p className="tgx-sub">
                                    {rupiah(draf.reduce((a, v) => a + v.total, 0))} menunggu persetujuan {panggil}.
                                </p>
                                <div className="tgx-act">
                                    <Link className="btn acc" href={route('persetujuan.index')}>
                                        <Ikon nama="stamp" />
                                        Buka persetujuan
                                    </Link>
                                </div>
                            </>
                        ) : (
                            <>
                                <p className="tgx-big">
                                    <b>Belum ada tagihan</b>
                                </p>
                                <p className="tgx-sub">Minta agen merekap setelah laporan sisa masuk.</p>
                                <div className="tgx-act">
                                    <Link className="btn w" href={route('agen.index')}>
                                        Buka Agen
                                    </Link>
                                </div>
                            </>
                        )
                    ) : (
                        <>
                            <p className="tgx-big">
                                <b>{rupiah(hitung)}</b> {pd ? 'sudah masuk' : terkirim.length ? 'menunggu dibayar' : 'siap ditagih'}
                            </p>
                            <p className="tgx-sub">
                                {pd
                                    ? `dari ${rupiah(T)} yang ditagih. ${lunas.length} dari ${L.length} toko lunas.`
                                    : terkirim.length
                                      ? `${terkirim.length} tagihan sudah dikirim lewat WA, belum ada yang lunas.`
                                      : `${L.length} tagihan sudah disetujui. Kirim satu per satu lewat WA dari daftar.`}
                            </p>
                            <div className="jpl">
                                {semuaLunas && (
                                    <span className="jw k">
                                        <Ikon nama="circle-check" />
                                        Lunas semua, rata-rata {Math.round(lunas.reduce((a, v) => a + hari(v.dikirim, v.lunas), 0) / lunas.length)} hari setelah
                                        dikirim
                                    </span>
                                )}
                                {terbuka.length > 0 && (
                                    <button type="button" className={`jw ${telat.length ? 't' : ''}`} onClick={() => keDaftar(null)}>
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
                                {telat.length > 0 && (
                                    <button type="button" className="btn w sm" onClick={() => setIngat(true)}>
                                        <Ikon nama="message-circle" />
                                        Ingatkan {telat.length} toko yang telat
                                    </button>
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
                </section>

                <section className="kk" ref={stage} aria-hidden="true">
                    <div className="kk-2d">{mode !== 'tiga' && <Kaleng2D isi={snap.current.items} sel={sel} hover={hover} atas={atas} />}</div>
                    <ul className="kk-lg">
                        {LEGENDA.filter(([k]) => ada.has(k)).map(([k, l]) => (
                            <li key={k}>
                                <i className={k} />
                                {l}
                            </li>
                        ))}
                        {!isiKaleng.length && <li>Kaleng masih kosong</li>}
                    </ul>
                </section>

                <section className="card tgx-daf" aria-labelledby="tl-j">
                    <div className="ch">
                        <span className="tile">
                            <Ikon nama="receipt-text" />
                        </span>
                        <div>
                            <h2 id="tl-j">Daftar tagihan</h2>
                            <small>Jatuh tempo {tempoHari} hari setelah dikirim</small>
                        </div>
                    </div>
                    <Kabar isi={flash} className="tf">
                        {(flash) => (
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
                    </Kabar>
                    <div className="tgl" ref={daftarRef} onPointerLeave={() => setHover(null)}>
                        {!L.length && (
                            <p className="tfoot tg-kos">
                                Belum ada tagihan yang disetujui bulan ini.
                            </p>
                        )}
                        {draf.length > 0 && L.length > 0 && (
                            <div className="tdraf">
                                <span className="avs" aria-hidden="true">
                                    {draf.slice(0, 4).map((v) => (
                                        <span key={v.id} className="av">
                                            <Ikon nama="store" />
                                        </span>
                                    ))}
                                </span>
                                <div>
                                    <b>{draf.length} tagihan masih draf</b>
                                    <small>
                                        {rupiah(draf.reduce((a, v) => a + v.total, 0))}, menunggu persetujuan {panggil}
                                    </small>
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
                            const baris = a.map((v) => (
                                <Baris
                                    key={v.id}
                                    v={v}
                                    buka={sel === v.id}
                                    sorot={hover === v.id}
                                    tgl={tgl}
                                    hariIni={hariIni}
                                    onBuka={() => setSel(sel === v.id ? null : v.id)}
                                    onHover={() => setHover(v.id)}
                                    sibuk={sibuk}
                                    onLunas={() => tandaiLunas(v)}
                                    onBatal={() => batalLunas(v)}
                                    onNota={() => setNota(v)}
                                    onKirim={() => kirimWa(v)}
                                />
                            ));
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
                                    {bisaLipat ? <BukaTutup buka={!lipat}>{baris}</BukaTutup> : baris}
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
                                            <span className="av">
                                                <Ikon nama="store" />
                                            </span>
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
                                {tanpa
                                    .map((x) => x.nama)
                                    .join(', ')
                                    .replace(/, ([^,]*)$/, ' dan $1')}{' '}
                                belum punya tagihan karena{' '}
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

                <UmurPiutang umur={umur} />
            </div>

            <Lembar
                buka={ingat}
                onTutup={() => setIngat(false)}
                judul="Ingatkan yang telat"
                sub={`${telat.length} toko, ${rupiah(telat.reduce((a, v) => a + v.total, 0))} belum masuk`}
                label="Ingatkan toko yang telat"
                lebar={440}
            >
                <p className="tgx-ik">Pesannya sudah terisi. Kirim satu per satu.</p>
                <ul className="tgx-il">
                    {telat.map((v) => (
                        <li key={v.id}>
                            <span className="av w" aria-hidden="true">
                                <Ikon nama="store" />
                            </span>
                            <div className="min-w-0">
                                <b>{v.nama}</b>
                                <small>
                                    {rupiah(v.total)}, telat {v.telatHari} hari
                                </small>
                            </div>
                            <a className="btn w sm" href={v.waIngat} target="_blank" rel="noopener noreferrer" aria-label={`Ingatkan ${v.nama} lewat WA`}>
                                <Ikon nama="message-circle" />
                                WA
                            </a>
                        </li>
                    ))}
                </ul>
            </Lembar>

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
                            <NotaTagihan
                                toko={nota}
                                nota={nota.nota}
                                periode={periode.nama}
                                stempel={nota.keadaan === 'lunas' ? 'lunas' : nota.keadaan === 'telat' ? 'telat' : nota.keadaan === 'tunggu' ? 'kirim' : null}
                                className="cetak"
                            />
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
                                {
                                    {
                                        lunas: `Lunas ${tgl(nota.lunas)}`,
                                        telat: `Telat ${nota.telatHari} hari`,
                                        tunggu: 'Menunggu dibayar',
                                        siap: 'Belum dikirim',
                                    }[nota.keadaan]
                                }
                            </dd>
                        </dl>
                    </>
                )}
            </Lembar>
            <KonfirmasiTerkirim t={konfirmasiKirim} onTutup={() => setKonfirmasiKirim(null)} onSelesai={(v) => setSel(v.id)} />
        </TakarLayout>
    );
}

/**
 * Cadangan 2D kaleng (tanpa WebGL): tata letak yang sama dengan adegan 3D, dua lajur,
 * tinggi bungkus = rupiahnya. Blok berpindah lewat transisi CSS, bukan dibangun ulang.
 */
function Kaleng2D({ isi, sel, hover, atas }) {
    const { pos, T, pd, puncak } = useMemo(() => tataKaleng(isi), [isi]);
    if (!isi.length) return <div className="kk2" />;
    const skala = Math.max(puncak, (T / LAJUR) * 1.12) || 1;
    const pct = (x) => `${((x / skala) * 100).toFixed(2)}%`;
    return (
        <div className="kk2">
            <div className="kk2-in">
                {isi.map((v) => {
                    const p = pos[v.id];
                    return (
                        <div
                            key={v.id}
                            className={`kk2-b ${v.keadaan} ${sel === v.id || hover === v.id ? 'hi' : ''}`}
                            style={{ left: `calc(${(p.c * 100) / LAJUR}% + 3px)`, bottom: pct(p.y), height: pct(p.h) }}
                        >
                            {p.h / skala > 0.07 && (
                                <span>
                                    <b>{v.pendek}</b>
                                    {p.h / skala > 0.12 && <small>{singkat(v.total)}</small>}
                                </span>
                            )}
                        </div>
                    );
                })}
                {pd > 0 && pd < T && <i className="kk2-l m" style={{ bottom: pct(pd / LAJUR) }} data-l="Sudah masuk" />}
                {T > 0 && <i className="kk2-l t" style={{ bottom: pct(T / LAJUR) }} data-l={atas} />}
            </div>
        </div>
    );
}

function Baris({ v, buka, sorot, sibuk, tgl, hariIni, onBuka, onHover, onLunas, onBatal, onNota, onKirim }) {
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
            <BukaTutup buka={buka}>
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
                                <button type="button" className="btn acc" onClick={onLunas} aria-disabled={sibuk || undefined}>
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
            </BukaTutup>
        </div>
    );
}

/** Jejak tagihan: Dikirim → Jatuh tempo → Hari ini/Telat → Lunas; ruas setelah jatuh tempo merah. */
function Jejak({ v, tgl, hariIni }) {
    if (v.keadaan === 'siap')
        return (
            <ol className="jr">
                <li className="d">
                    <b>Disetujui</b>sudah
                </li>
                <li className="n">
                    <b>Kirim lewat WA</b>berikutnya
                </li>
                <li>
                    <b>Lunas</b>&nbsp;
                </li>
            </ol>
        );
    if (v.keadaan === 'lunas') {
        const lewat = v.jatuhTempo && v.lunas > v.jatuhTempo;
        return (
            <ol className="jr">
                <li className="d">
                    <b>Dikirim</b>
                    {tgl(v.dikirim)}
                </li>
                <li className="p">
                    <b>Lunas</b>
                    {tgl(v.lunas)}
                </li>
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
                <li className="d">
                    <b>Dikirim</b>
                    {tgl(v.dikirim)}
                </li>
                <li className="d late">
                    <b>Jatuh tempo</b>
                    {tgl(v.jatuhTempo)}
                </li>
                <li className="t">
                    <b>Telat {v.telatHari} hari</b>hari ini
                </li>
                <li>
                    <b>Lunas</b>&nbsp;
                </li>
            </ol>
        );
    return (
        <ol className="jr">
            <li className="d">
                <b>Dikirim</b>
                {tgl(v.dikirim)}
            </li>
            <li className="n">
                <b>Hari ini</b>
                {tgl(hariIni)}
            </li>
            <li>
                <b>Jatuh tempo</b>
                {tgl(v.jatuhTempo)}
            </li>
            <li>
                <b>Lunas</b>&nbsp;
            </li>
        </ol>
    );
}

/**
 * Umur piutang (semua bulan): tagihan yang sudah dikirim dan belum lunas, dikelompokkan menurut lama telat dari
 * jatuh tempo. Totalnya sama dengan "Belum dibayar" di Beranda. Ringkas: nama toko sudah ada di daftar di atasnya (tooltip saja).
 */
function UmurPiutang({ umur }) {
    if (!umur.jumlah && !umur.belumDikirim.jumlah) return null;
    const lebar = (n) => `${(n / Math.max(1, umur.total)) * 100}%`;
    const RINGKAS = { belum: 'Belum ada yang telat.', t30: 'Tidak ada yang telat lebih dari 30 hari.', t60: 'Tidak ada yang telat lebih dari 60 hari.' };
    const terakhir = umur.kelompok.findLastIndex((k) => k.jumlah);
    const kosongUjung = terakhir >= 0 && terakhir < umur.kelompok.length - 1 ? RINGKAS[umur.kelompok[terakhir].kunci] : null;
    return (
        <section className="card ump" aria-labelledby="ump-j">
            <div className="ump-h">
                <span className="tile" aria-hidden="true">
                    <Ikon nama="hourglass" />
                </span>
                <div className="min-w-0">
                    <h2 id="ump-j">Umur piutang</h2>
                    <small>Dari semua bulan</small>
                </div>
                <div className="ump-t">
                    <b className="num">{rupiah(umur.total)}</b>
                    <small>{umur.jumlah} tagihan belum lunas</small>
                </div>
            </div>
            {umur.jumlah > 0 && (
                <span className="ump-b" aria-hidden="true">
                    {umur.kelompok.map((k) => k.total > 0 && <i key={k.kunci} data-k={k.kunci} style={{ width: lebar(k.total) }} />)}
                </span>
            )}
            <ul className="ump-l">
                {/* Kelompok kosong tidak diberi kotak sendiri; yang kosong di ujung diringkas jadi satu kalimat di bawah. */}
                {umur.kelompok
                    .filter((k) => k.jumlah)
                    .map((k) => (
                        <li key={k.kunci} title={k.toko.map((x) => `${x.nama} ${x.bulan}`).join(', ') || undefined}>
                            <span className="ump-k1">
                                <i data-k={k.kunci} aria-hidden="true" />
                                {k.label}
                            </span>
                            <b className="num">{k.jumlah ? rupiah(k.total) : '–'}</b>
                            <small>{k.jumlah ? `${k.jumlah} tagihan` : '\u00a0'}</small>
                        </li>
                    ))}
            </ul>
            {kosongUjung && <p className="ump-k">{kosongUjung}</p>}
            {umur.belumDikirim.jumlah > 0 && (
                <p className="ump-k">
                    {umur.belumDikirim.jumlah} tagihan senilai {rupiah(umur.belumDikirim.total)} belum dikirim ke tokonya.{' '}
                    {umur.belumDikirim.bulan.map((k) => (
                        <Link key={k.periode} className="lnk mr-2" href={route('persetujuan.index', { periode: k.periode })}>
                            Kirim tagihan {k.bulan}
                        </Link>
                    ))}
                </p>
            )}
        </section>
    );
}
