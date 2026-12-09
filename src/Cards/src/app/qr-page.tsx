import { useState } from "preact/hooks";
import { Icon } from "./icon";
import { qrCode, type ShareMode } from "./view-model";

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
        ? "Link copied"
        : share.state === "failed"
          ? "Sharing did not work"
          : download.state === "failed"
            ? "The vCard could not be created"
            : null;

export const QrPage = ({ url, mode, apple, onShare, onDownload }: QrPageProps) => {
    const { size, path } = qrCode(url);
    // A quiet zone of 2 modules around the code, as scanners need it
    const viewBox = `-2 -2 ${size + 4} ${size + 4}`;
    const [shareStatus, share] = useAction(onShare);
    const [downloadStatus, download] = useAction(onDownload);
    const status = statusText(shareStatus, downloadStatus);

    return (
        <div class="glass qr-card">
            <div class="qr">
                <svg viewBox={viewBox} role="img" aria-label="QR code with the link to this card">
                    <path d={path} shape-rendering="crispEdges" />
                </svg>
            </div>
            <div class="footer actions">
                {mode === "none" ? null : (
                    <button type="button" onClick={share}>
                        <Icon id={shareIcon(mode, apple)} />
                        {mode === "clipboard" ? "Copy link" : "Share"}
                    </button>
                )}
                <button type="button" onClick={download}>
                    <Icon id="download-2-line" />
                    vCard
                </button>
                {status === null ? null : (
                    <p class="status" role="status">
                        {status}
                    </p>
                )}
            </div>
        </div>
    );
};
