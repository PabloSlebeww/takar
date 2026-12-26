import { router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Kirim form Inertia dengan keadaan "belum tersimpan" yang jelas (pola Arc: galat di dekat sebabnya).
 * Galat validasi tampil di kolomnya (form.errors). Koneksi putus atau server error ditangkap di sini,
 * isian tetap utuh, dan pemanggil menampilkan alert "Coba lagi".
 *
 * @returns {[ (form, method, url, opsi?) => void, string|null, () => void ]}
 */
export function useKirimForm() {
    const [gagal, setGagal] = useState(null);

    const kirim = useCallback((form, method, url, opsi = {}) => {
        setGagal(null);
        let lepas = [];
        const bersih = () => {
            lepas.forEach((f) => f());
            lepas = [];
        };
        // Hanya selama permintaan ini: jangan biarkan Inertia melempar galat atau membuka modal HTML mentah.
        lepas.push(
            router.on('exception', (e) => {
                e.preventDefault();
                setGagal('jaringan');
            }),
            router.on('invalid', (e) => {
                e.preventDefault();
                setGagal(e.detail.response?.status >= 500 ? 'server' : 'jaringan');
            }),
        );
        form[method](url, {
            preserveScroll: true,
            // Tab, pencarian, dan saringan di halaman tetap seperti sebelum menyimpan.
            preserveState: true,
            ...opsi,
            onFinish: (v) => {
                bersih();
                opsi.onFinish?.(v);
            },
        });
    }, []);

    return [kirim, gagal, () => setGagal(null)];
}

export const PESAN_GAGAL = {
    jaringan: ['Belum tersimpan', 'Koneksi terputus. Isian tadi masih ada, coba simpan lagi.'],
    server: ['Belum tersimpan', 'Server sedang bermasalah. Isian tadi masih ada, coba simpan lagi sebentar lagi.'],
};

/**
 * Menjaga isian yang belum disimpan: menahan pindah halaman (Inertia) dan menutup tab.
 * `minta(lanjut)` dipanggil saat ada perpindahan yang tertahan; pemanggil membuka dialog konfirmasi.
 */
export function useJagaPerubahan(berubah, minta) {
    const izin = useRef(false);

    useEffect(() => {
        if (!berubah) return undefined;
        const tahan = router.on('before', (e) => {
            const v = e.detail.visit;
            if (izin.current || v.method !== 'get' || v.prefetch) return;
            e.preventDefault();
            minta(() => {
                izin.current = true;
                router.visit(v.url, { method: v.method, data: v.data, preserveScroll: v.preserveScroll });
            });
        });
        const tutupTab = (e) => {
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', tutupTab);
        return () => {
            tahan();
            window.removeEventListener('beforeunload', tutupTab);
        };
    }, [berubah, minta]);

    return izin;
}
