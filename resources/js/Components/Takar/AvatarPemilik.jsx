/** Avatar pemilik usaha (public/img/pemilik.jpg; naikkan ?v= saat gambarnya diganti supaya peramban tidak memakai yang lama). Nama selalu ada di sebelahnya, jadi disembunyikan dari pembaca layar. */
export default function AvatarPemilik({ className = '' }) {
    return (
        <span className={`av org ${className}`} aria-hidden="true">
            <img src="/img/pemilik.jpg?v=2" alt="" width="36" height="36" />
        </span>
    );
}
