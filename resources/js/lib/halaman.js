/**
 * Daftar layar (DESIGN.md §5). `route` diisi saat layarnya sudah dibangun;
 * selama kosong, tombol menampilkan pesan "belum tersedia" (tidak ada tombol mati).
 * `nav: false` = tidak tampil di navigasi atas dan bawah (dibuka dari menu akun, palet, atau segmen
 * Produk | Toko di kepala halaman), tapi tetap punya nama untuk judul HP dan palet.
 */
export const HALAMAN = [
    { key: 'beranda', label: 'Beranda', ikon: 'layout-grid', route: 'dashboard', hp: true },
    { key: 'laporan', label: 'Laporan sisa', ikon: 'scan-line', route: 'laporan.index', badge: 'laporan', merah: true, hp: true },
    { key: 'agen', label: 'Agen', route: 'agen.index', hp: true },
    { key: 'persetujuan', label: 'Persetujuan', ikon: 'stamp', route: 'persetujuan.index', badge: 'persetujuan', hp: true },
    { key: 'tagihan', label: 'Tagihan', ikon: 'receipt-text', route: 'tagihan.index', badge: 'tagihan', merah: true },
    { key: 'kiriman', label: 'Kiriman', ikon: 'motorbike', route: 'kiriman.index', hp: true },
    { key: 'toko', label: 'Toko', ikon: 'store', route: 'toko.index', nav: false },
    { key: 'produk', label: 'Produk', ikon: 'package', route: 'produk.index', nav: false },
    { key: 'rekomendasi', label: 'Kiriman berikutnya', ikon: 'truck', route: 'rekomendasi.index', nav: false },
    { key: 'riwayat', label: 'Riwayat', ikon: 'history', route: 'riwayat.index', nav: false },
    { key: 'pengaturan', label: 'Pengaturan', ikon: 'settings', route: 'pengaturan.edit', nav: false },
];

export const HALAMAN_NAV = HALAMAN.filter((h) => h.nav !== false);

export const namaHalaman = (key) => {
    const h = HALAMAN.find((x) => x.key === key);
    return h ? (h.judul ?? h.label) : key;
};
