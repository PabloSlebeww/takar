import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import Ikon from '@/Components/Takar/Ikon';
import { Konfirmasi } from '@/Components/Takar/Lembar';
import { Kolom, Masukan } from '@/Components/Takar/Isian';

/** Kotak kata sandi dengan tombol tampilkan/sembunyikan. */
export function MasukanSandi({ value, onChange, autoComplete, ...a }) {
    const [lihat, setLihat] = useState(false);
    return (
        <Masukan
            {...a}
            type={lihat ? 'text' : 'password'}
            value={value}
            onChange={onChange}
            autoComplete={autoComplete}
            awal={<Ikon nama="key-round" />}
            akhir={
                <button
                    type="button"
                    className="ak-mata"
                    onClick={() => setLihat((v) => !v)}
                    aria-label={lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    aria-pressed={lihat}
                >
                    <Ikon nama={lihat ? 'eye-off' : 'eye'} />
                </button>
            }
        />
    );
}

/**
 * Dialog hapus akun dengan kata sandi. Dipakai di Akun, Orientasi, dan Verifikasi email (DELETE /akun cukup login),
 * jadi akun yang belum siap pun bisa dihapus pemiliknya.
 */
export default function HapusAkun({ buka, onTutup }) {
    const form = useForm({ password: '' });
    const tutup = () => {
        if (form.processing) return;
        onTutup();
        form.reset();
        form.clearErrors();
    };
    // Enter dua kali tidak mengirim dua permintaan (yang kedua akan bertemu sesi yang sudah diganti).
    const hapus = () => !form.processing && form.delete(route('akun.destroy'), { preserveScroll: true, onError: () => form.reset() });
    return (
        <Konfirmasi
            buka={buka}
            onTutup={tutup}
            ikon="trash-2"
            bahaya
            judul="Hapus akun dan semua datanya?"
            aksi={form.processing ? 'Menghapus…' : 'Hapus akun'}
            sibuk={form.processing || !form.data.password}
            onAksi={hapus}
        >
            <p>Data usaha dan foto nota dihapus permanen. Tulis kata sandi untuk memastikan.</p>
            <Kolom label="Kata sandi" galat={form.errors.password}>
                {(a) => (
                    <MasukanSandi
                        {...a}
                        value={form.data.password}
                        onChange={(e) => form.setData('password', e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && form.data.password && hapus()}
                        autoComplete="current-password"
                    />
                )}
            </Kolom>
        </Konfirmasi>
    );
}
