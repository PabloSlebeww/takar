import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { useRef } from 'react';
import Ikon from '@/Components/Takar/Ikon';
import { KunciGulir } from '@/lib/bilahGulir';

/**
 * Lembar samping (panel kanan 440; HP: lembar bawah penuh). Headless UI Dialog:
 * fokus terkunci di dalam, Esc menutup, fokus kembali ke pemicunya.
 * `onSubmit` menjadikan isi lembar sebuah <form>, sehingga Enter di kolom ikut menyimpan.
 */
export default function Lembar({ buka, onTutup, onSubmit, lebar = 440, ...isi }) {
    const Isi = onSubmit ? 'form' : 'div';
    // Selama meluncur keluar, tampilkan isi terakhir saat masih terbuka. Halaman biasanya mengosongkan datanya begitu ditutup
    // (setNota(null) dsb.), dan tanpa ini panel kosong atau menyusut di tengah animasi keluar.
    const terakhir = useRef(isi);
    if (buka) terakhir.current = isi;
    const { judul, sub, kepala, children, kaki, label } = buka ? isi : terakhir.current;

    return (
        <Dialog open={buka} onClose={onTutup}>
            <KunciGulir />
            <DialogBackdrop transition className="sh-back" />
            {/* Satu klik di area gelap langsung menutup, sama seperti palet perintah. */}
            <div className="sh-wrap takar" onMouseDown={(e) => e.target === e.currentTarget && onTutup()}>
                <DialogPanel transition className="sh" style={{ '--sh-w': `${lebar}px` }} aria-label={label}>
                    <Isi
                        className="sh-in"
                        onSubmit={
                            onSubmit &&
                            ((e) => {
                                e.preventDefault();
                                onSubmit(e);
                            })
                        }
                        noValidate={Boolean(onSubmit)}
                    >
                        <header className="shh">
                            {kepala}
                            <div className="min-w-0 flex-1">
                                <DialogTitle as="h2">{judul}</DialogTitle>
                                {sub && <small>{sub}</small>}
                            </div>
                            <button type="button" className="ib sm rd" onClick={onTutup} aria-label="Tutup" data-tip="Tutup (Esc)">
                                <Ikon nama="x" />
                            </button>
                        </header>
                        <div className="shb">{children}</div>
                        {kaki && <footer className="shf">{kaki}</footer>}
                    </Isi>
                </DialogPanel>
            </div>
        </Dialog>
    );
}

/**
 * Dialog konfirmasi. Satu pertanyaan, akibatnya ditulis jelas, tombol memakai kata kerja yang sama
 * dengan aksinya. `bahaya` = merah, hanya untuk yang tidak bisa dibatalkan.
 */
export function Konfirmasi({ buka, onTutup, onAksi, batal = 'Batal', bahaya = false, sibuk = false, ...isi }) {
    // Selama memudar keluar, tampilkan isi terakhir saat masih terbuka (sama seperti Lembar): halaman mengosongkan datanya begitu
    // ditutup, dan tanpa ini nama toko atau produk hilang dari judul di tengah animasi.
    const terakhir = useRef(isi);
    if (buka) terakhir.current = isi;
    const { ikon = 'circle-alert', judul, children, aksi } = buka ? isi : terakhir.current;
    return (
        <Dialog open={buka} onClose={onTutup}>
            <KunciGulir />
            <DialogBackdrop transition className="dl-back" />
            <div className="dl-wrap takar" onMouseDown={(e) => e.target === e.currentTarget && onTutup()}>
                <DialogPanel transition className="dl">
                    <span className={`dl-i ${bahaya ? 'w' : ''}`} aria-hidden="true">
                        <Ikon nama={ikon} />
                    </span>
                    <DialogTitle as="h3">{judul}</DialogTitle>
                    <div className="dl-p">{children}</div>
                    <div className="dl-a">
                        <button type="button" className="btn w" onClick={onTutup} data-autofocus>
                            {batal}
                        </button>
                        <button type="button" className={`btn ${bahaya ? 'warn' : 'ink'}`} onClick={() => buka && onAksi()} disabled={sibuk}>
                            {aksi}
                        </button>
                    </div>
                </DialogPanel>
            </div>
        </Dialog>
    );
}
