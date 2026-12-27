import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon from '@/Components/Takar/Ikon';
import { Konfirmasi } from '@/Components/Takar/Lembar';
import { GagalSimpan, Kolom, Masukan } from '@/Components/Takar/Isian';
import { KepalaHalaman } from '@/Components/Takar/Halaman';
import { useKirimForm } from '@/lib/kirim';
import { usePanggil } from '@/lib/format';

/**
 * Akun (/akun): email dan kata sandi untuk masuk, serta hapus akun. Kiri dua formulir kecil, kanan hapus akun.
 * Akun demo: email buatan dan kata sandi acak, jadi hanya keterangan yang tampil; datanya bisa dimulai ulang dari menu akun.
 */
export default function AkunEdit({ akun }) {
    return (
        <TakarLayout halaman="akun" judul="Akun">
            <KepalaHalaman judul="Akun">Email dan kata sandi untuk masuk ke Takar.</KepalaHalaman>
            <div className="grid ak">
                <div className="c7 ak-kiri">
                    <KartuEmail akun={akun} />
                    {akun.demo ? <KartuDemo /> : <KartuSandi />}
                </div>
                {!akun.demo && (
                    <div className="c5">
                        <KartuHapus />
                    </div>
                )}
            </div>
        </TakarLayout>
    );
}

function KepalaKartu({ ikon, id, judul, children, bahaya = false }) {
    return (
        <div className="ch">
            <span className={`tile ${bahaya ? 'ak-bh' : ''}`}>
                <Ikon nama={ikon} />
            </span>
            <div>
                <h2 id={id}>{judul}</h2>
                <small>{children}</small>
            </div>
        </div>
    );
}

function KartuEmail({ akun }) {
    const panggil = usePanggil();
    const form = useForm({ email: akun.email, current_password: '' });
    const [kirim, gagal] = useKirimForm();
    // Kata sandi diminta hanya setelah alamatnya diubah: sesi yang tertinggal login tidak bisa mengganti email diam-diam.
    const berubah = form.data.email.trim().toLowerCase() !== akun.email;
    const simpan = (e) => {
        e.preventDefault();
        kirim(form, 'patch', route('akun.update'), { onError: () => form.reset('current_password') });
    };
    return (
        <form className="card" aria-labelledby="ak-e" onSubmit={simpan} noValidate>
            <KepalaKartu ikon="mail" id="ak-e" judul="Email">
                Dipakai untuk masuk dan untuk tautan atur ulang kata sandi.
            </KepalaKartu>
            <GagalSimpan jenis={gagal} onCobaLagi={simpan} />
            <Kolom
                label="Alamat email"
                galat={form.errors.email}
                petunjuk={
                    akun.demo
                        ? 'Akun demo memakai alamat buatan, jadi tidak bisa diganti.'
                        : `Setelah diganti, Takar terkunci sampai ${panggil} membuka tautan verifikasi yang kami kirim ke alamat baru.`
                }
            >
                {(a) => (
                    <Masukan
                        {...a}
                        type="email"
                        awal={<Ikon nama="mail" />}
                        value={form.data.email}
                        onChange={(e) => form.setData('email', e.target.value)}
                        autoComplete="email"
                        disabled={akun.demo}
                    />
                )}
            </Kolom>
            {!akun.demo && berubah && (
                <Kolom label="Kata sandi sekarang" galat={form.errors.current_password} petunjuk="Untuk memastikan yang mengganti email adalah pemilik akun.">
                    {(a) => (
                        <MasukanSandi
                            {...a}
                            value={form.data.current_password}
                            onChange={(e) => (form.setData('current_password', e.target.value), form.clearErrors('current_password'))}
                            autoComplete="current-password"
                        />
                    )}
                </Kolom>
            )}
            {!akun.demo && (
                <div className="ak-a">
                    <button type="submit" className="btn ink" disabled={!berubah || !form.data.current_password || form.processing}>
                        {form.processing ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="check" />}
                        Simpan email
                    </button>
                </div>
            )}
        </form>
    );
}

/** Kotak kata sandi dengan tombol tampilkan/sembunyikan. */
function MasukanSandi({ value, onChange, autoComplete, ...a }) {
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

function KartuSandi() {
    const form = useForm({ current_password: '', password: '', password_confirmation: '' });
    const [kirim, gagal] = useKirimForm();
    const ubah = (k, v) => {
        form.setData(k, v);
        if (form.errors[k]) form.clearErrors(k);
    };
    const simpan = (e) => {
        e.preventDefault();
        kirim(form, 'put', route('password.update'), { onSuccess: () => form.reset(), onError: () => form.reset('password', 'password_confirmation') });
    };
    const lengkap = form.data.current_password && form.data.password && form.data.password_confirmation;
    return (
        <form className="card" aria-labelledby="ak-s" onSubmit={simpan} noValidate>
            <KepalaKartu ikon="key-round" id="ak-s" judul="Kata sandi">
                Ganti bila kata sandi pernah dipakai di tempat lain atau diketahui orang.
            </KepalaKartu>
            <GagalSimpan jenis={gagal} onCobaLagi={simpan} />
            <Kolom label="Kata sandi sekarang" galat={form.errors.current_password}>
                {(a) => (
                    <MasukanSandi
                        {...a}
                        value={form.data.current_password}
                        onChange={(e) => ubah('current_password', e.target.value)}
                        autoComplete="current-password"
                    />
                )}
            </Kolom>
            <div className="pg-f2">
                <Kolom label="Kata sandi baru" galat={form.errors.password} petunjuk="Paling sedikit 8 huruf.">
                    {(a) => <MasukanSandi {...a} value={form.data.password} onChange={(e) => ubah('password', e.target.value)} autoComplete="new-password" />}
                </Kolom>
                <Kolom label="Ulangi kata sandi baru" galat={form.errors.password_confirmation}>
                    {(a) => (
                        <MasukanSandi
                            {...a}
                            value={form.data.password_confirmation}
                            onChange={(e) => ubah('password_confirmation', e.target.value)}
                            autoComplete="new-password"
                        />
                    )}
                </Kolom>
            </div>
            <div className="ak-a">
                <button type="submit" className="btn ink" disabled={!lengkap || form.processing}>
                    {form.processing ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="check" />}
                    Ganti kata sandi
                </button>
            </div>
        </form>
    );
}

function KartuDemo() {
    return (
        <section className="card" aria-labelledby="ak-d">
            <KepalaKartu ikon="sparkles" id="ak-d" judul="Akun demo">
                Kata sandi akun demo dibuat acak dan tidak dipakai. Akun ini terhapus otomatis 7 hari setelah dibuat. Untuk mengembalikan data contoh, pilih
                Mulai ulang data demo di menu akun.
            </KepalaKartu>
        </section>
    );
}

function KartuHapus() {
    const [buka, setBuka] = useState(false);
    const form = useForm({ password: '' });
    const tutup = () => {
        if (form.processing) return;
        setBuka(false);
        form.reset();
        form.clearErrors();
    };
    // Enter dua kali tidak mengirim dua permintaan (yang kedua akan bertemu sesi yang sudah diganti).
    const hapus = () => !form.processing && form.delete(route('akun.destroy'), { preserveScroll: true, onError: () => form.reset() });
    return (
        <section className="card" aria-labelledby="ak-h">
            <KepalaKartu ikon="trash-2" id="ak-h" judul="Hapus akun" bahaya>
                Semua produk, toko, kiriman, laporan sisa, tagihan, foto nota, dan riwayat ikut terhapus. Tidak bisa dibatalkan.
            </KepalaKartu>
            <div className="ak-a">
                <button type="button" className="btn w ak-hb" onClick={() => setBuka(true)}>
                    <Ikon nama="trash-2" />
                    Hapus akun
                </button>
            </div>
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
        </section>
    );
}
