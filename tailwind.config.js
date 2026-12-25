import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/**
 * Token Takar (docs/DESIGN.md §3 dan §12).
 * Titik lebar 1100 (`dsk`) adalah batas navigasi atas vs navigasi bawah, jadi
 * daftar layar ditulis lengkap supaya urutannya di CSS tetap naik.
 *
 * @type {import('tailwindcss').Config}
 */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.jsx',
    ],

    // Nama kelas dari sampel desain yang bentrok dengan utilitas Tailwind (mis. .ring = cincin dock persetujuan).
    blocklist: ['ring', 'collapse', 'container'],

    theme: {
        screens: {
            sm: '640px',
            md: '768px',
            lg: '1024px',
            dsk: '1100px',
            xl: '1280px',
            '2xl': '1536px',
        },
        extend: {
            fontFamily: {
                sans: ['"Plus Jakarta Sans"', ...defaultTheme.fontFamily.sans],
                tangan: ['Caveat', 'cursive'],
            },
            colors: {
                latar: '#E4E6EA',
                aplikasi: '#F2F3F5',
                lekuk: '#F5F6F8',
                garis: { DEFAULT: '#ECEDF0', 2: '#DFE1E6' },
                tinta: { DEFAULT: '#111214', 2: '#50545D', 3: '#737882' },
                biru: { 1: '#EEF2FF', 2: '#CFDAFF', 3: '#9DB4FF', 4: '#5A7FF5', 5: '#2448C8' },
                kobalt: { DEFAULT: '#2F5BEA', tua: '#2448C8', lembut: '#EAF0FF', muda: '#8FA9FF' },
                merah: { DEFAULT: '#E5484D', lembut: '#FDEDED', teks: '#C42F34' },
            },
            borderRadius: {
                bingkai: '28px',
                kartu: '22px',
                tugas: '18px',
                blok: '14px',
                tombol: '12px',
            },
            boxShadow: {
                timbul: 'inset 0 1px 0 rgba(255,255,255,.22), inset 0 -2px 0 rgba(0,0,0,.38), 0 1px 1px rgba(0,0,0,.25), 0 8px 16px -8px rgba(17,18,20,.6)',
                kobalt: 'inset 0 1px 0 rgba(255,255,255,.32), inset 0 -2px 0 rgba(0,0,0,.18), 0 1px 1px rgba(36,72,200,.45), 0 8px 16px -8px rgba(47,91,234,.8)',
                putih: 'inset 0 -1px 0 rgba(17,18,20,.05), 0 1px 2px rgba(17,18,20,.07)',
                kartu: '0 1px 2px rgba(17,18,20,.03)',
            },
            backgroundImage: {
                'g-tinta': 'linear-gradient(180deg,#3C3E44 0%,#1A1B1E 52%,#0E0F11 100%)',
                'g-kobalt': 'linear-gradient(180deg,#5A7FFF 0%,#2F5BEA 55%,#2448C8 100%)',
                'g-putih': 'linear-gradient(180deg,#FFFFFF 0%,#F6F7F9 100%)',
            },
        },
    },

    plugins: [forms],
};
