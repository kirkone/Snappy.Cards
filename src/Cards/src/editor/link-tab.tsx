import { useEffect, useState } from "preact/hooks";
import { downloadBlob, svgToPng } from "../app/effects";
import { Icon } from "../app/icon";
import { cardFileName, type QrFailure, qrFailure } from "../app/view-model";
import type * as O from "../fp/option";
import { packedLink } from "../model/compression";
import { text } from "./text";

/*
 * The link tab: what is taken away from the editor. The whole link to read and
 * copy, and the QR code to see and to download as a file for print.
 */

/** What the last copy or download did; the status line says it */
type Status = "idle" | "copied" | "copyFailed" | "downloadFailed";

/** Smallest PNG in pixels: sharp enough for print at a few centimeters */
const QR_PNG_MINIMUM = 1024;

/** The QR code of the card; the generator loads only when it is needed */
const qrCode = async (link: string) => {
    const [{ qrPngSize, qrSvg }, packed] = await Promise.all([
        import("../app/qr"),
        packedLink(link),
    ]);

    return { svg: qrSvg(packed), pngSize: qrPngSize(packed, QR_PNG_MINIMUM) };
};

const downloadQr = async (link: string, name: O.Option<string>, format: "svg" | "png") => {
    const { svg, pngSize } = await qrCode(link);
    const blob =
        format === "svg"
            ? new Blob([svg], { type: "image/svg+xml" })
            : await svgToPng(svg, pngSize);

    downloadBlob(blob, cardFileName(name, format));
};

export const LinkTab = ({ link, name }: { link: string; name: O.Option<string> }) => {
    const [status, setStatus] = useState<Status>("idle");
    const [qr, setQr] = useState<string>();
    const [qrError, setQrError] = useState<QrFailure>();
    // A message about an older link would mislead
    useEffect(() => setStatus("idle"), [link]);

    // Drawn while the tab is open, and again when the card changes
    useEffect(() => {
        let current = true;
        // The code of the last card must not stand for this one
        setQr(undefined);
        setQrError(undefined);
        qrCode(link).then(
            ({ svg }) => current && setQr(`data:image/svg+xml,${encodeURIComponent(svg)}`),
            (error: unknown) => current && setQrError(qrFailure(error)),
        );

        return () => {
            current = false;
        };
    }, [link]);

    // Without HTTPS there is no clipboard at all: that fails too, not only a refusal
    const copy = () =>
        Promise.resolve()
            .then(() => navigator.clipboard.writeText(link))
            .then(
                () => setStatus("copied"),
                () => setStatus("copyFailed"),
            );
    const download = (format: "svg" | "png") =>
        downloadQr(link, name, format).then(
            () => setStatus("idle"),
            () => setStatus("downloadFailed"),
        );

    return (
        <>
            <section class="group" aria-labelledby="link-heading">
                <h2 id="link-heading">{text.link.heading}</h2>
                <output class="link">{link}</output>
                <div class="link-actions">
                    <button type="button" onClick={() => void copy()}>
                        <Icon id="file-copy-line" />
                        {text.link.copy}
                    </button>
                </div>
            </section>
            <section class="group" aria-labelledby="qr-heading">
                <h2 id="qr-heading">{text.link.qrHeading}</h2>
                <div class="link-qr">{qr ? <img src={qr} alt={text.link.qr} /> : null}</div>
                <small>
                    {qrError === "tooLong"
                        ? text.link.qrTooLong
                        : qrError === "failed"
                          ? text.link.qrFailed
                          : text.link.qrHint}
                </small>
                <div class="link-actions">
                    <button
                        type="button"
                        aria-label={text.link.svg}
                        onClick={() => void download("svg")}
                    >
                        <Icon id="download-2-line" />
                        SVG
                    </button>
                    <button
                        type="button"
                        aria-label={text.link.png}
                        onClick={() => void download("png")}
                    >
                        <Icon id="download-2-line" />
                        PNG
                    </button>
                </div>
            </section>
            {/* Seen and read aloud: what copying or a download did */}
            <p class="link-status" role="status">
                {status === "idle" ? "" : text.link[status]}
            </p>
        </>
    );
};
