import { useForm } from '@inertiajs/react';
import Ikon from '@/Components/Takar/Ikon';
import LayarAkun, { IsianAkun } from '@/Components/Takar/LayarAkun';

export default function ResetPassword({ token, email }) {
    const form = useForm({ token, email, password: '', password_confirmation: '' });
    const kirim = (e) => {
        e.preventDefault();
        form.post(route('password.store'), { onFinish: () => form.reset('password', 'password_confirmation') });
    };

    return (
        <LayarAkun
            judul="Buat kata sandi baru"
            sub="Paling sedikit 8 huruf. Sesudah disimpan, masuk dengan kata sandi ini."
            kalimat="Satu langkah lagi."
            teks="Kata sandi lama tidak berlaku lagi setelah yang baru disimpan."
            keadaan={form.processing ? 'work' : Object.keys(form.errors).length ? 'warn' : 'idle'}
            isi={0.6}
        >
            <form onSubmit={kirim} className="msk-form" noValidate>
                <IsianAkun form={form} nama="email" label="Email" ikon="mail" input={{ type: 'email', autoComplete: 'username', readOnly: true }} />
                <IsianAkun
                    form={form}
                    nama="password"
                    label="Kata sandi baru"
                    ikon="key-round"
                    mata
                    input={{ autoComplete: 'new-password', autoFocus: true }}
                />
                <IsianAkun
                    form={form}
                    nama="password_confirmation"
                    label="Ulangi kata sandi baru"
                    ikon="key-round"
                    mata
                    input={{ autoComplete: 'new-password' }}
                />
                <button type="submit" className="btn ink lg msk-go" disabled={form.processing}>
                    {form.processing ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="check" />}
                    {form.processing ? 'Menyimpan…' : 'Simpan kata sandi'}
                </button>
            </form>
        </LayarAkun>
    );
}
