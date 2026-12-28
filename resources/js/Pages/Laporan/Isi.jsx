import { Link, router, useForm } from '@inertiajs/react';
import { useCallback, useMemo, useRef, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon from '@/Components/Takar/Ikon';
import { Konfirmasi } from '@/Components/Takar/Lembar';
import { GagalSimpan, Stepper } from '@/Components/Takar/Isian';
import { KepalaHalaman, Kosong, useKueriPeriode } from '@/Components/Takar/Halaman';
import { ribuan, usePanggil } from '@/lib/format';
import { useJagaPerubahan, useKirimForm } from '@/lib/kirim';
import { RingkasLaporan, hitungBaris } from './Partials/Ringkas';

/**
 * Isi laporan sisa satu toko (§6.6): dua kartu pilihan "Isi manual" dan "Foto nota atau rak".
 * Manual: stok awal + kirim (baca saja), stepper sisa dan retur, terjual dihitung langsung.
 * "Konfirmasi laporan" aktif setelah semua produk diisi.
 */
export default function LaporanIsi(props) {
    const { toko, periode, status, baris, laporan, terkunci, statusTagihan, cara: caraAwal } = props;
    const [cara, setCara] = useState(terkunci ? 'manual' : caraAwal);

    return (
        <TakarLayout halaman="laporan" judul={`Laporan ${toko.nama}`}>
            <KepalaHalaman
                atas={
                    <Link href={route('laporan.index')} className="ph-back">
                        <Ikon nama="arrow-left" />
                        Laporan sisa
                    </Link>
                }
                judul={toko.nama}
                aksi={laporan && <span className="pl gr"><Ikon nama="check" />Sudah lapor{laporan.sumber === 'foto' ? ' dari foto' : ''}</span>}
            >
                Sisa titipan {periode.nama} · {toko.area}
            </KepalaHalaman>

            {baris.length === 0 ? (
                <div className="card">
                    <Kosong ikon="package" judul={`Tidak ada titipan di ${toko.nama} bulan ini`} aksi={<Link href={route('kiriman.create', { toko: toko.id })} className="btn ink"><Ikon nama="plus" />Catat kiriman</Link>}>
                        Laporan sisa diisi untuk barang yang dititipkan. Toko ini belum menerima kiriman {periode.bulan}.
                    </Kosong>
                </div>
            ) : terkunci ? (
                <>
                    <div className="alert lk-kunci" role="status">
                        <Ikon nama="shield-check" />
                        <div>
                            <b>Laporan ini sudah dikunci</b>
                            Tagihan {toko.nama} {periode.bulan} sudah {statusTagihan.toLowerCase()}, jadi angkanya tidak bisa diubah lagi dari sini.
                        </div>
                        <Link href={route('tagihan.index', { periode: periode.kode, toko: toko.id })} className="btn w sm">Lihat tagihan</Link>
                    </div>
                    <Manual {...props} hanyaBaca />
                </>
            ) : (
                <>
                    <PilihCara cara={cara} setCara={setCara} />
                    {cara === 'manual' ? <Manual {...props} /> : <Unggah toko={toko} periode={periode} />}
                </>
            )}
        </TakarLayout>
    );
}

const CARA = [
    ['manual', 'keyboard', 'Isi manual', 'Ketik sisa dan retur tiap produk dari catatan toko.'],
    ['foto', 'camera', 'Dari foto', 'Agen membaca angkanya dari foto nota atau rak, tinggal diperiksa.'],
];

/** Dua cara mengisi, sebagai segmen (radiogroup): panah kiri/kanan berpindah. */
function PilihCara({ cara, setCara }) {
    const geser = (e) => {
        if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        const lain = cara === 'manual' ? 'foto' : 'manual';
        setCara(lain);
        e.currentTarget.parentElement.querySelector(`[data-cara="${lain}"]`)?.focus();
    };
    return (
        <div className="lk-cw">
            <div className="seg lk-seg" role="radiogroup" aria-label="Cara mengisi laporan">
                {CARA.map(([k, ikon, judul]) => (
                    <button key={k} type="button" role="radio" aria-checked={cara === k} tabIndex={cara === k ? 0 : -1} data-cara={k} onClick={() => setCara(k)} onKeyDown={geser}>
                        <Ikon nama={ikon} />
                        {judul}
                    </button>
                ))}
            </div>
            <small>{CARA.find((c) => c[0] === cara)[3]}</small>
        </div>
    );
}

function Manual({ toko, periode, baris, laporan, berikut, hanyaBaca = false }) {
    const panggil = usePanggil();
    const kp = useKueriPeriode();
    const awal = useMemo(() => Object.fromEntries(baris.map((b) => [b.produkId, { sisa: b.sisa ?? 0, retur: b.retur ?? 0 }])), [baris]);
    const form = useForm({ item: awal, sumber: 'form' });
    const [diisi, setDiisi] = useState(() => new Set(laporan ? baris.map((b) => b.produkId) : []));
    const [kirim, gagal] = useKirimForm();
    const [tinggal, setTinggal] = useState(null);

    const ubah = (pid, k, v) => {
        form.setData('item', { ...form.data.item, [pid]: { ...form.data.item[pid], [k]: v } });
        if (k === 'sisa') setDiisi((s) => new Set(s).add(pid));
    };
    const hasil = hitungBaris(baris, form.data.item);
    const lengkap = diisi.size === baris.length;
    const berubah = form.isDirty && !form.processing && !form.wasSuccessful;
    useJagaPerubahan(berubah && !hanyaBaca, useCallback((lanjut) => setTinggal(() => lanjut), []));

    const simpan = (e) => {
        e?.preventDefault();
        if (!lengkap || hanyaBaca) return;
        // Selalu dengan bulan halaman: tab yang terbuka lama tetap menyimpan ke bulan yang ditampilkannya, bukan bulan aktif saat itu.
        kirim(form, 'post', route('laporan.simpan', { toko: toko.id, periode: periode.kode }), { preserveState: false });
    };
    const belum = baris.length - diisi.size;

    return (
        <form className="grid lk-g" onSubmit={simpan}>
            <section className="card c8" aria-labelledby="lk-j">
                <div className="ch">
                    <span className="tile"><Ikon nama="clipboard-list" /></span>
                    <div>
                        <h2 id="lk-j">Sisa dan retur per produk</h2>
                        <small>Stok = sisa {periode.lalu} + kiriman {periode.bulan}. Retur = barang ditarik (rusak atau kedaluwarsa).</small>
                    </div>
                </div>
                <div className="lk-tbl" role="table" aria-label="Isian laporan sisa">
                    <div className="lk-th" role="row">
                        <span role="columnheader">Produk</span>
                        <span role="columnheader">Sisa</span>
                        <span role="columnheader">Retur</span>
                        <span role="columnheader" className="r">Terjual</span>
                    </div>
                    {hasil.baris.map((b) => (
                        <div key={b.produkId} className={`lk-tr ${b.janggal ? 'bad' : ''} ${diisi.has(b.produkId) ? 'ok' : ''}`} role="row">
                            <div className="lk-p" role="cell">
                                <span className="tile pt"><Ikon nama={b.ikon} /></span>
                                <div>
                                    <b>{b.nama}</b>
                                    <small>
                                        {b.stokAwal == null ? (
                                            <>stok awal belum diketahui + kirim {b.kirim}</>
                                        ) : (
                                            <>
                                                stok {ribuan(b.stok)} <span className="lk-asal">({b.stokAwal} sisa lalu + {b.kirim} kirim)</span>
                                            </>
                                        )}
                                    </small>
                                </div>
                            </div>
                            <div role="cell" data-lab="Sisa">
                                {hanyaBaca ? <b className="lk-v">{b.sisa}</b> : <Stepper value={b.sisa} onChange={(v) => ubah(b.produkId, 'sisa', v)} label={`Sisa ${b.nama}`} peringatan={b.janggal} kosong={!diisi.has(b.produkId)} />}
                            </div>
                            <div role="cell" data-lab="Retur">
                                {hanyaBaca ? <b className="lk-v">{b.retur}</b> : <Stepper value={b.retur} onChange={(v) => ubah(b.produkId, 'retur', v)} label={`Retur ${b.nama}`} peringatan={b.janggal} />}
                            </div>
                            <div role="cell" className="lk-t" data-lab="Terjual">
                                {!diisi.has(b.produkId) && !hanyaBaca ? (
                                    <button type="button" className="lk-habis" onClick={() => ubah(b.produkId, 'sisa', 0)} aria-label={`${b.nama} habis terjual, sisa 0`}>
                                        Habis
                                    </button>
                                ) : b.janggal ? (
                                    <span className="lk-bad"><Ikon nama="triangle-alert" />lebih {-b.terjual}</span>
                                ) : b.terjual == null ? (
                                    <span className="lk-blm">belum bisa dihitung</span>
                                ) : (
                                    <b>{b.terjual}</b>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
                {form.errors.item && <p className="lk-err" role="alert">{form.errors.item}</p>}
                <GagalSimpan jenis={gagal} onCobaLagi={simpan} />
            </section>

            <aside className="c4 sticky">
                <RingkasLaporan hasil={hasil} periode={periode} lengkap={lengkap || hanyaBaca} terisi={diisi.size} jumlah={baris.length}>
                    {!hanyaBaca && (
                        <>
                            <p className="lk-note" role="status">
                                {!lengkap
                                    ? `${belum} produk belum diisi. Ketik 0 atau tekan Habis untuk yang terjual semua.`
                                    : hasil.janggal
                                      ? 'Ada sisa + retur yang lebih dari stok. Boleh disimpan, tapi tagihannya ditahan sampai dicek.'
                                      : 'Semua produk terisi. Periksa sekali lagi, lalu konfirmasi.'}
                            </p>
                            <button type="submit" className="btn ink lk-go" disabled={!lengkap || form.processing}>
                                <Ikon nama="check" />
                                {form.processing ? 'Menyimpan…' : 'Konfirmasi laporan'}
                            </button>
                            {berikut && !laporan && (
                                <small className="lk-ber">
                                    Berikutnya: <Link href={route('laporan.isi', { toko: berikut.id, ...kp })} className="lnk">{berikut.nama}</Link>
                                </small>
                            )}
                        </>
                    )}
                </RingkasLaporan>
            </aside>

            <Konfirmasi
                buka={Boolean(tinggal)}
                onTutup={() => setTinggal(null)}
                judul="Tinggalkan laporan ini?"
                aksi="Tinggalkan"
                batal="Lanjut mengisi"
                onAksi={() => {
                    const l = tinggal;
                    setTinggal(null);
                    l();
                }}
            >
                Angka yang sudah {panggil} isi untuk {toko.nama} belum disimpan.
            </Konfirmasi>
        </form>
    );
}

/** Unggah foto nota atau rak: seret ke area, atau pilih/ambil foto. JPG/PNG maks 5 MB. */
function Unggah({ toko, periode }) {
    const panggil = usePanggil();
    const masuk = useRef(null);
    const [berkas, setBerkas] = useState(null);
    const [pratinjau, setPratinjau] = useState(null);
    const [seret, setSeret] = useState(false);
    const [galat, setGalat] = useState(null);
    const [kemajuan, setKemajuan] = useState(null);

    const pilih = (f) => {
        setGalat(null);
        if (!f) return;
        if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setGalat('Berkas ini bukan foto JPG atau PNG.');
        if (f.size > 5 * 1024 * 1024) return setGalat(`Foto ${(f.size / 1048576).toFixed(1).replace('.', ',')} MB, lebih dari 5 MB. Kecilkan dulu atau foto ulang.`);
        if (pratinjau) URL.revokeObjectURL(pratinjau);
        setBerkas(f);
        setPratinjau(URL.createObjectURL(f));
    };

    const baca = () => {
        // Dengan bulan halaman, seperti simpan: foto dari tab yang terbuka lama tidak ditandai bulan aktif yang baru.
        router.post(route('laporan.unggah', { toko: toko.id, periode: periode.kode }), { foto: berkas }, {
            forceFormData: true,
            // Status halaman hanya dipertahankan saat ada galat (pratinjau tetap untuk dicoba lagi). Dialihkan ke bulan lain:
            // halaman dimuat ulang, jadi foto tadi tidak siap diunggah ke bulan yang berbeda.
            preserveState: 'errors',
            onProgress: (e) => setKemajuan(e?.percentage ?? null),
            onError: (e) => setGalat(e.foto ?? 'Foto gagal diunggah. Coba lagi.'),
            onFinish: () => setKemajuan(null),
        });
    };

    return (
        <section className="card lk-up" aria-labelledby="lk-u">
            <div className="ch">
                <span className="tile"><Ikon nama="camera" /></span>
                <div>
                    <h2 id="lk-u">Foto nota atau rak {toko.nama}</h2>
                    <small>Foto nota dari toko, atau foto raknya langsung.</small>
                </div>
            </div>
            <div className="lk-upg">
            <div
                className={`lk-drop ${seret ? 'over' : ''} ${pratinjau ? 'ada' : ''}`}
                onDragOver={(e) => {
                    e.preventDefault();
                    setSeret(true);
                }}
                onDragLeave={() => setSeret(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setSeret(false);
                    pilih(e.dataTransfer.files?.[0]);
                }}
            >
                {pratinjau ? (
                    <>
                        <img src={pratinjau} alt={`Pratinjau ${berkas.name}`} />
                        <div className="lk-fi">
                            <b>{berkas.name}</b>
                            <small>{(berkas.size / 1048576).toFixed(1).replace('.', ',')} MB</small>
                            <div className="lk-fa">
                                <button type="button" className="btn w sm" onClick={() => masuk.current?.click()} disabled={kemajuan != null}>
                                    <Ikon nama="refresh-ccw" />
                                    Ganti foto
                                </button>
                                <button type="button" className="btn ink" onClick={baca} disabled={kemajuan != null}>
                                    <Ikon nama="scan-text" />
                                    {kemajuan != null ? `Mengunggah ${Math.round(kemajuan)}%` : 'Baca foto ini'}
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <button type="button" className="lk-dz" onClick={() => masuk.current?.click()}>
                        <span className="kos-i"><Ikon nama="image-up" /></span>
                        <b>Seret foto ke sini, atau pilih dari galeri</b>
                        <small>Di HP, kamera langsung terbuka. JPG atau PNG, maksimal 5 MB.</small>
                        <span className="btn w sm" aria-hidden="true"><Ikon nama="upload" />Pilih foto</span>
                    </button>
                )}
                <input ref={masuk} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => pilih(e.target.files?.[0])} />
            </div>
            <aside className="lk-tips" aria-labelledby="lk-tj">
                <h3 id="lk-tj">Supaya angkanya terbaca</h3>
                <ul>
                    <li>
                        <Ikon nama="image" />
                        <span><b>Semua baris masuk bingkai.</b> Nama produk dan angka sisanya terlihat dalam satu foto.</span>
                    </li>
                    <li>
                        <Ikon nama="zoom-in" />
                        <span><b>Tegak dan tidak buram.</b> Foto di tempat terang, tahan HP sebentar sebelum memotret.</span>
                    </li>
                    <li>
                        <Ikon nama="scan-text" />
                        <span><b>{panggil} tetap memeriksa.</b> Angka yang ragu ditandai, dan semuanya bisa diubah sebelum disimpan.</span>
                    </li>
                </ul>
            </aside>
            </div>
            {galat && (
                <div className="alert" role="alert">
                    <Ikon nama="circle-alert" />
                    <div>{galat}</div>
                </div>
            )}
        </section>
    );
}

