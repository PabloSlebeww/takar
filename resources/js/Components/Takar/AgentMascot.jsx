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

/** Logo sementara Takar: tiga batang naik di ubin hitam timbul (§14: logo final menyusul). */
export function TakarLogo({ size = 20 }) {
    return (
        <span className="t-logo" aria-hidden="true">
            <svg width={size} height={size} viewBox="0 0 24 24">
                <rect x="3" y="13" width="4.4" height="8" rx="2.2" fill="#fff" />
                <rect x="9.8" y="8.5" width="4.4" height="12.5" rx="2.2" fill="#fff" />
                <rect x="16.6" y="3" width="4.4" height="18" rx="2.2" fill="#8FA9FF" />
            </svg>
        </span>
    );
}
