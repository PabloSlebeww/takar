import { Link, router, useForm } from '@inertiajs/react';
import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon from '@/Components/Takar/Ikon';
import Lembar from '@/Components/Takar/Lembar';
import { GagalSimpan, Stepper } from '@/Components/Takar/Isian';
import { KepalaHalaman, useKueriPeriode } from '@/Components/Takar/Halaman';
import Segmented from '@/Components/Takar/Segmented';
import { geraknyaDikurangi } from '@/lib/format';
import { useKirimForm } from '@/lib/kirim';
import { RingkasLaporan, hitungBaris } from './Partials/Ringkas';

/**
 * Konfirmasi foto (§6.7 ★). Kiri: salinan hasil baca berbentuk nota tulisan tangan, garis biru menyapu lalu
 * penanda bernomor muncul (merah "?" = tidak dikenali atau ragu); foto aslinya bisa dibuka di sebelahnya.
 * Kanan: hasil baca agen per baris, stepper sisa/retur. Arahkan ke baris = baris yang sama di nota menyala.
 */
export default function LaporanFoto({ toko, periode, baris, foto, baca, berikut }) {
    const kp = useKueriPeriode();
    const produk = useMemo(() => Object.fromEntries(baris.map((b) => [b.produkId, b])), [baris]);
    const [rows, setRows] = useState(() => baca.baris.map((r, i) => ({ ...r, i, fixed: false })));
    const galat = baca.galat ?? null;
    const [tampil, setTampil] = useState(galat ? 'asli' : 'baca');
    const [terbaca, setTerbaca] = useState(false);
    const [sorot, setSorot] = useState(null);
    const [besar, setBesar] = useState(false);
    const [putar, setPutar] = useState(0);
    const [kirim, gagal] = useKirimForm();
    const [ulang, setUlang] = useState(false);
    const form = useForm({ item: {}, sumber: 'foto' });

    // Bacaan baru (Baca ulang): ganti baris dan putar sapuan lagi.
    useEffect(() => {
        setRows(baca.baris.map((r, i) => ({ ...r, i, fixed: false })));
        // Galat: hanya foto asli yang bisa dilihat. Bacaan berhasil (termasuk setelah Coba baca lagi): kembali ke hasil baca.
        setTampil(baca.galat ? 'asli' : 'baca');
        setTerbaca(false);
        setUlang(false);
        if (geraknyaDikurangi()) return setTerbaca(true);
        const t = setTimeout(() => setTerbaca(true), 1250);
        return () => clearTimeout(t);
    }, [baca]);

    // Merah "?": produk tidak dikenali, angka ragu (ada pilihan), atau angka yang dibersihkan dan perlu dicek di foto.
    const ragu = (r) => (r.produkId == null || r.ragu || r.cek) && !r.fixed;
    const belumDikenali = rows.filter((r) => r.produkId == null).length;
    const masihRagu = rows.filter((r) => (r.ragu || r.cek) && !r.fixed).length;
    const dipakai = new Set(rows.map((r) => r.produkId).filter(Boolean));
    const sisaProduk = baris.filter((b) => !dipakai.has(b.produkId));

    const item = Object.fromEntries(rows.filter((r) => r.produkId).map((r) => [r.produkId, { sisa: r.sisa, retur: r.retur }]));
    // Produk yang ada di toko tapi tidak tertulis di nota dianggap habis (sisa 0) supaya tetap terlihat di ringkasan.
    baris.forEach((b) => {
        if (!item[b.produkId]) item[b.produkId] = { sisa: 0, retur: 0 };
    });
    const hasil = hitungBaris(baris, item);
    const siap = !galat && belumDikenali === 0;

    const bacaLagi = () => {
        setUlang(true);
        router.post(route('laporan.baca-ulang', { toko: toko.id, ...kp }), { berkas: foto.berkas }, { preserveScroll: true, onFinish: () => setUlang(false) });
    };

    const atur = (i, ubah) => setRows((rs) => rs.map((r) => (r.i === i ? { ...r, ...ubah, fixed: true } : r)));

    const simpan = () => {
        if (!siap) return;
        form.transform(() => ({ item, sumber: 'foto', berkas: foto.berkas }));
        kirim(form, 'post', route('laporan.simpan', { toko: toko.id, ...kp }), { preserveState: false });
    };

    const catatan = belumDikenali
        ? `${belumDikenali} baris belum dikenali. Pilih produknya dulu.`
        : masihRagu
          ? `${masihRagu === 1 ? 'Satu' : masihRagu} angka kurang jelas. Cocokkan dengan foto, lalu simpan.`
          : hasil.janggal
            ? 'Ada sisa + retur yang lebih dari stok. Tagihannya akan ditahan sampai dicek.'
            : 'Semua baris dikenali. Cek sekali lagi, lalu simpan.';

    return (
        <TakarLayout halaman="laporan" judul="Laporan dari foto">
            <KepalaHalaman
                atas={
                    <Link href={route('laporan.isi', { toko: toko.id, cara: 'foto', ...kp })} className="ph-back">
                        <Ikon nama="arrow-left" />
                        {toko.nama}
                    </Link>
                }
                judul="Laporan sisa dari foto"
                aksi={
                    <div className="steps" aria-label="Tahap">
                        <span className="done">
                            <i className="n">
                                <Ikon nama="check" size={14} />
                            </i>
                            Unggah
                        </span>
                        <em />
                        <span className="now" aria-current="step">
                            <i className="n">2</i>Cek hasil baca
                        </span>
                        <em />
                        <span>
                            <i className="n">3</i>Simpan
                        </span>
                    </div>
                }
            >
                {toko.nama} · {periode.nama}
            </KepalaHalaman>

            <div className="grid fo">
                <section className="c6 photo" aria-label={`Foto nota ${toko.nama}`}>
                    <div className="tl">
                        {!galat && (
                            <Segmented
                                label="Tampilan foto"
                                value={tampil}
                                onChange={setTampil}
                                options={[
                                    { value: 'baca', label: 'Hasil baca' },
                                    { value: 'asli', label: 'Foto asli' },
                                ]}
                            />
                        )}
                        <button type="button" className="ib sm" aria-label="Perbesar foto" data-tip="Perbesar" onClick={() => setBesar(true)}>
                            <Ikon nama="zoom-in" />
                        </button>
                        <button
                            type="button"
                            className="ib sm"
                            aria-label="Putar foto"
                            data-tip="Putar"
                            onClick={() => (setPutar((p) => (p + 90) % 360), setTampil('asli'))}
                        >
                            <Ikon nama="rotate-cw" />
                        </button>
                    </div>

                    {tampil === 'baca' ? (
                        <div className="notaw">
                            <div className={`nota ${terbaca ? 'read' : ''}`} aria-label="Salinan hasil baca">
                                <h4>{toko.nama}</h4>
                                <div className="sub">sisa titipan · {periode.bulan.slice(0, 3).toLowerCase()}</div>
                                {rows.map((r, n) => (
                                    <div key={`${baca.detik}-${r.i}`} className={`nl ${ragu(r) ? 'q' : ''} ${sorot === r.i ? 'hl' : ''}`}>
                                        <span className="mk">{ragu(r) ? '?' : n + 1}</span>
                                        <span>{r.teks}</span>
                                        <span>{r.angka}</span>
                                    </div>
                                ))}
                                <div className="ttd">ttd. ✓</div>
                                {!terbaca && <div className="scan go" />}
                            </div>
                        </div>
                    ) : (
                        <div className="fo-asli">
                            <img src={foto.url} alt={`Foto nota ${toko.nama}`} style={{ transform: `rotate(${putar}deg)` }} />
                        </div>
                    )}

                    <div className="ft">
                        <span className="pl">
                            <Ikon nama="scan-text" />
                            {galat ? 'Belum terbaca' : `${rows.length} baris terbaca`}
                        </span>
                        <span className="fo-nm" title={foto.nama}>
                            <Ikon nama="image" />
                            {foto.nama}
                        </span>
                    </div>
                </section>

                <section className="card c6 fo-k" aria-labelledby="fo-j">
                    <div className="ch">
                        <span className="tile">
                            <Ikon nama="scan-text" />
                        </span>
                        <div>
                            <h2 id="fo-j">Hasil baca agen</h2>
                            <small>
                                {galat
                                    ? 'Foto sudah tersimpan, tapi angkanya belum terbaca.'
                                    : `Dibaca dalam ${String(baca.detik).replace('.', ',')} dtk. Periksa sebelum disimpan.`}
                            </small>
                        </div>
                        {!galat && (
                            <div className="r">
                                <button type="button" className="btn w sm" disabled={ulang} onClick={bacaLagi}>
                                    <Ikon nama="refresh-ccw" />
                                    {ulang ? 'Membaca…' : 'Baca ulang'}
                                </button>
                            </div>
                        )}
                    </div>

                    {galat ? (
                        <>
                            <div className="alert fo-galat" role="alert">
                                <Ikon nama="scan-text" />
                                <div>
                                    <b>Agen belum bisa membaca foto ini</b>
                                    {galat}
                                </div>
                            </div>
                            <div className="rfoot">
                                <small className="fo-note">Baca lagi foto yang sama, atau isi sisa dan retur sendiri.</small>
                                <div className="fo-act">
                                    <Link href={route('laporan.isi', { toko: toko.id, ...kp })} className="btn gh">
                                        Isi manual
                                    </Link>
                                    <button type="button" className="btn ink" disabled={ulang} onClick={bacaLagi}>
                                        <Ikon nama={ulang ? 'loader-circle' : 'refresh-ccw'} className={ulang ? 'pg-spin' : undefined} />
                                        {ulang ? 'Membaca…' : 'Coba baca lagi'}
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="rws" aria-busy={!terbaca}>
                                <div className="rw hd" aria-hidden="true">
                                    <span />
                                    <span>Produk</span>
                                    <span className="text-center">Sisa</span>
                                    <span className="text-center">Retur</span>
                                </div>
                                {rows.map((r, n) => {
                                    const p = r.produkId ? produk[r.produkId] : null;
                                    const q = ragu(r);
                                    return (
                                        <div
                                            key={`${baca.detik}-${r.i}`}
                                            className={`rw ${q ? 'q' : ''} ${sorot === r.i ? 'hl' : ''}`}
                                            onMouseEnter={() => setSorot(r.i)}
                                            onMouseLeave={() => setSorot(null)}
                                            onFocus={() => setSorot(r.i)}
                                            onBlur={() => setSorot(null)}
                                        >
                                            <span className="no">{q ? '?' : n + 1}</span>
                                            <div className="rn min-w-0">
                                                {p ? (
                                                    <div className="pn">
                                                        {p.nama}
                                                        <small>
                                                            stok {(p.stokAwal ?? 0) + p.kirim} pcs ·{' '}
                                                            {r.fixed ? <span className="pl up fo-fx">dikoreksi</span> : <>terbaca “{r.teks}”</>}
                                                            {r.ragu && !r.fixed && (
                                                                <span className="ragu">
                                                                    <Ikon nama="eye" />
                                                                    Kurang jelas, {r.ragu[0]} atau {r.ragu[1]}?
                                                                </span>
                                                            )}
                                                        </small>
                                                        {r.cek && !r.ragu && !r.fixed && (
                                                            <span className="ragu">
                                                                <Ikon nama="eye" />
                                                                Periksa angka ini di foto
                                                            </span>
                                                        )}
                                                        {r.ragu && !r.fixed && (
                                                            <span className="fo-q" role="group" aria-label={`Angka sisa ${p.nama}`}>
                                                                {r.ragu.map((v) => (
                                                                    <button key={v} type="button" className="chip sm" onClick={() => atur(r.i, { sisa: v })}>
                                                                        {v}
                                                                    </button>
                                                                ))}
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <PilihProduk r={r} pilihan={sisaProduk} onPilih={(pid) => atur(r.i, { produkId: pid })} />
                                                )}
                                            </div>
                                            <div data-lab="Sisa" className="fo-s">
                                                <Stepper
                                                    value={r.sisa}
                                                    onChange={(v) => atur(r.i, { sisa: v })}
                                                    label={`Sisa ${p?.nama ?? r.teks}`}
                                                    peringatan={Boolean(q && p)}
                                                />
                                            </div>
                                            <div data-lab="Retur" className="fo-s">
                                                <Stepper value={r.retur} onChange={(v) => atur(r.i, { retur: v })} label={`Retur ${p?.nama ?? r.teks}`} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {sisaProduk.length > 0 && belumDikenali === 0 && (
                                <p className="fo-tak">
                                    <Ikon nama="info" />
                                    {sisaProduk.map((b) => b.namaPendek).join(', ')} tidak tertulis di nota, dianggap habis (sisa 0).
                                </p>
                            )}

                            <GagalSimpan jenis={gagal} onCobaLagi={simpan} />

                            <div className="rfoot">
                                <small className="fo-note" role="status">
                                    {catatan}
                                </small>
                                <div className="fo-act">
                                    <Link href={route('laporan.isi', { toko: toko.id, ...kp })} className="btn gh">
                                        Isi manual
                                    </Link>
                                    <button type="button" className="btn ink" disabled={!siap || form.processing} onClick={simpan}>
                                        <Ikon nama="check" />
                                        {form.processing ? 'Menyimpan…' : 'Simpan laporan'}
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </section>
            </div>

            {!galat && (
                <div className="fo-sum">
                    <RingkasLaporan hasil={hasil} periode={periode} lengkap={siap} />
                    {berikut && (
                        <small className="lk-ber">
                            Setelah ini:{' '}
                            <Link href={route('laporan.isi', { toko: berikut.id, ...kp })} className="lnk">
                                {berikut.nama}
                            </Link>
                        </small>
                    )}
                </div>
            )}

            <Lembar buka={besar} onTutup={() => setBesar(false)} judul={foto.nama} sub={`Foto nota ${toko.nama}`} lebar={760} label="Foto nota">
                <div className="fo-zoom">
                    <img src={foto.url} alt={`Foto nota ${toko.nama}, ukuran penuh`} style={{ transform: `rotate(${putar}deg)` }} />
                </div>
            </Lembar>
        </TakarLayout>
    );
}

/** Pilihan produk untuk baris yang tidak dikenali (Arc morph-select): ↑ ↓ Home End, ketik huruf, Esc. */
function PilihProduk({ r, pilihan, onPilih }) {
    const tombol = useRef(null);
    return (
        <Listbox
            value={null}
            onChange={(pid) => {
                onPilih(pid);
                // Setelah memilih, fokus pindah ke stepper Sisa di baris yang sama (§4.11).
                setTimeout(() => tombol.current?.closest('.rw')?.querySelector('.stp input')?.focus(), 60);
            }}
        >
            <ListboxButton ref={tombol} className="msel" aria-label={`Pilih produk untuk baris “${r.teks}”`}>
                <span>Pilih produk untuk “{r.teks}”</span>
                <Ikon nama="chevrons-up-down" />
            </ListboxButton>
            <ListboxOptions anchor={{ to: 'bottom start', gap: 6, padding: 8 }} transition className="pop takar fo-lb">
                <div className="lbh">Baris “{r.teks}” di nota ini adalah…</div>
                {pilihan.map((p) => (
                    <ListboxOption key={p.produkId} value={p.produkId} className="mi">
                        <span className="tile">
                            <Ikon nama={p.ikon} />
                        </span>
                        {p.nama}
                        <small>stok {(p.stokAwal ?? 0) + p.kirim}</small>
                    </ListboxOption>
                ))}
            </ListboxOptions>
        </Listbox>
    );
}
