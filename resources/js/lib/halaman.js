/**
 * Daftar layar. `route` diisi saat layarnya sudah dibangun;
 * selama kosong, tombol menampilkan pesan "belum tersedia" (tidak ada tombol mati).
 * `grup` = kelompok di sidebar desktop (kerja, data, lain). `hp` = tampil di dock bawah HP (teks = label pendeknya); layar lain
 * di HP dibuka dari menu akun atau palet.
 */
export const HALAMAN = [
    { key: 'beranda', label: 'Beranda', ikon: 'layout-grid', route: 'dashboard', grup: 'kerja', hp: true },
    { key: 'laporan', label: 'Laporan sisa', ikon: 'scan-line', route: 'laporan.index', badge: 'laporan', merah: true, grup: 'kerja', hp: 'Laporan' },
    { key: 'agen', label: 'Agen', route: 'agen.index', grup: 'kerja', hp: true },
    { key: 'persetujuan', label: 'Persetujuan', ikon: 'stamp', route: 'persetujuan.index', badge: 'persetujuan', grup: 'kerja', hp: 'Setujui' },
    { key: 'tagihan', label: 'Tagihan', ikon: 'receipt-text', route: 'tagihan.index', badge: 'tagihan', merah: true, grup: 'kerja', hp: 'Tagihan' },
    { key: 'kiriman', label: 'Kiriman', ikon: 'motorbike', route: 'kiriman.index', grup: 'kerja', hp: true },
    { key: 'toko', label: 'Toko', ikon: 'store', route: 'toko.index', grup: 'data' },
    { key: 'produk', label: 'Produk', ikon: 'package', route: 'produk.index', grup: 'data' },
    { key: 'rekomendasi', label: 'Kiriman berikutnya', ikon: 'truck', route: 'rekomendasi.index', grup: 'kerja' },
    { key: 'riwayat', label: 'Riwayat', ikon: 'history', route: 'riwayat.index', grup: 'lain' },
    { key: 'pengaturan', label: 'Pengaturan', ikon: 'settings', route: 'pengaturan.edit', grup: 'lain' },
    // Tanpa grup: tidak di sidebar, dibuka dari menu akun.
    { key: 'akun', label: 'Akun', ikon: 'user-round', route: 'akun.edit' },
];

export const HALAMAN_HP = HALAMAN.filter((h) => h.hp);

/** Kelompok sidebar. Kelompok pertama tanpa judul: menu kerja harian tidak perlu label. */
export const GRUP_SIDEBAR = [
    ['kerja', null],
    ['data', 'Data'],
    ['lain', 'Lainnya'],
].map(([kunci, judul]) => ({ kunci, judul, halaman: HALAMAN.filter((h) => h.grup === kunci) }));

export const namaHalaman = (key) => {
    const h = HALAMAN.find((x) => x.key === key);
    return h ? (h.judul ?? h.label) : key;
};
