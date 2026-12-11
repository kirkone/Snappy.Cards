import { useEffect, useState } from "preact/hooks";
import { downloadBlob, svgToPng } from "../app/effects";
import { Icon } from "../app/icon";
import { cardFileName } from "../app/view-model";
import type * as O from "../fp/option";
import { packedLink } from "../model/compression";
import { text } from "./text";

/*
 * The link tab: what is taken away from the editor. The whole link to read and
 * copy, and the QR code to see and to download as a file for print.
 */

type CopyState = "idle" | "copied" | "failed";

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
    const [copy, setCopy] = useState<CopyState>("idle");
    const [qr, setQr] = useState<string>();
    useEffect(() => setCopy("idle"), [link]);

    // Drawn while the tab is open, and again when the card changes
    useEffect(() => {
        let current = true;
        void qrCode(link).then(({ svg }) => {
            if (current) {
                setQr(`data:image/svg+xml,${encodeURIComponent(svg)}`);
            }
        });

        return () => {
            current = false;
        };
    }, [link]);

    return (
        <>
            <section class="group" aria-labelledby="link-heading">
                <h2 id="link-heading">{text.link.heading}</h2>
                <output class="link">{link}</output>
                <div class="link-actions">
                    <button
                        type="button"
                        onClick={() =>
                            navigator.clipboard.writeText(link).then(
                                () => setCopy("copied"),
                                () => setCopy("failed"),
                            )
                        }
                    >
                        <Icon id="file-copy-line" />
                        {copy === "copied"
                            ? text.link.copied
                            : copy === "failed"
                              ? text.link.copyFailed
                              : text.link.copy}
                    </button>
                </div>
            </section>
            <section class="group" aria-labelledby="qr-heading">
                <h2 id="qr-heading">{text.link.qrHeading}</h2>
                <div class="link-qr">{qr ? <img src={qr} alt={text.link.qr} /> : null}</div>
                <small>{text.link.qrHint}</small>
                <div class="link-actions">
                    <button
                        type="button"
                        aria-label={text.link.svg}
                        onClick={() => void downloadQr(link, name, "svg")}
                    >
                        <Icon id="download-2-line" />
                        SVG
                    </button>
                    <button
                        type="button"
                        aria-label={text.link.png}
                        onClick={() => void downloadQr(link, name, "png")}
                    >
                        <Icon id="download-2-line" />
                        PNG
                    </button>
                </div>
            </section>
        </>
    );
};
