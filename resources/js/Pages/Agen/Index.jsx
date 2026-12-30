import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import TakarLayout from '@/Layouts/TakarLayout';
import Ikon from '@/Components/Takar/Ikon';
import AgentMascot from '@/Components/Takar/AgentMascot';
import AvatarPemilik from '@/Components/Takar/AvatarPemilik';
import { KepalaHalaman } from '@/Components/Takar/Halaman';
import { BULAN, rupiah, tanggalSedang, usePanggil } from '@/lib/format';
import { IKON_ALAT, LABEL_ALAT, STATUS_TUGAS } from '@/lib/agen';

const JENIS = {
    tagih: {
        ikon: 'receipt-text',
        nama: 'Rekap dan tagih',
        akhir: '{p} memutuskan',
        ket: 'Berakhir di Persetujuan. Tidak ada tagihan terkirim sebelum {p} setuju.',
    },
    rekomendasi: {
        ikon: 'truck',
        nama: 'Hitung usulan kiriman',
        akhir: '{p} memeriksa',
        ket: 'Hasilnya jadi usulan di Kiriman. {p} yang membuat drafnya.',
    },
};

const tahunDari = (p) => Number(p.slice(0, 4));
const namaBulanDari = (p) => BULAN[Number(p.slice(5, 7)) - 1];
const namaPeriode = (p) => `${namaBulanDari(p)} ${p.slice(0, 4)}`;
const jam = (s) => s.slice(11, 16).replace(':', '.');
/** Huruf kecil di awal kalimat sambungan, kecuali sapaan pemilik. */
const sapa = (s, p) => s.replaceAll('{p}', p);
const kecil = (s) => (s.startsWith('{p}') ? s : s.charAt(0).toLowerCase() + s.slice(1));

/** Pilihan awal tiap pekerjaan: bulan terbaru yang belum dikerjakan dan ada isinya. */
const pilihAwal = (opsi) => (opsi.find((o) => !o.tugas && !o.kosong) ?? opsi.find((o) => !o.tugas) ?? opsi[0])?.periode ?? null;

/**
 * Agen (§6.8): meja kerja agen.
 * 1. Kabar dari agen: yang perlu pemilik tahu sekarang (hasil yang menunggu, tugas yang berjalan, atau tawaran pekerjaan).
 * 2. Kerjakan: tulis perintah dengan kalimat sendiri, atau pilih kartu pekerjaan (bulan, kesiapan data, langkah yang akan diambil).
 * 3. Riwayat tugas.
 * Yang dikirim tetap satu kalimat `instruksi` (sama dengan Beranda dan palet perintah).
 */
export default function AgenIndex({ tugas, pilihan, awal, batas, jumlahToko }) {
    const panggil = usePanggil();
    const { aplikasi } = usePage().props;
    const tahunIni = tahunDari(aplikasi.hariIni.iso);
    const [periode, setPeriode] = useState(() => ({
        tagih: awal.jenis === 'tagih' ? awal.periode : pilihAwal(pilihan.tagih ?? []),
        rekomendasi: awal.jenis === 'rekomendasi' ? awal.periode : pilihAwal(pilihan.rekomendasi ?? []),
    }));
    const [teks, setTeks] = useState('');
    const [dari, setDari] = useState(null);
    const form = useForm({ instruksi: '' });

    const jalan = tugas.find((t) => t.status === 'jalan');
    const sorot = jalan ?? tugas.find((t) => t.status === 'menunggu');

    // Tugas berjalan: muat ulang daftar tiap 2 dtk sampai selesai (sama dengan detail tugas).
    useEffect(() => {
        if (!jalan) return undefined;
        const t = setInterval(() => router.reload({ only: ['tugas', 'pilihan', 'aplikasi'] }), 2000);
        return () => clearInterval(t);
    }, [jalan?.id]);

    const jalankan = (instruksi, asal) => {
        if (form.processing || jalan || !instruksi) return;
        setDari(asal);
        form.clearErrors();
        form.transform(() => ({ instruksi }));
        form.post(route('agen.store'), { preserveScroll: true });
    };

    // Tawaran: pekerjaan yang datanya sudah siap dan belum pernah dikerjakan (dipakai bila tidak ada yang menunggu pemilik).
    const tawaran = useMemo(() => {
        for (const j of [awal.jenis, ...Object.keys(JENIS).filter((k) => k !== awal.jenis)]) {
            const o = (pilihan[j] ?? []).find((x) => !x.tugas && !x.kosong);
            if (o) return { jenis: j, o };
        }
        return null;
    }, [pilihan, awal.jenis]);

    const adaKerja = Object.keys(JENIS).some((j) => (pilihan[j] ?? []).length > 0);
    // Contoh perintah menunjukkan yang tidak ada di kartu: mengecualikan toko.
    const tagih = pilihan.tagih?.find((o) => o.periode === periode.tagih) ?? pilihan.tagih?.[0];
    const tokoContoh = aplikasi.toko?.[0]?.nama;
    const contoh = tagih && tokoContoh ? `Tagih semua toko bulan ${namaBulanDari(tagih.periode)} kecuali ${tokoContoh}` : tawaran?.o.kalimat;

    const riwayat = useMemo(() => {
        const g = [];
        for (const t of tugas) {
            if (t.id === sorot?.id) continue;
            const k = t.mulai.slice(0, 7);
            const ada = g.find((x) => x.k === k);
            ada ? ada.isi.push(t) : g.push({ k, isi: [t] });
        }
        return g;
    }, [tugas, sorot?.id]);

    return (
        <TakarLayout halaman="agen" judul="Agen">
            <KepalaHalaman judul="Agen">
                Agen mengambil data, menghitung, dan menyiapkan draf untuk {jumlahToko} toko {panggil}. Keputusannya tetap di tangan {panggil}.
            </KepalaHalaman>

            <Kabar sorot={sorot} tawaran={tawaran} jalankan={jalankan} sibuk={form.processing} batas={batas} />

            <section className="akm" aria-labelledby="akm-j">
                <div className="akm-h">
                    <h2 id="akm-j">Minta agen mengerjakan</h2>
                    <p>{adaKerja ? `Tulis dengan kalimat ${panggil} sendiri, atau pilih pekerjaan yang sudah siap di bawahnya.` : 'Pekerjaan siap pakai muncul di sini setelah ada kiriman dan laporan sisa.'}</p>
                </div>

                <TulisSendiri
                    teks={teks}
                    setTeks={setTeks}
                    galat={form.errors.instruksi}
                    clearErrors={() => form.clearErrors()}
                    jalan={jalan}
                    sibuk={form.processing && dari === 'tulis'}
                    jalankan={() => jalankan(teks.trim(), 'tulis')}
                    contoh={contoh}
                />

                {adaKerja && <p className="akm-a">Atau pilih pekerjaan. Paling banyak {batas} langkah.</p>}

                <div className="akm-g">
                    {Object.keys(JENIS).map((j) =>
                        (pilihan[j] ?? []).length ? (
                            <KartuKerja
                                key={j}
                                jenis={j}
                                opsi={pilihan[j]}
                                periode={periode[j]}
                                setPeriode={(p) => (setPeriode((x) => ({ ...x, [j]: p })), form.clearErrors())}
                                tahunIni={tahunIni}
                                jalan={jalan}
                                sibuk={form.processing && dari === j}
                                jalankan={(k) => jalankan(k, j)}
                            />
                        ) : null,
                    )}
                </div>
            </section>

            <section className="akr" aria-labelledby="akr-j">
                <h2 id="akr-j">Riwayat tugas</h2>
                {tugas.length === 0 ? (
                    <p className="akr-kos">Belum ada tugas. Jejak kerja tiap tugas akan tersimpan di sini.</p>
                ) : riwayat.length === 0 ? (
                    <p className="akr-kos">Belum ada tugas lain selain yang di atas.</p>
                ) : (
                    riwayat.map((g) => (
                        <div key={g.k} className="akr-g">
                            <h3>
                                {namaPeriode(g.k)}
                                <span>{g.isi.length} tugas</span>
                            </h3>
                            <ol>
                                {g.isi.map((t) => (
                                    <BarisTugas key={t.id} t={t} tahunIni={tahunIni} />
                                ))}
                            </ol>
                        </div>
                    ))
                )}
            </section>
        </TakarLayout>
    );
}

/* ─── 1. Kabar dari agen ─── */

/**
 * Agen bicara satu kali, di atas: hasil yang menunggu pemilik, kemajuan tugas yang berjalan, atau tawaran pekerjaan.
 * Kanan: satu tindakan untuk kabar itu.
 */
function Kabar({ sorot, tawaran, jalankan, sibuk, batas }) {
    const panggil = usePanggil();
    const jalan = sorot?.status === 'jalan';
    const menunggu = sorot?.status === 'menunggu';

    let meta;
    let ucapan;
    let panel;
    let keadaan = 'idle';

    if (jalan) {
        keadaan = 'work';
        // Langkah agen sungguhan baru diketahui setelah dipilih: tampilkan langkah terakhir yang selesai.
        const terakhir = LABEL_ALAT[sorot.alat[sorot.langkahSelesai - 1]];
        meta = `Tugas #${sorot.id}, dimulai ${jam(sorot.mulai)}`;
        ucapan = terakhir
            ? `Saya sedang mengerjakan “${sorot.instruksi}”. Langkah terakhir: ${terakhir.toLowerCase()}.`
            : `Saya sedang membaca perintah “${sorot.instruksi}”.`;
        panel = (
            <>
                <small>Kemajuan</small>
                <b className="num">
                    {sorot.langkahSelesai} dari maks {batas} langkah
                </b>
                <span
                    className="akb-bar"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={batas}
                    aria-valuenow={sorot.langkahSelesai}
                    aria-label="Langkah selesai"
                >
                    {Array.from({ length: batas }, (_, i) => (
                        <i key={i} className={i < sorot.langkahSelesai ? 'on' : i === sorot.langkahSelesai ? 'run' : ''} />
                    ))}
                </span>
                <Link href={route('agen.show', sorot.id)} className="btn acc akb-go">
                    Lihat agen bekerja
                </Link>
            </>
        );
    } else if (menunggu) {
        meta = `Tugas #${sorot.id}, selesai ${jam(sorot.mulai)}`;
        ucapan = sorot.hasil;
        panel = (
            <>
                <small>{sorot.draf > 0 ? 'Total yang akan ditagih' : `Menunggu ${panggil}`}</small>
                {sorot.draf > 0 && <b className="num akb-rp">{rupiah(sorot.total)}</b>}
                <Link href={route('persetujuan.index')} className="btn acc akb-go">
                    <Ikon nama="stamp" />
                    Buka persetujuan
                </Link>
                <Link href={route('agen.show', sorot.id)} className="akb-l">
                    Lihat jejak kerja
                </Link>
            </>
        );
    } else if (tawaran) {
        const { jenis, o } = tawaran;
        const sumber = namaBulanDari(o.sumber);
        meta = `Belum ada yang menunggu ${panggil}`;
        ucapan =
            jenis === 'tagih'
                ? `Laporan sisa ${sumber} sudah bisa direkap. Mau saya siapkan tagihannya sekarang? Toko yang belum lapor tidak ikut ditagih.`
                : `Kiriman ${namaBulanDari(o.periode)} bisa saya hitung sekarang dari laporan sisa ${sumber}. Mau saya buatkan usulannya?`;
        panel = (
            <>
                <small>{JENIS[jenis].nama}</small>
                <b className="akb-tw">{namaPeriode(o.periode)}</b>
                <button type="button" className="btn acc akb-go" onClick={() => jalankan(o.kalimat, jenis)} disabled={sibuk}>
                    {sibuk ? <Ikon nama="loader-circle" className="pg-spin" /> : <AgentMascot size={20} state="idle" fill={0.4} />}
                    {sibuk ? 'Menjalankan…' : 'Ya, kerjakan'}
                </button>
                <span className="akb-l akb-ket">
                    {o.alat.length} langkah, lalu {sapa(kecil(JENIS[jenis].akhir), panggil)}.
                </span>
            </>
        );
    } else {
        meta = 'Agen Takar';
        ucapan = `Belum ada yang perlu ${panggil} putuskan. Kalau ada pekerjaan, pilih di bawah dan saya kerjakan.`;
    }

    return (
        <section className={`akb ${panel ? '' : 'sepi'}`} aria-labelledby="akb-j" aria-live={jalan ? 'polite' : undefined}>
            <div className="akb-a">
                <div className="akb-who">
                    <AgentMascot size={48} glow state={keadaan} fill={jalan ? Math.max(0.15, sorot.langkahSelesai / batas) : 0.32} />
                    <div>
                        <h2 id="akb-j">Kabar dari agen</h2>
                        <small>{meta}</small>
                    </div>
                    {sorot && (
                        <span className={`pl ${STATUS_TUGAS[sorot.status].kelas} akb-pl`}>
                            <Ikon nama={STATUS_TUGAS[sorot.status].ikon} className={jalan ? 'pg-spin' : undefined} />
                            {STATUS_TUGAS[sorot.status].label}
                        </span>
                    )}
                </div>
                <p className="akb-say">{ucapan}</p>
            </div>
            {panel && <div className="akb-p">{panel}</div>}
        </section>
    );
}

/* ─── 2. Kartu pekerjaan ─── */

function catatan(o) {
    const t = o.tugas;
    if (!t) return o.kosong ? null : { teks: 'Belum pernah dikerjakan', nada: '' };
    return (
        {
            jalan: { teks: `Sedang dikerjakan di tugas #${t.id}`, nada: 'up' },
            menunggu: { teks: `Menunggu keputusan di tugas #${t.id}`, nada: 'up' },
            selesai: { teks: `Sudah selesai di tugas #${t.id}`, nada: 'gr' },
            gagal: {
                teks: `Tugas #${t.id} berhenti di langkah ${t.langkah + 1}`,
                nada: 'bad',
            },
        }[t.status] ?? { teks: `Tugas #${t.id}`, nada: 'gr' }
    );
}

function KartuKerja({ jenis, opsi, periode, setPeriode, tahunIni, jalan, sibuk, jalankan }) {
    const panggil = usePanggil();
    const J = JENIS[jenis];
    const o = opsi.find((x) => x.periode === periode) ?? opsi[0];
    const c = catatan(o);
    const sumber = namaBulanDari(o.sumber);
    const akhir = o.kosong === 'diputuskan' ? 'Tidak ada yang baru' : o.kosong ? 'Belum ada yang siap' : J.akhir;
    const ket =
        o.kosong === 'diputuskan'
            ? `Semua tagihan ${namaBulanDari(o.periode)} sudah ${panggil} putuskan. Agen akan berhenti tanpa tagihan baru.`
            : o.kosong
              ? jenis === 'tagih'
                  ? `Belum ada toko yang melapor sisa ${sumber}, jadi belum bisa ditagih.`
                  : `Laporan sisa ${sumber} belum ada, jadi usulan belum bisa dihitung.`
              : sapa(J.ket, panggil);
    const ulang = o.tugas && o.tugas.status !== 'gagal';
    const label = ulang ? 'Hitung ulang' : o.tugas ? 'Jalankan lagi' : 'Jalankan';

    return (
        <article className="akk" aria-labelledby={`akk-${jenis}`}>
            <div className="akk-h">
                <span className="akk-i" aria-hidden="true">
                    <Ikon nama={J.ikon} />
                </span>
                <h3 id={`akk-${jenis}`}>{J.nama}</h3>
                <PilihBulan jenis={jenis} opsi={opsi} dipilih={o} onChange={setPeriode} disabled={Boolean(jalan)} tahunIni={tahunIni} />
            </div>

            <div className="akk-s">
                {jenis === 'tagih' ? (
                    <div className="akk-lp">
                        <span>
                            Laporan sisa {sumber}
                            <b className="num">
                                {o.lapor.masuk} dari {o.lapor.total} toko
                            </b>
                        </span>
                        <span className="akk-bar" aria-hidden="true" style={{ '--n': Math.max(1, o.lapor.total) }}>
                            {Array.from({ length: o.lapor.total }, (_, i) => (
                                <i key={i} className={i < o.lapor.masuk ? 'on' : ''} />
                            ))}
                        </span>
                    </div>
                ) : (
                    <p className="akk-src">
                        Dihitung dari laporan sisa {sumber}
                        {o.lapor.total ? `, ${o.lapor.masuk} dari ${o.lapor.total} toko` : ''}.
                    </p>
                )}
                {c && (
                    <p className={`akk-c ${c.nada}`}>
                        <span className="akk-dot" aria-hidden="true" />
                        {o.tugas ? <Link href={route('agen.show', o.tugas.id)}>{c.teks}</Link> : c.teks}
                    </p>
                )}
            </div>

            <Langkah key={`${jenis}-${o.periode}`} alat={o.alat} akhir={akhir} berhenti={Boolean(o.kosong)} />

            <div className="akk-f">
                <p>{ket}</p>
                <button
                    type="button"
                    className="btn w"
                    onClick={() => jalankan(o.kalimat)}
                    disabled={sibuk || Boolean(jalan)}
                    aria-label={`${label}: ${o.kalimat}`}
                >
                    {sibuk ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama={ulang ? 'rotate-ccw' : 'play'} />}
                    {sibuk ? 'Menjalankan…' : label}
                </button>
            </div>
        </article>
    );
}

function PilihBulan({ jenis, opsi, dipilih, onChange, disabled, tahunIni }) {
    return (
        <Listbox value={dipilih.periode} onChange={onChange} disabled={disabled}>
            <ListboxButton className="akk-bl" aria-label={`Bulan: ${namaPeriode(dipilih.periode)}. Ganti bulan`}>
                <span>{dipilih.label}</span>
                <Ikon nama="chevron-down" />
            </ListboxButton>
            <ListboxOptions anchor={{ to: 'bottom end', gap: 8, padding: 12 }} transition className="pop takar agx-pop">
                <div className="lbh">{jenis === 'tagih' ? 'Bulan yang punya titipan terkirim' : 'Kiriman bulan berapa yang dihitung'}</div>
                {opsi.map((o) => {
                    const c = catatan(o) ?? {
                        teks: o.kosong === 'diputuskan' ? 'Sudah diputuskan semua' : 'Belum ada yang siap',
                        nada: '',
                    };
                    return (
                        <ListboxOption key={o.periode} value={o.periode} className="mi agx-op">
                            <span className="agx-bln" aria-hidden="true">
                                <b>{namaBulanDari(o.periode).slice(0, 3)}</b>
                                <small>{o.periode.slice(0, 4)}</small>
                            </span>
                            <span className="agx-opt">
                                <b>{tahunDari(o.periode) === tahunIni ? namaBulanDari(o.periode) : namaPeriode(o.periode)}</b>
                                <small className={c.nada}>{c.teks}</small>
                            </span>
                            <Ikon nama="check" className="agx-ok" />
                        </ListboxOption>
                    );
                })}
            </ListboxOptions>
        </Listbox>
    );
}

/** Rencana langkah: ikon per tool dari agen sampai pemilik, nama langkahnya sebagai satu kalimat. */
function Langkah({ alat, akhir, berhenti }) {
    const panggil = usePanggil();
    return (
        <div className="akk-l">
            <ol aria-label="Langkah agen">
                <li className="a" aria-hidden="true">
                    <AgentMascot size={22} state="idle" fill={0.4} />
                </li>
                {alat.map((a, i) => (
                    <li key={`${a}-${i}`} style={{ '--i': i }} title={LABEL_ALAT[a] ?? a}>
                        <Ikon nama={IKON_ALAT[a] ?? 'circle-dot'} />
                        <span className="sr-only">
                            {i + 1}. {LABEL_ALAT[a] ?? a}
                        </span>
                    </li>
                ))}
                <li className="z" style={{ '--i': alat.length }} title={sapa(akhir, panggil)}>
                    <AvatarPemilik />
                    <span className="sr-only">{sapa(akhir, panggil)}</span>
                </li>
            </ol>
            <p aria-hidden="true">
                {alat.map((a, i) => (i ? (LABEL_ALAT[a] ?? a).toLowerCase() : (LABEL_ALAT[a] ?? a))).join(', ')}, lalu{' '}
                {berhenti ? 'berhenti' : sapa(kecil(akhir), panggil)}.
            </p>
        </div>
    );
}

function TulisSendiri({ teks, setTeks, galat, clearErrors, jalan, sibuk, jalankan, contoh }) {
    return (
        <div className="akt">
            <div className={`akt-f ${galat ? 'err' : ''}`}>
                <Ikon nama="pencil" className="akt-i" />
                <label htmlFor="akt-in" className="sr-only">
                    Perintah untuk agen
                </label>
                <input
                    id="akt-in"
                    type="text"
                    value={teks}
                    onChange={(e) => (setTeks(e.target.value), galat && clearErrors())}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            jalankan();
                        }
                    }}
                    maxLength={200}
                    placeholder="Tulis perintah atau pertanyaan untuk agen"
                    aria-invalid={galat ? true : undefined}
                    aria-describedby="akt-st"
                    disabled={Boolean(jalan)}
                />
                <button type="button" className="btn ink sm" onClick={jalankan} disabled={sibuk || Boolean(jalan) || !teks.trim()}>
                    {sibuk ? <Ikon nama="loader-circle" className="pg-spin" /> : <Ikon nama="play" />}
                    Jalankan
                </button>
            </div>
            <p className={`akt-st ${galat ? 'err' : ''}`} id="akt-st" role={galat ? 'alert' : undefined}>
                {galat ? (
                    <>
                        <Ikon nama="circle-alert" />
                        {galat}
                    </>
                ) : jalan ? (
                    <>Agen sedang mengerjakan tugas #{jalan.id}. Perintah baru bisa dijalankan setelah selesai.</>
                ) : (
                    <>
                        Agen memilih langkahnya sendiri dan berhenti kalau perintahnya kurang jelas.
                        {contoh ? ` Contoh: “${contoh}”.` : ''}
                    </>
                )}
            </p>
        </div>
    );
}

/* ─── 3. Riwayat ─── */

function BarisTugas({ t, tahunIni }) {
    const s = STATUS_TUGAS[t.status] ?? STATUS_TUGAS.selesai;
    const jalan = t.status === 'jalan';
    const ikon = t.status === 'gagal' ? 'triangle-alert' : (JENIS[t.jenis]?.ikon ?? 'message-circle');
    return (
        <li>
            <Link href={route('agen.show', t.id)} className={`akr-r ${t.status}`}>
                <span className="akr-i" aria-hidden="true">
                    <Ikon nama={ikon} />
                </span>
                <span className="akr-t">
                    <b>
                        <span className="akr-n">#{t.id}</span> {t.instruksi}
                    </b>
                    <small>{t.hasil || (jalan ? 'Agen sedang bekerja…' : '')}</small>
                </span>
                <span className={`pl ${s.kelas}`}>
                    <Ikon nama={s.ikon} className={jalan ? 'pg-spin' : undefined} />
                    {s.label}
                </span>
                <time dateTime={t.mulai.replace(' ', 'T')}>
                    {tanggalSedang(t.mulai.slice(0, 10), tahunIni)}
                    <small>{jam(t.mulai)}</small>
                </time>
                <Ikon nama="chevron-right" className="akr-cv" />
            </Link>
        </li>
    );
}
