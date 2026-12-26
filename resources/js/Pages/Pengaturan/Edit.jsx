import { useForm } from '@inertiajs/react';
import { useCallback, useMemo, useRef, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import AvatarPemilik from '@/Components/Takar/AvatarPemilik';
import Ikon from '@/Components/Takar/Ikon';
import Segmented from '@/Components/Takar/Segmented';
import { Konfirmasi } from '@/Components/Takar/Lembar';
import { GagalSimpan, Kolom, Masukan } from '@/Components/Takar/Isian';
import { KepalaHalaman } from '@/Components/Takar/Halaman';
import { tanggalPanjang, tanggalSedang, usePanggil } from '@/lib/format';
import { useJagaPerubahan, useKirimForm } from '@/lib/kirim';

const TEMPO = [3, 7, 14, 30];
const LABEL_VAR = { pemilik: 'Nama pemilik toko', toko: 'Nama toko', periode: 'Bulan', usaha: 'Nama usaha', rincian: 'Rincian produk', total: 'Total bayar', jatuh_tempo: 'Jatuh tempo' };
const rapikanWa = (s) => {
    const d = String(s ?? '').replace(/\D/g, '');
    const n = d.startsWith('62') ? `0${d.slice(2)}` : d;
    return n.replace(/(\d{4})(\d{4})(\d{0,5})/, (_, a, b, c) => [a, b, c].filter(Boolean).join(' '));
};

/**
 * Pengaturan usaha: identitas di nota, WA pemilik, lama jatuh tempo, dan templat pesan tagihan.
 * Kanan: pratinjau ponsel yang berubah saat pemilik mengetik, memakai tagihan nyata terakhir sebagai contoh.
 */
export default function PengaturanEdit({ pengaturan, variabel, contoh, perubahanTerakhir }) {
    const panggil = usePanggil();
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
    const ta = useRef(null);
    const d = form.data;
    const e = form.errors;

    const minta = useCallback((lanjut) => setTinggal(() => lanjut), []);
    const izin = useJagaPerubahan(form.isDirty && !form.processing, minta);

    const ubah = (k, v) => {
        form.setData(k, v);
        if (form.errors[k]) form.clearErrors(k);
    };
    const sisip = (nama) => {
        const el = ta.current;
        const t = `{${nama}}`;
        const a = el?.selectionStart ?? d.pesanTagihan.length;
        const b = el?.selectionEnd ?? a;
        ubah('pesanTagihan', d.pesanTagihan.slice(0, a) + t + d.pesanTagihan.slice(b));
        requestAnimationFrame(() => {
            el?.focus();
            el?.setSelectionRange(a + t.length, a + t.length);
        });
    };
    const simpan = (ev) => {
        ev?.preventDefault();
        izin.current = true;
        kirim(form, 'put', route('pengaturan.update'), {
            onSuccess: () => form.setDefaults(),
            onFinish: () => (izin.current = false),
        });
    };

    const jatuh = useMemo(() => {
        if (!contoh) return '';
        const t = new Date(`${contoh.tanggalKirim}T00:00:00`);
        t.setDate(t.getDate() + Number(d.tempoHari));
        return t.toISOString().slice(0, 10);
    }, [contoh, d.tempoHari]);
    const nilai = contoh ? { ...contoh, usaha: d.usaha || 'Nama usaha', jatuh_tempo: tanggalSedang(jatuh) } : null;
    const dipakai = new Set([...d.pesanTagihan.matchAll(/\{([a-z_]+)\}/g)].map((m) => m[1]));
    const potongan = useMemo(
        () =>
            d.pesanTagihan.split(/(\{[a-z_]+\})/g).map((s, i) => {
                const m = s.match(/^\{([a-z_]+)\}$/);
                if (!m) return s;
                if (!variabel.includes(m[1])) return <mark key={i} className="pg-asing">{s}</mark>;
                return <span key={i} className="pg-isi">{nilai?.[m[1]] ?? s}</span>;
            }),
        [d.pesanTagihan, nilai, variabel],
    );

    return (
        <TakarLayout halaman="pengaturan" judul="Pengaturan">
            <KepalaHalaman judul="Pengaturan">
                Nama usaha, nomor WhatsApp, dan isi pesan tagihan yang dikirim ke toko.
                {perubahanTerakhir && <> Terakhir diubah {tanggalPanjang(perubahanTerakhir.slice(0, 10))}.</>}
            </KepalaHalaman>

            <form className="grid pg" onSubmit={simpan} noValidate>
                <div className="c7 pg-kiri">
                    <GagalSimpan jenis={gagal} onCobaLagi={simpan} />

                    <section className="card" aria-labelledby="pg-u">
                        <div className="ch">
                            <span className="tile"><Ikon nama="store" /></span>
                            <div>
                                <h2 id="pg-u">Usaha</h2>
                                <small>Muncul di kepala nota, surat jalan, dan pesan tagihan.</small>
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
                                options={[
                                    { value: 'ibu', label: 'Ibu' },
                                    { value: 'bapak', label: 'Bapak' },
                                    { value: 'nama', label: 'Nama saya' },
                                ]}
                            />
                            {e.sapaan && <small className="err">{e.sapaan}</small>}
                        </div>
                        <Kolom label="WhatsApp pemilik" galat={e.wa} petunjuk="Toko yang membalas pesan tagihan akan menghubungi nomor ini.">
                            {(a) => <Masukan {...a} awal={<Ikon nama="phone" />} value={d.wa} onChange={(x) => ubah('wa', rapikanWa(x.target.value))} inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" />}
                        </Kolom>
                    </section>

                    <section className="card" aria-labelledby="pg-t">
                        <div className="ch">
                            <span className="tile"><Ikon nama="calendar-clock" /></span>
                            <div>
                                <h2 id="pg-t">Jatuh tempo</h2>
                                <small>Dihitung dari hari tagihan dikirim lewat WA. Berlaku untuk tagihan yang dikirim setelah ini.</small>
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
                                <small>Teks yang terbuka di WhatsApp saat {panggil} menekan Kirim tagihan.</small>
                            </div>
                        </div>
                        <Kolom label="Isi pesan" galat={e.pesanTagihan} aksi={<span className="pg-hit">{d.pesanTagihan.length}/1000</span>}>
                            {(a) => (
                            <textarea
                                {...a}
                                ref={ta}
                                className="pg-ta"
                                value={d.pesanTagihan}
                                onChange={(x) => ubah('pesanTagihan', x.target.value)}
                                maxLength={1000}
                                rows={9}
                                spellCheck={false}
                            />
                            )}
                        </Kolom>
                        <div className="pg-var" role="group" aria-label="Sisipkan isian otomatis">
                            <span className="pg-vl">Sisipkan</span>
                            {variabel.map((v) => (
                                <button key={v} type="button" className={`pg-vb ${dipakai.has(v) ? 'on' : ''}`} onClick={() => sisip(v)} title={`Sisipkan {${v}}`}>
                                    {dipakai.has(v) && <Ikon nama="check" />}
                                    {LABEL_VAR[v]}
                                </button>
                            ))}
                        </div>
                        {!dipakai.has('total') && !e.pesanTagihan && (
                            <p className="pg-warn">
                                <Ikon nama="triangle-alert" />
                                Pesan belum memuat Total bayar. Toko perlu tahu jumlah yang harus dibayar.
                            </p>
                        )}
                        <button
                            type="button"
                            className="btn gh sm pg-reset"
                            disabled={d.pesanTagihan === pengaturan.pesanTagihan}
                            onClick={() => ubah('pesanTagihan', pengaturan.pesanTagihan)}
                        >
                            <Ikon nama="undo-2" />
                            Kembalikan pesan tersimpan
                        </button>
                    </section>
                </div>

                <aside className="c5 pg-kanan sticky" aria-label="Pratinjau pesan">
                    <div className="hp">
                        <div className="hp-b">
                            <span className="hp-bk" aria-hidden="true"><Ikon nama="chevron-left" /></span>
                            <span className="av" aria-hidden="true"><Ikon nama="store" /></span>
                            <div className="min-w-0">
                                <b>{contoh?.toko ?? 'Toko mitra'}</b>
                                <small>pratinjau, belum terkirim</small>
                            </div>
                        </div>
                        <div className="hp-c">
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
                        {contoh ? `Contoh memakai tagihan ${contoh.toko} ${contoh.periode}. Teks berwarna diisi otomatis untuk tiap toko.` : 'Teks berwarna diisi otomatis untuk tiap toko.'}
                    </p>
                </aside>

                <div className={`dock pg-dock ${form.isDirty ? 'on' : ''}`} aria-hidden={!form.isDirty}>
                    <span>
                        <b>Ada perubahan</b>
                        <small>Belum disimpan</small>
                    </span>
                    <button type="button" className="btn gh dk" onClick={() => form.reset()} tabIndex={form.isDirty ? 0 : -1} disabled={form.processing}>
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
