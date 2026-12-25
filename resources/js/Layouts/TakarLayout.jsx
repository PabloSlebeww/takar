import { Head, Link, router, usePage } from '@inertiajs/react';
import { Menu, MenuButton, MenuItem, MenuItems, Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import AgentMascot, { TakarLogo } from '@/Components/Takar/AgentMascot';
import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import { ToastProvider, TooltipLayer, useSegera, useToast } from '@/Components/Takar/Feedback';
import CommandPalette from '@/Components/Takar/CommandPalette';
import { GRUP_SIDEBAR, HALAMAN_HP, namaHalaman } from '@/lib/halaman';

const HalamanCtx = createContext(() => {});
const INDUK_HP = { rekomendasi: 'kiriman' };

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
    const badge = aplikasi?.badge ?? {};
    const ringkas = useRingkas();
    const { tampil, tuju } = useTujuan(halaman);
    const sisi = useRef(null);
    const sorot = useSorotan(sisi, tampil, ringkas);
    usePesanFlash();
    usePrefetchSegar();

    return (
        <div className="t-body takar">
            <div className="t-app">
                {/* Desktop ≥ 1100: sidebar (ikon saja di 1100–1359) + panel konten */}
                <aside className="t-side" aria-label="Navigasi" ref={sisi}>
                    {/* Satu sorotan yang meluncur ke menu tujuan (Arc: shared highlight, spring tanpa pantulan). */}
                    <span className="t-sorot" aria-hidden="true" data-siap={sorot.siap || undefined} style={sorot.gaya} />
                    <div className="t-brand">
                        <TakarLogo />
                        <div>
                            <b>Takar</b>
                            <small>{aplikasi?.pemilik.usaha}</small>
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
                    <KartuAkun />
                </aside>

                <div className="t-panel">
                    <header className="t-top">
                        <button type="button" className="t-cari" onClick={() => setCariBuka(true)} aria-label="Cari toko, halaman, atau perintah">
                            <Ikon nama="search" />
                            <span>Cari toko, produk, atau perintah</span>
                            <kbd>Ctrl K</kbd>
                        </button>
                        <div className="r">
                            {aplikasi && (
                                <div className="t-date">
                                    <b>{aplikasi.hariIni.tanggal}</b>
                                    {aplikasi.hariIni.hari}, {aplikasi.hariIni.bulan}
                                </div>
                            )}
                            <Notifikasi dibaca={dibaca} setDibaca={setDibaca} />
                        </div>
                    </header>

                    {/* HP dan tablet < 1100 */}
                    <header className="t-mtop">
                        <TakarLogo size={18} />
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

                    <main>{children}</main>
                </div>
            </div>

            {/* Dock HP hanya 5 layar: Kiriman berikutnya ikut menyalakan tab Kiriman. */}
            <nav className="t-bnav" aria-label="Menu utama HP">
                {HALAMAN_HP.map((h) =>
                    h.key === 'agen' ? (
                        <NavItem
                            key={h.key}
                            h={h}
                            aktif={h.key === (INDUK_HP[halaman] ?? halaman)}
                            tuju={tuju}
                            segera={segera}
                            aria-label="Agen"
                            data-tip="Agen"
                        >
                            <AgentMascot size={42} />
                        </NavItem>
                    ) : (
                        <NavItem
                            key={h.key}
                            h={h}
                            aktif={h.key === (INDUK_HP[halaman] ?? halaman)}
                            tuju={tuju}
                            segera={segera}
                            aria-label={namaHalaman(h.key)}
                            data-tip={namaHalaman(h.key)}
                        >
                            <Ikon nama={h.ikon} />
                            {h.badge && badge[h.badge] > 0 && (
                                <span className={`n ${h.merah ? 'w' : ''}`} aria-hidden="true">
                                    {badge[h.badge]}
                                </span>
                            )}
                        </NavItem>
                    ),
                )}
            </nav>

            <CommandPalette buka={cariBuka} setBuka={setCariBuka} />
        </div>
    );
}

/** Sidebar ikon saja di 1100–1359 (CSS); tooltip nama menu hanya dipasang saat itu supaya tidak mengulang label yang terlihat. */
function useRingkas() {
    const q = '(min-width: 1100px) and (max-width: 1359.98px)';
    const [cocok, setCocok] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
    useEffect(() => {
        const m = window.matchMedia(q);
        const ubah = () => setCocok(m.matches);
        ubah();
        m.addEventListener('change', ubah);
        return () => m.removeEventListener('change', ubah);
    }, [q]);
    return cocok;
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

/** Posisi sorotan = kotak menu aktif di dalam sidebar; diukur ulang saat sidebar berubah ukuran (lebar ↔ ikon). */
function useSorotan(sisi, aktif, ringkas) {
    const [kotak, setKotak] = useState(null);
    const [siap, setSiap] = useState(false);
    useLayoutEffect(() => {
        const el = sisi.current;
        if (!el) return;
        const ukur = () => {
            const t = el.querySelector(`.t-nav > [data-hal="${aktif}"]`);
            setKotak(t && t.offsetParent ? { x: t.offsetLeft, y: t.offsetTop, w: t.offsetWidth, h: t.offsetHeight } : null);
        };
        ukur();
        const ro = new ResizeObserver(ukur);
        ro.observe(el);
        return () => ro.disconnect();
    }, [sisi, aktif, ringkas]);
    // Posisi pertama langsung di tempat; transisi baru aktif sesudah frame pertama.
    useEffect(() => {
        if (!kotak || siap) return;
        const id = requestAnimationFrame(() => setSiap(true));
        return () => cancelAnimationFrame(id);
    }, [kotak, siap]);
    const gaya = kotak ? { width: kotak.w, height: kotak.h, transform: `translate(${kotak.x}px, ${kotak.y}px)` } : { opacity: 0 };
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

/** Kartu akun di dasar sidebar: nama, peran, dan tombol keluar (mengosongkan sesi, data contoh kembali seperti awal). */
function KartuAkun() {
    const p = usePage().props.aplikasi?.pemilik;
    if (!p) return null;
    return (
        <div className="t-akun">
            <span className="av a">{p.inisial}</span>
            <div>
                <b>{p.nama}</b>
                <small>{p.peran}</small>
            </div>
            <Link href={route('logout')} method="post" as="button" className="ib sm" aria-label="Keluar" data-tip="Keluar">
                <Ikon nama="log-out" />
            </Link>
        </div>
    );
}

/** Menu akun HP (Arc user-menu). "Keluar" mengakhiri sesi, jadi data contoh kembali seperti awal. */
function MenuAkun() {
    const { aplikasi } = usePage().props;
    const segera = useSegera();
    const p = aplikasi?.pemilik;
    if (!p) return null;

    // Di HP dock hanya memuat 5 layar; sisanya dibuka dari sini.
    const item = [
        ['store', 'Toko', 'toko.index'],
        ['package', 'Produk', 'produk.index'],
        ['receipt-text', 'Tagihan', 'tagihan.index'],
        ['truck', 'Kiriman berikutnya', 'rekomendasi.index'],
        ['history', 'Riwayat', 'riwayat.index'],
        ['settings', 'Pengaturan', 'pengaturan.edit'],
    ];

    return (
        <Menu>
            <MenuButton className="t-me" aria-label={`Akun ${p.nama}`}>
                <span className="av a">{p.inisial}</span>
            </MenuButton>
            <MenuItems anchor={{ to: 'bottom end', gap: 8, padding: 8 }} transition modal={false} className="pop takar">
                <div className="mhd">
                    <span className="av a">{p.inisial}</span>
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
                <MenuItem>
                    <Link href={route('logout')} method="post" as="button" className="mi">
                        <Ikon nama="log-out" />
                        Keluar
                    </Link>
                </MenuItem>
            </MenuItems>
        </Menu>
    );
}
