import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type * as R from "../fp/result";
import type { Background, Card, Color, Entry, ImageRef, Theme } from "../model/card";
import type { ExpandError } from "../model/compression";
import { freeIconId } from "../model/free-icons";
import { type PlatformKey, platformHref, platforms } from "../model/platforms";
import { isHttpUrl } from "../model/url-codec";
import { text } from "./text";

/** The name of a platform in the language of the interface; brands keep theirs */
export const platformName = (key: PlatformKey): string =>
    text.platforms[key] ?? platforms[key].label;

// Pure functions behind the views. Everything here is tested without a browser.

export type SnappyImage = Readonly<{ id: string; widths: ReadonlyArray<number> }>;

/**
 * Finds a built-in image. `snappy:0018.jpeg` is the documented form; the old
 * 3-digit ids like `snappy:018.jpeg` point to the same images and keep working.
 */
export const findSnappyImage =
    (images: ReadonlyArray<SnappyImage>) =>
    (id: string): O.Option<SnappyImage> =>
        pipe(
            O.fromNullable(/^(\d{3,4})(\.jpe?g)?$/i.exec(id)?.[1]),
            O.map((digits) => digits.padStart(4, "0")),
            O.flatMap((key) => O.fromNullable(images.find((image) => image.id === key))),
        );

const snappyFolder = (base: string, image: SnappyImage): string =>
    `${base}images/snappy/${image.id}/`;

/** Avatar URL; also the source of the vCard photo, so built-in avatars are JPEG. */
export const avatarUrl =
    (base: string, images: ReadonlyArray<SnappyImage>) =>
    (image: ImageRef): O.Option<string> =>
        image.kind === "url"
            ? O.some(image.url)
            : pipe(
                  findSnappyImage(images)(image.id),
                  O.map((found) => `${snappyFolder(base, found)}avatar.jpeg`),
              );

export type BackgroundSource = Readonly<{ src: string; srcset: O.Option<string> }>;

/** Background image; built-in images come in several widths for `srcset`. */
export const backgroundSource =
    (base: string, images: ReadonlyArray<SnappyImage>) =>
    (image: ImageRef): O.Option<BackgroundSource> =>
        image.kind === "url"
            ? O.some({ src: image.url, srcset: O.none })
            : pipe(
                  findSnappyImage(images)(image.id),
                  O.map((found) => {
                      const url = (width: number) => `${snappyFolder(base, found)}${width}.avif`;

                      return {
                          src: url(found.widths[0] ?? 1024),
                          srcset: O.some(found.widths.map((w) => `${url(w)} ${w}w`).join(", ")),
                      };
                  }),
              );

export const windowTitle = (card: Pick<Card, "name" | "job">): string => {
    if (O.isSome(card.name) && O.isSome(card.job)) {
        return text.title.nameAndJob(card.name.value, card.job.value);
    }
    if (O.isSome(card.name)) {
        return text.title.name(card.name.value);
    }
    if (O.isSome(card.job)) {
        return text.title.job(card.job.value);
    }

    return text.title.none;
};

export type VisibleEntries = Readonly<{
    visible: ReadonlyArray<Entry>;
    hidden: number;
}>;

/** Entries shown on the card; the rest wait behind the expand button. */
export const visibleEntries = (
    entries: ReadonlyArray<Entry>,
    maxDetails: O.Option<number>,
    expanded: boolean,
): VisibleEntries => {
    const limit = pipe(
        maxDetails,
        O.getOrElse(() => entries.length),
    );

    return expanded || entries.length <= limit
        ? { visible: entries, hidden: 0 }
        : { visible: entries.slice(0, limit), hidden: entries.length - limit };
};

export type EntryLink = Readonly<{
    /** Free text has no link */
    href: O.Option<string>;
    /** The display text (#96), otherwise the value */
    caption: string;
    icon: string;
    /** Name of the platform, for screen readers */
    label: string;
    /** Phone and mail open an app; everything else opens a new tab. */
    external: boolean;
}>;

export const entryLink = ({ type, value, label }: Entry): EntryLink => {
    const caption = pipe(
        label,
        O.getOrElse(() => value),
    );

    if (type.kind === "free") {
        return {
            href: isHttpUrl(value) ? O.some(value) : O.none,
            caption,
            icon: freeIconId(type.icon),
            label: type.icon,
            external: true,
        };
    }

    const definition = platforms[type.platform];

    return {
        href: O.some(platformHref(type.platform, value)),
        caption,
        icon: definition.icon,
        label: platformName(type.platform),
        external: definition.kind !== "phone" && definition.kind !== "mail",
    };
};

export const isEmptyCard = (card: Card): boolean =>
    O.isNone(card.name) &&
    O.isNone(card.job) &&
    O.isNone(card.sub) &&
    O.isNone(card.avatar) &&
    card.entries.length === 0;

/** Why a link shows the start page instead of a card */
export type Unreadable = "newer" | "unreadable";

/** What a link shows: the start page, with a notice when the link holds no card that can be read, or its card */
export type View =
    | Readonly<{ kind: "start"; notice: O.Option<Unreadable> }>
    | Readonly<{ kind: "card"; card: O.Option<Card> }>;

/**
 * Decides what a link shows. Without parameters it is the start page. A link
 * that is damaged, comes from a newer version, or carries nothing of a card
 * (an old `data=` link, unknown parameters only, only a background) shows the
 * start page too, with a notice. While a short link is still being read, the
 * card page waits.
 */
export const viewFor = (params: string, card: O.Option<R.Result<Card, ExpandError>>): View => {
    if (params === "") {
        return { kind: "start", notice: O.none };
    }
    if (O.isNone(card)) {
        return { kind: "card", card: O.none };
    }
    const result = card.value;
    if (result._tag === "Err") {
        return {
            kind: "start",
            notice: O.some(result.error.type === "UnknownVersion" ? "newer" : "unreadable"),
        };
    }

    return isEmptyCard(result.value)
        ? { kind: "start", notice: O.some("unreadable") }
        : { kind: "card", card: O.some(result.value) };
};

/** File name for a download about a card: letters, digits, spaces, dots and dashes only. */
export const cardFileName = (name: O.Option<string>, extension: string): string =>
    `${pipe(
        name,
        O.map((n) => n.replace(/[^\p{L}\p{N} .-]/gu, "").trim()),
        O.filter((n) => n.length > 0),
        O.getOrElse(() => "SnappyCard"),
    )}.${extension}`;

export const vCardFileName = (name: O.Option<string>): string => cardFileName(name, "vcf");

/** The theme as CSS custom properties; without one the stylesheet's defaults apply. */
export const themeStyle = (theme: O.Option<Theme>): Readonly<Record<string, number>> =>
    O.isSome(theme)
        ? {
              "--h": theme.value.hue,
              "--c": theme.value.chroma,
              "--l": theme.value.lightness,
              "--a": theme.value.alpha,
              "--b": theme.value.blur,
          }
        : {};

/** A color of the URL in CSS, in the scale of the theme: chroma 100 is 0.4 */
export const cssColor = ({ hue, chroma, lightness }: Color): string =>
    `oklch(${lightness / 100} ${chroma / 250} ${hue})`;

/** The color of the text, if the card has one; else the stylesheet picks white or black */
export const textStyle = (textColor: O.Option<Color>): Readonly<Record<string, string>> =>
    O.isSome(textColor) ? { "--text-color": cssColor(textColor.value) } : {};

/** The image behind the card, if its background is one and not a color */
export const backgroundImage = (background: Background): O.Option<ImageRef> =>
    background.kind === "color" ? O.none : O.some(background);

/**
 * A background color as the light of the backdrop, in the same scale as the theme.
 * Without one the stylesheet lets the glass tint the light.
 */
export const backgroundStyle = (
    background: O.Option<Background>,
): Readonly<Record<string, string>> =>
    pipe(
        background,
        O.match({
            onNone: () => ({}),
            onSome: (b) =>
                b.kind === "color"
                    ? {
                          "--background-color": cssColor(b),
                      }
                    : // Behind the glass is an image, whose colors are not known: the glass decides
                      { "--behind": "var(--color-primary)" },
        }),
    );

/** The editor next to the card, optionally starting from the given parameters. */
export const editorLink = (base: string, params: string): string =>
    params === "" ? `${base}editor/` : `${base}editor/#${params}`;

/**
 * Why a QR code could not be made: the card holds more than a QR code can carry
 * (the generator says so with a RangeError), or anything else, e.g. offline.
 */
export type QrFailure = "tooLong" | "failed";

export const qrFailure = (error: unknown): QrFailure =>
    error instanceof RangeError ? "tooLong" : "failed";

export type ShareMode = "share" | "clipboard" | "none";

type ShareNavigator = Readonly<{
    canShare?: (data: ShareData) => boolean;
    clipboard?: Pick<Clipboard, "writeText">;
}>;

export const shareMode = (nav: ShareNavigator, url: string): ShareMode => {
    if (nav.canShare?.({ url })) {
        return "share";
    }

    return nav.clipboard ? "clipboard" : "none";
};

/** Apple platforms use a different share icon. */
export const isApple = (userAgent: string): boolean => /Mac|iPhone|iPod|iPad/i.test(userAgent);

export type PhotoData = Readonly<{ type: string; base64: string }>;

/** Splits a data URL into the image type and its base64 data, for the vCard photo. */
export const photoFromDataUrl = (dataUrl: string): O.Option<PhotoData> =>
    pipe(
        O.fromNullable(/^data:image\/([a-z0-9.+-]+);base64,(.+)$/i.exec(dataUrl)),
        O.flatMap(([, type, base64]) => (type && base64 ? O.some({ type, base64 }) : O.none)),
    );

/** Where a page lies on the screen: its top and bottom edge, in pixels from the top */
export type PageBounds<A> = Readonly<{ id: A; top: number; bottom: number }>;

/**
 * The page across a line of the screen, e.g. its middle; else the one nearest to
 * it. By the edges, not the middle of a page: a long page has its middle far away.
 */
export const pageAt = <A>(line: number, pages: ReadonlyArray<PageBounds<A>>): O.Option<A> => {
    const distance = ({ top, bottom }: PageBounds<A>) =>
        top > line ? top - line : bottom < line ? line - bottom : 0;

    return pipe(
        pages.reduce<PageBounds<A> | undefined>(
            (best, page) => (best === undefined || distance(page) < distance(best) ? page : best),
            undefined,
        ),
        O.fromNullable,
        O.map((page) => page.id),
    );
};

const downKeys: ReadonlySet<string> = new Set(["ArrowDown", "PageDown"]);
const upKeys: ReadonlySet<string> = new Set(["ArrowUp", "PageUp"]);

/** How far an arrow key scrolls; a page key scrolls nearly a screen */
const ARROW_STEP = 80;

/**
 * How far a key scrolls within a page longer than the screen, at most to its edge:
 * none once the edge is reached, so the key goes on to the next page.
 */
export const scrollWithin = (
    key: string,
    page: Readonly<{ top: number; bottom: number }>,
    height: number,
): number => {
    const step = key.startsWith("Page") ? Math.round(height * 0.9) : ARROW_STEP;
    // A pixel of slack: the edges are rarely whole numbers
    const below = Math.max(0, Math.floor(page.bottom - height - 1));
    const above = Math.max(0, Math.floor(-page.top - 1));

    const up = upKeys.has(key) ? Math.min(step, above) : 0;

    return downKeys.has(key) ? Math.min(step, below) : up === 0 ? 0 : -up;
};

/** Keys that lead to the next page, whether the pages lie side by side or stacked (#75) */
const nextKeys: ReadonlySet<string> = new Set(["ArrowRight", "ArrowDown", "PageDown"]);
const previousKeys: ReadonlySet<string> = new Set(["ArrowLeft", "ArrowUp", "PageUp"]);

/**
 * The page a key leads to from the current one; none for other keys and at the
 * ends, so the key keeps its usual meaning there.
 */
export const pageForKey = <A>(key: string, current: A, pages: ReadonlyArray<A>): O.Option<A> => {
    const index = pages.indexOf(current);
    const target = nextKeys.has(key)
        ? index + 1
        : previousKeys.has(key)
          ? index - 1
          : key === "Home"
            ? 0
            : key === "End"
              ? pages.length - 1
              : -1;

    return target >= 0 && target < pages.length && target !== index
        ? O.some(pages[target] as A)
        : O.none;
};
