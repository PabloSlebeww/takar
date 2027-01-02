import { useForm } from '@inertiajs/react';
import { useCallback, useMemo, useRef, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import AvatarPemilik from '@/Components/Takar/AvatarPemilik';
import BukaTutup from '@/Components/Takar/BukaTutup';
import Ikon from '@/Components/Takar/Ikon';
import Segmented from '@/Components/Takar/Segmented';
import { Konfirmasi } from '@/Components/Takar/Lembar';
import { GagalSimpan, Kolom, Masukan } from '@/Components/Takar/Isian';
import { KepalaHalaman } from '@/Components/Takar/Halaman';
import { tanggalPanjang, tanggalSedang, PILIHAN_SAPAAN } from '@/lib/format';
import { useJagaPerubahan, useKirimForm } from '@/lib/kirim';
import { GAYA, bacaPesan, bersihkan, gayaDari, susunPesan } from '@/lib/pesanTagihan';

const TEMPO = [3, 7, 14, 30];
const KOSONG = { pembuka: '', penutup: '' };
/** Contoh pratinjau untuk akun yang belum punya tagihan. */
const CONTOH = {
    pemilik: 'Bu Tini',
    toko: 'Warung Bu Tini',
    periode: 'bulan ini',
    rincian: '- Keripik singkong: 5 × Rp 10.000 = Rp 50.000',
    total: 'Rp 50.000',
    tanggalKirim: new Date().toISOString().slice(0, 10),
    tautan_nota: 'tautan nota toko',
};
const rapikanWa = (s) => {
    const d = String(s ?? '').replace(/\D/g, '');
    const n = d.startsWith('62') ? `0${d.slice(2)}` : d;
    return n.replace(/(\d{4})(\d{4})(\d{0,5})/, (_, a, b, c) => [a, b, c].filter(Boolean).join(' '));
};

/**
 * Pengaturan usaha: identitas di nota, WA pemilik, lama jatuh tempo, dan pesan tagihan.
 * Kanan: pratinjau ponsel yang berubah saat pemilik mengetik, memakai tagihan nyata terakhir sebagai contoh.
 */
export default function PengaturanEdit({ pengaturan, variabel, contoh: contohNyata, perubahanTerakhir }) {
    const contoh = contohNyata ?? CONTOH;
    const form = useForm({
        nama: pengaturan.nama,
        sapaan: pengaturan.sapaan,
        usaha: pengaturan.usaha,
        wa: rapikanWa(pengaturan.wa),
        tempoHari: pengaturan.tempoHari,
        pesanTagihan: pengaturan.pesanTagihan,
    });
    const [kirim, gagal] = useKirimForm();
    const [tinggal, setTinggal] = useState(null);
    // null = pesan lama yang ditulis bebas; tetap dipakai sampai pemilik memilih gaya.
    const tersimpan = useMemo(() => bacaPesan(pengaturan.pesanTagihan), [pengaturan.pesanTagihan]);
    const [isi, setIsi] = useState(tersimpan);
    const pembuka = useRef(null);
    // Kalimat terakhir tetap terlihat selama kotaknya menutup.
    const terakhir = useRef(KOSONG);
    if (isi) terakhir.current = isi;
    const tampil = terakhir.current;
    // Tulisan sendiri diingat, supaya mencoba gaya lain tidak menghapusnya.
    const [sendiri, setSendiri] = useState(tersimpan && gayaDari(tersimpan) === 'sendiri' ? tersimpan : null);
    const d = form.data;
    const e = form.errors;

    const minta = useCallback((lanjut) => setTinggal(() => lanjut), []);
    const izin = useJagaPerubahan(form.isDirty && !form.processing, minta);

    const ubah = (k, v) => {
        form.setData(k, v);
        if (form.errors[k]) form.clearErrors(k);
    };
    const pakai = (baru) => {
        setIsi(baru);
        ubah('pesanTagihan', baru ? susunPesan(baru) : pengaturan.pesanTagihan);
    };
    const tulis = (k, v) => {
        const baru = { ...isi, [k]: bersihkan(v) };
        pakai(baru);
        if (gayaDari(baru) === 'sendiri') setSendiri(baru);
    };
    const pilihGaya = (g) => {
        pakai(g.isi);
        if (g.kunci === 'sendiri') requestAnimationFrame(() => pembuka.current?.focus());
    };
    const batalkan = () => {
        form.reset();
        form.clearErrors();
        setIsi(tersimpan);
        setSendiri(tersimpan && gayaDari(tersimpan) === 'sendiri' ? tersimpan : null);
    };
    const gaya = isi ? gayaDari(isi) : 'lama';
    const pilihan = [
        ...GAYA.map((g) => ({ ...g, cuplik: g.pembuka || 'Langsung ke rincian tagihan.', isi: { pembuka: g.pembuka, penutup: g.penutup } })),
        { kunci: 'sendiri', label: 'Tulis sendiri', cuplik: sendiri?.pembuka.trim() || sendiri?.penutup.trim() || 'Kotaknya kosong, isi dengan kalimat sendiri.', isi: sendiri ?? KOSONG },
        !tersimpan && { kunci: 'lama', label: 'Pesan lama', cuplik: 'Pesan yang dulu ditulis sendiri.', isi: null },
    ].filter(Boolean);
    const simpan = (ev) => {
        ev?.preventDefault();
        izin.current = true;
        kirim(form, 'put', route('pengaturan.update'), {
            onSuccess: () => form.setDefaults(),
            onFinish: () => (izin.current = false),
        });
    };

    const jatuh = useMemo(() => {
        // Dihitung dalam UTC: tengah malam waktu lokal (WIB) lalu toISOString() mundur satu hari.
        const t = new Date(`${contoh.tanggalKirim}T00:00:00Z`);
        t.setUTCDate(t.getUTCDate() + Number(d.tempoHari));
        return t.toISOString().slice(0, 10);
    }, [contoh, d.tempoHari]);
    const nilai = { ...contoh, usaha: d.usaha || 'Nama usaha', jatuh_tempo: tanggalSedang(jatuh) };
    const potongan = useMemo(
        () =>
            d.pesanTagihan.split(/(\{[a-z_]+\})/g).map((s, i) => {
                const m = s.match(/^\{([a-z_]+)\}$/);
                if (!m) return s;
                if (!variabel.includes(m[1])) return <mark key={i} className="pg-asing">{s}</mark>;
                return <span key={i} className="pg-isi">{nilai[m[1]] ?? s}</span>;
            }),
        [d.pesanTagihan, nilai, variabel],
    );

    return (
        <TakarLayout halaman="pengaturan" judul="Pengaturan">
            <KepalaHalaman judul="Pengaturan">
                {perubahanTerakhir && <>Terakhir diubah {tanggalPanjang(perubahanTerakhir.slice(0, 10))}</>}
            </KepalaHalaman>

            <form className="grid pg" onSubmit={simpan} noValidate>
                <div className="c7 pg-kiri">
                    <GagalSimpan jenis={gagal} onCobaLagi={simpan} />

                    <section className="card" aria-labelledby="pg-u">
                        <div className="ch">
                            <span className="tile"><Ikon nama="store" /></span>
                            <div>
                                <h2 id="pg-u">Usaha</h2>
                                <small>Tampil di nota, surat jalan, dan pesan tagihan</small>
                            </div>
                        </div>
                        <div className="pg-id">
                            <AvatarPemilik className="pg-av" />
                            <div className="pg-f2">
                                <Kolom label="Nama pemilik" galat={e.nama}>
                                    {(a) => <Masukan {...a} value={d.nama} onChange={(x) => ubah('nama', x.target.value)} maxLength={40} autoComplete="name" />}
                                </Kolom>
                                <Kolom label="Nama usaha" galat={e.usaha}>
                                    {(a) => <Masukan {...a} value={d.usaha} onChange={(x) => ubah('usaha', x.target.value)} maxLength={60} />}
                                </Kolom>
                            </div>
                        </div>
                        <div className="pg-sapa">
                            <span id="pg-sapa">Sapaan di aplikasi</span>
                            <Segmented
                                label="Sapaan di aplikasi"
                                value={d.sapaan}
                                onChange={(v) => ubah('sapaan', v)}
                                options={PILIHAN_SAPAAN}
                            />
                            {e.sapaan && <small className="err">{e.sapaan}</small>}
                        </div>
                        <Kolom label="WhatsApp pemilik" galat={e.wa} petunjuk="Nomor yang dihubungi toko.">
                            {(a) => <Masukan {...a} awal={<Ikon nama="phone" />} value={d.wa} onChange={(x) => ubah('wa', rapikanWa(x.target.value))} inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" />}
                        </Kolom>
                    </section>

                    <section className="card" aria-labelledby="pg-t">
                        <div className="ch">
                            <span className="tile"><Ikon nama="calendar-clock" /></span>
                            <div>
                                <h2 id="pg-t">Jatuh tempo</h2>
                                <small>Sejak tagihan dikirim. Tagihan lama tidak berubah.</small>
                            </div>
                        </div>
                        <div className="pg-tempo" role="radiogroup" aria-label="Lama jatuh tempo">
                            {TEMPO.map((n) => (
                                <label key={n} className={`pg-tc ${Number(d.tempoHari) === n ? 'on' : ''}`}>
                                    <input type="radio" name="tempo" value={n} checked={Number(d.tempoHari) === n} onChange={() => ubah('tempoHari', n)} />
                                    <b>{n}</b>
                                    <span>hari</span>
                                    <i className="pg-pita" aria-hidden="true">
                                        {Array.from({ length: Math.min(n, 30) }, (_, j) => (
                                            <em key={j} />
                                        ))}
                                    </i>
                                </label>
                            ))}
                        </div>
                        {e.tempoHari && <p className="fe" role="alert"><Ikon nama="circle-alert" />{e.tempoHari}</p>}
                    </section>

                    <section className="card" aria-labelledby="pg-p">
                        <div className="ch">
                            <span className="tile"><Ikon nama="message-square-text" /></span>
                            <div>
                                <h2 id="pg-p">Pesan tagihan</h2>
                                <small>Pilih gayanya, lalu ubah kalimatnya kalau perlu</small>
                            </div>
                        </div>
                        <div className="pg-gaya" role="radiogroup" aria-label="Gaya pesan">
                            {pilihan.map((g) => (
                                <label key={g.kunci} className={`pg-gc ${gaya === g.kunci ? 'on' : ''}`}>
                                    <input type="radio" name="gaya" value={g.kunci} checked={gaya === g.kunci} onChange={() => pilihGaya(g)} />
                                    <b>{g.label}</b>
                                    <small>{g.cuplik}</small>
                                </label>
                            ))}
                        </div>
                        {gaya === 'lama' && (
                            <p className="pg-lama">
                                <Ikon nama="info" />
                                Pesan lama masih dipakai untuk semua tagihan. Untuk mengubahnya, pilih salah satu gaya.
                            </p>
                        )}
                        <BukaTutup buka={Boolean(isi)}>
                            <div className="pg-susun">
                                <Kolom label="Pembuka" opsional petunjuk="Muncul setelah sapaan.">
                                    {(a) => <textarea {...a} ref={pembuka} spellCheck={false} className="pg-ta" value={tampil.pembuka} onChange={(x) => tulis('pembuka', x.target.value)} maxLength={250} rows={2} placeholder="Berikut tagihan titipan kami." />}
                                </Kolom>
                                <div className="pg-oto">
                                    <p>
                                        <Ikon nama="lock" />
                                        Terisi otomatis untuk tiap toko
                                    </p>
                                    <dl>
                                        {[
                                            ['Sapaan', `Halo ${nilai.pemilik},`],
                                            ['Tagihan', `${nilai.toko}, ${nilai.periode}`],
                                            ['Rincian', `${nilai.rincian.split('\n').length} produk dengan jumlah dan harganya`],
                                            ['Total', nilai.total],
                                            ['Jatuh tempo', nilai.jatuh_tempo],
                                            ['Nota', 'Tautan untuk membuka nota'],
                                            ['Nama usaha', nilai.usaha],
                                        ].map(([k, v]) => (
                                            <div key={k}>
                                                <dt>{k}</dt>
                                                <dd>{v}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                </div>
                                <Kolom label="Penutup" opsional petunjuk="Muncul sebelum nama usaha.">
                                    {(a) => <textarea {...a} spellCheck={false} className="pg-ta" value={tampil.penutup} onChange={(x) => tulis('penutup', x.target.value)} maxLength={250} rows={2} placeholder="Terima kasih." />}
                                </Kolom>
                            </div>
                        </BukaTutup>
                        {e.pesanTagihan && <p className="fe" role="alert"><Ikon nama="circle-alert" />{e.pesanTagihan}</p>}
                    </section>
                </div>

                <aside className="c5 pg-kanan sticky" aria-label="Pratinjau pesan">
                    <div className="hp">
                        <div className="hp-b">
                            <span className="hp-bk" aria-hidden="true"><Ikon nama="chevron-left" /></span>
                            <span className="av" aria-hidden="true"><Ikon nama="store" /></span>
                            <div className="min-w-0">
                                <b>{contoh.toko}</b>
                                <small>pratinjau, belum terkirim</small>
                            </div>
                        </div>
                        <div className="hp-c" role="region" aria-label="Pratinjau pesan tagihan" tabIndex={0}>
                            <span className="hp-day">Hari ini</span>
                            <div className="hp-m">
                                <p>{potongan}</p>
                                <small>14.20 <Ikon nama="check-check" /></small>
                            </div>
                        </div>
                        <div className="hp-k" aria-hidden="true">
                            <span>Ketik pesan</span>
                            <i><Ikon nama="send" /></i>
                        </div>
                    </div>
                    <p className="pg-cat">
                        <Ikon nama="info" />
                        Teks berwarna terisi otomatis untuk tiap toko.
                    </p>
                </aside>

                <div className={`dock pg-dock ${form.isDirty ? 'on' : ''}`} aria-hidden={!form.isDirty}>
                    <span>
                        <b>Ada perubahan</b>
                        <small>Belum disimpan</small>
                    </span>
                    <button type="button" className="btn gh dk" onClick={batalkan} tabIndex={form.isDirty ? 0 : -1} disabled={form.processing}>
                        Batalkan
                    </button>
                    <button type="submit" className="btn acc" tabIndex={form.isDirty ? 0 : -1} disabled={form.processing}>
                        {form.processing ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="check" />}
                        Simpan pengaturan
                    </button>
                </div>
            </form>

            <Konfirmasi
                buka={Boolean(tinggal)}
                onTutup={() => setTinggal(null)}
                judul="Tinggalkan tanpa menyimpan?"
                aksi="Tinggalkan"
                batal="Tetap di sini"
                bahaya
                onAksi={() => {
                    const lanjut = tinggal;
                    setTinggal(null);
                    lanjut?.();
                }}
            >
                Perubahan pengaturan belum disimpan dan akan hilang.
            </Konfirmasi>
        </TakarLayout>
    );
}
