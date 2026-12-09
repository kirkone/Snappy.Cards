import { useState } from "preact/hooks";
import { Icon } from "./icon";
import type { ShareMode } from "./view-model";

type SharePageProps = Readonly<{
    mode: ShareMode;
    apple: boolean;
    onShare: () => Promise<void>;
    onDownload: () => Promise<void>;
}>;

type Status = "idle" | "done" | "failed";

/** Runs an async action and remembers whether it worked. */
const useAction = (action: () => Promise<void>) => {
    const [status, setStatus] = useState<Status>("idle");
    const run = () =>
        action().then(
            () => setStatus("done"),
            (error: unknown) =>
                // Closing the share sheet is not an error
                setStatus(
                    error instanceof DOMException && error.name === "AbortError"
                        ? "idle"
                        : "failed",
                ),
        );

    return [status, run] as const;
};

export const SharePage = ({ mode, apple, onShare, onDownload }: SharePageProps) => {
    const [shareStatus, share] = useAction(onShare);
    const [downloadStatus, download] = useAction(onDownload);

    return (
        <div class="glass share">
            <ul class="entries">
                {mode === "none" ? null : (
                    <li class="entry">
                        <button type="button" onClick={share}>
                            <Icon
                                id={
                                    mode === "clipboard"
                                        ? "file-copy-line"
                                        : apple
                                          ? "share-box-line"
                                          : "share-fill"
                                }
                            />
                            {mode === "clipboard"
                                ? "Copy the link to this card"
                                : "Share this card"}
                        </button>
                        {shareStatus === "done" && mode === "clipboard" ? (
                            <p class="status" role="status">
                                Link copied
                            </p>
                        ) : null}
                        {shareStatus === "failed" ? (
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
                    {downloadStatus === "failed" ? (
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
