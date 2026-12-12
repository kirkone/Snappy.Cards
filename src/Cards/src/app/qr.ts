/**
 * QR codes of a link. A module of its own, loaded only when a QR code is needed:
 * the generator is the largest part of the card's code, and the card shows
 * without it.
 */
import qrcodegen from "../vendor/qrcodegen/qrcodegen";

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

/**
 * The content of a QR code for a link. A packed link (digits after the `#`, see
 * `model/compression.ts`) is stored in two parts: the address as bytes, the
 * digits in numeric mode, which needs 3.3 bits per digit instead of 8.
 */
const segments = (link: string): Array<qrcodegen.QrSegment> => {
    const text = scannableLink(link);
    const hash = text.indexOf("#");
    const digits = hash < 0 ? "" : text.slice(hash + 1);

    return /^\d+$/.test(digits)
        ? [
              qrcodegen.QrSegment.makeBytes(
                  Array.from(new TextEncoder().encode(text.slice(0, hash + 1))),
              ),
              qrcodegen.QrSegment.makeNumeric(digits),
          ]
        : qrcodegen.QrSegment.makeSegments(text);
};

/** The QR code of a link, written so scanners recognize it as one: one SVG path with a 1×1 square per dark module. */
export const qrCode = (link: string): QrCode => {
    const qr = qrcodegen.QrCode.encodeSegments(segments(link), qrcodegen.QrCode.Ecc.MEDIUM);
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
