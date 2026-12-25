import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Check, Info } from 'lucide-react';

const ToastContext = createContext({ tampilkan: () => {} });

/** Toast: pil gelap di atas tengah (§4.12). Kata kerjanya sama dengan tombol yang memicunya. */
export function ToastProvider({ children }) {
    const [pesan, setPesan] = useState('');
    const [aktif, setAktif] = useState(false);
    const [info, setInfo] = useState(false);
    const timer = useRef();

    const tampilkan = useCallback((teks, opsi = {}) => {
        setPesan(teks);
        setInfo(Boolean(opsi.info));
        setAktif(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setAktif(false), 3600);
    }, []);

    useEffect(() => () => clearTimeout(timer.current), []);

    return (
        <ToastContext.Provider value={{ tampilkan }}>
            {children}
            <div className={`toast ${aktif ? 'on' : ''}`} role="status" aria-live="polite">
                <span className="o" aria-hidden="true">
                    {info ? <Info strokeWidth={2.4} /> : <Check strokeWidth={2.4} />}
                </span>
                <span>{pesan}</span>
            </div>
        </ToastContext.Provider>
    );
}

export const useToast = () => useContext(ToastContext);

/**
 * Tujuan yang layarnya belum dibangun (Fase 1). Semua tombol menuju layar yang belum ada
 * memakai kalimat yang sama, supaya tidak ada tombol mati dan tidak ada yang berpura-pura berhasil.
 */
export function useSegera() {
    const { tampilkan } = useToast();
    return useCallback((nama) => tampilkan(`${nama} belum tersedia di versi ini.`, { info: true }), [tampilkan]);
}

/**
 * Lapisan tooltip tunggal (Arc tooltip) untuk semua elemen ber-[data-tip]:
 * muncul setelah 300 ms (langsung jika baru saja ada tooltip lain), juga lewat fokus keyboard,
 * tidak muncul di layar sentuh.
 */
export function TooltipLayer() {
    const ref = useRef(null);

    useEffect(() => {
        const tip = ref.current;
        let tunda;
        let terakhir = 0;
        let sasaran = null;
        let sentuh = false;

        const sembunyi = () => {
            clearTimeout(tunda);
            if (sasaran) terakhir = performance.now();
            sasaran = null;
            tip.classList.remove('on');
        };
        const taruh = (el) => {
            const r = el.getBoundingClientRect();
            tip.textContent = el.dataset.tip;
            const w = tip.offsetWidth;
            const h = tip.offsetHeight;
            let x = r.left + r.width / 2 - w / 2;
            x = Math.max(8, Math.min(window.innerWidth - w - 8, x));
            let y = r.bottom + 8;
            if (y + h > window.innerHeight - 8) y = r.top - h - 8;
            tip.style.left = `${x}px`;
            tip.style.top = `${y}px`;
            tip.classList.add('on');
        };
        const mulai = (el) => {
            if (!el || el === sasaran || el.getAttribute('aria-expanded') === 'true') return;
            sembunyi();
            sasaran = el;
            const cepat = performance.now() - terakhir < 400;
            tunda = setTimeout(() => sasaran === el && document.contains(el) && el.getAttribute('aria-expanded') !== 'true' && taruh(el), cepat ? 0 : 300);
        };

        const onPointerDown = (e) => {
            sentuh = e.pointerType === 'touch';
            sembunyi();
        };
        const onOver = (e) => {
            if (sentuh) return;
            const el = e.target.closest?.('[data-tip]');
            if (el) mulai(el);
            else if (sasaran) sembunyi();
        };
        const onFocus = (e) => {
            const el = e.target.closest?.('[data-tip]');
            if (el && el.matches(':focus-visible')) mulai(el);
        };
        const onKey = (e) => e.key === 'Escape' && sembunyi();

        document.addEventListener('pointerdown', onPointerDown, true);
        document.addEventListener('pointerover', onOver);
        document.addEventListener('focusin', onFocus);
        document.addEventListener('focusout', sembunyi);
        document.addEventListener('keydown', onKey);
        document.addEventListener('click', sembunyi, true);
        window.addEventListener('scroll', sembunyi, true);
        return () => {
            clearTimeout(tunda);
            document.removeEventListener('pointerdown', onPointerDown, true);
            document.removeEventListener('pointerover', onOver);
            document.removeEventListener('focusin', onFocus);
            document.removeEventListener('focusout', sembunyi);
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('click', sembunyi, true);
            window.removeEventListener('scroll', sembunyi, true);
        };
    }, []);

    return <div ref={ref} className="tip" role="tooltip" aria-hidden="true" />;
}
