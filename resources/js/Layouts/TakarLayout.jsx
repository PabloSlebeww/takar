import { Head, Link, router, usePage } from '@inertiajs/react';
import { Menu, MenuButton, MenuItem, MenuItems, Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { useEffect, useState } from 'react';
import AgentMascot, { TakarLogo } from '@/Components/Takar/AgentMascot';
import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import { ToastProvider, TooltipLayer, useSegera, useToast } from '@/Components/Takar/Feedback';
import CommandPalette from '@/Components/Takar/CommandPalette';
import { HALAMAN_NAV, namaHalaman } from '@/lib/halaman';

export default function TakarLayout(props) {
    return (
        <ToastProvider>
            <Kerangka {...props} />
            <TooltipLayer />
        </ToastProvider>
    );
}

function Kerangka({ halaman, judul, children }) {
    const { aplikasi } = usePage().props;
    const [cariBuka, setCariBuka] = useState(false);
    const [dibaca, setDibaca] = useState(false);
    const segera = useSegera();
    const badge = aplikasi?.badge ?? {};
    usePesanFlash();

    return (
        <div className="t-body takar">
            <Head title={judul} />
            <div className="t-app">
                {/* Desktop ≥ 1100: merek, navigasi pil, tanggal, cari, notifikasi, akun */}
                <header className="t-top">
                    <div className="t-brand">
                        <TakarLogo />
                        <div>
                            <b>Takar</b>
                            <small>{aplikasi?.pemilik.usaha}</small>
                        </div>
                    </div>
                    <nav className="t-nav" aria-label="Menu utama">
                        {HALAMAN_NAV.map((h) => (
                            <NavItem key={h.key} h={h} aktif={h.key === halaman} segera={segera}>
                                {h.label}
                                {h.badge && badge[h.badge] > 0 && (
                                    <span className={`bd ${h.merah ? 'w' : ''}`} aria-label={`${badge[h.badge]} perlu dilihat`}>
                                        {badge[h.badge]}
                                    </span>
                                )}
                            </NavItem>
                        ))}
                    </nav>
                    <div className="r">
                        {aplikasi && (
                            <div className="t-date">
                                <b>{aplikasi.hariIni.tanggal}</b>
                                {aplikasi.hariIni.hari}, {aplikasi.hariIni.bulan}
                            </div>
                        )}
                        <TombolCari onClick={() => setCariBuka(true)} />
                        <Notifikasi dibaca={dibaca} setDibaca={setDibaca} />
                        <MenuAkun lengkap />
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

            <nav className="t-bnav" aria-label="Menu utama HP">
                {HALAMAN_NAV.filter((h) => h.hp).map((h) =>
                    h.key === 'agen' ? (
                        <NavItem key={h.key} h={h} aktif={h.key === halaman} segera={segera} aria-label="Agen" data-tip="Agen">
                            <AgentMascot size={42} />
                        </NavItem>
                    ) : (
                        <NavItem key={h.key} h={h} aktif={h.key === halaman} segera={segera} aria-label={namaHalaman(h.key)} data-tip={namaHalaman(h.key)}>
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

/** Pesan dari server sesudah simpan/ubah/arsip (session flash) tampil sebagai toast. */
function usePesanFlash() {
    const { flash } = usePage().props;
    const { tampilkan } = useToast();
    useEffect(() => {
        if (flash?.toast) tampilkan(flash.toast);
    }, [flash, tampilkan]);
}

function NavItem({ h, aktif, segera, className, children, ...rest }) {
    if (h.route) {
        return (
            <Link href={route(h.route)} aria-current={aktif ? 'page' : undefined} className={className} {...rest}>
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
            <PopoverButton
                className={`ib bell ${baru ? 'dot' : ''}`}
                aria-label={baru ? `Notifikasi, ${baru} baru` : 'Notifikasi'}
                data-tip="Notifikasi"
            >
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

/** Menu akun (Arc user-menu). "Keluar" mengakhiri sesi, jadi data contoh kembali seperti awal. */
function MenuAkun({ lengkap = false }) {
    const { aplikasi } = usePage().props;
    const segera = useSegera();
    const p = aplikasi?.pemilik;
    if (!p) return null;

    // Data master (Toko, Produk) dibuka dari sini karena jarang diubah; tidak memakan tempat di navigasi utama.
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
                {lengkap && (
                    <>
                        <div>
                            <b>{p.nama}</b>
                            <small>{p.peran}</small>
                        </div>
                        <Ikon nama="chevron-down" size={16} color="#737882" />
                    </>
                )}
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
