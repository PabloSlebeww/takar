import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import Ikon from '@/Components/Takar/Ikon';
import HapusAkun from '@/Components/Takar/HapusAkun';
import { TakarLogo } from '@/Components/Takar/AgentMascot';
import Segmented from '@/Components/Takar/Segmented';
import { Kolom, KolomLokasi, Masukan, MasukanAngka, MasukanUang } from '@/Components/Takar/Isian';
import { BULAN, GALAT_LOKASI, PILIHAN_SAPAAN, bacaLokasi, rapikanWa, rupiah } from '@/lib/format';

const LANGKAH = [
    ['usaha', 'Usaha'],
    ['produk', 'Produk pertama'],
    ['toko', 'Toko pertama'],
    ['selesai', 'Selesai'],
];

/**
 * Isian yang belum disimpan saat menekan Kembali. Disimpan selama tab terbuka saja, supaya maju lagi tidak mengetik ulang.
 * Dipisah per akun: keluar lalu masuk dengan akun lain di tab yang sama tidak membawa isian orang sebelumnya.
 */
const simpanan = {};
const useDraf = () => (simpanan[usePage().props.auth.user.id] ??= {});

/**
 * Orientasi akun baru (/mulai): satu kolom, satu kartu per langkah. Langkah aktif dihitung server dari data yang
 * sudah ada, jadi halaman ini bisa ditinggal dan dilanjutkan kapan saja. Tanpa sidebar: halaman lain baru terbuka
 * setelah selesai.
 */
export default function Orientasi({ langkah, sebelumnya, isian, pengaturan, produk, toko, ikonPilihan, tipeToko, bulan }) {
    const ke = LANGKAH.findIndex(([k]) => k === langkah);
    const [hapus, setHapus] = useState(false);

    return (
        <main className="takar ori">
            <Head title="Mulai" />
            <header className="ori-h">
                <span className="ori-m">
                    <TakarLogo />
                    <b>Takar</b>
                </span>
                <span className="ori-ak">
                    <button type="button" className="lnk" onClick={() => setHapus(true)}>
                        Hapus akun
                    </button>
                    <Link href={route('logout')} method="post" as="button" className="lnk">
                        Keluar
                    </Link>
                </span>
            </header>
            <HapusAkun buka={hapus} onTutup={() => setHapus(false)} />

            <div className="ori-w">
                <ol className="ori-pr" aria-label="Langkah persiapan">
                    {LANGKAH.map(([k, label], n) => (
                        <li key={k} className={n < ke ? 'ok' : n === ke ? 'on' : undefined} aria-current={n === ke ? 'step' : undefined}>
                            <span aria-hidden="true">{n < ke ? <Ikon nama="check" /> : n + 1}</span>
                            {label}
                        </li>
                    ))}
                </ol>

                {langkah === 'usaha' && <Usaha pengaturan={pengaturan} />}
                {langkah === 'produk' && <Produk ikonPilihan={ikonPilihan} isi={isian.produk} sebelumnya={sebelumnya} />}
                {langkah === 'toko' && <Toko produk={produk} tipeToko={tipeToko} bulan={bulan} isi={isian.toko} sebelumnya={sebelumnya} />}
                {langkah === 'selesai' && <Selesai pengaturan={pengaturan} produk={produk} toko={toko} sebelumnya={sebelumnya} />}
            </div>
        </main>
    );
}

function Kembali({ ke, onSimpan }) {
    return (
        <Link href={route('orientasi.index', { langkah: ke })} className="btn w lg" onClick={onSimpan}>
            <Ikon nama="arrow-left" />
            Kembali
        </Link>
    );
}

function Kartu({ judul, ket, children, onSubmit, tombol, proses, sisi }) {
    return (
        <form
            className="card ori-k"
            noValidate
            onSubmit={(e) => {
                e.preventDefault();
                onSubmit();
            }}
        >
            <h1>{judul}</h1>
            <p className="ori-ket">{ket}</p>
            <div className="ori-isi">{children}</div>
            <div className="ori-aksi">
                {sisi}
                <button type="submit" className="btn ink lg" disabled={proses}>
                    {proses ? <Ikon nama="loader-circle" className="pg-spin" /> : null}
                    {tombol}
                </button>
            </div>
        </form>
    );
}

function Usaha({ pengaturan }) {
    const form = useForm({ usaha: pengaturan.usaha, nama: pengaturan.nama, sapaan: pengaturan.sapaan ?? 'ibu', wa: rapikanWa(pengaturan.wa) });
    const { data: d, errors: e } = form;

    return (
        <Kartu
            judul="Kenalan dulu dengan usahanya"
            ket="Nama usaha dan nomor WhatsApp muncul di nota dan pesan tagihan ke toko."
            tombol="Lanjut"
            proses={form.processing}
            onSubmit={() => form.post(route('orientasi.usaha'))}
        >
            <Kolom label="Nama usaha" galat={e.usaha}>
                {(a) => (
                    <Masukan
                        {...a}
                        value={d.usaha}
                        onChange={(x) => form.setData('usaha', x.target.value)}
                        maxLength={60}
                        placeholder="Keripik & Kue Rina"
                        autoFocus
                    />
                )}
            </Kolom>
            <Kolom label="Nama pemilik" galat={e.nama}>
                {(a) => <Masukan {...a} value={d.nama} onChange={(x) => form.setData('nama', x.target.value)} maxLength={40} autoComplete="name" />}
            </Kolom>
            <div className="ori-sapa">
                <span>Takar menyapa Anda dengan</span>
                <Segmented label="Sapaan" value={d.sapaan} onChange={(v) => form.setData('sapaan', v)} options={PILIHAN_SAPAAN} />
            </div>
            <Kolom label="WhatsApp pemilik" galat={e.wa} petunjuk="Nomor yang dihubungi toko.">
                {(a) => (
                    <Masukan
                        {...a}
                        awal={<Ikon nama="phone" />}
                        value={d.wa}
                        onChange={(x) => form.setData('wa', rapikanWa(x.target.value))}
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="0812 3456 7890"
                    />
                )}
            </Kolom>
        </Kartu>
    );
}

function Produk({ ikonPilihan, isi, sebelumnya }) {
    const draf = useDraf();
    const form = useForm(
        draf.produk ?? { nama: '', namaPendek: '', ikon: 'package', hargaSetor: '', masaSimpanHari: 30, ...isi, hargaModal: isi?.hargaModal ?? '' },
    );
    const { data: d, errors: e } = form;
    const simpan = () => {
        form.transform((x) => ({ ...x, namaPendek: x.nama.trim().slice(0, 14) }));
        form.post(route('orientasi.produk'), { onSuccess: () => delete draf.produk });
    };

    return (
        <Kartu
            judul="Produk pertama yang dititipkan"
            ket="Cukup satu dulu. Produk lain bisa ditambah nanti di halaman Produk."
            tombol="Lanjut"
            proses={form.processing}
            onSubmit={simpan}
            sisi={<Kembali ke={sebelumnya} onSimpan={() => (draf.produk = d)} />}
        >
            <Kolom label="Nama produk" galat={e.nama || e.namaPendek}>
                {(a) => (
                    <Masukan
                        {...a}
                        value={d.nama}
                        onChange={(x) => form.setData('nama', x.target.value)}
                        maxLength={60}
                        placeholder="Keripik singkong balado"
                        autoFocus
                    />
                )}
            </Kolom>
            <div className="ori-f2">
                <Kolom label="Harga setor" galat={e.hargaSetor} petunjuk="Yang ditagih ke toko per pcs.">
                    {(a) => <MasukanUang {...a} value={d.hargaSetor} onChange={(v) => form.setData('hargaSetor', v)} />}
                </Kolom>
                <Kolom label="Harga modal" opsional galat={e.hargaModal} petunjuk="Untuk menghitung untung.">
                    {(a) => <MasukanUang {...a} value={d.hargaModal} onChange={(v) => form.setData('hargaModal', v)} />}
                </Kolom>
            </div>
            <fieldset className="ori-ikon">
                <legend>Ikon</legend>
                <div role="radiogroup" aria-label="Ikon produk">
                    {ikonPilihan.map((ik) => (
                        <button
                            key={ik}
                            type="button"
                            role="radio"
                            aria-checked={d.ikon === ik}
                            aria-label={ik}
                            className={d.ikon === ik ? 'on' : undefined}
                            onClick={() => form.setData('ikon', ik)}
                        >
                            <Ikon nama={ik} />
                        </button>
                    ))}
                </div>
            </fieldset>
        </Kartu>
    );
}

function Toko({ produk, tipeToko, bulan, isi, sebelumnya }) {
    const draf = useDraf();
    const form = useForm(
        draf.toko ?? {
            nama: isi?.nama ?? '',
            namaPemilik: isi?.namaPemilik ?? '',
            tipe: isi?.tipe ?? 'warung',
            area: isi?.area ?? '',
            alamat: isi?.alamat ?? '',
            wa: isi?.wa ?? '',
            lokasi: isi?.lat != null ? `${isi.lat}, ${isi.lng}` : (isi?.tautanMaps ?? ''),
            saldoAwal: isi?.saldo ?? {},
        },
    );
    const { data: d, errors: e } = form;
    const [, m] = bulan.split('-').map(Number);
    const lewati = d.saldoAwal === null;

    return (
        <Kartu
            judul="Toko pertama yang dititipi"
            ket="Warung, kantin, atau koperasi tempat barang dititipkan. Toko lain bisa ditambah nanti."
            tombol="Lanjut"
            proses={form.processing}
            onSubmit={() => {
                const titik = bacaLokasi(d.lokasi);
                if (!titik) {
                    form.setError('lokasi', GALAT_LOKASI);
                    return;
                }
                form.transform(({ lokasi, ...x }) => ({ ...x, ...titik, saldoAwal: x.saldoAwal ?? {} }));
                form.post(route('orientasi.toko'), { onSuccess: () => delete draf.toko });
            }}
            sisi={<Kembali ke={sebelumnya} onSimpan={() => (draf.toko = d)} />}
        >
            <Kolom label="Nama toko" galat={e.nama}>
                {(a) => (
                    <Masukan
                        {...a}
                        value={d.nama}
                        onChange={(x) => form.setData('nama', x.target.value)}
                        maxLength={60}
                        placeholder="Warung Bu Sari"
                        autoFocus
                    />
                )}
            </Kolom>
            <fieldset className="ori-tipe">
                <legend>Jenis toko</legend>
                <div role="radiogroup" aria-label="Jenis toko">
                    {Object.entries(tipeToko).map(([k, label]) => (
                        <button
                            key={k}
                            type="button"
                            role="radio"
                            aria-checked={d.tipe === k}
                            className={d.tipe === k ? 'on' : undefined}
                            onClick={() => form.setData('tipe', k)}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </fieldset>
            <div className="ori-f2">
                <Kolom label="Area" galat={e.area}>
                    {(a) => <Masukan {...a} value={d.area} onChange={(x) => form.setData('area', x.target.value)} maxLength={40} placeholder="Dago" />}
                </Kolom>
                <Kolom label="WhatsApp toko" galat={e.wa}>
                    {(a) => (
                        <Masukan
                            {...a}
                            awal={<Ikon nama="phone" />}
                            value={d.wa}
                            onChange={(x) => form.setData('wa', rapikanWa(x.target.value))}
                            inputMode="tel"
                            placeholder="0812 3456 7890"
                        />
                    )}
                </Kolom>
            </div>

            <Kolom label="Alamat" galat={e.alamat} petunjuk="Tertulis di surat jalan.">
                {(a) => (
                    <Masukan
                        {...a}
                        value={d.alamat}
                        onChange={(x) => form.setData('alamat', x.target.value)}
                        maxLength={160}
                        placeholder="Jl. Dago Barat No. 7"
                    />
                )}
            </Kolom>
            <KolomLokasi
                value={d.lokasi}
                galat={e.lokasi ?? e.lat ?? e.lng ?? e.tautanMaps}
                onChange={(v) => {
                    form.setData('lokasi', v);
                    form.clearErrors('lokasi', 'lat', 'lng', 'tautanMaps');
                }}
            />

            <section className="ori-titip" aria-labelledby="ori-titip-j">
                <div className="ori-titip-h">
                    <div>
                        <h2 id="ori-titip-j">Titipan awal</h2>
                        <p>Barang yang sudah ada di rak toko ini. Jadi stok awal {BULAN[m - 1]}.</p>
                    </div>
                    <button type="button" className="btn gh sm" onClick={() => form.setData('saldoAwal', lewati ? {} : null)}>
                        {lewati ? 'Isi titipan awal' : 'Lewati dulu'}
                    </button>
                </div>
                {!lewati && (
                    <ul>
                        {produk.map((p) => (
                            <li key={p.id}>
                                <Ikon nama={p.ikon} />
                                <span>
                                    {p.nama}
                                    <small>{rupiah(p.hargaSetor)} per pcs</small>
                                </span>
                                <MasukanAngka
                                    aria-label={`Titipan awal ${p.nama}`}
                                    value={d.saldoAwal[p.id] ?? ''}
                                    onChange={(v) => form.setData('saldoAwal', { ...d.saldoAwal, [p.id]: v })}
                                    akhir="pcs"
                                />
                            </li>
                        ))}
                    </ul>
                )}
                {e.saldoAwal && <p className="ori-gal">{e.saldoAwal}</p>}
            </section>
        </Kartu>
    );
}

function Selesai({ pengaturan, produk, toko, sebelumnya }) {
    const form = useForm({});

    return (
        <Kartu
            judul="Siap dipakai"
            ket="Data awal sudah tercatat. Langkah berikutnya: catat kiriman ke toko, lalu laporan sisa di akhir bulan."
            tombol="Buka Beranda"
            proses={form.processing}
            onSubmit={() => form.post(route('orientasi.selesai'))}
            sisi={<Kembali ke={sebelumnya} />}
        >
            <dl className="ori-sum">
                <div>
                    <dt>Usaha</dt>
                    <dd>{pengaturan.usaha}</dd>
                </div>
                <div>
                    <dt>Produk</dt>
                    <dd>{produk.map((p) => p.nama).join(', ')}</dd>
                </div>
                <div>
                    <dt>Toko</dt>
                    <dd>{toko.map((t) => `${t.nama}, ${t.area}`).join('; ')}</dd>
                </div>
            </dl>
            {form.errors.langkah && <p className="ori-gal">{form.errors.langkah}</p>}
        </Kartu>
    );
}
