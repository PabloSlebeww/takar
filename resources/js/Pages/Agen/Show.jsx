import { Link, router } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import BukaTutup from '@/Components/Takar/BukaTutup';
import Ikon from '@/Components/Takar/Ikon';
import AgentMascot from '@/Components/Takar/AgentMascot';
import { KepalaHalaman } from '@/Components/Takar/Halaman';
import { BULAN, geraknyaDikurangi, ribuan, rupiah, usePanggil } from '@/lib/format';
import { WARUNG, esc, mesinSiap, sudahDiputar, tandaiDiputar, tungguMesin } from '@/lib/tiga/muat';
import { IKON_ALAT, STATUS_TUGAS } from '@/lib/agen';

/* Urutan kunjungan maskot mengikuti jalan melingkar di pulau (indeks tempat warung). */
const TUR = [0, 1, 2, 3, 6, 7, 13, 11, 10, 9, 8, 5, 4, 12, 14];
const ALAT_TUR = ['cek_selisih', 'hitung_rekomendasi'];
const LANGKAH_MS = 850;
const TERBANG = 650;
const KUNJUNG = 1500;

/**
 * Tayangan kerja agen: langkah dimainkan satu per satu begitu tercatat, lalu menunggu langkah berikutnya selama
 * agen masih bekerja. Di langkah pemeriksaan maskot mengunjungi tiap toko (tayangan ulang hasil yang dihitung
 * serentak). "Lewati" hanya menghentikan tayangan; agen tetap bekerja.
 */
function useTayangan(tugas, jumlahToko) {
    const n = tugas.langkah.length;
    const bekerja = tugas.status === 'jalan';
    const gagal = tugas.status === 'gagal';
    const iTur = tugas.langkah.findIndex((l) => ALAT_TUR.includes(l.tool));
    const tur = useMemo(() => TUR.filter((i) => i < jumlahToko), [jumlahToko]);
    // Keadaan tanpa tayangan: semua langkah yang ada sudah tampil; masih "running" selama agen bekerja.
    const akhir = useCallback(() => ({ done: n, running: bekerja, main: false, agErr: gagal ? n : -1, cur: -1, vis: new Set(tur) }), [n, bekerja, gagal, tur]);
    const [s, setS] = useState(akhir);
    const timer = useRef([]);
    const henti = () => {
        timer.current.forEach(clearTimeout);
        timer.current = [];
    };

    const putar = useCallback(() => {
        henti();
        setS(geraknyaDikurangi() ? akhir() : { done: 0, running: true, main: true, agErr: -1, cur: -1, vis: new Set() });
    }, [akhir]);

    // Mesin tayangan: satu langkah per putaran; timer kosong = siap memainkan langkah berikutnya.
    useEffect(() => {
        if (!s.main || timer.current.length) return;
        let t = 0;
        const at = (ms, fn) => {
            t += ms;
            timer.current.push(setTimeout(fn, t));
        };
        const lanjut = (ms, ubah) =>
            at(ms, () => {
                timer.current = [];
                setS(ubah);
            });
        if (s.done < n) {
            const i = s.done;
            if (i === iTur) {
                tur.forEach((j, k) => {
                    at(k === 0 ? 450 : 0, () => setS((x) => ({ ...x, cur: j })));
                    at(TERBANG, () => setS((x) => ({ ...x, vis: new Set([...x.vis, j]) })));
                    t += KUNJUNG - TERBANG;
                });
                lanjut(300, (x) => ({ ...x, cur: -1, done: i + 1 }));
            } else {
                lanjut(LANGKAH_MS, (x) => ({ ...x, done: i + 1 }));
            }
        } else if (!bekerja) {
            lanjut(gagal ? 400 : 0, () => akhir());
        }
        // Selain itu agen masih memilih langkah berikutnya: polling membawa langkah baru (n berubah).
    }, [s.main, s.done, n, bekerja, gagal, iTur, tur, akhir]);

    const lewati = useCallback(() => {
        henti();
        setS(akhir());
    }, [akhir]);

    // Data tugas berubah (polling) saat tayangan tidak diputar: tampilkan keadaan terbarunya.
    useEffect(() => {
        setS((x) => (x.main ? x : akhir()));
    }, [akhir]);
    useEffect(() => henti, []);

    return { ...s, iTur, tur, putar, lewati };
}

/** Kunci per tugas: pindah ke tugas lain memulai panggung dan tayangan dari awal. */
export default function AgenShow(props) {
    return <DetailTugas key={props.tugas.id} {...props} />;
}

function DetailTugas({ tugas, toko, lebih, legenda, serah }) {
    const panggil = usePanggil();
    const tay = useTayangan(tugas, toko.length);
    const { done, running, agErr, cur, vis, iTur } = tay;
    const n = tugas.langkah.length;
    const selesai = !running && done >= n;
    const gagal = agErr >= 0;
    const [mode, setMode] = useState('tunggu'); // tunggu | tiga | 2d
    const [buka, setBuka] = useState(-1);
    const stage = useRef(null);
    const bot = useRef(null);
    const api = useRef(null);
    const mulaiTayang = useRef(false);

    const laneOf = (i) => ((done > iTur && iTur >= 0) || (selesai && !gagal) || vis.has(i) ? toko[i].lane : 0);
    const lanes = toko.map((_, i) => laneOf(i));
    const perLane = [0, 1, 2, 3].map((k) => lanes.filter((l) => l === k).length);
    const totalSiap = toko.reduce((a, x, i) => a + (lanes[i] === 1 ? x.total : 0), 0);
    const dicek = iTur >= 0 && done > iTur ? toko.length : vis.size;
    const urutanTur = cur >= 0 ? tay.tur.indexOf(cur) + 1 : 0;

    const kalimat = (() => {
        if (gagal) {
            // Kalimat pertama pesan galat; tanpa langkah sama sekali (perintah ditolak model) tidak menyebut nomor langkah.
            const sebab = (tugas.galat ?? '').split('. ')[0].replace(/\.$/, '');
            return `Agen berhenti${agErr > 0 ? ` di langkah ${agErr + 1}` : ''}. ${sebab}.`;
        }
        if (running) {
            const l = tugas.langkah[done];
            if (!l) return done === 0 ? 'Membaca perintah…' : 'Memilih langkah berikutnya…';
            if (done === iTur && cur >= 0) return `Memeriksa toko ${urutanTur} dari ${toko.length}: ${toko[cur].nama}…`;
            return (
                {
                    ambil_pengiriman: tugas.bulan ? `Mengambil data kiriman ${tugas.bulan}…` : 'Mengambil data kiriman…',
                    ambil_laporan_sisa: toko.length ? `Membaca laporan sisa ${toko.length} toko…` : 'Membaca laporan sisa…',
                    hitung_rekap: 'Menghitung terjual dan tagihan tiap toko…',
                    cek_selisih: 'Memeriksa selisih yang janggal…',
                    buat_draf_invoice: 'Membuat draf tagihan…',
                    ajukan_persetujuan: `Mengajukan tagihan ke ${panggil}…`,
                    hitung_rekomendasi: 'Menghitung usulan kiriman tiap toko…',
                    rincian_toko: 'Melihat angka per toko…',
                    rincian_produk: 'Melihat angka per produk…',
                    ringkas: 'Menulis ringkasan…',
                }[l.tool] ?? 'Bekerja…'
            );
        }
        if (!selesai) return 'Siap bekerja.';
        if (tugas.jenis === 'umum') return tugas.hasil;
        if (tugas.jenis === 'rekomendasi') return `Selesai. Usulan kiriman ${namaBulanDepan(tugas.periode)} siap ${panggil} periksa.`;
        // Tidak ada draf yang dibuat sejak awal (misalnya toko yang diminta belum lapor): tampilkan alasannya.
        if (!serah.draf && tugas.langkah.findLast((l) => l.tool === 'buat_draf_invoice')?.output?.dibuat === 0) return tugas.hasil;
        return serah.draf ? `Selesai. ${serah.draf} tagihan menunggu keputusan ${panggil}.` : 'Selesai. Semua tagihan sudah diputuskan.';
    })();
    const keadaanBot = gagal ? 'warn' : running ? 'work' : selesai && (serah.draf === 0 || tugas.jenis !== 'tagih') ? 'happy' : selesai ? 'wait' : 'idle';
    const status = gagal ? STATUS_TUGAS.gagal : running ? STATUS_TUGAS.jalan : tugas.status === 'jalan' ? STATUS_TUGAS.jalan : STATUS_TUGAS[tugas.status];

    // Snapshot untuk mesin 3D (pengganti window.agSnap di sampel).
    const snap = useRef(null);
    snap.current = {
        done,
        running,
        agErr,
        cur,
        lane: lanes,
        st: toko.map((x) => (x.tolak ? 'tolak' : x.luar ? 'luar' : '')),
        n: toko.map((x) => x.nama),
        shop: WARUNG,
        bub:
            cur >= 0 && vis.has(cur)
                ? { k: `v${cur}${toko[cur].nada}`, t: toko[cur].nada, h: `<b>${esc(toko[cur].nama)}</b><span class="v">${esc(toko[cur].teks)}</span>` }
                : null,
    };

    // Panggung: tunggu three.js (≤ 3,5 dtk), lalu pulau 3D atau cadangan 2D.
    useEffect(() => {
        const el = stage.current;
        el.classList.add('k3w');
        let hidup = true;
        const pasang = (m) => {
            if (!hidup || !stage.current) return;
            api.current = m.pasangAgen(stage.current, { ambil: () => snap.current, bot: bot.current });
            stage.current.classList.remove('k3w');
            setMode('tiga');
        };
        const lepas = tungguMesin(
            (m) => {
                if (!hidup) return;
                if (m) pasang(m);
                else {
                    el.classList.remove('k3w');
                    setMode('2d');
                }
            },
            // Tiba terlambat: jangan ganti panggung di tengah tayangan.
            (m) => {
                const coba = () => {
                    if (!hidup) return;
                    if (snap.current.running) setTimeout(coba, 600);
                    else pasang(m);
                };
                coba();
            },
        );
        return () => {
            hidup = false;
            lepas();
            mesinSiap()?.lepasAgen(el);
            api.current = null;
        };
    }, []);

    useEffect(() => {
        api.current?.sync();
    });

    // Tayangan diputar sekali: saat tugas masih berjalan dan belum pernah diputar di tab ini.
    useEffect(() => {
        if (mode === 'tunggu' || mulaiTayang.current) return;
        mulaiTayang.current = true;
        const kunci = `tugas:${tugas.id}`;
        if (tugas.status === 'jalan' && !sudahDiputar(kunci)) {
            tandaiDiputar(kunci);
            tay.putar();
        }
    }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

    // Polling tiap 2 dtk selama agen sungguhan masih bekerja.
    useEffect(() => {
        if (tugas.status !== 'jalan') return undefined;
        const t = setInterval(() => router.reload({ only: ['tugas', 'toko', 'lebih', 'legenda', 'serah'] }), 2000);
        return () => clearInterval(t);
    }, [tugas.status]);

    // Begitu agen selesai, angka di menu dan notifikasi ikut diperbarui (jumlah tagihannya baru berubah).
    const statusLama = useRef(tugas.status);
    useEffect(() => {
        if (statusLama.current === 'jalan' && tugas.status !== 'jalan') router.reload({ only: ['aplikasi'] });
        statusLama.current = tugas.status;
    }, [tugas.status]);

    const jalankanLagi = () => router.post(route('agen.store'), { instruksi: tugas.instruksi });

    const tombolUtama = (() => {
        if (!selesai) return null;
        if (gagal)
            return (
                <button type="button" className="btn acc" onClick={jalankanLagi}>
                    <Ikon nama="rotate-ccw" />
                    Jalankan lagi
                </button>
            );
        // Tidak ada yang bisa direkap sebelum kirimannya dicatat.
        if (!serah.draf && tugas.perluKiriman)
            return (
                <Link className="btn acc" href={route('kiriman.create')}>
                    <Ikon nama="motorbike" />
                    Catat kiriman
                </Link>
            );
        if (tugas.jenis === 'umum') return null;
        if (tugas.jenis === 'rekomendasi')
            return (
                <Link className="btn acc" href={route('rekomendasi.index')}>
                    Lihat usulan kiriman
                    <Ikon nama="arrow-right" />
                </Link>
            );
        return serah.draf ? (
            <Link className="btn acc" href={route('persetujuan.index')}>
                Buka persetujuan
                <Ikon nama="arrow-right" />
            </Link>
        ) : (
            <Link className="btn acc" href={route('tagihan.index', { periode: tugas.periode })}>
                Lihat tagihan
                <Ikon nama="arrow-right" />
            </Link>
        );
    })();

    const maskot = <AgentMascot size={54} glow state={keadaanBot} fill={n ? done / n : 0} />;

    return (
        <TakarLayout halaman="agen" judul={`Tugas #${tugas.id}`}>
            <KepalaHalaman
                judul={`Tugas #${tugas.id}`}
                atas={
                    <Link href={route('agen.index')} className="ph-back">
                        <Ikon nama="arrow-left" />
                        Agen
                    </Link>
                }
            />

            <div className="ag-w">
                <section className="stage" ref={stage} data-s={gagal ? 'err' : ''} aria-label="Agen bekerja">
                    {mode !== '2d' && (
                        <div id="agBot" className="stg-bot" ref={bot}>
                            {maskot}
                        </div>
                    )}
                    <div className="stg-top">
                        {mode === '2d' && <div className="stg-bot">{maskot}</div>}
                        <div className="stg-m">
                            <span className="pl glass">
                                <Ikon nama="hash" />
                                Tugas {tugas.id} · dimulai {tugas.mulai.slice(11, 16).replace(':', '.')}
                            </span>
                            <h1 className="quote">“{tugas.instruksi}”</h1>
                            <p className="now" role="status" aria-live="polite">
                                {kalimat}
                            </p>
                        </div>
                        <div className="stg-act">
                            <span className={`pl ${gagal ? 'bad' : 'glass'}`}>
                                <Ikon nama={status.ikon} className={running ? 'pg-spin' : undefined} />
                                {status.label}
                            </span>
                            {tay.main ? (
                                <button type="button" className="btn w sm" onClick={tay.lewati}>
                                    <Ikon nama="skip-forward" />
                                    Lewati tayangan
                                </button>
                            ) : (
                                !running &&
                                !geraknyaDikurangi() && (
                                    <button type="button" className="btn w sm" onClick={tay.putar}>
                                        <Ikon nama="rotate-ccw" />
                                        Putar ulang
                                    </button>
                                )
                            )}
                            {running && mode === 'tiga' && iTur >= 0 && (
                                <div className="agp">
                                    <span>
                                        {dicek} dari {toko.length} toko dicek
                                    </span>
                                    <i>
                                        <em style={{ width: `${toko.length ? (dicek / toko.length) * 100 : 0}%` }} />
                                    </i>
                                </div>
                            )}
                            {tombolUtama && <span className="ag-go2">{tombolUtama}</span>}
                        </div>
                    </div>
                    <div className="lanes ready" aria-hidden="true">
                        {legenda.map((l, k) => (
                            <div key={k} className={`ln ${perLane[k] ? '' : 'mt'}`} data-ln={k}>
                                <div className="lh">
                                    <b>{l}</b>
                                    <span>{k === 1 && perLane[1] && totalSiap ? `${perLane[1]} · ${rupiah(totalSiap)}` : perLane[k]}</span>
                                </div>
                                <div className="la">
                                    {toko.map((x, i) =>
                                        lanes[i] === k ? (
                                            <span
                                                key={x.id}
                                                className={`tok l${k} ${x.tolak ? 'rj' : ''}`}
                                                title={x.nama}
                                                dangerouslySetInnerHTML={{ __html: WARUNG }}
                                            />
                                        ) : null,
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>

            <div className="grid ag-g">
                <section className="card c8" aria-labelledby="jk-j">
                    <div className="ch">
                        <span className="tile">
                            <Ikon nama="list-checks" />
                        </span>
                        <div>
                            <h2 id="jk-j">Jejak kerja</h2>
                            <small>Semua angka dihitung sistem, bukan AI.</small>
                        </div>
                        <div className="r bud2">
                            <div className="s" aria-hidden="true">
                                {Array.from({ length: running ? tugas.batas : n + (gagal ? 1 : 0) }, (_, i) => (
                                    <i
                                        key={i}
                                        className={
                                            i < done ? 'on' : i === done && running ? 'run' : i === agErr ? 'ag-x' : i >= n + (gagal ? 1 : 0) ? 'free' : ''
                                        }
                                    />
                                ))}
                            </div>
                            {running ? `Langkah ${done}, paling banyak ${tugas.batas}` : `${done} langkah, ${gagal ? 'berhenti' : 'selesai'}`}
                        </div>
                    </div>
                    <JejakKerja
                        tugas={tugas}
                        done={done}
                        running={running}
                        agErr={agErr}
                        cur={cur}
                        toko={toko}
                        kalimat={kalimat}
                        buka={buka}
                        setBuka={setBuka}
                        serah={serah}
                    />
                </section>

                <aside className="card c4 fd sticky" aria-labelledby="fd-j">
                    <div className="ch">
                        <span className="tile">
                            <Ikon nama="search-check" />
                        </span>
                        <h2 id="fd-j">Yang ditemukan agen</h2>
                    </div>
                    <Temuan tugas={tugas} toko={toko} lanes={lanes} selesai={selesai} gagal={gagal} running={running} lebih={lebih} onLagi={jalankanLagi} />
                </aside>
            </div>
        </TakarLayout>
    );
}

function namaBulanDepan(periode) {
    return periode ? BULAN[Number(periode.slice(5, 7)) - 1] : '';
}

function jam(mulai, tambahMs) {
    const d = new Date(`${mulai.replace(' ', 'T')}`);
    d.setMilliseconds(d.getMilliseconds() + tambahMs);
    const p = (x) => String(x).padStart(2, '0');
    return `${p(d.getHours())}.${p(d.getMinutes())}.${p(d.getSeconds())}`;
}

const sorot = (o) =>
    esc(JSON.stringify(o, null, 2))
        .replace(/&quot;([^&]+?)&quot;:/g, '<span class="k">"$1"</span>:')
        .replace(/: &quot;(.*?)&quot;/g, ': <span class="s">"$1"</span>')
        .replace(/: (\d+)/g, ': <span class="nm">$1</span>');

function Karya({ l }) {
    const o = l.output ?? {};
    switch (l.tool) {
        case 'ambil_pengiriman':
            return (
                <div className="art">
                    {[
                        [o.pengiriman, 'kiriman'],
                        [ribuan(o.pcs ?? 0), 'pcs'],
                        [o.toko, 'toko'],
                    ].map(([b, t]) => (
                        <span key={t}>
                            <b>{b}</b>
                            {t}
                        </span>
                    ))}
                </div>
            );
        case 'ambil_laporan_sisa': {
            const semua = (o.sudahLapor ?? 0) + (o.belumLapor?.length ?? 0);
            return (
                <div className="prog" role="img" aria-label={`${o.sudahLapor} dari ${semua} toko sudah lapor`}>
                    <i style={{ '--w': `${semua ? (o.sudahLapor / semua) * 100 : 0}%` }} />
                </div>
            );
        }
        case 'hitung_rekap':
            return (
                <div className="fx">
                    <span>stok awal</span>
                    <em>+</em>
                    <span>kirim</span>
                    <em>−</em>
                    <span>sisa</span>
                    <em>−</em>
                    <span>retur</span>
                    <em>=</em>
                    <span className="k">terjual</span>
                </div>
            );
        case 'cek_selisih': {
            const j = o.janggal?.[0];
            if (!j) return null;
            return (
                <div className="cmp">
                    <div>
                        <small>Sisa + retur</small>
                        <span className="bar w" style={{ '--w': '100%' }} />
                        <b>{j.lapor}</b>
                    </div>
                    <div>
                        <small>Stok + kirim</small>
                        <span className="bar" style={{ '--w': `${Math.round((j.stok / Math.max(1, j.lapor)) * 100)}%` }} />
                        <b>{j.stok}</b>
                    </div>
                    <p>{j.toko} melaporkan sisa lebih banyak dari barang yang ada, jadi tagihannya ditahan.</p>
                </div>
            );
        }
        case 'buat_draf_invoice':
            return (
                <div className="art">
                    <span>
                        <b>{o.dibuat}</b>draf
                    </span>
                    <span>
                        <b>{rupiah(o.total ?? 0)}</b>total
                    </span>
                </div>
            );
        case 'rincian_toko': {
            const atas = (o.rincian ?? []).filter((r) => r.total != null).slice(0, 3);
            return atas.length > 1 ? (
                <div className="art">
                    {atas.map((r) => (
                        <span key={r.toko}>
                            <b>{rupiah(r.total)}</b>
                            {r.toko}
                        </span>
                    ))}
                </div>
            ) : null;
        }
        case 'rincian_produk': {
            const atas = (o.rincian ?? []).slice(0, 3);
            return atas.length > 1 ? (
                <div className="art">
                    {atas.map((r) => (
                        <span key={r.produk}>
                            <b>{ribuan(r.terjual)} pcs</b>
                            {r.produk}
                        </span>
                    ))}
                </div>
            ) : null;
        }
        case 'hitung_rekomendasi':
            return (
                <div className="art">
                    <span>
                        <b>{o.naik}</b>naik
                    </span>
                    <span>
                        <b>{o.turun}</b>turun
                    </span>
                    <span>
                        <b>{ribuan(o.pcs ?? 0)}</b>pcs usulan
                    </span>
                </div>
            );
        default:
            return null;
    }
}

function JejakKerja({ tugas, done, running, agErr, kalimat, buka, setBuka, serah }) {
    const panggil = usePanggil();
    const L = tugas.langkah;
    const sisa = [];
    let ms = 0;
    const isi = [];
    L.forEach((l, i) => {
        const mulaiMs = ms;
        ms += l.durasiMs;
        const st = i < done ? 'done' : i === done && running ? 'run' : 'wait';
        if (st === 'wait') return sisa.push(l);
        if (st === 'done' && l.tool === 'ajukan_persetujuan') {
            isi.push(
                <div key={i} className="hand">
                    <span className="tile">
                        <Ikon nama={serah.draf ? 'stamp' : 'check'} />
                    </span>
                    <div>
                        <b>{serah.draf ? `Menunggu keputusan ${panggil}` : 'Semua tagihan sudah diputuskan'}</b>
                        <small>
                            {serah.draf} siap · {serah.ditahan} ditahan · {serah.belum} belum lapor
                        </small>
                    </div>
                    <Link className="btn w" href={serah.draf ? route('persetujuan.index') : route('tagihan.index', { periode: tugas.periode })}>
                        {serah.draf ? 'Lihat tagihan' : 'Buka Tagihan'}
                        <Ikon nama="arrow-right" />
                    </Link>
                </div>,
            );
            return;
        }
        const op = buka === i && st === 'done';
        isi.push(
            <div key={i} className={`st ${st} ${op ? 'open' : ''}`}>
                <span className="node">
                    <Ikon nama={st === 'run' ? 'loader' : (IKON_ALAT[l.tool] ?? 'circle-dot')} />
                </span>
                <div className="sb">
                    <p className="sx">{st === 'run' ? kalimat : l.ringkas}</p>
                    {st === 'done' && <Karya l={l} />}
                    <div className="hd">
                        <span className="code">{l.tool}</span>
                        <span className="meta">
                            {st === 'done' ? (
                                <>
                                    <Ikon nama="timer" />
                                    {jam(tugas.mulai, mulaiMs)} · {(l.durasiMs / 1000).toFixed(1).replace('.', ',')} dtk
                                </>
                            ) : (
                                'berjalan'
                            )}
                        </span>
                        {st === 'done' && (
                            <button type="button" className="lk" aria-expanded={op} onClick={() => setBuka(op ? -1 : i)}>
                                {op ? 'Tutup data' : 'Lihat data'}
                                <Ikon nama="chevron-down" />
                            </button>
                        )}
                    </div>
                    <BukaTutup buka={op}>{() => <pre className="json" dangerouslySetInnerHTML={{ __html: sorot({ input: l.input, output: l.output }) }} />}</BukaTutup>
                </div>
            </div>,
        );
    });
    if (running && done >= L.length)
        isi.push(
            <div key="next" className="st run">
                <span className="node">
                    <Ikon nama="loader" />
                </span>
                <div className="sb">
                    <p className="sx">{kalimat}</p>
                    <div className="hd">
                        <span className="meta">berjalan</span>
                    </div>
                </div>
            </div>,
        );
    if (agErr >= 0)
        isi.push(
            <div key="err" className="st err">
                <span className="node">
                    <Ikon nama="triangle-alert" />
                </span>
                <div className="sb">
                    <p className="sx">{tugas.galat}</p>
                    <div className="hd">
                        <span className="meta">berhenti di sini</span>
                    </div>
                </div>
            </div>,
        );
    if (sisa.length)
        isi.push(
            <div key="rest" className="st rest">
                <span className="node">
                    <Ikon nama="ellipsis" />
                </span>
                <div className="sb">
                    <p className="sx">{sisa.length} langkah lagi</p>
                    <div className="hd">
                        {sisa.map((l, k) => (
                            <span key={k} className="code">
                                {l.tool}
                            </span>
                        ))}
                    </div>
                </div>
            </div>,
        );
    // Sapaan dijawab langsung, tanpa langkah kerja.
    if (!isi.length)
        return (
            <div className="flex items-center gap-2.5 text-sm">
                <AgentMascot size={28} state="happy" />
                <span>Sapaan dijawab langsung, tanpa langkah kerja.</span>
            </div>
        );
    return <div className="sl">{isi}</div>;
}

function Temuan({ tugas, toko, lanes, selesai, gagal, running, lebih, onLagi }) {
    const temu = toko.map((x, i) => ({ x, i })).filter(({ i }) => lanes[i] === 2 || lanes[i] === 3);
    if (gagal && !temu.length)
        return (
            <div className="emp sm">
                <AgentMascot size={28} state="warn" />
                <span>
                    Agen berhenti sebelum selesai memeriksa.{' '}
                    <button type="button" className="ag-l2b" onClick={onLagi}>
                        Jalankan lagi
                    </button>
                </span>
            </div>
        );
    if (!temu.length && !selesai)
        return (
            <div className="emp sm">
                <AgentMascot size={28} state={running ? 'work' : 'idle'} />
                <span>
                    Agen sedang memeriksa tiap toko.
                </span>
            </div>
        );
    const rekom = tugas.jenis === 'rekomendasi';
    return (
        <>
            {selesai && !gagal && tugas.hasil && (
                <div className="note fade">
                    <AgentMascot size={28} state="idle" fill={1} />
                    <div className="bub2">
                        <b>Catatan agen</b>
                        {tugas.hasil}{' '}
                        {rekom ? (
                            <Link href={route('rekomendasi.index')}>Buka usulan kiriman</Link>
                        ) : tugas.perluKiriman ? (
                            <Link href={route('kiriman.create')}>Catat kiriman</Link>
                        ) : (
                            <Link href={route('rekomendasi.index')}>Lihat usulan kiriman</Link>
                        )}
                    </div>
                </div>
            )}
            {temu.length > 0 && (
                <>
                    <div className="xh">
                        {rekom ? 'Perlu perhatian' : 'Tidak ikut ditagih'}
                        <span className="pl bad">{temu.length} toko</span>
                    </div>
                    <div className="xl">
                        {temu.map(({ x }) => (
                            <div key={x.id} className="xr fade">
                                <span
                                    className={`av ${x.lane === 2 ? 'w' : 'n'}`}
                                    style={{ width: 30, height: 30 }}
                                    dangerouslySetInnerHTML={{ __html: WARUNG }}
                                />
                                <div>
                                    <b>{x.nama}</b>
                                    <small>{x.alasan}</small>
                                </div>
                                {x.aksi &&
                                    (x.aksi.jenis === 'wa' ? (
                                        <a
                                            className="ib sm rd"
                                            href={x.aksi.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`${x.aksi.label}: ${x.nama}`}
                                            data-tip={x.aksi.label}
                                        >
                                            <Ikon nama="message-circle" />
                                        </a>
                                    ) : (
                                        <Link className="ib sm rd" href={x.aksi.href} aria-label={x.aksi.label} data-tip={x.aksi.label}>
                                            <Ikon nama={x.aksi.jenis === 'foto' ? 'scan-line' : 'arrow-right'} />
                                        </Link>
                                    ))}
                            </div>
                        ))}
                    </div>
                </>
            )}
            {lebih > 0 && <p className="ag-lebih">{lebih} toko lain ikut dihitung.</p>}
        </>
    );
}
