/**
 * Builds a vCard 3.0 (RFC 2426) from a card. vCard 3.0 is used because it is the
 * version contacts apps on iOS and Android import most reliably.
 */

import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type { Card, Entry } from "./card";
import { type PlatformKey, platformHref, platforms } from "./platforms";
import { isHttpUrl } from "./url-codec";

export type VCardPhoto = Readonly<{
    /** Image type as in the MIME type, for example `JPEG` */
    type: string;
    base64: string;
}>;

const LINE_BREAK = "\r\n";
const MAX_LINE_OCTETS = 75;

/** Escapes a text value. Line breaks become `\n`, so a value cannot start a new property. */
export const escapeText = (value: string): string =>
    value
        .replaceAll("\\", "\\\\")
        .replaceAll(";", "\\;")
        .replaceAll(",", "\\,")
        .replaceAll(/\r\n|\r|\n/g, "\\n");

/** Folds a line into chunks of at most 75 octets; continuation lines start with a space. */
export const foldLine = (line: string): string => {
    const encoder = new TextEncoder();
    // Local mutation keeps this linear for long PHOTO lines; the function itself stays pure.
    const chunks: Array<string> = [];
    let current = "";
    let currentOctets = 0;

    for (const char of line) {
        const octets = encoder.encode(char).length;
        // Continuation lines lose one octet to the leading space
        const limit = chunks.length === 0 ? MAX_LINE_OCTETS : MAX_LINE_OCTETS - 1;

        if (currentOctets + octets > limit) {
            chunks.push(current);
            current = "";
            currentOctets = 0;
        }

        current += char;
        currentOctets += octets;
    }

    return [...chunks, current].join(`${LINE_BREAK} `);
};

/**
 * Splits a full name into the structured `N` property: the last word is the family
 * name, the rest the given names. A single word is treated as given name.
 */
const structuredName = (name: string): string => {
    const words = name.trim().split(/\s+/).filter(Boolean);
    const family = words.length > 1 ? (words.at(-1) ?? "") : "";
    const given = words.length > 1 ? words.slice(0, -1).join(" ") : (words[0] ?? "");

    return `N:${escapeText(family)};${escapeText(given)};;;`;
};

/**
 * One property per entry. Display texts (#96) have no place in vCard 3.0 and
 * are left out. Free fields (#52) become a URL when they hold a link; free
 * text is collected into the note instead.
 */
const entryLine = ({ type, value }: Entry): ReadonlyArray<string> => {
    if (type.kind === "free") {
        return isHttpUrl(value) ? [`URL:${escapeText(value)}`] : [];
    }

    return [platformLine(type.platform, value)];
};

const freeTextNote = (entries: ReadonlyArray<Entry>): ReadonlyArray<string> => {
    const texts = entries
        .filter(({ type, value }) => type.kind === "free" && !isHttpUrl(value))
        .map(({ value }) => value);

    return texts.length === 0 ? [] : [`NOTE:${escapeText(texts.join("\n"))}`];
};

const platformLine = (platform: PlatformKey, value: string): string => {
    const definition = platforms[platform];

    switch (definition.kind) {
        case "phone":
            return `TEL;TYPE=CELL:${escapeText(value)}`;
        case "mail":
            return `EMAIL;TYPE=INTERNET:${escapeText(value)}`;
        case "web":
            return `URL:${escapeText(platformHref(platform, value))}`;
        case "profile":
            return `X-SOCIALPROFILE;TYPE=${platform.toLowerCase()}:${escapeText(platformHref(platform, value))}`;
    }
};

const optionalLine =
    (property: string) =>
    (value: O.Option<string>): ReadonlyArray<string> =>
        pipe(value, O.match({ onNone: () => [], onSome: (v) => [`${property}:${escapeText(v)}`] }));

export const toVCard = (card: Card, photo: O.Option<VCardPhoto> = O.none): string => {
    const name = pipe(
        card.name,
        O.getOrElse(() => ""),
    );

    return [
        "BEGIN:VCARD",
        "VERSION:3.0",
        structuredName(name),
        `FN:${escapeText(name)}`,
        ...optionalLine("TITLE")(card.job),
        ...card.entries.flatMap(entryLine),
        ...freeTextNote(card.entries),
        ...pipe(
            photo,
            O.match({
                onNone: () => [],
                onSome: ({ type, base64 }) => [
                    `PHOTO;ENCODING=b;TYPE=${type.toUpperCase()}:${base64}`,
                ],
            }),
        ),
        "END:VCARD",
    ]
        .map(foldLine)
        .join(LINE_BREAK)
        .concat(LINE_BREAK);
};
