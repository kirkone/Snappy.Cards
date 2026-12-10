import { useEffect, useState } from "preact/hooks";
import { pipe } from "../fp/function";
import * as O from "../fp/option";
import { packedLink } from "../model/compression";
import { Icon } from "./icon";
import type { QrCode } from "./qr";
import { text } from "./text";
import type { ShareMode } from "./view-model";

type QrPageProps = Readonly<{
    url: string;
    mode: ShareMode;
    apple: boolean;
    /** Resolves with how the link was shared, which may differ from `mode` (#82). */
    onShare: () => Promise<ShareMode>;
    onDownload: () => Promise<void>;
}>;

type Status<A> =
    | Readonly<{ state: "idle" }>
    | Readonly<{ state: "done"; value: A }>
    | Readonly<{ state: "failed" }>;

const idle = { state: "idle" } as const;

/** Runs an async action and remembers its outcome. */
const useAction = <A,>(action: () => Promise<A>) => {
    const [status, setStatus] = useState<Status<A>>(idle);
    const run = () =>
        action().then(
            (value) => setStatus({ state: "done", value }),
            (error: unknown) =>
                // Closing the share sheet is not an error
                setStatus(
                    error instanceof DOMException && error.name === "AbortError"
                        ? idle
                        : { state: "failed" },
                ),
        );

    return [status, run] as const;
};

export const shareIcon = (mode: ShareMode, apple: boolean): string =>
    mode === "clipboard" ? "file-copy-line" : apple ? "share-box-line" : "share-fill";

const statusText = (share: Status<ShareMode>, download: Status<void>): string | null =>
    share.state === "done" && share.value === "clipboard"
        ? text.qr.copied
        : share.state === "failed"
          ? text.qr.shareFailed
          : download.state === "failed"
            ? text.qr.vCardFailed
            : null;

/**
 * The QR code of a link, made once the generator has loaded after the card. It
 * holds the card packed, however the card was opened: the smallest code to scan.
 */
const useQrCode = (url: string): O.Option<QrCode> => {
    const [qr, setQr] = useState<O.Option<QrCode>>(O.none);
    useEffect(() => {
        let current = true;
        void Promise.all([import("./qr"), packedLink(url).catch(() => url)]).then(
            ([{ qrCode }, link]) => current && setQr(O.some(qrCode(link))),
        );

        return () => {
            current = false;
        };
    }, [url]);

    return qr;
};

export const QrPage = ({ url, mode, apple, onShare, onDownload }: QrPageProps) => {
    const qr = useQrCode(url);
    // A quiet zone of 2 modules around the code, as scanners need it; an empty square until it is there
    const viewBox = pipe(
        qr,
        O.match({ onNone: () => "0 0 1 1", onSome: ({ size }) => `-2 -2 ${size + 4} ${size + 4}` }),
    );
    const [shareStatus, share] = useAction(onShare);
    const [downloadStatus, download] = useAction(onDownload);
    const status = statusText(shareStatus, downloadStatus);

    return (
        <div class="glass qr-card">
            <div class="qr">
                <svg viewBox={viewBox} role="img" aria-label={text.qr.label}>
                    {O.isSome(qr) ? <path d={qr.value.path} shape-rendering="crispEdges" /> : null}
                </svg>
            </div>
            <div class="footer actions">
                {mode === "none" ? null : (
                    <button type="button" onClick={share}>
                        <Icon id={shareIcon(mode, apple)} />
                        {mode === "clipboard" ? text.qr.copyLink : text.qr.share}
                    </button>
                )}
                <button type="button" onClick={download}>
                    <Icon id="download-2-line" />
                    vCard
                </button>
                <p class="status" role="status">
                    {status}
                </p>
            </div>
        </div>
    );
};
