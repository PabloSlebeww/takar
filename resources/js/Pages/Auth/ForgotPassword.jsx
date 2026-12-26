import { Link, useForm } from '@inertiajs/react';
import Ikon from '@/Components/Takar/Ikon';
import LayarAkun, { IsianAkun } from '@/Components/Takar/LayarAkun';

export default function ForgotPassword({ status }) {
    const form = useForm({ email: '' });
    const kirim = (e) => {
        e.preventDefault();
        form.post(route('password.email'));
    };

    return (
        <LayarAkun
            judul="Lupa kata sandi"
            sub="Tulis email akun. Takar mengirim tautan untuk membuat kata sandi baru."
            kalimat="Data usaha tetap aman."
            teks="Kata sandi baru hanya bisa dibuat dari tautan yang dikirim ke email akun. Kiriman, laporan, dan tagihan tidak berubah."
            keadaan={form.processing ? 'work' : status ? 'happy' : Object.keys(form.errors).length ? 'warn' : 'idle'}
            isi={status ? 0.9 : 0.4}
            status={status}
        >
            <form onSubmit={kirim} className="msk-form" noValidate>
                <IsianAkun
                    form={form}
                    nama="email"
                    label="Email"
                    ikon="mail"
                    input={{ type: 'email', autoComplete: 'username', placeholder: 'nama@contoh.com', autoFocus: true }}
                />
                <button type="submit" className="btn ink lg msk-go" disabled={form.processing}>
                    {form.processing ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="send" />}
                    {form.processing ? 'Mengirim…' : status ? 'Kirim lagi' : 'Kirim tautan'}
                </button>
            </form>
            <p className="msk-daftar">
                <Link href={route('login')} className="lnk">
                    Kembali ke halaman masuk
                </Link>
            </p>
        </LayarAkun>
    );
}
