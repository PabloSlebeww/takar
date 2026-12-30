import { Head, Link, useForm } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import Ikon from '@/Components/Takar/Ikon';
import AgentMascot, { TakarLogo } from '@/Components/Takar/AgentMascot';
import { Kolom } from '@/Components/Takar/Isian';

const batas = (n) => Math.max(-1, Math.min(1, n));

/**
 * Login (DESIGN.md §6.1): panggung malam dengan Warung Takar 3D (lib/tiga/warung.js, layar ≥ 900px).
 * Rolling door = takaran form, maskot agen menjaga di balik etalase dan menanggapi lewat gelembung ucapan.
 * Selama 3D dimuat, di HP/tablet, atau bila WebGL tidak ada: maskot 2D besar yang isinya naik seiring form terisi.
 * Kanan: kartu "Masuk ke Takar", lalu "Coba demo" (akun demo sendiri per pengunjung) dan tautan daftar akun.
 */
export default function Login({ status, canResetPassword }) {
    const form = useForm({ email: '', password: '', remember: false });
    const [lihat, setLihat] = useState(false);
    const [fokus, setFokus] = useState(null);
    const [gagal, setGagal] = useState(0);
    const [salah, setSalah] = useState(false);
    const demo = useForm({});
    const [tiga, setTiga] = useState(false);
    const tombol = useRef(null);
    const bot = useRef(null);
    const panggung = useRef(null);
    const pusat = useRef(null);
    const wadahUcapan = useRef(null);
    const warung = useRef(null);

    const { email, password } = form.data;
    const emailOk = /\S+@\S+\.\S+/.test(email);

    // Maskot 2D: mata mengikuti kursor; masukan terbaru (kursor atau ketikan) yang menang.
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
        let raf = 0;
        const gerak = (e) => {
            if (!bot.current) return;
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => {
                if (!bot.current) return;
                const r = bot.current.getBoundingClientRect();
                bot.current.style.setProperty('--mx', batas((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2.2)).toFixed(3));
                bot.current.style.setProperty('--my', batas((e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2.2)).toFixed(3));
            });
        };
        window.addEventListener('pointermove', gerak, { passive: true });
        return () => {
            window.removeEventListener('pointermove', gerak);
            cancelAnimationFrame(raf);
        };
    }, []);

    // Warung 3D: hanya layar lebar, dimuat setelah halaman tampil, dibuang bersih saat halaman ditinggal.
    useEffect(() => {
        if (!window.matchMedia('(min-width: 900px)').matches || navigator.connection?.saveData) return undefined;
        let hidup = true;
        let w = null;
        const mulai = () => {
            import('@/lib/tiga/warung.js')
                .then(({ buatWarung }) => {
                    if (!hidup || !panggung.current) return;
                    w = buatWarung({
                        panggung: panggung.current,
                        pusat: pusat.current,
                        gelembung: wadahUcapan.current,
                        hemat: (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4,
                        gerakKurang: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
                    });
                    if (!w) return;
                    warung.current = w;
                    return w.siap.then(() => {
                        if (!hidup) return;
                        panggung.current?.setAttribute('data-siap', '');
                        setTiga(true);
                    });
                })
                .catch(() => {});
        };
        const t = setTimeout(mulai, 60);
        return () => {
            hidup = false;
            clearTimeout(t);
            warung.current = null;
            w?.buang();
        };
    }, []);

    // Saat mengetik email, mata menyusuri tulisan ke arah kartu form.
    useEffect(() => {
        if (fokus !== 'email') return;
        const x = 0.15 + Math.min(email.length / 26, 1) * 0.85;
        bot.current?.style.setProperty('--mx', x.toFixed(3));
        bot.current?.style.setProperty('--my', '0.35');
        warung.current?.atur({ tatap: { x: 0.35 + x * 0.65, y: 0.15 } });
    }, [fokus, email, gagal]);

    // Gagal masuk: maskot menggeleng. Kelas dipasang ulang supaya animasi diputar lagi tanpa memasang ulang maskot.
    useEffect(() => {
        const el = bot.current;
        if (!gagal || !el) return;
        el.classList.remove('goyang');
        void el.offsetWidth;
        el.classList.add('goyang');
    }, [gagal]);

    const ubah = (k, v) => {
        form.setData(k, v);
        setSalah(false);
    };

    const masuk = (e) => {
        e.preventDefault();
        form.post(route('login'), {
            onError: () => {
                setGagal((g) => g + 1);
                setSalah(true);
            },
            onFinish: () => form.reset('password'),
        });
    };

    // Takaran 2D: kosong 18%, email +32%, kata sandi +32%, saat masuk hampir penuh.
    const isi = form.processing ? 0.96 : 0.18 + (emailOk ? 0.32 : Math.min(email.length / 20, 1) * 0.16) + Math.min(password.length / 8, 1) * 0.32;
    // Takaran 3D (rolling door): terbuka setengah saat kosong, email +20%, kata sandi +20%.
    const buka = 0.5 + (emailOk ? 0.2 : Math.min(email.length / 20, 1) * 0.1) + Math.min(password.length / 8, 1) * 0.2;
    const siap = emailOk && password.length > 0;
    const keadaan = form.processing ? 'work' : salah ? 'warn' : fokus === 'password' && !lihat ? 'tutup' : siap && !fokus ? 'happy' : 'idle';
    const mata3d = form.processing ? 'happy' : salah ? 'warn' : fokus === 'password' ? (lihat ? 'intip' : 'tutup') : siap && !fokus ? 'happy' : 'idle';

    useEffect(() => {
        warung.current?.atur({ buka, mata: mata3d, masuk: form.processing, gagal });
    }, [buka, mata3d, form.processing, gagal, tiga]);

    let ucapan = 'Selamat datang. Toko sudah saya siapkan, tinggal dibuka.';
    if (form.processing) ucapan = 'Sebentar, saya buka tokonya…';
    else if (salah) ucapan = 'Ada yang belum pas. Coba cek lagi.';
    else if (fokus === 'password') ucapan = lihat ? 'Kata sandinya terlihat. Pastikan tidak ada yang mengintip.' : 'Saya tutup mata dulu.';
    else if (demo.processing) ucapan = 'Sebentar, toko contoh sedang saya siapkan…';
    else if (siap) ucapan = 'Siap. Tekan Masuk, tokonya saya buka.';
    else if (fokus === 'email' && email) ucapan = 'Emailnya saya catat.';

    return (
        <main className="takar msk">
            <Head title="Masuk" />

            <div ref={panggung} className={`msk-p ${tiga ? 'tiga' : ''} ${tiga && form.processing ? 'pergi' : ''}`}>
                <section className="msk-a" aria-labelledby="msk-kal">
                    <div className="msk-merk">
                        <TakarLogo />
                        <b>Takar</b>
                    </div>

                    <div ref={pusat} className="msk-pg" aria-hidden="true">
                        <div ref={wadahUcapan} className="msk-ucw">
                            <p className="msk-uc" key={ucapan}>
                                {ucapan}
                            </p>
                        </div>
                        <div ref={bot} className="msk-bot" data-intip={fokus === 'password' && lihat ? '' : undefined}>
                            <AgentMascot size={300} state={keadaan} fill={isi} glow />
                        </div>
                        <span className="msk-bayang" />
                        <span className="msk-tk">
                            <i style={{ '--isi': isi }} />
                            Takaran {Math.round(isi * 100)}%
                        </span>
                    </div>

                    <div className="msk-isi">
                        <h2 id="msk-kal">Takar menghitung, <span className="msk-utuh">Anda yang memutuskan.</span></h2>
                        <p>Catatan titipan untuk usaha kue rumahan, dari sisa di rak toko sampai tagihan yang terkirim lewat WhatsApp.</p>
                    </div>
                </section>

                <section className="msk-f">
                    <div className="msk-k">
                        <h1>Masuk ke Takar</h1>
                        <p className="msk-sub">Pakai email dan kata sandi akun usaha.</p>

                        {status && (
                            <p className="msk-st" role="status">
                                <Ikon nama="circle-check" />
                                {status}
                            </p>
                        )}

                        <form onSubmit={masuk} className="msk-form" noValidate>
                            <Kolom label="Email" galat={form.errors.email}>
                                {(a) => (
                                    <div className="in">
                                        <Ikon nama="mail" className="in-i" />
                                        <input
                                            {...a}
                                            type="email"
                                            name="email"
                                            value={email}
                                            onChange={(e) => ubah('email', e.target.value)}
                                            onFocus={() => setFokus('email')}
                                            onBlur={() => setFokus(null)}
                                            autoComplete="username"
                                            placeholder="nama@contoh.com"
                                            autoFocus
                                        />
                                    </div>
                                )}
                            </Kolom>

                            <Kolom label="Kata sandi" galat={form.errors.password}>
                                {(a) => (
                                    <div className="in">
                                        <Ikon nama="key-round" className="in-i" />
                                        <input
                                            {...a}
                                            type={lihat ? 'text' : 'password'}
                                            name="password"
                                            value={password}
                                            onChange={(e) => ubah('password', e.target.value)}
                                            onFocus={() => setFokus('password')}
                                            onBlur={() => setFokus(null)}
                                            autoComplete="current-password"
                                        />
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
                                    </div>
                                )}
                            </Kolom>

                            <div className="msk-baris">
                                <label className="msk-ingat">
                                    <input type="checkbox" checked={form.data.remember} onChange={(e) => form.setData('remember', e.target.checked)} />
                                    <span className="msk-cb" aria-hidden="true">
                                        <Ikon nama="check" />
                                    </span>
                                    Tetap masuk di perangkat ini
                                </label>
                                {canResetPassword && (
                                    <Link href={route('password.request')} className="lnk msk-lupa">
                                        Lupa kata sandi?
                                    </Link>
                                )}
                            </div>

                            <button ref={tombol} type="submit" className="btn ink lg msk-go" disabled={form.processing}>
                                {form.processing ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="log-in" />}
                                {form.processing ? 'Masuk…' : 'Masuk'}
                            </button>
                        </form>

                        <div className="msk-atau" aria-hidden="true">
                            <span>atau</span>
                        </div>
                        <form
                            className="msk-coba"
                            onSubmit={(e) => {
                                e.preventDefault();
                                demo.post(route('demo.mulai'));
                            }}
                        >
                            <button type="submit" className="btn acc lg" disabled={demo.processing}>
                                {demo.processing ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="sparkles" />}
                                {demo.processing ? 'Menyiapkan demo…' : 'Coba demo'}
                            </button>
                            <p>Akun contoh berisi 15 toko, khusus untuk Anda. Terhapus otomatis setelah 7 hari.</p>
                            {demo.errors && Object.values(demo.errors)[0] && <p className="msk-gal">{Object.values(demo.errors)[0]}</p>}
                        </form>
                        <p className="msk-daftar">
                            Belum punya akun?{' '}
                            <Link href={route('register')} className="lnk">
                                Daftar akun
                            </Link>
                        </p>
                    </div>
                </section>
            </div>
        </main>
    );
}
