import Ikon from '@/Components/Takar/Ikon';
import { ribuan, rupiah } from '@/lib/format';

/** Hitung per baris dari isian: stok, terjual = stok awal + kirim − sisa − retur, janggal bila negatif. */
export function hitungBaris(baris, item) {
    const hasil = baris.map((b) => {
        const isi = item[b.produkId] ?? { sisa: 0, retur: 0 };
        const stok = (b.stokAwal ?? 0) + b.kirim;
        const terjual = b.stokAwal == null ? null : stok - isi.sisa - isi.retur;
        return { ...b, sisa: isi.sisa, retur: isi.retur, stok, terjual, janggal: terjual != null && terjual < 0 };
    });
    const ok = hasil.filter((b) => b.terjual != null && !b.janggal);
    return {
        baris: hasil,
        stok: hasil.reduce((a, b) => a + b.stok, 0),
        terjual: ok.reduce((a, b) => a + b.terjual, 0),
        sisa: hasil.reduce((a, b) => a + b.sisa, 0),
        retur: hasil.reduce((a, b) => a + b.retur, 0),
        rupiah: ok.reduce((a, b) => a + b.terjual * b.harga, 0),
        janggal: hasil.some((b) => b.janggal),
        kurang: hasil.some((b) => b.stokAwal == null),
    };
}

/** Kartu ringkas di kanan isian (manual dan foto): terjual, perkiraan tagihan, lalu aksi. */
export function RingkasLaporan({ hasil, periode, lengkap, children }) {
    return (
        <section className="card lk-sum" aria-labelledby="lk-s">
            <h2 id="lk-s" className="sr-only">Ringkasan laporan</h2>
            <div className="lk-big">
                <small>Terjual {periode.bulan}</small>
                <b>{lengkap && !hasil.kurang ? ribuan(hasil.terjual) : '—'}<span> pcs</span></b>
            </div>
            <dl className="lk-dl">
                <div><dt>Stok di toko</dt><dd>{ribuan(hasil.stok)} pcs</dd></div>
                <div><dt>Sisa</dt><dd>{ribuan(hasil.sisa)} pcs</dd></div>
                <div><dt>Retur</dt><dd>{ribuan(hasil.retur)} pcs</dd></div>
                <div className="lk-tg">
                    <dt>
                        <Ikon nama="receipt-text" />
                        Perkiraan tagihan
                    </dt>
                    <dd>{!lengkap ? '—' : hasil.janggal ? 'Ditahan' : hasil.kurang ? 'Belum bisa dihitung' : rupiah(hasil.rupiah)}</dd>
                </div>
            </dl>
            {hasil.kurang && <p className="lk-note">Sisa bulan lalu toko ini belum ada, jadi yang terjual belum bisa dihitung. Laporan tetap bisa disimpan.</p>}
            {children}
        </section>
    );
}
