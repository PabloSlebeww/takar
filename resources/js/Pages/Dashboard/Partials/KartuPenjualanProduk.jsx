import { useLayoutEffect, useRef, useState } from 'react';
import Ikon from '@/Components/Takar/Ikon';
import Segmented from '@/Components/Takar/Segmented';
import { Kosong } from '@/Components/Takar/Halaman';
import { Link } from '@inertiajs/react';
import { rupiah, singkat, skalaBulat } from '@/lib/format';

/**
 * Penjualan per produk (§4.4): 6 batang abu, satu batang hitam terpilih, pil persen laku di dalam batang
 * (kobalt = paling laku, merah lembut = paling sepi, dibandingkan dari angka yang tampil supaya
 * dua produk yang sama-sama 66% sama-sama ditandai). Tooltip gelap hanya saat batangnya sendiri diarahkan atau diketuk, atau tombolnya difokus.
 */
export default function KartuPenjualanProduk({ produk }) {
    const [mode, setMode] = useState('rupiah');
    // Mode untung: tinggi batang = besar untung atau rugi; modal kosong digambar batang putus-putus (bukan dianggap 0 atau untung penuh).
    const nilai = (p) => (mode === 'rupiah' ? p.rupiah : mode === 'untung' ? Math.abs(p.untung ?? 0) : p.terjual);
    const kelasBar = (p) => (mode !== 'untung' ? '' : p.untung == null ? 'kos' : p.untung < 0 ? 'rugi' : '');
    const terlaris = () => produk.reduce((a, p) => (p.rupiah > a.rupiah ? p : a), produk[0]);
    const [pilih, setPilih] = useState(() => terlaris()?.id);
    const [tipOn, setTipOn] = useState(false);
    const colsRef = useRef(null);
    const tipRef = useRef(null);

    const maks = skalaBulat(Math.max(1, ...produk.map(nilai)));
    const persen = produk.map((p) => p.persenLaku);
    const tertinggi = Math.max(...persen);
    const terendah = Math.min(...persen);
    const posisi = (f) => `calc(${f} * (100% - 28px) + 28px)`;
    // Produk terpilih bisa hilang bila data diganti tanpa memasang ulang kartu; kembali ke yang terlaris.
    const aktif = produk.find((p) => p.id === pilih) ?? terlaris();

    // Tooltip mengikuti batang terpilih dan tidak keluar dari tepi kartu.
    useLayoutEffect(() => {
        const taruh = () => {
            const c = colsRef.current;
            const tp = tipRef.current;
            const bar = c?.querySelector(`[data-id="${pilih}"] .bar`);
            if (!c || !tp || !bar) return;
            const cr = c.getBoundingClientRect();
            const br = bar.getBoundingClientRect();
            const w = tp.offsetWidth;
            let x = br.left + br.width / 2 - cr.left;
            x = Math.max(w / 2, Math.min(cr.width - w / 2, x));
            tp.style.left = `${x}px`;
            tp.style.top = `${Math.max(tp.offsetHeight - 4, br.top - cr.top - 10)}px`;
        };
        taruh();
        window.addEventListener('resize', taruh);
        return () => window.removeEventListener('resize', taruh);
    }, [pilih, mode, tipOn]);

    // ketukan di luar grafik menutup tooltip
    useLayoutEffect(() => {
        if (!tipOn) return;
        const tutup = (e) => !colsRef.current?.contains(e.target) && setTipOn(false);
        document.addEventListener('pointerdown', tutup);
        return () => document.removeEventListener('pointerdown', tutup);
    }, [tipOn]);

    const sorot = (id) => {
        setPilih(id);
        setTipOn(true);
    };

    // Belum ada yang terjual (akun baru, atau laporan sisa belum masuk): grafik kosong tidak berarti apa-apa.
    if (!produk.some((p) => p.terjual > 0)) {
        return (
            <section className="card col cq b-ch" aria-labelledby="judul-produk">
                <div className="ch">
                    <span className="tile" aria-hidden="true">
                        <Ikon nama="chart-column" />
                    </span>
                    <h2 id="judul-produk">Penjualan per produk</h2>
                </div>
                <Kosong
                    ikon="chart-column"
                    judul="Belum ada penjualan"
                    kecil
                    aksi={
                        <Link href={route('laporan.index')} className="btn w sm">
                            Buka laporan sisa
                        </Link>
                    }
                >
                    Penjualan tiap produk muncul di sini setelah laporan sisa toko masuk.
                </Kosong>
            </section>
        );
    }

    return (
        <section className="card col cq b-ch" aria-labelledby="judul-produk">
            <div className="ch">
                <span className="tile" aria-hidden="true">
                    <Ikon nama="chart-column" />
                </span>
                <div>
                    <h2 id="judul-produk">Penjualan per produk</h2>
                    <small>Angka di batang = persen titipan yang laku. Biru paling laku, merah paling sepi.</small>
                </div>
                <div className="r">
                    <Segmented
                        label="Satuan grafik"
                        value={mode}
                        onChange={setMode}
                        options={[
                            { value: 'rupiah', label: 'Rupiah' },
                            { value: 'pcs', label: 'Pcs' },
                            { value: 'untung', label: 'Untung' },
                        ]}
                    />
                </div>
            </div>
            <div className="plot">
                <div className="yax" aria-hidden="true">
                    {[0, 0.25, 0.5, 0.75, 1].map((f) => (
                        <span key={f} style={{ bottom: posisi(f) }}>
                            {mode === 'pcs' ? Math.round(maks * f) : singkat(maks * f)}
                        </span>
                    ))}
                </div>
                <div
                    className="cols"
                    ref={colsRef}
                    onMouseLeave={() => setTipOn(false)}
                    onBlur={(e) => !colsRef.current.contains(e.relatedTarget) && setTipOn(false)}
                >
                    {[0.25, 0.5, 0.75, 1].map((f) => (
                        <span key={f} className="gl" style={{ bottom: posisi(f) }} />
                    ))}
                    {produk.map((p) => (
                        <button
                            key={p.id}
                            type="button"
                            data-id={p.id}
                            className={`bc ${p.id === pilih ? 'hot' : ''}`}
                            aria-label={`${p.namaLengkap}: ${mode === 'rupiah' ? rupiah(p.rupiah) : mode === 'untung' ? (p.untung == null ? 'harga modal belum diisi' : `untung ${rupiah(p.untung)}`) : `${p.terjual} pcs`}, ${p.persenLaku}% laku`}
                            // fokus dari klik mouse diabaikan; hanya fokus keyboard (Tab) yang membuka tooltip
                            onFocus={(e) => e.currentTarget.matches(':focus-visible') && sorot(p.id)}
                            // Klik/ketuk hanya dihitung di batangnya; Enter/Spasi dari keyboard (detail 0) tetap jalan.
                            onClick={(e) => (e.detail === 0 || e.target.closest('.bar')) && sorot(p.id)}
                        >
                            <span
                                className={`bar ${kelasBar(p)}`}
                                style={{ height: `${Math.max(14, (nilai(p) / maks) * 100)}%` }}
                                onMouseEnter={() => sorot(p.id)}
                                onMouseLeave={() => setTipOn(false)}
                            >
                                <span className={`bp ${p.persenLaku === tertinggi ? 'hi' : p.persenLaku === terendah ? 'lo' : ''}`}>{p.persenLaku}%</span>
                            </span>
                            <em>
                                <Ikon nama={p.ikon} />
                                <span>{p.nama}</span>
                            </em>
                        </button>
                    ))}
                    <div ref={tipRef} className={`ctip ${tipOn ? 'on' : ''}`} aria-hidden="true">
                        <h5>{aktif.namaLengkap}</h5>
                        <div>
                            <i />
                            Terjual<b>{aktif.terjual} pcs</b>
                        </div>
                        <div>
                            <i style={{ background: 'var(--acc-l)' }} />
                            Tagihan<b>{rupiah(aktif.rupiah)}</b>
                        </div>
                        <div>
                            <i style={{ background: '#fff' }} />
                            {aktif.untung != null && aktif.untung < 0 ? 'Rugi' : 'Untung kotor'}
                            <b>{aktif.untung == null ? 'modal belum diisi' : rupiah(Math.abs(aktif.untung))}</b>
                        </div>
                        <div>
                            <i style={{ background: 'rgba(255,255,255,.35)' }} />
                            Laku di {aktif.tokoLaku} toko<b>{aktif.persenLaku}%</b>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
