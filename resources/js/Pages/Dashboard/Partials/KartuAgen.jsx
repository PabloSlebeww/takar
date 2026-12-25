import AgentMascot from '@/Components/Takar/AgentMascot';
import Ikon from '@/Components/Takar/Ikon';
import { Link } from '@inertiajs/react';

const IKON = { ok: 'check', janggal: 'triangle-alert', turun: 'trending-down' };

/** Kartu Agen (§4.8, ref 7 "Your Report"): hasil tugas terakhir agen dan jalan ke persetujuan. */
export default function KartuAgen({ agen }) {
    const menunggu = agen.menunggu;

    return (
        <section className="card dark col agm b-ag" aria-labelledby="judul-agen">
            <div className="ch">
                <span className="tile" aria-hidden="true">
                    <AgentMascot size={34} state={menunggu ? 'wait' : 'happy'} fill={agen.langkahTerpakai / agen.batasLangkah} />
                </span>
                <h2 id="judul-agen">Agen Takar</h2>
                <div className="r">
                    <span className="pl glass">
                        <span className="d" style={{ color: 'var(--acc-l)' }} aria-hidden="true" />
                        Siap
                    </span>
                </div>
            </div>
            <ul className="agl">
                {agen.catatan.map((c) => (
                    <li key={c.teks} className={c.jenis === 'janggal' ? 'w' : undefined}>
                        <Ikon nama={IKON[c.jenis]} aria-hidden="true" />
                        {c.teks}
                    </li>
                ))}
            </ul>
            <h3>{menunggu ? `${menunggu} tagihan menunggu Ibu` : 'Semua tagihan sudah diputuskan'}</h3>
            <small>
                Tugas #{agen.tugasId} · {agen.langkahTerpakai} dari {agen.batasLangkah} langkah
            </small>
            <div className="rb">
                <Link className="ib acc" aria-label={menunggu ? 'Buka persetujuan' : `Lihat tugas #${agen.tugasId}`} data-tip={menunggu ? 'Buka persetujuan' : 'Lihat tugas'} href={menunggu ? route('persetujuan.index') : agen.href}>
                    <Ikon nama="arrow-up-right" />
                </Link>
                <Link className="ib" aria-label="Beri perintah baru ke agen" data-tip="Perintah baru" href={route('agen.index')}>
                    <Ikon nama="plus" />
                </Link>
                <div className="bud" role="img" aria-label={`${agen.langkahTerpakai} dari ${agen.batasLangkah} langkah terpakai`}>
                    {Array.from({ length: agen.batasLangkah }, (_, i) => (
                        <i key={i} className={i < agen.langkahTerpakai ? 'on' : undefined} />
                    ))}
                </div>
            </div>
        </section>
    );
}
