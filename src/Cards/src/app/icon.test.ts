import { describe, expect, test } from "vitest";
import mainSvg from "../assets/icons.svg?raw";
import editorSvg from "../assets/icons-editor.svg?raw";
import freeSvg from "../assets/icons-free.svg?raw";
import { freeIcons, isFreeOnlyIcon, NEUTRAL_ICON } from "../model/free-icons";

const idsIn = (svg: string): ReadonlySet<string> =>
    new Set([...svg.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1] as string));

const sprite = idsIn(mainSvg);
const freeSprite = idsIn(freeSvg);
const editorSprite = idsIn(editorSvg);

/** The app's sources, without tests and the list of free icons */
const sources: Record<string, string> = import.meta.glob(
    ["../**/*.{ts,tsx}", "!../**/*.test.ts", "!../**/*fixture*", "!../model/free-icons.ts"],
    { query: "?raw", import: "default", eager: true },
);

const matches = (pattern: RegExp): ReadonlyArray<string> =>
    Object.values(sources).flatMap((code) =>
        [...code.matchAll(pattern)].map((m) => m[1] as string),
    );

/** Icons the editor takes from its own sprite */
const editorIcons = new Set(matches(/<EditorIcon id="([^"]+)"/g));

/** Every other icon name in the sources */
const iconsInSources = matches(
    /(?<!EditorIcon id=)"([a-z0-9]+(?:-[a-z0-9]+)*-(?:line|fill)|link|translate-2)"/g,
);

describe("icon sprites", () => {
    test("the sources are found", () => {
        expect(iconsInSources).toContain("qr-code-line");
        expect(editorIcons).toContain("snappy-line");
    });

    test("every icon of the app is in the main sprite", () => {
        expect(iconsInSources.filter((id) => !sprite.has(id))).toEqual([]);
    });

    test("every icon of the editor is in its own sprite", () => {
        expect([...editorIcons].filter((id) => !editorSprite.has(id))).toEqual([]);
    });

    test("the main sprite holds no icon that only the editor uses", () => {
        expect([...editorSprite].filter((id) => sprite.has(id))).toEqual([]);
    });

    test("every icon in the editor's sprite is used", () => {
        expect([...editorSprite].filter((id) => !editorIcons.has(id))).toEqual([]);
    });

    test("every free icon is in the sprite the icon component picks", () => {
        const misplaced = [...Object.values(freeIcons), NEUTRAL_ICON].filter(
            (id) => !(isFreeOnlyIcon(id) ? freeSprite : sprite).has(id),
        );
        expect(misplaced).toEqual([]);
    });

    test("the sprites share no icon", () => {
        expect([...freeSprite].filter((id) => sprite.has(id))).toEqual([]);
    });
});
