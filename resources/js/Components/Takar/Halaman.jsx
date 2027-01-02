import { Link, usePage } from '@inertiajs/react';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import Ikon from '@/Components/Takar/Ikon';

/** Kepala halaman (.ph): judul 32, satu kalimat penjelas, aksi di kanan. */
export function KepalaHalaman({ judul, children, aksi, atas }) {
    return (
        <div className="ph">
            <div className="min-w-0">
                {atas}
                <h1>{judul}</h1>
                {children && <p>{children}</p>}
            </div>
            {aksi && <div className="act">{aksi}</div>}
        </div>
    );
}

const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/** Kueri bulan yang dipilih (kosong bila bulan aktif) untuk dibawa tautan dan form halaman rekap. */
export function useKueriPeriode() {
    return usePage().props.pilihPeriode?.kueri ?? {};
}

/**
 * Pilihan bulan rekap (Laporan sisa, Persetujuan): tautan ke ?periode=, bulan aktif tanpa kueri.
 * Tidak tampil bila hanya ada satu bulan.
 */
export function PilihPeriode({ pilih, nama }) {
    if (!pilih || pilih.tersedia.length < 2) return null;
    const dipilih = pilih.kueri?.periode ?? pilih.aktif;
    return (
        <nav className="pp" aria-label="Pilih bulan">
            {pilih.tersedia.map((p) => {
                const [y, m] = p.split('-').map(Number);
                return (
                    <Link key={p} href={route(nama, p === pilih.aktif ? {} : { periode: p })} className={p === dipilih ? 'on' : undefined} aria-current={p === dipilih ? 'page' : undefined} preserveScroll>
                        {NAMA_BULAN[m - 1]}
                        {p === pilih.aktif ? <small>aktif</small> : y !== Number(pilih.aktif.slice(0, 4)) ? <small>{y}</small> : null}
                    </Link>
                );
            })}
        </nav>
    );
}

/**
 * Perpindahan Toko | Produk (data master). Bentuknya segmen, isinya tautan biasa:
 * kedua layar punya alamat sendiri sehingga bisa dibuka langsung dan tombol kembali tetap jalan.
 */
export function SegmenMaster({ aktif, jumlah }) {
    const item = [
        ['toko', 'Toko', 'toko.index'],
        ['produk', 'Produk', 'produk.index'],
    ];
    return (
        <nav className="seg nv" aria-label="Data master">
            {item.map(([k, label, r]) => (
                <Link key={k} href={route(r)} aria-current={k === aktif ? 'page' : undefined} preserveScroll>
                    {label}
                    {jumlah?.[k] != null && <span>{jumlah[k]}</span>}
                </Link>
            ))}
        </nav>
    );
}

/**
 * Persetujuan | Tagihan di HP dan tablet, tempat keduanya satu menu bawah. Di laptop tidak tampil: sidebar sudah memisahkannya.
 * Angkanya: yang menunggu disetujui atau dikirim, dan yang telat dibayar.
 */
export function SegmenTagihan({ aktif }) {
    const b = usePage().props.aplikasi?.badge ?? {};
    const item = [
        ['persetujuan', 'Perlu disetujui', 'persetujuan.index', (b.persetujuan ?? 0) + (b.kirim ?? 0), 'menunggu'],
        ['tagihan', 'Sudah dikirim', 'tagihan.index', b.tagihan ?? 0, 'telat'],
    ];
    return (
        <nav className="seg nv sg-tg" aria-label="Tahap tagihan">
            {item.map(([k, label, r, n, arti]) => (
                <Link key={k} href={route(r)} aria-current={k === aktif ? 'page' : undefined}>
                    {label}
                    {n > 0 && (
                        <span className={arti === 'telat' ? 'w' : undefined}>
                            {n}
                            <i className="sr-only"> {arti}</i>
                        </span>
                    )}
                </Link>
            ))}
        </nav>
    );
}

/**
 * Sorotan: satu hal yang paling penting di halaman ini (kiri, angka besar dan aksinya), lalu beberapa hal berikutnya (kanan).
 * Bukan deretan angka sama rata: tiap halaman menjawab pertanyaannya sendiri. Tanpa daftar, kartu utama selebar penuh.
 * visual: panel gambar di kanan kartu utama (Visual.jsx) yang menjelaskan angka besarnya.
 * rinci: pecahan angka besarnya, mengisi ruang di atas tombol. Tidak tampil di HP, karena di sana kartunya bersusun dan tidak ada ruang kosong.
 * Saat ruang menyempit, kartu daftar (yang kurang penting) yang menyempit dulu, kartu utama dijaga; baru lalu daftar turun ke bawah.
 * daftar: [{ kunci, ikon, nada: 'w' | 'a' | undefined, judul, ket, href | onClick }]
 */
export function Sorotan({ ikon, nada, label, nilai, ket, rinci, aksi, visual, judulDaftar, kepalaDaftar, daftar = [], className = '' }) {
    return (
        <section className={`sorot ${daftar.length ? '' : 'solo'} ${className}`} aria-label={label}>
            {/* Pembungkus grid: .sorot jadi container, jadi lebar kolom mengikuti ruang konten (sidebar lebar atau ciut), bukan layar. */}
            <div className="sorot-g">
                <div className={`card sorot-u ${visual ? 'has-v' : ''}`}>
                    <div className="sorot-t">
                        <p className={`sorot-l ${nada ?? ''}`}>
                            {ikon && <Ikon nama={ikon} />}
                            {label}
                        </p>
                        <p className="sorot-v">{nilai}</p>
                        {ket && <p className="sorot-k">{ket}</p>}
                        {rinci && <div className="sorot-r">{rinci}</div>}
                        {aksi && <div className="sorot-a">{aksi}</div>}
                    </div>
                    {visual && <div className="sorot-vis">{visual}</div>}
                </div>
                {daftar.length > 0 && (
                    <div className="card sorot-d">
                        {judulDaftar && <h2>{judulDaftar}</h2>}
                        {kepalaDaftar}
                        <ul>
                            {daftar.map((i) => (
                                <li key={i.kunci ?? i.judul}>
                                    <BarisSorotan {...i} />
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </section>
    );
}

function BarisSorotan({ ikon, nada, judul, ket, nilai, href, onClick }) {
    const isi = (
        <>
            <span className={`ic ${nada ?? ''}`} aria-hidden="true">
                <Ikon nama={ikon} />
            </span>
            <span className="min-w-0">
                <b>{judul}</b>
                {ket && <small>{ket}</small>}
            </span>
            {nilai && <span className="sorot-n">{nilai}</span>}
            {(href || onClick) && <Ikon nama="chevron-right" />}
        </>
    );
    if (href)
        return (
            <Link href={href} className="sorot-i">
                {isi}
            </Link>
        );
    if (onClick)
        return (
            <button type="button" className="sorot-i" onClick={onClick}>
                {isi}
            </button>
        );
    return <div className="sorot-i">{isi}</div>;
}

/** Kotak cari di atas tabel. Esc mengosongkan. */
export function KotakCari({ value, onChange, placeholder, label }) {
    return (
        <div className="srch">
            <Ikon nama="search" />
            <input
                type="search"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && value && (e.stopPropagation(), onChange(''))}
                placeholder={placeholder}
                aria-label={label ?? placeholder}
                autoComplete="off"
                spellCheck="false"
            />
            {value && (
                <button type="button" className="srch-x" onClick={() => onChange('')} aria-label="Kosongkan pencarian">
                    <Ikon nama="x" />
                </button>
            )}
        </div>
    );
}

/**
 * Keadaan kosong: ajakan bertindak, bukan suasana. Ikon, satu judul, satu kalimat, satu tombol.
 */
export function Kosong({ ikon, judul, children, aksi, kecil = false }) {
    return (
        <div className={`kos ${kecil ? 'sm' : ''}`}>
            <span className="kos-i" aria-hidden="true">
                <Ikon nama={ikon} />
            </span>
            <div>
                <b>{judul}</b>
                {children && <p>{children}</p>}
            </div>
            {aksi && <div className="kos-a">{aksi}</div>}
        </div>
    );
}

/** Menu ••• di ujung baris tabel. Klik di menu tidak ikut membuka baris. */
export function MenuBaris({ label, item }) {
    return (
        <Menu>
            <MenuButton className="ib sm rd gh" aria-label={label} data-tip="Pilihan lain" onClick={(e) => e.stopPropagation()}>
                <Ikon nama="ellipsis" />
            </MenuButton>
            <MenuItems anchor={{ to: 'bottom end', gap: 6, padding: 8 }} transition modal={false} className="pop takar" onClick={(e) => e.stopPropagation()}>
                {item.filter(Boolean).map((it) => (
                    <MenuItem key={it.label}>
                        <button type="button" className={`mi ${it.warn ? 'warn' : ''}`} onClick={it.onClick}>
                            <Ikon nama={it.ikon} />
                            {it.label}
                        </button>
                    </MenuItem>
                ))}
            </MenuItems>
        </Menu>
    );
}

/** Belum ada toko atau produk: tunjukkan apa yang perlu disiapkan, bukan tabel kosong. */
export function Persiapan({ siap }) {
    const langkah = [
        {
            ok: siap.toko > 0,
            ikon: 'store',
            judul: 'Tambah toko',
            isi: siap.toko > 0 ? `${siap.toko} toko siap dititipi` : 'Warung, kantin, atau koperasi yang dititipi',
            href: route('toko.index', { baru: 1 }),
        },
        {
            ok: siap.produk > 0,
            ikon: 'package',
            judul: 'Tambah produk',
            isi: siap.produk > 0 ? `${siap.produk} produk siap dikirim` : 'Nama, harga setor, dan masa simpan',
            href: route('produk.index', { baru: 1 }),
        },
    ];
    return (
        <section className="card prep" aria-label="Persiapan sebelum mencatat kiriman">
            <div className="ch">
                <div>
                    <h2>Sebelum mencatat kiriman</h2>
                </div>
            </div>
            <ol className="prep-l">
                {langkah.map((l) => (
                    <li key={l.judul} className={l.ok ? 'ok' : ''}>
                        <span className="prep-i" aria-hidden="true">
                            <Ikon nama={l.ok ? 'check' : l.ikon} />
                        </span>
                        <div>
                            <b>{l.judul}</b>
                            <small>{l.isi}</small>
                        </div>
                        {!l.ok && (
                            <Link href={l.href} className="btn w sm">
                                {l.judul}
                            </Link>
                        )}
                    </li>
                ))}
            </ol>
        </section>
    );
}
