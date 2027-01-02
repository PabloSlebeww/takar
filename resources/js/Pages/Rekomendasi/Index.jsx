import { Link, router } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon from '@/Components/Takar/Ikon';
import Segmented from '@/Components/Takar/Segmented';
import { Stepper } from '@/Components/Takar/Isian';
import { KepalaHalaman, Kosong } from '@/Components/Takar/Halaman';
import { geraknyaDikurangi, usePanggil } from '@/lib/format';
import { WARUNG, mesinSiap, sudahDiputar, tandaiDiputar, tungguMesin } from '@/lib/tiga/muat';

const LV = [
    [0.45, 'Di bawah 45%'],
    [0.6, '45–59%'],
    [0.7, '60–69%'],
    [0.8, '70–79%'],
    [9, '80% ke atas'],
];
const tingkat = (r) => LV.findIndex(([m]) => r < m);
const jenisPeti = (q, des) => (q === 0 ? 'stop' : q > des ? 'up' : q < des ? 'down' : 'same');
const MAKS_PETI = 15;

/**
 * Kiriman berikutnya: usulan Januari per toko. Kiri: meja packing 3D + Daftar perubahan / Peta laku.
 * Kanan: panel toko dengan stepper per produk. Dock: satu aksi utama "Jadikan draf kiriman".
 */
export default function RekomendasiIndex(props) {
    // Dipisah dari halaman isinya: meja 3D butuh elemen yang hanya ada bila ada toko yang bisa dihitung.
    if (props.toko.some((t) => t.status === 'siap' && t.baris.length)) return <Usulan {...props} />;
    const sudahKirim = props.toko.length > 0;
    return (
        <TakarLayout halaman="rekomendasi" judul="Kiriman berikutnya">
            <KepalaHalaman judul="Kiriman berikutnya" atas={<KembaliKiriman />} />
            <Kosong
                ikon="motorbike"
                judul="Belum ada toko yang bisa dihitung"
                aksi={
                    <Link href={route(sudahKirim ? 'laporan.index' : 'kiriman.create')} className="btn ink">
                        <Ikon nama={sudahKirim ? 'scan-line' : 'plus'} />
                        {sudahKirim ? 'Isi laporan sisa' : 'Catat kiriman'}
                    </Link>
                }
            >
                Usulan dihitung dari laporan sisa {props.periode.sumber}. {sudahKirim ? 'Isi laporan toko yang sudah dititipi dulu.' : 'Catat kiriman dan laporan sisa dulu.'}
            </Kosong>
        </TakarLayout>
    );
}

function Usulan({ periode, produk, toko }) {
    const panggil = usePanggil();
    const P = useMemo(() => Object.fromEntries(produk.map((p) => [p.id, p])), [produk]);
    const bisa = useMemo(() => toko.filter((t) => t.status === 'siap' && t.baris.length), [toko]);
    const tunggu = toko.filter((t) => !(t.status === 'siap' && t.baris.length));

    // Toko yang sudah punya draf bulan tujuan mulai dari angka drafnya, supaya perubahan pemilik sebelumnya tidak tertimpa usulan.
    const [pakai, setPakai] = useState(() => Object.fromEntries(toko.filter((t) => t.draf).map((t) => [t.id, true]))); // default: semua kecuali berhenti
    const [ubah, setUbah] = useState(() => {
        const o = {};
        toko.forEach((t) => t.draf && t.baris.forEach((b) => {
            const q = t.draf.item[b.produkId] ?? 0;
            if (q !== b.usul) o[`${t.id}-${b.produkId}`] = q;
        }));
        return o;
    }); // `${tokoId}-${produkId}` → qty
    const [pilih, setPilih] = useState(null); // null = toko pertama di daftar "Perlu diubah"
    const [pilihP, setPilihP] = useState(null);
    const [tampil, setTampil] = useState(() => (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tampil') === 'peta' ? 'peta' : 'daftar'));
    const [lebih, setLebih] = useState(false);
    const [dibuat, setDibuat] = useState(false);
    const [kirim, setKirim] = useState(false);
    const [gagal, setGagal] = useState(false);
    const panel = useRef(null);
    const daftar = useRef(null);

    // Panel setinggi isinya. Kalau lebih tinggi dari ruang di atas dock, titik lengketnya dinaikkan supaya Total tetap bisa terlihat.
    useEffect(() => {
        const el = panel.current;
        const ukur = () => el.style.setProperty('--rk-t', `${Math.min(24, window.innerHeight - 134 - el.offsetHeight)}px`);
        const ro = new ResizeObserver(ukur);
        ro.observe(el);
        window.addEventListener('resize', ukur);
        return () => {
            ro.disconnect();
            window.removeEventListener('resize', ukur);
        };
    }, []);

    const dipakai = (t) => pakai[t.id] ?? !t.berhenti;
    const rekap = (t) => {
        const R = t.baris.map((b) => {
            const a = ubah[`${t.id}-${b.produkId}`];
            const n = a ?? b.usul;
            return { ...b, p: P[b.produkId] ?? { pendek: 'Produk', nama: 'Produk', ikon: 'package' }, n, adj: a != null, dariDraf: a != null && t.draf != null && (t.draf.item[b.produkId] ?? 0) === n };
        });
        const des = R.reduce((a, z) => a + z.kirim, 0);
        const jan = R.reduce((a, z) => a + z.n, 0);
        const base = R.filter((z) => z.usul !== z.kirim);
        const net = R.reduce((a, z) => a + z.usul - z.kirim, 0);
        const on = dipakai(t);
        return { t, R, des, jan, q: on ? jan : des, on, base, stop: t.berhenti, diff: Math.abs(net) * 1000 + base.reduce((a, z) => a + Math.abs(z.usul - z.kirim), 0), adj: R.some((z) => z.adj) };
    };
    const semua = bisa.map(rekap);
    // "Berubah" = usulan agen beda dari bulan ini, atau pemilik/draf sudah mengubah angkanya.
    const berubah = (r) => r.base.length > 0 || r.adj;
    const ganti = semua.filter((r) => berubah(r) && !r.stop).sort((a, b) => b.diff - a.diff);
    const henti = semua.filter((r) => r.stop);
    const tetap = semua.filter((r) => !berubah(r) && !r.stop);
    const aktif = semua.find((r) => r.t.id === pilih) ?? ganti[0] ?? semua[0];
    const qJ = semua.reduce((a, r) => a + r.q, 0);
    const qD = semua.reduce((a, r) => a + r.des, 0);
    const nBeda = semua.filter((r) => r.q !== r.des || (r.on && r.R.some((z) => z.n !== z.kirim))).length;
    const nIsi = semua.filter((r) => r.q > 0).length;
    const punyaDraf = semua.filter((r) => r.t.draf);

    const sunting = () => {
        setDibuat(false);
        setGagal(false);
    };
    const pilihToko = (id, produkId = null, gulir = true) => {
        setPilih(id);
        const r = semua.find((x) => x.t.id === id);
        setPilihP(produkId ?? r?.base[0]?.produkId ?? null);
        if (gulir && window.innerWidth < 1100) panel.current?.scrollIntoView({ behavior: geraknyaDikurangi() ? 'auto' : 'smooth', block: 'start' });
    };
    // Toko yang sedang disunting dikunci di panel, supaya urutan daftar yang bergeser tidak mengganti panel.
    const aturPakai = (id, v) => {
        setPilih((x) => x ?? aktif?.t.id ?? id);
        setPakai((x) => ({ ...x, [id]: v }));
        sunting();
    };
    const aturQty = (tid, pid, n) => {
        setPilih(tid);
        setUbah((x) => ({ ...x, [`${tid}-${pid}`]: Math.max(0, n) }));
        setPilihP(pid);
        sunting();
    };
    const kembalikan = (tid) => {
        setUbah((x) => Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith(`${tid}-`))));
        sunting();
    };
    const jadikanDraf = () => {
        setKirim(true);
        setGagal(false);
        const data = Object.fromEntries(semua.map((r) => [r.t.id, r.R.map((z) => ({ produkId: z.produkId, qty: r.on ? z.n : z.kirim }))]));
        // Koneksi putus atau server error: dock berubah jadi "Draf belum tersimpan", angka pemilik tetap.
        const lepas = [
            router.on('exception', (e) => (e.preventDefault(), setGagal(true))),
            router.on('invalid', (e) => (e.preventDefault(), setGagal(true))),
        ];
        router.post(
            route('rekomendasi.draf'),
            { toko: data },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => setDibuat(true),
                onError: () => setGagal(true),
                onFinish: () => {
                    lepas.forEach((f) => f());
                    setKirim(false);
                },
            },
        );
    };

    /* ── Meja packing: snapshot untuk mesin 3D dan kisi 2D ── */
    const petiToko = toko.slice(0, MAKS_PETI);
    const items = petiToko.map((t, i) => {
        const r = semua.find((x) => x.t.id === t.id);
        if (!r) return { i, id: t.id, name: t.nama, q: 0, des: 0, kind: 'wait' };
        return { i, id: t.id, name: t.nama, q: r.q, des: r.des, kind: jenisPeti(r.q, r.des) };
    });
    const selI = Math.max(0, items.findIndex((x) => x.id === aktif?.t.id));
    const snap = useRef(null);
    snap.current = { state: 'ok', items, sel: selI, done: dibuat, total: items.reduce((a, x) => a + x.q, 0), sumber: periode.sumber, tujuan: periode.tujuan };
    const pilihRef = useRef(null);
    pilihRef.current = (i) => items[i] && items[i].kind !== 'wait' && pilihToko(items[i].id);

    const [mode, setMode] = useState('tunggu');
    const [isi, setIsi] = useState(false);
    const stage = useRef(null);
    const api = useRef(null);
    useEffect(() => {
        const el = stage.current;
        el.classList.add('k3w');
        let hidup = true;
        const ro = new ResizeObserver(() => el.classList.toggle('kn', el.clientWidth < 720));
        ro.observe(el);
        const lepas = tungguMesin(
            (m) => {
                if (!hidup) return;
                if (m) {
                    api.current = m.pasangKiriman(el, {
                        ambil: () => snap.current,
                        tick: (o) => hidup && setIsi(Boolean(o.run)),
                        pilih: (i) => pilihRef.current(i),
                        sudahDiputar: sudahDiputar('kiriman'),
                    });
                    tandaiDiputar('kiriman');
                    setMode('tiga');
                } else setMode('2d');
                el.classList.remove('k3w');
            },
            (m) => {
                if (!hidup || !stage.current) return;
                ro.disconnect();
                api.current = m.pasangKiriman(stage.current, {
                    ambil: () => snap.current,
                    tick: (o) => hidup && setIsi(Boolean(o.run)),
                    pilih: (i) => pilihRef.current(i),
                    sudahDiputar: true,
                });
                setMode('tiga');
            },
        );
        return () => {
            hidup = false;
            lepas();
            ro.disconnect();
            mesinSiap()?.lepasKiriman(el);
            api.current = null;
        };
    }, []);
    const kunciPeti = JSON.stringify([items.map((x) => x.q + x.kind), selI, dibuat]);
    useEffect(() => {
        api.current?.sync();
    }, [kunciPeti, mode]);

    const c = { up: 0, same: 0, down: 0, stop: 0, wait: 0 };
    items.forEach((x) => c[x.kind]++);
    const sel = items[selI];
    const kalimat = (() => {
        if (isi) return `Mengisi ${items.filter((x) => x.kind !== 'wait').length} peti sesuai usulan ${periode.tujuan}…`;
        if (dibuat) return `Draf dibuat. ${items.filter((x) => x.kind !== 'wait' && x.q > 0).length} peti dimuat ke motor, menunggu dikirim.`;
        if (!sel || sel.kind === 'wait') return 'Pilih toko untuk melihat isi petinya.';
        const df = sel.q - sel.des;
        if (sel.kind === 'stop') return `${sel.name}: berhenti titip, petinya kosong.`;
        return df ? `${sel.name}: ${sel.q} pcs, ${df > 0 ? 'naik' : 'turun'} ${Math.abs(df)} dari ${periode.sumber}.` : `${sel.name}: ${sel.q} pcs, sama seperti ${periode.sumber}.`;
    })();

    return (
        <TakarLayout halaman="rekomendasi" judul="Kiriman berikutnya">
            <KepalaHalaman
                judul="Kiriman berikutnya"
                atas={<KembaliKiriman />}
                aksi={
                    <Segmented
                        label="Tampilan"
                        value={tampil}
                        onChange={setTampil}
                        options={[
                            { value: 'daftar', label: 'Daftar perubahan' },
                            { value: 'peta', label: 'Peta laku' },
                        ]}
                    />
                }
            >
                Usulan {periode.tujuan} dari penjualan {periode.sumber}
            </KepalaHalaman>

            <div className="grid rk">
                <div className="c8 kcol">
                    <section className="kst" ref={stage} aria-labelledby="k-j">
                        <div className="kpan">
                            <span className="kpl">
                                <Ikon nama="motorbike" />
                                Draf kiriman {periode.tujuan}
                            </span>
                            <h2 id="k-j">Meja packing</h2>
                            <div className="kact">
                                {mode === 'tiga' && isi && (
                                    <button type="button" className="btn w sm" onClick={() => api.current?.skip()}>
                                        <Ikon nama="skip-forward" />
                                        Lewati
                                    </button>
                                )}
                                {mode === 'tiga' && !isi && !dibuat && !geraknyaDikurangi() && (
                                    <button type="button" className="btn w sm" onClick={() => api.current?.play()}>
                                        <Ikon nama="rotate-ccw" />
                                        Isi ulang
                                    </button>
                                )}
                            </div>
                            <p className="now" role="status">
                                {kalimat}
                            </p>
                        </div>
                        <div className="k2d" aria-hidden="true">
                            {(() => {
                                const tb = items.filter((x) => x.kind !== 'wait');
                                const mx = Math.max(1, ...tb.map((x) => x.q));
                                return tb.map((x) => (
                                    <div key={x.id} className={`k2t ${x.i === selI ? 'sel' : ''}`} data-k={x.kind} style={{ '--f': (x.q / mx).toFixed(3) }}>
                                        <b>{x.kind === 'stop' ? 'Berhenti' : `${x.q} pcs`}</b>
                                        <small>{x.name}</small>
                                    </div>
                                ));
                            })()}
                        </div>
                        <ul className="klg" aria-label="Keterangan peti">
                            {[
                                ['up', 'Naik'],
                                ['same', 'Tetap'],
                                ['down', 'Turun'],
                                ['stop', 'Berhenti titip'],
                                ['wait', 'Belum bisa dihitung'],
                            ]
                                .filter(([k]) => c[k] || (k !== 'stop' && k !== 'wait'))
                                .map(([k, l]) => (
                                    <li key={k} data-k={k}>
                                        {l} <b>{c[k]}</b>
                                    </li>
                                ))}
                            <li data-k="pk">1 pak = 5 pcs</li>
                        </ul>
                    </section>

                    <section className="card" ref={daftar}>
                        {tampil === 'daftar' ? (
                            <>
                                <div className="ch">
                                    <span className="tile"><Ikon nama="list-checks" /></span>
                                    <div>
                                        <h2>Perlu diubah</h2>
                                        <small>{ganti.length} toko. Tanpa centang, jumlahnya tetap seperti {periode.sumber}.</small>
                                    </div>
                                </div>
                                {punyaDraf.length > 0 && !dibuat && (
                                    <p className="rwait rk-draf">
                                        <Ikon nama="file-text" />
                                        <span>
                                            {daftarNama(punyaDraf.map((r) => r.t.nama))} sudah punya draf. Drafnya ikut diperbarui.
                                        </span>
                                    </p>
                                )}
                                {ganti.length ? (
                                    <div className="rg">
                                        {ganti.map((r) => (
                                            <BarisToko key={r.t.id} r={r} aktif={r.t.id === aktif?.t.id} onPilih={() => pilihToko(r.t.id)} onPakai={(v) => aturPakai(r.t.id, v)} sumber={periode.sumber} />
                                        ))}
                                    </div>
                                ) : (
                                    <p className="emp2">Tidak ada kiriman yang perlu diubah.</p>
                                )}
                                {henti.length > 0 && (
                                    <>
                                        <div className="rsec">
                                            Disarankan berhenti titip<span>{henti.length}</span>
                                        </div>
                                        <p className="rsub">Centang kalau {panggil} setuju berhenti.</p>
                                        <div className="rg">
                                            {henti.map((r) => (
                                                <BarisToko key={r.t.id} r={r} aktif={r.t.id === aktif?.t.id} onPilih={() => pilihToko(r.t.id)} onPakai={(v) => aturPakai(r.t.id, v)} sumber={periode.sumber} />
                                            ))}
                                        </div>
                                    </>
                                )}
                                {tetap.length > 0 && (
                                    <>
                                        <button type="button" className="rmore" aria-expanded={lebih} onClick={() => setLebih(!lebih)}>
                                            <Ikon nama="chevron-down" />
                                            {tetap.length} toko tetap seperti {periode.sumber}
                                        </button>
                                        {lebih && (
                                            <div className="rg">
                                                {tetap.map((r) => (
                                                    <BarisToko key={r.t.id} r={r} aktif={r.t.id === aktif?.t.id} onPilih={() => pilihToko(r.t.id)} onPakai={(v) => aturPakai(r.t.id, v)} sumber={periode.sumber} />
                                                ))}
                                            </div>
                                        )}
                                    </>
                                )}
                                {tunggu.length > 0 && (
                                    <p className="rwait">
                                        <Ikon nama="clock" />
                                        <span>
                                            {daftarNama(tunggu.map((t) => t.nama))} belum bisa dihitung, laporannya belum beres.{' '}
                                            <Link href={route('laporan.index')} className="lnk">
                                                Buka laporan sisa
                                            </Link>
                                        </span>
                                    </p>
                                )}
                            </>
                        ) : (
                            <>
                                <div className="ch">
                                    <span className="tile"><Ikon nama="grid-3x3" /></span>
                                    <div>
                                        <h2>Laku per toko dan produk</h2>
                                        <small>Persen titipan yang terjual di {periode.sumber}</small>
                                    </div>
                                </div>
                                <div className="hm-g">
                                    <div className="hm" style={{ gridTemplateColumns: `minmax(92px,1.5fr) repeat(${produk.length}, minmax(30px,1fr))` }}>
                                        <span />
                                        {produk.map((p) => (
                                            <span key={p.id} className="hh">
                                                <Ikon nama={p.ikon} />
                                                <span>{p.pendek}</span>
                                            </span>
                                        ))}
                                        {toko.map((t) => {
                                            const r = semua.find((x) => x.t.id === t.id);
                                            const on = r && r.t.id === aktif?.t.id;
                                            return [
                                                <span key={`n${t.id}`} className={`hrl ${on ? 'on' : ''}`} title={t.nama}>
                                                    {t.nama}
                                                </span>,
                                                ...produk.map((p) => {
                                                    if (!r) return <span key={`${t.id}-${p.id}`} className="hc na" title={`${t.nama}: ${t.status === 'janggal' ? 'laporan ditahan' : 'belum lapor'}`} />;
                                                    const b = r.R.find((z) => z.produkId === p.id);
                                                    if (!b) return <span key={`${t.id}-${p.id}`} className="hc na" title={`${t.nama} · ${p.nama}: tidak dititip`} />;
                                                    const pc = Math.round(b.laku * 100);
                                                    return (
                                                        <button
                                                            key={`${t.id}-${p.id}`}
                                                            type="button"
                                                            className={`hc l${tingkat(b.laku)} ${on ? 'row' : ''} ${on && pilihP === p.id ? 'on' : ''}`}
                                                            aria-label={`${t.nama}, ${p.nama}: ${pc}% laku`}
                                                            title={`${t.nama} · ${p.nama}: ${pc}% laku`}
                                                            onClick={() => pilihToko(t.id, p.id)}
                                                        >
                                                            {on ? `${pc}%` : ''}
                                                        </button>
                                                    );
                                                }),
                                            ];
                                        })}
                                    </div>
                                </div>
                                <div className="hleg">
                                    {LV.map(([, l], k) => (
                                        <span key={k}>
                                            <i className={`hc l${k}`} />
                                            {l}
                                        </span>
                                    ))}
                                    <span>
                                        <i className="hc na" />
                                        Belum ada laporan
                                    </span>
                                </div>
                            </>
                        )}
                    </section>
                </div>

                <aside className="card c4 sticky rk-p" ref={panel} aria-label="Detail kiriman toko">
                    {aktif ? (
                        <>
                            <div className="ch">
                                <span className={`av ${aktif.stop ? 'w' : ''}`} dangerouslySetInnerHTML={{ __html: WARUNG }} />
                                <div>
                                    <h2>{aktif.t.nama}</h2>
                                    <small>
                                        {aktif.t.area} · {aktif.t.draf ? `draf ${aktif.t.draf.kode}` : `kiriman ${periode.tujuan}`}
                                    </small>
                                </div>
                            </div>
                            <div className="swr">
                                <div id={`swl${aktif.t.id}`}>
                                    <b>Pakai usulan agen</b>
                                    {!aktif.on && <small>{`Sama seperti ${periode.sumber}`}</small>}
                                </div>
                                <button type="button" className="sw" role="switch" aria-checked={aktif.on} aria-labelledby={`swl${aktif.t.id}`} onClick={() => aturPakai(aktif.t.id, !aktif.on)}>
                                    <i />
                                </button>
                            </div>
                            <div className={`ux ${aktif.on ? '' : 'off'}`}>
                                {aktif.R.map((z) => (
                                    <div key={z.produkId} className={`uxr ${z.produkId === pilihP ? 'on' : ''} ${z.n !== z.kirim ? 'beda' : ''}`}>
                                        <span className="tile"><Ikon nama={z.p.ikon} /></span>
                                        <div>
                                            <b>{z.p.nama}</b>
                                            <small>
                                                {z.adj ? `${Math.round(z.laku * 100)}% laku${z.dariDraf ? '' : ` · diubah ${panggil}`}` : z.alasan}
                                            </small>
                                        </div>
                                        <div className="uxn">
                                            <small>
                                                {periode.sumber.slice(0, 3)} {z.kirim} pcs
                                            </small>
                                            <Stepper kecil value={aktif.on ? z.n : z.kirim} onChange={(n) => aturQty(aktif.t.id, z.produkId, n)} label={`Kiriman ${periode.tujuan} ${z.p.nama}`} disabled={!aktif.on} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="utot">
                                <small>
                                    Total {periode.tujuan}
                                    <br />
                                    {periode.sumber} {aktif.des} pcs
                                </small>
                                <b>{aktif.q} pcs</b>
                            </div>
                            {aktif.adj && aktif.on && (
                                <button type="button" className="btn gh sm" onClick={() => kembalikan(aktif.t.id)}>
                                    <Ikon nama="undo-2" />
                                    Kembalikan ke usulan agen
                                </button>
                            )}
                        </>
                    ) : (
                        <p className="emp2">Usulan muncul setelah laporan sisa {periode.sumber} masuk.</p>
                    )}
                </aside>

                {semua.length > 0 && (
                    <div className="dock rk-dock">
                        {gagal ? (
                            <>
                                <div className="ring ic warn">
                                    <b><Ikon nama="wifi-off" /></b>
                                </div>
                                <span className="t">
                                    <b>Draf belum tersimpan</b>Periksa koneksi lalu coba lagi
                                </span>
                                <button type="button" className="btn acc lg" onClick={jadikanDraf} disabled={kirim}>
                                    <Ikon nama="rotate-ccw" />
                                    Coba lagi
                                </button>
                            </>
                        ) : dibuat ? (
                            <>
                                <div className="ring done">
                                    <b><Ikon nama="check" /></b>
                                </div>
                                <span className="t">
                                    <b>Draf kiriman {periode.tujuan} dibuat</b>
                                    {nIsi} toko · {qJ} pcs
                                </span>
                                <Link className="btn w rk-lihat" href={route('kiriman.index')}>
                                    Lihat kiriman
                                </Link>
                                <button type="button" className="btn w" onClick={() => setDibuat(false)}>
                                    Ubah lagi
                                </button>
                            </>
                        ) : (
                            <>
                                <div className="ring ic">
                                    <b><Ikon nama="motorbike" /></b>
                                </div>
                                <span className="t">
                                    <b>
                                        {nBeda} toko berubah<span className="h-m"> dari {periode.sumber}</span>
                                    </b>
                                    {periode.tujuan} {qJ} pcs<span className="h-m"> · {periode.sumber} {qD} pcs</span>
                                    {punyaDraf.length > 0 && <span className="h-m"> · {punyaDraf.length} draf diperbarui</span>}
                                </span>
                                <button type="button" className="btn acc lg" onClick={jadikanDraf} disabled={kirim}>
                                    {kirim ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="motorbike" />}
                                    <span>
                                        Jadikan draf<span className="h-m"> kiriman</span>
                                    </span>
                                </button>
                            </>
                        )}
                    </div>
                )}
            </div>
        </TakarLayout>
    );
}

const daftarNama = (n) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} dan ${n[n.length - 1]}` : n[0] ?? '');

function KembaliKiriman() {
    return (
        <Link href={route('kiriman.index')} className="ph-back">
            <Ikon nama="arrow-left" />
            Kiriman
        </Link>
    );
}

function BarisToko({ r, aktif, onPilih, onPakai, sumber }) {
    const beda = r.R.filter((z) => z.n !== z.kirim);
    return (
        <div className={`rr ${aktif ? 'on' : ''} ${r.on ? '' : 'off'}`} onClick={onPilih}>
            <button
                type="button"
                className={`ck ${r.on ? 'on' : ''}`}
                role="checkbox"
                aria-checked={r.on}
                aria-label={`Pakai usulan untuk ${r.t.nama}`}
                onClick={(e) => {
                    e.stopPropagation();
                    onPakai(!r.on);
                }}
            >
                <svg className="cks" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
            </button>
            <span className={`av ${r.stop ? 'w' : ''}`} dangerouslySetInnerHTML={{ __html: WARUNG }} />
            <div className="rrm">
                <button type="button" className="rrn" aria-current={aktif ? 'true' : undefined} onClick={(e) => (e.stopPropagation(), onPilih())}>
                    {r.t.nama}
                </button>
                <small>{r.t.area}</small>
                <div className="chs">
                    {r.stop ? (
                        <span className="chg dn alasan-henti">
                            <Ikon nama="octagon-x" />
                            Laku di bawah 30% tiga bulan
                        </span>
                    ) : beda.length ? (
                        <>
                            {beda.slice(0, 3).map((z) => {
                                const naik = z.n > z.kirim;
                                const jauh = z.n < z.kirim * 0.7;
                                return (
                                    <span key={z.produkId} className={`chg ${naik ? 'up' : jauh ? 'dn' : ''}`}>
                                        <Ikon nama={naik ? 'arrow-up' : 'arrow-down'} />
                                        {z.p.pendek} {z.kirim} → {z.n}
                                    </span>
                                );
                            })}
                            {beda.length > 3 && <span className="chg">+{beda.length - 3} lainnya</span>}
                        </>
                    ) : (
                        <span className="chg">Sama seperti {sumber}</span>
                    )}
                </div>
            </div>
            <div className="rt">
                <b>
                    {r.des} → {r.on ? r.jan : r.des} pcs
                </b>
                <small>
                    {r.on
                        ? r.jan === r.des
                            ? 'tetap'
                            : `${r.jan > r.des ? 'naik' : 'turun'} ${Math.abs(r.jan - r.des)} pcs`
                        : r.stop
                          ? 'belum diputuskan'
                          : `pakai jumlah ${sumber}`}
                </small>
            </div>
        </div>
    );
}
