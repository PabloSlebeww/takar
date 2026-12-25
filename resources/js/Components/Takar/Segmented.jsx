import { useLayoutEffect, useRef, useState } from 'react';

/** Segmen (Arc segmented-control): sorotan putih meluncur ke pilihan baru. ← → berpindah pilihan. */
export default function Segmented({ label, value, onChange, options }) {
    const wadah = useRef(null);
    const [glide, setGlide] = useState(null);

    useLayoutEffect(() => {
        const ukur = () => {
            const b = wadah.current?.querySelector('[aria-selected="true"]');
            if (b) setGlide({ x: b.offsetLeft, w: b.offsetWidth });
        };
        ukur();
        const ro = new ResizeObserver(ukur);
        ro.observe(wadah.current);
        return () => ro.disconnect();
    }, [value]);

    const onKey = (e) => {
        const i = options.findIndex((o) => o.value === value);
        const arah = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!arah) return;
        e.preventDefault();
        const baru = options[(i + arah + options.length) % options.length];
        onChange(baru.value);
        wadah.current.querySelector(`[data-v="${baru.value}"]`)?.focus();
    };

    return (
        <div className="seg" role="tablist" aria-label={label} ref={wadah} onKeyDown={onKey}>
            {glide && <span className="seg-glide" aria-hidden="true" style={{ width: glide.w, transform: `translateX(${glide.x}px)` }} />}
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    role="tab"
                    data-v={o.value}
                    aria-selected={o.value === value}
                    tabIndex={o.value === value ? 0 : -1}
                    onClick={() => onChange(o.value)}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}
