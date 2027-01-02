import { Link, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import { KepalaHalaman, Kosong, PilihPeriode, useKueriPeriode } from '@/Components/Takar/Halaman';
import { nadaLaku } from '@/Components/Takar/Laku';
import { ribuan, tanggalPendek, usePanggil } from '@/lib/format';
import { useLuncur } from '@/lib/luncur';

const KUNCI = { approved: 'Disetujui', sent: 'Terkirim', paid: 'Lunas' };
const URUT = [
    ['sepi', 'Paling sepi'],
    ['baru', 'Terbaru'],
    ['nama', 'Nama'],
];

/**
 * Laporan sisa: papan tutup buku bulan berjalan.
 * Atas: kartu Tutup buku (berapa toko beres, hari tersisa, antrian toko yang belum beres).
 * Bawah: rak sisa, satu baris satu toko dan satu kolom satu produk, supaya terlihat barang apa yang tertinggal di mana.
 */
export default function LaporanIndex({ periode, toko, produk = [], tutup, jadwal, sorot, pilihPeriode }) {
    const { aplikasi } = usePage().props;
    const belum = toko.filter((t) => t.status === 'belum_lapor' || t.status === 'data_kurang');
    const janggal = toko.filter((t) => t.status === 'janggal');
    const sudah = toko.filter((t) => t.status === 'siap');
    const [lihat, setLihat] = useState(null);
    const [urut, setUrut] = useState('sepi');

    // Total hanya dari toko yang angkanya wajar; yang janggal ditahan sampai diperbaiki.
    const total = useMemo(() => {
        const t = { stok: 0, terjual: 0, sisa: 0, retur: 0, per: {} };
        for (const x of sudah) {
            t.stok += x.stok;
            t.terjual += x.terjual;
            t.sisa += x.sisa;
            t.retur += x.retur;
            for (const i of x.item) {
                const p = (t.per[i.produkId] ??= { sisa: 0, stok: 0 });
                p.sisa += i.sisa ?? 0;
                p.stok += i.stok ?? 0;
            }
        }
        return t;
    }, [sudah]);
    const persen = total.stok ? Math.round((total.terjual / total.stok) * 100) : null;

    const rak = useMemo(() => {
        const r = [...janggal, ...sudah];
        if (urut === 'nama') return r.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
        if (urut === 'baru') return r.sort((a, b) => (b.dikonfirmasi ?? '').localeCompare(a.dikonfirmasi ?? ''));
        // Paling sepi: yang ditahan dulu, lalu laku terendah.
        return r.sort((a, b) => (a.persen ?? -1) - (b.persen ?? -1));
    }, [janggal, sudah, urut]);

    // Datang dari simpan: sorot toko itu sebentar dan pastikan terlihat.
    useEffect(() => {
        if (!sorot) return;
        (document.getElementById(`lapor-${sorot}`) ?? document.getElementById(`antri-${sorot}`))?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        setLihat(sorot);
        const t = setTimeout(() => setLihat(null), 2400);
        return () => clearTimeout(t);
    }, [sorot]);

    return (
        <TakarLayout halaman="laporan" judul="Laporan sisa">
            <KepalaHalaman judul="Laporan sisa" atas={<PilihPeriode pilih={pilihPeriode} nama="laporan.index" />}>{periode.nama}</KepalaHalaman>

            {toko.length === 0 ? (
                <div className="card">
                    <Kosong ikon="motorbike" judul={`Belum ada titipan ${periode.bulan}`} aksi={<Link href={route('kiriman.create')} className="btn ink"><Ikon nama="plus" />Catat kiriman</Link>}>
                        Laporan sisa baru bisa diisi setelah ada kiriman ke toko bulan ini.
                    </Kosong>
                </div>
            ) : (
                <>
                    <TutupBuku jadwal={jadwal} periode={periode} tutup={tutup} sudah={sudah} janggal={janggal} belum={belum} produk={produk} lihat={lihat} persetujuan={aplikasi?.badge?.persetujuan} />
                    {rak.length > 0 && <Rak rak={rak} produk={produk} total={total} persen={persen} jumlah={sudah.length} ditahan={janggal.length} periode={periode} urut={urut} setUrut={setUrut} lihat={lihat} />}
                </>
            )}
        </TakarLayout>
    );
}

const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

/**
 * Tutup buku: satu kartu yang menjawab "berapa lagi, siapa, kapan".
 * Kiri: 15 petak, satu petak satu toko (beres / perlu dicek / belum lapor). Kanan: hari tersisa sampai tanggal tutup.
 * Bawah: antrian toko yang belum beres, masing-masing dengan satu kalimat masalah dan aksinya.
 */
function TutupBuku({ jadwal, periode, tutup, sudah, janggal, belum, produk, lihat, persetujuan }) {
    const panggil = usePanggil();
    const antri = [...janggal, ...belum];
    const petak = [...sudah.map((t) => [t, 'ok']), ...janggal.map((t) => [t, 'bad']), ...belum.map((t) => [t, 'nb'])];
    const n = petak.length;
    const beres = antri.length === 0;
    const adaTagihan = sudah.some((t) => t.tagihan);
    const [semua, setSemua] = useState(false);
    const BATAS = 5;
    const tampil = semua || antri.length <= BATAS + 1 ? antri : antri.slice(0, BATAS);

    return (
        <section className="card tb" aria-labelledby="tb-j">
            <div className="tb-a">
                <div className="tb-m">
                    <h2 id="tb-j">
                        <b className="num">{sudah.length}</b>
                        <span> dari {n} toko beres</span>
                    </h2>
                    <p>
                        {beres
                            ? `Semua laporan ${periode.bulan} sudah masuk.`
                            : !jadwal.waktunya && !janggal.length
                              ? `Laporan sisa diminta mulai ${jadwal.mulai}.`
                              : `${antri.length} toko lagi`}
                    </p>

                    <ol className="tb-s" style={{ '--n': n }} aria-label={`${sudah.length} beres, ${janggal.length} perlu dicek, ${belum.length} belum lapor`}>
                        {petak.map(([t, k], i) => (
                            <li key={t.id} className={k} style={{ '--i': i }} title={`${t.nama}: ${k === 'ok' ? 'beres' : k === 'bad' ? 'perlu dicek' : 'belum lapor'}`} aria-hidden="true">
                                {k === 'bad' && <Ikon nama="triangle-alert" />}
                            </li>
                        ))}
                    </ol>
                    <ul className="tb-lg" aria-hidden="true">
                        <li><i className="ok" />Beres</li>
                        {janggal.length > 0 && <li><i className="bad" />Perlu dicek <b className="num">{janggal.length}</b></li>}
                        {belum.length > 0 && <li><i className="nb" />Belum lapor <b className="num">{belum.length}</b></li>}
                    </ul>
                </div>

                {tutup && <Kalender periode={periode} tutup={tutup} />}
            </div>

            {beres ? (
                <div className="tb-ok">
                    <Ikon nama="check-check" />
                    <p>{!adaTagihan ? `${sudah.length} toko siap ditagih.` : persetujuan ? `${persetujuan} tagihan menunggu persetujuan ${panggil}.` : 'Tagihan bulan ini sudah dibuat.'}</p>
                    <Link href={route(adaTagihan ? 'persetujuan.index' : 'agen.index')} className="btn ink">
                        <Ikon nama={adaTagihan ? 'stamp' : 'play'} />
                        {adaTagihan ? 'Buka persetujuan' : 'Buka agen'}
                    </Link>
                </div>
            ) : (
                <ul className="tb-q" id="tb-q" aria-label="Toko yang belum beres">
                    {tampil.map((t, i) => (
                        <Antrian key={t.id} t={t} produk={produk} utama={i === 0} lit={lihat === t.id} />
                    ))}
                    {tampil.length < antri.length && (
                        <li className="tb-more">
                            <button type="button" className="btn w sm" aria-controls="tb-q" onClick={() => setSemua(true)}>
                                Tampilkan {antri.length - tampil.length} toko lagi
                            </button>
                        </li>
                    )}
                </ul>
            )}
        </section>
    );
}

/** Hari tersisa sampai tutup buku, sebagai deret tanggal kecil (paling banyak 7). */
function Kalender({ periode, tutup }) {
    const akhir = Number(tutup.tanggal.split(' ')[0]);
    const [y, m] = periode.kode.split('-').map(Number);
    const mulai = Math.max(1, akhir - Math.min(tutup.hari, 6));
    const hari = Array.from({ length: akhir - mulai + 1 }, (_, i) => mulai + i);
    const ini = akhir - tutup.hari;
    return (
        <div className="tb-k" aria-label={`Buku ${periode.bulan} ditutup ${tutup.tanggal}, ${tutup.hari ? `${tutup.hari} hari lagi` : 'hari ini'}`}>
            <small>Tutup buku {periode.bulan}</small>
            <b className="num">{tutup.hari ? `${tutup.hari} hari lagi` : 'Hari ini'}</b>
            <ol aria-hidden="true">
                {hari.map((d) => (
                    <li key={d} className={`${d === ini ? 'ini' : ''} ${d === akhir ? 'tutup' : ''} ${d < ini ? 'lewat' : ''}`}>
                        <small>{d === ini ? 'Hari ini' : d === akhir ? 'Tutup' : HARI[new Date(y, m - 1, d).getDay()]}</small>
                        <b className="num">{d}</b>
                    </li>
                ))}
            </ol>
        </div>
    );
}

/** Satu toko di antrian: siapa, apa masalahnya dalam satu kalimat, lalu aksinya. */
function Antrian({ t, produk, utama, lit }) {
    const kp = useKueriPeriode();
    const janggal = t.status === 'janggal';
    const nama = Object.fromEntries(produk.map((p) => [p.id, p.namaPendek]));
    const salah = t.item.filter((i) => i.terjual != null && i.terjual < 0).map((i) => nama[i.produkId]);
    const daftar = salah.length > 1 ? `${salah.slice(0, -1).join(', ')} dan ${salah.at(-1)}` : salah[0];

    return (
        <li className={`tb-r ${janggal ? 'bad' : ''} ${lit ? 'lit' : ''}`} id={`antri-${t.id}`}>
            <AvatarToko status={janggal ? 'janggal' : 'belum_lapor'} />
            <div className="tb-w">
                <b>{t.nama}</b>
                <small>{t.area}</small>
            </div>
            <p className="tb-p">
                {janggal ? (
                    <>
                        <b>Angkanya lebih {ribuan(t.lebih)} pcs dari stok.</b> Cek sisa {daftar}.
                    </>
                ) : (
                    <>
                        <b>Belum lapor.</b> {ribuan(t.stok)} pcs dititipkan bulan ini{t.status === 'data_kurang' ? ', sisa bulan lalu juga belum ada' : ''}.
                    </>
                )}
            </p>
            <div className="tb-x">
                {janggal ? (
                    <Link href={route('laporan.isi', { toko: t.id, ...kp })} className={`btn sm ${utama ? 'ink' : 'w'}`}>
                        <Ikon nama="pencil" />
                        Perbaiki
                    </Link>
                ) : (
                    <>
                        {t.pengingat && (
                            <a className="ib sm" href={t.pengingat} target="_blank" rel="noopener noreferrer" aria-label={`Minta laporan ke ${t.nama} lewat WhatsApp`} data-tip="Minta lewat WA">
                                <Ikon nama="message-circle" />
                            </a>
                        )}
                        <Link href={route('laporan.isi', { toko: t.id, cara: 'foto', ...kp })} className="ib sm" aria-label={`Isi laporan ${t.nama} dari foto`} data-tip="Dari foto">
                            <Ikon nama="camera" />
                        </Link>
                        <Link href={route('laporan.isi', { toko: t.id, ...kp })} className={`btn sm ${utama ? 'ink' : 'w'}`}>
                            <Ikon nama="keyboard" />
                            Isi laporan
                        </Link>
                    </>
                )}
            </div>
        </li>
    );
}

/**
 * Tingkat warna sel: bagian stok yang belum terjual (sisa + retur ÷ stok).
 * Lebih dari 60% = sepi (merah, sama dengan laku < 40%), 30–60% = sedang, di bawahnya = sedikit.
 */
function tingkat(sisa, retur, stok) {
    if (sisa == null) return 'tiada';
    if (stok != null && sisa + (retur ?? 0) > stok) return 'lebih';
    if (sisa === 0 && !retur) return 'nol';
    if (!stok) return 'sedikit';
    const u = (sisa + (retur ?? 0)) / stok;
    return u > 0.6 ? 'sepi' : u >= 0.3 ? 'sedang' : 'sedikit';
}


function Sel({ p, sisa, retur, stok }) {
    const t = tingkat(sisa, retur, stok);
    const label =
        t === 'tiada'
            ? `${p.nama}: tidak dititipkan`
            : `${p.nama}: sisa ${sisa}${retur ? `, retur ${retur}` : ''}${stok != null ? ` dari stok ${stok}` : ''}`;
    return (
        <span role="cell" className={`lr-c ${t}`} aria-label={label} title={t === 'tiada' ? undefined : label}>
            <Ikon nama={p.ikon} className="lr-ci" aria-hidden="true" />
            <b className="num" aria-hidden="true">{t === 'tiada' ? '–' : sisa}</b>
            {retur > 0 && <i className="lr-rt" aria-hidden="true" />}
        </span>
    );
}

/** Rak sisa: peta warna, satu baris satu toko dan satu kolom satu produk. */
function Rak({ rak, produk, total, persen, jumlah, ditahan, periode, urut, setUrut, lihat }) {
    const urutan = useRef(null);
    const luncur = useLuncur(urutan, '[aria-pressed="true"]', urut);
    const gaya = { '--np': produk.length, '--npc': Math.max(produk.length, 4) };
    return (
        <section className="card lr" aria-labelledby="lr-j">
            <div className="ch">
                <span className="tile"><Ikon nama="layout-grid" /></span>
                <div>
                    <h2 id="lr-j">Sisa di rak toko</h2>
                    <small>Angka = pcs yang masih di toko</small>
                </div>
                <div className="seg lr-u" role="group" aria-label="Urutkan toko" ref={urutan}>
                    {luncur && <span className="seg-glide" aria-hidden="true" style={{ width: luncur.w, transform: `translateX(${luncur.x}px)` }} />}
                    {URUT.map(([k, label]) => (
                        <button key={k} type="button" aria-pressed={urut === k} onClick={() => setUrut(k)}>
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            <ul className="lr-lg" aria-label="Keterangan warna">
                {['sedikit', 'sedang', 'sepi'].map((k) => (
                    <li key={k}>
                        <i className={`lr-sw ${k}`} aria-hidden="true" />
                        {k === 'sedikit' ? 'Sisa di bawah 30% stok' : k === 'sedang' ? '30 sampai 60%' : 'Lebih dari 60%'}
                    </li>
                ))}
                {rak.some((t) => t.item.some((i) => tingkat(i.sisa, i.retur, i.stok) === 'lebih')) && (
                    <li>
                        <i className="lr-sw lebih" aria-hidden="true" />
                        Melebihi stok
                    </li>
                )}
                <li>
                    <i className="lr-sw rt" aria-hidden="true" />
                    Ada retur
                </li>
                <li className="lr-lp">
                    {produk.map((p) => (
                        <span key={p.id}>
                            <Ikon nama={p.ikon} aria-hidden="true" />
                            {p.namaPendek}
                        </span>
                    ))}
                </li>
            </ul>

            <div className="lr-t" role="table" aria-label={`Sisa per produk di tiap toko, ${periode.bulan}`} style={gaya}>
                <div className="lr-r lr-hd" role="row">
                    <span role="columnheader">Toko</span>
                    {produk.map((p) => (
                        <span key={p.id} role="columnheader" className="lr-ph" title={p.nama}>
                            <Ikon nama={p.ikon} aria-hidden="true" />
                            <span>{p.namaPendek}</span>
                        </span>
                    ))}
                    <span role="columnheader" className="lr-n">Laku</span>
                    <span role="columnheader" className="lr-d">Dilaporkan</span>
                    <span aria-hidden="true" />
                </div>

                {rak.map((t) => (
                    <BarisRak key={t.id} t={t} produk={produk} lit={lihat === t.id} />
                ))}

                {/* Jumlah semua toko: sengaja bukan berbentuk baris toko, dan nama produknya ditulis lagi karena kepala tabel sudah jauh di atas. */}
                <div className="lr-r lr-ft" role="row">
                    <span role="rowheader" className="lr-w">
                        <small>
                            Total sisa di {jumlah} toko{ditahan > 0 && `, ${ditahan} ditahan`}
                        </small>
                        <b className="num">{ribuan(total.sisa)} pcs</b>
                    </span>
                    {produk.map((p) => {
                        const x = total.per[p.id];
                        return (
                            <span key={p.id} role="cell" className="lr-tp" aria-label={`${p.nama}: total sisa ${x?.sisa ?? 0} dari stok ${x?.stok ?? 0}`} title={p.nama}>
                                <b className="num" aria-hidden="true">
                                    {ribuan(x?.sisa ?? 0)}
                                </b>
                                <small aria-hidden="true">{p.namaPendek}</small>
                            </span>
                        );
                    })}
                    <span role="cell" className="lr-n">
                        {persen != null && <b className="num">{persen}% laku</b>}
                        <small className="num">
                            {ribuan(total.terjual)} dari {ribuan(total.stok)} pcs
                        </small>
                    </span>
                </div>
            </div>
        </section>
    );
}

function BarisRak({ t, produk, lit }) {
    const kp = useKueriPeriode();
    const janggal = t.status === 'janggal';
    const isi = Object.fromEntries(t.item.map((i) => [i.produkId, i]));
    const kunci = KUNCI[t.tagihan];
    return (
        <div className={`lr-r ${janggal ? 'bad' : ''} ${lit ? 'lit' : ''}`} role="row" id={`lapor-${t.id}`}>
            <span role="rowheader" className="lr-w">
                <Link href={route('laporan.isi', { toko: t.id, ...kp })} className="lr-hit" aria-label={`${kunci ? 'Lihat' : 'Buka'} laporan ${t.nama}`} />
                <b>{t.nama}</b>
                <small>{t.area}</small>
            </span>
            {produk.map((p) => {
                const i = isi[p.id];
                return <Sel key={p.id} p={p} sisa={i ? i.sisa : null} retur={i?.retur} stok={i?.stok} />;
            })}
            <span role="cell" className="lr-n">
                {janggal ? (
                    <>
                        <b className="lo">Ditahan</b>
                        <small>perlu dicek</small>
                    </>
                ) : (
                    <>
                        <b className={`num ${nadaLaku(t.persen)}`}>{t.persen}%</b>
                        <small className="num">
                            {t.terjual} dari {t.stok}
                        </small>
                    </>
                )}
            </span>
            <span role="cell" className="lr-d">
                {kunci ? (
                    <span className="pl gr">
                        <Ikon nama="shield-check" />
                        {kunci}
                    </span>
                ) : (
                    <>
                        <b>{t.dikonfirmasi ? tanggalPendek(t.dikonfirmasi.slice(0, 10)) : '–'}</b>
                        <small>{t.sumber === 'foto' ? 'dari foto' : 'diisi manual'}</small>
                    </>
                )}
            </span>
            <Ikon nama="chevron-right" className="lr-x" aria-hidden="true" />
        </div>
    );
}
