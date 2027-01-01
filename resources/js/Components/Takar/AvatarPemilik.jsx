import { usePage } from '@inertiajs/react';

/**
 * Avatar pemilik usaha: inisial namanya. Gambar contoh (public/img/pemilik.jpg) hanya untuk akun demo,
 * karena pengguna sungguhan tidak pernah memilih gambar itu. Naikkan ?v= saat gambarnya diganti.
 * Nama selalu ada di sebelahnya, jadi disembunyikan dari pembaca layar.
 */
export default function AvatarPemilik({ className = '' }) {
    const { auth, aplikasi } = usePage().props;

    return (
        <span className={`av org ${className}`} aria-hidden="true">
            {auth?.user?.is_demo ? <img src="/img/pemilik.jpg?v=2" alt="" width="36" height="36" /> : aplikasi?.pemilik.inisial}
        </span>
    );
}
