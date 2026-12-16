import type { JSX } from "preact";
import { EditorIcon } from "./editor-icon";
import { text } from "./text";

/** The parts of the form, one tab each */
export const tabs = ["content", "images", "look", "link"] as const;
export type Tab = (typeof tabs)[number];

/** Arrow keys, Home and End move between the tabs, as in every tab list */
export const nextTab = (current: Tab, key: string): Tab | undefined => {
    const index = tabs.indexOf(current);
    const to: Record<string, number> = {
        ArrowLeft: index - 1,
        ArrowRight: index + 1,
        Home: 0,
        End: tabs.length - 1,
    };
    const next = to[key];

    return next === undefined ? undefined : tabs[(next + tabs.length) % tabs.length];
};

const icons: Readonly<Record<Tab, JSX.Element>> = {
    content: <EditorIcon id="tab-content" />,
    images: <EditorIcon id="tab-images" />,
    look: <EditorIcon id="tab-look" />,
    link: <EditorIcon id="tab-link" />,
};

export const TabList = ({ active, select }: { active: Tab; select: (tab: Tab) => void }) => (
    <div class="tabs" role="tablist" aria-label={text.tabs.label}>
        {tabs.map((tab) => (
            <button
                key={tab}
                type="button"
                role="tab"
                class="tab"
                id={`tab-${tab}`}
                aria-controls="tab-panel"
                aria-selected={tab === active}
                tabIndex={tab === active ? 0 : -1}
                onClick={() => select(tab)}
                onKeyDown={(event) => {
                    const next = nextTab(tab, event.key);
                    if (next) {
                        event.preventDefault();
                        select(next);
                        document.getElementById(`tab-${next}`)?.focus();
                    }
                }}
            >
                {icons[tab]}
                <span class="tab-label">{text.tabs[tab]}</span>
            </button>
        ))}
    </div>
);
