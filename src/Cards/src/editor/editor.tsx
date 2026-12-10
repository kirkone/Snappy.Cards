import { useEffect, useMemo, useState } from "preact/hooks";
import { CardPage } from "../app/card-page";
import { downloadBlob, loadCard, rememberInstalledCard, svgToPng } from "../app/effects";
import { Icon } from "../app/icon";
import { backgroundOf } from "../app/images";
import { cardFileName, qrPngSize, qrSvg, themeStyle } from "../app/view-model";
import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type { AvatarShape, EntryType, Theme } from "../model/card";
import { freeIconId, freeIcons } from "../model/free-icons";
import { platformKeys, platforms } from "../model/platforms";
import { encodeCard, parseShape } from "../model/url-codec";
import {
    addEntry,
    cardLink,
    DEFAULT_THEME,
    type Draft,
    type DraftEntry,
    emptyDraft,
    fromCard,
    moveEntry,
    removeEntry,
    toCard,
    typeFromValue,
    typeValue,
    updateEntry,
    visibleOptions,
} from "./draft";
import { ImagePicker } from "./image-picker";

/** Where the cards live: the folder above the editor */
const CARD_BASE = new URL(import.meta.env.BASE_URL, window.location.origin).href;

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

const TextField = ({
    label,
    value,
    onChange,
    placeholder,
    hint,
    inputMode = "text",
}: TextFieldProps) => (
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
        <optgroup label="Contact and profiles">
            {platformKeys.map((key) => (
                <option key={key} value={platforms[key].param}>
                    <Icon id={platforms[key].icon} />
                    {platforms[key].label}
                </option>
            ))}
        </optgroup>
        <optgroup label="Free fields">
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
        return { inputMode: "text", placeholder: "Text or link" };
    }
    switch (platforms[type.platform].kind) {
        case "phone":
            return { inputMode: "tel", placeholder: "+49 123 4567890" };
        case "mail":
            return { inputMode: "email", placeholder: "me@example.com" };
        case "web":
            return { inputMode: "url", placeholder: "example.com" };
        case "profile":
            return { inputMode: "text", placeholder: "Username" };
    }
};

// ============================================================================
// Sections
// ============================================================================

type EntryRowProps = Readonly<{
    entry: DraftEntry;
    index: number;
    count: number;
    change: Change;
}>;

/** The icon an entry gets on the card */
/** The forms of the avatar, as the editor names them (#87) */
const shapeOptions: ReadonlyArray<readonly [AvatarShape, string]> = [
    ["round", "Round"],
    ["square", "Square"],
    ["portrait", "Portrait, 3:4"],
    ["landscape", "Landscape, 4:3"],
    ["original", "As the image is"],
];

const typeIcon = (type: EntryType): string =>
    type.kind === "platform" ? platforms[type.platform].icon : freeIconId(type.icon);

/** How an entry is called in the labels of its buttons */
const typeLabel = (type: EntryType): string =>
    type.kind === "platform" ? platforms[type.platform].label : type.icon;

const EntryRow = ({ entry, index, count, change }: EntryRowProps) => {
    const input = valueInput(entry.type);
    const name = typeLabel(entry.type);
    const update = (patch: Partial<Omit<DraftEntry, "id">>) =>
        change((d) => updateEntry(d, entry.id, patch));

    return (
        <li class="entry-tile">
            <span class="entry-icon">
                <Icon id={typeIcon(entry.type)} />
            </span>
            <select
                class="entry-kind"
                aria-label="Kind of entry"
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
                    type="button"
                    aria-label={`Move ${name} up`}
                    disabled={index === 0}
                    onClick={() => change((d) => moveEntry(d, entry.id, -1))}
                >
                    <Icon id="arrow-up-s-line" />
                </button>
                <button
                    type="button"
                    aria-label={`Move ${name} down`}
                    disabled={index === count - 1}
                    onClick={() => change((d) => moveEntry(d, entry.id, 1))}
                >
                    <Icon id="arrow-down-s-line" />
                </button>
                <button
                    type="button"
                    aria-label={`Remove ${name}`}
                    onClick={() => change((d) => removeEntry(d, entry.id))}
                >
                    <Icon id="close-line" />
                </button>
            </div>
            <input
                class="entry-value"
                aria-label="Value"
                inputMode={input.inputMode}
                placeholder={input.placeholder}
                value={entry.value}
                onInput={onInput((value) => update({ value }))}
            />
            <input
                class="entry-label"
                aria-label="Display text"
                placeholder="Display text, optional"
                value={entry.label}
                onInput={onInput((label) => update({ label }))}
            />
        </li>
    );
};

const Entries = ({ entries, change }: { entries: Draft["entries"]; change: Change }) => (
    <fieldset class="panel">
        <legend>Entries</legend>
        <ol class="entry-tiles">
            {entries.map((entry, index) => (
                <EntryRow
                    key={entry.id}
                    entry={entry}
                    index={index}
                    count={entries.length}
                    change={change}
                />
            ))}
        </ol>
        <select
            class="add-entry"
            aria-label="Add an entry"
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
                + Add an entry
            </option>
            <TypeOptions />
        </select>
    </fieldset>
);

const themeSliders: ReadonlyArray<readonly [keyof Theme, string, number]> = [
    ["hue", "Hue", 360],
    ["chroma", "Colorfulness", 100],
    ["lightness", "Lightness", 100],
    ["alpha", "Opacity", 100],
    ["blur", "Blur", 100],
];

const Look = ({ draft, change }: { draft: Draft; change: Change }) => (
    // The tracks of the sliders show the current colors
    <fieldset class="panel" style={themeStyle(O.some(draft.theme))}>
        <legend>Look</legend>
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
            Reset to the default look
        </button>
        <label class="field">
            <span>Visible entries</span>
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
            <small>The other entries are folded away behind a button on the card.</small>
        </label>
    </fieldset>
);

type CopyState = "idle" | "copied" | "failed";

/** Smallest PNG in pixels: sharp enough for print at a few centimeters */
const QR_PNG_MINIMUM = 1024;

const downloadQr = async (link: string, name: O.Option<string>, format: "svg" | "png") => {
    const svg = qrSvg(link);
    const blob =
        format === "svg"
            ? new Blob([svg], { type: "image/svg+xml" })
            : await svgToPng(svg, qrPngSize(link, QR_PNG_MINIMUM));

    downloadBlob(blob, cardFileName(name, format));
};

type LinkBoxProps = Readonly<{
    link: string;
    name: O.Option<string>;
    short: boolean;
    onShort: () => void;
}>;

const LinkBox = ({ link, name, short, onShort }: LinkBoxProps) => {
    const [copy, setCopy] = useState<CopyState>("idle");
    useEffect(() => setCopy("idle"), [link]);

    return (
        <section class="panel link-box" aria-label="Your link">
            <h2>Your link</h2>
            <output class="link">{link}</output>
            <label class="toggle">
                <input type="checkbox" checked={short} onChange={onShort} />
                Short link, gives a smaller QR code
            </label>
            <div class="panel-footer">
                <button
                    type="button"
                    onClick={() =>
                        navigator.clipboard.writeText(link).then(
                            () => setCopy("copied"),
                            () => setCopy("failed"),
                        )
                    }
                >
                    <Icon id="file-copy-line" />
                    {copy === "copied" ? "Copied" : copy === "failed" ? "Copy failed" : "Copy"}
                </button>
                <a href={link} target="_blank" rel="noopener">
                    <Icon id="external-link-line" />
                    Open
                </a>
                <button
                    type="button"
                    aria-label="Download the QR code as SVG"
                    onClick={() => void downloadQr(link, name, "svg")}
                >
                    <Icon id="qr-code-line" />
                    SVG
                </button>
                <button
                    type="button"
                    aria-label="Download the QR code as PNG"
                    onClick={() => void downloadQr(link, name, "png")}
                >
                    <Icon id="qr-code-line" />
                    PNG
                </button>
            </div>
        </section>
    );
};

// ============================================================================
// Editor
// ============================================================================

export const Editor = () => {
    const [draft, setDraft] = useState<Draft>(emptyDraft);
    const [short, setShort] = useState(false);
    const [link, setLink] = useState(CARD_BASE);
    const [expanded, setExpanded] = useState(false);
    const card = useMemo(() => toCard(draft), [draft]);

    // Start from the card in the editor's own link, e.g. "Edit this card"
    useEffect(() => {
        void loadCard(window.location).then((result) => {
            if (result._tag === "Ok") {
                setDraft(fromCard(result.value));
            }
        });
    }, []);

    useEffect(() => {
        let current = true;
        void cardLink(CARD_BASE, card, short).then((value) => current && setLink(value));
        // Keep the editor's link up to date, so a reload or bookmark keeps the work
        history.replaceState(null, "", `${window.location.pathname}#${encodeCard(card)}`);

        return () => {
            current = false;
        };
    }, [card, short]);

    const background = pipe(card.background, O.flatMap(backgroundOf));
    const text = (key: "name" | "job" | "sub") => (value: string) =>
        setDraft((d) => ({ ...d, [key]: value }));

    const backdrop = O.isSome(background) ? (
        <img
            class="backdrop"
            src={background.value.src}
            srcset={O.toUndefined(background.value.srcset)}
            sizes="100vw"
            alt=""
        />
    ) : null;

    return (
        <div class="editor">
            {/* The card's background lies behind the whole editor */}
            {backdrop}
            <form class="form" onSubmit={(event) => event.preventDefault()}>
                <h1>Make your card</h1>
                <LinkBox
                    link={link}
                    name={card.name}
                    short={short}
                    onShort={() => setShort((s) => !s)}
                />
                <fieldset class="panel">
                    <legend>About you</legend>
                    <TextField label="Name" value={draft.name} onChange={text("name")} />
                    <TextField label="Job" value={draft.job} onChange={text("job")} />
                    <TextField
                        label="Footer"
                        value={draft.sub}
                        hint="A short line at the bottom of the card."
                        onChange={text("sub")}
                    />
                </fieldset>
                <fieldset class="panel">
                    <legend>Images</legend>
                    <ImagePicker
                        label="Avatar"
                        value={draft.avatar}
                        onChange={(avatar) => setDraft((d) => ({ ...d, avatar }))}
                    />
                    <label class="field">
                        <span>Avatar shape</span>
                        <select
                            value={draft.shape}
                            onChange={onInput((value) =>
                                pipe(
                                    parseShape(value),
                                    O.match({
                                        onNone: () => undefined,
                                        onSome: (shape) => setDraft((d) => ({ ...d, shape })),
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
                    <ImagePicker
                        label="Background"
                        value={draft.background}
                        onChange={(background) => setDraft((d) => ({ ...d, background }))}
                    />
                    <small>
                        An image from another website shows its owner who looks at your card.
                    </small>
                </fieldset>
                <Entries entries={draft.entries} change={setDraft} />
                <Look draft={draft} change={setDraft} />
                {/* The end of the form: leaves the editor for the finished card, in the same window */}
                <a class="done" href={link} onClick={() => rememberInstalledCard(link)}>
                    <Icon id="id-card-line" />
                    Done, show my card
                </a>
            </form>
            <section class="preview" style={themeStyle(card.theme)} aria-label="Preview">
                {/* Its own copy for small screens, where the form scrolls below it */}
                {backdrop}
                <CardPage card={card} expanded={expanded} onToggle={() => setExpanded((e) => !e)} />
            </section>
        </div>
    );
};
