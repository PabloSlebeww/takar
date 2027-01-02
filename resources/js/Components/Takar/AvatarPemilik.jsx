import { usePage } from '@inertiajs/react';

/** Avatar pemilik usaha: inisial namanya. Nama selalu ada di sebelahnya, jadi disembunyikan dari pembaca layar. */
export default function AvatarPemilik({ className = '' }) {
    const { aplikasi } = usePage().props;

    return (
        <span className={`av org ${className}`} aria-hidden="true">
            {aplikasi?.pemilik.inisial}
        </span>
    );
}
