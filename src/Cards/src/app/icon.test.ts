import { describe, expect, test } from "vitest";
import mainSvg from "../assets/icons.svg?raw";
import freeSvg from "../assets/icons-free.svg?raw";
import { freeIcons, isFreeOnlyIcon, NEUTRAL_ICON } from "../model/free-icons";

const idsIn = (svg: string): ReadonlySet<string> =>
    new Set([...svg.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1] as string));

const sprite = idsIn(mainSvg);
const freeSprite = idsIn(freeSvg);

/** The app's sources, without tests and the list of free icons */
const sources: Record<string, string> = import.meta.glob(
    ["../**/*.{ts,tsx}", "!../**/*.test.ts", "!../**/*fixture*", "!../model/free-icons.ts"],
    { query: "?raw", import: "default", eager: true },
);

const iconsInSources = Object.values(sources).flatMap((code) =>
    [...code.matchAll(/"([a-z0-9]+(?:-[a-z0-9]+)*-(?:line|fill)|link|translate-2)"/g)].map(
        (m) => m[1] as string,
    ),
);

describe("icon sprites", () => {
    test("the sources are found", () => {
        expect(iconsInSources).toContain("qr-code-line");
    });

    test("every icon of the app is in the main sprite", () => {
        expect(iconsInSources.filter((id) => !sprite.has(id))).toEqual([]);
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
