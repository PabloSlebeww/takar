/**
 * Daftar layar. `route` diisi saat layarnya sudah dibangun;
 * selama kosong, tombol menampilkan pesan "belum tersedia" (tidak ada tombol mati).
 * `grup` = kelompok di sidebar desktop (kerja, data, lain). `hp` = tampil di menu bawah HP (teks = label pendeknya). Di HP, Persetujuan
 * dibuka lewat tab di Tagihan dan layar lain lewat menu Lainnya; `induk` = menu bawah yang menyala saat layar itu terbuka.
 */
export const HALAMAN = [
    { key: 'beranda', label: 'Beranda', ikon: 'layout-grid', route: 'dashboard', grup: 'kerja', hp: true },
    { key: 'laporan', label: 'Laporan sisa', ikon: 'scan-line', route: 'laporan.index', badge: 'laporan', merah: true, grup: 'kerja', hp: 'Laporan' },
    { key: 'agen', label: 'Agen', route: 'agen.index', grup: 'kerja', hp: true },
    { key: 'persetujuan', label: 'Persetujuan', ikon: 'stamp', route: 'persetujuan.index', badge: 'persetujuan', grup: 'kerja', induk: 'tagihan' },
    { key: 'tagihan', label: 'Tagihan', ikon: 'receipt-text', route: 'tagihan.index', badge: 'tagihan', merah: true, grup: 'kerja', hp: true },
    { key: 'kiriman', label: 'Kiriman', ikon: 'motorbike', route: 'kiriman.index', grup: 'kerja', induk: 'lainnya' },
    { key: 'toko', label: 'Toko', ikon: 'store', route: 'toko.index', grup: 'data', induk: 'lainnya' },
    { key: 'produk', label: 'Produk', ikon: 'package', route: 'produk.index', grup: 'data', induk: 'lainnya' },
    { key: 'rekomendasi', label: 'Kiriman berikutnya', ikon: 'truck', route: 'rekomendasi.index', grup: 'kerja', induk: 'lainnya' },
    { key: 'riwayat', label: 'Riwayat', ikon: 'history', route: 'riwayat.index', grup: 'lain', induk: 'lainnya' },
    { key: 'pengaturan', label: 'Pengaturan', ikon: 'settings', route: 'pengaturan.edit', grup: 'lain', induk: 'lainnya' },
    // Tanpa grup: tidak di sidebar, dibuka dari menu akun.
    { key: 'akun', label: 'Akun', ikon: 'user-round', route: 'akun.edit' },
];

export const HALAMAN_HP = HALAMAN.filter((h) => h.hp);

/** Isi menu Lainnya di HP: kerja, data, lalu sisanya. */
export const LAINNYA_HP = [['kiriman', 'rekomendasi'], ['toko', 'produk'], ['riwayat', 'pengaturan']].map((g) => g.map((k) => HALAMAN.find((h) => h.key === k)));

/** Menu bawah yang menyala untuk satu layar. */
export const menuHp = (key) => HALAMAN.find((h) => h.key === key)?.induk ?? key;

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
