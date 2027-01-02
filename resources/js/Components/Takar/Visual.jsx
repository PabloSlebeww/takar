import Ikon from '@/Components/Takar/Ikon';
import { BULAN, HARI, ribuan, rupiah, singkat } from '@/lib/format';

/*
 * Panel visual di kartu utama Sorotan. Satu gambar per halaman yang menjelaskan angka besarnya:
 * Toko tali jemuran nota telat, Kiriman kalender sobek keberangkatan, Produk peta kotak untung.
 * Semua CSS biasa (tanpa kanvas atau pustaka grafik), lebarnya ikut kartu, isinya tidak pernah terlipat ulang.
 */

/**
 * Toko: tali jemuran tagihan. Nota telat dijepit di tali yang melintang selebar panel; makin lama telat, makin panjang
 * talinya (nota menggantung makin rendah, seperti utang yang makin berat). Nota berayun sekali saat halaman dibuka.
 * Tali melengkung: titik jepit mengikuti lengkungnya (y = lendut × 4f(1 − f)).
 */
export function NotaTelat({ telat }) {
    const gantung = telat.slice(0, 3);
    const n = Math.max(1, gantung.length);
    const maksHari = Math.max(1, ...gantung.map((t) => t.bayar.telatHari));
    const LENDUT = 14;
    const isi = gantung.length
        ? gantung.map((t, i) => ({ t, f: (i + 1) / (n + 1), tali: 8 + Math.round((t.bayar.telatHari / maksHari) * 30) }))
        : [{ t: null, f: 0.5, tali: 10 }];
    return (
        <figure
            className="sv sv-jm"
            aria-label={
                gantung.length
                    ? gantung.map((t) => `${t.nama} telat ${t.bayar.telatHari} hari, ${rupiah(t.bayar.totalTerbuka)}`).join('; ')
                    : 'Tidak ada tagihan yang telat'
            }
        >
            <svg className="jm-tl" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
                <path d={`M0 2 Q50 ${2 + LENDUT * 2} 100 2`} />
            </svg>
            <i className="jm-tg kiri" aria-hidden="true" />
            <i className="jm-tg kanan" aria-hidden="true" />
            <div className="jm-r" aria-hidden="true">
                {isi.map(({ t, f, tali }, i) => (
                    <div
                        key={t?.id ?? 'aman'}
                        className="jm-n"
                        style={{ '--y': `${4 + LENDUT * 4 * f * (1 - f)}px`, '--tali': `${tali}px`, '--r': `${[-3, 2.5, -1.5][i]}deg`, '--n': i }}
                    >
                        <span className="jm-p" />
                        <div className="jm-k">
                            {t ? (
                                <>
                                    <small>Nota tagihan</small>
                                    <b>{t.nama}</b>
                                    <span className={`jm-v ${t.bayar.totalTerbuka >= 1e8 ? 'pj' : ''}`}>{rupiah(t.bayar.totalTerbuka)}</span>
                                    <span className="stamp telat">Telat {t.bayar.telatHari} hari</span>
                                </>
                            ) : (
                                <>
                                    <small>Tagihan toko</small>
                                    <b>Semua tepat waktu</b>
                                    <span className="stamp sent">
                                        <Ikon nama="check" />
                                        Aman
                                    </span>
                                </>
                            )}
                        </div>
                    </div>
                ))}
            </div>
            <figcaption className="jm-c">
                {gantung.length ? 'Makin lama telat, makin turun' : 'Tali kosong, tidak ada yang telat'}
                {/* Panel sempit hanya memuat 2 atau 1 nota; CSS menampilkan sisa yang sesuai dengan jumlah nota yang terlihat. */}
                {[3, 2, 1].map((muat) => telat.length > muat && <b key={muat} className={`jm-s${muat}`}>, +{telat.length - muat} nota lain</b>)}
            </figcaption>
        </figure>
    );
}

/**
 * Kiriman: kalender sobek. Lembar teratas = hari berangkat (pil motor), lembar di belakangnya = hari yang tersisa;
 * saat halaman dibuka lembar "hari ini" tersobek sekali. Di kanan boks muatan motor: lapis per produk setinggi jumlahnya, jatuh ke boks setelah kalender tersobek.
 * Di bawah keduanya jalur antar selebar panel: dapur, motor di jalan putus-putus, toko tujuan (nama di tooltip).
 */
export function HitungMundur({ hariIni, tanggal, muatan, tujuan = [] }) {
    const selisih = Math.round((Date.parse(tanggal) - Date.parse(hariIni)) / 86400000);
    const sisa = Math.max(0, selisih);
    // Draf yang tanggal berangkatnya sudah lewat ditulis apa adanya, bukan "hari ini".
    const lewat = Math.max(0, -selisih);
    const kabar = sisa > 0 ? `${sisa} hari lagi` : lewat > 0 ? `Lewat ${lewat} hari` : 'Berangkat hari ini';
    const tgl = (iso) => new Date(`${iso}T00:00:00Z`);
    const namaHari = (iso) => HARI[tgl(iso).getUTCDay()];
    const namaBulan = (iso) => BULAN[Number(iso.slice(5, 7)) - 1];
    // Isi boks: 3 produk terbanyak + sisanya digabung; tinggi lapis sebanding pcs (lapis kecil tetap cukup untuk labelnya lewat min-height CSS).
    const lain = muatan.slice(3);
    const lapis = [
        ...muatan.slice(0, 3).map((m) => ({ ...m, tinggi: m.qty, tip: `${m.nama}, ${ribuan(m.qty)} pcs` })),
        ...(lain.length
            ? [
                  {
                      id: 'lain',
                      lain: lain.length,
                      qty: lain.reduce((a, m) => a + m.qty, 0),
                      tinggi: lain.reduce((a, m) => a + m.qty, 0),
                      tip: lain.map((m) => `${m.nama} ${ribuan(m.qty)} pcs`).join(', '),
                  },
              ]
            : []),
    ];

    return (
        <figure className="sv sv-kl">
            <div
                className="kl-cal"
                aria-label={sisa === 0 && lewat === 0 ? kabar : `Berangkat ${namaHari(tanggal)}, ${Number(tanggal.slice(8))} ${namaBulan(tanggal)}`}
            >
                {/* Lembar di belakang: satu per hari tersisa (paling banyak 5), jadi tebal tumpukan = lama menunggu. */}
                {Array.from({ length: Math.min(sisa, 5) }, (_, i) => (
                    <i key={i} className="kl-pg" style={{ '--i': i + 1 }} aria-hidden="true" />
                ))}
                <div className="kl-top">
                    <span className="kl-h">{namaBulan(tanggal)}</span>
                    <b>{Number(tanggal.slice(8))}</b>
                    <small>{namaHari(tanggal)}</small>
                    <span className="kl-go">
                        <Ikon nama="motorbike" />
                        Berangkat
                    </span>
                </div>
                {/* Lembar hari ini tersobek sekali saat halaman dibuka, memperlihatkan hari berangkat. */}
                {sisa > 0 && (
                    <div className="kl-top kl-sobek" aria-hidden="true">
                        <span className="kl-h">{namaBulan(hariIni)}</span>
                        <b>{Number(hariIni.slice(8))}</b>
                        <small>Hari ini</small>
                    </div>
                )}
                <span className="kl-r" aria-hidden="true">
                    <i />
                    <i />
                </span>
            </div>
            <div className="kl-k">
                <figcaption className="kl-c">
                    <b className={lewat > 0 ? 'kl-lewat' : undefined}>{kabar}</b>
                </figcaption>
                <div className="kl-bx" role="list" aria-label="Muatan yang perlu disiapkan">
                    <span className="kl-bk" aria-hidden="true">
                        <i />
                        <i />
                    </span>
                    <div className="kl-ly">
                        {lapis.map((m, i) => (
                            <div
                                key={m.id}
                                role="listitem"
                                className={`kl-b ${m.lain ? 'lain' : `n${i}`}`}
                                style={{ flexGrow: m.tinggi, '--n': i }}
                                data-tip={m.tip}
                                tabIndex={0}
                                aria-label={m.tip}
                            >
                                {m.lain ? (
                                    <small>+{m.lain} lainnya</small>
                                ) : (
                                    <small>
                                        <Ikon nama={m.ikon} />
                                        <span>{m.pendek}</span>
                                    </small>
                                )}
                                <b>{ribuan(m.qty)}</b>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <div className="kl-jl" aria-label={`Diantar dari dapur ke ${tujuan.map((t) => t.nama).join(' dan ')}`}>
                <span className="kl-u">
                    <span className="kl-ti dp" aria-hidden="true">
                        <Ikon nama="package" />
                    </span>
                    <small>Dapur</small>
                </span>
                <span className="kl-ln" aria-hidden="true">
                    <span className="kl-mt">
                        <Ikon nama="motorbike" />
                    </span>
                </span>
                <span className="kl-u">
                    <span className="kl-tj">
                        {tujuan.slice(0, 3).map((t, i) => (
                            <span
                                key={t.id}
                                className="kl-ti"
                                style={{ zIndex: 5 - i }}
                                data-tip={`${t.nama}, ${ribuan(t.pcs)} pcs`}
                                tabIndex={0}
                                role="img"
                                aria-label={`${t.nama}, ${ribuan(t.pcs)} pcs`}
                            >
                                <Ikon nama="store" />
                            </span>
                        ))}
                    </span>
                    <small>{tujuan.length} toko</small>
                </span>
            </div>
        </figure>
    );
}

/** Bagi persegi panjang (satuan lebar 170 × tinggi 100) jadi kotak sebanding nilainya: belah dua seimbang, sisi terpanjang dulu. */
function tata(isi, x, y, w, h, out) {
    if (isi.length === 1) {
        out.push({ ...isi[0], x, y, w, h });
        return;
    }
    const total = isi.reduce((a, i) => a + i.v, 0);
    let k = 1;
    let acc = isi[0].v;
    let terbaik = Math.abs(acc - total / 2);
    for (let j = 1, s = acc; j < isi.length - 1; j++) {
        s += isi[j].v;
        if (Math.abs(s - total / 2) < terbaik) {
            terbaik = Math.abs(s - total / 2);
            k = j + 1;
            acc = s;
        }
    }
    const r = acc / total;
    if (w >= h) {
        tata(isi.slice(0, k), x, y, w * r, h, out);
        tata(isi.slice(k), x + w * r, y, w * (1 - r), h, out);
    } else {
        tata(isi.slice(0, k), x, y, w, h * r, out);
        tata(isi.slice(k), x, y + h * r, w, h * (1 - r), out);
    }
}

/**
 * Produk: peta kotak untung bulan ini. Kotak terbesar (hitam) = penyumbang untung terbesar.
 * Label kotak dipilih dari ukuran satuan untuk bentuk tersempit (sidebar lebar di 1360), jadi tidak muncul-hilang saat sidebar dilipat.
 */
export function PetaUntung({ produk, total, bulan }) {
    const isi = produk.filter((p) => p.v > 0).sort((a, b) => b.v - a.v);
    const kotak = [];
    if (isi.length) tata(isi, 0, 0, 170, 100, kotak);
    return (
        <figure className="sv sv-tm">
            <figcaption className="sv-c">
                <b>Untung per produk</b>
                <small>Total {rupiah(total)}</small>
            </figcaption>
            <div className="tm">
                {kotak.map((k, i) => {
                    const porsi = Math.round((k.v / total) * 100);
                    const luas = (k.w * k.h) / 17000;
                    const teks = `${k.nama}, ${rupiah(k.v)} (${porsi}%)`;
                    return (
                        <span
                            key={k.id}
                            className={`tm-i ${i === 0 ? 'top' : ''} ${luas < 0.09 || k.w < 75 ? 'kecil' : k.h < 38 ? 'baris' : ''}`}
                            style={{ left: `${k.x / 1.7}%`, top: `${k.y}%`, width: `${k.w / 1.7}%`, height: `${k.h}%` }}
                            data-tip={teks}
                            role="img"
                            aria-label={teks}
                            tabIndex={0}
                        >
                            <span className="tm-k">
                                <Ikon nama={k.ikon} />
                                <b>{k.nama}</b>
                                <small>
                                    {singkat(k.v)} · {porsi}%
                                </small>
                            </span>
                        </span>
                    );
                })}
            </div>
        </figure>
    );
}
