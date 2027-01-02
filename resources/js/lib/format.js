// Format angka: uang tanpa desimal, sumbu grafik "1,2 jt" / "750 rb".
import { usePage } from '@inertiajs/react';

export const rupiah = (n) => 'Rp\u00a0' + Math.round(n).toLocaleString('id-ID');

export const ribuan = (n) => Math.round(n).toLocaleString('id-ID');

export function singkat(n) {
    if (n >= 1e6) {
        const v = n / 1e6;
        return (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',')) + ' jt';
    }
    if (n >= 1e3) return Math.round(n / 1e3) + ' rb';
    return String(Math.round(n));
}

/**
 * Skala sumbu yang bulat: 4 langkah dengan kelipatan 1, 2, 2,5, 4, atau 5 × 10^k,
 * cukup tinggi untuk nilai tertinggi ditambah ruang 8% untuk pil persen.
 */
export function skalaBulat(maks, langkah = 4) {
    const target = (maks * 1.08) / langkah;
    const pangkat = 10 ** Math.floor(Math.log10(target || 1));
    const kelipatan = [1, 2, 2.5, 4, 5, 10].find((k) => k * pangkat >= target);
    return kelipatan * pangkat * langkah;
}

export function sapaan(jam) {
    if (jam < 11) return 'Selamat pagi';
    if (jam < 15) return 'Selamat siang';
    if (jam < 18) return 'Selamat sore';
    return 'Selamat malam';
}

export const geraknyaDikurangi = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// ─── Tanggal (zona Asia/Jakarta; tanggal dari server berbentuk YYYY-MM-DD) ───
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const pecah = (iso) => iso.split('-').map(Number);

/** "1 Des" */
export function tanggalPendek(iso) {
    const [, b, t] = pecah(iso);
    return `${t} ${BULAN[b - 1].slice(0, 3)}`;
}

/** "1 Des 2026" atau "1 Des" bila tahunnya sama dengan `tahunIni` */
export function tanggalSedang(iso, tahunIni) {
    const [y] = pecah(iso);
    return y === tahunIni ? tanggalPendek(iso) : `${tanggalPendek(iso)} ${y}`;
}

/** "Selasa, 1 Desember 2026" */
export function tanggalPanjang(iso) {
    const [y, b, t] = pecah(iso);
    const hari = HARI[new Date(Date.UTC(y, b - 1, t)).getUTCDay()];
    return `${hari}, ${t} ${BULAN[b - 1]} ${y}`;
}

/** "2026-12" → "Desember 2026" */
export function bulanTahun(periode) {
    const [y, b] = pecah(periode);
    return `${BULAN[b - 1]} ${y}`;
}

// ─── Nomor WhatsApp: disimpan 62…, ditampilkan seperti orang menulisnya ───
/** "62812000001" → "0812-0000-01" (dikelompokkan 4-4-sisa) */
export function nomorWa(n) {
    if (!n) return '';
    const lokal = String(n).replace(/^62/, '0');
    return lokal.replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3');
}

/** Sama dengan App\Support\NomorWa::rapikan */
export function rapikanWa(teks) {
    const a = String(teks ?? '').replace(/\D+/g, '');
    if (a.startsWith('62')) return a;
    if (a.startsWith('0')) return '62' + a.slice(1);
    if (a.startsWith('8')) return '62' + a;
    return a;
}

export const waValid = (n) => /^62[1-9]\d{7,12}$/.test(n);

/**
 * Baca titik lokasi dari tautan Google Maps atau teks "lat, lng".
 * @returns {{lat:number,lng:number}|null}
 */
export function bacaKoordinat(teks) {
    const t = String(teks ?? '').trim().replace(/%2C/gi, ',');
    if (!t) return null;
    // !3d…!4d… adalah titik tempatnya, sedangkan @… hanya pusat layar peta, jadi dibaca paling akhir.
    const pola = [
        /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
        /[?&](?:q|query|ll)=(-?\d+\.\d+),[\s+]*(-?\d+\.\d+)/,
        /\/maps\/(?:search|place)\/(-?\d+\.\d+),[\s+]*(-?\d+\.\d+)/,
        /@(-?\d+\.\d+),(-?\d+\.\d+)/,
        /^(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)$/,
    ];
    for (const p of pola) {
        const m = t.match(p);
        if (m) {
            const lat = Number(m[1].replace(',', '.'));
            const lng = Number(m[2].replace(',', '.'));
            if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
        }
    }
    return null;
}

const TAUTAN_MAPS = /(?:https?:\/\/)?((?:maps\.app\.goo\.gl\/|goo\.gl\/maps\/|maps\.google\.(?:com|co\.id)[/?]|(?:www\.)?google\.(?:com|co\.id)\/maps[/?])\S+)/i;

/**
 * Isian lokasi toko: koordinat bila terbaca, atau tautan Google Maps apa adanya. Tautan dari tombol Bagikan di HP
 * (maps.app.goo.gl) tidak memuat koordinat, tetapi tetap bisa dibuka kurir.
 * @returns {{lat:number|null,lng:number|null,tautanMaps:string|null}|null} null = tidak terbaca
 */
export function bacaLokasi(teks) {
    const kosong = { lat: null, lng: null, tautanMaps: null };
    if (!String(teks ?? '').trim()) return kosong;
    const titik = bacaKoordinat(teks);
    if (titik) return { ...kosong, ...titik };
    const m = String(teks).match(TAUTAN_MAPS);
    return m ? { ...kosong, tautanMaps: `https://${m[1]}` } : null;
}

export const GALAT_LOKASI = 'Lokasi tidak terbaca. Tempel tautan dari Google Maps, tulis seperti -6.89, 107.61, atau kosongkan.';

/** Tautan untuk membuka lokasi toko di Google Maps; null bila lokasinya belum diisi. */
export const tautanLokasi = (t) =>
    t?.lat != null && t?.lng != null ? `https://www.google.com/maps?q=${t.lat},${t.lng}` : (t?.tautanMaps ?? null);

/** Koordinat ditulis seperti di Google Maps (titik desimal): "-6.8862, 107.6135" */
export const koordinat = (lat, lng) => `${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)}`;

/** Panggilan untuk pemilik (Ibu, Bapak, atau nama depannya) dari prop bersama `sapaan`. */
export const panggil = (sapaan) => sapaan?.panggil ?? 'Ibu';

/** Panggilan pemilik untuk teks komponen: `${usePanggil()} memutuskan`. */
export function usePanggil() {
    return panggil(usePage().props.sapaan);
}

/** Pilihan sapaan di Pengaturan (nilai kolom pengaturan_usaha.sapaan). */
export const PILIHAN_SAPAAN = [
    { value: 'ibu', label: 'Ibu' },
    { value: 'bapak', label: 'Bapak' },
    { value: 'nama', label: 'Nama saya' },
];

/**
 * Tautan wa.me untuk komponen. Akun demo = tanpa nomor (pemilik memilih sendiri penerimanya), supaya nomor
 * toko contoh tidak pernah dihubungi; sama dengan Ringkasan::wa di server.
 */
export function useTautanWa() {
    const demo = !!usePage().props.auth?.user?.is_demo;
    return (nomor, teks) => `https://wa.me/${demo ? '' : nomor}${teks ? `?text=${encodeURIComponent(teks)}` : ''}`;
}
