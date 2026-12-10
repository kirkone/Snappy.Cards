import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type { Card, Entry, ImageRef, Theme } from "../model/card";
import { freeIconId } from "../model/free-icons";
import { type PlatformKey, platformHref, platforms } from "../model/platforms";
import { isHttpUrl } from "../model/url-codec";
import qrcodegen from "../vendor/qrcodegen/qrcodegen";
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

/** The editor next to the card, optionally starting from the given parameters. */
export const editorLink = (base: string, params: string): string =>
    params === "" ? `${base}editor/` : `${base}editor/#${params}`;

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

export type QrCode = Readonly<{ size: number; path: string }>;

/**
 * The link as a camera can read it. Links keep `@`, `:` and `/` readable, but
 * some scanners then take the text for an email address or plain text and search
 * for it. In the part after `#` every character beyond letters, digits and
 * `-._~%&=+` is percent-encoded; the card reads the same.
 */
export const scannableLink = (link: string): string => {
    const hash = link.indexOf("#");

    return hash < 0
        ? link
        : link.slice(0, hash + 1) +
              link.slice(hash + 1).replace(/[^A-Za-z0-9._~%&=+-]/g, (c) => encodeURIComponent(c));
};

/** The QR code of a link, written so scanners recognize it as one: one SVG path with a 1×1 square per dark module. */
export const qrCode = (link: string): QrCode => {
    const qr = qrcodegen.QrCode.encodeText(scannableLink(link), qrcodegen.QrCode.Ecc.MEDIUM);
    const squares = Array.from({ length: qr.size * qr.size }, (_, i) => {
        const x = i % qr.size;
        const y = Math.floor(i / qr.size);

        return qr.getModule(x, y) ? `M${x},${y}h1v1h-1z` : "";
    });

    return { size: qr.size, path: squares.join("") };
};

/** Modules of empty space around a downloaded QR code, as the standard asks for */
const QR_QUIET_ZONE = 4;

/** A QR code as a standalone SVG file: black on white, with its quiet zone. */
export const qrSvg = (text: string): string => {
    const { size, path } = qrCode(text);
    const total = size + 2 * QR_QUIET_ZONE;
    const box = `${-QR_QUIET_ZONE} ${-QR_QUIET_ZONE} ${total} ${total}`;

    return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" shape-rendering="crispEdges">`,
        `<rect x="${-QR_QUIET_ZONE}" y="${-QR_QUIET_ZONE}" width="${total}" height="${total}" fill="#fff"/>`,
        `<path d="${path}" fill="#000"/>`,
        "</svg>",
    ].join("");
};

/**
 * Pixel size of a QR code PNG of at least `minimum` pixels, with the same whole number
 * of pixels for every module, so no edge is blurred.
 */
export const qrPngSize = (text: string, minimum: number): number => {
    const modules = qrCode(text).size + 2 * QR_QUIET_ZONE;

    return modules * Math.ceil(minimum / modules);
};

export type PhotoData = Readonly<{ type: string; base64: string }>;

/** Splits a data URL into the image type and its base64 data, for the vCard photo. */
export const photoFromDataUrl = (dataUrl: string): O.Option<PhotoData> =>
    pipe(
        O.fromNullable(/^data:image\/([a-z0-9.+-]+);base64,(.+)$/i.exec(dataUrl)),
        O.flatMap(([, type, base64]) => (type && base64 ? O.some({ type, base64 }) : O.none)),
    );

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
