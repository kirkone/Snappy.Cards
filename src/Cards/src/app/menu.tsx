import { Icon } from "./icon";

export type PageId = "card" | "qr" | "info";

export const pageIds: ReadonlyArray<PageId> = ["card", "qr", "info"];

const items: ReadonlyArray<readonly [PageId, string, string]> = [
    ["card", "id-card-line", "Card"],
    ["qr", "qr-code-line", "QR code and sharing"],
    ["info", "information-line", "About Snappy Cards"],
];

type MenuProps = Readonly<{
    active: PageId;
    onSelect: (page: PageId) => void;
}>;

export const Menu = ({ active, onSelect }: MenuProps) => (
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
