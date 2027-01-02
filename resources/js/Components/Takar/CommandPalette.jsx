import { router, usePage } from '@inertiajs/react';
import { Combobox, ComboboxInput, ComboboxOption, ComboboxOptions, Dialog, DialogBackdrop, DialogPanel } from '@headlessui/react';
import { useEffect, useMemo, useState } from 'react';
import AgentMascot from '@/Components/Takar/AgentMascot';
import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import { useSegera } from '@/Components/Takar/Feedback';
import { KunciGulir } from '@/lib/bilahGulir';
import { HALAMAN, namaHalaman } from '@/lib/halaman';
import { BULAN } from '@/lib/format';

/** Perintah agen memakai bulan tagihan aktif (bulan lalu sampai tagihannya beres); memilihnya langsung menjalankan agen. */
const daftarPerintah = (bulan) => {
    const depan = BULAN[(BULAN.indexOf(bulan) + 1) % 12];
    return [
        { id: 'p-rekap', label: `Rekap dan tagih semua toko bulan ${bulan}`, agen: true },
        { id: 'p-kirim', label: `Berapa yang harus dikirim ke tiap toko bulan ${depan}?`, agen: true },
        { id: 'p-lapor', label: 'Isi laporan sisa', ikon: 'scan-line', route: ['laporan.index'] },
        { id: 'p-usulan', label: `Lihat usulan kiriman ${depan}`, ikon: 'truck', route: ['rekomendasi.index'] },
        { id: 'p-kiriman', label: 'Catat kiriman baru', ikon: 'motorbike', route: ['kiriman.create'] },
        { id: 'p-toko', label: 'Tambah toko', ikon: 'store', route: ['toko.index', { baru: 1 }] },
        { id: 'p-produk', label: 'Tambah produk', ikon: 'package', route: ['produk.index', { baru: 1 }] },
    ];
};

/**
 * Palet perintah (BeUI command-palette): Halaman, Perintah, dan Toko. Ctrl K atau "/" membuka.
 * Kalimat (dua kata atau lebih) bisa diteruskan ke agen; selalu paling bawah, jadi Enter tetap memilih yang cocok dulu.
 * Nama yang cocok tampil sebelum yang hanya cocok di area. ↑ ↓ Enter Esc dari Combobox Headless UI.
 */
export default function CommandPalette({ buka, setBuka }) {
    const { aplikasi } = usePage().props;
    const toko = aplikasi?.toko ?? [];
    const bulanAktif = aplikasi?.periodeAktif?.nama ?? BULAN[new Date().getMonth()];
    const PERINTAH = useMemo(() => daftarPerintah(bulanAktif), [bulanAktif]);
    const segera = useSegera();
    const [cari, setCari] = useState('');

    useEffect(() => {
        const onKey = (e) => {
            const ketik = e.target.closest?.('input, textarea, [contenteditable=true]');
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setBuka((b) => !b);
            } else if (e.key === '/' && !ketik) {
                e.preventDefault();
                setBuka(true);
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [setBuka]);

    const hasil = useMemo(() => {
        const q = cari.trim().toLowerCase();
        const cocok = (t) => !q || t.toLowerCase().includes(q);
        const halaman = HALAMAN.filter((h) => cocok(namaHalaman(h.key))).map((h) => ({ jenis: 'halaman', id: h.key, label: namaHalaman(h.key), h }));
        const perintah = PERINTAH.filter((p) => cocok(p.label)).map((p) => ({ jenis: 'perintah', ...p }));
        const namaCocok = toko.filter((t) => cocok(t.nama));
        const areaCocok = toko.filter((t) => !cocok(t.nama) && q && t.area.toLowerCase().includes(q));
        const daftarToko = [...namaCocok, ...areaCocok].map((t) => ({ jenis: 'toko', id: `t-${t.id}`, label: t.nama, t }));
        const kalimat = cari.trim().replace(/\s+/g, ' ');
        const tulis = kalimat.length >= 6 && kalimat.includes(' ') && !perintah.some((p) => p.label.toLowerCase() === q);
        return [
            ['Halaman', halaman],
            ['Perintah', perintah],
            ['Toko', daftarToko],
            ['Minta agen', tulis ? [{ jenis: 'perintah', id: 'p-tulis', label: kalimat, agen: true }] : []],
        ].filter(([, isi]) => isi.length);
    }, [cari, toko, PERINTAH]);

    const tutup = () => setBuka(false);

    const pilih = (o) => {
        if (!o) return;
        tutup();
        if (o.jenis === 'halaman' && o.h.route) return router.visit(route(o.h.route));
        if (o.jenis === 'perintah' && o.agen) return router.post(route('agen.store'), { instruksi: o.label });
        if (o.jenis === 'perintah' && o.route) return router.visit(route(...o.route));
        if (o.jenis === 'toko') {
            // Beranda mendengarkan ini: toko bermasalah langsung disorot di kartu tugasnya.
            // Ditunda sampai dialog selesai menutup, karena dialog mengembalikan fokus ke pemicunya.
            setTimeout(() => {
                const ditangani = !window.dispatchEvent(new CustomEvent('takar:sorot-toko', { detail: o.t.id, cancelable: true }));
                if (!ditangani) router.visit(route('toko.index', { lihat: o.t.id }));
            }, 360);
            return;
        }
        segera(`Layar ${namaHalaman(o.halaman ?? o.id)}`);
    };

    return (
        <Dialog open={buka} onClose={tutup}>
            {/* Kata pencarian baru dikosongkan setelah palet hilang, supaya daftar hasilnya tidak berubah tinggi selama menutup. */}
            <KunciGulir onLepas={() => setCari('')} />
            <DialogBackdrop transition className="cmdk-back" />
            {/* Area gelap menutup palet dalam satu klik. Tanpa ini, klik pertama hanya menutup daftar Combobox
                (lapisan teratas) dan baru klik kedua menutup dialog. */}
            <div
                className="cmdk-wrap takar"
                onClick={(e) => e.target === e.currentTarget && tutup()}
                onKeyDownCapture={(e) => {
                    // Esc lewat jalur bawaan (Combobox lalu Dialog) meninggalkan #app inert; tutup dari sini seperti klik di luar.
                    if (e.key === 'Escape') {
                        e.preventDefault();
                        e.stopPropagation();
                        tutup();
                    }
                }}
            >
                <DialogPanel transition className="cmdk" aria-label="Cari">
                    <Combobox onChange={pilih} immediate>
                        <div className="ci">
                            <Ikon nama="search" />
                            <ComboboxInput
                                autoFocus
                                aria-label="Cari toko, halaman, atau perintah"
                                placeholder="Cari toko, halaman, atau perintah"
                                autoComplete="off"
                                maxLength={200}
                                spellCheck="false"
                                onChange={(e) => setCari(e.target.value)}
                            />
                            <kbd>Esc</kbd>
                        </div>
                        {/* modal={false}: Dialog sudah modal, daftar hasil tidak perlu mengunci halaman lagi. */}
                        <ComboboxOptions static modal={false} className="cl" aria-label="Hasil pencarian">
                            {hasil.length === 0 && <p className="cemp">Tidak ada yang cocok dengan “{cari}”. Coba nama toko atau area.</p>}
                            {hasil.map(([grup, isi]) => (
                                <div key={grup} role="group" aria-label={grup}>
                                    <p className="clh" aria-hidden="true">
                                        {grup}
                                    </p>
                                    {isi.map((o) => (
                                        <ComboboxOption key={o.id} value={o} className="co">
                                            {o.jenis === 'halaman' && (o.id === 'agen' ? <AgentMascot size={20} /> : <Ikon nama={o.h.ikon} />)}
                                            {o.jenis === 'perintah' && (o.ikon ? <Ikon nama={o.ikon} /> : <AgentMascot size={20} />)}
                                            {o.jenis === 'toko' && <AvatarToko status={o.t.status} />}
                                            <span>{o.label}</span>
                                            {o.jenis === 'toko' && <small>{o.t.area}</small>}
                                        </ComboboxOption>
                                    ))}
                                </div>
                            ))}
                        </ComboboxOptions>
                    </Combobox>
                    <div className="cft">
                        <span>
                            <kbd>↑</kbd>
                            <kbd>↓</kbd>pilih
                        </span>
                        <span>
                            <kbd>Enter</kbd>buka
                        </span>
                        <span className="h-m">
                            <kbd>Ctrl</kbd>
                            <kbd>K</kbd>buka dan tutup
                        </span>
                    </div>
                </DialogPanel>
            </div>
        </Dialog>
    );
}
