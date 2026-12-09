import * as O from "../fp/option";
import * as R from "../fp/result";
import type { Card } from "../model/card";
import { type ExpandError, expandParams } from "../model/compression";
import { decodeCard, paramsFromLocation } from "../model/url-codec";
import { toVCard } from "../model/vcard";
import { avatarOf } from "./images";
import { photoFromDataUrl, vCardFileName } from "./view-model";

// The only places that talk to the browser: reading the location, sharing,
// fetching the avatar and saving a file.

export const loadCard = async (
    location: Pick<Location, "search" | "hash">,
): Promise<R.Result<Card, ExpandError>> =>
    R.map(decodeCard)(await expandParams(paramsFromLocation(location)));

const readAsDataUrl = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });

/** The avatar as vCard photo; a missing or blocked image just leaves the photo out. */
const fetchPhoto = async (card: Card) => {
    const url = O.flatMap(avatarOf)(card.avatar);
    if (O.isNone(url)) {
        return O.none;
    }
    try {
        const response = await fetch(url.value);

        return response.ok ? photoFromDataUrl(await readAsDataUrl(await response.blob())) : O.none;
    } catch {
        return O.none;
    }
};

export const downloadVCard = async (card: Card): Promise<void> => {
    const vCard = toVCard(card, await fetchPhoto(card));
    const url = URL.createObjectURL(new Blob([vCard], { type: "text/vcard;charset=utf-8" }));
    const link = Object.assign(document.createElement("a"), {
        href: url,
        download: vCardFileName(card.name),
    });

    link.click();
    // Give the browser time to start the download before the URL goes away
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

export const share = (mode: "share" | "clipboard" | "none", url: string): Promise<void> => {
    switch (mode) {
        case "share":
            return navigator.share({ url });
        case "clipboard":
            return navigator.clipboard.writeText(url);
        case "none":
            return Promise.resolve();
    }
};
