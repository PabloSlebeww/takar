import { useEffect, useRef, useState } from 'react';

/**
 * Tab daftar Toko dan Produk: 'aktif' dan satu tab arsip yang boleh kosong.
 * - Kembali ke Aktif hanya saat isi tab arsip baru saja habis (yang terakhir dipulihkan). Tab yang memang kosong tetap bisa dibuka.
 * - Isi tab bisa jauh lebih pendek. Kartu dijaga sampai batas bawah layar, supaya halaman tidak melompat dan tab tetap di bawah kursor.
 */
export function useTabDaftar(jumlahArsip) {
    const [tab, setTab] = useState('aktif');
    const kartu = useRef(null);
    const sebelumnya = useRef(jumlahArsip);

    useEffect(() => {
        if (sebelumnya.current > 0 && jumlahArsip === 0) setTab('aktif');
        sebelumnya.current = jumlahArsip;
    }, [jumlahArsip]);

    const gantiTab = (k) => {
        const el = kartu.current;
        if (el && k !== tab) {
            const r = el.getBoundingClientRect();
            const sisaBawah = document.documentElement.scrollHeight - window.scrollY - r.bottom;
            el.style.minHeight = `${Math.max(0, Math.ceil(window.innerHeight - r.top - sisaBawah))}px`;
        }
        setTab(k);
    };

    return [tab, gantiTab, kartu];
}
