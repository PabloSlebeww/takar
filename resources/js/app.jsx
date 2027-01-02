import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { KerangkaTakar } from './Layouts/TakarLayout';
import { jagaBilahGulir } from '@/lib/bilahGulir';

jagaBilahGulir();

const appName = import.meta.env.VITE_APP_NAME || 'Takar';
const LAYAR_TAKAR = /^(Dashboard|Laporan|Agen|Persetujuan|Tagihan|Kiriman|Rekomendasi|Toko|Produk|Riwayat|Pengaturan|Akun)\//;

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: async (name) => {
        const page = await resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx'));
        // Layar Takar memakai kerangka persisten: sidebar, bilah atas, dan dock HP tidak dibangun
        // ulang saat pindah halaman, jadi sorotan menu bisa meluncur dan hover tidak hilang.
        if (LAYAR_TAKAR.test(name)) page.default.layout ??= (p) => <KerangkaTakar>{p}</KerangkaTakar>;
        return page;
    },
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(<App {...props} />);
    },
    progress: {
        color: '#4B5563',
    },
});
