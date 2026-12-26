import { LOGO_T } from '@/lib/logo';

/**
 * Maskot agen Takar (DESIGN.md §4.15): squircle gelas takar dengan dua mata bercahaya.
 * state: idle | work | wait | warn | happy. fill: 0–1 (isi cairan = kemajuan tugas).
 * Pendar (glow) hanya untuk satu maskot besar per layar.
 */
export default function AgentMascot({ size = 40, state = 'idle', fill = 0.28, glow = false, className = '' }) {
    const kelas = ['bot', size <= 28 && 'sm', size < 48 && 'nt', glow && 'glow', className].filter(Boolean).join(' ');
    return (
        <span className={kelas} data-s={state} style={{ '--bs': `${size}px`, '--fill': fill }} aria-hidden="true">
            <span className="bb">
                <span className="bf" />
                <span className="bt" />
            </span>
            <span className="be">
                <i />
                <i />
            </span>
        </span>
    );
}

/** Logo Takar: huruf T putih di lencana bulat hitam timbul. Ukurannya mengikuti .t-logo. */
export function TakarLogo() {
    return (
        <span className="t-logo" aria-hidden="true">
            <svg viewBox="0 0 100 100">
                <path d={LOGO_T} fill="#fff" />
            </svg>
        </span>
    );
}
