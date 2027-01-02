import { useLayoutEffect, useState } from 'react';

/** Letak pilihan aktif di dalam wadah, supaya sorotannya bisa meluncur ke pilihan baru. Diukur ulang saat kunci atau lebar wadah berubah. */
export function useLuncur(wadah, pemilih, kunci) {
    const [letak, setLetak] = useState(null);

    useLayoutEffect(() => {
        const el = wadah.current;
        if (!el) return undefined;
        const ukur = () => {
            const b = el.querySelector(pemilih);
            setLetak(b ? { x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth } : null);
        };
        ukur();
        const ro = new ResizeObserver(ukur);
        ro.observe(el);
        return () => ro.disconnect();
    }, [wadah, pemilih, kunci]);

    return letak;
}
