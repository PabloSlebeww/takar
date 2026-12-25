import { Link } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import { KepalaHalaman, Kosong } from '@/Components/Takar/Halaman';
import { ribuan, tanggalPendek } from '@/lib/format';

const NAMA_TAGIHAN = { draft: 'Draf tagihan', approved: 'Disetujui', sent: 'Terkirim', paid: 'Lunas', rejected: 'Ditolak' };

/**
 * Laporan sisa (§6.6): papan lapor bulan berjalan. Tiap toko punya "rak": stok bulan ini dibagi
 * terjual (kobalt), sisa (putih), retur (arsir). Toko yang belum lapor di atas dengan dua cara isi.
 */
export default function LaporanIndex({ periode, toko, sorot }) {
    const belum = toko.filter((t) => t.status === 'belum_lapor' || t.status === 'data_kurang');
    const janggal = toko.filter((t) => t.status === 'janggal');
    const sudah = toko.filter((t) => t.status === 'siap');
    const lapor = sudah.length + janggal.length;
    const [lihat, setLihat] = useState(null);

    const total = useMemo(() => {
        const s = sudah.reduce((a, t) => ({ stok: a.stok + t.stok, terjual: a.terjual + t.terjual, sisa: a.sisa + t.sisa, retur: a.retur + t.retur }), { stok: 0, terjual: 0, sisa: 0, retur: 0 });
        return s;
    }, [sudah]);
    const maks = Math.max(1, ...toko.map((t) => t.stok));

    // Datang dari simpan: sorot baris toko itu sebentar dan pastikan terlihat.
    useEffect(() => {
        if (!sorot) return;
        const el = document.getElementById(`lapor-${sorot}`);
        el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        setLihat(sorot);
        const t = setTimeout(() => setLihat(null), 2400);
        return () => clearTimeout(t);
    }, [sorot]);

    const pertama = belum[0];

    return (
        <TakarLayout halaman="laporan" judul="Laporan sisa">
            <KepalaHalaman
                judul="Laporan sisa"
                aksi={
                    pertama ? (
                        <Link href={route('laporan.isi', pertama.id)} className="btn ink">
                            <Ikon nama="scan-line" />
                            Isi laporan {pertama.nama}
                        </Link>
                    ) : (
                        <Link href={route('persetujuan.index')} className="btn ink">
                            <Ikon nama="stamp" />
                            Buka persetujuan
                        </Link>
                    )
                }
            >
                Sisa titipan {periode.nama} di tiap toko. Dari sini sistem menghitung yang terjual, lalu tagihannya.
            </KepalaHalaman>

            {toko.length === 0 ? (
                <div className="card">
                    <Kosong ikon="motorbike" judul={`Belum ada titipan ${periode.bulan}`} aksi={<Link href={route('kiriman.create')} className="btn ink"><Ikon nama="plus" />Catat kiriman</Link>}>
                        Laporan sisa baru bisa diisi setelah ada kiriman ke toko bulan ini.
                    </Kosong>
                </div>
            ) : (
                <div className="grid lp">
                    <section className="card c8 lp-papan" aria-labelledby="lp-judul">
                        <div className="ch">
                            <span className="tile"><Ikon nama="store" /></span>
                            <div>
                                <h2 id="lp-judul">Rak titipan {periode.bulan}</h2>
                                <small>Satu baris satu toko. Panjang rak = stok bulan ini (sisa bulan lalu + kiriman).</small>
                            </div>
                            <Legenda />
                        </div>

                        {belum.length > 0 && (
                            <div className="lp-grp lekuk" aria-label="Belum lapor">
                                <div className="lp-gh">
                                    <b>Belum lapor</b>
                                    <span className="pl none">{belum.length}</span>
                                    <small>Tidak ikut ditagih sampai laporannya masuk.</small>
                                </div>
                                {belum.map((t) => (
                                    <BarisBelum key={t.id} t={t} lit={lihat === t.id} />
                                ))}
                            </div>
                        )}

                        {janggal.length > 0 && (
                            <div className="lp-grp" aria-label="Perlu dicek">
                                <div className="lp-gh">
                                    <b>Perlu dicek</b>
                                    <span className="pl bad">{janggal.length}</span>
                                    <small>Sisa + retur lebih banyak dari stok, tagihannya ditahan.</small>
                                </div>
                                {janggal.map((t) => (
                                    <BarisLapor key={t.id} t={t} maks={maks} lit={lihat === t.id} />
                                ))}
                            </div>
                        )}

                        <div className="lp-grp" aria-label="Sudah lapor">
                            <div className="lp-gh">
                                <b>Sudah lapor</b>
                                <span className="pl gr">{sudah.length}</span>
                            </div>
                            {sudah.length === 0 ? (
                                <p className="emp2">Belum ada toko yang lapor {periode.bulan}.</p>
                            ) : (
                                sudah.map((t) => <BarisLapor key={t.id} t={t} maks={maks} lit={lihat === t.id} />)
                            )}
                        </div>
                    </section>

                    <aside className="c4 lp-sisi sticky">
                        <section className="card lp-ring" aria-labelledby="lp-r">
                            <h2 id="lp-r" className="sr-only">Kemajuan laporan</h2>
                            <Cincin n={lapor} dari={toko.length} />
                            <div>
                                <b>
                                    {lapor} dari {toko.length} toko
                                </b>
                                <small>sudah lapor sisa {periode.bulan}</small>
                            </div>
                            <ol className="lp-titik" aria-label="Status tiap toko">
                                {toko.map((t) => (
                                    <li key={t.id} className={t.status} title={t.nama}>
                                        <span className="sr-only">
                                            {t.nama}: {t.status === 'siap' ? 'sudah lapor' : t.status === 'janggal' ? 'perlu dicek' : 'belum lapor'}
                                        </span>
                                    </li>
                                ))}
                            </ol>
                        </section>

                        <section className="card" aria-labelledby="lp-t">
                            <div className="ch">
                                <span className="tile"><Ikon nama="package" /></span>
                                <div>
                                    <h2 id="lp-t">Titipan yang sudah dilaporkan</h2>
                                    <small>{sudah.length} toko, {ribuan(total.stok)} pcs dititipkan</small>
                                </div>
                            </div>
                            <Rak stok={total.stok} terjual={total.terjual} sisa={total.sisa} retur={total.retur} besar />
                            <dl className="lp-ang">
                                <div><dt><i className="t" />Terjual</dt><dd>{ribuan(total.terjual)} pcs</dd></div>
                                <div><dt><i className="s" />Sisa di toko</dt><dd>{ribuan(total.sisa)} pcs</dd></div>
                                <div><dt><i className="r" />Retur</dt><dd>{ribuan(total.retur)} pcs</dd></div>
                            </dl>
                            <p className="lp-rumus" aria-label="Rumus terjual">
                                <span>stok awal</span>+<span>kirim</span>−<span>sisa</span>−<span>retur</span>=<b>terjual</b>
                            </p>
                        </section>
                    </aside>
                </div>
            )}
        </TakarLayout>
    );
}

function Legenda() {
    return (
        <ul className="lp-lg r" aria-label="Keterangan rak">
            <li><i className="t" />Terjual</li>
            <li><i className="s" />Sisa</li>
            <li><i className="r" />Retur</li>
        </ul>
    );
}

/** Rak: satu batang selebar stok. Bagian yang melebihi stok (janggal) digambar merah di luar rak. */
function Rak({ stok, terjual, sisa, retur, lebih = 0, lebar = 100, besar = false }) {
    const dasar = Math.max(1, stok + lebih);
    const p = (n) => `${(Math.max(0, n) / dasar) * 100}%`;
    return (
        <div className={`lp-rak ${besar ? 'lg' : ''}`} style={{ width: `${lebar}%` }} aria-hidden="true">
            <i className="t" style={{ width: p(terjual) }} />
            <i className="s" style={{ width: p(sisa) }} />
            <i className="r" style={{ width: p(retur) }} />
            {lebih > 0 && <i className="x" style={{ width: p(lebih) }} />}
        </div>
    );
}

function BarisLapor({ t, maks, lit }) {
    const janggal = t.status === 'janggal';
    const ket = janggal
        ? `Sisa + retur ${ribuan(t.sisa + t.retur)}, stok cuma ${ribuan(t.stok)}`
        : `Terjual ${ribuan(t.terjual)} dari ${ribuan(t.stok)} pcs`;
    const sumber = t.sumber === 'foto' ? 'dari foto' : 'diisi manual';
    return (
        <div className={`lp-row ${lit ? 'lit' : ''}`} id={`lapor-${t.id}`}>
            <AvatarToko status={janggal ? 'janggal' : t.tagihan === 'paid' || t.tagihan === 'sent' ? 'terkirim' : ''} />
            <div className="lp-who">
                <b>{t.nama}</b>
                <small>
                    {t.area} · {sumber} {t.dikonfirmasi && tanggalPendek(t.dikonfirmasi.slice(0, 10))}
                </small>
            </div>
            <div className="lp-bar">
                <Rak stok={t.stok} terjual={janggal ? 0 : t.terjual} sisa={t.sisa} retur={t.retur} lebih={janggal ? t.lebih : 0} lebar={Math.max(28, ((t.stok + (t.lebih ?? 0)) / maks) * 100)} />
                <small className={janggal ? 'warn' : undefined}>
                    {janggal && <Ikon nama="triangle-alert" />}
                    {ket}
                </small>
            </div>
            <div className="lp-act">
                {janggal ? (
                    <Link href={route('laporan.isi', t.id)} className="btn w sm">
                        <Ikon nama="pencil" />
                        Perbaiki
                    </Link>
                ) : t.tagihan && t.tagihan !== 'draft' && t.tagihan !== 'rejected' ? (
                    <span className="pl gr">{NAMA_TAGIHAN[t.tagihan]}</span>
                ) : (
                    <Link href={route('laporan.isi', t.id)} className="ib sm" aria-label={`Ubah laporan ${t.nama}`} data-tip="Ubah laporan">
                        <Ikon nama="pencil" />
                    </Link>
                )}
            </div>
        </div>
    );
}

function BarisBelum({ t, lit }) {
    return (
        <div className={`lp-row nb ${lit ? 'lit' : ''}`} id={`lapor-${t.id}`}>
            <AvatarToko status="belum_lapor" />
            <div className="lp-who">
                <b>{t.nama}</b>
                <small>
                    {t.area} · {ribuan(t.stok)} pcs dititipkan
                    {t.status === 'data_kurang' ? ', sisa bulan lalu belum ada' : t.laluDikonfirmasi ? `, terakhir lapor ${tanggalPendek(t.laluDikonfirmasi.slice(0, 10))}` : ''}
                </small>
            </div>
            <div className="lp-act">
                {t.pengingat && (
                    <a className="ib sm" href={t.pengingat} target="_blank" rel="noopener noreferrer" aria-label={`Minta laporan ke ${t.nama} lewat WhatsApp`} data-tip="Minta lewat WA">
                        <Ikon nama="message-circle" />
                    </a>
                )}
                <Link href={route('laporan.isi', { toko: t.id, cara: 'foto' })} className="btn w sm">
                    <Ikon nama="camera" />
                    <span className="lp-hp">Foto</span>
                    <span className="lp-dk">Dari foto</span>
                </Link>
                <Link href={route('laporan.isi', t.id)} className="btn w sm">
                    <Ikon nama="keyboard" />
                    <span className="lp-hp">Isi</span>
                    <span className="lp-dk">Isi manual</span>
                </Link>
            </div>
        </div>
    );
}

/** Cincin kemajuan: busur kobalt untuk toko yang sudah lapor. */
function Cincin({ n, dari }) {
    const r = 30;
    const k = 2 * Math.PI * r;
    const p = dari ? n / dari : 0;
    return (
        <svg className="lp-cin" viewBox="0 0 76 76" aria-hidden="true">
            <circle cx="38" cy="38" r={r} />
            <circle cx="38" cy="38" r={r} className="v" strokeDasharray={k} strokeDashoffset={k * (1 - p)} />
            <text x="38" y="43" textAnchor="middle">
                {Math.round(p * 100)}%
            </text>
        </svg>
    );
}
