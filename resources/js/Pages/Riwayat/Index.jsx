import { Link } from '@inertiajs/react';
import { Fragment, useMemo, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import BukaTutup from '@/Components/Takar/BukaTutup';
import Ikon from '@/Components/Takar/Ikon';
import AgentMascot from '@/Components/Takar/AgentMascot';
import AvatarPemilik from '@/Components/Takar/AvatarPemilik';
import Segmented from '@/Components/Takar/Segmented';
import { KepalaHalaman, KotakCari } from '@/Components/Takar/Halaman';
import { tanggalPanjang, usePanggil } from '@/lib/format';
import { bacaIsian } from '@/lib/pesanTagihan';

const JENIS = [
    { k: 'tagihan', label: 'Tagihan', ikon: 'receipt-text', cocok: (r) => r.aksi.startsWith('tagihan.') },
    { k: 'laporan', label: 'Laporan sisa', ikon: 'scan-line', cocok: (r) => r.aksi.startsWith('laporan.') },
    { k: 'kiriman', label: 'Kiriman', ikon: 'motorbike', cocok: (r) => r.aksi.startsWith('kiriman.') || r.aksi.startsWith('usulan.') },
    { k: 'agen', label: 'Perintah agen', ikon: 'sparkles', cocok: (r) => r.aksi.startsWith('tugas.') },
    { k: 'data', label: 'Toko, produk, pengaturan', ikon: 'store', cocok: (r) => /^(toko|produk|pengaturan)\./.test(r.aksi) },
];
const IKON_AKSI = {
    'tagihan.setujui': 'stamp',
    'tagihan.tolak': 'circle-x',
    'tagihan.kirim': 'send',
    'tagihan.lunas': 'hand-coins',
    'tagihan.batal_lunas': 'undo-2',
    'tagihan.batal_setuju': 'undo-2',
    'tagihan.draf': 'file-text',
    'tagihan.hitung': 'file-text',
    'tagihan.tahan': 'triangle-alert',
    'tagihan.tarik': 'undo-2',
    'laporan.konfirmasi': 'clipboard-check',
    'laporan.ubah': 'pencil',
    'kiriman.catat': 'motorbike',
    'kiriman.draf': 'motorbike',
    'kiriman.kirim': 'send',
    'kiriman.ubah': 'pencil',
    'kiriman.hapus': 'trash-2',
    'usulan.draf': 'truck',
    'tugas.mulai': 'play',
    'tugas.selesai': 'circle-check',
    'tugas.gagal': 'circle-alert',
};
const PER_HALAMAN = 40;

function tautan(s) {
    if (!s) return null;
    if (s.jenis === 'tagihan') {
        const [toko, periode] = String(s.id).split('|');
        return periode ? route('tagihan.index', { periode, toko }) : null;
    }
    if (s.jenis === 'toko') return route('toko.index', { lihat: s.id });
    if (s.jenis === 'produk') return route('produk.index');
    if (s.jenis === 'kiriman') return s.id ? route('kiriman.index', { lihat: s.id }) : route('kiriman.index');
    if (s.jenis === 'tugas') return route('agen.show', s.id);
    if (s.jenis === 'pengaturan') return route('pengaturan.edit');
    return null;
}

/**
 * Riwayat (PRD tabel audit_logs): siapa melakukan apa, kapan. Hanya ditambah, tidak pernah diubah.
 * Dikelompokkan per hari, rel waktu di kiri: pemilik = avatar, agen = maskot kecil. Klik membuka "sebelum → sesudah".
 */
export default function RiwayatIndex({ riwayat, hariIni, pemilik }) {
    const panggil = usePanggil();
    const [pelaku, setPelaku] = useState('semua');
    const [jenis, setJenis] = useState(null);
    const [cari, setCari] = useState('');
    const [buka, setBuka] = useState(null);
    const [batas, setBatas] = useState(PER_HALAMAN);

    const saring = useMemo(() => {
        const q = cari.trim().toLowerCase();
        const j = JENIS.find((x) => x.k === jenis);
        return riwayat.filter(
            (r) =>
                (pelaku === 'semua' || r.pelaku === pelaku) &&
                (!j || j.cocok(r)) &&
                (!q || r.kalimat.toLowerCase().includes(q) || r.subjek?.label?.toLowerCase().includes(q)),
        );
    }, [riwayat, pelaku, jenis, cari]);
    const tampil = saring.slice(0, batas);
    const hari = useMemo(() => {
        const g = [];
        tampil.forEach((r) => {
            const t = r.waktu.slice(0, 10);
            if (!g.length || g[g.length - 1].t !== t) g.push({ t, r: [] });
            g[g.length - 1].r.push(r);
        });
        return g;
    }, [tampil]);
    const jumlah = (p) => riwayat.filter((r) => p === 'semua' || r.pelaku === p).length;
    const kemarin = new Date(Date.parse(hariIni) - 864e5).toISOString().slice(0, 10);

    return (
        <TakarLayout halaman="riwayat" judul="Riwayat">
            <KepalaHalaman
                judul="Riwayat"
                aksi={
                    <Segmented
                        label="Siapa yang melakukan"
                        value={pelaku}
                        onChange={(v) => (setPelaku(v), setBatas(PER_HALAMAN))}
                        options={[
                            {
                                value: 'semua',
                                label: (
                                    <>
                                        Semua<span>{jumlah('semua')}</span>
                                    </>
                                ),
                            },
                            {
                                value: 'agen',
                                label: (
                                    <>
                                        Agen<span>{jumlah('agen')}</span>
                                    </>
                                ),
                            },
                            {
                                value: 'pemilik',
                                label: (
                                    <>
                                        {panggil}<span>{jumlah('pemilik')}</span>
                                    </>
                                ),
                            },
                        ]}
                    />
                }
            >
                Catatan ini tidak bisa diubah atau dihapus.
            </KepalaHalaman>

            <div className="grid rv">
                <aside className="c3 rv-sisi sticky">
                    <div className="card">
                        <KotakCari
                            value={cari}
                            onChange={(v) => (setCari(v), setBatas(PER_HALAMAN))}
                            placeholder="Cari toko atau nomor"
                            label="Cari di riwayat"
                        />
                        <div className="rv-j" role="group" aria-label="Jenis kejadian">
                            {JENIS.filter((j) => jenis === j.k || riwayat.some(j.cocok)).map((j) => (
                                <button
                                    key={j.k}
                                    type="button"
                                    className={`rv-jb ${jenis === j.k ? 'on' : ''}`}
                                    aria-pressed={jenis === j.k}
                                    onClick={() => (setJenis(jenis === j.k ? null : j.k), setBatas(PER_HALAMAN))}
                                >
                                    <Ikon nama={j.ikon} />
                                    {j.label}
                                    <span>{riwayat.filter(j.cocok).length}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </aside>

                <section className="card c9 rv-log" aria-label="Catatan kejadian">
                    {hari.length === 0 ? (
                        <div className="kos">
                            <span className="kos-i">
                                <Ikon nama="history" />
                            </span>
                            <div>
                                <b>Tidak ada catatan yang cocok</b>
                                <p>Coba kata lain, atau hapus saringan jenis.</p>
                            </div>
                            <button type="button" className="btn w sm" onClick={() => (setCari(''), setJenis(null), setPelaku('semua'))}>
                                Hapus saringan
                            </button>
                        </div>
                    ) : (
                        hari.map((g) => (
                            <div key={g.t} className="rv-hari">
                                <h2 className="rv-hh">
                                    <span>{g.t === hariIni ? 'Hari ini' : g.t === kemarin ? 'Kemarin' : tanggalPanjang(g.t)}</span>
                                    {g.t === hariIni || g.t === kemarin ? <small>{tanggalPanjang(g.t)}</small> : null}
                                    <i>{g.r.length}</i>
                                </h2>
                                <ol className="rv-l">
                                    {g.r.map((r) => {
                                        const adaRinci = r.rincian?.length > 0;
                                        const href = tautan(r.subjek);
                                        const terbuka = buka === r.id;
                                        return (
                                            <li key={r.id} className={`rv-i ${r.pelaku} ${terbuka ? 'on' : ''}`}>
                                                <time dateTime={r.waktu.replace(' ', 'T')}>{r.waktu.slice(11, 16).replace(':', '.')}</time>
                                                <span className="rv-n" aria-hidden="true">
                                                    {r.pelaku === 'agen' ? (
                                                        <AgentMascot size={26} state={r.aksi === 'tugas.gagal' ? 'warn' : 'idle'} />
                                                    ) : (
                                                        <AvatarPemilik />
                                                    )}
                                                </span>
                                                <div className="rv-b">
                                                    <p>
                                                        <span className="sr-only">{r.pelaku === 'agen' ? 'Agen: ' : `${pemilik}: `}</span>
                                                        <Ikon nama={IKON_AKSI[r.aksi] ?? 'circle-dot'} className="rv-ai" aria-hidden="true" />
                                                        {r.kalimat}
                                                    </p>
                                                    <div className="rv-m">
                                                        {r.subjek?.label &&
                                                            (href ? (
                                                                <Link href={href} className="rv-s">
                                                                    {r.subjek.label}
                                                                </Link>
                                                            ) : (
                                                                <span className="rv-s">{r.subjek.label}</span>
                                                            ))}
                                                        {r.tugasId && r.subjek?.jenis !== 'tugas' && (
                                                            <Link href={route('agen.show', r.tugasId)} className="rv-s">
                                                                Tugas #{r.tugasId}
                                                            </Link>
                                                        )}
                                                        {adaRinci && (
                                                            <button
                                                                type="button"
                                                                className="rv-x"
                                                                aria-expanded={terbuka}
                                                                onClick={() => setBuka(terbuka ? null : r.id)}
                                                            >
                                                                {terbuka ? 'Tutup' : `Sebelum → sesudah (${r.rincian.length})`}
                                                                <Ikon nama="chevron-down" />
                                                            </button>
                                                        )}
                                                    </div>
                                                    <BukaTutup buka={terbuka}>
                                                        <dl className="rv-d">
                                                            {r.rincian.map((d, i) => (
                                                                <Fragment key={i}>
                                                                    <dt>{d.label}</dt>
                                                                    <dd>
                                                                        {d.sebelum != null ? <del>{bacaIsian(d.sebelum)}</del> : <span className="rv-k">kosong</span>}
                                                                        <Ikon nama="arrow-right" />
                                                                        {d.sesudah != null ? <ins>{bacaIsian(d.sesudah)}</ins> : <span className="rv-k">kosong</span>}
                                                                    </dd>
                                                                </Fragment>
                                                            ))}
                                                        </dl>
                                                    </BukaTutup>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </div>
                        ))
                    )}
                    {saring.length > batas && (
                        <button type="button" className="btn w rv-more" onClick={() => setBatas((b) => b + PER_HALAMAN)}>
                            Tampilkan {Math.min(PER_HALAMAN, saring.length - batas)} catatan lebih lama
                        </button>
                    )}
                </section>
            </div>
        </TakarLayout>
    );
}
