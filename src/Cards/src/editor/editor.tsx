import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { CardPage } from "../app/card-page";
import { downloadBlob, loadCard, rememberInstalledCard, svgToPng } from "../app/effects";
import { Icon } from "../app/icon";
import { backgroundOf } from "../app/images";
import { appRoot } from "../app/root";
import {
    backgroundImage,
    backgroundStyle,
    cardFileName,
    platformName,
    themeStyle,
} from "../app/view-model";
import { pipe } from "../fp/function";
import * as O from "../fp/option";
import { type AvatarShape, avatarShapes, type EntryType, type Theme } from "../model/card";
import { packedLink } from "../model/compression";
import { freeIconId, freeIcons } from "../model/free-icons";
import { platformKeys, platforms } from "../model/platforms";
import { encodeCard, parseShape } from "../model/url-codec";
import { BackgroundPicker } from "./background-picker";
import {
    addEntry,
    cardLink,
    DEFAULT_THEME,
    type Draft,
    type DraftEntry,
    emptyDraft,
    fromCard,
    moveEntry,
    moveEntryTo,
    removeEntry,
    toCard,
    typeFromValue,
    typeValue,
    updateEntry,
    visibleOptions,
} from "./draft";
import * as H from "./history";
import { ImagePicker } from "./image-picker";
import { text } from "./text";

/** Where the cards live: the folder above the editor */
const CARD_BASE = appRoot;

type Change = (update: (draft: Draft) => Draft) => void;

/**
 * Only the keyboard changes, the input stays `type="text"`: an url input would reject
 * "example.com", which the card accepts.
 */
type InputMode = "text" | "tel" | "email" | "url" | "numeric";

const onInput =
    (set: (value: string) => void) =>
    (event: Event): void =>
        set((event.currentTarget as HTMLInputElement | HTMLSelectElement).value);

// ============================================================================
// Fields
// ============================================================================

type TextFieldProps = Readonly<{
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    hint?: string;
    inputMode?: InputMode;
}>;

const TextField = ({ label, value, onChange, placeholder, hint, inputMode }: TextFieldProps) => (
    <label class="field">
        <span>{label}</span>
        <input
            inputMode={inputMode}
            value={value}
            placeholder={placeholder}
            onInput={onInput(onChange)}
        />
        {hint ? <small>{hint}</small> : null}
    </label>
);

/**
 * The kinds of entries. Each option carries its icon: browsers with a customizable
 * select show it in the list, the others show the text only.
 */
const TypeOptions = ({ current }: { current?: EntryType }) => (
    <>
        <optgroup label={text.entries.contact}>
            {platformKeys.map((key) => (
                <option key={key} value={platforms[key].param}>
                    <Icon id={platforms[key].icon} />
                    {platformName(key)}
                </option>
            ))}
        </optgroup>
        <optgroup label={text.entries.free}>
            {Object.keys(freeIcons).map((name) => (
                <option key={name} value={`x-${name}`}>
                    <Icon id={freeIconId(name)} />
                    {name}
                </option>
            ))}
            {/* An icon the editor does not offer, from an older or hand-made link */}
            {current?.kind === "free" && !Object.hasOwn(freeIcons, current.icon) ? (
                <option value={`x-${current.icon}`}>
                    <Icon id={freeIconId(current.icon)} />
                    {current.icon}
                </option>
            ) : null}
        </optgroup>
    </>
);

const valueInput = (type: EntryType): Readonly<{ inputMode: InputMode; placeholder: string }> => {
    if (type.kind === "free") {
        return { inputMode: "text", placeholder: text.entries.textOrLink };
    }
    switch (platforms[type.platform].kind) {
        case "phone":
            return { inputMode: "tel", placeholder: "+49 123 4567890" };
        case "mail":
            return { inputMode: "email", placeholder: "me@example.com" };
        case "web":
            return { inputMode: "url", placeholder: "example.com" };
        case "profile":
            return { inputMode: "text", placeholder: text.entries.username };
    }
};

// ============================================================================
// Content: name, job, footer and the entries
// ============================================================================

/** The icon an entry gets on the card */
const typeIcon = (type: EntryType): string =>
    type.kind === "platform" ? platforms[type.platform].icon : freeIconId(type.icon);

/** How an entry is called in the labels of its buttons */
const typeLabel = (type: EntryType): string =>
    type.kind === "platform" ? platformName(type.platform) : type.icon;

const MOVE_HINT_ID = "entry-move-hint";

/**
 * Where a dragged entry belongs: after every other entry whose middle lies above
 * the pointer.
 */
const dropIndex = (list: Element, dragged: Element, y: number): number =>
    [...list.children].filter((item) => {
        if (item === dragged) {
            return false;
        }
        const box = item.getBoundingClientRect();

        return box.top + box.height / 2 < y;
    }).length;

type EntryRowProps = Readonly<{
    entry: DraftEntry;
    index: number;
    change: Change;
}>;

const EntryRow = ({ entry, index, change }: EntryRowProps) => {
    const input = valueInput(entry.type);
    const name = typeLabel(entry.type);
    const row = useRef<HTMLLIElement>(null);
    const handle = useRef<HTMLButtonElement>(null);
    const [dragging, setDragging] = useState(false);
    // Moving the row in the list takes the focus away; the handle gets it back
    const keepFocus = useRef(false);
    const update = (patch: Partial<Omit<DraftEntry, "id">>) =>
        change((d) => updateEntry(d, entry.id, patch));

    useEffect(() => {
        if (keepFocus.current) {
            keepFocus.current = false;
            handle.current?.focus();
        }
    }, [index]);

    const dragTo = (y: number) => {
        const item = row.current;
        const list = item?.parentElement;
        if (item && list) {
            const to = dropIndex(list, item, y);
            change((d) => moveEntryTo(d, entry.id, to));
        }
    };

    return (
        <li ref={row} class={`entry-tile ${dragging ? "dragging" : ""}`}>
            <span class="entry-icon">
                <Icon id={typeIcon(entry.type)} />
            </span>
            <select
                class="entry-kind"
                aria-label={text.entries.kind}
                value={typeValue(entry.type)}
                onChange={onInput((value) =>
                    pipe(
                        typeFromValue(value),
                        O.match({ onNone: () => undefined, onSome: (type) => update({ type }) }),
                    ),
                )}
            >
                <TypeOptions current={entry.type} />
            </select>
            <div class="row-actions">
                <button
                    ref={handle}
                    type="button"
                    class="entry-handle"
                    aria-label={text.entries.move(name)}
                    aria-describedby={MOVE_HINT_ID}
                    onPointerDown={(event) => {
                        event.currentTarget.setPointerCapture(event.pointerId);
                        setDragging(true);
                    }}
                    onPointerMove={(event) => {
                        if (dragging) {
                            dragTo(event.clientY);
                        }
                    }}
                    onPointerUp={() => setDragging(false)}
                    onPointerCancel={() => setDragging(false)}
                    onKeyDown={(event) => {
                        const by = { ArrowUp: -1, ArrowDown: 1 }[event.key] as -1 | 1 | undefined;
                        if (by) {
                            event.preventDefault();
                            keepFocus.current = true;
                            change((d) => moveEntry(d, entry.id, by));
                        }
                    }}
                >
                    <Icon id="draggable-line" />
                </button>
                <button
                    type="button"
                    aria-label={text.entries.remove(name)}
                    onClick={() => change((d) => removeEntry(d, entry.id))}
                >
                    <Icon id="close-line" />
                </button>
            </div>
            <input
                class="entry-value"
                aria-label={text.entries.value}
                inputMode={input.inputMode}
                placeholder={input.placeholder}
                value={entry.value}
                onInput={onInput((value) => update({ value }))}
            />
            <input
                class="entry-label"
                aria-label={text.entries.display}
                placeholder={text.entries.displayOptional}
                value={entry.label}
                onInput={onInput((label) => update({ label }))}
            />
        </li>
    );
};

const Entries = ({ entries, change }: { entries: Draft["entries"]; change: Change }) => (
    <section class="group" aria-labelledby="entries-heading">
        <h2 id="entries-heading">{text.entries.heading}</h2>
        <p id={MOVE_HINT_ID} hidden>
            {text.entries.moveHint}
        </p>
        <ol class="entry-tiles">
            {entries.map((entry, index) => (
                <EntryRow key={entry.id} entry={entry} index={index} change={change} />
            ))}
        </ol>
        <select
            class="add-entry"
            aria-label={text.entries.add}
            value=""
            onChange={(event) => {
                const select = event.currentTarget;
                pipe(
                    typeFromValue(select.value),
                    O.match({
                        onNone: () => undefined,
                        onSome: (type) => change((d) => addEntry(d, type)),
                    }),
                );
                select.value = "";
            }}
        >
            <option value="" disabled>
                + {text.entries.add}
            </option>
            <TypeOptions />
        </select>
    </section>
);

const ContentTab = ({ draft, change }: { draft: Draft; change: Change }) => {
    const setText = (key: "name" | "job" | "sub") => (value: string) =>
        change((d) => ({ ...d, [key]: value }));

    return (
        <>
            <div class="group">
                <TextField label={text.about.name} value={draft.name} onChange={setText("name")} />
                <TextField label={text.about.job} value={draft.job} onChange={setText("job")} />
                <TextField
                    label={text.about.footer}
                    value={draft.sub}
                    hint={text.about.footerHint}
                    onChange={setText("sub")}
                />
            </div>
            <Entries entries={draft.entries} change={change} />
        </>
    );
};

// ============================================================================
// Images: avatar, its shape and the background
// ============================================================================

/** The forms of the avatar, as the editor names them (#87) */
const shapeOptions: ReadonlyArray<readonly [AvatarShape, string]> = avatarShapes.map(
    (shape) => [shape, text.images.shapes[shape]] as const,
);

const ImagesTab = ({ draft, change }: { draft: Draft; change: Change }) => (
    <div class="group">
        <ImagePicker
            label={text.images.avatar}
            value={draft.avatar}
            onChange={(avatar) => change((d) => ({ ...d, avatar }))}
        />
        <label class="field">
            <span>{text.images.shape}</span>
            <select
                value={draft.shape}
                onChange={onInput((value) =>
                    pipe(
                        parseShape(value),
                        O.match({
                            onNone: () => undefined,
                            onSome: (shape) => change((d) => ({ ...d, shape })),
                        }),
                    ),
                )}
            >
                {shapeOptions.map(([shape, label]) => (
                    <option key={shape} value={shape}>
                        {label}
                    </option>
                ))}
            </select>
        </label>
        <BackgroundPicker
            value={draft.background}
            onChange={(background) => change((d) => ({ ...d, background }))}
        />
    </div>
);

// ============================================================================
// Look: the glass and how many entries show
// ============================================================================

const themeSliders: ReadonlyArray<readonly [keyof Theme, string, number]> = [
    ["hue", text.look.sliders.hue, 360],
    ["chroma", text.look.sliders.chroma, 100],
    ["lightness", text.look.sliders.lightness, 100],
    ["alpha", text.look.sliders.alpha, 100],
    ["blur", text.look.sliders.blur, 100],
];

const LookTab = ({ draft, change }: { draft: Draft; change: Change }) => (
    <>
        {/* The tracks of the sliders show the current colors */}
        <section
            class="group"
            aria-labelledby="glass-heading"
            style={themeStyle(O.some(draft.theme))}
        >
            <h2 id="glass-heading">{text.look.glass}</h2>
            {themeSliders.map(([key, label, max]) => (
                <label key={key} class="slider">
                    <span>{label}</span>
                    <input
                        class={`range range-${key}`}
                        type="range"
                        min={0}
                        max={max}
                        value={draft.theme[key]}
                        onInput={onInput((value) =>
                            change((d) => ({ ...d, theme: { ...d.theme, [key]: Number(value) } })),
                        )}
                    />
                    {/* The slider tells screen readers its value itself */}
                    <output aria-hidden="true">{draft.theme[key]}</output>
                </label>
            ))}
            <button
                type="button"
                class="link-button"
                onClick={() => change((d) => ({ ...d, theme: DEFAULT_THEME }))}
            >
                {text.look.reset}
            </button>
        </section>
        <div class="group">
            <label class="field">
                <span>{text.look.visible}</span>
                <select
                    value={draft.maxDetails.trim()}
                    onChange={onInput((maxDetails) => change((d) => ({ ...d, maxDetails })))}
                >
                    {visibleOptions(draft.entries.length, draft.maxDetails).map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
                <small>{text.look.visibleHint}</small>
            </label>
        </div>
    </>
);

// ============================================================================
// Tabs
// ============================================================================

const tabs = ["content", "images", "look"] as const;
type Tab = (typeof tabs)[number];

/** Arrow keys, Home and End move between the tabs, as in every tab list */
const nextTab = (current: Tab, key: string): Tab | undefined => {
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

const TabList = ({ active, select }: { active: Tab; select: (tab: Tab) => void }) => (
    <div class="tabs" role="tablist" aria-label={text.tabs.label}>
        {tabs.map((tab) => (
            <button
                key={tab}
                type="button"
                role="tab"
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
                {text.tabs[tab]}
            </button>
        ))}
    </div>
);

// ============================================================================
// Share: the link, its QR code and the downloads
// ============================================================================

type CopyState = "idle" | "copied" | "failed";

/** Smallest PNG in pixels: sharp enough for print at a few centimeters */
const QR_PNG_MINIMUM = 1024;

/** The QR code of the card; the generator loads only when it is needed */
const qrCode = async (link: string) => {
    const [{ qrPngSize, qrSvg }, packed] = await Promise.all([
        import("../app/qr"),
        packedLink(link),
    ]);

    return { svg: qrSvg(packed), pngSize: qrPngSize(packed, QR_PNG_MINIMUM) };
};

const downloadQr = async (link: string, name: O.Option<string>, format: "svg" | "png") => {
    const { svg, pngSize } = await qrCode(link);
    const blob =
        format === "svg"
            ? new Blob([svg], { type: "image/svg+xml" })
            : await svgToPng(svg, pngSize);

    downloadBlob(blob, cardFileName(name, format));
};

type ShareDialogProps = Readonly<{
    dialog: preact.RefObject<HTMLDialogElement | null>;
    open: boolean;
    onClose: () => void;
    link: string;
    name: O.Option<string>;
}>;

const ShareDialog = ({ dialog, open, onClose, link, name }: ShareDialogProps) => {
    const [copy, setCopy] = useState<CopyState>("idle");
    const [qr, setQr] = useState<string>();
    useEffect(() => setCopy("idle"), [link]);

    // The code is drawn while the dialog is open, and again when the card changes
    useEffect(() => {
        if (!open) {
            return;
        }
        let current = true;
        void qrCode(link).then(({ svg }) => {
            if (current) {
                setQr(`data:image/svg+xml,${encodeURIComponent(svg)}`);
            }
        });

        return () => {
            current = false;
        };
    }, [open, link]);

    return (
        <dialog ref={dialog} class="share-dialog" aria-labelledby="share-heading" onClose={onClose}>
            <header>
                <h2 id="share-heading">{text.link.heading}</h2>
                <button
                    type="button"
                    class="dialog-close"
                    aria-label={text.link.close}
                    onClick={() => dialog.current?.close()}
                >
                    <Icon id="close-line" />
                </button>
            </header>
            <div class="share-body">
                <div class="share-qr">
                    {open && qr ? <img src={qr} alt={text.link.qr} /> : null}
                </div>
                <output class="link">{link}</output>
                <div class="share-actions">
                    <button
                        type="button"
                        class="primary"
                        onClick={() =>
                            navigator.clipboard.writeText(link).then(
                                () => setCopy("copied"),
                                () => setCopy("failed"),
                            )
                        }
                    >
                        <Icon id="file-copy-line" />
                        {copy === "copied"
                            ? text.link.copied
                            : copy === "failed"
                              ? text.link.copyFailed
                              : text.link.copy}
                    </button>
                    {"share" in navigator ? (
                        <button
                            type="button"
                            onClick={() => void navigator.share({ url: link }).catch(() => {})}
                        >
                            <Icon id="share-box-line" />
                            {text.link.system}
                        </button>
                    ) : null}
                    <a class="button" href={link} target="_blank" rel="noopener">
                        <Icon id="external-link-line" />
                        {text.link.open}
                    </a>
                    <button
                        type="button"
                        aria-label={text.link.svg}
                        onClick={() => void downloadQr(link, name, "svg")}
                    >
                        <Icon id="download-2-line" />
                        SVG
                    </button>
                    <button
                        type="button"
                        aria-label={text.link.png}
                        onClick={() => void downloadQr(link, name, "png")}
                    >
                        <Icon id="download-2-line" />
                        PNG
                    </button>
                </div>
            </div>
        </dialog>
    );
};

// ============================================================================
// Editor
// ============================================================================

export const Editor = () => {
    const [steps, setSteps] = useState(() => H.start<Draft>(emptyDraft));
    const [tab, setTab] = useState<Tab>("content");
    const [expanded, setExpanded] = useState(false);
    const share = useRef<HTMLDialogElement>(null);
    const [sharing, setSharing] = useState(false);
    const draft = steps.present;
    const card = useMemo(() => toCard(draft), [draft]);
    const change: Change = (update) => setSteps((h) => H.record(h, update(h.present), Date.now()));

    // Start from the card in the editor's own link, e.g. "Edit this card"
    useEffect(() => {
        void loadCard(window.location).then((result) => {
            if (result._tag === "Ok") {
                setSteps(H.start(fromCard(result.value)));
            }
        });
    }, []);

    const link = cardLink(CARD_BASE, card);

    // Keep the editor's link up to date, so a reload or bookmark keeps the work
    useEffect(() => {
        history.replaceState(null, "", `${window.location.pathname}#${encodeCard(card)}`);
    }, [card]);

    const background = pipe(card.background, O.flatMap(backgroundImage), O.flatMap(backgroundOf));
    const look = { ...themeStyle(card.theme), ...backgroundStyle(card.background) };
    const Panel = { content: ContentTab, images: ImagesTab, look: LookTab }[tab];

    return (
        <div class="editor">
            <header class="top-bar">
                <h1>{text.heading}</h1>
                <div class="toolbar">
                    <button
                        type="button"
                        class="icon-button"
                        aria-label={text.toolbar.undo}
                        title={text.toolbar.undo}
                        disabled={!H.canUndo(steps)}
                        onClick={() => setSteps(H.undo)}
                    >
                        <Icon id="arrow-go-back-line" />
                    </button>
                    <button
                        type="button"
                        class="icon-button"
                        aria-label={text.toolbar.redo}
                        title={text.toolbar.redo}
                        disabled={!H.canRedo(steps)}
                        onClick={() => setSteps(H.redo)}
                    >
                        <Icon id="arrow-go-forward-line" />
                    </button>
                    {/* Leaves the editor for the finished card, in the same window */}
                    <a class="button" href={link} onClick={() => rememberInstalledCard(link)}>
                        <Icon id="id-card-line" />
                        <span class="label">{text.done}</span>
                    </a>
                    <button
                        type="button"
                        class="button primary"
                        onClick={() => {
                            setSharing(true);
                            share.current?.showModal();
                        }}
                    >
                        <Icon id="share-fill" />
                        <span class="label">{text.toolbar.share}</span>
                    </button>
                </div>
            </header>
            <main class="workspace">
                <section class="inspector">
                    <TabList active={tab} select={setTab} />
                    <div
                        class="tab-panel"
                        id="tab-panel"
                        role="tabpanel"
                        aria-labelledby={`tab-${tab}`}
                    >
                        <form class="form" onSubmit={(event) => event.preventDefault()}>
                            <Panel draft={draft} change={change} />
                        </form>
                    </div>
                </section>
                {/* The card as it will look: its theme on its own background */}
                <section class="stage" style={look} aria-label={text.preview}>
                    {O.isSome(background) ? (
                        <img
                            class="backdrop"
                            src={background.value.src}
                            srcset={O.toUndefined(background.value.srcset)}
                            sizes="100vmax"
                            alt=""
                        />
                    ) : null}
                    <CardPage
                        card={card}
                        heading="h2"
                        expanded={expanded}
                        onToggle={() => setExpanded((e) => !e)}
                    />
                </section>
            </main>
            <ShareDialog
                dialog={share}
                open={sharing}
                onClose={() => setSharing(false)}
                link={link}
                name={card.name}
            />
        </div>
    );
};
