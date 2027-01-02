/**
 * Gaya :hover hanya berlaku pada perangkat yang punya kursor. Di layar sentuh, browser menempelkan :hover setelah
 * ketukan sampai orang mengetuk tempat lain, jadi tombol terlihat "menyala terus".
 *
 * Selektor dalam satu daftar dipisah: ".a:hover, .a:focus-visible" tetap berlaku untuk fokus di semua perangkat.
 */
const hoverBerkursor = () => ({
    postcssPlugin: 'takar-hover-berkursor',
    OnceExit(akar, { AtRule }) {
        akar.walkRules(/:hover/, (aturan) => {
            for (let i = aturan.parent; i; i = i.parent) {
                if (i.type === 'atrule' && (/hover:\s*(hover|none)/.test(i.params) || /keyframes$/.test(i.name))) return;
            }
            // ":not(:hover)" bukan gaya hover: justru berlaku saat tidak disorot.
            const disorot = (s) => s.replace(/:not\([^)]*:hover[^)]*\)/g, '').includes(':hover');
            const hover = aturan.selectors.filter(disorot);
            if (!hover.length) return;
            const lain = aturan.selectors.filter((s) => !disorot(s));
            const media = new AtRule({ name: 'media', params: '(hover: hover) and (pointer: fine)', source: aturan.source });
            const salinan = aturan.clone();
            salinan.selectors = hover;
            media.append(salinan);
            aturan.after(media);
            if (lain.length) aturan.selectors = lain;
            else aturan.remove();
        });
    },
});

export default {
    plugins: [(await import('tailwindcss')).default, hoverBerkursor(), (await import('autoprefixer')).default],
};
