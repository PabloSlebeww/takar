import { LOGO_T } from '@/lib/logo';

export default function ApplicationLogo(props) {
    return (
        <svg {...props} viewBox="22 25 56 54" xmlns="http://www.w3.org/2000/svg">
            <path d={LOGO_T} />
        </svg>
    );
}
