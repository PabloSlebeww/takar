import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import { usePudar } from '@/lib/halus';
import { useLuncur } from '@/lib/luncur';
import { Link } from '@inertiajs/react';
import { useRef } from 'react';

const FILTER = [
    { key: 'semua', label: 'Semua' },
    { key: 'kirim', label: 'Belum dikirim', titik: 'k' },
    { key: 'belum_lapor', label: 'Belum lapor', titik: 'n' },
    { key: 'janggal', label: 'Janggal', titik: 'w' },
    { key: 'telat', label: 'Telat bayar', titik: 'k' },
];
const TITIK = { janggal: 'w', belum_lapor: 'n', telat: '' };

/**
 * Perlu tindakan: urutan belum dikirim → janggal → belum lapor → telat bayar. Tugas gabungan (beberapa toko
 * sekaligus) tidak punya id toko, jadi tidak ikut sorotan titik toko. Kartu pertama kobalt
 * (satu-satunya kartu biru di Beranda). Kepala, tengah, dan kaki kartu sejajar lewat subgrid.
 */
export default function KartuPerluTindakan({ tugas, filter, setFilter, sorot, setSorot }) {
    const jumlah = (k) => (k === 'semua' ? tugas.length : tugas.filter((t) => t.jenis === k).length);
    const tampil = tugas.filter((t) => filter === 'semua' || t.jenis === filter);
    const pilihan = FILTER.filter((f) => jumlah(f.key) > 0);
    const saring = useRef(null);
    const kartu = usePudar(filter);
    const luncur = useLuncur(saring, '[aria-pressed="true"]', [filter, ...pilihan.map((f) => f.key)].join());

    return (
        <section className="card b-tk" aria-labelledby="judul-tugas">
            <div className="ch">
                <span className="tile" aria-hidden="true">
                    <Ikon nama="bell-ring" />
                </span>
                <div>
                    <h2 id="judul-tugas">Perlu tindakan</h2>
                    {tugas.length > 0 && <small>{`${tugas.length} hal`}</small>}
                </div>
                {new Set(tugas.map((t) => t.jenis)).size > 1 && (
                    <div className="r fps" role="group" aria-label="Saring tugas" ref={saring}>
                        {luncur && <span className="fp-glide" aria-hidden="true" style={{ width: luncur.w, transform: `translate(${luncur.x}px, ${luncur.y}px)` }} />}
                        {pilihan.map((f) => (
                            <button key={f.key} type="button" className="fp" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
                                {f.titik && <span className={`d ${f.titik}`} aria-hidden="true" />}
                                <span className="fp-t">{f.label}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="tks" ref={kartu} data-n={Math.min(tampil.length, 5)}>
                {tampil.length === 0 && <p className="emp2">Semua beres.</p>}
                {tampil.map((t, i) => {
                    const utama = i === 0 && filter === 'semua';
                    const aksiLabel = `${t.judul}: ${t.toko.nama}`;
                    const aksi = t.tautan ? (
                        <a className="ib rd ink" href={t.tautan} target="_blank" rel="noopener noreferrer" aria-label={`${aksiLabel} (WhatsApp)`} data-tip={`${t.judul} lewat WA`}>
                            <Ikon nama="arrow-right" />
                        </a>
                    ) : (
                        <Link className="ib rd ink" aria-label={aksiLabel} data-tip={t.judul} href={t.href}>
                            <Ikon nama="arrow-right" />
                        </Link>
                    );

                    return (
                        <article
                            key={t.id}
                            id={`tugas-${t.toko.id ?? t.id}`}
                            className={`tk ${utama ? 'feat' : ''} ${t.toko.id !== null && sorot === t.toko.id ? 'lit' : ''}`}
                            onMouseEnter={() => setSorot(t.toko.id)}
                            onMouseLeave={() => setSorot(null)}
                            aria-label={`${t.judul}, ${t.toko.nama}`}
                        >
                            <div className="tk-h">
                                <AvatarToko status={utama ? undefined : t.toko.status} />
                                <div>
                                    <b>{t.toko.nama}</b>
                                    <small>{t.toko.area}</small>
                                </div>
                            </div>
                            <div className="tk-m">
                                <span className="tk-i" aria-hidden="true">
                                    <Ikon nama={t.ikon} />
                                </span>
                                <div>
                                    <h3>{t.judul}</h3>
                                    <small>
                                        <Ikon nama={t.ikonKeterangan} aria-hidden="true" />
                                        <span>{t.keterangan}</span>
                                    </small>
                                </div>
                            </div>
                            <div className="tk-f">
                                <div>
                                    <span className="sp">
                                        <span className={`d ${TITIK[t.jenis]}`} aria-hidden="true" />
                                        {t.label}
                                    </span>
                                </div>
                                {aksi}
                            </div>
                        </article>
                    );
                })}
                {/* Saat disaring, sisa ruang dipakai jalan pulang ke semua tugas, bukan dibiarkan kosong */}
                {filter !== 'semua' && tampil.length > 0 && (
                    <button type="button" className="tk-all" onClick={() => setFilter('semua')}>
                        <span className="tk-i" aria-hidden="true">
                            <Ikon nama="layout-grid" />
                        </span>
                        <span>
                            <b>Tampilkan semua</b>
                            <small>{tugas.length - tampil.length} tugas lain</small>
                        </span>
                    </button>
                )}
            </div>
        </section>
    );
}
