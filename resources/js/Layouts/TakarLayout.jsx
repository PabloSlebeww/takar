import { Head, Link, router, usePage } from '@inertiajs/react';
import { Menu, MenuButton, MenuItem, MenuItems, Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { Konfirmasi } from '@/Components/Takar/Lembar';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import AgentMascot, { TakarLogo } from '@/Components/Takar/AgentMascot';
import AvatarPemilik from '@/Components/Takar/AvatarPemilik';
import { SLOGAN } from '@/lib/logo';
import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import { ToastProvider, TooltipLayer, useSegera, useToast } from '@/Components/Takar/Feedback';
import CommandPalette from '@/Components/Takar/CommandPalette';
import { GRUP_SIDEBAR, HALAMAN_HP, LAINNYA_HP, menuHp, namaHalaman } from '@/lib/halaman';

const HalamanCtx = createContext(() => {});

/**
 * Dipakai tiap halaman: judul tab + memberi tahu kerangka layar mana yang aktif.
 * Kerangkanya sendiri (KerangkaTakar) dipasang sekali di app.jsx sebagai layout persisten.
 */
export default function TakarLayout({ halaman, judul, children }) {
    const setHalaman = useContext(HalamanCtx);
    useLayoutEffect(() => setHalaman(halaman), [halaman, setHalaman]);
    return (
        <>
            <Head title={judul} />
            {children}
        </>
    );
}

export function KerangkaTakar({ children }) {
    const [halaman, setHalaman] = useState(null);
    return (
        <HalamanCtx.Provider value={setHalaman}>
            <ToastProvider>
                <Kerangka halaman={halaman}>{children}</Kerangka>
                <TooltipLayer />
            </ToastProvider>
        </HalamanCtx.Provider>
    );
}

function Kerangka({ halaman, children }) {
    const { aplikasi } = usePage().props;
    const [cariBuka, setCariBuka] = useState(false);
    const [dibaca, setDibaca] = useState(false);
    const segera = useSegera();
    // Persetujuan: yang menunggu diputuskan dan yang sudah disetujui tapi belum dikirim, keduanya dikerjakan di sana.
    const b = aplikasi?.badge ?? {};
    const badge = { ...b, persetujuan: (b.persetujuan ?? 0) + (b.kirim ?? 0) };
    // Di HP Persetujuan dan Tagihan satu menu: angkanya milik tab yang dibuka, jadi yang dihitung langsung terlihat.
    const perluSetuju = badge.persetujuan > 0;
    const menuTagihan = { route: perluSetuju ? 'persetujuan.index' : 'tagihan.index', badge: perluSetuju ? 'persetujuan' : 'tagihan', merah: !perluSetuju };
    const panel = useRef(null);
    const { ringkas, bisaLipat, lipat } = useSisi(panel);
    const { tampil, tuju } = useTujuan(halaman);
    const sisi = useRef(null);
    const sorot = useSorotan(sisi, tampil);
    usePesanFlash();
    usePrefetchSegar();
    const utama = useFokusHalaman();

    return (
        <div className="t-body takar">
            <a className="t-lompat" href="#isi" onClick={(e) => (e.preventDefault(), fokuskan(utama.current))}>
                Langsung ke isi
            </a>
            <div className="t-app" data-kol={ringkas ? 'ikon' : undefined}>
                {/* Desktop ≥ 1100: sidebar (lebar 228 atau ikon 60, lihat useSisi) + panel konten */}
                <aside id="t-side" className="t-side" aria-label="Navigasi" ref={sisi}>
                    {/* Satu sorotan yang meluncur ke menu tujuan (Arc: shared highlight, spring tanpa pantulan). */}
                    <span className="t-sorot" aria-hidden="true" data-siap={sorot.siap || undefined} style={sorot.gaya} />
                    <div className="t-brand">
                        <TakarLogo />
                        <div>
                            <b>Takar</b>
                            <small>{SLOGAN}</small>
                        </div>
                    </div>
                    {GRUP_SIDEBAR.map((g) => (
                        <nav key={g.kunci} className="t-nav" aria-label={g.judul ?? 'Menu utama'}>
                            {g.judul && <span className="t-nl">{g.judul}</span>}
                            {g.halaman.map((h) => (
                                <NavItem
                                    key={h.key}
                                    h={h}
                                    aktif={h.key === halaman}
                                    tampil={h.key === tampil}
                                    tuju={tuju}
                                    segera={segera}
                                    data-tip={ringkas ? h.label : undefined}
                                >
                                    {h.key === 'agen' ? <AgentMascot size={22} /> : <Ikon nama={h.ikon} />}
                                    <span className="t-nt">{h.label}</span>
                                    {h.badge && badge[h.badge] > 0 && (
                                        <span className={`bd ${h.merah ? 'w' : ''}`} aria-label={`${badge[h.badge]} perlu dilihat`}>
                                            {badge[h.badge]}
                                        </span>
                                    )}
                                </NavItem>
                            ))}
                        </nav>
                    ))}
                </aside>

                <div className="t-panel" ref={panel}>
                    <header className="t-top">
                        {bisaLipat && (
                            <button
                                type="button"
                                className="ib t-lipat"
                                onClick={lipat}
                                aria-controls="t-side"
                                aria-expanded={!ringkas}
                                aria-label={ringkas ? 'Lebarkan sidebar' : 'Ciutkan sidebar'}
                                aria-keyshortcuts="Control+B"
                                data-tip={`${ringkas ? 'Lebarkan' : 'Ciutkan'} sidebar (Ctrl B)`}
                            >
                                <Ikon nama={ringkas ? 'panel-left-open' : 'panel-left-close'} />
                            </button>
                        )}
                        <button type="button" className="t-cari" onClick={() => setCariBuka(true)} aria-keyshortcuts="Control+K">
                            <Ikon nama="search" />
                            <span>Cari toko, produk, atau perintah</span>
                            <kbd aria-hidden="true">Ctrl K</kbd>
                        </button>
                        <div className="r">
                            {aplikasi && (
                                <div className="t-date">
                                    <b>{aplikasi.hariIni.tanggal}</b>
                                    {aplikasi.hariIni.hari}, {aplikasi.hariIni.bulan}
                                </div>
                            )}
                            <Notifikasi dibaca={dibaca} setDibaca={setDibaca} />
                            <MenuAkun lengkap />
                        </div>
                    </header>

                    {/* HP dan tablet < 1100 */}
                    <header className="t-mtop">
                        <TakarLogo />
                        <div>
                            <b>Takar</b>
                            <small>{namaHalaman(halaman)}</small>
                        </div>
                        <div className="r">
                            <TombolCari onClick={() => setCariBuka(true)} />
                            <Notifikasi dibaca={dibaca} setDibaca={setDibaca} />
                            <MenuAkun />
                        </div>
                    </header>

                    <main id="isi" ref={utama}>
                        {children}
                    </main>
                </div>
            </div>

            {/* Menu bawah HP: empat layar kerja, sisanya di Lainnya. */}
            <nav className="t-bnav" aria-label="Menu utama HP">
                {HALAMAN_HP.map((x) => (x.key === 'tagihan' ? { ...x, ...menuTagihan } : x)).map((h) => (
                    <NavItem key={h.key} h={h} aktif={h.key === menuHp(halaman)} tuju={tuju} segera={segera}>
                        <span className="ik">
                            {h.key === 'agen' ? <AgentMascot size={24} /> : <Ikon nama={h.ikon} />}
                            {h.badge && badge[h.badge] > 0 && (
                                <span className={`n ${h.merah ? 'w' : ''}`} aria-hidden="true">
                                    {badge[h.badge]}
                                </span>
                            )}
                        </span>
                        <span className="l">{typeof h.hp === 'string' ? h.hp : h.label}</span>
                        {h.badge && badge[h.badge] > 0 && <span className="sr-only">, {badge[h.badge]} perlu dilihat</span>}
                    </NavItem>
                ))}
                <MenuLainnya halaman={halaman} />
            </nav>

            <CommandPalette buka={cariBuka} setBuka={setCariBuka} />
        </div>
    );
}

/** Fokus ke judul halaman (atau isinya) tanpa menggulir; tabIndex -1 tidak menambah perhentian Tab. */
function fokuskan(utama) {
    const tujuan = utama?.querySelector('h1') ?? utama;
    if (!tujuan) return;
    tujuan.tabIndex = -1;
    tujuan.focus({ preventScroll: true });
}

/**
 * Kerangka tidak dibangun ulang saat pindah halaman, jadi fokus tertinggal di menu dan pembaca layar tidak tahu
 * halamannya berganti. Saringan dan kirim formulir tidak memindahkan fokus.
 * Ganti bulan membangun ulang isi halaman, jadi fokus yang hilang dikembalikan ke bulan yang baru dipilih.
 */
function useFokusHalaman() {
    const utama = useRef(null);
    const { component, url } = usePage();
    const sebelum = useRef({ component, url });
    useEffect(() => {
        const lama = sebelum.current;
        sebelum.current = { component, url };
        if (lama.component === component) {
            if (lama.url !== url && document.activeElement === document.body) utama.current?.querySelector('.pp [aria-current]')?.focus({ preventScroll: true });
            return;
        }
        const id = requestAnimationFrame(() => {
            // Halaman yang menaruh fokusnya sendiri (kolom pertama, tugas yang dituju) atau lembar yang terbuka didahulukan.
            if (utama.current?.contains(document.activeElement) || document.querySelector('[role=dialog]')) return;
            fokuskan(utama.current);
        });
        return () => cancelAnimationFrame(id);
    }, [component, url]);
    return utama;
}

const KUNCI_SISI = 'takar:sidebar';
const bacaSisi = () => {
    try {
        return localStorage.getItem(KUNCI_SISI);
    } catch {
        return null;
    }
};
const cocok = (q) => typeof window !== 'undefined' && window.matchMedia(q).matches;

/**
 * Bagian panel yang meluncur sendiri saat sidebar dilipat (posisinya bergeser terhadap induknya ketika isi melebar):
 * isi bilah atas, kartu, kartu tugas, tombol panah, tombol kanan di kepala kartu, angka kepala Beranda, kolom grafik.
 */
const BERGESER = '.t-top > *, .hst > .hs, .card, .tk, .tk-f > .ib, .tk .sp, .ch > .r, .bc, .td, .agm .rb .btn, .sorot-vis, .tm-i, .jm-n, .kl-cal, .kl-bx, .kl-ti, .kl-mt';
/** Berlatar dan berisi teks: latar/tepi/bayangan direntang di lapisan ::before, teksnya tidak pernah ditarik. */
const BERLATAR = '.card, .tk, .tk .sp, .agm .rb .btn, .sorot-vis, .tm-i';
/** Murni gambar (tanpa teks): boleh direntang langsung dari tengahnya. */
const MEREGANG = '.bud, .bc .bar, .cols .gl';
/** Isinya rata tengah: titik acuannya tengah, bukan kiri atas. */
const TENGAH = `.bc, .td, .agm .rb .btn, .jm-n, .kl-cal, ${MEREGANG}`;

/** Posisi bagian yang akan meluncur, yang terlihat sekarang (termasuk luncuran yang sedang berjalan). Satu kali baca. */
function ukurIsi(panel) {
    const peta = new Map();
    if (!panel) return peta;
    const tinggi = window.innerHeight;
    for (const el of panel.querySelectorAll(`${BERGESER}, ${MEREGANG}`)) {
        const r = el.getBoundingClientRect();
        if (r.width && r.bottom > 0 && r.top < tinggi) peta.set(el, r);
    }
    return peta;
}

const PROP_LATAR = ['--m-bg', '--m-sh', '--m-bd', '--m-in', '--m-o'];

/** Bagian yang sedang meluncur (bukan kelas CSS, supaya menandainya tidak memicu hitung ulang gaya). */
const sedangLuncur = new Set();

function lepasLatar(el) {
    el.classList.remove('t-morf');
    PROP_LATAR.forEach((v) => el.style.removeProperty(v));
}

/** Hentikan luncuran sebelumnya (klik cepat berulang) dan lepas lapisan latar sementara. */
function hentikanLuncur() {
    for (const el of sedangLuncur) {
        el.getAnimations().forEach((a) => a.cancel());
        lepasLatar(el);
    }
    sedangLuncur.clear();
}

/**
 * FLIP untuk isi panel. Susunan isi sama di kedua bentuk sidebar (dikunci per ukuran layar di CSS), jadi yang berubah hanya
 * posisi dan lebar. Tiap bagian diberi `translate` dari tempat lamanya (relatif terhadap induk yang juga meluncur, supaya tidak
 * terhitung dua kali); latar kartu dan gambar murni direntang dari ukuran lama. Semua 0,24 dtk dengan kurva panel. Tanpa pudar.
 * Semua pembacaan (posisi, gaya) dikerjakan dulu, baru semua penulisan: tata letak dan gaya dihitung sekali, bukan per kartu.
 */
function luncurkanIsi(panel, lama, dxPanel, waktu) {
    // 1. Baca: posisi baru (satu kali tata letak) dan gaya latar yang akan dipindah.
    const baru = new Map();
    for (const [el] of lama) if (el.isConnected) baru.set(el, el.getBoundingClientRect());
    const geser = new Map(); // el -> [dx, dy] mutlak (titik acuan: kiri atas, atau tengah untuk isi rata tengah)
    for (const [el, n] of baru) {
        const o = lama.get(el);
        if (!n.width) continue;
        geser.set(
            el,
            el.matches(TENGAH)
                ? [o.left + o.width / 2 - (n.left + n.width / 2), o.top + o.height / 2 - (n.top + n.height / 2)]
                : [o.left - n.left, o.top - n.top],
        );
    }
    const rencana = [];
    for (const [el, [dx, dy]] of geser) {
        let induk = el.parentElement;
        while (induk && induk !== panel && !geser.has(induk)) induk = induk.parentElement;
        const [ix, iy] = induk && induk !== panel ? geser.get(induk) : [dxPanel, 0];
        const tx = Math.round(dx - ix);
        const ty = Math.round(dy - iy);
        const o = lama.get(el);
        const n = baru.get(el);
        const beda = Math.abs(o.width - n.width) > 1 || Math.abs(o.height - n.height) > 1;
        if (!tx && !ty && !beda) continue;
        const gambar = el.matches(MEREGANG);
        let latar = null;
        if (!gambar && beda && el.matches(BERLATAR)) {
            const cs = getComputedStyle(el);
            latar = {
                '--m-bg': cs.backgroundImage !== 'none' ? `${cs.backgroundImage}, ${cs.backgroundColor}` : cs.backgroundColor,
                '--m-sh': cs.boxShadow,
                '--m-bd': `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`,
                '--m-in': `-${cs.borderTopWidth}`,
            };
            if (el.matches(TENGAH)) latar['--m-o'] = '50% 50%';
        }
        rencana.push({ el, tx, ty, sx: o.width / n.width, sy: o.height / n.height, rentang: gambar && beda, latar });
    }
    // 2. Tulis: latar sementara lalu animasi (translate/scale saja, dikerjakan GPU).
    for (const { el, latar } of rencana) {
        if (!latar) continue;
        for (const k in latar) el.style.setProperty(k, latar[k]);
        el.classList.add('t-morf');
    }
    for (const { el, tx, ty, sx, sy, rentang, latar } of rencana) {
        sedangLuncur.add(el);
        const awal = { translate: `${tx}px ${ty}px` };
        if (rentang) awal.scale = `${sx} ${sy}`;
        const a = el.animate([awal, { translate: '0 0', scale: '1 1' }], waktu);
        if (latar) el.animate([{ transform: `scale(${sx}, ${sy})` }, { transform: 'none' }], { ...waktu, pseudoElement: '::before' });
        a.onfinish = () => {
            sedangLuncur.delete(el);
            if (latar) lepasLatar(el);
        };
    }
}

/**
 * Bentuk sidebar (pola beUI animated-sidebar / Arc sidebar-rail).
 * - 1100–1359: selalu ikon, isi selebar panel (lebar penuh akan menyempitkan konten).
 * - ≥ 1360: bisa dilipat dengan tombol di bilah atas atau Ctrl B, bawaan lebar. Isi ikut melebar, tapi susunannya dikunci per
 *   ukuran layar (CSS), jadi melipat hanya menggeser dan merentang, tidak menyusun ulang halaman.
 * Pilihan disimpan di perangkat ini hanya setelah pengguna menekan tombol. Tooltip nama menu hanya saat bentuk ikon.
 */
function useSisi(panel) {
    const [pilih, setPilih] = useState(bacaSisi);
    const [boleh, setBoleh] = useState(() => cocok('(min-width: 1360px)'));
    useEffect(() => {
        const a = window.matchMedia('(min-width: 1360px)');
        const ubah = () => setBoleh(a.matches);
        ubah();
        a.addEventListener('change', ubah);
        return () => a.removeEventListener('change', ubah);
    }, []);
    const ringkas = !boleh || pilih === 'ikon';
    const kiriLama = useRef(null);
    const isiLama = useRef(null);
    // Nilai terkini yang langsung berubah saat diklik, supaya klik cepat berulang tidak membaca nilai lama.
    const kini = useRef(ringkas);
    kini.current = ringkas;

    const lipat = useCallback(() => {
        const baru = kini.current ? 'lebar' : 'ikon';
        kini.current = !kini.current;
        const el = panel.current;
        // Catat posisi yang terlihat sekarang (termasuk luncuran yang sedang berjalan) untuk FLIP.
        if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            kiriLama.current = el.getBoundingClientRect().left;
            isiLama.current = ukurIsi(el);
        }
        setPilih(baru);
        try {
            localStorage.setItem(KUNCI_SISI, baru);
        } catch {
            /* mode privat: tetap berfungsi, hanya tidak diingat */
        }
    }, [panel]);

    // Ringan untuk perangkat lemah (diukur dengan CPU 4× lebih lambat):
    // 1. Lebar kolom berubah SEKALI saat ditekan: satu kali tata letak, kanvas 3D diukur ulang sekali.
    // 2. Selama 0,24 dtk hanya transform/translate: panel meluncur dari posisi lamanya di atas sidebar yang namanya memudar,
    //    dan kartu di dalamnya meluncur ke tempat barunya (latar kartu yang melebar direntang, teks tidak pernah ditarik).
    //    Tepi kanan panel ditahan diam: saat menyempit kelebihannya dipotong bingkai (.t-klip), saat melebar celahnya diisi ::after.
    // 3. Bentuk rel (data-sisi) dipasang langsung ke DOM sesudah geseran, tanpa render React, selagi bagian yang berubah tertutup panel.
    useLayoutEffect(() => {
        const el = panel.current;
        const app = el?.parentElement;
        if (!el || !app) return;
        const x0 = kiriLama.current;
        const lama = isiLama.current;
        kiriLama.current = null;
        isiLama.current = null;
        const rel = (v) => (v ? app.setAttribute('data-sisi', 'ikon') : app.removeAttribute('data-sisi'));
        el.getAnimations().forEach((x) => x.cancel());
        hentikanLuncur();
        el.classList.remove('t-geser');
        app.classList.remove('t-klip');
        const dx = x0 == null ? 0 : Math.round(x0 - el.getBoundingClientRect().left);
        const waktu = { duration: 240, easing: 'cubic-bezier(.22, 1, .36, 1)' };
        if (lama?.size) luncurkanIsi(el, lama, dx, waktu);

        if (!ringkas) rel(false);
        if (dx < 0) {
            el.style.setProperty('--t-dx', `${-dx}px`);
            el.classList.add('t-geser');
            el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }], waktu);
            const isi = el.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { ...waktu, pseudoElement: '::after' });
            isi.onfinish = () => el.classList.remove('t-geser');
            return;
        }
        if (dx > 0) {
            app.classList.add('t-klip');
            el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }], waktu).onfinish = () => app.classList.remove('t-klip');
            // sedikit sebelum geseran selesai, selagi panel masih menutupi bagian sidebar yang berganti bentuk
            const id = setTimeout(() => rel(true), 200);
            return () => clearTimeout(id);
        }
        if (ringkas) rel(true);
    }, [ringkas, panel]);

    // Ctrl/Cmd + B, kecuali saat mengetik atau ada dialog terbuka.
    useEffect(() => {
        if (!boleh) return;
        const tekan = (e) => {
            if (e.key.toLowerCase() !== 'b' || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
            const t = e.target;
            if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
            if (document.querySelector('[role=dialog], [role=alertdialog]')) return;
            e.preventDefault();
            lipat();
        };
        window.addEventListener('keydown', tekan);
        return () => window.removeEventListener('keydown', tekan);
    }, [boleh, lipat]);

    return { ringkas, bisaLipat: boleh, lipat };
}

/**
 * Menu yang diklik langsung tampil aktif (sorotan berangkat saat klik, tidak menunggu server).
 * Kembali ke halaman sebenarnya bila kunjungan dibatalkan atau gagal.
 */
function useTujuan(halaman) {
    const [tujuan, setTujuan] = useState(null);
    useLayoutEffect(() => setTujuan(null), [halaman]);
    useEffect(
        () =>
            router.on('finish', (e) => {
                if (!e.detail.visit.completed) setTujuan(null);
            }),
        [],
    );
    return { tampil: tujuan ?? halaman, tuju: (key) => key !== halaman && setTujuan(key) };
}

/**
 * Posisi sorotan: JS hanya mengukur atas dan tinggi menu aktif; kiri-kanan dipegang CSS supaya ikut
 * lebar sidebar saat dilipat tanpa mengejar (ResizeObserver menyala tiap frame selama transisi).
 */
function useSorotan(sisi, aktif) {
    const [kotak, setKotak] = useState(null);
    const [siap, setSiap] = useState(false);
    useLayoutEffect(() => {
        const el = sisi.current;
        if (!el) return;
        const ukur = () => {
            const t = el.querySelector(`.t-nav > [data-hal="${aktif}"]`);
            const baru = t && t.offsetParent ? { y: t.offsetTop, h: t.offsetHeight } : null;
            // Layar pendek: menu aktif yang berada di luar tepi sidebar digulir sampai terlihat utuh.
            if (baru) {
                const bawah = baru.y + baru.h + 20 - el.clientHeight;
                if (el.scrollTop < bawah) el.scrollTop = bawah;
                else if (el.scrollTop > baru.y - 16) el.scrollTop = baru.y - 16;
            }
            setKotak((lama) => (lama && baru && lama.y === baru.y && lama.h === baru.h ? lama : baru));
        };
        ukur();
        const ro = new ResizeObserver(ukur);
        ro.observe(el);
        return () => ro.disconnect();
    }, [sisi, aktif]);
    // Posisi pertama langsung di tempat; transisi baru aktif sesudah frame pertama.
    useEffect(() => {
        if (!kotak || siap) return;
        const id = requestAnimationFrame(() => setSiap(true));
        return () => cancelAnimationFrame(id);
    }, [kotak, siap]);
    const gaya = kotak ? { height: kotak.h, transform: `translateY(${kotak.y}px)` } : { opacity: 0 };
    return { gaya, siap };
}

/**
 * Menu memuat halaman lebih dulu saat diarahkan (Inertia prefetch). Setiap simpan/ubah/hapus
 * mengosongkan simpanan itu supaya tidak ada halaman berisi data lama.
 */
function usePrefetchSegar() {
    useEffect(() => {
        let ubah = false;
        const a = router.on('before', (e) => {
            if (e.detail.visit.method === 'get') return;
            ubah = true;
            router.flushAll();
        });
        // Kosongkan lagi sesudah selesai: prefetch yang terjadi selama menyimpan juga dibuang.
        const b = router.on('finish', () => {
            if (!ubah) return;
            ubah = false;
            router.flushAll();
        });
        return () => {
            a();
            b();
        };
    }, []);
}

/** Pesan dari server sesudah simpan/ubah/arsip (session flash) tampil sebagai toast. */
function usePesanFlash() {
    const { flash } = usePage().props;
    const { tampilkan } = useToast();
    useEffect(() => {
        if (flash?.toast) tampilkan(flash.toast);
    }, [flash, tampilkan]);
}

function NavItem({ h, aktif, tampil, tuju, segera, className, children, ...rest }) {
    if (h.route) {
        return (
            <Link
                href={route(h.route)}
                prefetch
                cacheFor="20s"
                aria-current={aktif ? 'page' : undefined}
                data-hal={h.key}
                data-tampil={tampil || undefined}
                className={className}
                onClick={(e) => {
                    if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) tuju?.(h.key);
                }}
                {...rest}
            >
                {children}
            </Link>
        );
    }
    return (
        <button type="button" className={className} onClick={() => segera(`Layar ${namaHalaman(h.key)}`)} {...rest}>
            {children}
        </button>
    );
}

/** Menu bawah kelima di HP: layar yang tidak dibuka setiap hari. */
function MenuLainnya({ halaman }) {
    return (
        <Menu>
            <MenuButton aria-current={menuHp(halaman) === 'lainnya' ? 'page' : undefined}>
                <span className="ik">
                    <Ikon nama="ellipsis" />
                </span>
                <span className="l">Lainnya</span>
            </MenuButton>
            <MenuItems anchor={{ to: 'top end', gap: 14, padding: 14 }} transition modal={false} className="pop takar lain">
                {LAINNYA_HP.map((grup, i) => (
                    <div key={grup[0].key} role="none">
                        {i > 0 && <div className="msep" role="none" />}
                        {grup.map((h) => (
                            <MenuItem key={h.key}>
                                <Link href={route(h.route)} className="mi" aria-current={h.key === halaman ? 'page' : undefined}>
                                    <Ikon nama={h.ikon} />
                                    {h.label}
                                </Link>
                            </MenuItem>
                        ))}
                    </div>
                ))}
            </MenuItems>
        </Menu>
    );
}

function TombolCari({ onClick }) {
    return (
        <button type="button" className="ib" aria-label="Cari toko, halaman, atau perintah" data-tip="Cari (Ctrl K)" onClick={onClick}>
            <Ikon nama="search" />
        </button>
    );
}

/** Notifikasi (BeUI popover + notification-stack). "Tandai sudah dibaca" menghapus titik merah. */
function Notifikasi({ dibaca, setDibaca }) {
    const { aplikasi } = usePage().props;
    const segera = useSegera();
    const daftar = aplikasi?.notifikasi ?? [];
    const baru = dibaca ? 0 : daftar.length;
    const avatar = { belum_lapor: 'belum_lapor', janggal: 'janggal' };

    return (
        <Popover className="contents">
            <PopoverButton className={`ib bell ${baru ? 'dot' : ''}`} aria-label={baru ? `Notifikasi, ${baru} baru` : 'Notifikasi'} data-tip="Notifikasi">
                <Ikon nama="bell" />
            </PopoverButton>
            <PopoverPanel anchor={{ to: 'bottom end', gap: 8, padding: 8 }} transition className="pop notif takar" aria-label="Notifikasi">
                {({ close }) => (
                    <>
                        <div className="nh">
                            <b>Notifikasi</b>
                            {baru > 0 && (
                                <button type="button" className="btn gh sm" onClick={() => setDibaca(true)}>
                                    Tandai sudah dibaca
                                </button>
                            )}
                        </div>
                        {daftar.map((n) => (
                            <button
                                key={n.id}
                                type="button"
                                className="mi nt"
                                onClick={() => {
                                    close();
                                    if (n.href) router.visit(n.href);
                                    else segera(`Layar ${namaHalaman(n.halaman)}`);
                                }}
                            >
                                <AvatarToko status={avatar[n.status]} />
                                <div>
                                    <b>{n.judul}</b>
                                    <small>{n.waktu}</small>
                                </div>
                                {!dibaca && <i className="u" aria-label="Belum dibaca" />}
                            </button>
                        ))}
                    </>
                )}
            </PopoverPanel>
        </Popover>
    );
}

/**
 * Menu akun di kanan atas (Arc user-menu). `lengkap` = pil desktop dengan nama dan peran. Menunya hanya Pengaturan, Akun, dan Keluar:
 * layar lain ada di sidebar, atau di menu Lainnya pada HP. Akun demo punya "Mulai ulang data demo" (dengan konfirmasi).
 */
function MenuAkun({ lengkap = false }) {
    const { aplikasi, auth } = usePage().props;
    const segera = useSegera();
    const [ulang, setUlang] = useState(false);
    const [sibuk, setSibuk] = useState(false);
    const p = aplikasi?.pemilik;
    if (!p) return null;
    const demo = !!auth?.user?.is_demo;

    const item = [
        ['settings', 'Pengaturan', 'pengaturan.edit'],
        ['user-round', 'Akun', 'akun.edit'],
    ];

    return (
        <>
        <Menu>
            <MenuButton className={`t-me ${lengkap ? 'lkp' : ''}`} aria-label={lengkap ? undefined : `Akun ${p.nama}`}>
                <AvatarPemilik />
                {lengkap && (
                    <>
                        <span className="t-me-n">
                            <b>{p.nama}</b>
                            <small>{p.peran}</small>
                        </span>
                        <Ikon nama="chevron-down" />
                    </>
                )}
            </MenuButton>
            <MenuItems anchor={{ to: 'bottom end', gap: 8, padding: 8 }} transition modal={false} className="pop takar">
                <div className="mhd">
                    <AvatarPemilik />
                    <div>
                        <b>{p.nama}</b>
                        <small>{p.usaha}</small>
                    </div>
                </div>
                <div className="msep" />
                {item.map(([ikon, label, rute], i) => (
                    <MenuItem key={label}>
                        {rute ? (
                            <Link href={route(rute)} className="mi">
                                <Ikon nama={ikon} />
                                {label}
                            </Link>
                        ) : (
                            <button type="button" className="mi" onClick={() => segera(`Layar ${label}`)}>
                                <Ikon nama={ikon} />
                                {label}
                            </button>
                        )}
                    </MenuItem>
                ))}
                <div className="msep" />
                {demo && (
                    <MenuItem>
                        <button type="button" className="mi" onClick={() => setUlang(true)}>
                            <Ikon nama="rotate-ccw" />
                            Mulai ulang data demo
                        </button>
                    </MenuItem>
                )}
                <MenuItem>
                    <Link href={route('logout')} method="post" as="button" className="mi">
                        <Ikon nama="log-out" />
                        Keluar
                    </Link>
                </MenuItem>
            </MenuItems>
        </Menu>
        {demo && (
            <Konfirmasi
                buka={ulang}
                onTutup={() => !sibuk && setUlang(false)}
                ikon="rotate-ccw"
                judul="Mulai ulang data demo?"
                aksi="Mulai ulang"
                bahaya
                sibuk={sibuk}
                onAksi={() => {
                    setSibuk(true);
                    // Semua data diganti (ID baru): jangan pertahankan state halaman, atau komponen memegang ID yang sudah hilang.
                    router.post(route('demo.ulang'), {}, { preserveState: false, onFinish: () => { setSibuk(false); setUlang(false); } });
                }}
            >
                Semua perubahan di akun demo ini dihapus dan data contoh dipasang lagi seperti saat pertama dibuka.
            </Konfirmasi>
        )}
        </>
    );
}
