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
import { editorLink, isApple, pageForKey, shareMode, themeStyle, windowTitle } from "./view-model";
import { WelcomePage } from "./welcome-page";

/** The card behind "See an example" on the start page */
const exampleParams =
    "name=Alex%20Example&job=Designer&sub=Made%20with%20Snappy%20Cards&avatar=snappy:1027&background=snappy:1056&mail=alex@example.com&web=example.com&in=example";

/** The backdrop of the start page */
const welcomeBackground = backgroundOf({ kind: "snappy", id: "1056" });

const errorMessage = (error: ExpandError): string =>
    error.type === "UnknownVersion"
        ? "This link was made by a newer version of Snappy Cards. Try reloading the page."
        : "This link is damaged. Ask for a new one.";

/** Tracks which page is in view while the user scrolls or swipes. */
const useActivePage = (pages: Readonly<Partial<Record<PageId, HTMLElement | null>>>) => {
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
            { threshold: 0.6 },
        );
        for (const id of pageIds) {
            const element = pages[id];
            if (element) {
                observer.observe(element);
            }
        }

        return () => observer.disconnect();
    }, [pages]);

    return active;
};

export const App = () => {
    const [card, setCard] = useState<O.Option<R.Result<Card, ExpandError>>>(O.none);
    const [expanded, setExpanded] = useState(false);
    const pages = useRef<Partial<Record<PageId, HTMLElement | null>>>({});
    const active = useActivePage(pages.current);

    /** Brings a page into view and moves the focus there, so Tab goes on from it */
    const goTo = (id: PageId) => {
        const element = pages.current[id];
        element?.scrollIntoView({ block: "center", inline: "center" });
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

    const loaded = pipe(
        card,
        O.flatMap((result) => (result._tag === "Ok" ? O.some(result.value) : O.none)),
    );

    const base = import.meta.env.BASE_URL;
    const params = paramsFromLocation(window.location);

    useEffect(() => {
        document.title = pipe(
            params === "" ? O.none : loaded,
            O.match({ onNone: () => "Snappy Cards", onSome: windowTitle }),
        );
    });

    // A link without a card: say what this is and lead to the editor (#4)
    if (params === "") {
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
                <section class="page welcome-page">
                    <WelcomePage
                        newLink={editorLink(base, "")}
                        exampleLink={`${base}#${exampleParams}`}
                    />
                </section>
            </main>
        );
    }

    const url = window.location.href;
    const mode = shareMode(navigator, url);
    const apple = isApple(navigator.userAgent);
    const background = pipe(
        loaded,
        O.flatMap((c) => c.background),
        O.flatMap(backgroundOf),
    );

    const page = (id: PageId, content: preact.ComponentChild) => {
        const next = pageIds[pageIds.indexOf(id) + 1];

        return (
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
                {next ? (
                    <button
                        type="button"
                        class="next-page"
                        aria-label={`Next: ${pageLabels[next]}`}
                        onClick={() => goTo(next)}
                    >
                        <Icon id="arrow-down-s-line" />
                    </button>
                ) : null}
            </section>
        );
    };

    return (
        <main class="app" style={themeStyle(O.flatMap((c: Card) => c.theme)(loaded))}>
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
                    card,
                    O.match({
                        onNone: () => null,
                        onSome: (result) =>
                            result._tag === "Ok" ? (
                                <CardPage
                                    card={result.value}
                                    expanded={expanded}
                                    onToggle={() => setExpanded((e) => !e)}
                                />
                            ) : (
                                <div class="glass" role="alert">
                                    {errorMessage(result.error)}
                                </div>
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
            <Menu active={active} onSelect={goTo} />
        </main>
    );
};
