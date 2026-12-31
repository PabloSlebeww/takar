import { Combobox, ComboboxButton, ComboboxInput, ComboboxOption, ComboboxOptions, Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { forwardRef, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import { BULAN, bacaLokasi, koordinat, ribuan, tanggalPanjang, tautanLokasi } from '@/lib/format';
import { PESAN_GAGAL } from '@/lib/kirim';

/**
 * Kolom isian: label di atas, petunjuk atau galat di bawah (galat menggantikan petunjuk, di dekat sebabnya).
 * `children` menerima fungsi ({ id, describedBy, invalid }) supaya kontrolnya terhubung ke label dan pesannya.
 */
export function Kolom({ label, opsional, petunjuk, galat, children, className = '', aksi }) {
    const id = useId();
    const pesanId = `${id}-p`;
    const ada = galat || petunjuk;
    return (
        <div className={`fl ${galat ? 'err' : ''} ${className}`}>
            <div className="fl-h">
                <label htmlFor={id}>
                    {label}
                    {opsional && <span className="fl-o">Opsional</span>}
                </label>
                {aksi}
            </div>
            {children({ id, 'aria-describedby': ada ? pesanId : undefined, 'aria-invalid': galat ? true : undefined })}
            {galat ? (
                <p className="fe" id={pesanId} role="alert">
                    <Ikon nama="circle-alert" />
                    {galat}
                </p>
            ) : (
                petunjuk && (
                    <p className="fh" id={pesanId}>
                        {petunjuk}
                    </p>
                )
            )}
        </div>
    );
}

/** Kotak isian teks dengan awalan/akhiran opsional (Rp, hari, +62). */
export const Masukan = forwardRef(function Masukan({ awal, akhir, className = '', ...props }, ref) {
    return (
        <div className={`in ${className}`}>
            {awal && <span className="in-a">{awal}</span>}
            <input ref={ref} autoComplete="off" {...props} />
            {akhir && <span className="in-z">{akhir}</span>}
        </div>
    );
});

/** Lokasi toko (opsional): tautan Google Maps atau koordinat. Dipakai di orientasi dan form toko. */
export function KolomLokasi({ value, onChange, galat }) {
    const lokasi = bacaLokasi(value);
    const tautan = tautanLokasi(lokasi);
    return (
        <Kolom
            label="Lokasi Google Maps"
            opsional
            galat={galat}
            petunjuk={
                tautan ? (
                    <span className="wa-ok">
                        <Ikon nama="map-pin" />
                        {lokasi.tautanMaps ? 'Tautan bisa dibuka kurir.' : `Terbaca ${koordinat(lokasi.lat, lokasi.lng)}.`}{' '}
                        <a href={tautan} target="_blank" rel="noreferrer" className="lnk">
                            Lihat di peta
                        </a>
                    </span>
                ) : (
                    'Di Google Maps, buka tokonya, ketuk Bagikan, salin tautannya, lalu tempel di sini.'
                )
            }
        >
            {(a) => (
                <Masukan
                    {...a}
                    awal={<Ikon nama="map-pin" />}
                    value={value}
                    onChange={(x) => onChange(x.target.value)}
                    placeholder="https://maps.app.goo.gl/…"
                />
            )}
        </Kolom>
    );
}

/**
 * Angka rupiah: tampil "12.000", tersimpan sebagai bilangan bulat (atau '' saat kosong).
 * Posisi kursor dijaga saat titik ribuan bertambah atau berkurang, jadi mengetik di tengah angka tetap wajar.
 */
export function MasukanUang({ value, onChange, ...props }) {
    const ref = useRef(null);
    const kursor = useRef(null);

    useLayoutEffect(() => {
        const el = ref.current;
        if (kursor.current == null || !el || document.activeElement !== el) return;
        // Taruh kursor sesudah angka ke-n yang sama seperti sebelum diformat.
        let n = kursor.current;
        let i = 0;
        while (i < el.value.length && n > 0) {
            if (/\d/.test(el.value[i])) n--;
            i++;
        }
        el.setSelectionRange(i, i);
        kursor.current = null;
    }, [value]);

    return (
        <Masukan
            ref={ref}
            awal="Rp"
            inputMode="numeric"
            value={value === '' || value == null ? '' : ribuan(value)}
            onChange={(e) => {
                const el = e.target;
                kursor.current = el.value.slice(0, el.selectionStart ?? el.value.length).replace(/\D/g, '').length;
                const a = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 9);
                onChange(a === '' ? '' : Number(a));
            }}
            {...props}
        />
    );
}

/** Bilangan bulat dengan satuan di akhir ("hari"). */
export function MasukanAngka({ value, onChange, maks = 9999, ...props }) {
    return (
        <Masukan
            inputMode="numeric"
            value={value ?? ''}
            onChange={(e) => {
                const a = e.target.value.replace(/\D/g, '').slice(0, String(maks).length);
                onChange(a === '' ? '' : Number(a));
            }}
            {...props}
        />
    );
}

/**
 * Stepper: − angka +. Angka bisa diketik langsung; ↑ ↓ menambah/mengurangi 1, Shift = 10.
 */
/** kosong: belum pernah diisi. Kotak tampil kosong (bukan 0) supaya "0 = habis" bisa diketik dan terbedakan dari belum diisi. */
export function Stepper({ value, onChange, min = 0, max = 9999, label, kecil = false, peringatan = false, disabled = false, kosong }) {
    const ubah = (n) => onChange(Math.max(min, Math.min(max, n)));
    return (
        <div className={`stp ${kecil ? 'sm' : ''} ${peringatan ? 'warn' : ''} ${value > 0 || kosong === false ? 'isi' : ''}`}>
            <button type="button" onClick={() => ubah(value - 1)} disabled={disabled || value <= min} aria-label={`Kurangi ${label}`} tabIndex={-1}>
                <Ikon nama="minus" />
            </button>
            <input
                inputMode="numeric"
                aria-label={label}
                value={kosong ? '' : value}
                placeholder={kosong ? 'isi' : undefined}
                disabled={disabled}
                onFocus={(e) => e.target.select()}
                onChange={(e) => {
                    const a = e.target.value.replace(/\D/g, '');
                    ubah(a === '' ? 0 : Number(a));
                }}
                onKeyDown={(e) => {
                    const arah = { ArrowUp: 1, ArrowDown: -1 }[e.key];
                    if (!arah) return;
                    e.preventDefault();
                    ubah(value + arah * (e.shiftKey ? 10 : 1));
                }}
            />
            <button type="button" onClick={() => ubah(value + 1)} disabled={disabled || value >= max} aria-label={`Tambah ${label}`} tabIndex={-1}>
                <Ikon nama="plus" />
            </button>
        </div>
    );
}

/** Saklar. */
export function Saklar({ nyala, onChange, label, id }) {
    return (
        <button type="button" role="switch" id={id} aria-checked={nyala} aria-label={label} className="sw" onClick={() => onChange(!nyala)}>
            <i />
        </button>
    );
}

/** Kotak galat simpan: di atas tombol simpan, isian tetap utuh. */
export function GagalSimpan({ jenis, onCobaLagi }) {
    if (!jenis) return null;
    const [judul, isi] = PESAN_GAGAL[jenis] ?? PESAN_GAGAL.jaringan;
    return (
        <div className="alert" role="alert">
            <Ikon nama="wifi-off" />
            <div>
                <b>{judul}</b>
                {isi}
            </div>
            {onCobaLagi && (
                <button type="submit" className="btn w sm" onClick={onCobaLagi}>
                    <Ikon nama="rotate-ccw" />
                    Coba lagi
                </button>
            )}
        </div>
    );
}

/**
 * Pilih toko (BeUI combobox, bukan <select>): ketik nama atau area. Nama yang cocok tampil lebih dulu.
 */
export function PilihToko({ toko, value, onChange, id, ...aria }) {
    const [cari, setCari] = useState('');
    const terpilih = toko.find((t) => t.id === value) ?? null;
    const hasil = useMemo(() => {
        const q = cari.trim().toLowerCase();
        if (!q) return toko;
        const nama = toko.filter((t) => t.nama.toLowerCase().includes(q));
        const area = toko.filter((t) => !nama.includes(t) && t.area.toLowerCase().includes(q));
        return [...nama, ...area];
    }, [cari, toko]);

    return (
        <Combobox value={terpilih} onChange={(t) => t && onChange(t.id)} onClose={() => setCari('')} by="id" immediate>
            <div className={`cbx ${terpilih ? 'on' : ''}`}>
                {terpilih ? <AvatarToko /> : <Ikon nama="search" />}
                <ComboboxInput
                    id={id}
                    {...aria}
                    placeholder="Cari nama toko atau area"
                    displayValue={(t) => t?.nama ?? ''}
                    onChange={(e) => setCari(e.target.value)}
                    autoComplete="off"
                    spellCheck="false"
                />
                {terpilih && <span className="cbx-a">{terpilih.area}</span>}
                <ComboboxButton className="cbx-b" aria-label="Tampilkan semua toko">
                    <Ikon nama="chevrons-up-down" />
                </ComboboxButton>
            </div>
            <ComboboxOptions anchor={{ to: 'bottom start', gap: 6, padding: 8 }} transition className="pop takar cbo" modal={false}>
                {hasil.length === 0 && <p className="cemp">Tidak ada toko “{cari}”. Coba nama area.</p>}
                {hasil.map((t) => (
                    <ComboboxOption key={t.id} value={t} className="mi cbi">
                        <AvatarToko />
                        <div className="min-w-0 flex-1">
                            <b>{t.nama}</b>
                            <small>{t.area}</small>
                        </div>
                        <Ikon nama="check" className="cbi-c" />
                    </ComboboxOption>
                ))}
            </ComboboxOptions>
        </Combobox>
    );
}

const isoDari = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/**
 * Pilih tanggal: tombol berisi tanggal lengkap, kalender bulanan di popover.
 * ← → ↑ ↓ berpindah hari, PageUp/PageDown berpindah bulan, Enter memilih.
 */
export function PilihTanggal({ value, onChange, hariIni, id, ...aria }) {
    return (
        <Popover className="relative">
            <PopoverButton id={id} {...aria} className="msel dt">
                <Ikon nama="calendar-days" />
                <span>{value ? tanggalPanjang(value) : 'Pilih tanggal'}</span>
                {value === hariIni && <span className="pl gr">Hari ini</span>}
            </PopoverButton>
            <PopoverPanel anchor={{ to: 'bottom start', gap: 6, padding: 8 }} transition className="pop takar kal" focus>
                {({ close }) => <Kalender value={value} hariIni={hariIni} onPilih={(v) => (onChange(v), close())} />}
            </PopoverPanel>
        </Popover>
    );
}

function Kalender({ value, hariIni, onPilih }) {
    const awal = value || hariIni;
    const [y0, m0] = awal.split('-').map(Number);
    const [lihat, setLihat] = useState({ y: y0, m: m0 - 1 });
    const [fokus, setFokus] = useState(awal);
    const grid = useRef(null);

    const hari = useMemo(() => {
        const pertama = new Date(Date.UTC(lihat.y, lihat.m, 1)).getUTCDay();
        const geser = (pertama + 6) % 7; // minggu dimulai Senin
        const jumlah = new Date(Date.UTC(lihat.y, lihat.m + 1, 0)).getUTCDate();
        return [...Array(geser).fill(null), ...Array.from({ length: jumlah }, (_, i) => isoDari(lihat.y, lihat.m, i + 1))];
    }, [lihat]);

    useEffect(() => {
        grid.current?.querySelector(`[data-d="${fokus}"]`)?.focus();
    }, [fokus]);

    const geserHari = (iso, n) => {
        const [y, m, d] = iso.split('-').map(Number);
        const t = new Date(Date.UTC(y, m - 1, d + n));
        return isoDari(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
    };
    const pindahBulan = (n) => {
        const t = new Date(Date.UTC(lihat.y, lihat.m + n, 1));
        setLihat({ y: t.getUTCFullYear(), m: t.getUTCMonth() });
    };
    const keHari = (iso) => {
        const [y, m] = iso.split('-').map(Number);
        setLihat({ y, m: m - 1 });
        setFokus(iso);
    };

    const onKey = (e) => {
        const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, PageUp: -30, PageDown: 30 }[e.key];
        if (n === undefined) return;
        e.preventDefault();
        keHari(geserHari(fokus, n));
    };

    const besok = geserHari(hariIni, 1);

    return (
        <div className="kal-in">
            <div className="kal-h">
                <button type="button" className="ib sm rd" onClick={() => pindahBulan(-1)} aria-label="Bulan sebelumnya">
                    <Ikon nama="chevron-left" />
                </button>
                <b aria-live="polite">
                    {BULAN[lihat.m]} {lihat.y}
                </b>
                <button type="button" className="ib sm rd" onClick={() => pindahBulan(1)} aria-label="Bulan berikutnya">
                    <Ikon nama="chevron-right" />
                </button>
            </div>
            <div className="kal-g" role="grid" aria-label={`${BULAN[lihat.m]} ${lihat.y}`} ref={grid} onKeyDown={onKey}>
                {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((h) => (
                    <span key={h} className="kal-w" aria-hidden="true">
                        {h}
                    </span>
                ))}
                {hari.map((iso, i) =>
                    iso ? (
                        <button
                            key={iso}
                            type="button"
                            data-d={iso}
                            tabIndex={iso === fokus ? 0 : -1}
                            aria-pressed={iso === value}
                            aria-label={tanggalPanjang(iso)}
                            className={`kal-d ${iso === hariIni ? 'now' : ''}`}
                            onClick={() => onPilih(iso)}
                        >
                            {Number(iso.slice(8))}
                        </button>
                    ) : (
                        <span key={`k${i}`} />
                    ),
                )}
            </div>
            <div className="kal-f">
                <button type="button" className="btn w sm" onClick={() => onPilih(hariIni)}>
                    Hari ini
                </button>
                <button type="button" className="btn gh sm" onClick={() => onPilih(besok)}>
                    Besok
                </button>
            </div>
        </div>
    );
}
