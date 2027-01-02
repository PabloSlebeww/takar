import { Link, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import Ikon from '@/Components/Takar/Ikon';
import LayarAkun, { IsianAkun } from '@/Components/Takar/LayarAkun';
import HapusAkun from '@/Components/Takar/HapusAkun';

export default function VerifyEmail({ status }) {
    const { auth } = usePage().props;
    const kirimUlang = useForm({});
    const ganti = useForm({ email: '', current_password: '' });
    const [mengganti, setMengganti] = useState(false);
    const [hapus, setHapus] = useState(false);
    const terkirim = status === 'verification-link-sent' || status === 'email-diganti';
    const sibuk = kirimUlang.processing || ganti.processing;

    const kirim = (e) => {
        e.preventDefault();
        kirimUlang.post(route('verification.send'));
    };
    const simpanEmail = (e) => {
        e.preventDefault();
        ganti.patch(route('verification.ganti-email'), { preserveScroll: true, onSuccess: () => (setMengganti(false), ganti.reset()) });
    };

    return (
        <LayarAkun
            judul={mengganti ? 'Ganti email' : 'Pastikan email Anda'}
            sub={
                mengganti
                    ? 'Tulis alamat yang benar. Tautan baru dikirim ke alamat itu.'
                    : `Takar sudah mengirim tautan ke ${auth.user.email}. Ketuk tautan itu untuk membuka Takar.`
            }
            kalimat="Email ini dipakai bila lupa kata sandi."
            teks="Karena itu Takar memastikan alamatnya benar milik Anda sebelum data usaha dibuka."
            keadaan={sibuk ? 'work' : Object.keys(ganti.errors).length ? 'warn' : terkirim ? 'happy' : 'idle'}
            isi={terkirim ? 0.9 : 0.7}
            status={
                mengganti
                    ? null
                    : // Subjudul sudah menyebut tautan dikirim ke alamat mana; status hanya menambah yang baru.
                      status === 'email-diganti'
                      ? 'Email sudah diganti. Tidak ada di kotak masuk? Cek folder spam.'
                      : status === 'verification-link-sent'
                        ? 'Tautan dikirim ulang. Tidak ada di kotak masuk? Cek folder spam.'
                        : null
            }
        >
            {mengganti ? (
                <form onSubmit={simpanEmail} className="msk-form" noValidate>
                    <IsianAkun
                        form={ganti}
                        nama="email"
                        label="Email baru"
                        ikon="mail"
                        input={{ type: 'email', autoComplete: 'email', placeholder: 'nama@contoh.com', autoFocus: true }}
                    />
                    <IsianAkun
                        form={ganti}
                        nama="current_password"
                        label="Kata sandi"
                        ikon="lock"
                        input={{ type: 'password', autoComplete: 'current-password', placeholder: 'Kata sandi akun ini' }}
                    />
                    <button type="submit" className="btn ink lg msk-go" disabled={ganti.processing}>
                        {ganti.processing ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="send" />}
                        {ganti.processing ? 'Menyimpan…' : 'Simpan dan kirim tautan'}
                    </button>
                </form>
            ) : (
                <form onSubmit={kirim} className="msk-form" noValidate>
                    <button type="submit" className="btn ink lg msk-go" disabled={kirimUlang.processing}>
                        {kirimUlang.processing ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="send" />}
                        {kirimUlang.processing ? 'Mengirim…' : 'Kirim ulang tautan'}
                    </button>
                </form>
            )}
            <p className="msk-daftar">
                {mengganti ? (
                    <button type="button" className="lnk" onClick={() => (setMengganti(false), ganti.clearErrors())}>
                        Batal, pakai {auth.user.email}
                    </button>
                ) : (
                    <>
                        Salah email?{' '}
                        <button type="button" className="lnk" onClick={() => setMengganti(true)}>
                            Ganti email
                        </button>
                        {', '}
                        <Link href={route('logout')} method="post" as="button" className="lnk">
                            keluar
                        </Link>
                        {', atau '}
                        <button type="button" className="lnk" onClick={() => setHapus(true)}>
                            hapus akun
                        </button>
                    </>
                )}
            </p>
            <HapusAkun buka={hapus} onTutup={() => setHapus(false)} />
        </LayarAkun>
    );
}
