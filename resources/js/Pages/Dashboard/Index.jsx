import { useCallback, useEffect, useRef, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import HeroBeranda from './Partials/HeroBeranda';
import KartuLaporanSisa from './Partials/KartuLaporanSisa';
import KartuTitipanTerjual from './Partials/KartuTitipanTerjual';
import KartuPenjualanProduk from './Partials/KartuPenjualanProduk';
import KartuPerluTindakan from './Partials/KartuPerluTindakan';
import KartuAgen from './Partials/KartuAgen';

/**
 * Beranda (layar 2 PRD, DESIGN.md §6.2).
 * Baris 1: Laporan sisa (3) · Titipan terjual (3) · Penjualan per produk (6).
 * Baris 2: Perlu tindakan (9) · Agen (3). Urutan di layar sempit diatur CSS (§8).
 *
 * Titik toko dan kartu tugas saling terhubung: mengarahkan ke salah satunya menyorot pasangannya,
 * dan mengklik titik toko bermasalah membawa fokus ke tombol tugasnya.
 */
export default function Beranda({ periode, ringkasan, toko, titipan, produk, tugas, agen }) {
    const [sorot, setSorot] = useState(null);
    const [filter, setFilter] = useState('semua');
    const lepas = useRef();
    // Setelah halaman digulir ke tugas, kursor bisa jatuh di atas kartu lain; abaikan hover sebentar.
    const kunciSampai = useRef(0);

    const adaTugas = useCallback((id) => tugas.some((t) => t.toko.id === id), [tugas]);

    const keTugas = useCallback(
        (id) => {
            const t = tugas.find((x) => x.toko.id === id);
            if (!t) return;
            if (filter !== 'semua' && filter !== t.jenis) setFilter('semua');
            requestAnimationFrame(() => {
                const kartu = document.getElementById(`tugas-${id}`);
                if (!kartu) return;
                const halus = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                kartu.scrollIntoView({ behavior: halus ? 'smooth' : 'auto', block: 'center' });
                kartu.querySelector('.tk-f .ib')?.focus({ preventScroll: true });
                setSorot(id);
                kunciSampai.current = performance.now() + 1200;
                clearTimeout(lepas.current);
                lepas.current = setTimeout(() => setSorot((s) => (s === id ? null : s)), 1800);
            });
        },
        [tugas, filter],
    );

    // Palet perintah: memilih toko bermasalah menyorot kartu tugasnya di sini.
    useEffect(() => {
        const dengar = (e) => {
            if (adaTugas(e.detail)) {
                e.preventDefault();
                keTugas(e.detail);
            }
        };
        window.addEventListener('takar:sorot-toko', dengar);
        return () => window.removeEventListener('takar:sorot-toko', dengar);
    }, [adaTugas, keTugas]);

    useEffect(() => () => clearTimeout(lepas.current), []);

    const gantiSorot = (id) => {
        if (performance.now() < kunciSampai.current) return;
        clearTimeout(lepas.current);
        setSorot(id);
    };

    return (
        <TakarLayout halaman="beranda" judul="Beranda">
            <HeroBeranda ringkasan={ringkasan} periode={periode} />
            <div className="bgrid">
                {/* Yang harus dikerjakan lebih dulu, angka bulan ini di bawahnya (§6.2) */}
                <KartuPerluTindakan tugas={tugas} filter={filter} setFilter={setFilter} sorot={sorot} setSorot={gantiSorot} />
                <KartuAgen agen={agen} periode={periode} />
                <KartuLaporanSisa toko={toko} periode={periode} sorot={sorot} setSorot={gantiSorot} adaTugas={adaTugas} keTugas={keTugas} />
                <KartuTitipanTerjual titipan={titipan} />
                <KartuPenjualanProduk produk={produk} />
            </div>
        </TakarLayout>
    );
}
