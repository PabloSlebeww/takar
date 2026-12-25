import { Link } from '@inertiajs/react';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import Ikon from '@/Components/Takar/Ikon';

/** Kepala halaman (§6, .ph): judul 32, satu kalimat penjelas, aksi di kanan. */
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

/** Angka utama di kepala (§6.3): ikon bulat, angka 24, keterangan kecil. */
export function Statistik({ item }) {
    return (
        <dl className="pst">
            {item.map((s) => (
                <div key={s.label} className="hs">
                    <span className={`ic ${s.warn ? 'w' : ''}`} aria-hidden="true">
                        <Ikon nama={s.ikon} />
                    </span>
                    <div>
                        <dt className="sr-only">{s.label}</dt>
                        <dd>
                            <b>
                                {s.nilaiHp ? (
                                    <>
                                        <span className="v-pj">{s.nilai}</span>
                                        <span className="v-hp">{s.nilaiHp}</span>
                                    </>
                                ) : (
                                    s.nilai
                                )}
                                {s.satuan && <span className="u">{s.satuan}</span>}
                            </b>
                            <small>{s.ket}</small>
                        </dd>
                    </div>
                </div>
            ))}
        </dl>
    );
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
 * Keadaan kosong (§4.12): ajakan bertindak, bukan suasana. Ikon, satu judul, satu kalimat, satu tombol.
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
        { ok: siap.toko > 0, ikon: 'store', judul: 'Tambah toko', isi: siap.toko > 0 ? `${siap.toko} toko siap dititipi` : 'Warung, kantin, atau koperasi yang dititipi', href: route('toko.index', { baru: 1 }) },
        { ok: siap.produk > 0, ikon: 'package', judul: 'Tambah produk', isi: siap.produk > 0 ? `${siap.produk} produk siap dikirim` : 'Nama, harga setor, dan masa simpan', href: route('produk.index', { baru: 1 }) },
    ];
    return (
        <section className="card prep" aria-label="Persiapan sebelum mencatat kiriman">
            <div className="ch">
                <div>
                    <h2>Sebelum mencatat kiriman</h2>
                    <small>Kiriman butuh toko tujuan dan produk yang dibawa.</small>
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
