import AgentMascot from '@/Components/Takar/AgentMascot';
import Ikon, { AvatarToko } from '@/Components/Takar/Ikon';
import { Link, router } from '@inertiajs/react';
import { usePanggil } from '@/lib/format';

const IKON = { ok: 'check', janggal: 'triangle-alert', turun: 'trending-down' };

/** Kartu Agen (ref 7 "Your Report"): hasil tugas terakhir agen dan jalan ke persetujuan. */
export default function KartuAgen({ agen, periode }) {
    const panggil = usePanggil();
    const menunggu = agen.menunggu;
    // Dua baris tetap: nama toko pertama (boleh terpotong), lalu "dan 11 toko lain" (tidak pernah terpotong).
    const pertama = agen.antre?.[0]?.nama;
    const sisa = menunggu - 1;
    // Akun baru: belum pernah ada tugas tagih.
    const kosong = !agen.tugasId && !menunggu;
    // Laporan sudah masuk tapi draf bulan ini belum dibuat: ajak menjalankan agen.
    const rekap = agen.siapRekap > 0 && !agen.jalan;
    // Sudah disetujui semua, tapi pesannya belum dikirim ke toko.
    const kirim = !menunggu && !rekap && !agen.jalan ? agen.belumDikirim.jumlah : 0;
    // Batas langkah hanya berarti selama agen bekerja. Setelah selesai, langkah yang terpakai itulah totalnya.
    const berjalan = agen.status === 'jalan';
    const ruas = berjalan ? agen.batasLangkah : agen.langkahTerpakai;
    const teksLangkah = berjalan
        ? `langkah ${agen.langkahTerpakai}, paling banyak ${agen.batasLangkah}`
        : `${agen.langkahTerpakai} langkah, ${agen.status === 'gagal' ? 'berhenti' : 'selesai'}`;

    return (
        <section className="card dark col agm b-ag" aria-labelledby="judul-agen">
            <div className="ch">
                <span className="tile" aria-hidden="true">
                    <AgentMascot size={34} state={menunggu ? 'wait' : 'happy'} fill={agen.langkahTerpakai / (ruas || 1)} />
                </span>
                <h2 id="judul-agen">Agen Takar</h2>
                <div className="r">
                    <span className="pl glass">
                        {agen.jalan ? (
                            <Ikon nama="loader-circle" className="pg-spin" aria-hidden="true" />
                        ) : (
                            <span className="d" style={{ color: 'var(--acc-l)' }} aria-hidden="true" />
                        )}
                        {agen.jalan ? 'Bekerja' : 'Siap'}
                    </span>
                </div>
            </div>
            <ul className="agl">
                {agen.catatan.map((c) => (
                    <li key={c.teks} className={c.jenis === 'janggal' ? 'w' : undefined}>
                        <Ikon nama={IKON[c.jenis]} aria-hidden="true" />
                        <span>{c.teks}</span>
                    </li>
                ))}
            </ul>
            <h3>{menunggu ? `Menunggu persetujuan ${panggil}` : rekap ? `${agen.siapRekap} toko siap ditagih` : kirim ? `${kirim} tagihan tinggal dikirim` : kosong ? 'Belum ada tugas' : 'Semua tagihan sudah diputuskan'}</h3>
            {menunggu > 0 && pertama && (
                <div className="agm-q">
                    <span className="agm-tum" aria-hidden="true">
                        {agen.antre.map((t) => (
                            <AvatarToko key={t.id} />
                        ))}
                    </span>
                    <p>
                        <b>{pertama}</b>
                        {sisa > 0 && <span>dan {sisa} toko lain</span>}
                    </p>
                </div>
            )}
            {rekap ? (
                <p className="agm-k">Agen membuat drafnya, {panggil} yang memutuskan.</p>
            ) : kosong ? (
                <p className="agm-k">Agen membuat draf tagihan dari laporan sisa.</p>
            ) : (
                <div className="agm-m">
                    <small>
                        Tugas #{agen.tugasId} · {teksLangkah}
                    </small>
                    <div className="bud" role="img" aria-label={teksLangkah}>
                        {Array.from({ length: ruas }, (_, i) => (
                            <i key={i} className={i < agen.langkahTerpakai ? 'on' : undefined} />
                        ))}
                    </div>
                </div>
            )}
            <div className="rb">
                {rekap && (
                    <button type="button" className="btn acc agm-go" onClick={() => router.post(route('agen.store'), { instruksi: `Rekap dan tagih semua toko bulan ${periode.nama}` })}>
                        Rekap dan tagih
                    </button>
                )}
                {!kosong && !rekap && (
                    <Link className="btn acc agm-go" href={menunggu ? route('persetujuan.index') : kirim ? route('persetujuan.index', { periode: agen.belumDikirim.periode }) : agen.href}>
                        {menunggu ? 'Buka persetujuan' : kirim ? 'Kirim lewat WA' : `Lihat tugas #${agen.tugasId}`}
                    </Link>
                )}
                {agen.jalan === agen.tugasId && agen.jalan ? null : agen.jalan ? (
                    // Satu tugas berjalan pada satu waktu: perintah baru menunggu, tunjukkan agen yang sedang bekerja.
                    <Link className={kosong ? 'btn acc agm-go' : 'btn agm-baru'} href={route('agen.show', agen.jalan)}>
                        <Ikon nama="loader-circle" className="pg-spin" />
                        Lihat tugas #{agen.jalan}
                    </Link>
                ) : (
                    <Link className={kosong && !rekap ? 'btn acc agm-go' : 'btn agm-baru'} href={route('agen.index')}>
                        <Ikon nama="plus" />
                        Perintah baru
                    </Link>
                )}
            </div>
        </section>
    );
}
