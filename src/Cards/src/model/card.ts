import * as O from "../fp/option";
import type { PlatformKey } from "./platforms";

export type ImageRef =
    /** One of the images shipped with Snappy Cards, `snappy:<id>` in the URL */
    | Readonly<{ kind: "snappy"; id: string }>
    /** An image on another host */
    | Readonly<{ kind: "url"; url: string }>;

/** A color, whole numbers like the theme: `hue` 0-360 (hue in OKLCH), `chroma` and `lightness` 0-100 */
export type Color = Readonly<{
    hue: number;
    chroma: number;
    lightness: number;
}>;

/** A color instead of a background image. `color:h.c.l` in the URL. */
export type BackgroundColor = Readonly<{ kind: "color" } & Color>;

/** Behind the card: an image or a color, never both */
export type Background = ImageRef | BackgroundColor;

/** What an entry is: a known platform, or a free field with an icon name (#52). */
export type EntryType =
    | Readonly<{ kind: "platform"; platform: PlatformKey }>
    | Readonly<{ kind: "free"; icon: string }>;

/**
 * One line on the card. Entries keep the order of the URL (#81) and may repeat (#51).
 * `label` replaces the value as display text (#96); `value|label` in the URL.
 */
export type Entry = Readonly<{
    type: EntryType;
    value: string;
    label: O.Option<string>;
}>;

/**
 * Look of the card: color and glass, all whole numbers.
 * `hue` 0-360 (hue in OKLCH), the others 0-100. `theme=h.c.l.a.b` in the URL.
 */
export type Theme = Readonly<{
    hue: number;
    chroma: number;
    lightness: number;
    alpha: number;
    blur: number;
}>;

/**
 * The form of the avatar (#87): cut to a circle, a square, 3:4 or 4:3, or shown in
 * its own proportions. `shape=<form>` in the URL; without it the avatar is round.
 */
export const avatarShapes = ["round", "square", "portrait", "landscape", "original"] as const;

export type AvatarShape = (typeof avatarShapes)[number];

export type Card = Readonly<{
    name: O.Option<string>;
    job: O.Option<string>;
    /** Watermark at the bottom of the card */
    sub: O.Option<string>;
    avatar: O.Option<ImageRef>;
    shape: O.Option<AvatarShape>;
    background: O.Option<Background>;
    /** How many entries are visible before the rest is collapsed; `0` hides all (#95) */
    maxDetails: O.Option<number>;
    /** Without a theme the card uses the default look */
    theme: O.Option<Theme>;
    /** The color of the text; without it, white or black, whichever the glass needs */
    textColor: O.Option<Color>;
    entries: ReadonlyArray<Entry>;
}>;

export const platformEntry = (
    platform: PlatformKey,
    value: string,
    label: O.Option<string> = O.none,
): Entry => ({ type: { kind: "platform", platform }, value, label });

export const freeEntry = (
    icon: string,
    value: string,
    label: O.Option<string> = O.none,
): Entry => ({ type: { kind: "free", icon }, value, label });
