import { useRef, useState } from 'react';

/**
 * Isi yang membuka dan menutup halus (tinggi + pudar), bisa berbelok di tengah jalan. Gerakannya di CSS (.bkt).
 * Isi dipasang saat dibuka dan dilepas setelah selesai menutup. Isi yang mahal dibuat boleh berupa fungsi.
 */
export default function BukaTutup({ buka, children, ...atribut }) {
    const [pasang, setPasang] = useState(buka);
    if (buka && !pasang) setPasang(true);
    const selesai = (e) => {
        if (!buka && e.target === e.currentTarget && e.propertyName === 'grid-template-rows') setPasang(false);
    };
    return (
        <div className={`bkt ${buka ? 'on' : ''}`} onTransitionEnd={selesai} {...atribut}>
            <div>{(buka || pasang) && (typeof children === 'function' ? children() : children)}</div>
        </div>
    );
}

/** Pesan hasil aksi: isi terakhir tetap tampil selama menutup. Wadahnya selalu ada supaya dibacakan pembaca layar. */
export function Kabar({ isi, className = '', children }) {
    const terakhir = useRef(isi);
    if (isi) terakhir.current = isi;
    return (
        <BukaTutup buka={Boolean(isi)} role="status">
            {() => terakhir.current && <p className={`flash ${className}`}>{children(terakhir.current)}</p>}
        </BukaTutup>
    );
}
