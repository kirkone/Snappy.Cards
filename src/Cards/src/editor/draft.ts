/**
 * The editor's form state and how it turns into a card and a link.
 *
 * The form works with plain strings, so half-typed values are kept as they are.
 * `toCard` decides what ends up in the link: empty fields and entries are left out.
 */

import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type { AvatarShape, Card, Color, EntryType, ImageRef, Theme } from "../model/card";
import { freeIcons } from "../model/free-icons";
import { platformByParam } from "../model/platforms";
import {
    backgroundToParam,
    decodeCard,
    encodeCard,
    entryParam,
    parseBackground,
    parseImage,
    parseMaxDetails,
} from "../model/url-codec";
import { text as ui } from "./text";

export type DraftEntry = Readonly<{
    /** Stable key for the list, never part of the link */
    id: number;
    type: EntryType;
    value: string;
    label: string;
}>;

export type Draft = Readonly<{
    name: string;
    job: string;
    sub: string;
    /** `snappy:<id>` or a URL, as in the link */
    avatar: string;
    shape: AvatarShape;
    /** `snappy:<id>`, a URL or `color:h.c.l`, as in the link */
    background: string;
    maxDetails: string;
    theme: Theme;
    /** None: white or black, as the glass needs */
    textColor: O.Option<Color>;
    entries: ReadonlyArray<DraftEntry>;
}>;

/** Where an image comes from: a built-in one, an own URL, a plain color (background only) or none */
export type ImageSource = "none" | "library" | "url" | "color";

/**
 * Where the image of an avatar or background field comes from. An empty field
 * has none, unless the library or an own URL was just chosen: those start empty.
 * A color is never empty, so an empty field is not one, whatever was chosen
 * (e.g. after undoing the choice of a color). An own URL, once chosen, takes any
 * text: what is typed or pasted there stays in the field to be edited.
 */
/** A source chosen in a picker, with the value the picker wrote along with it */
export type Choice = Readonly<{ source: ImageSource; value: string }>;

/**
 * A choice holds only for the value written with it. A value from elsewhere
 * (undo, redo) says itself where it comes from.
 */
export const heldChoice = (choice: O.Option<Choice>, value: string): O.Option<ImageSource> =>
    O.isSome(choice) && choice.value.value === value ? O.some(choice.value.source) : O.none;

/**
 * The source a picker shows for a source of a value. A value the picker cannot show
 * as what it is, like a color it does not offer or one that does not read, stays
 * editable as text in the URL field.
 */
export const shownSource = (
    source: ImageSource,
    offered: ReadonlyArray<ImageSource>,
    readable: boolean,
): ImageSource => (offered.includes(source) && (source !== "color" || readable) ? source : "url");

export const imageSource = (value: string, chosen: O.Option<ImageSource>): ImageSource => {
    const trimmed = value.trim();

    return trimmed === ""
        ? pipe(
              chosen,
              O.flatMap((source) =>
                  source === "library" || source === "url" ? O.some(source) : O.none,
              ),
              O.getOrElse((): ImageSource => "none"),
          )
        : O.isSome(chosen) && chosen.value === "url"
          ? "url"
          : trimmed.startsWith("color:")
            ? "color"
            : trimmed.startsWith("snappy:")
              ? "library"
              : "url";
};

/** The look of a card without `theme`, as set in the stylesheet */
export const DEFAULT_THEME: Theme = { hue: 265, chroma: 10, lightness: 30, alpha: 20, blur: 20 };

export const emptyDraft: Draft = {
    name: "",
    job: "",
    sub: "",
    avatar: "",
    shape: "round",
    background: "",
    maxDetails: "",
    theme: DEFAULT_THEME,
    textColor: O.none,
    entries: [],
};

// ============================================================================
// Card <-> draft
// ============================================================================

const text = (value: O.Option<string>): string =>
    pipe(
        value,
        O.getOrElse(() => ""),
    );

const imageText = (image: O.Option<ImageRef>): string =>
    pipe(
        image,
        O.match({
            onNone: () => "",
            onSome: (i) => (i.kind === "snappy" ? `snappy:${i.id}` : i.url),
        }),
    );

export const fromCard = (card: Card): Draft => ({
    name: text(card.name),
    job: text(card.job),
    sub: text(card.sub),
    avatar: imageText(card.avatar),
    shape: pipe(
        card.shape,
        O.getOrElse((): AvatarShape => "round"),
    ),
    background: pipe(card.background, O.match({ onNone: () => "", onSome: backgroundToParam })),
    maxDetails: pipe(card.maxDetails, O.match({ onNone: () => "", onSome: String })),
    theme: pipe(
        card.theme,
        O.getOrElse(() => DEFAULT_THEME),
    ),
    textColor: card.textColor,
    entries: card.entries.map((entry, id) => ({
        id,
        type: entry.type,
        value: entry.value,
        label: text(entry.label),
    })),
});

const filled = (value: string): O.Option<string> => {
    const trimmed = value.trim();

    return trimmed === "" ? O.none : O.some(trimmed);
};

const sameTheme = (a: Theme, b: Theme): boolean =>
    a.hue === b.hue &&
    a.chroma === b.chroma &&
    a.lightness === b.lightness &&
    a.alpha === b.alpha &&
    a.blur === b.blur;

export const toCard = (draft: Draft): Card => ({
    name: filled(draft.name),
    job: filled(draft.job),
    sub: filled(draft.sub),
    avatar: pipe(filled(draft.avatar), O.flatMap(parseImage)),
    // Round is what a card without the parameter shows
    shape: draft.shape === "round" ? O.none : O.some(draft.shape),
    background: pipe(filled(draft.background), O.flatMap(parseBackground)),
    maxDetails: pipe(filled(draft.maxDetails), O.flatMap(parseMaxDetails)),
    // The default look needs no parameter
    theme: sameTheme(draft.theme, DEFAULT_THEME) ? O.none : O.some(draft.theme),
    textColor: draft.textColor,
    entries: draft.entries.flatMap(({ type, value, label }) =>
        pipe(
            filled(value),
            O.match({
                onNone: () => [],
                onSome: (v) => [{ type, value: v, label: filled(label) }],
            }),
        ),
    ),
});

/**
 * The card as its link will show it. The preview uses this, so what the form
 * allows but the link reads differently, e.g. a `|` in a value, shows as it will be.
 */
export const linkedCard = (draft: Draft): Card => decodeCard(encodeCard(toCard(draft)));

// ============================================================================
// Entries
// ============================================================================

const nextId = (entries: ReadonlyArray<DraftEntry>): number =>
    entries.reduce((max, entry) => Math.max(max, entry.id + 1), 0);

export const addEntry = (draft: Draft, type: EntryType): Draft => ({
    ...draft,
    entries: [...draft.entries, { id: nextId(draft.entries), type, value: "", label: "" }],
});

export const updateEntry = (
    draft: Draft,
    id: number,
    change: Partial<Omit<DraftEntry, "id">>,
): Draft => ({
    ...draft,
    entries: draft.entries.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)),
});

export const removeEntry = (draft: Draft, id: number): Draft => ({
    ...draft,
    entries: draft.entries.filter((entry) => entry.id !== id),
});

/** Moves an entry one place up (`-1`) or down (`1`); at the ends nothing changes. */
export const moveEntry = (draft: Draft, id: number, by: -1 | 1): Draft =>
    moveEntryTo(draft, id, draft.entries.findIndex((entry) => entry.id === id) + by);

/** Moves an entry to a place in the list, e.g. where it was dragged to. */
export const moveEntryTo = (draft: Draft, id: number, to: number): Draft => {
    const from = draft.entries.findIndex((entry) => entry.id === id);
    if (from < 0 || from === to || to < 0 || to >= draft.entries.length) {
        return draft;
    }
    const entries = [...draft.entries];
    const [moved] = entries.splice(from, 1);

    return moved ? { ...draft, entries: entries.toSpliced(to, 0, moved) } : draft;
};

// ============================================================================
// Entry types as select values
// ============================================================================

/** The URL parameter of an entry type doubles as the value in the type select. */
export const typeValue = entryParam;

export const typeFromValue = (value: string): O.Option<EntryType> => {
    const platform = platformByParam.get(value);
    if (platform) {
        return O.some({ kind: "platform", platform });
    }
    const icon = value.startsWith("x-") ? value.slice(2) : "";

    return Object.hasOwn(freeIcons, icon) ? O.some({ kind: "free", icon }) : O.none;
};

// ============================================================================
// Visible entries
// ============================================================================

export type VisibleOption = Readonly<{ value: string; label: string }>;

/**
 * The choices for how many entries are visible before the rest is folded away:
 * all, none, or the first few of the entries there are. A value from the link that
 * does not fit the entries any more is kept as a choice, so nothing changes silently.
 */
export const visibleOptions = (count: number, current: string): ReadonlyArray<VisibleOption> => {
    const first = (n: number): VisibleOption => ({ value: String(n), label: ui.look.first(n) });
    const few = Array.from({ length: Math.max(count - 1, 0) }, (_, i) => first(i + 1));
    const kept = pipe(
        parseMaxDetails(current),
        O.filter((n) => n >= Math.max(count, 1)),
        O.match({ onNone: () => [], onSome: (n) => [first(n)] }),
    );

    return [
        { value: "", label: ui.look.all },
        ...few,
        ...kept,
        { value: "0", label: ui.look.folded },
    ];
};

// ============================================================================
// Link
// ============================================================================

/** The link to a card, with readable parameters; its QR code holds it packed (`packedLink`). */
export const cardLink = (base: string, card: Card): string => `${base}#${encodeCard(card)}`;
