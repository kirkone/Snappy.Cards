import { describe, expect, test } from "vitest";
import { cardTexts } from "../app/text";
import { editorTexts } from "../editor/text";
import { pickLang } from "./lang";

describe("pickLang", () => {
    test("takes the first language Snappy Cards speaks", () => {
        expect(pickLang(["fr-FR", "de-AT", "en"])).toBe("de");
    });

    test("reads the main tag, in any case", () => {
        expect(pickLang(["DE-ch"])).toBe("de");
        expect(pickLang(["en-GB"])).toBe("en");
    });

    test("English when nothing fits, or nothing is known", () => {
        expect(pickLang(["fr", "it"])).toBe("en");
        expect(pickLang([])).toBe("en");
    });
});

/** Every text as a path and a sample value, functions called with a sample */
const leaves = (value: unknown, path = ""): ReadonlyArray<readonly [string, string]> =>
    typeof value === "function"
        ? [[path, String(value("X", "Y"))]]
        : typeof value === "object" && value !== null
          ? Object.entries(value).flatMap(([key, inner]) => leaves(inner, `${path}.${key}`))
          : [[path, String(value)]];

describe.each([
    ["card", cardTexts],
    ["editor", editorTexts],
])("the %s texts", (_, texts) => {
    test("German has every text English has, and nothing empty", () => {
        const en = leaves(texts.en);
        const de = leaves(texts.de);

        expect(de.map(([path]) => path)).toEqual(en.map(([path]) => path));
        expect(de.filter(([, value]) => value.trim() === "")).toEqual([]);
    });

    test("texts with a value keep it in German", () => {
        const de = new Map(leaves(texts.de));
        const withValue = leaves(texts.en).filter(([, value]) => value.includes("X"));

        for (const [path] of withValue) {
            expect(de.get(path), path).toContain("X");
        }
    });
});
