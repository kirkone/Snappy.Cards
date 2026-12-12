import * as O from "../fp/option";
import * as R from "../fp/result";
import type { Card } from "../model/card";
import { type ExpandError, expandParams } from "../model/compression";
import { decodeCard, paramsFromLocation } from "../model/url-codec";
import { toVCard } from "../model/vcard";
import { avatarOf } from "./images";
import { appRoot } from "./root";
import { photoFromDataUrl, type ShareMode, vCardFileName } from "./view-model";

// The only places that talk to the browser: reading the location, sharing,
// fetching the avatar and saving a file.

export const loadCard = async (
    location: Pick<Location, "hash">,
): Promise<R.Result<Card, ExpandError>> =>
    R.map(decodeCard)(await expandParams(paramsFromLocation(location)));

const readAsDataUrl = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });

/**
 * The largest avatar taken into a vCard. Contacts apps shrink photos to a few
 * hundred pixels anyway, and an image from elsewhere may be any size.
 */
const MAX_PHOTO_BYTES = 1024 * 1024;

/**
 * The body of a response, unless it is larger than `limit` bytes: then reading
 * stops there. A server need not say how large it is, so the bytes are counted.
 */
export const readUpTo = async (response: Response, limit: number): Promise<O.Option<Blob>> => {
    const type = response.headers.get("content-type") ?? "";
    if (Number(response.headers.get("content-length")) > limit || !response.body) {
        await response.body?.cancel();
        return O.none;
    }
    const reader = response.body.getReader();
    const chunks: Array<Uint8Array<ArrayBuffer>> = [];
    let size = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) {
            return O.some(new Blob(chunks, { type }));
        }
        size += value.length;
        if (size > limit) {
            await reader.cancel();
            return O.none;
        }
        chunks.push(value);
    }
};

/** The avatar as vCard photo; a missing, blocked or too large image just leaves the photo out. */
const fetchPhoto = async (card: Card) => {
    const url = O.flatMap(avatarOf)(card.avatar);
    if (O.isNone(url)) {
        return O.none;
    }
    try {
        const response = await fetch(url.value);
        const blob = response.ok ? await readUpTo(response, MAX_PHOTO_BYTES) : O.none;

        return O.isSome(blob) ? photoFromDataUrl(await readAsDataUrl(blob.value)) : O.none;
    } catch {
        return O.none;
    }
};

/** Saves a file through a temporary link. */
export const downloadBlob = (blob: Blob, fileName: string): void => {
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement("a"), { href: url, download: fileName });

    link.click();
    // Give the browser time to start the download before the URL goes away
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

export const downloadVCard = async (card: Card): Promise<void> => {
    const vCard = toVCard(card, await fetchPhoto(card));

    downloadBlob(new Blob([vCard], { type: "text/vcard;charset=utf-8" }), vCardFileName(card.name));
};

/** Draws an SVG onto a square canvas of the given size and returns it as PNG. */
export const svgToPng = async (svg: string, size: number): Promise<Blob> => {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    try {
        const image = new Image(size, size);
        image.src = url;
        await image.decode();
        const canvas = Object.assign(document.createElement("canvas"), {
            width: size,
            height: size,
        });
        const context = canvas.getContext("2d");
        if (!context) {
            throw new Error("Canvas is not available");
        }
        context.imageSmoothingEnabled = false;
        context.drawImage(image, 0, 0, size, size);

        return await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob(
                (blob) => (blob ? resolve(blob) : reject(new Error("PNG could not be created"))),
                "image/png",
            ),
        );
    } finally {
        URL.revokeObjectURL(url);
    }
};

type ShareNavigator = Readonly<{
    share?: (data: ShareData) => Promise<void>;
    clipboard?: Pick<Clipboard, "writeText">;
}>;

const isAbort = (error: unknown): boolean =>
    error instanceof DOMException && error.name === "AbortError";

/**
 * Shares the link, or copies it. Some browsers offer the share sheet and then
 * fail to open it (#82); the link is copied instead. Closing the sheet on
 * purpose is not a failure and copies nothing.
 */
export const shareWith =
    (nav: ShareNavigator) =>
    async (mode: ShareMode, url: string): Promise<ShareMode> => {
        const copy = async (): Promise<ShareMode> => {
            if (!nav.clipboard) {
                throw new Error("Neither sharing nor the clipboard is available");
            }
            await nav.clipboard.writeText(url);

            return "clipboard";
        };

        switch (mode) {
            case "share":
                try {
                    await nav.share?.({ url });

                    return "share";
                } catch (error) {
                    if (isAbort(error)) {
                        throw error;
                    }

                    return copy();
                }
            case "clipboard":
                return copy();
            case "none":
                return "none";
        }
    };

export const share = (mode: ShareMode, url: string): Promise<ShareMode> =>
    shareWith(navigator)(mode, url);

/**
 * Installs the service worker for offline use (#20). It keeps what pages load
 * from then on; nothing is downloaded twice for it. On the first visit the page
 * loaded its files before the worker ran, so it names them once: the page
 * itself, without query string, and every file it fetched.
 */
export const registerServiceWorker = (base: string): void => {
    if (!("serviceWorker" in navigator)) {
        return;
    }
    window.addEventListener("load", () => {
        const firstVisit = navigator.serviceWorker.controller === null;
        navigator.serviceWorker
            .register(`${base}sw.js`)
            .then(() => navigator.serviceWorker.ready)
            .then((registration) => {
                if (firstVisit) {
                    const files = performance.getEntriesByType("resource").map(({ name }) => name);
                    registration.active?.postMessage({
                        type: "keep",
                        urls: [window.location.pathname, ...files],
                    });
                }
            })
            .catch(() => undefined);
    });
};

// ============================================================================
// Installed app: it opens the card it was installed with. A card edited inside
// the app is remembered on this device and opened from then on.
// ============================================================================

/** One per folder: the storage is shared by every app on the site, as are the caches */
const INSTALLED_CARD_KEY = `snappy-cards-installed-card ${appRoot}`;

/** Whether the page runs as an installed app, not in a browser tab */
export const isInstalledApp = (): boolean =>
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Remembers the card a "Done" in the installed app leads to */
export const rememberInstalledCard = (link: string): void => {
    if (isInstalledApp()) {
        try {
            localStorage.setItem(INSTALLED_CARD_KEY, new URL(link).hash);
        } catch {
            // Storage may be off; the app then keeps opening the installed card
        }
    }
};

/** At the start of the installed app: switch to the card edited last */
export const openRememberedCard = (): void => {
    if (!isInstalledApp()) {
        return;
    }
    try {
        // An empty card is a card too: only nothing stored means nothing to open
        const hash = localStorage.getItem(INSTALLED_CARD_KEY);
        if (hash !== null && hash !== window.location.hash) {
            history.replaceState(null, "", `${window.location.pathname}${hash}`);
        }
    } catch {
        // Without storage the installed card stays
    }
};
