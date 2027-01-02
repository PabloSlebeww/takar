import { Store } from 'lucide-react';
import CardMenu from '@/Components/Takar/CardMenu';
import Ikon from '@/Components/Takar/Ikon';
import { Link, router } from '@inertiajs/react';

export const STATUS_TEKS = {
    siap: 'sudah lapor, siap ditagih',
    dilewati: 'sudah lapor, belum dibuatkan tagihan',
    belum_lapor: 'belum lapor sisa',
    janggal: 'selisih janggal, tagihan ditahan',
};

/**
 * Laporan sisa: 15 titik toko. Elemen khas Beranda: titik toko bermasalah
 * terhubung ke kartu tugasnya. Arahkan ke titik untuk menyorot tugasnya, klik untuk
 * melompat ke sana. Toko yang sudah beres tidak punya tugas, jadi kliknya menuju Persetujuan.
 */
export default function KartuLaporanSisa({ toko, periode, sorot, setSorot, adaTugas, keTugas }) {
    const belum = toko.filter((t) => t.status === 'belum_lapor').length;
    const janggal = toko.filter((t) => t.status === 'janggal').length;
    const aktif = toko.find((t) => t.id === sorot);

    const ringkasan = toko.length === 0 ? (
        <b>Belum ada titipan bulan ini.</b>
    ) : belum && !janggal && !periode.lapor.waktunya ? (
        <>Laporan sisa diminta mulai {periode.lapor.mulai}. Toko yang lapor lebih awal sudah bisa diisi.</>
    ) : belum || janggal ? (
        <>
            {belum > 0 && <b>{belum} belum lapor</b>}
            {belum > 0 && janggal > 0 && ', '}
            {janggal > 0 && <b>{janggal} janggal</b>}
        </>
    ) : (
        <>
            <b>Semua toko sudah lapor.</b>
        </>
    );

    return (
        <section className="card col b-td" aria-labelledby="judul-laporan">
            <div className="ch">
                <span className="tile" aria-hidden="true">
                    <Ikon nama="clipboard-check" />
                </span>
                <h2 id="judul-laporan">Laporan sisa</h2>
                <div className="r">
                    <CardMenu
                        label="Opsi laporan sisa"
                        items={[
                            { ikon: 'message-circle', label: 'Ingatkan yang belum lapor', onClick: () => router.visit(route('laporan.index')) },
                            { ikon: 'stamp', label: 'Buka persetujuan', onClick: () => router.visit(route('persetujuan.index')) },
                        ]}
                    />
                </div>
            </div>
            <div className="big">
                {toko.length - belum}
                <small>/ {toko.length}</small>
            </div>
            <small>toko sudah lapor {periode.nama}</small>

            <div className="tdots" onMouseLeave={() => setSorot(null)}>
                {toko.map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        className={`td ${t.status === 'belum_lapor' ? 'n' : t.status === 'janggal' ? 'w' : ''} ${sorot === t.id ? 'lit' : ''}`}
                        aria-label={`${t.nama}, ${STATUS_TEKS[t.status]}`}
                        onMouseEnter={() => setSorot(t.id)}
                        onFocus={() => setSorot(t.id)}
                        onBlur={() => setSorot(null)}
                        onClick={() => (adaTugas(t.id) ? keTugas(t.id) : router.visit(route(t.status === 'belum_lapor' ? 'laporan.isi' : 'persetujuan.index', { toko: t.id })))}
                    >
                        <Store strokeWidth={2} aria-hidden="true" />
                    </button>
                ))}
            </div>
            <p className="cap" aria-live="polite">
                {aktif ? (
                    <>
                        <b>{aktif.nama}</b>, {STATUS_TEKS[aktif.status]}.
                    </>
                ) : (
                    ringkasan
                )}
            </p>
            {belum > 0 && periode.lapor.waktunya && (
                <div className="cf">
                    <Link className="btn w sm" href={route('laporan.index')}>
                        <Ikon nama="message-circle" />
                        Ingatkan yang belum
                    </Link>
                </div>
            )}
        </section>
    );
}
