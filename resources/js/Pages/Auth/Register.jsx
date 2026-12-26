import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import Ikon from '@/Components/Takar/Ikon';
import AgentMascot, { TakarLogo } from '@/Components/Takar/AgentMascot';
import { Kolom } from '@/Components/Takar/Isian';

/**
 * Daftar akun (gaya halaman Masuk, tanpa 3D): kiri maskot yang takarannya naik seiring form terisi,
 * kanan kartu "Daftar akun Takar". Sesudah daftar, orientasi (/mulai) melengkapi data usaha.
 */
export default function Register() {
    const form = useForm({ name: '', email: '', password: '', password_confirmation: '' });
    const [lihat, setLihat] = useState(false);
    const { name, email, password, password_confirmation: ulang } = form.data;
    const e = form.errors;

    const terisi = [name.trim(), /\S+@\S+\.\S+/.test(email), password.length >= 8, ulang && ulang === password].filter(Boolean).length;
    const isi = form.processing ? 0.96 : 0.18 + terisi * 0.19;
    const keadaan = form.processing ? 'work' : Object.keys(e).length ? 'warn' : terisi === 4 ? 'happy' : 'idle';

    const kirim = (ev) => {
        ev.preventDefault();
        form.post(route('register'), { onFinish: () => form.reset('password', 'password_confirmation') });
    };

    const kolom = (nama, label, props, galat) => (
        <Kolom label={label} galat={galat}>
            {(a) => (
                <div className="in">
                    <Ikon nama={props.ikon} className="in-i" />
                    <input {...a} name={nama} value={form.data[nama]} onChange={(x) => form.setData(nama, x.target.value)} {...props.input} />
                    {props.mata && (
                        <button
                            type="button"
                            className="msk-mata"
                            onMouseDown={(x) => x.preventDefault()}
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

    return (
        <main className="takar msk">
            <Head title="Daftar akun" />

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
                        <span className="msk-tk">
                            <i style={{ '--isi': isi }} />
                            Takaran {Math.round(isi * 100)}%
                        </span>
                    </div>

                    <div className="msk-isi">
                        <h2 id="msk-kal">Mulai dari nol, dalam lima menit.</h2>
                        <p>Sesudah daftar, Takar menanyakan nama usaha, satu produk, dan satu toko. Setelah itu kiriman dan tagihan bisa langsung dicatat.</p>
                    </div>
                </section>

                <section className="msk-f">
                    <div className="msk-k">
                        <h1>Daftar akun Takar</h1>
                        <p className="msk-sub">
                            Sudah punya akun?{' '}
                            <Link href={route('login')} className="lnk">
                                Masuk
                            </Link>
                        </p>

                        <form onSubmit={kirim} className="msk-form" noValidate>
                            {kolom('name', 'Nama pemilik', { ikon: 'user-round', input: { autoComplete: 'name', autoFocus: true, maxLength: 255 } }, e.name)}
                            {kolom(
                                'email',
                                'Email',
                                { ikon: 'mail', input: { type: 'email', autoComplete: 'username', placeholder: 'nama@contoh.com' } },
                                e.email,
                            )}
                            {kolom(
                                'password',
                                'Kata sandi',
                                { ikon: 'key-round', mata: true, input: { type: lihat ? 'text' : 'password', autoComplete: 'new-password' } },
                                e.password,
                            )}
                            {kolom(
                                'password_confirmation',
                                'Ulangi kata sandi',
                                { ikon: 'key-round', input: { type: lihat ? 'text' : 'password', autoComplete: 'new-password' } },
                                e.password_confirmation,
                            )}
                            <p className="msk-pt">Paling sedikit 8 huruf.</p>

                            <button type="submit" className="btn ink lg msk-go" disabled={form.processing}>
                                {form.processing ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="user-round-plus" />}
                                {form.processing ? 'Mendaftar…' : 'Daftar'}
                            </button>
                        </form>
                    </div>
                </section>
            </div>
        </main>
    );
}
