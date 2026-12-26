import { Link, useForm, usePage } from '@inertiajs/react';
import { useCallback, useMemo, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon from '@/Components/Takar/Ikon';
import { Konfirmasi } from '@/Components/Takar/Lembar';
import SuratJalan from '@/Components/Takar/SuratJalan';
import { GagalSimpan, Kolom, PilihTanggal, PilihToko, Stepper } from '@/Components/Takar/Isian';
import { KepalaHalaman, Persiapan } from '@/Components/Takar/Halaman';
import { ribuan, rupiah, tanggalPendek, usePanggil } from '@/lib/format';
import { useJagaPerubahan, useKirimForm } from '@/lib/kirim';

/**
 * Catat kiriman (§6.5): pilih toko + tanggal, isi jumlah tiap produk dengan stepper,
 * surat jalan di kanan terisi saat angka berubah (total pcs, nilai setor). Satu tombol utama "Simpan kiriman".
 */
export default function KirimanForm({ kiriman, toko, produk, terakhir, tanggalAwal, awal }) {
    const panggil = usePanggil();
    const { aplikasi } = usePage().props;
    const hariIni = aplikasi.hariIni.iso;
    const ubah = Boolean(kiriman);

    const qtyAwal = (sumber) => Object.fromEntries(produk.map((p) => [p.id, sumber?.find((i) => i.produkId === p.id)?.qty ?? 0]));
    const form = useForm({
        tokoId: kiriman?.tokoId ?? (toko.some((t) => t.id === awal?.tokoId) ? awal.tokoId : null),
        tanggal: kiriman?.tanggal ?? tanggalAwal,
        status: kiriman?.status ?? 'draf',
        qty: qtyAwal(kiriman?.item ?? awal?.item),
    });
    const [kirim, gagal] = useKirimForm();
    const [tinggal, setTinggal] = useState(null);

    const d = form.data;
    const e = form.errors;
    const tokoDipilih = toko.find((t) => t.id === d.tokoId) ?? null;
    const lalu = d.tokoId ? terakhir[d.tokoId] : null;
    const baris = produk.filter((p) => d.qty[p.id] > 0).map((p) => ({ produk: p, qty: d.qty[p.id] }));
    const pcs = baris.reduce((a, b) => a + b.qty, 0);
    const nilai = baris.reduce((a, b) => a + b.qty * b.produk.hargaSetor, 0);
    const nanti = d.tanggal > hariIni;
    const qtyLalu = useMemo(() => Object.fromEntries((lalu?.item ?? []).map((i) => [i.produkId, i.qty])), [lalu]);
    const samaDenganLalu = lalu && produk.every((p) => (qtyLalu[p.id] ?? 0) === d.qty[p.id]);
    const galatItem = e.item ?? Object.entries(e).find(([k]) => k.startsWith('item.'))?.[1];

    const minta = useCallback((lanjut) => setTinggal(() => lanjut), []);
    const izin = useJagaPerubahan(form.isDirty && !form.processing && !form.recentlySuccessful, minta);

    // Mengubah isian menghapus galat yang berkaitan, supaya pesan merah hilang begitu diperbaiki.
    const hapusGalat = (...k) => k.some((x) => form.errors[x]) && form.clearErrors(...k);
    const aturSemuaQty = (qty) => {
        form.setData('qty', qty);
        hapusGalat('item', ...Object.keys(form.errors).filter((x) => x.startsWith('item.')));
    };
    const aturQty = (id, n) => aturSemuaQty({ ...d.qty, [id]: n });

    const simpan = (ev) => {
        ev?.preventDefault();
        izin.current = true; // simpan berhasil mengalihkan halaman; jangan tanya "buang perubahan"
        form.transform((x) => ({
            tokoId: x.tokoId,
            tanggal: x.tanggal,
            status: x.status,
            item: Object.entries(x.qty)
                .filter(([, q]) => q > 0)
                .map(([produkId, qty]) => ({ produkId: Number(produkId), qty })),
        }));
        kirim(form, ubah ? 'put' : 'post', ubah ? route('kiriman.update', kiriman.id) : route('kiriman.store'), {
            preserveScroll: false,
            onError: () => (izin.current = false),
            onFinish: () => {
                if (form.hasErrors) izin.current = false;
            },
        });
    };

    if (toko.length === 0 || produk.length === 0) {
        return (
            <TakarLayout halaman="kiriman" judul="Catat kiriman">
                <KepalaHalaman judul="Catat kiriman" atas={<KembaliKeKiriman />} />
                <Persiapan siap={{ toko: toko.length, produk: produk.length }} />
            </TakarLayout>
        );
    }

    return (
        <TakarLayout halaman="kiriman" judul={ubah ? 'Ubah draf kiriman' : 'Catat kiriman'}>
            <KepalaHalaman judul={ubah ? 'Ubah draf kiriman' : 'Catat kiriman'} atas={<KembaliKeKiriman />}>
                {ubah ? `${kiriman.kode}. Draf bisa diubah sampai barangnya berangkat.` : `Isi jumlah tiap produk yang dibawa ke toko. Surat jalannya terisi sambil ${panggil} mengisi.`}
            </KepalaHalaman>

            <form className="kf" onSubmit={simpan} noValidate>
                <div className="kf-l">
                    <section className="card" aria-labelledby="kf-tujuan">
                        <div className="ch">
                            <span className="tile" aria-hidden="true">
                                <Ikon nama="map-pin" />
                            </span>
                            <div>
                                <h2 id="kf-tujuan">Tujuan</h2>
                                <small>Toko yang dititipi dan tanggal barang diantar</small>
                            </div>
                        </div>
                        <div className="f2 kf-t">
                            <Kolom label="Toko" galat={e.tokoId}>
                                {(a) => <PilihToko {...a} toko={toko} value={d.tokoId} onChange={(id) => (form.setData('tokoId', id), hapusGalat('tokoId'))} />}
                            </Kolom>
                            <Kolom label="Tanggal kirim" galat={e.tanggal}>
                                {(a) => <PilihTanggal {...a} value={d.tanggal} hariIni={hariIni} onChange={(v) => (form.setData((x) => ({ ...x, tanggal: v, status: v > hariIni ? 'draf' : x.status })), hapusGalat('tanggal'))} />}
                            </Kolom>
                        </div>
                    </section>

                    <section className={`card ${galatItem ? 'err' : ''}`} aria-labelledby="kf-isi">
                        <div className="ch">
                            <span className="tile" aria-hidden="true">
                                <Ikon nama="package" />
                            </span>
                            <div>
                                <h2 id="kf-isi">Isi kiriman</h2>
                                <small>{pcs > 0 ? `${baris.length} produk, ${ribuan(pcs)} pcs` : 'Ketik jumlahnya, atau pakai tombol − +'}</small>
                            </div>
                            <div className="r">
                                {lalu && !samaDenganLalu && (
                                    <button
                                        type="button"
                                        className="btn w sm"
                                        onClick={() => aturSemuaQty(Object.fromEntries(produk.map((p) => [p.id, qtyLalu[p.id] ?? 0])))}
                                        data-tip={`Kiriman ${tanggalPendek(lalu.tanggal)} ke ${tokoDipilih?.nama}`}
                                    >
                                        <Ikon nama="history" />
                                        Samakan dengan {tanggalPendek(lalu.tanggal)}
                                    </button>
                                )}
                                {pcs > 0 && (
                                    <button type="button" className="btn gh sm" onClick={() => aturSemuaQty(qtyAwal(null))}>
                                        Kosongkan
                                    </button>
                                )}
                            </div>
                        </div>
                        {galatItem && (
                            <p className="fe kf-e" role="alert">
                                <Ikon nama="circle-alert" />
                                {galatItem}
                            </p>
                        )}
                        <ul className="kp-l" aria-label="Jumlah per produk">
                            {produk.map((p) => (
                                <li key={p.id} className={`kp-r ${d.qty[p.id] > 0 ? 'on' : ''}`}>
                                    <span className="tile pt" aria-hidden="true">
                                        <Ikon nama={p.ikon} />
                                    </span>
                                    <div className="kp-n">
                                        <b>{p.nama}</b>
                                        <small>
                                            {rupiah(p.hargaSetor)} / pcs
                                            {lalu && qtyLalu[p.id] > 0 && <span className="kp-h"> · terakhir {qtyLalu[p.id]}</span>}
                                            {p.diarsipkan && <span className="kp-h"> · diarsipkan</span>}
                                        </small>
                                    </div>
                                    <Stepper value={d.qty[p.id]} onChange={(n) => aturQty(p.id, n)} label={`Jumlah ${p.nama}`} />
                                    <span className="kp-v num" aria-hidden={d.qty[p.id] === 0}>
                                        {d.qty[p.id] > 0 ? ribuan(d.qty[p.id] * p.hargaSetor) : '–'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>

                <aside className="kf-r" aria-label="Ringkasan kiriman">
                    <div className="rcpt">
                        <SuratJalan
                            kode={kiriman?.kode}
                            toko={tokoDipilih}
                            tanggal={d.tanggal}
                            baris={baris}
                            kosong={`Jumlah produk yang ${panggil} isi muncul di sini.`}
                        />
                    </div>

                    <div className="kf-s">
                        <p className="fl-l">Simpan sebagai</p>
                        <div className="seg kf-seg" role="radiogroup" aria-label="Simpan sebagai">
                            {[
                                ['draf', 'Draf', 'clock'],
                                ['dikirim', 'Sudah dikirim', 'send'],
                            ].map(([v, label, ik]) => (
                                <button
                                    key={v}
                                    type="button"
                                    role="radio"
                                    aria-checked={d.status === v}
                                    aria-selected={d.status === v}
                                    disabled={v === 'dikirim' && nanti}
                                    onClick={() => (form.setData('status', v), hapusGalat('status', 'tanggal'))}
                                >
                                    <Ikon nama={ik} />
                                    {label}
                                </button>
                            ))}
                        </div>
                        <p className="fh">
                            {nanti
                                ? `Tanggal kirim ${tanggalPendek(d.tanggal)} belum tiba, jadi disimpan sebagai draf.`
                                : d.status === 'draf'
                                  ? 'Draf bisa diubah lagi dan belum dihitung di tagihan.'
                                  : 'Jumlah ini jadi dasar hitungan stok dan tagihan toko. Setelah disimpan tidak bisa diubah.'}
                        </p>
                        {e.status && <p className="fe">{e.status}</p>}
                    </div>

                    <GagalSimpan jenis={gagal} onCobaLagi={() => {}} />

                    <div className="kf-b">
                        <button type="submit" className="btn ink lg" disabled={form.processing}>
                            <Ikon nama={d.status === 'dikirim' ? 'send' : 'check'} />
                            {form.processing ? 'Menyimpan…' : 'Simpan kiriman'}
                        </button>
                        <Link href={route('kiriman.index')} className="btn gh">
                            Batal
                        </Link>
                    </div>
                </aside>

                {/* Di bawah 1100 (ada navigasi bawah): ringkasan dan tombol simpan menempel di atasnya.
                    Tombol simpan di panel kanan disembunyikan, jadi tetap satu tombol utama. */}
                <div className="kf-dock">
                    <span className="t">
                        <b>{pcs > 0 ? `${ribuan(pcs)} pcs` : 'Belum ada isi'}</b>
                        {pcs > 0 ? rupiah(nilai) : tokoDipilih?.nama ?? 'Pilih toko dan isi jumlah'}
                    </span>
                    <button type="submit" className="btn acc" disabled={form.processing}>
                        {form.processing ? 'Menyimpan…' : 'Simpan kiriman'}
                    </button>
                </div>
            </form>

            <Konfirmasi
                buka={tinggal !== null}
                onTutup={() => setTinggal(null)}
                judul="Tinggalkan kiriman ini?"
                aksi="Tinggalkan"
                batal="Lanjut mengisi"
                onAksi={() => {
                    const lanjut = tinggal;
                    setTinggal(null);
                    lanjut?.();
                }}
            >
                Isian kiriman{tokoDipilih ? ` ke ${tokoDipilih.nama}` : ''} belum disimpan dan akan hilang.
            </Konfirmasi>
        </TakarLayout>
    );
}

function KembaliKeKiriman() {
    return (
        <Link href={route('kiriman.index')} className="ph-back">
            <Ikon nama="arrow-left" />
            Kiriman
        </Link>
    );
}
