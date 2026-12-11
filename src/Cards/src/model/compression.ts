/**
 * Packed links for QR codes: the card's parameters as a compact list of bytes,
 * deflated when that is smaller, written as one long decimal number after the
 * `#`: `https://snappy.cards/#1<digits>`.
 *
 * Why digits: a QR code stores digits at 3.3 bits each, but letters at 8 bits
 * once there is a single lowercase one. Base64 carries 6 bits in those 8, so a
 * quarter of the code was waste; digits use 99.7 % of their bits. The QR code
 * holds the address as bytes and the digits in numeric mode (see `app/qr.ts`).
 *
 * The first digit is the format version, so the format can change later without
 * breaking printed codes. The lz format of the old app (`data=`) is
 * intentionally not supported (#99).
 */

import * as R from "../fp/result";
import { paramsFromLocation } from "./url-codec";

const FORMAT_VERSION = "1";

/**
 * Parameter names as one byte each, so `background=` costs one byte instead of
 * eleven. Append only: a code once given keeps its meaning for every printed QR
 * code. An app that does not know a code skips that entry, as it skips an unknown
 * parameter.
 */
const KEY_CODES: ReadonlyArray<string> = [
    // 1 to 8: about the card
    "name",
    "job",
    "sub",
    "avatar",
    "shape",
    "background",
    "theme",
    "cfgMaxDetails",
    // 9 to 30: lines
    "phone",
    "mail",
    "web",
    "li",
    "xi",
    "x",
    "twt",
    "fb",
    "yt",
    "in",
    "pi",
    "sn",
    "sgn",
    "tel",
    "gh",
    "npm",
    "mc",
    "pp",
    "pa",
    "twc",
    "st",
    "sc",
    // 31 on: added later, always at the end
    "text",
];

/** A key that is not in the list follows as text */
const LITERAL_KEY = 0;
/** A free line: `x-` followed by its icon as text */
const FREE_KEY = 255;
const FREE_PREFIX = "x-";

/** The first byte says how the rest is stored; never 0, so no leading zero gets lost in the number */
const RAW = 1;
const DEFLATED = 2;

export type ExpandError =
    | Readonly<{ type: "UnknownVersion"; version: string }>
    | Readonly<{ type: "InvalidData" }>;

// ============================================================================
// Bytes
// ============================================================================

/**
 * The most digits a packed link can have: what the largest QR code holds. A packed
 * link only lives in a QR code; anything longer was not made by Snappy Cards.
 */
const MAX_DIGITS = 7089;

/**
 * The most bytes a packed card may unpack to. A real one is a few hundred; a link
 * made to unpack into far more would only freeze the page. This also bounds the
 * number of entries: each takes at least two bytes.
 */
const MAX_UNPACKED = 64 * 1024;

const transform = async (
    bytes: Uint8Array<ArrayBuffer>,
    stream: CompressionStream | DecompressionStream,
): Promise<Uint8Array<ArrayBuffer>> =>
    new Uint8Array(
        await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer(),
    );

/** Inflates, but stops as soon as the result would grow beyond `limit` bytes */
const inflate = async (bytes: Uint8Array<ArrayBuffer>, limit: number): Promise<Uint8Array> => {
    const reader = new Blob([bytes])
        .stream()
        .pipeThrough(new DecompressionStream("deflate-raw"))
        .getReader();
    const chunks: Array<Uint8Array> = [];
    let size = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) {
            break;
        }
        size += value.length;
        if (size > limit) {
            await reader.cancel();
            throw new Error("Too large");
        }
        chunks.push(value);
    }
    const result = new Uint8Array(size);
    let at = 0;
    for (const chunk of chunks) {
        result.set(chunk, at);
        at += chunk.length;
    }

    return result;
};

/** A length in 7-bit groups: one byte below 128 */
const lengthBytes = (length: number): ReadonlyArray<number> =>
    length < 0x80 ? [length] : [(length & 0x7f) | 0x80, ...lengthBytes(length >>> 7)];

const withLength = (bytes: Uint8Array): ReadonlyArray<number> => [
    ...lengthBytes(bytes.length),
    ...bytes,
];

const utf8 = (text: string): Uint8Array => new TextEncoder().encode(text);

const keyBytes = (key: string): ReadonlyArray<number> => {
    const code = KEY_CODES.indexOf(key);

    return code >= 0
        ? [code + 1]
        : key.startsWith(FREE_PREFIX)
          ? [FREE_KEY, ...withLength(utf8(key.slice(FREE_PREFIX.length)))]
          : [LITERAL_KEY, ...withLength(utf8(key))];
};

/** The parameters as bytes: per entry its key, then the length of its value and the value */
const toBytes = (params: string): Uint8Array<ArrayBuffer> =>
    Uint8Array.from(
        Array.from(new URLSearchParams(params)).flatMap(([key, value]) => [
            ...keyBytes(key),
            ...withLength(utf8(value)),
        ]),
    );

/** Reads the bytes back into parameters; throws on anything that does not fit */
const fromBytes = (bytes: Uint8Array): string => {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let at = 0;
    const byte = (): number => {
        const value = bytes[at];
        if (value === undefined) {
            throw new Error("Too short");
        }
        at += 1;
        return value;
    };
    const length = (): number => {
        let value = 0;
        for (let shift = 0; shift < 28; shift += 7) {
            const next = byte();
            value |= (next & 0x7f) << shift;
            if (next < 0x80) {
                return value;
            }
        }
        throw new Error("Length too long");
    };
    const text = (): string => {
        const size = length();
        if (at + size > bytes.length) {
            throw new Error("Too short");
        }
        const value = decoder.decode(bytes.subarray(at, at + size));
        at += size;
        return value;
    };

    const pairs: Array<readonly [string, string]> = [];
    while (at < bytes.length) {
        const code = byte();
        const key =
            code === LITERAL_KEY
                ? text()
                : code === FREE_KEY
                  ? `${FREE_PREFIX}${text()}`
                  : KEY_CODES[code - 1];
        const value = text();
        if (key !== undefined) {
            pairs.push([key, value]);
        }
    }

    // The key too: a name that holds `&` or `=` must not become a parameter of its own
    return pairs
        .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
        .join("&");
};

// ============================================================================
// Digits
// ============================================================================

const toDigits = (bytes: Uint8Array): string =>
    BigInt(`0x${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`).toString(10);

const fromDigits = (digits: string): Uint8Array<ArrayBuffer> => {
    const hex = BigInt(digits).toString(16);
    const even = hex.length % 2 === 0 ? hex : `0${hex}`;

    return Uint8Array.from(even.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));
};

// ============================================================================
// Pack and expand
// ============================================================================

/** Packs a parameter string into the digits that follow the `#` of a packed link. */
export const packParams = async (params: string): Promise<string> => {
    const raw = toBytes(params);
    // What could not be unpacked again must not be packed: the QR code says it is too long
    if (raw.length > MAX_UNPACKED) {
        throw new RangeError("The card is too large to pack");
    }
    const deflated = await transform(raw, new CompressionStream("deflate-raw"));
    const packed =
        deflated.length < raw.length
            ? Uint8Array.of(DEFLATED, ...deflated)
            : Uint8Array.of(RAW, ...raw);

    return `${FORMAT_VERSION}${toDigits(packed)}`;
};

/** Whether a parameter string is a packed one: digits only */
export const isPacked = (params: string): boolean => /^\d+$/.test(params);

const unpack = async (data: string): Promise<string> => {
    const bytes = fromDigits(data);
    const rest = bytes.slice(1);
    switch (bytes[0]) {
        case RAW:
            return fromBytes(rest);
        case DEFLATED:
            return fromBytes(await inflate(rest, MAX_UNPACKED));
        default:
            throw new Error("Unknown storage");
    }
};

/**
 * Turns a packed parameter string back into the plain one.
 * Parameter strings that are not packed are returned unchanged.
 */
export const expandParams = async (params: string): Promise<R.Result<string, ExpandError>> => {
    if (!isPacked(params)) {
        return R.ok(params);
    }
    const version = params.slice(0, 1);
    if (version !== FORMAT_VERSION) {
        return R.err({ type: "UnknownVersion", version });
    }
    if (params.length - 1 > MAX_DIGITS) {
        return R.err({ type: "InvalidData" });
    }

    return R.fromPromise(
        () => unpack(params.slice(1)),
        (): ExpandError => ({ type: "InvalidData" }),
    );
};

/**
 * The link to put into a QR code: the same card, packed. A link that is packed
 * already, or carries no card, stays as it is.
 */
export const packedLink = async (link: string): Promise<string> => {
    const url = new URL(link);
    const params = paramsFromLocation(url);
    const base = `${url.origin}${url.pathname}`;

    return params === "" || isPacked(params)
        ? `${base}${url.hash}`
        : `${base}#${await packParams(params)}`;
};
