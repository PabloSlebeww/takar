import { useEffect, useRef, useState } from 'react';
import CardMenu from '@/Components/Takar/CardMenu';
import Ikon from '@/Components/Takar/Ikon';
import { router } from '@inertiajs/react';
import { geraknyaDikurangi } from '@/lib/format';

const KUNCI = 'takar.waffle-diputar';

// Indeks titik ke-k (baris dari atas) menjadi urutan isi: dari baris bawah ke atas, kiri ke kanan.
const urutan = (k) => (9 - Math.floor(k / 10)) * 10 + (k % 10);

/**
 * Titipan terjual (§4.3b, Arc waffle-chart): 10 × 10 titik, 1 titik = 1%.
 * Sekali per sesi tab, begitu angka persennya terlihat (bukan kisinya: di laptop pendek kisi bisa masih di bawah layar): titik terjual mengisi dari kiri bawah
 * (8 ms per titik) dan persen naik mengikutinya. Gerak dikurangi: langsung tampil.
 */
export default function KartuTitipanTerjual({ titipan }) {
    const pct = titipan.persenTerjual;
    const angkaRef = useRef(null);
    const sudah = () => typeof window !== 'undefined' && (sessionStorage.getItem(KUNCI) === '1' || geraknyaDikurangi());
    const [tampil, setTampil] = useState(() => (sudah() ? pct : 0));
    const [jalan, setJalan] = useState(false);

    useEffect(() => {
        if (sudah()) {
            setTampil(pct);
            return;
        }
        let raf = 0;
        let siap = document.readyState === 'complete';
        let terlihat = false;
        let mulai = false;

        const putar = () => {
            if (mulai || !siap || !terlihat) return;
            mulai = true;
            io.disconnect();
            sessionStorage.setItem(KUNCI, '1');
            setJalan(true);
            const t0 = performance.now();
            const total = 380 + pct * 8;
            const langkah = (now) => {
                const lewat = now - t0;
                // angka mengikuti titik yang sudah berwarna
                setTampil(Math.max(0, Math.min(pct, Math.floor((lewat - 200) / 8) + 1)));
                if (lewat < total) raf = requestAnimationFrame(langkah);
                else {
                    setTampil(pct);
                    setJalan(false);
                }
            };
            raf = requestAnimationFrame(langkah);
        };

        const io = new IntersectionObserver(
            (es) => {
                terlihat = es.some((e) => e.isIntersecting) && !document.hidden;
                putar();
            },
            { threshold: 1 },
        );
        io.observe(angkaRef.current);
        // tunggu halaman tenang supaya gerak tidak tersendat
        const tenang = () => setTimeout(() => ((siap = true), putar()), 250);
        if (!siap) window.addEventListener('load', tenang, { once: true });
        const cadangan = setTimeout(() => ((siap = true), putar()), 1500);

        return () => {
            io.disconnect();
            cancelAnimationFrame(raf);
            clearTimeout(cadangan);
            window.removeEventListener('load', tenang);
        };
    }, [pct]);

    // selama berjalan, semua titik terjual sudah "on" dan animasinya diberi jeda per urutan
    const isi = jalan ? pct : tampil;

    return (
        <section className="card col b-dm" aria-labelledby="judul-titipan">
            <div className="ch">
                <span className="tile" aria-hidden="true">
                    <Ikon nama="package" />
                </span>
                <h2 id="judul-titipan">Titipan terjual</h2>
                <div className="r">
                    <CardMenu
                        label="Opsi titipan terjual"
                        items={[
                            { ikon: 'grid-3x3', label: 'Lihat laku per toko', onClick: () => router.visit(route('rekomendasi.index', { tampil: 'peta' })) },
                            { ikon: 'truck', label: 'Usulan kiriman bulan depan', onClick: () => router.visit(route('rekomendasi.index')) },
                        ]}
                    />
                </div>
            </div>
            <div className="big" ref={angkaRef}>
                <span aria-hidden="true">{tampil}%</span>
                <span className="sr-only">{pct}% titipan terjual</span>
            </div>
            <small className="max-md:[&>span]:block">
                <span className="whitespace-nowrap">{titipan.sisaPcs.toLocaleString('id-ID')} pcs masih di toko</span>{' '}
                <span className="whitespace-nowrap"><span className="max-md:hidden">· </span>1 titik = 1%</span>
            </small>
            <div className={`dm ${jalan ? 'go' : ''}`} aria-hidden="true">
                {Array.from({ length: 100 }, (_, k) => {
                    const f = urutan(k);
                    const on = f < isi;
                    return <i key={k} className={on ? 'on' : undefined} style={jalan && on ? { animationDelay: `${f * 8}ms` } : undefined} />;
                })}
            </div>
            <div className="cf lg2">
                <span>
                    <i className="k" />
                    Terjual
                </span>
                <span>
                    <i />
                    Masih di toko
                </span>
            </div>
        </section>
    );
}
