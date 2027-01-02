/**
 * Susunan pesan tagihan. Pemilik hanya menulis Pembuka dan Penutup; sapaan, rincian, total, jatuh tempo, dan tautan nota
 * selalu ada dan terisi otomatis untuk tiap toko. Yang disimpan tetap satu templat (lihat Gudang::PESAN_BAWAAN dan Ringkasan::pesanTagihan).
 */
const SAPAAN = 'Halo {pemilik},';
const DATA = 'Tagihan titipan {toko}, {periode}\n{rincian}\nTotal {total}, mohon dibayar paling lambat {jatuh_tempo}.\nLihat nota: {tautan_nota}';
const TANDA = '{usaha}';

export const GAYA = [
    { kunci: 'sopan', label: 'Sopan', pembuka: 'Berikut tagihan titipan kami. Mohon dicek terlebih dahulu, ya.', penutup: 'Terima kasih atas kerja samanya.' },
    { kunci: 'santai', label: 'Santai', pembuka: 'Ini tagihan titipannya, ya. Kalau ada yang tidak cocok, kabari saja.', penutup: 'Terima kasih, semoga laris terus!' },
    { kunci: 'singkat', label: 'Singkat', pembuka: '', penutup: 'Terima kasih.' },
];

/** Kurung kurawal dipakai untuk isian otomatis, jadi tidak boleh ikut dari tulisan pemilik. */
export const bersihkan = (s) => s.replace(/[{}]/g, '');

export function susunPesan({ pembuka, penutup }) {
    const awal = [SAPAAN, bersihkan(pembuka).trim()].filter(Boolean).join('\n');
    const akhir = [bersihkan(penutup).trim(), TANDA].filter(Boolean).join('\n');
    return `${awal}\n\n${DATA}\n\n${akhir}`;
}

/** Kebalikan susunPesan. null = pesan ditulis bebas dengan cara lama. */
export function bacaPesan(templat) {
    const [awal, akhir, lebih] = templat.split(`\n\n${DATA}\n\n`);
    if (akhir === undefined || lebih !== undefined || !awal.startsWith(SAPAAN) || !akhir.endsWith(TANDA)) return null;
    const isi = { pembuka: awal.slice(SAPAAN.length).trim(), penutup: akhir.slice(0, -TANDA.length).trim() };
    return susunPesan(isi) === templat ? isi : null;
}

export const gayaDari = (isi) => GAYA.find((g) => g.pembuka === isi.pembuka.trim() && g.penutup === isi.penutup.trim())?.kunci ?? 'sendiri';

const NAMA_ISIAN = { pemilik: 'nama pemilik toko', toko: 'nama toko', periode: 'bulan', usaha: 'nama usaha', rincian: 'rincian produk', total: 'total bayar', jatuh_tempo: 'jatuh tempo', tautan_nota: 'tautan nota' };

/** Templat untuk dibaca orang, misalnya di Riwayat: {total} menjadi [total bayar]. */
export const bacaIsian = (s) => String(s).replace(/\{([a-z_]+)\}/g, (utuh, k) => (NAMA_ISIAN[k] ? `[${NAMA_ISIAN[k]}]` : utuh));
