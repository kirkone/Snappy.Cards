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
    pageAt,
    pageForKey,
    scrollWithin,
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
        let observer: IntersectionObserver | undefined;
        // The page across a line in the middle of the screen, however long it is. In
        // pixels: browsers do not agree what a percentage of the height refers to.
        const watch = () => {
            observer?.disconnect();
            const above = Math.floor(window.innerHeight / 2);
            const below = window.innerHeight - above - 1;
            observer = new IntersectionObserver(
                (entries) => {
                    for (const entry of entries) {
                        const page = pageIds.find((id) => pages[id] === entry.target);
                        if (entry.isIntersecting && page) {
                            setActive(page);
                        }
                    }
                },
                { rootMargin: `-${above}px 0px -${below}px 0px` },
            );
            for (const id of pageIds) {
                const element = pages[id];
                if (element) {
                    observer.observe(element);
                }
            }
        };
        watch();
        window.addEventListener("resize", watch);

        return () => {
            window.removeEventListener("resize", watch);
            observer?.disconnect();
        };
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
    const goTo = (id: PageId, from: "above" | "below" = "above") => {
        const element = pages.current[id];
        // A page longer than the screen shows the edge one comes from: going back, its end
        const long = (element?.offsetHeight ?? 0) > window.innerHeight;
        const block = long ? (from === "below" ? "end" : "start") : "center";
        element?.scrollIntoView({ block, inline: "center" });
        element?.focus({ preventScroll: true });
    };

    /** The page across the middle of the screen, measured now rather than trusting the observer */
    const pageInView = (): O.Option<Readonly<{ id: PageId; element: HTMLElement }>> =>
        pipe(
            pageAt(
                window.innerHeight / 2,
                pageIds.flatMap((id) => {
                    const box = pages.current[id]?.getBoundingClientRect();
                    return box ? [{ id, top: box.top, bottom: box.bottom }] : [];
                }),
            ),
            O.flatMap((id) =>
                pipe(
                    O.fromNullable(pages.current[id]),
                    O.map((element) => ({ id, element })),
                ),
            ),
        );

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
                pageInView(),
                O.match({
                    onNone: () => undefined,
                    onSome: ({ id: current, element }) => {
                        // A long page scrolls on first; only at its edge does the key change pages
                        const by = scrollWithin(
                            event.key,
                            element.getBoundingClientRect(),
                            window.innerHeight,
                        );
                        if (by !== 0) {
                            event.preventDefault();
                            element.parentElement?.scrollBy({ top: by });
                            return;
                        }
                        pipe(
                            pageForKey(event.key, current, pageIds),
                            O.match({
                                onNone: () => undefined,
                                onSome: (id) => {
                                    event.preventDefault();
                                    goTo(
                                        id,
                                        pageIds.indexOf(id) < pageIds.indexOf(current)
                                            ? "below"
                                            : "above",
                                    );
                                },
                            }),
                        );
                    },
                }),
            );
        };
        window.addEventListener("keydown", onKey);

        return () => window.removeEventListener("keydown", onKey);
    });

    useEffect(() => {
        // Unpacking takes a moment: only the card of the latest link may show
        let latest = 0;
        const load = () => {
            const mine = ++latest;
            void loadCard(window.location).then((result) => {
                if (mine === latest) {
                    setCard(O.some(result));
                }
            });
        };
        load();
        window.addEventListener("hashchange", load);

        return () => {
            latest = Number.NaN;
            window.removeEventListener("hashchange", load);
        };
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
            <Menu active={active} onSelect={(id) => goTo(id)} />
        </main>
    );
};
