import { useState } from "preact/hooks";
import { Icon } from "./icon";
import type { ShareMode } from "./view-model";

type SharePageProps = Readonly<{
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

export const SharePage = ({ mode, apple, onShare, onDownload }: SharePageProps) => {
    const [shareStatus, share] = useAction(onShare);
    const [downloadStatus, download] = useAction(onDownload);

    return (
        <div class="glass share">
            <ul class="entries">
                {mode === "none" ? null : (
                    <li class="entry">
                        <button type="button" onClick={share}>
                            <Icon id={shareIcon(mode, apple)} />
                            {mode === "clipboard"
                                ? "Copy the link to this card"
                                : "Share this card"}
                        </button>
                        {shareStatus.state === "done" && shareStatus.value === "clipboard" ? (
                            <p class="status" role="status">
                                Link copied
                            </p>
                        ) : null}
                        {shareStatus.state === "failed" ? (
                            <p class="status" role="status">
                                Sharing did not work
                            </p>
                        ) : null}
                    </li>
                )}
                <li class="entry">
                    <button type="button" onClick={download}>
                        <Icon id="download-2-line" />
                        Download this card as vCard
                    </button>
                    {downloadStatus.state === "failed" ? (
                        <p class="status" role="status">
                            The vCard could not be created
                        </p>
                    ) : null}
                </li>
                <li class="entry">
                    <a
                        href="https://github.com/kirkone/Snappy.Cards"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <Icon id="github-fill" />
                        Documentation and code on GitHub
                    </a>
                </li>
            </ul>
        </div>
    );
};
