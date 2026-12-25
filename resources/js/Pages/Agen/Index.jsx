import { Link, useForm } from '@inertiajs/react';
import { useRef } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon from '@/Components/Takar/Ikon';
import AgentMascot from '@/Components/Takar/AgentMascot';
import { KepalaHalaman, Kosong } from '@/Components/Takar/Halaman';
import { tanggalSedang } from '@/lib/format';

export const STATUS_TUGAS = {
    jalan: { kelas: 'up', ikon: 'loader-circle', label: 'Berjalan' },
    menunggu: { kelas: 'up', ikon: 'hand', label: 'Menunggu Ibu' },
    selesai: { kelas: 'gr', ikon: 'check', label: 'Selesai' },
    gagal: { kelas: 'bad', ikon: 'triangle-alert', label: 'Berhenti' },
};

/**
 * Agen (§6.8): kartu gelap berisi kolom perintah + chip contoh, lalu riwayat tugas.
 * Satu kalimat dari Ibu, agen yang mengerjakan langkahnya; keputusan tetap di Persetujuan.
 */
export default function AgenIndex({ tugas, contoh, batas, jumlahToko }) {
    const form = useForm({ instruksi: '' });
    const ta = useRef(null);
    const jalan = tugas.find((t) => t.status === 'jalan');
    const menunggu = tugas.find((t) => t.status === 'menunggu');

    const kirim = (e) => {
        e?.preventDefault();
        if (form.processing) return;
        form.post(route('agen.store'));
    };
    const pakai = (c) => {
        form.setData('instruksi', c);
        form.clearErrors();
        requestAnimationFrame(() => {
            ta.current?.focus();
            ta.current?.setSelectionRange(c.length, c.length);
        });
    };

    return (
        <TakarLayout halaman="agen" judul="Agen">
            <KepalaHalaman judul="Agen">Tulis satu kalimat. Agen mengambil data, menghitung, dan menyiapkan draf. Keputusan tetap di tangan Ibu.</KepalaHalaman>

            <section className="ag-cmd" aria-labelledby="ag-j">
                <div className="ag-kiri">
                    <AgentMascot size={88} glow state={form.processing ? 'work' : jalan ? 'work' : 'idle'} fill={0.28} />
                    <div className="ag-sapa">
                        <h2 id="ag-j">Apa yang perlu dikerjakan?</h2>
                        <p>
                            Agen bisa merekap dan menagih {jumlahToko} toko dalam satu bulan, atau menghitung usulan kiriman bulan berikutnya. Paling banyak {batas} langkah per tugas.
                        </p>
                    </div>
                </div>
                <form className={`ag-f ${form.errors.instruksi ? 'err' : ''}`} onSubmit={kirim}>
                    <label htmlFor="ag-in" className="sr-only">
                        Perintah untuk agen
                    </label>
                    <textarea
                        id="ag-in"
                        ref={ta}
                        rows={2}
                        value={form.data.instruksi}
                        onChange={(e) => (form.setData('instruksi', e.target.value), form.errors.instruksi && form.clearErrors())}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                kirim();
                            }
                        }}
                        maxLength={200}
                        placeholder={contoh[0]}
                        aria-invalid={form.errors.instruksi ? true : undefined}
                        aria-describedby={form.errors.instruksi ? 'ag-e' : 'ag-h'}
                        disabled={Boolean(jalan)}
                    />
                    <button type="submit" className="btn acc ag-go" disabled={form.processing || Boolean(jalan) || !form.data.instruksi.trim()}>
                        {form.processing ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="sparkles" />}
                        Jalankan
                    </button>
                </form>
                {form.errors.instruksi ? (
                    <p className="ag-e" id="ag-e" role="alert">
                        <Ikon nama="circle-alert" />
                        {form.errors.instruksi}
                    </p>
                ) : jalan ? (
                    <p className="ag-h" id="ag-h">
                        Agen sedang mengerjakan tugas #{jalan.id}.{' '}
                        <Link href={route('agen.show', jalan.id)} className="ag-l">
                            Lihat agen bekerja
                        </Link>
                    </p>
                ) : (
                    <p className="ag-h" id="ag-h">
                        Enter untuk menjalankan, Shift + Enter untuk baris baru.
                    </p>
                )}
                <div className="ag-chips" role="group" aria-label="Contoh perintah">
                    {contoh.map((c) => (
                        <button key={c} type="button" className="ag-chip" onClick={() => pakai(c)} disabled={Boolean(jalan)}>
                            <Ikon nama={/kirim/i.test(c) ? 'motorbike' : 'receipt-text'} />
                            {c}
                        </button>
                    ))}
                </div>
            </section>

            {menunggu && !jalan && (
                <div className="hand ag-hand">
                    <span className="tile"><Ikon nama="stamp" /></span>
                    <div>
                        <b>Tugas #{menunggu.id} menunggu keputusan Ibu</b>
                        <small>{menunggu.hasil}</small>
                    </div>
                    <Link className="btn acc" href={route('persetujuan.index')}>
                        Buka persetujuan
                        <Ikon nama="arrow-right" />
                    </Link>
                </div>
            )}

            <section className="card ag-rw" aria-labelledby="ag-r">
                <div className="ch">
                    <span className="tile"><Ikon nama="list-checks" /></span>
                    <div>
                        <h2 id="ag-r">Riwayat tugas</h2>
                        <small>Setiap tugas menyimpan langkah, data, dan hasilnya. Buka untuk melihat jejak kerjanya.</small>
                    </div>
                </div>
                {tugas.length === 0 ? (
                    <Kosong ikon="sparkles" judul="Belum ada tugas" kecil>
                        Tulis perintah pertama di atas, misalnya "{contoh[0]}".
                    </Kosong>
                ) : (
                    <ol className="ag-l2">
                        {tugas.map((t) => {
                            const s = STATUS_TUGAS[t.status] ?? STATUS_TUGAS.selesai;
                            return (
                                <li key={t.id}>
                                    <Link href={route('agen.show', t.id)} className={`ag-t ${t.status}`}>
                                        <span className="ag-n">#{t.id}</span>
                                        <span className="ag-tx">
                                            <b>{t.instruksi}</b>
                                            <small>{t.hasil || (t.status === 'jalan' ? 'Agen sedang bekerja…' : '')}</small>
                                        </span>
                                        <span className={`pl ${s.kelas}`}>
                                            <Ikon nama={s.ikon} className={t.status === 'jalan' ? 'pg-spin' : undefined} />
                                            {s.label}
                                        </span>
                                        <span className="bud2 ag-bud" aria-label={`${t.langkah} dari ${batas} langkah`}>
                                            <span className="s" aria-hidden="true">
                                                {Array.from({ length: batas }, (_, i) => (
                                                    <i key={i} className={i < t.langkah ? 'on' : t.status === 'gagal' && i === t.langkah ? 'ag-x' : 'free'} />
                                                ))}
                                            </span>
                                            {t.langkah}/{batas}
                                        </span>
                                        <time dateTime={t.mulai.replace(' ', 'T')}>
                                            {tanggalSedang(t.mulai.slice(0, 10), 2026)}
                                            <small>{t.mulai.slice(11, 16).replace(':', '.')}</small>
                                        </time>
                                        <Ikon nama="chevron-right" className="ag-cv" />
                                    </Link>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </section>
        </TakarLayout>
    );
}
