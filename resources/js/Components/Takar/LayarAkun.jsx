import { Head } from '@inertiajs/react';
import { useState } from 'react';
import Ikon from '@/Components/Takar/Ikon';
import AgentMascot, { TakarLogo } from '@/Components/Takar/AgentMascot';
import { Kolom } from '@/Components/Takar/Isian';

/**
 * Kerangka halaman akun (gaya Masuk dan Daftar, tanpa 3D): kiri maskot dan satu kalimat, kanan kartu form.
 * Dipakai Lupa kata sandi, Buat kata sandi baru, dan Pastikan email.
 */
export default function LayarAkun({ judulTab, judul, sub, kalimat, teks, keadaan = 'idle', isi = 0.4, status, children }) {
    return (
        <main className="takar msk">
            <Head title={judulTab ?? judul} />
            <div className="msk-p">
                <section className="msk-a" aria-labelledby="msk-kal">
                    <div className="msk-merk">
                        <TakarLogo />
                        <b>Takar</b>
                    </div>
                    <div className="msk-pg" aria-hidden="true">
                        <div className="msk-bot">
                            <AgentMascot size={300} state={keadaan} fill={isi} glow />
                        </div>
                        <span className="msk-bayang" />
                    </div>
                    <div className="msk-isi">
                        <h2 id="msk-kal">{kalimat}</h2>
                        <p>{teks}</p>
                    </div>
                </section>

                <section className="msk-f">
                    <div className="msk-k">
                        <h1>{judul}</h1>
                        {sub && <p className="msk-sub">{sub}</p>}
                        {status && (
                            <p className="msk-st" role="status">
                                <Ikon nama="circle-check" />
                                {status}
                            </p>
                        )}
                        {children}
                    </div>
                </section>
            </div>
        </main>
    );
}

/** Isian dengan ikon di kiri; `mata` menambah tombol tampilkan kata sandi. */
export function IsianAkun({ form, nama, label, ikon, mata = false, input = {} }) {
    const [lihat, setLihat] = useState(false);
    return (
        <Kolom label={label} galat={form.errors[nama]}>
            {(a) => (
                <div className="in">
                    <Ikon nama={ikon} className="in-i" />
                    <input
                        {...a}
                        name={nama}
                        value={form.data[nama]}
                        onChange={(e) => form.setData(nama, e.target.value)}
                        {...input}
                        type={mata ? (lihat ? 'text' : 'password') : (input.type ?? 'text')}
                    />
                    {mata && (
                        <button
                            type="button"
                            className="msk-mata"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => setLihat((v) => !v)}
                            aria-label={lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                            aria-pressed={lihat}
                        >
                            <Ikon nama={lihat ? 'eye-off' : 'eye'} />
                        </button>
                    )}
                </div>
            )}
        </Kolom>
    );
}
