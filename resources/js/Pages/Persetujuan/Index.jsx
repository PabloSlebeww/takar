import { Link, router } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import { Kabar } from '@/Components/Takar/BukaTutup';
import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import { Konfirmasi } from '@/Components/Takar/Lembar';
import KonfirmasiTerkirim from '@/Components/Takar/KonfirmasiTerkirim';
import { KepalaHalaman, Kosong, PilihPeriode, SegmenTagihan, useKueriPeriode } from '@/Components/Takar/Halaman';
import Segmented from '@/Components/Takar/Segmented';
import NotaTagihan, { useCetakNota } from '@/Components/Takar/NotaTagihan';
import AgentMascot from '@/Components/Takar/AgentMascot';
import { geraknyaDikurangi, rupiah, usePanggil } from '@/lib/format';
import { useTinggiHalus } from '@/lib/halus';

const GRUP = { janggal: 0, belum_lapor: 0, siap: 1, ok: 2, kirim: 2, lunas: 2, tolak: 2, dilewati: 3 };
const NAMA_GRUP = ['Perlu dicek dulu', 'Siap disetujui', 'Sudah diputuskan', 'Belum dibuatkan tagihan'];
const STEMPEL = { ok: 'ok', kirim: 'kirim', lunas: 'lunas', tolak: 'tolak' };
const ALASAN = [
    { q: 'Jumlah tidak cocok dengan catatan saya', ikon: 'scale', b: 'Jumlah tidak cocok', s: 'Angka di nota beda dengan catatan pengiriman' },
    { q: 'Ada barang retur yang belum dicatat', ikon: 'undo-2', b: 'Retur belum dicatat', s: 'Ada barang kembali yang belum masuk' },
    { q: '', ikon: 'pencil', b: 'Alasan lain', s: 'Tulis sendiri' },
];

/**
 * Persetujuan ("meja nota"). Kiri: antrean dengan kotak centang. Kanan: nota bertumpuk dengan stempel.
 * Aksi utama: dock "Setujui n tagihan". Menyetujui dari nota: stempel jatuh, kertas bergeser, nota berikutnya maju.
 */
export default function PersetujuanIndex({ periode, toko, adaDraf, tugas, perintah, awal, pilihPeriode, belumDikirimLain = [] }) {
    const kp = useKueriPeriode();
    const panggil = usePanggil();
    const siapIds = toko.filter((t) => t.status === 'siap' && t.tagihan).map((t) => t.id);
    const [tab, setTab] = useState('semua');
    const [sel, setSel] = useState(() => (toko.some((t) => t.id === awal) ? awal : (siapIds[0] ?? toko[0]?.id)));
    const [dipilih, setDipilih] = useState(() => new Set(siapIds));
    const [baru, setBaru] = useState(null);
    const [sibuk, setSibuk] = useState(false);
    const [terkirim, setTerkirim] = useState(null);
    const [geser, setGeser] = useState(''); // '' | 'out' | 'in'
    const [stempelJatuh, setStempelJatuh] = useState(false);
    const [flash, setFlash] = useState('');
    const [tolak, setTolak] = useState(null);
    const [batal, setBatal] = useState(null);
    const [cetak, portalCetak] = useCetakNota();
    const nota = useRef(null);
    const ftimer = useRef(0);

    // Centang hanya untuk yang masih siap (setelah data dimuat ulang dari server).
    useEffect(() => {
        setDipilih((d) => new Set([...d].filter((id) => siapIds.includes(id))));
    }, [toko]); // eslint-disable-line react-hooks/exhaustive-deps

    const x = toko.find((t) => t.id === sel) ?? toko[0];
    const masuk = (t) =>
        tab === 'semua' ||
        (tab === 'siap' && t.status === 'siap') ||
        (tab === 'tahan' && t.status === 'janggal') ||
        (tab === 'belum' && t.status === 'belum_lapor');
    const daftar = toko.filter(masuk);
    const hitung = (f) => toko.filter(f).length;
    const pilihSiap = siapIds.filter((id) => dipilih.has(id));
    const totalPilih = toko.filter((t) => pilihSiap.includes(t.id)).reduce((a, t) => a + t.tagihan.total, 0);
    const diputuskan = hitung((t) => ['ok', 'kirim', 'lunas', 'tolak'].includes(t.status));
    // Sudah disetujui, pesannya belum dikirim. Yang dikirim berikutnya: toko yang sedang dibuka, atau yang pertama di daftar.
    const belumKirim = toko.filter((t) => t.status === 'ok');
    const kirimNanti = belumKirim.find((t) => t.id === sel) ?? belumKirim[0];
    const dockPunyaUtama = siapIds.length > 0 || belumKirim.length > 0;
    const berikutnya = (id) => {
        const s = siapIds.filter((k) => k !== id);
        const i = toko.findIndex((t) => t.id === id);
        return s.find((k) => toko.findIndex((t) => t.id === k) > i) ?? s[0];
    };
    const kabar = (teks) => {
        setFlash(teks);
        clearTimeout(ftimer.current);
        ftimer.current = setTimeout(() => setFlash(''), 6000);
    };
    const fokusNanti = () =>
        setTimeout(() => {
            const n = nota.current;
            (n?.querySelector('[data-ok]') || n?.querySelector('[data-wa]') || document.querySelector('.dock button:not([disabled]), .dock a'))?.focus({ preventScroll: true });
        }, 40);

    const setujui = (ids, dariNota) => {
        if (sibuk || !ids.length) return;
        const satu = ids.length === 1 ? toko.find((t) => t.id === ids[0]) : null;
        const nx = satu ? berikutnya(satu.id) : undefined;
        const kirim = () =>
            new Promise((ok) => router.post(route('persetujuan.setujui', kp), { toko: ids }, { preserveScroll: true, preserveState: true, onFinish: ok }));

        if (!dariNota || geraknyaDikurangi()) {
            setSibuk(true);
            kirim().then(() => {
                setSibuk(false);
                if (dariNota && nx != null) setSel(nx);
                if (dariNota) kabar(nx != null ? `${satu.nama} disetujui. Ini tagihan berikutnya.` : `${satu.nama} disetujui. Semua sudah diputuskan, tinggal dikirim.`);
                fokusNanti();
            });
            return;
        }
        // Stempel jatuh (0,42 dtk), kertas bergetar, lalu bergeser keluar dan nota berikutnya maju.
        setSibuk(true);
        setStempelJatuh(true);
        const animasi = new Promise((ok) => setTimeout(ok, 680)).then(() => {
            if (nx == null) return null;
            setGeser('out');
            return new Promise((ok) => setTimeout(ok, 380));
        });
        Promise.all([kirim(), animasi]).then(() => {
            setStempelJatuh(false);
            if (nx != null) {
                setSel(nx);
                setGeser('in');
                setTimeout(() => setGeser(''), 360);
            } else setGeser('');
            setSibuk(false);
            kabar(nx != null ? `${satu.nama} disetujui. Ini tagihan berikutnya.` : `${satu.nama} disetujui. Semua sudah diputuskan, tinggal dikirim.`);
            fokusNanti();
        });
    };

    const tandaiTerkirim = (t) => {
        // wa.me terbuka di tab lain; status baru berubah setelah pemilik memastikan pesannya terkirim.
        setTimeout(() => setTerkirim(t), 600);
    };

    const pilihBaris = (id, dariNama) => {
        if (sibuk) return;
        setSel(id);
        setFlash('');
        if (window.innerWidth < 1100) setTimeout(() => nota.current?.scrollIntoView({ behavior: geraknyaDikurangi() ? 'auto' : 'smooth', block: 'center' }), 30);
        if (dariNama) setTimeout(() => document.querySelector(`.trn[data-id="${id}"]`)?.focus({ preventScroll: true }), 0);
    };

    const centang = (id) => {
        setDipilih((d) => {
            const n = new Set(d);
            if (n.has(id)) n.delete(id);
            else {
                n.add(id);
                setBaru(id);
            }
            return n;
        });
    };
    const semua = siapIds.length > 0 && pilihSiap.length === siapIds.length;
    const campur = pilihSiap.length > 0 && !semua;

    if (!adaDraf) {
        // Tombol utama = langkah yang bisa dikerjakan sekarang: catat kiriman, isi laporan, atau minta agen merekap.
        const adaSiap = toko.some((t) => t.status === 'siap');
        return (
            <TakarLayout halaman="persetujuan" judul="Persetujuan">
                <SegmenTagihan aktif="persetujuan" />
                <KepalaHalaman judul="Persetujuan tagihan" atas={<PilihPeriode pilih={pilihPeriode} nama="persetujuan.index" />}>{periode.nama}</KepalaHalaman>
                <div className="card ps-kos">
                    <BelumDikirimLain daftar={belumDikirimLain} />
                    <AgentMascot size={58} state="idle" />
                    <b>Belum ada draf tagihan {periode.bulan}</b>
                    <p>
                        {toko.length === 0
                            ? `Belum ada kiriman ${periode.bulan}. Catat kirimannya dulu.`
                            : adaSiap
                              ? `Agen membuat drafnya dari laporan yang sudah masuk, lalu ${panggil} periksa di sini.`
                              : 'Belum ada laporan sisa yang bisa direkap. Setelah laporannya masuk, agen bisa membuat draf tagihannya.'}
                    </p>
                    <div className="kos-a">
                        {adaSiap && (
                            <button type="button" className="btn ink" onClick={() => router.post(route('agen.store'), { instruksi: perintah })}>
                                <Ikon nama="play" />
                                Rekap dan tagih
                            </button>
                        )}
                        {toko.length === 0 ? (
                            <Link href={route('kiriman.create')} className="btn ink">
                                <Ikon nama="motorbike" />
                                Catat kiriman
                            </Link>
                        ) : (
                            <Link href={route('laporan.index', kp)} className={`btn ${adaSiap ? 'w' : 'ink'}`}>
                                Cek laporan sisa
                            </Link>
                        )}
                    </div>
                </div>
            </TakarLayout>
        );
    }

    const baris = (t) => {
        const sub = {
            janggal: 'Selisih janggal',
            belum_lapor: 'Belum lapor',
            dilewati: 'Tidak ikut ditagih',
            tolak: `Ditolak: ${t.tagihan?.alasanTolak ?? ''}`,
            ok: 'Disetujui, belum dikirim',
            kirim: 'Terkirim lewat WA',
            lunas: 'Lunas',
        }[t.status] ?? t.area;
        return (
            <div key={t.id} className={`tr ${t.id === sel ? 'pick' : ''} ${t.status === 'tolak' ? 'rejd' : ''}`} onClick={(e) => !e.target.closest('a,button') && pilihBaris(t.id)}>
                <button
                    type="button"
                    className={`ck ${t.status === 'siap' && dipilih.has(t.id) ? 'on' : ''} ${baru === t.id ? 'just' : ''}`}
                    role="checkbox"
                    aria-checked={t.status === 'siap' && dipilih.has(t.id)}
                    aria-label={`Pilih ${t.nama}`}
                    disabled={t.status !== 'siap'}
                    onClick={() => centang(t.id)}
                >
                    <Centang />
                </button>
                <div className="who">
                    <AvatarToko status={t.status === 'janggal' ? 'janggal' : t.status === 'belum_lapor' ? 'belum_lapor' : ['ok', 'kirim', 'lunas'].includes(t.status) ? 'disetujui' : ''} />
                    <div className="min-w-0">
                        <button type="button" className="trn" data-id={t.id} aria-current={t.id === sel ? 'true' : undefined} onClick={() => pilihBaris(t.id, true)}>
                            {t.nama}
                        </button>
                        <small>{sub}</small>
                    </div>
                </div>
                <span className="num r-al">{t.tagihan ? rupiah(t.tagihan.total) : ''}</span>
                <div className="aks">
                    {t.status === 'siap' && (
                        <>
                            <button type="button" className="ib sm rd no q" aria-label={`Tolak ${t.nama}`} data-tip="Tolak" onClick={() => setTolak(t)}>
                                <Ikon nama="x" />
                            </button>
                            <button type="button" className="ib sm rd ink q" aria-label={`Setujui ${t.nama}`} data-tip="Setujui" onClick={() => setujui([t.id], false)}>
                                <Ikon nama="check" />
                            </button>
                        </>
                    )}
                    {t.status === 'ok' && (
                        <a className="ib sm rd" href={t.waKirim} target="_blank" rel="noopener noreferrer" aria-label={`Kirim tagihan ${t.nama} lewat WA`} data-tip="Kirim lewat WA" onClick={() => tandaiTerkirim(t)}>
                            <Ikon nama="message-circle" />
                        </a>
                    )}
                    {t.status === 'belum_lapor' && (
                        <Link className="ib sm rd" href={route('laporan.isi', { toko: t.id, cara: 'foto', ...kp })} aria-label={`Isi laporan ${t.nama} dari foto nota`} data-tip="Isi dari foto nota">
                            <Ikon nama="scan-line" />
                        </Link>
                    )}
                    {t.status === 'janggal' && (
                        <button type="button" className="ib sm rd" aria-label={`Periksa ${t.nama}`} data-tip="Periksa" onClick={() => pilihBaris(t.id)}>
                            <Ikon nama="search" />
                        </button>
                    )}
                </div>
            </div>
        );
    };

    return (
        <TakarLayout halaman="persetujuan" judul="Persetujuan">
            <div className={sibuk ? 'ps-sibuk' : undefined} onClickCapture={(e) => sibuk && e.target.closest('button,a') && (e.preventDefault(), e.stopPropagation())}>
                <SegmenTagihan aktif="persetujuan" />
                <KepalaHalaman
                    judul="Persetujuan tagihan"
                    atas={<PilihPeriode pilih={pilihPeriode} nama="persetujuan.index" />}
                    aksi={
                        <Segmented
                            label="Saring tagihan"
                            value={tab}
                            onChange={setTab}
                            options={[
                                { value: 'semua', label: <>Semua<span>{toko.length}</span></> },
                                { value: 'siap', label: <>Siap<span>{hitung((t) => t.status === 'siap')}</span></> },
                                { value: 'tahan', label: <>Ditahan<span>{hitung((t) => t.status === 'janggal')}</span></> },
                                { value: 'belum', label: <>Belum lapor<span>{hitung((t) => t.status === 'belum_lapor')}</span></> },
                            ]}
                        />
                    }
                >
                    {periode.nama}
                    <span className="h-m">. Tidak ada yang terkirim sebelum {panggil} setuju.</span>
                </KepalaHalaman>

                <BelumDikirimLain daftar={belumDikirimLain} />

                <div className="grid ps">
                    <section className="card c5 qcard" aria-label="Antrean tagihan">
                        <div className="tbl tap">
                            <div className="th">
                                <button
                                    type="button"
                                    className={`ck ${semua || campur ? 'on' : ''} ${campur ? 'mix' : ''}`}
                                    role="checkbox"
                                    aria-checked={semua ? 'true' : campur ? 'mixed' : 'false'}
                                    aria-label="Pilih semua yang siap"
                                    disabled={!siapIds.length}
                                    onClick={() => setDipilih(semua ? new Set() : new Set(siapIds))}
                                >
                                    <Centang />
                                </button>
                                <span>Toko</span>
                                <span className="r-al">Tagihan</span>
                                <span />
                            </div>
                            {daftar.length === 0 ? (
                                <p className="emp2 mt-2.5">Tidak ada tagihan di sini.</p>
                            ) : tab === 'semua' ? (
                                [0, 1, 2, 3].map((g) => {
                                    const r = daftar.filter((t) => GRUP[t.status] === g);
                                    return r.length ? (
                                        <div key={g} className={`grp g${g}`}>
                                            <div className="tg">
                                                {NAMA_GRUP[g]}
                                                <span>{r.length}</span>
                                            </div>
                                            {r.map(baris)}
                                        </div>
                                    ) : null;
                                })
                            ) : (
                                daftar.map(baris)
                            )}
                        </div>
                    </section>

                    <section className="card c7 desk self-start" aria-label="Nota tagihan" ref={nota}>
                        <div className="ch">
                            <span className="tile"><Ikon nama="file-text" /></span>
                            <h2>Nota tagihan</h2>
                            <div className="r">
                                {x?.tagihan && (
                                    <button type="button" className="ib sm" aria-label="Cetak nota" data-tip="Cetak nota" onClick={() => cetak(<NotaTagihan toko={x} nota={x.tagihan} periode={periode.nama} stempel={STEMPEL[x.status]} className="cetak" />)}>
                                        <Ikon nama="printer" />
                                    </button>
                                )}
                            </div>
                        </div>
                        <Kabar isi={flash}>
                            {(flash) => (
                                <>
                                    <Ikon nama="circle-check" />
                                    {flash}
                                </>
                            )}
                        </Kabar>
                        {x && <Meja x={x} toko={toko} periode={periode} berikutnya={x.status === 'siap' ? berikutnya(x.id) : undefined} geser={geser} jatuh={stempelJatuh} />}
                        {x && (
                            <div className="racts mt-3">
                                {x.status === 'siap' && (
                                    <>
                                        <button type="button" className="btn gh" onClick={() => setTolak(x)}>
                                            <Ikon nama="x" />
                                            Tolak
                                        </button>
                                        <button type="button" className="btn w grow" data-ok onClick={() => setujui([x.id], true)}>
                                            <Ikon nama="check" />
                                            Setujui tagihan ini
                                        </button>
                                    </>
                                )}
                                {x.status === 'ok' && (
                                    <button type="button" className="btn gh" onClick={() => setBatal(x)}>
                                        <Ikon nama="undo-2" />
                                        Batal setuju
                                    </button>
                                )}
                                {x.status === 'ok' && (
                                    <a className={`btn ${dockPunyaUtama ? 'w' : 'acc'} grow`} data-wa href={x.waKirim} target="_blank" rel="noopener noreferrer" onClick={() => tandaiTerkirim(x)}>
                                        <Ikon nama="message-circle" />
                                        Kirim lewat WA
                                    </a>
                                )}
                                {x.status === 'janggal' && (
                                    <>
                                        <a className="btn w grow" href={x.waTanya} target="_blank" rel="noopener noreferrer">
                                            <Ikon nama="message-circle" />
                                            Tanyakan ke toko lewat WA
                                        </a>
                                        <Link className="btn w" href={route('laporan.isi', { toko: x.id, ...kp })}>
                                            <Ikon nama="pencil" />
                                            Perbaiki laporan
                                        </Link>
                                    </>
                                )}
                                {x.status === 'dilewati' && (
                                    <button type="button" className="btn w grow" onClick={() => router.post(route('agen.store'), { instruksi: `Tagih ${x.nama} saja bulan ${periode.nama}` })}>
                                        <Ikon nama="play" />
                                        Minta agen menagih toko ini
                                    </button>
                                )}
                                {x.status === 'belum_lapor' && (
                                    <>
                                        <Link className="btn w grow" href={route('laporan.isi', { toko: x.id, cara: 'foto', ...kp })}>
                                            <Ikon nama="scan-line" />
                                            Isi dari foto nota
                                        </Link>
                                        <a className="btn w" href={x.waMinta} target="_blank" rel="noopener noreferrer">
                                            <Ikon nama="message-circle" />
                                            Minta laporan sisa
                                        </a>
                                    </>
                                )}
                                {['kirim', 'lunas', 'tolak'].includes(x.status) && (
                                    <span className={`pl ${x.status === 'tolak' ? 'rej' : x.status === 'lunas' ? 'paid' : 'sent'}`}>
                                        {x.status === 'tolak' ? 'Ditolak' : x.status === 'lunas' ? 'Lunas' : 'Terkirim'}
                                    </span>
                                )}
                            </div>
                        )}
                        {x?.status === 'tolak' && <p className="rnote">Alasan: {x.tagihan.alasanTolak || '-'}. Perbaiki laporannya untuk membuat draf baru.</p>}
                        {x?.status === 'kirim' && (
                            <p className="rnote">
                                Menunggu dibayar, pantau di{' '}
                                <Link href={route('tagihan.index', { periode: periode.kode, toko: x.id })} className="lnk">
                                    Tagihan
                                </Link>
                                .
                            </p>
                        )}
                    </section>
                </div>

                <div className="dock" role="region" aria-label="Setujui tagihan">
                    <Cincin n={pilihSiap.length} dari={siapIds.length} />
                    {siapIds.length ? (
                        <>
                            <span className="t">
                                <b>{pilihSiap.length} tagihan dipilih</b>
                                {rupiah(totalPilih)}
                                {diputuskan > 0 && <span className="h-m"> · {diputuskan} sudah diputuskan</span>}
                            </span>
                            <button type="button" className="btn acc lg" aria-label={`Setujui ${pilihSiap.length} tagihan`} disabled={!pilihSiap.length || sibuk} onClick={() => setujui(pilihSiap, false)}>
                                <Ikon nama="check" />
                                <span>Setujui<span className="h-m"> {pilihSiap.length} tagihan</span></span>
                            </button>
                        </>
                    ) : (
                        <>
                            <span className="t">
                                <b>{belumKirim.length ? `${belumKirim.length} tagihan belum dikirim` : 'Semua sudah diputuskan'}</b>
                                {belumKirim.length ? `Berikutnya ${kirimNanti.nama}` : 'Tidak ada yang perlu dikirim'}
                            </span>
                            {kirimNanti ? (
                                <a
                                    className="btn acc lg"
                                    href={kirimNanti.waKirim}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Kirim tagihan ${kirimNanti.nama} lewat WA`}
                                    onClick={() => {
                                        setSel(kirimNanti.id);
                                        tandaiTerkirim(kirimNanti);
                                    }}
                                >
                                    <Ikon nama="message-circle" />
                                    <span>Kirim<span className="h-m"> lewat WA</span></span>
                                </a>
                            ) : (
                                <Link className="btn w" href={route('dashboard')}>
                                    Ke Beranda
                                </Link>
                            )}
                        </>
                    )}
                </div>
            </div>

            <DialogTolak t={tolak} onTutup={() => setTolak(null)} onSelesai={(t) => {
                const nx = berikutnya(t.id);
                if (sel === t.id && nx != null) setSel(nx);
                kabar(`${t.nama} ditolak, tercatat di riwayat.${sel === t.id && nx != null ? ' Ini tagihan berikutnya.' : ''}`);
                fokusNanti();
            }} />
            <KonfirmasiBatal t={batal} onTutup={() => setBatal(null)} onSelesai={(t) => kabar(`Persetujuan ${t.nama} dibatalkan. Tagihannya kembali jadi draf.`)} />
            <KonfirmasiTerkirim
                t={terkirim}
                onTutup={() => setTerkirim(null)}
                onSelesai={(t) => {
                    const nx = siapIds.length ? null : belumKirim.find((k) => k.id !== t.id);
                    if (nx) setSel(nx.id);
                    kabar(`${t.nama} ditandai terkirim.${nx ? ` Berikutnya ${nx.nama}.` : ''}`);
                }}
            />
            {portalCetak}
        </TakarLayout>
    );
}

/** Batal setuju hanya untuk yang belum terkirim. Pesan WA mungkin sudah sempat dibuka, jadi akibat ke tautan notanya disebut. */
function KonfirmasiBatal({ t, onTutup, onSelesai }) {
    const kp = useKueriPeriode();
    const [sibuk, setSibuk] = useState(false);
    // Simpan isi terakhir supaya dialog tidak kosong selama animasi menutup.
    const [isi, setIsi] = useState(t);
    if (t && t !== isi) setIsi(t);
    return (
        <Konfirmasi
            buka={!!t}
            onTutup={onTutup}
            ikon="undo-2"
            judul={`Batalkan persetujuan ${isi?.nama ?? ''}?`}
            batal="Tetap disetujui"
            aksi="Batal setuju"
            sibuk={sibuk}
            onAksi={() =>
                router.post(route('persetujuan.batal', { toko: t.id, ...kp }), {}, {
                    preserveScroll: true,
                    preserveState: true,
                    onStart: () => setSibuk(true),
                    onSuccess: () => onSelesai(t),
                    onFinish: () => {
                        setSibuk(false);
                        onTutup();
                    },
                })
            }
        >
            <p>Tagihannya kembali jadi draf dan laporannya bisa diperbaiki. Kalau pesannya sudah terlanjur dikirim, tautan nota di pesan itu tidak bisa dibuka sampai tagihannya disetujui lagi.</p>
        </Konfirmasi>
    );
}

/** Tagihan bulan lain yang sudah disetujui tapi belum dikirim: tetap terlihat walau bulan aktif sudah berganti. */
function BelumDikirimLain({ daftar }) {
    return daftar.map((k) => (
        <div key={k.periode} className="ps-kirim" role="status">
            <Ikon nama="send" />
            <p>
                <b>
                    {k.jumlah} tagihan {k.bulan} belum dikirim
                </b>
                {rupiah(k.total)}, sudah disetujui.
            </p>
            <Link href={route('persetujuan.index', { periode: k.periode })} className="btn ink sm">
                Buka {k.bulan}
            </Link>
        </div>
    ));
}

function Centang() {
    return (
        <svg className="cks" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
    );
}

function Cincin({ n, dari }) {
    const K = 2 * Math.PI * 19;
    return (
        <div className="ring" aria-hidden="true">
            <svg viewBox="0 0 46 46">
                <circle className="ring-j" cx="23" cy="23" r="19" />
                <circle cx="23" cy="23" r="19" stroke="#5A7FFF" strokeLinecap="round" strokeDasharray={K} strokeDashoffset={K * (1 - (dari ? n / dari : 1))} style={{ transition: 'stroke-dashoffset .5s' }} />
            </svg>
            <b>{dari ? n : <Ikon nama="check" />}</b>
        </div>
    );
}

/** Meja: tumpukan nota (lembar berikutnya mengintip), stempel, dan pratinjau chat WA. */
function Meja({ x, toko, periode, berikutnya, geser, jatuh }) {
    const nx = berikutnya != null ? toko.find((t) => t.id === berikutnya) : null;
    if (!x.tagihan) {
        return (
            <div className="rcpt">
                <div className="stack">
                    <div className="paper">
                        <div className="hdr">
                            <b>Belum ada nomor</b>
                            <span>{periode.nama}</span>
                        </div>
                        <h3>{x.nama}</h3>
                        <small>
                            {x.area} · {periode.nama}
                        </small>
                        <div className="nota-x">
                            <Ikon nama={x.status === 'janggal' ? 'triangle-alert' : 'clock'} />
                            {x.status === 'janggal' ? (
                                <span>
                                    {x.selisih.produk} produk: sisa + retur {x.selisih.lapor} pcs, padahal stok awal + kirim cuma {x.selisih.stok} pcs.
                                    <br />
                                    Perbaiki laporannya, drafnya dihitung ulang otomatis.
                                </span>
                            ) : x.status === 'dilewati' ? (
                                <span>
                                    Laporan sisanya sudah masuk.
                                    <br />
                                    Toko ini belum dibuatkan tagihan.
                                </span>
                            ) : (
                                <span>
                                    Belum ada tagihan.
                                    <br />
                                    Isi laporan sisa dulu.
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }
    return (
        <div className="rcpt">
            <div className={`stack ${geser}`}>
                {nx && (
                    <div className="back" aria-hidden="true">
                        Berikutnya<b>{nx.nama}</b>
                    </div>
                )}
                <NotaTagihan toko={x} nota={x.tagihan} periode={periode.nama} stempel={jatuh ? 'ok' : STEMPEL[x.status]} jatuh={jatuh} className={jatuh ? 'thud' : ''} />
            </div>
            <PratinjauWa key={x.id} x={x} />
        </div>
    );
}

/** Status pengiriman di bawah pratinjau chat, mengikuti keadaan tagihan. Pengiriman selalu lewat ketukan pemilik. */
const keadaanKirim = (panggil) => ({
    siap: ['clock', `Terkirim setelah ${panggil} setujui dan ketuk Kirim lewat WA`],
    ok: ['clock', 'Disetujui. Ketuk Kirim lewat WA untuk membuka WhatsApp'],
    kirim: ['check-check', 'Ditandai terkirim lewat WhatsApp'],
    lunas: ['check-check', 'Terkirim dan sudah dibayar'],
    tolak: ['x', 'Ditolak, tidak dikirim'],
});

/**
 * Pratinjau chat WA: penerima di kepala, gelembung pesan keluar (kobalt lembut) tanpa rincian produk; rinciannya sudah ada di nota
 * di atas, jadi di gelembung diganti satu lampiran nota yang menyorot nota itu. Teks persis yang terkirim bisa dibuka penuh.
 */
function PratinjauWa({ x }) {
    const [penuh, setPenuh] = useState(false);
    const gelembung = useTinggiHalus(penuh);
    // Ringkas: baris berisi tautan nota diwakili kartu Tautan nota di bawah, jadi tidak diulang sebagai URL mentah.
    const tanpaTautan = (s) => s.split('\n').filter((b) => !/https?:\/\/\S+\/n\/\d+/.test(b)).join('\n');
    const [awal, akhir] = (x.pesanBagian ?? [x.pesan, '']).map((s) => tanpaTautan(s).replace(/^\n+|\n+$/g, ''));
    const KIRIM = keadaanKirim(usePanggil());
    const [ikon, status] = KIRIM[x.status] ?? KIRIM.siap;
    const n = x.tagihan.item.length;
    const sorotNota = (e) => {
        const nota = e.currentTarget.closest('.rcpt')?.querySelector('.stack');
        if (!nota) return;
        nota.scrollIntoView({ block: 'nearest', behavior: geraknyaDikurangi() ? 'auto' : 'smooth' });
        nota.classList.remove('psw-sorot');
        void nota.offsetWidth;
        nota.classList.add('psw-sorot');
    };
    return (
        <section className="psw" aria-label={`Pratinjau pesan WhatsApp untuk ${x.kontak.nama}`}>
            <div className="psw-h">
                <AvatarToko />
                <span className="min-w-0">
                    <b>{x.kontak.nama}</b>
                    <small>
                        {x.kontak.nama !== x.nama && `${x.nama} · `}
                        {x.kontak.wa}
                    </small>
                </span>
                <span className="psw-ch">
                    <Ikon nama="message-circle" />
                    WhatsApp
                </span>
            </div>
            <div className="psw-b" ref={gelembung}>
                {penuh ? (
                    <p>{x.pesan}</p>
                ) : (
                    <>
                        {awal && <p>{awal}</p>}
                        <button type="button" className="psw-l" onClick={sorotNota}>
                            <span className="psw-li" aria-hidden="true">
                                <Ikon nama="file-text" />
                            </span>
                            <span className="min-w-0">
                                <b>Tautan nota {x.tagihan.kode}</b>
                                <small>
                                    {n} produk, {x.tagihan.pcs} pcs
                                </small>
                            </span>
                            <Ikon nama="arrow-up" />
                        </button>
                        {akhir && <p>{akhir}</p>}
                    </>
                )}
                <span className={`psw-m ${x.status}`} data-tip={status} aria-hidden="true">
                    <Ikon nama={ikon} />
                </span>
            </div>
            <div className="psw-f">
                <small>{status}</small>
                <button type="button" className="lnk" aria-expanded={penuh} onClick={() => setPenuh(!penuh)}>
                    {penuh ? 'Ringkas' : 'Lihat lengkap'}
                </button>
                <Link className="lnk" href={`${route('pengaturan.edit')}#pg-p`}>
                    Ubah pesan
                </Link>
            </div>
        </section>
    );
}

function DialogTolak({ t, onTutup, onSelesai }) {
    const kp = useKueriPeriode();
    const [q, setQ] = useState(null);
    const [lain, setLain] = useState('');
    const [sibuk, setSibuk] = useState(false);
    const [galat, setGalat] = useState(null);
    const opsi = useRef(null);
    useEffect(() => {
        if (t) {
            setQ(null);
            setLain('');
            setGalat(null);
        }
    }, [t]);
    const alasan = q === '' ? lain.trim() : q;
    const kirim = () => {
        if (!alasan || !t) return;
        setSibuk(true);
        router.post(route('persetujuan.tolak', { toko: t.id, ...kp }), { alasan }, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                onTutup();
                onSelesai(t);
            },
            onError: (e) => setGalat(e.alasan ?? 'Belum tersimpan. Coba lagi.'),
            onFinish: () => setSibuk(false),
        });
    };
    const dataTerakhir = useMemo(() => t, [t]);
    return (
        <Konfirmasi buka={Boolean(t)} onTutup={onTutup} ikon="circle-x" bahaya judul={`Tolak tagihan ${dataTerakhir?.nama ?? ''}?`} aksi={sibuk ? 'Menolak…' : 'Tolak tagihan'} onAksi={kirim} sibuk={!alasan || sibuk}>
            Pilih alasannya. Alasan tercatat di riwayat, dan draf dibuat ulang setelah laporan diperbaiki.
            <div
                className="rc"
                role="radiogroup"
                aria-label="Alasan menolak"
                ref={opsi}
                onKeyDown={(e) => {
                    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
                    e.preventDefault();
                    const r = [...opsi.current.querySelectorAll('.rcd')];
                    const k = r.indexOf(document.activeElement);
                    const n = r[(k + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1) + r.length) % r.length];
                    n.focus();
                    n.click();
                }}
            >
                {ALASAN.map((a) => (
                    <button key={a.b} type="button" className="rcd" role="radio" aria-checked={q === a.q} tabIndex={q === a.q || (q == null && a === ALASAN[0]) ? 0 : -1} onClick={() => setQ(a.q)}>
                        <span className="tile"><Ikon nama={a.ikon} /></span>
                        <span>
                            <b>{a.b}</b>
                            <small>{a.s}</small>
                        </span>
                        <i className="rdo" />
                    </button>
                ))}
            </div>
            {q === '' && (
                <>
                    <label className="sr-only" htmlFor="ps-alasan">Alasan lain</label>
                    <textarea id="ps-alasan" className="ps-ta" placeholder="Tulis alasannya…" value={lain} maxLength={200} onChange={(e) => setLain(e.target.value)} autoFocus />
                </>
            )}
            {galat && <p className="lk-err" role="alert">{galat}</p>}
        </Konfirmasi>
    );
}
