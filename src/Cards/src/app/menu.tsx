import { Icon } from "./icon";

export type PageId = "card" | "qr" | "share";

export const pageIds: ReadonlyArray<PageId> = ["card", "qr", "share"];

type MenuProps = Readonly<{
    active: PageId;
    shareIcon: string;
    onSelect: (page: PageId) => void;
}>;

export const Menu = ({ active, shareIcon, onSelect }: MenuProps) => {
    const items: ReadonlyArray<readonly [PageId, string, string]> = [
        ["card", "id-card-line", "Card"],
        ["qr", "qr-code-line", "QR code"],
        ["share", shareIcon, "Share"],
    ];

    return (
        <nav class="menu" aria-label="Pages">
            {items.map(([page, icon, label]) => (
                <button
                    key={page}
                    type="button"
                    aria-label={label}
                    aria-current={page === active}
                    onClick={() => onSelect(page)}
                >
                    <Icon id={icon} />
                </button>
            ))}
        </nav>
    );
};
