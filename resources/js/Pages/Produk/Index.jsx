import { Link, router, useForm, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTabDaftar } from '@/lib/tabDaftar';
import TakarLayout from '@/Layouts/TakarLayout';
import BukaTutup from '@/Components/Takar/BukaTutup';
import Ikon from '@/Components/Takar/Ikon';
import Lembar, { Konfirmasi } from '@/Components/Takar/Lembar';
import Segmented from '@/Components/Takar/Segmented';
import { GagalSimpan, Kolom, Masukan, MasukanAngka, MasukanUang } from '@/Components/Takar/Isian';
import { KepalaHalaman, Kosong, KotakCari, MenuBaris, SegmenMaster, Sorotan } from '@/Components/Takar/Halaman';
import { PetaUntung } from '@/Components/Takar/Visual';
import { BilahLaku, SelLaku, TrenBesar, ketStatusLaku, nadaLaku } from '@/Components/Takar/Laku';
import { ribuan, rupiah, usePanggil } from '@/lib/format';
import { useKirimForm } from '@/lib/kirim';

/** Nama ikon untuk pembaca layar dan tooltip. */
const NAMA_IKON = {
    package: 'Kemasan',
    flame: 'Pedas',
    wheat: 'Gandum',
    cookie: 'Kue kering',
    croissant: 'Roti',
    nut: 'Kacang',
    'disc-3': 'Keripik bulat',
    candy: 'Permen',
    'cake-slice': 'Kue',
    donut: 'Donat',
    sandwich: 'Roti lapis',
    coffee: 'Kopi',
    'cup-soda': 'Minuman',
    egg: 'Telur',
    popcorn: 'Berondong',
    citrus: 'Buah',
};

const KOSONG = { nama: '', namaPendek: '', ikon: 'package', hargaModal: '', hargaSetor: '', hargaJualSaran: '', masaSimpanHari: '' };

/**
 * Produk. Daftar produk yang dititipkan beserta harga modal (untung pemilik), harga setor (dasar tagihan),
 * harga jual saran (untung toko) dan masa simpan. Diarsipkan, tidak pernah dihapus.
 */
export default function ProdukIndex({ produk, ikonPilihan, bulan }) {
    const panggil = usePanggil();
    const { aplikasi } = usePage().props;
    const [cari, setCari] = useState('');
    const [lembar, setLembar] = useState(null); // null | { id?: number, mode: 'lihat' | 'ubah' }
    const [arsip, setArsip] = useState(null);
    const [sibuk, setSibuk] = useState(false);

    const aktif = produk.filter((p) => !p.diarsipkan);
    const diarsip = produk.filter((p) => p.diarsipkan);
    const [tab, gantiTab, kartu] = useTabDaftar(diarsip.length);
    const daftar = tab === 'aktif' ? aktif : diarsip;
    const hasil = useMemo(() => {
        const q = cari.trim().toLowerCase();
        const cocok = q ? daftar.filter((p) => `${p.nama} ${p.namaPendek}`.toLowerCase().includes(q)) : daftar;
        // Penyumbang untung terbesar di atas; modal kosong (untung belum bisa dihitung) paling bawah.
        return [...cocok].sort((a, b) => (untungBulan(b) ?? -Infinity) - (untungBulan(a) ?? -Infinity));
    }, [daftar, cari]);

    // Skala bersama untuk penggaris masa simpan: kelipatan 30 hari di atas yang terlama.
    const skalaHari = Math.max(30, Math.ceil(Math.max(0, ...aktif.map((p) => p.masaSimpanHari)) / 30) * 30);

    // ?baru=1 dari palet perintah, ?lihat=id dari tautan lain.
    useEffect(() => {
        const q = new URLSearchParams(window.location.search);
        if (q.get('baru')) setLembar({ mode: 'ubah' });
        else if (q.get('lihat') && produk.some((p) => p.id === Number(q.get('lihat')))) setLembar({ id: Number(q.get('lihat')), mode: 'lihat' });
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
                        <button type="button" className="btn ink" onClick={() => setLembar({ mode: 'ubah' })}>
                            <Ikon nama="plus" />
                            <span>
                                Tambah<span className="t-xs-hide"> produk</span>
                            </span>
                        </button>
                    </>
                }
            />

            {aktif.length > 0 && (
                <SorotanProduk
                    aktif={aktif}
                    bulan={bulan}
                    onBuka={(p) => setLembar({ id: p.id, mode: 'lihat' })}
                    onUbah={(p) => setLembar({ id: p.id, mode: 'ubah' })}
                />
            )}

            <section className="card tcard" aria-label="Daftar produk" ref={kartu}>
                {produk.length === 0 ? (
                    <Kosong
                        ikon="package-plus"
                        judul="Belum ada produk"
                        aksi={
                            <button type="button" className="btn w" onClick={() => setLembar({ mode: 'ubah' })}>
                                <Ikon nama="plus" />
                                Tambah produk pertama
                            </button>
                        }
                    >
                        Tambahkan produk yang {panggil} titipkan beserta harga setornya. Setelah itu kiriman dan tagihan bisa dicatat.
                    </Kosong>
                ) : (
                    <>
                        <div className="tbar">
                            <Segmented
                                label="Status produk"
                                value={tab}
                                onChange={gantiTab}
                                options={[
                                    ['aktif', 'Aktif', aktif.length],
                                    ['arsip', 'Diarsipkan', diarsip.length],
                                ].map(([value, nama, n]) => ({
                                    value,
                                    label: (
                                        <>
                                            {nama}
                                            <span>{n}</span>
                                        </>
                                    ),
                                }))}
                            />
                            {produk.length > 6 && <KotakCari value={cari} onChange={setCari} placeholder="Cari produk" />}
                        </div>

                        {hasil.length === 0 ? (
                            <Kosong ikon={cari ? 'search' : 'archive'} judul={cari ? `Tidak ada produk “${cari}”` : tab === 'aktif' ? 'Tidak ada produk aktif' : 'Belum ada produk yang diarsipkan'} kecil>
                                {cari
                                    ? 'Coba nama lain atau nama pendeknya.'
                                    : tab === 'aktif'
                                      ? 'Tambah produk baru, atau aktifkan lagi produk dari tab Diarsipkan.'
                                      : 'Produk yang tidak dijual lagi pindah ke sini. Riwayat kiriman dan tagihannya tetap tersimpan.'}
                            </Kosong>
                        ) : (
                            <div className="tbl tp" role="table" aria-label={tab === 'aktif' ? 'Produk aktif' : 'Produk diarsipkan'}>
                                <div className="th" role="row">
                                    <span role="columnheader">Produk</span>
                                    <span role="columnheader" className="r">
                                        Untung {bulan}
                                    </span>
                                    <span role="columnheader">Laku {bulan}</span>
                                    <span role="columnheader" className="r">
                                        Harga setor
                                    </span>
                                    <span role="columnheader" className="t-dsk">
                                        Masa simpan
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
                                        onBuka={() => setLembar({ id: p.id, mode: 'lihat' })}
                                        onUbah={() => setLembar({ id: p.id, mode: 'ubah' })}
                                        onArsip={() => setArsip(p)}
                                        onPulihkan={() => pulihkan(p)}
                                    />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </section>

            <DetailProduk
                buka={lembar?.mode === 'lihat'}
                produk={lembar?.id ? produk.find((p) => p.id === lembar.id) : null}
                bulan={bulan}
                onTutup={() => setLembar(null)}
                onUbah={() => setLembar((l) => ({ ...l, mode: 'ubah' }))}
                onArsip={(p) => setArsip(p)}
                onPulihkan={pulihkan}
            />

            <FormProduk
                buka={lembar?.mode === 'ubah'}
                produk={lembar?.id ? produk.find((p) => p.id === lembar.id) : null}
                ikonPilihan={ikonPilihan}
                onTutup={() => setLembar(null)}
                onArsip={(p) => setArsip(p)}
            />

            <Konfirmasi
                buka={arsip !== null}
                onTutup={() => !sibuk && setArsip(null)}
                ikon="archive"
                judul={`Arsipkan ${arsip?.namaPendek ?? ''}?`}
                aksi={sibuk ? 'Mengarsipkan…' : 'Arsipkan'}
                sibuk={sibuk}
                onAksi={() =>
                    router.post(
                        route('produk.arsip', arsip.id),
                        {},
                        {
                            preserveScroll: true,
                            preserveState: true,
                            onStart: () => setSibuk(true),
                            onFinish: () => setSibuk(false),
                            onSuccess: () => {
                                setArsip(null);
                                setLembar(null);
                            },
                        },
                    )
                }
            >
                Produk ini tidak bisa dipilih lagi di kiriman baru. Riwayat kiriman dan tagihannya tetap utuh, dan bisa diaktifkan lagi kapan saja.
            </Konfirmasi>
        </TakarLayout>
    );
}

/** Untung kotor bulan ini = terjual × (harga setor − harga modal). Modal kosong: null, bukan dianggap untung penuh. */
const untungBulan = (p) => (p.hargaModal == null ? null : (p.terjualBulanIni ?? 0) * (p.hargaSetor - p.hargaModal));

/**
 * Sorotan Produk: produk yang paling banyak menghasilkan untung bulan ini (bukan yang persen lakunya tertinggi: nastar laku 59%
 * tapi untung per pcs-nya paling besar). Di kanan: yang lakunya paling rendah, yang paling laku, yang paling cepat basi,
 * dan produk yang modalnya belum diisi atau dijual rugi.
 */
function SorotanProduk({ aktif, bulan, onBuka, onUbah }) {
    const dihitung = aktif.filter((p) => untungBulan(p) != null);
    const total = dihitung.reduce((a, p) => a + untungBulan(p), 0);
    const atas = dihitung.length ? dihitung.reduce((a, p) => (untungBulan(p) > untungBulan(a) ? p : a)) : null;
    const laku = aktif.filter((p) => p.laku?.nilai != null).sort((a, b) => b.laku.nilai - a.laku.nilai);
    const daftar = [];
    aktif
        .filter((p) => p.hargaModal == null || p.hargaSetor < p.hargaModal)
        .forEach((p) =>
            daftar.push({
                kunci: `m${p.id}`,
                ikon: 'circle-alert',
                nada: 'w',
                judul: p.hargaModal == null ? `Modal ${p.namaPendek} belum diisi` : `${p.namaPendek} dijual rugi`,
                ket: p.hargaModal == null ? 'Untungnya belum bisa dihitung' : `Harga setor ${rupiah(p.hargaModal - p.hargaSetor)} di bawah modal`,
                onClick: () => onUbah(p),
            }),
        );
    if (laku.length > 1) {
        const r = laku[laku.length - 1];
        daftar.push({
            kunci: 'rendah',
            ikon: 'trending-down',
            nada: 'w',
            judul: `${r.namaPendek} sisa ${ribuan(r.laku.sisa)} pcs`,
            ket: `Laku paling rendah, ${r.laku.persen}%`,
            onClick: () => onBuka(r),
        });
        const t = laku[0];
        daftar.push({
            kunci: 'tinggi',
            ikon: 'trending-up',
            nada: 'a',
            judul: `${t.namaPendek} paling laku, ${t.laku.persen}%`,
            ket: `${ribuan(t.laku.terjual)} dari ${ribuan(t.laku.stok)} pcs terjual`,
            onClick: () => onBuka(t),
        });
    }
    const basi = [...aktif].sort((a, b) => a.masaSimpanHari - b.masaSimpanHari)[0];
    daftar.push({
        kunci: 'basi',
        ikon: 'hourglass',
        judul: `${basi.namaPendek} paling cepat basi`,
        ket: `Tahan ${basi.masaSimpanHari} hari, kirim secukupnya`,
        onClick: () => onBuka(basi),
    });

    if (!atas || !untungBulan(atas))
        return (
            <Sorotan
                ikon="banknote"
                label={`Untung ${bulan}`}
                nilai="Belum ada"
                ket={`Muncul setelah laporan sisa ${bulan} masuk dan harga modal diisi.`}
                judulDaftar="Perlu diperhatikan"
                daftar={daftar.slice(0, 4)}
            />
        );
    return (
        <Sorotan
            ikon="banknote"
            label={`Untung terbesar ${bulan}`}
            nilai={rupiah(untungBulan(atas))}
            ket={
                <>
                    <b>{atas.nama}</b>: {ribuan(atas.terjualBulanIni)} pcs terjual × untung {rupiah(atas.hargaSetor - atas.hargaModal)} per pcs.
                </>
            }
            aksi={
                <button type="button" className="btn ink" onClick={() => onBuka(atas)}>
                    <Ikon nama="chart-column" />
                    Lihat laku per toko
                </button>
            }
            visual={
                <PetaUntung produk={aktif.map((p) => ({ id: p.id, nama: p.namaPendek, ikon: p.ikon, v: untungBulan(p) ?? 0 }))} total={total} bulan={bulan} />
            }
            judulDaftar="Perlu diperhatikan"
            daftar={daftar.slice(0, 4)}
        />
    );
}

function BarisProduk({ p, skalaHari, onBuka, onUbah, onArsip, onPulihkan }) {
    const untung = untungBulan(p);
    const perPcs = p.hargaModal != null ? p.hargaSetor - p.hargaModal : null;

    return (
        <div className={`tr ${p.diarsipkan ? 'off' : ''}`} role="row">
            <span className="who" role="cell">
                {/* Seluruh baris bisa diklik; tombol tersembunyi ini jalur keyboard dan pembaca layar. */}
                <button type="button" className="tr-hit" onClick={onBuka} aria-label={`Lihat ${p.nama}`} />
                <span className="tile pt" aria-hidden="true">
                    <Ikon nama={p.ikon} />
                </span>
                <span className="min-w-0">
                    <b>{p.nama}</b>
                    <small>
                        {p.namaPendek}
                        <span className="t-hp">
                            {' '}
                            · {rupiah(p.hargaSetor)}
                            {p.laku?.persen != null && (
                                <>
                                    {' '}
                                    · <span className={`lak-p ${nadaLaku(p.laku.persen)}`}>{p.laku.persen}% laku</span>
                                </>
                            )}
                        </span>
                    </small>
                </span>
            </span>
            <span className="num r t-tab hsc" role="cell">
                {untung != null ? (
                    <>
                        <b className={untung < 0 ? 'rugi' : ''}>{rupiah(untung)}</b>
                        <small className={perPcs < 0 ? 'rugi' : ''}>
                            {ribuan(p.terjualBulanIni ?? 0)} pcs × {rupiah(Math.abs(perPcs))}
                            {perPcs < 0 ? ' rugi' : ''}
                        </small>
                    </>
                ) : (
                    <small className="i">modal belum diisi</small>
                )}
            </span>
            <span className="t-tab" role="cell">
                {p.laku?.stok > 0 ? <SelLaku laku={p.laku} /> : <small>{p.pcsBulanIni > 0 ? 'Belum ada laporan' : 'Belum dikirim'}</small>}
            </span>
            <span className="num r t-tab hsc" role="cell">
                <b>{rupiah(p.hargaSetor)}</b>
                <small>{p.hargaJualSaran ? `jual ${rupiah(p.hargaJualSaran)}` : 'harga jual bebas'}</small>
            </span>
            <span className="t-dsk" role="cell">
                <Penggaris hari={p.masaSimpanHari} skala={skalaHari} />
            </span>
            <span className="tr-m" role="cell">
                <MenuBaris
                    label={`Pilihan untuk ${p.nama}`}
                    item={
                        p.diarsipkan
                            ? [{ ikon: 'archive-restore', label: 'Aktifkan lagi', onClick: onPulihkan }]
                            : [
                                  { ikon: 'chart-column', label: 'Lihat laku per toko', onClick: onBuka },
                                  { ikon: 'pencil', label: 'Ubah produk', onClick: onUbah },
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

/**
 * Lembar rincian produk: laku tiga bulan dan laku per toko bulan ini. Membantu memutuskan toko mana
 * yang dikurangi kirimannya. Mengubah data produk lewat tombol "Ubah produk".
 */
function DetailProduk({ buka, produk, bulan, onTutup, onUbah, onArsip, onPulihkan }) {
    // Simpan produk terakhir supaya isi tidak hilang selama lembar menutup.
    const terakhir = useRef(null);
    if (produk) terakhir.current = produk;
    const p = produk ?? terakhir.current;
    const [semua, setSemua] = useState(false);
    useEffect(() => {
        if (buka) setSemua(false);
    }, [buka, produk?.id]);
    if (!p) return null;

    const l = p.laku;
    const untung = p.hargaJualSaran ? p.hargaJualSaran - p.hargaSetor : null;
    const daftar = l?.perToko ?? [];
    const baris = (t) => (
        <li key={t.tokoId}>
            <Link href={route('toko.index', { lihat: t.tokoId })} className="dt-n">
                <b>{t.nama}</b>
                <small>{t.area}</small>
            </Link>
            <BilahLaku persen={t.persen} />
            <span className="dt-v">
                <b className={`num ${nadaLaku(t.persen)}`}>{t.persen}%</b>
                <small>
                    {t.terjual}/{t.stok} pcs
                </small>
            </span>
        </li>
    );

    return (
        <Lembar
            buka={buka}
            onTutup={onTutup}
            lebar={520}
            label={`Rincian ${p.nama}`}
            judul={p.nama}
            sub={
                p.diarsipkan
                    ? 'Diarsipkan'
                    : p.tokoBulanIni
                      ? `${p.namaPendek} · dititipkan ke ${p.tokoBulanIni} toko ${bulan}`
                      : `${p.namaPendek} · belum dititipkan ${bulan}`
            }
            kepala={
                <span className="tile pt lg" aria-hidden="true">
                    <Ikon nama={p.ikon} />
                </span>
            }
            kaki={
                p.diarsipkan ? (
                    <>
                        <span className="flex-1" />
                        <button type="button" className="btn ink" onClick={() => onPulihkan(p)}>
                            <Ikon nama="archive-restore" />
                            Aktifkan lagi
                        </button>
                    </>
                ) : (
                    <>
                        <button type="button" className="btn gh" onClick={() => onArsip(p)}>
                            <Ikon nama="archive" />
                            <span className="t-hp-hide">Arsipkan</span>
                        </button>
                        <span className="flex-1" />
                        <button type="button" className="btn ink" onClick={onUbah}>
                            <Ikon nama="pencil" />
                            Ubah produk
                        </button>
                    </>
                )
            }
        >
            <dl className="dt-f">
                <div>
                    <dt>Harga setor</dt>
                    <dd className="num">{rupiah(p.hargaSetor)}</dd>
                    <small>
                        {p.hargaModal != null
                            ? `modal ${rupiah(p.hargaModal)}, ${p.hargaSetor < p.hargaModal ? 'rugi' : 'untung'} ${rupiah(Math.abs(p.hargaSetor - p.hargaModal))}`
                            : 'harga modal belum diisi'}
                    </small>
                </div>
                <div>
                    <dt>Harga jual saran</dt>
                    <dd className="num">{p.hargaJualSaran ? rupiah(p.hargaJualSaran) : '–'}</dd>
                    {untung !== null && <small>toko untung {rupiah(untung)}</small>}
                </div>
                <div>
                    <dt>Masa simpan</dt>
                    <dd className="num">{p.masaSimpanHari} hari</dd>
                </div>
            </dl>

            <section className="dt-s" aria-labelledby="dtp-tren">
                <h3 id="dtp-tren">Laku tiga bulan terakhir</h3>
                {l && l.bulan.some((x) => x.persen != null) ? (
                    <TrenBesar
                        bulan={l.bulan}
                        ket={
                            l.stok > 0
                                ? `${bulan}: ${ribuan(l.terjual)} dari ${ribuan(l.stok)} pcs terjual, ${ribuan(l.sisa)} pcs masih di toko.`
                                : `Belum ada laporan sisa ${bulan} untuk produk ini.`
                        }
                    />
                ) : (
                    <p className="dt-k">Belum ada laporan sisa untuk produk ini.</p>
                )}
            </section>

            {daftar.length > 0 && (
                <section className="dt-s" aria-labelledby="dtp-toko">
                    <h3 id="dtp-toko">
                        Laku per toko, {bulan}
                        <small>paling laku di atas</small>
                    </h3>
                    <ol className="dt-l">{daftar.slice(0, 6).map(baris)}</ol>
                    {daftar.length > 6 && (
                        <BukaTutup buka={semua}>
                            <ol className="dt-l">{daftar.slice(6).map(baris)}</ol>
                        </BukaTutup>
                    )}
                    {daftar.length > 6 && (
                        <button type="button" className="lnk sm dt-m" onClick={() => setSemua((x) => !x)} aria-expanded={semua}>
                            {semua ? 'Ringkas' : `Tampilkan ${daftar.length - 6} toko lainnya`}
                        </button>
                    )}
                </section>
            )}

            {l?.belum?.length > 0 && (
                <p className="dt-k">
                    <Ikon nama="clock" />
                    <span>Belum dihitung: {l.belum.map((b) => `${b.nama} (${ketStatusLaku(b.status).toLowerCase()})`).join(', ')}.</span>
                </p>
            )}
        </Lembar>
    );
}

function FormProduk({ buka, produk, ikonPilihan, onTutup, onArsip }) {
    const panggil = usePanggil();
    const form = useForm(KOSONG);
    const [kirim, gagal, hapusGagal] = useKirimForm();
    const [tanya, setTanya] = useState(false);

    // Isi ulang setiap kali lembar dibuka untuk produk lain.
    useEffect(() => {
        if (!buka) return;
        const awal = produk
            ? {
                  nama: produk.nama,
                  namaPendek: produk.namaPendek,
                  ikon: produk.ikon,
                  hargaModal: produk.hargaModal ?? '',
                  hargaSetor: produk.hargaSetor,
                  hargaJualSaran: produk.hargaJualSaran ?? '',
                  masaSimpanHari: produk.masaSimpanHari,
              }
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
    // Ubah isian sekaligus hapus galat kolom itu: pesan merah hilang begitu pemilik memperbaikinya.
    const isi = (k, v) => {
        form.setData(k, v);
        if (form.errors[k]) form.clearErrors(k);
    };
    return (
        <>
            <Lembar
                buka={buka}
                onTutup={tutup}
                onSubmit={simpan}
                label={produk ? `Ubah ${produk.nama}` : 'Tambah produk'}
                judul={produk ? 'Ubah produk' : 'Tambah produk'}
                sub={produk?.nama}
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
                    <Kolom label="Nama produk" galat={e.nama} >
                        {(a) => (
                            <Masukan
                                {...a}
                                value={d.nama}
                                onChange={(x) => isi('nama', x.target.value)}
                                maxLength={60}
                                placeholder="Keripik singkong balado"
                                data-autofocus
                            />
                        )}
                    </Kolom>
                    <Kolom
                        label="Nama pendek"
                        galat={e.namaPendek}
                        petunjuk="Untuk grafik dan laporan."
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
                                <button
                                    key={ik}
                                    type="button"
                                    role="radio"
                                    aria-checked={d.ikon === ik}
                                    tabIndex={d.ikon === ik ? 0 : -1}
                                    data-ik={ik}
                                    aria-label={NAMA_IKON[ik] ?? ik}
                                    data-tip={NAMA_IKON[ik] ?? ik}
                                    className="ikb"
                                    onClick={() => isi('ikon', ik)}
                                >
                                    <Ikon nama={ik} />
                                </button>
                            ))}
                        </div>
                    </fieldset>

                    <div className="f2">
                        <Kolom label="Harga modal" opsional galat={e.hargaModal} petunjuk="Bahan dan kemasan per pcs.">
                            {(a) => <MasukanUang {...a} value={d.hargaModal} onChange={(v) => isi('hargaModal', v)} placeholder="6.000" />}
                        </Kolom>
                        <Kolom label="Harga setor" galat={e.hargaSetor} petunjuk={`Yang ${panggil} tagih per pcs.`}>
                            {(a) => <MasukanUang {...a} value={d.hargaSetor} onChange={(v) => isi('hargaSetor', v)} placeholder="9.000" />}
                        </Kolom>
                        <Kolom label="Harga jual saran" opsional galat={e.hargaJualSaran} petunjuk="Harga di rak toko.">
                            {(a) => <MasukanUang {...a} value={d.hargaJualSaran} onChange={(v) => isi('hargaJualSaran', v)} placeholder="12.000" />}
                        </Kolom>
                    </div>
                    <RantaiHarga modal={d.hargaModal} setor={d.hargaSetor} jual={d.hargaJualSaran} />

                    <Kolom label="Masa simpan" galat={e.masaSimpanHari} petunjuk="Layak dijual sejak dikirim.">
                        {(a) => (
                            <div className="fl-row">
                                <MasukanAngka
                                    {...a}
                                    value={d.masaSimpanHari}
                                    onChange={(v) => isi('masaSimpanHari', v)}
                                    akhir="hari"
                                    maks={730}
                                    placeholder="60"
                                    className="w-num"
                                />
                                <div className="chips" role="group" aria-label="Pilihan cepat masa simpan">
                                    {[30, 45, 60, 90].map((h) => (
                                        <button
                                            key={h}
                                            type="button"
                                            className="chip"
                                            aria-pressed={d.masaSimpanHari === h}
                                            onClick={() => isi('masaSimpanHari', h)}
                                        >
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

/**
 * Rantai harga satu pcs: modal (abu) → untung pemilik (hitam) → untung toko (kobalt muda), selebar harga jual
 * (atau harga setor bila harga jual kosong). Harga modal di atas harga setor hanya diperingatkan, tidak ditolak.
 */
function RantaiHarga({ modal, setor, jual }) {
    const panggil = usePanggil();
    if (setor === '') return null;
    const adaModal = modal !== '';
    const adaJual = jual !== '' && jual >= setor;
    const rugi = adaModal && modal > setor;
    const ujung = Math.max(adaJual ? jual : setor, adaModal ? modal : 0) || 1;
    const lebar = (n) => `${(n / ujung) * 100}%`;
    const untungIbu = adaModal ? setor - modal : null;
    const persenIbu = adaModal && setor > 0 ? Math.round((untungIbu / setor) * 100) : null;
    const untungToko = adaJual ? jual - setor : null;

    return (
        <div className="mgp" aria-live="polite">
            <span className="rh-b" aria-hidden="true">
                {adaModal && !rugi && <i className="m" style={{ width: lebar(modal) }} />}
                {rugi ? <i className="r" style={{ width: lebar(setor) }} /> : <i className="u" style={{ width: lebar(adaModal ? untungIbu : setor) }} />}
                {adaJual && untungToko > 0 && <i className="t" style={{ width: lebar(untungToko) }} />}
            </span>
            <div className="mgp-k">
                {adaModal && (
                    <span>
                        <i className={rugi ? 'kr' : 'k0'} />
                        Modal <b>{rupiah(modal)}</b>
                    </span>
                )}
                {adaModal ? (
                    !rugi && (
                        <span>
                            <i className="k1" />
                            Untung {panggil} <b>{rupiah(untungIbu)}</b> ({persenIbu}%)
                        </span>
                    )
                ) : (
                    <span>
                        <i className="k1" />
                        Setor ke {panggil} <b>{rupiah(setor)}</b>
                    </span>
                )}
                {adaJual && (
                    <span>
                        <i className="k2" />
                        Untung toko <b>{rupiah(untungToko)}</b> ({Math.round((untungToko / jual) * 100)}%)
                    </span>
                )}
            </div>
            {rugi && (
                <p className="rh-w">
                    <Ikon nama="triangle-alert" />
                    Rugi {rupiah(modal - setor)} per pcs. Harga modal lebih tinggi dari harga setor.
                </p>
            )}
            {!adaModal && <p className="rh-n">Isi harga modal untuk melihat untungnya.</p>}
        </div>
    );
}
