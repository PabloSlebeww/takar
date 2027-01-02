import { useLayoutEffect, useRef } from 'react';

/**
 * Saat jendela terbuka, bilah gulir hilang dan <html> diberi padding-right selebar bilah itu.
 * Elemen position: fixed tidak ikut padding, jadi lebarnya disalin ke --bilah supaya navbar HP tidak melebar.
 */
let pemakai = 0;
const html = () => document.documentElement;
const pasang = (lebar) => {
    if (html().style.getPropertyValue('--bilah') !== lebar) html().style.setProperty('--bilah', lebar);
};
const salin = () => {
    if (!pemakai) pasang(html().style.paddingRight || '0px');
};

export function jagaBilahGulir() {
    new MutationObserver(salin).observe(html(), { attributes: true, attributeFilter: ['style'] });
}

/**
 * Headless UI melepas kunci gulir di awal animasi tutup: bilah gulir muncul, layar menyempit, dan panel tersentak ke kiri.
 * Dipasang di dalam Dialog, kunci ini bertahan sampai Dialog benar-benar dilepas. `onLepas` berjalan di saat yang sama.
 */
export function KunciGulir({ onLepas }) {
    const lepas = useRef(onLepas);
    lepas.current = onLepas;
    useLayoutEffect(() => {
        if (!pemakai++) {
            const bilah = window.innerWidth - html().clientWidth;
            pasang(bilah > 0 ? `${bilah}px` : html().style.paddingRight || '0px');
            html().classList.add('kunci-gulir');
        }
        return () => {
            if (!--pemakai) {
                html().classList.remove('kunci-gulir');
                salin();
            }
            lepas.current?.();
        };
    }, []);
    return null;
}
