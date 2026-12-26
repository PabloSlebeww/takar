import { Link, useForm, usePage } from '@inertiajs/react';
import Ikon from '@/Components/Takar/Ikon';
import LayarAkun from '@/Components/Takar/LayarAkun';

export default function VerifyEmail({ status }) {
    const { auth } = usePage().props;
    const form = useForm({});
    const terkirim = status === 'verification-link-sent';
    const kirim = (e) => {
        e.preventDefault();
        form.post(route('verification.send'));
    };

    return (
        <LayarAkun
            judul="Pastikan email Anda"
            sub={`Takar sudah mengirim tautan ke ${auth.user.email}. Ketuk tautan itu untuk membuka Takar.`}
            kalimat="Email ini dipakai bila lupa kata sandi."
            teks="Karena itu Takar memastikan alamatnya benar milik Anda sebelum data usaha dibuka."
            keadaan={form.processing ? 'work' : terkirim ? 'happy' : 'idle'}
            isi={terkirim ? 0.9 : 0.7}
            status={terkirim ? 'Tautan baru sudah dikirim. Cek kotak masuk atau folder spam.' : null}
        >
            <form onSubmit={kirim} className="msk-form" noValidate>
                <button type="submit" className="btn ink lg msk-go" disabled={form.processing}>
                    {form.processing ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="send" />}
                    {form.processing ? 'Mengirim…' : 'Kirim ulang tautan'}
                </button>
            </form>
            <p className="msk-daftar">
                Salah email?{' '}
                <Link href={route('profile.edit')} className="lnk">
                    Ganti email
                </Link>
                {' atau '}
                <Link href={route('logout')} method="post" as="button" className="lnk">
                    keluar
                </Link>
            </p>
        </LayarAkun>
    );
}
