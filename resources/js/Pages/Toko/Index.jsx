import { router, useForm } from '@inertiajs/react';
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import Lembar, { Konfirmasi } from '@/Components/Takar/Lembar';
import { GagalSimpan, Kolom, Masukan } from '@/Components/Takar/Isian';
import { KepalaHalaman, Kosong, KotakCari, MenuBaris, SegmenMaster, Statistik } from '@/Components/Takar/Halaman';
import { BULAN, bacaKoordinat, koordinat, nomorWa, rapikanWa, tanggalPendek, waValid } from '@/lib/format';
import { useKirimForm } from '@/lib/kirim';

const KOSONG = { nama: '', area: '', alamat: '', wa: '', lokasi: '' };
const adaTitik = (t) => t.lat != null && t.lng != null;

/**
 * Toko mitra (§6.4). Nama, area, alamat, nomor WhatsApp (tujuan tagihan) dan titik lokasi untuk kurir.
 * Toko tidak dihapus: "berhenti dititipi", riwayat tagihannya tetap ada.
 */
export default function TokoIndex({ toko, bulan, periode, jumlahProduk }) {
    const [tab, setTab] = useState('aktif');
    const [cari, setCari] = useState('');
    const [area, setArea] = useState(null);
    const [sorot, setSorot] = useState(null);
    const [lembar, setLembar] = useState(null);
    const [berhenti, setBerhenti] = useState(null);

    const aktif = toko.filter((t) => !t.diarsipkan);
    const berhentiDaftar = toko.filter((t) => t.diarsipkan);
    const daftar = tab === 'aktif' ? aktif : berhentiDaftar;

    // Toko berhenti terakhir diaktifkan lagi: kembali ke tab Aktif.
    useEffect(() => {
        if (tab !== 'aktif' && berhentiDaftar.length === 0) setTab('aktif');
    }, [tab, berhentiDaftar.length]);

    const hasil = useMemo(() => {
        const q = cari.trim().toLowerCase();
        const angka = q.replace(/\D/g, '');
        return daftar
            .filter((t) => !area || t.area === area)
            .filter(
                (t) =>
                    !q ||
                    `${t.nama} ${t.area} ${t.alamat ?? ''}`.toLowerCase().includes(q) ||
                    (angka.length >= 3 && (t.wa.includes(angka) || nomorWa(t.wa).replace(/\D/g, '').includes(angka))),
            )
            .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
    }, [daftar, cari, area]);

    const areaDaftar = useMemo(() => {
        const n = {};
        aktif.forEach((t) => (n[t.area] = (n[t.area] ?? 0) + 1));
        return Object.entries(n).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'id'));
    }, [aktif]);

    useEffect(() => {
        const q = new URLSearchParams(window.location.search);
        if (q.get('baru')) setLembar({});
        else if (q.get('lihat') && toko.some((t) => t.id === Number(q.get('lihat')))) setLembar({ id: Number(q.get('lihat')) });
        if (q.size) router.replace({ url: route('toko.index'), preserveState: true, preserveScroll: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const pulihkan = (t) => router.post(route('toko.pulihkan', t.id), {}, { preserveScroll: true, preserveState: true });
    const buka = (t) => setLembar({ id: t.id });

    return (
        <TakarLayout halaman="toko" judul="Toko">
            <KepalaHalaman
                judul="Toko"
                aksi={
                    <>
                        <SegmenMaster aktif="toko" jumlah={{ toko: aktif.length, produk: jumlahProduk }} />
                        <button type="button" className="btn ink" onClick={() => setLembar({})}>
                            <Ikon nama="plus" />
                            <span>
                                Tambah<span className="t-xs-hide"> toko</span>
                            </span>
                        </button>
                    </>
                }
            >
                Toko yang menerima titipan. Tagihan dikirim ke nomor WhatsApp masing-masing toko.
            </KepalaHalaman>

            {aktif.length > 0 && <StatistikToko aktif={aktif} area={areaDaftar.length} bulan={bulan} periode={periode} />}

            {toko.length === 0 ? (
                <section className="card tcard">
                    <Kosong
                        ikon="store"
                        judul="Belum ada toko"
                        aksi={
                            <button type="button" className="btn w" onClick={() => setLembar({})}>
                                <Ikon nama="plus" />
                                Tambah toko pertama
                            </button>
                        }
                    >
                        Tambahkan warung, kantin, atau koperasi yang Ibu titipi. Cukup nama, area, dan nomor WhatsApp-nya.
                    </Kosong>
                </section>
            ) : (
                <div className="tgrid">
                    <section className="card tcard" aria-label="Daftar toko">
                        <div className="tbar">
                            <div className="seg" role="tablist" aria-label="Status toko">
                                {[
                                    ['aktif', 'Aktif', aktif.length],
                                    ['berhenti', 'Berhenti', berhentiDaftar.length],
                                ].map(([k, label, n]) => (
                                    <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
                                        {label}
                                        <span>{n}</span>
                                    </button>
                                ))}
                            </div>
                            <div className="r">
                                {area && (
                                    <button type="button" className="chip on" onClick={() => setArea(null)} aria-label={`Hapus saringan area ${area}`}>
                                        {area}
                                        <Ikon nama="x" />
                                    </button>
                                )}
                                <KotakCari value={cari} onChange={setCari} placeholder="Cari nama, area, atau nomor WA" />
                            </div>
                        </div>

                        {hasil.length === 0 ? (
                            <Kosong ikon={cari || area ? 'search' : 'archive'} judul={cari || area ? 'Tidak ada toko yang cocok' : 'Belum ada toko yang berhenti'} kecil>
                                {cari || area
                                    ? 'Coba kata lain, atau hapus saringan area.'
                                    : 'Toko yang tidak dititipi lagi pindah ke sini. Riwayat kiriman dan tagihannya tetap tersimpan.'}
                            </Kosong>
                        ) : (
                            <div className="tbl tt" role="table" aria-label="Toko">
                                <div className="th" role="row">
                                    <span role="columnheader">Toko</span>
                                    <span role="columnheader">Area</span>
                                    <span role="columnheader">WhatsApp</span>
                                    <span role="columnheader" className="r">
                                        Kiriman terakhir
                                    </span>
                                    <span role="columnheader" className="sr-only">
                                        Pilihan
                                    </span>
                                </div>
                                {hasil.map((t) => (
                                    <BarisToko
                                        key={t.id}
                                        t={t}
                                        lit={sorot === t.id}
                                        onSorot={setSorot}
                                        onBuka={() => buka(t)}
                                        onBerhenti={() => setBerhenti(t)}
                                        onPulihkan={() => pulihkan(t)}
                                    />
                                ))}
                            </div>
                        )}
                    </section>

                    {aktif.length > 0 && (
                        <PetaToko toko={aktif} area={area} setArea={setArea} areaDaftar={areaDaftar} sorot={sorot} setSorot={setSorot} onBuka={buka} />
                    )}
                </div>
            )}

            <FormToko
                buka={lembar !== null}
                toko={lembar?.id ? toko.find((t) => t.id === lembar.id) : null}
                areaDaftar={areaDaftar.map(([a]) => a)}
                onTutup={() => setLembar(null)}
                onBerhenti={(t) => setBerhenti(t)}
            />

            <Konfirmasi
                buka={berhenti !== null}
                onTutup={() => setBerhenti(null)}
                ikon="archive"
                judul={`Berhenti menitip di ${berhenti?.nama ?? ''}?`}
                aksi="Berhenti titip"
                onAksi={() =>
                    router.post(route('toko.arsip', berhenti.id), {}, {
                        preserveScroll: true,
                        preserveState: true,
                        onSuccess: () => {
                            setBerhenti(null);
                            setLembar(null);
                        },
                    })
                }
            >
                Toko ini tidak muncul lagi di kiriman dan laporan sisa bulan berikutnya. Tagihan yang masih terbuka dan riwayatnya tetap tersimpan, dan toko bisa diaktifkan lagi.
            </Konfirmasi>
        </TakarLayout>
    );
}

function StatistikToko({ aktif, area, bulan, periode }) {
    const tanpaTitik = aktif.filter((t) => !adaTitik(t)).length;
    const dikirim = aktif.filter((t) => t.kirimanTerakhir?.tanggal?.startsWith(periode)).length;
    const terbaru = [...aktif].sort((a, b) => b.bergabung.localeCompare(a.bergabung))[0];
    const [y, m] = terbaru.bergabung.split('-').map(Number);
    return (
        <Statistik
            item={[
                { label: 'Toko aktif', ikon: 'store', nilai: aktif.length, satuan: 'toko', ket: `tersebar di ${area} area` },
                { label: `Dikirimi ${bulan}`, ikon: 'motorbike', nilai: dikirim, satuan: `dari ${aktif.length}`, ket: `toko sudah dikirimi ${bulan}` },
                tanpaTitik > 0
                    ? { label: 'Tanpa titik lokasi', ikon: 'map-pin-off', nilai: tanpaTitik, satuan: 'toko', ket: 'belum punya titik lokasi' }
                    : { label: 'Titik lokasi', ikon: 'map-pin', nilai: 'Lengkap', ket: 'semua toko punya titik lokasi' },
                { label: 'Toko terbaru', ikon: 'plus', nilai: terbaru.nama, ket: `bergabung ${BULAN[m - 1]} ${y}` },
            ]}
        />
    );
}

function BarisToko({ t, lit, onSorot, onBuka, onBerhenti, onPulihkan }) {
    return (
        <div className={`tr ${t.diarsipkan ? 'off' : ''} ${lit ? 'lit' : ''}`} role="row" onMouseEnter={() => onSorot(t.id)} onMouseLeave={() => onSorot(null)}>
            <button type="button" className="tr-hit" onClick={onBuka} aria-label={`Ubah ${t.nama}`} onFocus={() => onSorot(t.id)} onBlur={() => onSorot(null)} />
            <span className="who" role="cell">
                <AvatarToko status={t.statusLaporan === 'baru' ? 'belum_lapor' : undefined} />
                <span className="min-w-0">
                    <b>{t.nama}</b>
                    <small>
                        <span className="t-hp">{t.area} · </span>
                        {t.alamat ?? 'Alamat belum diisi'}
                        {!adaTitik(t) && (
                            <span className="nopin" data-tip="Belum ada titik lokasi">
                                <Ikon nama="map-pin-off" />
                            </span>
                        )}
                    </small>
                </span>
            </span>
            <span className="t-tab" role="cell">
                {t.area}
            </span>
            <span className="t-tab tr-x wa" role="cell">
                <span className="num">{nomorWa(t.wa)}</span>
                <a className="ib sm rd gh" href={`https://wa.me/${t.wa}`} target="_blank" rel="noreferrer" aria-label={`Buka WhatsApp ${t.nama}`} data-tip="Buka WhatsApp">
                    <Ikon nama="message-circle" />
                </a>
            </span>
            <span className="r t-tab" role="cell">
                {t.kirimanTerakhir ? (
                    <>
                        <b className="num">{tanggalPendek(t.kirimanTerakhir.tanggal)}</b>
                        <small className="block">{t.kirimanTerakhir.pcs} pcs</small>
                    </>
                ) : (
                    <small>Belum pernah</small>
                )}
            </span>
            <span className="tr-m" role="cell">
                <MenuBaris
                    label={`Pilihan untuk ${t.nama}`}
                    item={
                        t.diarsipkan
                            ? [{ ikon: 'archive-restore', label: 'Aktifkan lagi', onClick: onPulihkan }]
                            : [
                                  { ikon: 'pencil', label: 'Ubah toko', onClick: onBuka },
                                  { ikon: 'motorbike', label: 'Catat kiriman', onClick: () => router.visit(route('kiriman.create', { toko: t.id })) },
                                  { ikon: 'archive', label: 'Berhenti titip', onClick: onBerhenti },
                              ]
                    }
                />
            </span>
        </div>
    );
}

/**
 * Peta toko: titik di posisi sebenarnya (dari koordinat), tanpa ubin peta.
 * Cukup untuk melihat sebaran dan merencanakan rute kurir; area di bawahnya sekaligus saringan tabel.
 */
function PetaToko({ toko, area, setArea, areaDaftar, sorot, setSorot, onBuka }) {
    const kotak = useRef(null);
    const [rasio, setRasio] = useState(1.3);
    useLayoutEffect(() => {
        const ro = new ResizeObserver(([e]) => e.contentRect.height && setRasio(e.contentRect.width / e.contentRect.height));
        ro.observe(kotak.current);
        return () => ro.disconnect();
    }, []);

    const [semuaTanpa, setSemuaTanpa] = useState(false);
    const bertitik = toko.filter(adaTitik);
    const tanpa = toko.filter((t) => !adaTitik(t));

    // Proyeksi sederhana: bujur dikali cos(lintang) supaya jarak timur-barat tidak melebar; batas dilebarkan mengikuti rasio kotak.
    const posisi = useMemo(() => {
        if (!bertitik.length) return {};
        const k = Math.cos((bertitik.reduce((a, t) => a + t.lat, 0) / bertitik.length) * (Math.PI / 180));
        const xs = bertitik.map((t) => t.lng * k);
        const ys = bertitik.map((t) => t.lat);
        let [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        let w = Math.max(x1 - x0, 0.01);
        let h = Math.max(y1 - y0, 0.01);
        if (w / h > rasio) h = w / rasio;
        else w = h * rasio;
        const cx = (x0 + x1) / 2;
        const cy = (y0 + y1) / 2;
        const p = {};
        bertitik.forEach((t) => {
            p[t.id] = { x: 50 + ((t.lng * k - cx) / w) * 84, y: 50 - ((t.lat - cy) / h) * 80 };
        });
        return p;
    }, [bertitik, rasio]);

    return (
        <aside className="card peta" aria-label="Peta toko">
            <div className="ch">
                <div>
                    <h2>Sebaran toko</h2>
                    <small>
                        {bertitik.length} dari {toko.length} toko punya titik lokasi
                    </small>
                </div>
            </div>
            <div className="pt-box" ref={kotak}>
                <span className="pt-u" aria-hidden="true">
                    U
                </span>
                {bertitik.map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        className={`pt-d ${area && t.area !== area ? 'dim' : ''} ${sorot === t.id ? 'lit' : ''} ${area === t.area ? 'on' : ''}`}
                        style={{ left: `${posisi[t.id]?.x}%`, top: `${posisi[t.id]?.y}%` }}
                        aria-label={`${t.nama}, ${t.area}`}
                        data-tip={`${t.nama} · ${t.area}`}
                        onMouseEnter={() => setSorot(t.id)}
                        onMouseLeave={() => setSorot(null)}
                        onClick={() => onBuka(t)}
                    />
                ))}
            </div>
            {tanpa.length > 0 && (
                <div className="pt-no">
                    <Ikon nama="map-pin-off" />
                    <p>
                        <b>Belum ada titik:</b>{' '}
                        {(semuaTanpa ? tanpa : tanpa.slice(0, 3)).map((t, i, l) => (
                            <Fragment key={t.id}>
                                {/* Koma menempel pada nama, tidak pernah terlempar ke awal baris. */}
                                <span className="pt-nm">
                                    <button type="button" className="lnk" onClick={() => onBuka(t)}>
                                        {t.nama}
                                    </button>
                                    {i < l.length - 1 ? ',' : ''}
                                </span>{' '}
                            </Fragment>
                        ))}
                        {tanpa.length > 3 && (
                            <button type="button" className="lnk sm" onClick={() => setSemuaTanpa((x) => !x)} aria-expanded={semuaTanpa}>
                                {semuaTanpa ? 'Ringkas' : `+${tanpa.length - 3} lainnya`}
                            </button>
                        )}
                    </p>
                </div>
            )}
            <div className="pt-ar" role="group" aria-label="Saring menurut area">
                {areaDaftar.map(([a, n]) => (
                    <button key={a} type="button" className="chip" aria-pressed={area === a} onClick={() => setArea(area === a ? null : a)}>
                        {a}
                        <span>{n}</span>
                    </button>
                ))}
            </div>
        </aside>
    );
}

function FormToko({ buka, toko, areaDaftar, onTutup, onBerhenti }) {
    const form = useForm(KOSONG);
    const [kirim, gagal, hapusGagal] = useKirimForm();
    const [tanya, setTanya] = useState(false);
    const [galatLokasi, setGalatLokasi] = useState(null);

    useEffect(() => {
        if (!buka) return;
        const awal = toko
            ? { nama: toko.nama, area: toko.area, alamat: toko.alamat ?? '', wa: nomorWa(toko.wa).replace(/-/g, ' '), lokasi: adaTitik(toko) ? koordinat(toko.lat, toko.lng) : '' }
            : KOSONG;
        form.setDefaults(awal);
        form.setData(awal);
        form.clearErrors();
        setGalatLokasi(null);
        hapusGagal();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [buka, toko?.id]);

    const tutup = useCallback(() => (form.isDirty ? setTanya(true) : onTutup()), [form.isDirty, onTutup]);

    const d = form.data;
    const e = form.errors;
    // Ubah isian sekaligus hapus galat kolom itu: pesan merah hilang begitu Ibu memperbaikinya.
    const isi = (k, v) => {
        form.setData(k, v);
        if (form.errors[k]) form.clearErrors(k);
    };
    const titik = bacaKoordinat(d.lokasi);
    const wa = rapikanWa(d.wa);
    const saranArea = areaDaftar.filter((a) => a !== d.area && (!d.area || a.toLowerCase().includes(d.area.toLowerCase()))).slice(0, 6);

    const simpan = () => {
        if (d.lokasi.trim() && !titik) {
            setGalatLokasi('Titik lokasi tidak terbaca. Tempel tautan Google Maps atau tulis seperti -6.89, 107.61.');
            return;
        }
        setGalatLokasi(null);
        form.transform((x) => ({ nama: x.nama, area: x.area, alamat: x.alamat, wa: x.wa, lat: titik?.lat ?? null, lng: titik?.lng ?? null }));
        kirim(form, toko ? 'put' : 'post', toko ? route('toko.update', toko.id) : route('toko.store'), { onSuccess: () => onTutup() });
    };

    return (
        <>
            <Lembar
                buka={buka}
                onTutup={tutup}
                onSubmit={simpan}
                label={toko ? `Ubah ${toko.nama}` : 'Tambah toko'}
                judul={toko ? 'Ubah toko' : 'Tambah toko'}
                sub={toko ? toko.nama : 'Toko baru langsung bisa dipilih di kiriman'}
                kepala={<AvatarToko className="lg" />}
                kaki={
                    <>
                        {toko && !toko.diarsipkan && (
                            <button type="button" className="btn gh" onClick={() => onBerhenti(toko)}>
                                <Ikon nama="archive" />
                                <span className="t-hp-hide">Berhenti titip</span>
                            </button>
                        )}
                        <span className="flex-1" />
                        <button type="button" className="btn w" onClick={tutup}>
                            Batal
                        </button>
                        <button type="submit" className="btn ink" disabled={form.processing}>
                            {form.processing ? 'Menyimpan…' : 'Simpan toko'}
                        </button>
                    </>
                }
            >
                <div className="fgrid">
                    <Kolom label="Nama toko" galat={e.nama} petunjuk="Nama yang dikenal kurir dan tertulis di tagihan.">
                        {(a) => <Masukan {...a} value={d.nama} onChange={(x) => isi('nama', x.target.value)} maxLength={60} placeholder="Warung Bu Sari" data-autofocus />}
                    </Kolom>
                    <Kolom label="Area" galat={e.area} petunjuk={saranArea.length ? null : 'Kecamatan atau kawasan, untuk mengelompokkan rute kirim.'}>
                        {(a) => (
                            <>
                                <Masukan {...a} value={d.area} onChange={(x) => isi('area', x.target.value)} maxLength={40} placeholder="Dago" />
                                {saranArea.length > 0 && (
                                    <div className="chips" role="group" aria-label="Area yang sudah ada">
                                        {saranArea.map((s) => (
                                            <button key={s} type="button" className="chip sm" onClick={() => isi('area', s)}>
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </Kolom>
                    <Kolom label="Alamat" opsional galat={e.alamat}>
                        {(a) => (
                            <div className="in ta">
                                <textarea {...a} rows={2} value={d.alamat} onChange={(x) => isi('alamat', x.target.value)} maxLength={160} placeholder="Jl. Dago Barat No. 7" />
                            </div>
                        )}
                    </Kolom>
                    <Kolom
                        label="Nomor WhatsApp"
                        galat={e.wa}
                        petunjuk={
                            waValid(wa) ? (
                                <span className="wa-ok">
                                    <Ikon nama="check" />
                                    Tagihan dikirim ke +{wa.slice(0, 2)} {nomorWa(wa).slice(1)}.{' '}
                                    <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="lnk">
                                        Coba buka chat
                                    </a>
                                </span>
                            ) : (
                                'Tulis seperti di HP, misalnya 0812 3456 7890.'
                            )
                        }
                    >
                        {(a) => <Masukan {...a} type="tel" inputMode="tel" value={d.wa} onChange={(x) => isi('wa', x.target.value)} maxLength={20} placeholder="0812 3456 7890" />}
                    </Kolom>
                    <Kolom
                        label="Titik lokasi"
                        opsional
                        galat={galatLokasi ?? e.lat ?? e.lng}
                        petunjuk={
                            titik ? (
                                <span className="wa-ok">
                                    <Ikon nama="map-pin" />
                                    Terbaca {koordinat(titik.lat, titik.lng)}.{' '}
                                    <a href={`https://www.google.com/maps?q=${titik.lat},${titik.lng}`} target="_blank" rel="noreferrer" className="lnk">
                                        Lihat di peta
                                    </a>
                                </span>
                            ) : (
                                'Tempel tautan dari Google Maps. Membantu kurir dan peta sebaran toko.'
                            )
                        }
                    >
                        {(a) => (
                            <Masukan
                                {...a}
                                value={d.lokasi}
                                onChange={(x) => {
                                    isi('lokasi', x.target.value);
                                    setGalatLokasi(null);
                                    if (e.lat || e.lng) form.clearErrors('lat', 'lng');
                                }}
                                placeholder="https://maps.google.com/… atau -6.89, 107.61"
                            />
                        )}
                    </Kolom>

                    <GagalSimpan jenis={gagal} onCobaLagi={() => {}} />
                </div>
            </Lembar>

            <Konfirmasi
                buka={tanya}
                onTutup={() => setTanya(false)}
                judul="Buang perubahan?"
                aksi="Buang perubahan"
                batal="Lanjut mengisi"
                onAksi={() => {
                    setTanya(false);
                    form.reset();
                    onTutup();
                }}
            >
                Isian toko ini belum disimpan dan akan hilang.
            </Konfirmasi>
        </>
    );
}
