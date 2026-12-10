import { Icon } from "./icon";

export type PageId = "card" | "qr" | "info";

export const pageIds: ReadonlyArray<PageId> = ["card", "qr", "info"];

/** The name of each page, for the menu and for screen readers */
export const pageLabels: Readonly<Record<PageId, string>> = {
    card: "Card",
    qr: "QR code and sharing",
    info: "About Snappy Cards",
};

const items: ReadonlyArray<readonly [PageId, string]> = [
    ["card", "id-card-line"],
    ["qr", "qr-code-line"],
    ["info", "information-line"],
];

type MenuProps = Readonly<{
    active: PageId;
    onSelect: (page: PageId) => void;
}>;

export const Menu = ({ active, onSelect }: MenuProps) => (
    <nav class="menu" aria-label="Pages">
        {items.map(([page, icon]) => (
            <button
                key={page}
                type="button"
                aria-label={pageLabels[page]}
                aria-current={page === active}
                onClick={() => onSelect(page)}
            >
                <Icon id={icon} />
            </button>
        ))}
    </nav>
);
