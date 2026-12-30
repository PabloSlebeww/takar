// Kosakata agen yang dipakai halaman Agen (§6.8) dan detail tugas (§6.9).

export const STATUS_TUGAS = {
    jalan: { kelas: 'up', ikon: 'loader-circle', label: 'Berjalan' },
    menunggu: { kelas: 'up', ikon: 'hand', label: 'Menunggu keputusan' },
    selesai: { kelas: 'gr', ikon: 'check', label: 'Selesai' },
    gagal: { kelas: 'bad', ikon: 'triangle-alert', label: 'Berhenti' },
};

/** Ikon tool agen (DESIGN §3.5). */
export const IKON_ALAT = {
    ambil_pengiriman: 'motorbike',
    ambil_laporan_sisa: 'clipboard-list',
    hitung_rekap: 'calculator',
    cek_selisih: 'scan-search',
    buat_draf_invoice: 'receipt-text',
    ajukan_persetujuan: 'stamp',
    hitung_rekomendasi: 'truck',
    rincian_toko: 'store',
    rincian_produk: 'package',
    ringkas: 'message-square-text',
};

/** Nama pendek tiap tool untuk jalur kerja; kalimat lengkapnya ada di jejak kerja tugas. */
export const LABEL_ALAT = {
    ambil_pengiriman: 'Ambil titipan',
    ambil_laporan_sisa: 'Baca laporan sisa',
    hitung_rekap: 'Hitung terjual',
    cek_selisih: 'Cek selisih',
    buat_draf_invoice: 'Buat draf tagihan',
    ajukan_persetujuan: 'Minta persetujuan',
    hitung_rekomendasi: 'Hitung usulan',
    rincian_toko: 'Lihat rincian toko',
    rincian_produk: 'Lihat rincian produk',
    ringkas: 'Tulis ringkasan',
};
