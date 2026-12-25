import { router, useForm, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon from '@/Components/Takar/Ikon';
import Lembar, { Konfirmasi } from '@/Components/Takar/Lembar';
import { GagalSimpan, Kolom, Masukan, MasukanAngka, MasukanUang } from '@/Components/Takar/Isian';
import { KepalaHalaman, Kosong, KotakCari, MenuBaris, SegmenMaster, Statistik } from '@/Components/Takar/Halaman';
import { ribuan, rupiah } from '@/lib/format';
import { useKirimForm } from '@/lib/kirim';

/** Nama ikon untuk pembaca layar dan tooltip. */
const NAMA_IKON = { package: 'Kemasan', flame: 'Pedas', wheat: 'Gandum', cookie: 'Kue kering', croissant: 'Roti', nut: 'Kacang', 'disc-3': 'Keripik bulat', candy: 'Permen', 'cake-slice': 'Kue', donut: 'Donat', sandwich: 'Roti lapis', coffee: 'Kopi', 'cup-soda': 'Minuman', egg: 'Telur', popcorn: 'Berondong', citrus: 'Buah' };

const KOSONG = { nama: '', namaPendek: '', ikon: 'package', hargaSetor: '', hargaJualSaran: '', masaSimpanHari: '' };

/**
 * Produk (§6.3). Daftar produk yang dititipkan beserta harga setor (dasar tagihan),
 * harga jual saran (untung toko) dan masa simpan. Diarsipkan, tidak pernah dihapus.
 */
export default function ProdukIndex({ produk, ikonPilihan, bulan }) {
    const { aplikasi } = usePage().props;
    const [tab, setTab] = useState('aktif');
    const [cari, setCari] = useState('');
    const [lembar, setLembar] = useState(null); // null | { id?: number }
    const [arsip, setArsip] = useState(null);

    const aktif = produk.filter((p) => !p.diarsipkan);
    const diarsip = produk.filter((p) => p.diarsipkan);
    const daftar = tab === 'aktif' ? aktif : diarsip;

    // Produk arsip terakhir dipulihkan: kembali ke tab Aktif, jangan tinggalkan Ibu di daftar kosong.
    useEffect(() => {
        if (tab === 'arsip' && diarsip.length === 0) setTab('aktif');
    }, [tab, diarsip.length]);
    const hasil = useMemo(() => {
        const q = cari.trim().toLowerCase();
        return q ? daftar.filter((p) => `${p.nama} ${p.namaPendek}`.toLowerCase().includes(q)) : daftar;
    }, [daftar, cari]);

    // Skala bersama untuk penggaris masa simpan: kelipatan 30 hari di atas yang terlama.
    const skalaHari = Math.max(30, Math.ceil(Math.max(0, ...aktif.map((p) => p.masaSimpanHari)) / 30) * 30);

    // ?baru=1 dari palet perintah, ?lihat=id dari tautan lain.
    useEffect(() => {
        const q = new URLSearchParams(window.location.search);
        if (q.get('baru')) setLembar({});
        else if (q.get('lihat') && produk.some((p) => p.id === Number(q.get('lihat')))) setLembar({ id: Number(q.get('lihat')) });
        if (q.size) router.replace({ url: route('produk.index'), preserveState: true, preserveScroll: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const pulihkan = (p) => router.post(route('produk.pulihkan', p.id), {}, { preserveScroll: true, preserveState: true });

    return (
        <TakarLayout halaman="produk" judul="Produk">
            <KepalaHalaman
                judul="Produk"
                aksi={
                    <>
                        <SegmenMaster aktif="produk" jumlah={{ toko: aplikasi.toko.length, produk: aktif.length }} />
                        <button type="button" className="btn ink" onClick={() => setLembar({})}>
                            <Ikon nama="plus" />
                            <span>
                                Tambah<span className="t-xs-hide"> produk</span>
                            </span>
                        </button>
                    </>
                }
            >
                Harga setor di sini dipakai untuk menghitung tagihan setiap toko.
            </KepalaHalaman>

            {aktif.length > 0 && <StatistikProduk aktif={aktif} bulan={bulan} />}

            <section className="card tcard" aria-label="Daftar produk">
                {produk.length === 0 ? (
                    <Kosong
                        ikon="package-plus"
                        judul="Belum ada produk"
                        aksi={
                            <button type="button" className="btn w" onClick={() => setLembar({})}>
                                <Ikon nama="plus" />
                                Tambah produk pertama
                            </button>
                        }
                    >
                        Tambahkan produk yang Ibu titipkan beserta harga setornya. Setelah itu kiriman dan tagihan bisa dicatat.
                    </Kosong>
                ) : (
                    <>
                        <div className="tbar">
                            <div className="seg" role="tablist" aria-label="Status produk">
                                {[
                                    ['aktif', 'Aktif', aktif.length],
                                    ['arsip', 'Diarsipkan', diarsip.length],
                                ].map(([k, label, n]) => (
                                    <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
                                        {label}
                                        <span>{n}</span>
                                    </button>
                                ))}
                            </div>
                            {produk.length > 6 && <KotakCari value={cari} onChange={setCari} placeholder="Cari produk" />}
                        </div>

                        {hasil.length === 0 ? (
                            <Kosong ikon={cari ? 'search' : 'archive'} judul={cari ? `Tidak ada produk “${cari}”` : 'Belum ada produk yang diarsipkan'} kecil>
                                {cari ? 'Coba nama lain atau nama pendeknya.' : 'Produk yang tidak dijual lagi pindah ke sini. Riwayat kiriman dan tagihannya tetap tersimpan.'}
                            </Kosong>
                        ) : (
                            <div className="tbl tp" role="table" aria-label={tab === 'aktif' ? 'Produk aktif' : 'Produk diarsipkan'}>
                                <div className="th" role="row">
                                    <span role="columnheader">Produk</span>
                                    <span role="columnheader" className="r">
                                        Harga setor
                                    </span>
                                    <span role="columnheader">Harga jual saran</span>
                                    <span role="columnheader">Masa simpan</span>
                                    <span role="columnheader" className="r t-dsk">
                                        Kiriman {bulan}
                                    </span>
                                    <span role="columnheader" className="sr-only">
                                        Pilihan
                                    </span>
                                </div>
                                {hasil.map((p) => (
                                    <BarisProduk
                                        key={p.id}
                                        p={p}
                                        skalaHari={skalaHari}
                                        onBuka={() => setLembar({ id: p.id })}
                                        onArsip={() => setArsip(p)}
                                        onPulihkan={() => pulihkan(p)}
                                    />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </section>

            <FormProduk
                buka={lembar !== null}
                produk={lembar?.id ? produk.find((p) => p.id === lembar.id) : null}
                ikonPilihan={ikonPilihan}
                onTutup={() => setLembar(null)}
                onArsip={(p) => setArsip(p)}
            />

            <Konfirmasi
                buka={arsip !== null}
                onTutup={() => setArsip(null)}
                ikon="archive"
                judul={`Arsipkan ${arsip?.namaPendek ?? ''}?`}
                aksi="Arsipkan"
                onAksi={() =>
                    router.post(route('produk.arsip', arsip.id), {}, {
                        preserveScroll: true,
                        preserveState: true,
                        onSuccess: () => {
                            setArsip(null);
                            setLembar(null);
                        },
                    })
                }
            >
                Produk ini tidak bisa dipilih lagi di kiriman baru. Riwayat kiriman dan tagihannya tetap utuh, dan bisa diaktifkan lagi kapan saja.
            </Konfirmasi>
        </TakarLayout>
    );
}

function StatistikProduk({ aktif, bulan }) {
    const rata = aktif.reduce((a, p) => a + p.hargaSetor, 0) / aktif.length;
    const tercepat = [...aktif].sort((a, b) => a.masaSimpanHari - b.masaSimpanHari)[0];
    const laris = [...aktif].sort((a, b) => b.terjualBulanIni - a.terjualBulanIni)[0];
    return (
        <Statistik
            item={[
                { label: 'Produk aktif', ikon: 'package', nilai: aktif.length, satuan: 'produk', ket: 'dititipkan ke toko' },
                { label: 'Rata-rata harga setor', ikon: 'banknote', nilai: rupiah(rata), ket: 'per pcs, semua produk' },
                { label: 'Masa simpan terpendek', ikon: 'hourglass', nilai: tercepat.masaSimpanHari, satuan: 'hari', ket: `${tercepat.namaPendek} paling cepat basi` },
                laris.terjualBulanIni > 0
                    ? { label: 'Produk terlaris', ikon: 'trending-up', nilai: laris.namaPendek, ket: `${ribuan(laris.terjualBulanIni)} pcs terjual ${bulan}` }
                    : { label: 'Produk terlaris', ikon: 'trending-up', nilai: '–', ket: `belum ada laporan ${bulan}` },
            ]}
        />
    );
}

function BarisProduk({ p, skalaHari, onBuka, onArsip, onPulihkan }) {
    const untung = p.hargaJualSaran ? p.hargaJualSaran - p.hargaSetor : null;
    const persen = untung !== null ? Math.round((untung / p.hargaJualSaran) * 100) : null;

    return (
        <div className={`tr ${p.diarsipkan ? 'off' : ''}`} role="row">
            {/* Seluruh baris bisa diklik; tombol tersembunyi ini jalur keyboard dan pembaca layar. */}
            <button type="button" className="tr-hit" onClick={onBuka} aria-label={`Ubah ${p.nama}`} />
            <span className="who" role="cell">
                <span className="tile pt" aria-hidden="true">
                    <Ikon nama={p.ikon} />
                </span>
                <span className="min-w-0">
                    <b>{p.nama}</b>
                    <small>
                        {p.namaPendek}
                        <span className="t-hp">
                            {' '}
                            · {rupiah(p.hargaSetor)} · {p.masaSimpanHari} hari
                        </span>
                    </small>
                </span>
            </span>
            <span className="num r t-tab" role="cell">
                {rupiah(p.hargaSetor)}
            </span>
            <span className="t-tab" role="cell">
                {untung !== null ? (
                    <span className="mg">
                        <span className="mg-t">
                            <b>{rupiah(p.hargaJualSaran)}</b>
                            <small>
                                toko untung {rupiah(untung)} ({persen}%)
                            </small>
                        </span>
                        <span className="mg-b" aria-hidden="true">
                            <i style={{ width: `${100 - persen}%` }} />
                        </span>
                    </span>
                ) : (
                    <small className="i">Toko menentukan sendiri</small>
                )}
            </span>
            <span className="t-tab" role="cell">
                <Penggaris hari={p.masaSimpanHari} skala={skalaHari} />
            </span>
            <span className="r t-dsk" role="cell">
                {p.pcsBulanIni > 0 ? (
                    <>
                        <b className="num">{ribuan(p.pcsBulanIni)} pcs</b>
                        <small className="block">{p.tokoBulanIni} toko</small>
                    </>
                ) : (
                    <small>Belum dikirim</small>
                )}
            </span>
            <span className="tr-m" role="cell">
                <MenuBaris
                    label={`Pilihan untuk ${p.nama}`}
                    item={
                        p.diarsipkan
                            ? [{ ikon: 'archive-restore', label: 'Aktifkan lagi', onClick: onPulihkan }]
                            : [
                                  { ikon: 'pencil', label: 'Ubah produk', onClick: onBuka },
                                  { ikon: 'archive', label: 'Arsipkan', onClick: onArsip },
                              ]
                    }
                />
            </span>
        </div>
    );
}

/**
 * Penggaris masa simpan: semua produk di skala yang sama, garis bantu tiap 30 hari,
 * jadi yang cepat basi terlihat pendek tanpa perlu membaca angkanya.
 */
function Penggaris({ hari, skala }) {
    const garis = Array.from({ length: skala / 30 - 1 }, (_, i) => ((i + 1) * 30) / skala);
    return (
        <span className="rul">
            <span className="rul-b" aria-hidden="true">
                <i style={{ width: `${Math.min(100, (hari / skala) * 100)}%` }} />
                {garis.map((g) => (
                    <em key={g} style={{ left: `${g * 100}%` }} />
                ))}
            </span>
            <b>
                {hari} <small>hari</small>
            </b>
        </span>
    );
}

function FormProduk({ buka, produk, ikonPilihan, onTutup, onArsip }) {
    const form = useForm(KOSONG);
    const [kirim, gagal, hapusGagal] = useKirimForm();
    const [tanya, setTanya] = useState(false);

    // Isi ulang setiap kali lembar dibuka untuk produk lain.
    useEffect(() => {
        if (!buka) return;
        const awal = produk
            ? { nama: produk.nama, namaPendek: produk.namaPendek, ikon: produk.ikon, hargaSetor: produk.hargaSetor, hargaJualSaran: produk.hargaJualSaran ?? '', masaSimpanHari: produk.masaSimpanHari }
            : KOSONG;
        form.setDefaults(awal);
        form.setData(awal);
        form.clearErrors();
        hapusGagal();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [buka, produk?.id]);

    const tutup = useCallback(() => (form.isDirty ? setTanya(true) : onTutup()), [form.isDirty, onTutup]);

    const simpan = () =>
        kirim(form, produk ? 'put' : 'post', produk ? route('produk.update', produk.id) : route('produk.store'), {
            onSuccess: () => onTutup(),
        });

    const d = form.data;
    const e = form.errors;
    // Ubah isian sekaligus hapus galat kolom itu: pesan merah hilang begitu Ibu memperbaikinya.
    const isi = (k, v) => {
        form.setData(k, v);
        if (form.errors[k]) form.clearErrors(k);
    };
    const untung = d.hargaSetor !== '' && d.hargaJualSaran !== '' ? d.hargaJualSaran - d.hargaSetor : null;

    return (
        <>
            <Lembar
                buka={buka}
                onTutup={tutup}
                onSubmit={simpan}
                label={produk ? `Ubah ${produk.nama}` : 'Tambah produk'}
                judul={produk ? 'Ubah produk' : 'Tambah produk'}
                sub={produk ? produk.nama : 'Produk baru langsung bisa dipilih di kiriman'}
                kepala={
                    <span className="tile pt lg" aria-hidden="true">
                        <Ikon nama={d.ikon} />
                    </span>
                }
                kaki={
                    <>
                        {produk && (
                            <button type="button" className="btn gh" onClick={() => onArsip(produk)}>
                                <Ikon nama="archive" />
                                <span className="t-hp-hide">Arsipkan</span>
                            </button>
                        )}
                        <span className="flex-1" />
                        <button type="button" className="btn w" onClick={tutup}>
                            Batal
                        </button>
                        <button type="submit" className="btn ink" disabled={form.processing}>
                            {form.processing ? 'Menyimpan…' : 'Simpan produk'}
                        </button>
                    </>
                }
            >
                <div className="fgrid">
                    <Kolom label="Nama produk" galat={e.nama} petunjuk="Seperti yang tertulis di kemasan.">
                        {(a) => <Masukan {...a} value={d.nama} onChange={(x) => isi('nama', x.target.value)} maxLength={60} placeholder="Keripik singkong balado" data-autofocus />}
                    </Kolom>
                    <Kolom
                        label="Nama pendek"
                        galat={e.namaPendek}
                        petunjuk="Dipakai di grafik, laporan sisa, dan surat jalan."
                        aksi={<span className="fl-c">{d.namaPendek.length}/14</span>}
                    >
                        {(a) => <Masukan {...a} value={d.namaPendek} onChange={(x) => isi('namaPendek', x.target.value)} maxLength={14} placeholder="Balado" />}
                    </Kolom>

                    <fieldset className="fl">
                        <legend className="fl-l">Ikon</legend>
                        <div
                            className="ikg"
                            role="radiogroup"
                            aria-label="Ikon produk"
                            onKeyDown={(ev) => {
                                // Pola radio: satu tab stop, panah memindah pilihan (8 per baris).
                                const arah = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 8, ArrowUp: -8 }[ev.key];
                                if (!arah) return;
                                ev.preventDefault();
                                const i = ikonPilihan.indexOf(d.ikon);
                                const baru = ikonPilihan[(i + arah + ikonPilihan.length) % ikonPilihan.length];
                                isi('ikon', baru);
                                ev.currentTarget.querySelector(`[data-ik="${baru}"]`)?.focus();
                            }}
                        >
                            {ikonPilihan.map((ik) => (
                                <button key={ik} type="button" role="radio" aria-checked={d.ikon === ik} tabIndex={d.ikon === ik ? 0 : -1} data-ik={ik} aria-label={NAMA_IKON[ik] ?? ik} data-tip={NAMA_IKON[ik] ?? ik} className="ikb" onClick={() => isi('ikon', ik)}>
                                    <Ikon nama={ik} />
                                </button>
                            ))}
                        </div>
                    </fieldset>

                    <div className="f2">
                        <Kolom label="Harga setor" galat={e.hargaSetor} petunjuk="Yang Ibu tagih per pcs.">
                            {(a) => <MasukanUang {...a} value={d.hargaSetor} onChange={(v) => isi('hargaSetor', v)} placeholder="9.000" />}
                        </Kolom>
                        <Kolom label="Harga jual saran" opsional galat={e.hargaJualSaran}>
                            {(a) => <MasukanUang {...a} value={d.hargaJualSaran} onChange={(v) => isi('hargaJualSaran', v)} placeholder="12.000" />}
                        </Kolom>
                    </div>
                    <UntungToko setor={d.hargaSetor} jual={d.hargaJualSaran} untung={untung} />

                    <Kolom label="Masa simpan" galat={e.masaSimpanHari} petunjuk="Berapa hari produk masih layak dijual sejak dikirim.">
                        {(a) => (
                            <div className="fl-row">
                                <MasukanAngka {...a} value={d.masaSimpanHari} onChange={(v) => isi('masaSimpanHari', v)} akhir="hari" maks={730} placeholder="60" className="w-num" />
                                <div className="chips" role="group" aria-label="Pilihan cepat masa simpan">
                                    {[30, 45, 60, 90].map((h) => (
                                        <button key={h} type="button" className="chip" aria-pressed={d.masaSimpanHari === h} onClick={() => isi('masaSimpanHari', h)}>
                                            {h}
                                        </button>
                                    ))}
                                </div>
                            </div>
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
                Isian produk ini belum disimpan dan akan hilang.
            </Konfirmasi>
        </>
    );
}

/** Pratinjau untung toko: batang setor (gelap) dan untung toko (kobalt muda) dari harga jual. */
function UntungToko({ setor, jual, untung }) {
    if (setor === '' || jual === '') {
        return (
            <p className="mgp kos-t">
                <Ikon nama="info" />
                Tanpa harga jual saran, toko menentukan harga sendiri. Isi supaya toko tahu untungnya.
            </p>
        );
    }
    if (untung < 0) return null; // galat dari server sudah menjelaskan; pratinjau tidak ikut menebak
    const persen = Math.round((untung / jual) * 100);
    return (
        <div className="mgp" aria-live="polite">
            <span className="mg-b lg" aria-hidden="true">
                <i style={{ width: `${100 - persen}%` }} />
            </span>
            <div className="mgp-k">
                <span>
                    <i className="k1" />
                    Setor ke Ibu <b>{rupiah(setor)}</b>
                </span>
                <span>
                    <i className="k2" />
                    Untung toko <b>{rupiah(untung)}</b> ({persen}%)
                </span>
            </div>
        </div>
    );
}
