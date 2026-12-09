import type { Option } from "../fp/option";
import type { PlatformKey } from "./platforms";

export type ImageRef =
    /** One of the images shipped with Snappy Cards, `snappy:<id>` in the URL */
    | Readonly<{ kind: "snappy"; id: string }>
    /** An image on another host */
    | Readonly<{ kind: "url"; url: string }>;

/** One line on the card. Entries keep the order of the URL (#81) and may repeat (#51). */
export type Entry = Readonly<{
    platform: PlatformKey;
    value: string;
}>;

export type Card = Readonly<{
    name: Option<string>;
    job: Option<string>;
    /** Watermark at the bottom of the card */
    sub: Option<string>;
    avatar: Option<ImageRef>;
    background: Option<ImageRef>;
    /** How many entries are visible before the rest is collapsed; `0` hides all (#95) */
    maxDetails: Option<number>;
    entries: ReadonlyArray<Entry>;
}>;
