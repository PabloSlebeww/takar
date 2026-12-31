import { usePage } from '@inertiajs/react';
import { TakarLogo } from '@/Components/Takar/AgentMascot';
import Ikon from '@/Components/Takar/Ikon';
import { ribuan, rupiah, tanggalPanjang } from '@/lib/format';

/**
 * Surat jalan: kertas putih bertepi sobekan (gaya nota). Dipakai di lembar detail kiriman,
 * sebagai pratinjau yang terisi langsung di form, dan saat dicetak.
 *
 * baris: [{ produk, qty }] hanya yang qty > 0.
 */
export default function SuratJalan({ kode, toko, tanggal, baris, status, kosong, className = '' }) {
    const { aplikasi } = usePage().props;
    const pcs = baris.reduce((a, b) => a + b.qty, 0);
    const nilai = baris.reduce((a, b) => a + b.qty * b.produk.hargaSetor, 0);

    return (
        <article className={`paper sj ${className}`} aria-label="Surat jalan">
            <div className="hdr">
                <b>
                    <TakarLogo />
                    {aplikasi?.pemilik.usaha}
                </b>
                <span>{kode ?? 'No. dibuat otomatis'}</span>
            </div>
            <p className="sj-t">Surat jalan titipan</p>
            <h3 className={toko ? '' : 'nil'}>{toko?.nama ?? 'Pilih toko tujuan'}</h3>
            <p className="sj-m">
                {(toko?.alamat || toko?.area) && (
                    <>
                        {[toko.alamat, toko.area].filter(Boolean).join(', ')}
                        <br />
                    </>
                )}
                {tanggal ? tanggalPanjang(tanggal) : 'Tanggal belum dipilih'}
            </p>
            {status === 'dikirim' && (
                <span className="stamp sent" aria-label="Status: dikirim">
                    <Ikon nama="check" />
                    Dikirim
                </span>
            )}
            {status === 'draf' && (
                <span className="stamp draf" aria-label="Status: draf">
                    Draf
                </span>
            )}

            <div className="sj-l">
                {baris.length === 0 ? (
                    <p className="sj-k">{kosong ?? 'Belum ada produk.'}</p>
                ) : (
                    baris.map(({ produk, qty }) => (
                        <div key={produk.id} className="ri">
                            <span className="tile pt" aria-hidden="true">
                                <Ikon nama={produk.ikon} />
                            </span>
                            <div>
                                <b>{produk.nama}</b>
                                <small>
                                    {qty} × {rupiah(produk.hargaSetor)}
                                </small>
                            </div>
                            <span className="v">{ribuan(qty * produk.hargaSetor)}</span>
                        </div>
                    ))
                )}
            </div>

            <div className="rtot">
                <span>
                    <small>Jumlah</small>
                    <b>
                        {ribuan(pcs)} <span>pcs</span>
                    </b>
                </span>
                <span className="r">
                    <small>Nilai setor</small>
                    <b>{rupiah(nilai)}</b>
                </span>
            </div>
            <div className="sj-ttd" aria-hidden="true">
                <span>Pengirim</span>
                <span>Penerima toko</span>
            </div>
        </article>
    );
}
