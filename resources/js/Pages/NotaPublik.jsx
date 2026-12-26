import { Head } from '@inertiajs/react';
import Ikon from '@/Components/Takar/Ikon';
import NotaTagihan from '@/Components/Takar/NotaTagihan';

/**
 * Nota tagihan untuk toko, dibuka dari tautan di pesan WhatsApp (tanpa login). Satu kertas nota di tengah halaman
 * putih, jatuh tempo di bawahnya, dan jalan menghubungi pemilik usaha bila ada yang tidak cocok.
 */
export default function NotaPublik({ nota }) {
    const judul = nota.berlaku ? `Nota ${nota.kode}` : 'Nota tidak berlaku';

    return (
        <main className="takar np">
            <Head title={judul} />
            {nota.berlaku ? (
                <div className="np-w">
                    <NotaTagihan
                        toko={{ nama: nota.toko, area: nota.area }}
                        nota={nota}
                        periode={nota.periode}
                        usaha={nota.usaha}
                        stempel={nota.lunas ? 'lunas' : undefined}
                    />
                    <div className="np-k">
                        {nota.lunas ? (
                            <p>
                                <Ikon nama="circle-check" />
                                Tagihan ini sudah dibayar. Terima kasih.
                            </p>
                        ) : nota.jatuhTempo ? (
                            <p>
                                <Ikon nama="calendar-clock" />
                                Mohon dibayar paling lambat <b>{nota.jatuhTempo}</b>.
                            </p>
                        ) : null}
                        {nota.waUsaha && (
                            <a className="btn w" href={`https://wa.me/${nota.waUsaha}`} target="_blank" rel="noreferrer">
                                <Ikon nama="message-circle" />
                                Hubungi {nota.usaha}
                            </a>
                        )}
                    </div>
                </div>
            ) : (
                <div className="np-x" role="status">
                    <span className="tile" aria-hidden="true">
                        <Ikon nama="file-text" />
                    </span>
                    <h1>Nota tidak berlaku</h1>
                    <p>{nota.pesan}</p>
                </div>
            )}
            <p className="np-f">Dibuat dengan Takar</p>
        </main>
    );
}
