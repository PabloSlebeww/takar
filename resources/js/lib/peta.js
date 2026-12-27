/**
 * Pisahkan titik toko yang berimpit di peta (alamat sama atau bertetangga) supaya semuanya bisa diklik.
 * Posisi dalam persen kotak; jarak diukur dalam persen lebar (selisih tinggi dibagi rasio lebar/tinggi kotak).
 * Titik yang sudah cukup jauh tidak disentuh. Titik identik dipisah dengan sudut menurut urutannya,
 * jadi hasilnya sama setiap kali dimuat.
 */
const jepit = (v) => Math.min(96, Math.max(4, v));

export function sebarTitik(titik, rasio, jarak = 8) {
    const p = titik.map((t) => ({ id: t.id, x: t.x, y: t.y }));
    for (let putaran = 0; putaran < 80; putaran++) {
        let geser = false;
        for (let i = 0; i < p.length; i++) {
            for (let j = i + 1; j < p.length; j++) {
                const [a, b] = [p[i], p[j]];
                const dx = b.x - a.x;
                const dy = (b.y - a.y) / rasio;
                const d = Math.hypot(dx, dy);
                if (d >= jarak) continue;
                const sudut = (j - i) * 2.399963; // sudut emas: titik identik menyebar ke arah berbeda
                const [ux, uy] = d < 1e-6 ? [Math.cos(sudut), Math.sin(sudut)] : [dx / d, dy / d];
                const dorong = (jarak - d) / 2 + 0.01;
                a.x = jepit(a.x - ux * dorong);
                a.y = jepit(a.y - uy * dorong * rasio);
                b.x = jepit(b.x + ux * dorong);
                b.y = jepit(b.y + uy * dorong * rasio);
                geser = true;
            }
        }
        if (!geser) break;
    }
    return Object.fromEntries(p.map((t) => [t.id, { x: t.x, y: t.y }]));
}
