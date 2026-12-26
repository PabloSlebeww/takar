import { router } from '@inertiajs/react';
import { useState } from 'react';
import { Konfirmasi } from '@/Components/Takar/Lembar';

/**
 * Setelah tautan WhatsApp dibuka: "Sudah terkirim ke {toko}?". Takar tidak bisa melihat apa yang terjadi di WhatsApp,
 * jadi status baru berubah menjadi Terkirim (dan jatuh tempo mulai dihitung) hanya bila pemilik memastikannya di sini.
 * `t` = { nama, tagihanId } atau null.
 */
export default function KonfirmasiTerkirim({ t, onTutup, onSelesai }) {
    const [sibuk, setSibuk] = useState(false);
    return (
        <Konfirmasi
            buka={!!t}
            onTutup={() => !sibuk && onTutup()}
            ikon="send"
            judul={`Sudah terkirim ke ${t?.nama ?? 'toko'}?`}
            aksi="Sudah terkirim"
            batal="Belum"
            sibuk={sibuk}
            onAksi={() => {
                setSibuk(true);
                router.post(
                    route('tagihan.terkirim', t.tagihanId),
                    {},
                    {
                        preserveScroll: true,
                        preserveState: true,
                        onSuccess: () => onSelesai?.(t),
                        onFinish: () => {
                            setSibuk(false);
                            onTutup();
                        },
                    },
                );
            }}
        >
            Tandai terkirim bila pesannya sudah terkirim di WhatsApp. Jatuh tempo dihitung mulai hari ini. Bila batal mengirim, pilih Belum: tagihan tetap
            Disetujui.
        </Konfirmasi>
    );
}
