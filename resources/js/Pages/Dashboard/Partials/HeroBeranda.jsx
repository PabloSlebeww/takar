import { Link, router, usePage } from '@inertiajs/react';
import AgentMascot from '@/Components/Takar/AgentMascot';
import Ikon from '@/Components/Takar/Ikon';
import { rupiah, sapaan } from '@/lib/format';

/** Kepala Beranda: sapaan, dua tombol, dan tiga angka utama sejajar di kanan. */
export default function HeroBeranda({ ringkasan, periode }) {
    const { aplikasi } = usePage().props;
    const r = ringkasan;
    const naik = r.perubahanPersen >= 0;
    const kirim = r.belumDikirim.reduce((a, k) => a + k.jumlah, 0);
    const berjalan = periode.kode >= aplikasi.hariIni.iso.slice(0, 7);
    const belumAdaLaporan = r.tokoSiap === 0 && r.janggal === 0 && !periode.lapor.waktunya;
    const tutup = berjalan ? `${periode.nama} sedang berjalan.` : `Tagihan ${periode.nama} belum selesai.`;

    // Kalimat dan tombol utama menunjuk langkah yang benar-benar bisa dikerjakan sekarang.
    const langkah =
        r.siapRekap > 0
            ? { jenis: 'rekap', teks: `${r.siapRekap} toko siap ditagih untuk ${periode.nama}.` }
            : kirim > 0 && r.tokoMenunggu === 0
              ? { jenis: 'kirim', teks: `${kirim} tagihan sudah disetujui, tinggal dikirim ke tokonya.` }
              : !r.adaTitipan
                ? {
                      jenis: 'kiriman',
                      teks: r.drafKiriman
                          ? `Ada ${r.drafKiriman} draf kiriman. Tandai dikirim saat barangnya berangkat.`
                          : `Mulai dari mencatat kiriman ${periode.nama} ke toko.`,
                  }
                : belumAdaLaporan
                  ? { jenis: 'titip', teks: `${tutup} Laporan sisa toko diminta mulai ${periode.lapor.mulai}.` }
                  : { jenis: r.tokoMenunggu === 0 && r.belumLapor > 0 ? 'lapor' : 'rekap', teks: tutup };

    return (
        <section className="hero" aria-label="Ringkasan hari ini">
            <div>
                <h1>
                    {sapaan(aplikasi.hariIni.jam)}, {aplikasi.pemilik.nama}
                </h1>
                <p>{langkah.teks}</p>
                <div className="act">
                    {langkah.jenis === 'rekap' && (
                        <button
                            type="button"
                            className="btn ink"
                            onClick={() => router.post(route('agen.store'), { instruksi: `Rekap dan tagih semua toko bulan ${periode.nama}` })}
                        >
                            <AgentMascot size={20} />
                            Rekap dan tagih
                        </button>
                    )}
                    {langkah.jenis === 'kirim' && (
                        <Link className="btn ink" href={route('persetujuan.index', { periode: r.belumDikirim[0].periode })}>
                            <Ikon nama="send" />
                            Kirim tagihan
                        </Link>
                    )}
                    {(langkah.jenis === 'kiriman' || langkah.jenis === 'titip') && (
                        <Link className="btn ink" href={route(langkah.jenis === 'kiriman' && r.drafKiriman ? 'kiriman.index' : 'kiriman.create')}>
                            <Ikon nama="motorbike" />
                            {langkah.jenis === 'kiriman' && r.drafKiriman ? 'Buka draf kiriman' : 'Catat kiriman'}
                        </Link>
                    )}
                    {r.adaTitipan && (
                        <Link className={`btn ${langkah.jenis === 'lapor' ? 'ink' : 'w'}`} href={route('laporan.index')}>
                            <Ikon nama="scan-line" />
                            Isi laporan sisa
                        </Link>
                    )}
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
                        <small>Siap ditagih, {r.tokoSiap} toko</small>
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
                <Link className="hs" href={route('tagihan.index')}>
                    <span className="ic w" aria-hidden="true">
                        <Ikon nama="hourglass" />
                    </span>
                    <div>
                        <b className={r.belumDibayar >= 1e9 ? 'pj' : undefined}>{rupiah(r.belumDibayar)}</b>
                        <small>Belum dibayar{r.tagihanTelat > 0 && `, ${r.tagihanTelat} telat`}</small>
                    </div>
                </Link>
            </div>
        </section>
    );
}
