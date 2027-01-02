import { useEffect, useLayoutEffect, useRef } from 'react';
import { geraknyaDikurangi } from '@/lib/format';

/** Tinggi elemen berubah halus saat isinya berganti (ringkas ↔ lengkap). Selalu mulai dari tinggi yang sedang terlihat. */
export function useTinggiHalus(kunci) {
    const ref = useRef(null);
    const tinggi = useRef(null);
    const gerak = useRef(null);
    const lama = useRef(kunci);

    useEffect(() => {
        const ro = new ResizeObserver(() => {
            if (ref.current) tinggi.current = ref.current.getBoundingClientRect().height;
        });
        if (ref.current) ro.observe(ref.current);
        return () => ro.disconnect();
    }, []);

    useLayoutEffect(() => {
        const el = ref.current;
        if (lama.current === kunci || !el) return;
        lama.current = kunci;
        const dari = tinggi.current;
        gerak.current?.cancel();
        const ke = el.getBoundingClientRect().height;
        if (dari == null || dari === ke || geraknyaDikurangi()) return;
        gerak.current = el.animate(
            [
                { height: `${dari}px`, overflow: 'clip' },
                { height: `${ke}px`, overflow: 'clip' },
            ],
            { duration: 350, easing: 'cubic-bezier(.2, .8, .2, 1)' },
        );
    }, [kunci]);

    return ref;
}

/** Isi memudar masuk sangat singkat saat kuncinya berganti; tidak saat halaman pertama dibuka. */
export function usePudar(kunci) {
    const ref = useRef(null);
    const lama = useRef(kunci);
    useLayoutEffect(() => {
        if (lama.current === kunci) return;
        lama.current = kunci;
        ref.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' });
    }, [kunci]);
    return ref;
}
