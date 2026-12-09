import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type { Card, Entry, ImageRef } from "../model/card";
import { platformHref, platforms } from "../model/platforms";
import qrcodegen from "../vendor/qrcodegen/qrcodegen";

// Pure functions behind the views. Everything here is tested without a browser.

export const wallpaperUrl = (base: string, id: string): string =>
    `${base}images/wallpapers/${encodeURIComponent(id)}`;

export const imageUrl =
    (base: string) =>
    (image: ImageRef): string =>
        image.kind === "snappy" ? wallpaperUrl(base, image.id) : image.url;

/** A CSS `url()` value; quotes and backslashes cannot end the string early. */
export const cssUrl = (url: string): string =>
    `url("${url.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}")`;

export const windowTitle = (card: Pick<Card, "name" | "job">): string => {
    if (O.isSome(card.name) && O.isSome(card.job)) {
        return `A card about ${card.name.value} (${card.job.value})`;
    }
    if (O.isSome(card.name)) {
        return `A card about ${card.name.value}`;
    }
    if (O.isSome(card.job)) {
        return `A card for ${card.job.value}`;
    }

    return "A card about myself";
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
    href: string;
    caption: string;
    icon: string;
    label: string;
    /** Phone and mail open an app; everything else opens a new tab. */
    external: boolean;
}>;

export const entryLink = ({ platform, value }: Entry): EntryLink => {
    const definition = platforms[platform];

    return {
        href: platformHref(platform, value),
        caption: value,
        icon: definition.icon,
        label: definition.label,
        external: definition.kind !== "phone" && definition.kind !== "mail",
    };
};

export const isEmptyCard = (card: Card): boolean =>
    O.isNone(card.name) &&
    O.isNone(card.job) &&
    O.isNone(card.sub) &&
    O.isNone(card.avatar) &&
    card.entries.length === 0;

/** File name for the vCard download: letters, digits, spaces, dots and dashes only. */
export const vCardFileName = (name: O.Option<string>): string =>
    `${pipe(
        name,
        O.map((n) => n.replace(/[^\p{L}\p{N} .-]/gu, "").trim()),
        O.filter((n) => n.length > 0),
        O.getOrElse(() => "SnappyCard"),
    )}.vcf`;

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

/** One SVG path with a 1×1 square per dark module. */
export const qrCode = (text: string): QrCode => {
    const qr = qrcodegen.QrCode.encodeText(text, qrcodegen.QrCode.Ecc.MEDIUM);
    const squares = Array.from({ length: qr.size * qr.size }, (_, i) => {
        const x = i % qr.size;
        const y = Math.floor(i / qr.size);

        return qr.getModule(x, y) ? `M${x},${y}h1v1h-1z` : "";
    });

    return { size: qr.size, path: squares.join("") };
};

export type PhotoData = Readonly<{ type: string; base64: string }>;

/** Splits a data URL into the image type and its base64 data, for the vCard photo. */
export const photoFromDataUrl = (dataUrl: string): O.Option<PhotoData> =>
    pipe(
        O.fromNullable(/^data:image\/([a-z0-9.+-]+);base64,(.+)$/i.exec(dataUrl)),
        O.flatMap(([, type, base64]) => (type && base64 ? O.some({ type, base64 }) : O.none)),
    );
