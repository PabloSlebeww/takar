import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import Ikon from '@/Components/Takar/Ikon';

/** Tombol bulat ••• di kepala kartu yang membuka menu kecil (Arc dropdown-menu). */
export default function CardMenu({ label, items, dark = false }) {
    return (
        <Menu>
            <MenuButton className={`ib sm rd ${dark ? 'ink' : ''}`} aria-label={label} data-tip={label}>
                <Ikon nama="ellipsis" />
            </MenuButton>
            <MenuItems anchor={{ to: 'bottom end', gap: 6, padding: 8 }} transition modal={false} className="pop takar">
                {items.map((it) => (
                    <MenuItem key={it.label}>
                        <button type="button" className="mi" onClick={it.onClick}>
                            <Ikon nama={it.ikon} />
                            {it.label}
                        </button>
                    </MenuItem>
                ))}
            </MenuItems>
        </Menu>
    );
}
