/**
 * Pemuat mesin 3D: three.js dipisah ke chunk sendiri dan hanya dimuat di halaman detail tugas Agen, Kiriman berikutnya, dan Tagihan.
 * Login memakai adegan sendiri (warung.js) yang dimuat langsung dari Auth/Login.jsx; chunk three.js-nya sama.
 * Satu mesin (satu renderer, satu kanvas) untuk seluruh sesi halaman; kalau WebGL tidak ada, janjinya ditolak
 * dan halaman memakai cadangan 2D.
 */
let janji = null;
let siap = null;

/** Mesin yang sudah jadi (atau null), untuk melepas panggung secara serentak saat halaman ditutup. */
export const mesinSiap = () => siap;

export function muatMesin() {
    if (!janji) {
        janji = import('./mesin.js').then((m) => {
            const mesin = m.buatMesin();
            if (!mesin) throw new Error('WebGL tidak tersedia');
            siap = mesin;
            return mesin;
        });
    }
    return janji;
}

/** Ikon warung (lucide store) untuk pin dan token toko. */
export const WARUNG =
    '<svg class="shop" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/></svg>';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const sudahDiputar = (k) => {
    try {
        return sessionStorage.getItem(`takar:intro:${k}`) === '1';
    } catch {
        return false;
    }
};
export const tandaiDiputar = (k) => {
    try {
        sessionStorage.setItem(`takar:intro:${k}`, '1');
    } catch {
        /* mode privat: abaikan */
    }
};

/**
 * Panggung menunggu three.js paling lama 3,5 dtk (DESIGN §4.18 "Memuat"). Mengembalikan 'tiga' atau '2d'.
 * Kalau mesin tiba setelah batas waktu, onTerlambat(mesin) dipanggil supaya halaman bisa memasang pulau setelah tayangan selesai.
 */
export function tungguMesin(onSiap, onTerlambat) {
    let habis = false;
    let selesai = false;
    const t = setTimeout(() => {
        habis = true;
        if (!selesai) onSiap(null);
    }, 3500);
    muatMesin().then(
        (m) => {
            selesai = true;
            clearTimeout(t);
            if (habis) onTerlambat?.(m);
            else onSiap(m);
        },
        () => {
            selesai = true;
            clearTimeout(t);
            if (!habis) onSiap(null);
        },
    );
    return () => clearTimeout(t);
}
