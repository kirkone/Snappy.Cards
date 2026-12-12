/**
 * Reads a card from URL parameters and writes it back.
 *
 * Both directions use the platform registry, so they cannot drift apart:
 * `decodeCard(encodeCard(card))` gives back the same card.
 */

import { pipe } from "../fp/function";
import * as O from "../fp/option";
import {
    type AvatarShape,
    avatarShapes,
    type Background,
    type BackgroundColor,
    type Card,
    type Color,
    type Entry,
    type EntryType,
    type ImageRef,
    type Theme,
} from "./card";
import {
    type PlatformKey,
    platformByDeprecatedParam,
    platformByParam,
    platforms,
} from "./platforms";

type Pair = readonly [key: string, value: string];

const MAX_DETAILS_LIMIT = 128;
const SNAPPY_PREFIX = "snappy:";
const COLOR_PREFIX = "color:";
const LABEL_SEPARATOR = "|";
const FREE_PREFIX = "x-";

export const headerParams = {
    name: "name",
    job: "job",
    sub: "sub",
    avatar: "avatar",
    shape: "shape",
    background: "background",
    maxDetails: "cfgMaxDetails",
    theme: "theme",
    textColor: "text",
} as const;

// ============================================================================
// Location
// ============================================================================

/**
 * Picks the parameter string of a location: its fragment. The query string is
 * never read, because it reaches the server; a card only lives after the `#`.
 */
export const paramsFromLocation = ({ hash }: Readonly<{ hash: string }>): string =>
    hash.replace(/^#/, "");

// ============================================================================
// Decode
// ============================================================================

const toPairs = (params: string): ReadonlyArray<Pair> =>
    Array.from(new URLSearchParams(params)).filter(([, value]) => value !== "");

/** The last non-empty value of a parameter */
const lastValue =
    (key: string) =>
    (pairs: ReadonlyArray<Pair>): O.Option<string> =>
        pipe(
            pairs.findLast(([k]) => k === key),
            O.fromNullable,
            O.map(([, value]) => value),
        );

export const isHttpUrl = (value: string): boolean =>
    URL.canParse(value) && ["http:", "https:"].includes(new URL(value).protocol);

export const parseImage = (value: string): O.Option<ImageRef> =>
    value.startsWith(SNAPPY_PREFIX) && value.length > SNAPPY_PREFIX.length
        ? O.some({ kind: "snappy", id: value.slice(SNAPPY_PREFIX.length) })
        : isHttpUrl(value)
          ? O.some({ kind: "url", url: value })
          : O.none;

export const parseMaxDetails = (value: string): O.Option<number> =>
    pipe(
        value,
        O.fromPredicate((v: string) => /^\d{1,3}$/.test(v)),
        O.map(Number),
        O.filter((n) => n <= MAX_DETAILS_LIMIT),
    );

/** Whole numbers separated by dots, as many as there are limits, each within its limit */
const wholeNumbers =
    (limits: ReadonlyArray<number>) =>
    (value: string): O.Option<ReadonlyArray<number>> => {
        const numbers = value
            .split(".")
            .map((part) => (/^[0-9]{1,3}$/.test(part) ? Number(part) : Number.NaN));
        const valid =
            numbers.length === limits.length &&
            numbers.every((n, i) => Number.isInteger(n) && n <= (limits[i] ?? 0));

        return valid ? O.some(numbers) : O.none;
    };

/** `h.c.l.a.b`: five whole numbers within their limits, otherwise no theme at all. */
export const parseTheme = (value: string): O.Option<Theme> =>
    pipe(
        wholeNumbers([360, 100, 100, 100, 100])(value),
        O.map(([hue = 0, chroma = 0, lightness = 0, alpha = 0, blur = 0]) => ({
            hue,
            chroma,
            lightness,
            alpha,
            blur,
        })),
    );

/** `h.c.l`: three whole numbers within their limits, otherwise no color. */
export const parseColor = (value: string): O.Option<Color> =>
    pipe(
        wholeNumbers([360, 100, 100])(value),
        O.map(([hue = 0, chroma = 0, lightness = 0]) => ({ hue, chroma, lightness })),
    );

/** `color:h.c.l`: a color as background, otherwise no color. */
export const parseBackgroundColor = (value: string): O.Option<BackgroundColor> =>
    value.startsWith(COLOR_PREFIX)
        ? pipe(
              parseColor(value.slice(COLOR_PREFIX.length)),
              O.map((color) => ({ kind: "color" as const, ...color })),
          )
        : O.none;

/** A color, a built-in image or the URL of an image */
export const parseBackground = (value: string): O.Option<Background> =>
    value.startsWith(COLOR_PREFIX) ? parseBackgroundColor(value) : parseImage(value);

/** One of the known forms, written exactly; anything else leaves the avatar round. */
export const parseShape = (value: string): O.Option<AvatarShape> =>
    (avatarShapes as ReadonlyArray<string>).includes(value) ? O.some(value as AvatarShape) : O.none;

const themeToParam = ({ hue, chroma, lightness, alpha, blur }: Theme): string =>
    [hue, chroma, lightness, alpha, blur].join(".");

/**
 * Splits `value|label` at the first pipe (#96). An empty label is ignored; an
 * empty value drops the entry, because there is nothing to link or show.
 */
export const splitLabel = (
    raw: string,
): O.Option<Readonly<{ value: string; label: O.Option<string> }>> => {
    const index = raw.indexOf(LABEL_SEPARATOR);
    const value = index < 0 ? raw : raw.slice(0, index);
    const label = index < 0 ? "" : raw.slice(index + 1);

    return value === "" ? O.none : O.some({ value, label: label === "" ? O.none : O.some(label) });
};

/** `x-<icon>` names a free field (#52); icon names are lower case letters, digits and dashes. */
const freeIconOf = (key: string): O.Option<string> =>
    O.fromNullable(new RegExp(`^${FREE_PREFIX}([a-z0-9]+(?:-[a-z0-9]+)*)$`).exec(key)?.[1]);

/**
 * Entries in URL order. A deprecated parameter (like `twt`) is only used when the
 * current parameter of the same platform (`x`) does not occur.
 */
const toEntries = (pairs: ReadonlyArray<Pair>): ReadonlyArray<Entry> => {
    const withCurrentParam: ReadonlySet<PlatformKey> = new Set(
        O.compact(pairs.map(([key]) => O.fromNullable(platformByParam.get(key)))),
    );

    const typeOf = (key: string): O.Option<EntryType> => {
        const platform = platformByParam.get(key) ?? platformByDeprecatedParam.get(key);
        if (platform !== undefined) {
            const isDeprecated = !platformByParam.has(key);

            return isDeprecated && withCurrentParam.has(platform)
                ? O.none
                : O.some({ kind: "platform", platform });
        }

        return pipe(
            freeIconOf(key),
            O.map((icon) => ({ kind: "free", icon }) as const),
        );
    };

    return O.compact(
        pairs.map(([key, raw]) =>
            pipe(
                typeOf(key),
                O.flatMap((type) =>
                    pipe(
                        splitLabel(raw),
                        O.map(({ value, label }) => ({ type, value, label })),
                    ),
                ),
            ),
        ),
    );
};

export const decodeCard = (params: string): Card => {
    const pairs = toPairs(params);
    const value = (key: string) => lastValue(key)(pairs);

    return {
        name: value(headerParams.name),
        job: value(headerParams.job),
        sub: value(headerParams.sub),
        avatar: pipe(value(headerParams.avatar), O.flatMap(parseImage)),
        shape: pipe(value(headerParams.shape), O.flatMap(parseShape)),
        background: pipe(value(headerParams.background), O.flatMap(parseBackground)),
        maxDetails: pipe(value(headerParams.maxDetails), O.flatMap(parseMaxDetails)),
        theme: pipe(value(headerParams.theme), O.flatMap(parseTheme)),
        textColor: pipe(value(headerParams.textColor), O.flatMap(parseColor)),
        entries: toEntries(pairs),
    };
};

// ============================================================================
// Encode
// ============================================================================

/** Percent-encodes a value, but keeps characters that are safe and readable in a URL. */
const encodeValue = (value: string): string =>
    encodeURIComponent(value).replaceAll("%3A", ":").replaceAll("%2F", "/").replaceAll("%40", "@");

const imageToParam = (image: ImageRef): string =>
    image.kind === "snappy" ? `${SNAPPY_PREFIX}${image.id}` : image.url;

export const colorToParam = ({ hue, chroma, lightness }: Color): string =>
    [hue, chroma, lightness].join(".");

export const backgroundToParam = (background: Background): string =>
    background.kind === "color"
        ? `${COLOR_PREFIX}${colorToParam(background)}`
        : imageToParam(background);

export const entryParam = (type: EntryType): string =>
    type.kind === "platform" ? platforms[type.platform].param : `${FREE_PREFIX}${type.icon}`;

const withLabel = (value: string, label: O.Option<string>): string =>
    pipe(label, O.match({ onNone: () => value, onSome: (l) => `${value}${LABEL_SEPARATOR}${l}` }));

const optionalPair =
    (key: string) =>
    (value: O.Option<string>): ReadonlyArray<Pair> =>
        pipe(value, O.match({ onNone: () => [], onSome: (v) => [[key, v] as const] }));

export const encodeCard = (card: Card): string =>
    [
        ...optionalPair(headerParams.name)(card.name),
        ...optionalPair(headerParams.job)(card.job),
        ...optionalPair(headerParams.sub)(card.sub),
        ...optionalPair(headerParams.avatar)(pipe(card.avatar, O.map(imageToParam))),
        ...optionalPair(headerParams.shape)(card.shape),
        ...optionalPair(headerParams.background)(pipe(card.background, O.map(backgroundToParam))),
        ...optionalPair(headerParams.maxDetails)(pipe(card.maxDetails, O.map(String))),
        ...optionalPair(headerParams.theme)(pipe(card.theme, O.map(themeToParam))),
        ...optionalPair(headerParams.textColor)(pipe(card.textColor, O.map(colorToParam))),
        ...card.entries.map(
            ({ type, value, label }) => [entryParam(type), withLabel(value, label)] as const,
        ),
    ]
        .map(([key, value]) => `${key}=${encodeValue(value)}`)
        .join("&");
