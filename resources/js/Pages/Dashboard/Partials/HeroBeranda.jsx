import { Link, router, usePage } from '@inertiajs/react';
import AgentMascot from '@/Components/Takar/AgentMascot';
import Ikon from '@/Components/Takar/Ikon';
import { rupiah, sapaan, usePanggil } from '@/lib/format';

/** Kepala Beranda (§6.2.1): sapaan, dua tombol, dan tiga angka utama sejajar di kanan (§4.3). */
export default function HeroBeranda({ ringkasan, periode }) {
    const panggil = usePanggil();
    const { aplikasi } = usePage().props;
    const r = ringkasan;
    const naik = r.perubahanPersen >= 0;

    return (
        <section className="hero" aria-label="Ringkasan hari ini">
            <div>
                <h1>
                    {sapaan(aplikasi.hariIni.jam)}, {aplikasi.pemilik.nama}
                </h1>
                <p>
                    {r.siapRekap > 0 ? (
                        `${r.siapRekap} toko siap ditagih untuk ${periode.nama}. Tekan Rekap dan tagih, agen menyiapkan draf tagihannya untuk ${panggil} periksa.`
                    ) : (
                        <>
                            {periode.kode < aplikasi.hariIni.iso.slice(0, 7) ? `Tagihan ${periode.nama} belum selesai.` : `${periode.nama} sedang berjalan.`} Ini yang
                            perlu {panggil} tahu hari ini.
                        </>
                    )}
                </p>
                <div className="act">
                    <button
                        type="button"
                        className="btn ink"
                        onClick={() => router.post(route('agen.store'), { instruksi: `Rekap dan tagih semua toko bulan ${periode.nama}` })}
                    >
                        <AgentMascot size={20} />
                        Rekap dan tagih
                    </button>
                    <Link className="btn w" href={route('laporan.index')}>
                        <Ikon nama="scan-line" />
                        Isi laporan sisa
                    </Link>
                </div>
            </div>

            <div className="hst">
                <div className="hs">
                    <span className="ic" aria-hidden="true">
                        <Ikon nama="wallet" />
                    </span>
                    <div>
                        <b>
                            {rupiah(r.siapDitagih)}
                            {r.perubahanPersen !== 0 && (
                                <span
                                    className={`pl ${naik ? 'up' : 'gr'}`}
                                    aria-label={`${naik ? 'naik' : 'turun'} ${Math.abs(r.perubahanPersen)}% dari ${periode.lalu}`}
                                    data-tip={`${naik ? 'Naik' : 'Turun'} ${Math.abs(r.perubahanPersen)}% dibanding ${periode.lalu} untuk toko yang sama`}
                                    tabIndex={0}
                                >
                                    <Ikon nama={naik ? 'trending-up' : 'trending-down'} />
                                    {Math.abs(r.perubahanPersen)}%
                                </span>
                            )}
                        </b>
                        <small>Siap ditagih dari {r.tokoSiap} toko</small>
                        <small
                            className="hs-u"
                            data-tip={
                                r.tanpaModal.length
                                    ? `Harga modal ${r.tanpaModal.join(', ')} belum diisi, jadi belum ikut dihitung. Barang retur belum dikurangkan.`
                                    : 'Harga setor dikurangi harga modal produk yang terjual. Barang retur belum dikurangkan.'
                            }
                            tabIndex={0}
                        >
                            Untung kotor <b>{rupiah(r.untung)}</b>
                            {r.tanpaModal.length > 0 && <Ikon nama="circle-alert" />}
                        </small>
                    </div>
                </div>
                <div className="hs">
                    <span className="ic" aria-hidden="true">
                        <Ikon nama="package" />
                    </span>
                    <div>
                        <b>
                            {r.terjualPcs.toLocaleString('id-ID')} <span className="u">pcs</span>
                        </b>
                        <small>Terjual {periode.nama}</small>
                    </div>
                </div>
                <Link
                    className="hs"
                    href={route('tagihan.index')}
                    aria-label={`Belum dibayar ${rupiah(r.belumDibayar)}, ${r.tagihanTelat} telat. Buka tagihan`}
                >
                    <span className="ic w" aria-hidden="true">
                        <Ikon nama="hourglass" />
                    </span>
                    <div>
                        <b>{rupiah(r.belumDibayar)}</b>
                        <small>Belum dibayar{r.tagihanTelat > 0 && `, ${r.tagihanTelat} telat`}</small>
                    </div>
                </Link>
            </div>
        </section>
    );
}
