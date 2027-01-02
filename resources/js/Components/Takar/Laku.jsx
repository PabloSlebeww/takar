import Ikon from '@/Components/Takar/Ikon';

/**
 * Persen laku = terjual ÷ stok (aturan PRD F3). Warna mengikuti ambang usulan kiriman:
 * di bawah 40% merah (usulan dikurangi), 85% ke atas kobalt (usulan ditambah), di antaranya tinta.
 */
export const nadaLaku = (p) => (p == null ? '' : p < 40 ? 'lo' : p >= 85 ? 'hi' : '');

const STATUS = {
    belum_lapor: 'Belum lapor',
    data_kurang: 'Belum lapor',
    janggal: 'Ditahan',
    kosong: 'Belum dititipi',
};
export const ketStatusLaku = (s) => STATUS[s] ?? 'Belum dihitung';

/** Selisih poin terhadap bulan sebelumnya yang punya angka. */
export function selisihLaku(bulan) {
    const ada = bulan.filter((b) => b.persen != null);
    if (ada.length < 2 || bulan[bulan.length - 1].persen == null) return null;
    return ada[ada.length - 1].persen - ada[ada.length - 2].persen;
}

/** Tiga batang kecil (bulan lama → terbaru) untuk baris tabel. */
export function TrenMini({ bulan }) {
    return (
        <span className="lak-s" aria-hidden="true">
            {bulan.map((b, i) => (
                <i key={b.periode} className={`${i === bulan.length - 1 ? 'now' : ''} ${b.persen == null ? 'nil' : nadaLaku(b.persen)}`} style={{ height: b.persen == null ? 4 : `${Math.max(12, b.persen)}%` }} />
            ))}
        </span>
    );
}

/** Sel "Laku" di tabel: tren mini, persen, dan terjual dari stok. */
export function SelLaku({ laku, status }) {
    if (!laku || laku.persen == null) {
        return (
            <span className="lak">
                {laku && <TrenMini bulan={laku.bulan} />}
                <small className="lak-n">{ketStatusLaku(status ?? laku?.status)}</small>
            </span>
        );
    }
    const d = selisihLaku(laku.bulan);
    const akhir = laku.bulan[laku.bulan.length - 1];
    return (
        <span className="lak">
            <TrenMini bulan={laku.bulan} />
            <span className="lak-t">
                <b className={`num ${nadaLaku(laku.persen)}`}>
                    {laku.persen}%
                    {d != null && d !== 0 && (
                        <em role="img" className={d > 0 ? 'up' : 'dn'} data-tip={`${d > 0 ? 'Naik' : 'Turun'} ${Math.abs(d)} poin dari bulan lalu`} aria-label={`, ${d > 0 ? 'naik' : 'turun'} ${Math.abs(d)} poin dari bulan lalu`}>
                            <Ikon nama={d > 0 ? 'arrow-up' : 'arrow-down'} />
                            {Math.abs(d)}
                        </em>
                    )}
                </b>
                <small>
                    {akhir.terjual} dari {akhir.stok} pcs
                </small>
            </span>
        </span>
    );
}

/** Kartu tren tiga bulan di lembar detail: batang besar dengan angka di atasnya. */
export function TrenBesar({ bulan, ket }) {
    return (
        <div className="lak-b">
            <div className="lak-bc" role="img" aria-label={bulan.map((b) => `${b.label} ${b.persen == null ? 'belum dihitung' : `${b.persen}% laku`}`).join(', ')}>
                {bulan.map((b, i) => (
                    <div key={b.periode} className={`lak-bk ${i === bulan.length - 1 ? 'now' : ''}`}>
                        <span className={`lak-bv ${nadaLaku(b.persen)}`}>{b.persen == null ? '–' : `${b.persen}%`}</span>
                        <span className="lak-bt">
                            <i className={nadaLaku(b.persen)} style={{ height: b.persen == null ? 0 : `${Math.max(4, b.persen)}%` }} />
                        </span>
                        <small>{b.label}</small>
                    </div>
                ))}
            </div>
            {ket && <p className="lak-bp">{ket}</p>}
        </div>
    );
}

/** Bilah mendatar satu baris (rincian per toko / per produk). */
export function BilahLaku({ persen }) {
    return (
        <span className="lak-h" aria-hidden="true">
            <i className={nadaLaku(persen)} style={{ width: `${persen ?? 0}%` }} />
        </span>
    );
}
