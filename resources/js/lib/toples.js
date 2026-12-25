/**
 * Tata letak kaleng tagihan (DESIGN.md §4.17): dua lajur sama lebar, satu bungkus per toko,
 * tinggi bungkus = rupiahnya. Dipakai bersama oleh adegan 3D (lib/tiga/mesin.js) dan cadangan 2D.
 *
 * Aturan:
 * - Yang lunas mengendap di bawah. Yang lama dibagi rata ke dua lajur (terbesar dulu ke lajur terendah),
 *   lalu disusun menurut tanggal lunas (paling lama di dasar). Yang baru lunas hari ini ditaruh di atas
 *   lajur lunas terendah, jadi tumpukan lama tidak pernah diacak ulang.
 * - Yang belum dibayar di atasnya: telat dulu (paling dekat ke garis masuk), lalu menunggu, lalu belum dikirim/draf.
 * Satuan y dan h = rupiah. Garis "masuk" dan "ditagih" dihitung dari jumlah persis (pd/2, T/2), bukan dari puncak lajur.
 */
export const LAJUR = 2;
const URUT_BUKA = { telat: 0, tunggu: 1, siap: 2, draf: 3 };

export function tataKaleng(daftar) {
    const tinggi = Array(LAJUR).fill(0);
    const pos = {};
    const terendah = () => tinggi.indexOf(Math.min(...tinggi));
    const taruh = (v) => {
        const c = terendah();
        pos[v.id] = { c, y: tinggi[c], h: v.total };
        tinggi[c] += v.total;
    };

    const lunas = daftar.filter((v) => v.keadaan === 'lunas');
    const lama = lunas.filter((v) => !v.baruLunas);
    // Bagi rata dulu (terbesar ke lajur terendah), baru urutkan isi tiap lajur menurut tanggal lunas.
    const isi = Array.from({ length: LAJUR }, () => []);
    const jml = Array(LAJUR).fill(0);
    [...lama]
        .sort((a, b) => b.total - a.total || a.id - b.id)
        .forEach((v) => {
            const c = jml.indexOf(Math.min(...jml));
            isi[c].push(v);
            jml[c] += v.total;
        });
    // Perbaiki pembagian dengan menukar atau memindah satu bungkus antar lajur selama selisihnya mengecil.
    for (let ulang = 0; ulang < 40; ulang++) {
        let terbaik = null;
        for (let p = 0; p < LAJUR; p++)
            for (let q = 0; q < LAJUR; q++) {
                if (p === q || jml[p] <= jml[q]) continue;
                const d = jml[p] - jml[q];
                isi[p].forEach((x, i) => {
                    if (x.total < d && (!terbaik || Math.abs(d - 2 * x.total) < terbaik.s)) terbaik = { s: Math.abs(d - 2 * x.total), p, q, i, j: -1 };
                    isi[q].forEach((y, k) => {
                        const g = x.total - y.total;
                        if (g > 0 && g < d && (!terbaik || Math.abs(d - 2 * g) < terbaik.s)) terbaik = { s: Math.abs(d - 2 * g), p, q, i, j: k };
                    });
                });
                if (terbaik && terbaik.s >= d) terbaik = null;
            }
        if (!terbaik) break;
        const { p, q, i, j } = terbaik;
        const x = isi[p][i];
        if (j < 0) {
            isi[p].splice(i, 1);
            isi[q].push(x);
            jml[p] -= x.total;
            jml[q] += x.total;
        } else {
            const y = isi[q][j];
            isi[p][i] = y;
            isi[q][j] = x;
            jml[p] += y.total - x.total;
            jml[q] += x.total - y.total;
        }
    }
    isi.forEach((a, c) =>
        a
            .sort((x, y) => (x.lunas ?? '').localeCompare(y.lunas ?? '') || x.id - y.id)
            .forEach((v) => {
                pos[v.id] = { c, y: tinggi[c], h: v.total };
                tinggi[c] += v.total;
            }),
    );
    lunas
        .filter((v) => v.baruLunas)
        .sort((a, b) => (a.lunas ?? '').localeCompare(b.lunas ?? '') || a.id - b.id)
        .forEach(taruh);

    daftar
        .filter((v) => v.keadaan !== 'lunas')
        .sort((a, b) => (URUT_BUKA[a.keadaan] ?? 9) - (URUT_BUKA[b.keadaan] ?? 9) || b.total - a.total || a.id - b.id)
        .forEach(taruh);

    const T = daftar.reduce((a, v) => a + v.total, 0);
    const pd = lunas.reduce((a, v) => a + v.total, 0);
    return { pos, T, pd, puncak: Math.max(0, ...tinggi) };
}

/** Nama pendek untuk label bungkus: buang jenis usaha di depan ("Warung Bu Sari" → "Bu Sari"). */
const JENIS = /^(warung|kantin|toko|kedai|koperasi|minimarket|kios|depot|lapak)\s+/i;
export const namaPendek = (n) => {
    const s = String(n ?? '').trim();
    const p = s.replace(JENIS, '');
    return p.length >= 3 ? p : s;
};
