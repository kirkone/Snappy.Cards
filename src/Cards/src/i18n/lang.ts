/**
 * The language of the interface (#99, Phase 4): the first language the browser
 * prefers that Snappy Cards speaks, English otherwise. What the card says is
 * written by its owner and never translated.
 */

export type Lang = "en" | "de";

const supported: ReadonlyArray<Lang> = ["en", "de"];

const isLang = (value: string): value is Lang =>
    (supported as ReadonlyArray<string>).includes(value);

/** The first supported language of a browser's list, by its main tag: `de-AT` speaks `de` */
export const pickLang = (preferred: ReadonlyArray<string>): Lang =>
    preferred.map((tag) => tag.toLowerCase().split("-")[0] ?? "").find(isLang) ?? "en";

/** A choice kept on this device wins over the browser, e.g. to check a translation */
const LANG_KEY = "snappy-cards-lang";

const chosen = (): ReadonlyArray<string> => {
    try {
        const value = globalThis.localStorage?.getItem(LANG_KEY);
        return value ? [value] : [];
    } catch {
        return [];
    }
};

/** Tests always run in English, whatever the machine speaks */
export const lang: Lang =
    import.meta.env.MODE === "test"
        ? "en"
        : pickLang([...chosen(), ...(globalThis.navigator?.languages ?? [])]);
