import { useEffect, useRef, useState } from "preact/hooks";
import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type * as R from "../fp/result";
import type { Card } from "../model/card";
import type { ExpandError } from "../model/compression";
import { paramsFromLocation } from "../model/url-codec";
import { CardPage } from "./card-page";
import { downloadVCard, loadCard, share } from "./effects";
import { Icon } from "./icon";
import { backgroundOf } from "./images";
import { InfoPage } from "./info-page";
import { Menu, type PageId, pageIds, pageLabels } from "./menu";
import { QrPage } from "./qr-page";
import { appRoot } from "./root";
import { text } from "./text";
import {
    backgroundImage,
    backgroundStyle,
    editorLink,
    isApple,
    pageForKey,
    shareMode,
    textStyle,
    themeStyle,
    viewFor,
    windowTitle,
} from "./view-model";
import { WelcomePage } from "./welcome-page";

/** The card behind "See an example" on the start page */
const exampleParams =
    "name=Alex%20Example&job=Designer&sub=Made%20with%20Snappy%20Cards&avatar=snappy:1027&background=snappy:1056&mail=alex@example.com&web=example.com&in=example";

/** The backdrop of the start page */
const welcomeBackground = backgroundOf({ kind: "snappy", id: "1056" });

/**
 * Tracks which page is in view while the user scrolls or swipes. The pages are
 * watched again whenever they appear, e.g. after "See an example" on the start page.
 */
const useActivePage = (
    pages: Readonly<Partial<Record<PageId, HTMLElement | null>>>,
    shown: boolean,
) => {
    const [active, setActive] = useState<PageId>("card");

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    const page = pageIds.find((id) => pages[id] === entry.target);
                    if (entry.isIntersecting && page) {
                        setActive(page);
                    }
                }
            },
            // The page across the middle of the screen, however long it is
            { rootMargin: "-50% 0px" },
        );
        for (const id of pageIds) {
            const element = pages[id];
            if (element) {
                observer.observe(element);
            }
        }

        return () => observer.disconnect();
    }, [pages, shown]);

    return active;
};

export const App = () => {
    const [card, setCard] = useState<O.Option<R.Result<Card, ExpandError>>>(O.none);
    const [expanded, setExpanded] = useState(false);
    const pages = useRef<Partial<Record<PageId, HTMLElement | null>>>({});
    const params = paramsFromLocation(window.location);
    const view = viewFor(params, card);
    // The start page has none of the pages: no menu to follow, no keys to take
    const shown = view.kind !== "start";
    const active = useActivePage(pages.current, shown);

    /** Brings a page into view and moves the focus there, so Tab goes on from it */
    const goTo = (id: PageId) => {
        const element = pages.current[id];
        // A page longer than the screen shows from its top
        const long = (element?.offsetHeight ?? 0) > window.innerHeight;
        element?.scrollIntoView({ block: long ? "start" : "center", inline: "center" });
        element?.focus({ preventScroll: true });
    };

    /** The page nearest the middle of the screen, measured now rather than trusting the observer */
    const pageInView = (): PageId => {
        const middle = (rect: DOMRect) =>
            Math.hypot(
                rect.left + rect.width / 2 - window.innerWidth / 2,
                rect.top + rect.height / 2 - window.innerHeight / 2,
            );
        const distance = (id: PageId) => {
            const element = pages.current[id];
            return element ? middle(element.getBoundingClientRect()) : Number.POSITIVE_INFINITY;
        };

        return pageIds.reduce((best, id) => (distance(id) < distance(best) ? id : best));
    };

    // Arrow keys, Page Up/Down, Home and End move between the pages (#75)
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            if (
                !shown ||
                event.defaultPrevented ||
                event.altKey ||
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                target?.closest("input, textarea, select, [contenteditable]")
            ) {
                return;
            }
            pipe(
                pageForKey(event.key, pageInView(), pageIds),
                O.match({
                    onNone: () => undefined,
                    onSome: (id) => {
                        event.preventDefault();
                        goTo(id);
                    },
                }),
            );
        };
        window.addEventListener("keydown", onKey);

        return () => window.removeEventListener("keydown", onKey);
    });

    useEffect(() => {
        const load = () => void loadCard(window.location).then((result) => setCard(O.some(result)));
        load();
        window.addEventListener("hashchange", load);

        return () => window.removeEventListener("hashchange", load);
    }, []);

    const base = appRoot;
    const loaded = view.kind === "card" ? view.card : O.none;

    useEffect(() => {
        document.title = pipe(
            loaded,
            O.match({ onNone: () => text.defaultTitle, onSome: windowTitle }),
        );
    });

    // No card to show: say what this is and lead to the editor (#4), and say why
    // when the link had something in it that is no card
    if (view.kind === "start") {
        return (
            <main class="app">
                {O.isSome(welcomeBackground) ? (
                    <img
                        class="backdrop"
                        src={welcomeBackground.value.src}
                        srcset={O.toUndefined(welcomeBackground.value.srcset)}
                        sizes="100vmax"
                        alt=""
                    />
                ) : null}
                <section class="page">
                    <WelcomePage
                        newLink={editorLink(base, "")}
                        exampleLink={`${base}#${exampleParams}`}
                        notice={O.map((why: "newer" | "unreadable") => text.errors[why])(
                            view.notice,
                        )}
                    />
                </section>
            </main>
        );
    }

    const url = window.location.href;
    const mode = shareMode(navigator, url);
    const apple = isApple(navigator.userAgent);
    const cardBackground = O.flatMap((c: Card) => c.background)(loaded);
    const background = pipe(cardBackground, O.flatMap(backgroundImage), O.flatMap(backgroundOf));

    const page = (id: PageId, content: preact.ComponentChild) => (
        <section
            class="page"
            id={id}
            aria-label={pageLabels[id]}
            tabIndex={-1}
            ref={(element) => {
                pages.current[id] = element;
            }}
        >
            {content}
        </section>
    );

    return (
        <main
            class="app"
            style={{
                ...themeStyle(O.flatMap((c: Card) => c.theme)(loaded)),
                ...backgroundStyle(cardBackground),
                ...textStyle(O.flatMap((c: Card) => c.textColor)(loaded)),
            }}
        >
            {O.isSome(background) ? (
                <img
                    class="backdrop"
                    src={background.value.src}
                    srcset={O.toUndefined(background.value.srcset)}
                    sizes="100vmax"
                    alt=""
                />
            ) : null}
            {page(
                "card",
                pipe(
                    loaded,
                    O.match({
                        onNone: () => null,
                        onSome: (c) => (
                            <CardPage
                                card={c}
                                expanded={expanded}
                                onToggle={() => setExpanded((e) => !e)}
                            />
                        ),
                    }),
                ),
            )}
            {page(
                "qr",
                <QrPage
                    url={url}
                    mode={mode}
                    apple={apple}
                    onShare={() => share(mode, url)}
                    onDownload={() =>
                        pipe(
                            loaded,
                            O.match({
                                onNone: () => Promise.reject(new Error("No card")),
                                onSome: downloadVCard,
                            }),
                        )
                    }
                />,
            )}
            {page(
                "info",
                <InfoPage newLink={editorLink(base, "")} editLink={editorLink(base, params)} />,
            )}
            {/*
             * Only on the card: once someone scrolled on, they know. Hidden, not removed,
             * so its icon is not fetched from the sprite again on every return
             */}
            <button
                type="button"
                class={active === "card" ? "scroll-hint" : "scroll-hint away"}
                aria-label={text.next(pageLabels.qr)}
                onClick={() => goTo("qr")}
            >
                <Icon id="arrow-down-s-line" />
            </button>
            <Menu active={active} onSelect={goTo} />
        </main>
    );
};
