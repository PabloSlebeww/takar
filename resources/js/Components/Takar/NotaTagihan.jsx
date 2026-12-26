import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePage } from '@inertiajs/react';
import { TakarLogo } from '@/Components/Takar/AgentMascot';
import Ikon from '@/Components/Takar/Ikon';
import { ribuan, rupiah } from '@/lib/format';

const STEMPEL = {
    ok: ['check', 'Disetujui', ''],
    kirim: ['send', 'Terkirim', 'sent'],
    tolak: ['x', 'Ditolak', 'rej'],
    lunas: ['check', 'Lunas', 'paid'],
    telat: ['clock', 'Telat', 'rej'],
};

/**
 * Nota tagihan (§4.10): kertas putih bertepi gerigi, baris produk (qty × harga, subtotal), total.
 * Dipakai Persetujuan (meja nota), Tagihan (lembar nota), dan nota publik untuk toko (`usaha` diisi, tanpa login).
 * `stempel` = keadaan yang sudah diputuskan.
 */
export default function NotaTagihan({ toko, nota, periode, stempel, usaha, jatuh = false, className = '', id, children }) {
    const { aplikasi } = usePage().props;
    const s = STEMPEL[stempel];
    return (
        <article className={`paper nt-k ${className}`} id={id} aria-label={`Nota tagihan ${toko.nama}`}>
            <div className="hdr">
                <b>
                    <TakarLogo />
                    {usaha ?? aplikasi?.pemilik.usaha ?? 'Takar'}
                </b>
                <span>{nota.kode}</span>
            </div>
            <h3>{toko.nama}</h3>
            <small>
                {toko.area} · {periode}
            </small>
            {s && (
                <span className={`stamp ${s[2]} ${jatuh ? 'hit' : ''}`} aria-label={`Status: ${s[1]}`}>
                    <Ikon nama={s[0]} />
                    {s[1]}
                </span>
            )}
            <div className="nt-l">
                {nota.item.map((i) => (
                    <div key={i.produkId ?? i.nama} className="ri">
                        <span className="tile pt" aria-hidden="true">
                            <Ikon nama={i.ikon} />
                        </span>
                        <div>
                            <b>{i.nama}</b>
                            <small>
                                {i.qty} × {rupiah(i.harga)}
                            </small>
                        </div>
                        <span className="v">{rupiah(i.subtotal)}</span>
                    </div>
                ))}
            </div>
            <div className="rtot">
                <small>Total · {ribuan(nota.pcs)} pcs</small>
                <b>{rupiah(nota.total)}</b>
            </div>
            {children}
        </article>
    );
}

/**
 * Cetak satu nota: kertasnya dipasang langsung di <body> selama mencetak, karena aplikasi (#app) disembunyikan
 * saat cetak (lihat @media print di takar-data.css). Hanya kertas ini yang tercetak, satu halaman.
 */
export function useCetakNota() {
    const [isi, setIsi] = useState(null);
    useEffect(() => {
        if (!isi) return undefined;
        const selesai = () => setIsi(null);
        window.addEventListener('afterprint', selesai);
        const t = setTimeout(() => window.print(), 60);
        return () => {
            clearTimeout(t);
            window.removeEventListener('afterprint', selesai);
        };
    }, [isi]);
    const portal = isi ? createPortal(<div className="cetak-lepas takar">{isi}</div>, document.body) : null;
    return [setIsi, portal];
}
