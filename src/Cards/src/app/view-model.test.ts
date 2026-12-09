// cspell:ignore octocat QUJD
import { describe, expect, test } from "vitest";
import * as O from "../fp/option";
import type { Card, Entry } from "../model/card";
import {
    cssUrl,
    entryLink,
    imageUrl,
    isApple,
    isEmptyCard,
    photoFromDataUrl,
    qrCode,
    shareMode,
    vCardFileName,
    visibleEntries,
    windowTitle,
} from "./view-model";

const emptyCard: Card = {
    name: O.none,
    job: O.none,
    sub: O.none,
    avatar: O.none,
    background: O.none,
    maxDetails: O.none,
    entries: [],
};

const entries: ReadonlyArray<Entry> = [
    { platform: "phone", value: "1" },
    { platform: "mail", value: "a@example.com" },
    { platform: "github", value: "octocat" },
];

describe("images", () => {
    test("built-in images come from the wallpaper folder", () => {
        expect(imageUrl("/")({ kind: "snappy", id: "0001.jpeg" })).toBe(
            "/images/wallpapers/0001.jpeg",
        );
        expect(imageUrl("/base/")({ kind: "snappy", id: "../x" })).toBe(
            "/base/images/wallpapers/..%2Fx",
        );
    });

    test("other images keep their URL", () => {
        expect(imageUrl("/")({ kind: "url", url: "https://example.com/a.jpg" })).toBe(
            "https://example.com/a.jpg",
        );
    });

    test("CSS URLs cannot break out of the string", () => {
        expect(cssUrl('https://e.com/a")b\\c')).toBe('url("https://e.com/a\\")b\\\\c")');
    });
});

test.each([
    [{ name: O.some("Ada"), job: O.some("Engineer") }, "A card about Ada (Engineer)"],
    [{ name: O.some("Ada"), job: O.none }, "A card about Ada"],
    [{ name: O.none, job: O.some("Engineer") }, "A card for Engineer"],
    [{ name: O.none, job: O.none }, "A card about myself"],
])("window title %#", (card, title) => {
    expect(windowTitle(card)).toBe(title);
});

describe("visible entries", () => {
    test("without a limit all entries are shown", () => {
        expect(visibleEntries(entries, O.none, false)).toEqual({ visible: entries, hidden: 0 });
    });

    test("a limit hides the rest until expanded", () => {
        expect(visibleEntries(entries, O.some(1), false)).toEqual({
            visible: entries.slice(0, 1),
            hidden: 2,
        });
        expect(visibleEntries(entries, O.some(1), true)).toEqual({ visible: entries, hidden: 0 });
    });

    test("0 hides all entries (#95)", () => {
        expect(visibleEntries(entries, O.some(0), false)).toEqual({ visible: [], hidden: 3 });
    });

    test("a limit at or above the number of entries hides nothing", () => {
        expect(visibleEntries(entries, O.some(3), false)).toEqual({ visible: entries, hidden: 0 });
    });
});

test("entry links", () => {
    expect(entryLink({ platform: "phone", value: "+49 1" })).toMatchObject({
        href: "tel:+491",
        caption: "+49 1",
        external: false,
    });
    expect(entryLink({ platform: "github", value: "octocat" })).toMatchObject({
        href: "https://github.com/octocat",
        external: true,
    });
});

test("empty card", () => {
    expect(isEmptyCard(emptyCard)).toBe(true);
    expect(isEmptyCard({ ...emptyCard, background: O.some({ kind: "snappy", id: "1" }) })).toBe(
        true,
    );
    expect(isEmptyCard({ ...emptyCard, entries })).toBe(false);
});

test.each([
    [O.some("Grace Hopper"), "Grace Hopper.vcf"],
    [O.some("Zoë / <script>"), "Zoë  script.vcf"],
    [O.some("///"), "SnappyCard.vcf"],
    [O.none, "SnappyCard.vcf"],
])("vCard file name %#", (name, file) => {
    expect(vCardFileName(name)).toBe(file);
});

describe("sharing", () => {
    test("uses the share sheet when the browser can share the URL", () => {
        expect(
            shareMode({ canShare: () => true, clipboard: { writeText: async () => {} } }, "u"),
        ).toBe("share");
    });

    test("falls back to the clipboard, then to nothing", () => {
        expect(
            shareMode({ canShare: () => false, clipboard: { writeText: async () => {} } }, "u"),
        ).toBe("clipboard");
        expect(shareMode({}, "u")).toBe("none");
    });

    test("Apple platforms", () => {
        expect(isApple("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe(true);
        expect(isApple("Mozilla/5.0 (Linux; Android 15)")).toBe(false);
    });
});

test("QR code covers the text", () => {
    const qr = qrCode("https://snappy.cards/?name=Ada");

    expect(qr.size).toBeGreaterThanOrEqual(21);
    expect(qr.path).toMatch(/^(M\d+,\d+h1v1h-1z)+$/);
    // The three finder patterns start with a dark top-left module
    expect(qr.path.startsWith("M0,0h1v1h-1z")).toBe(true);
});

test("photo from a data URL", () => {
    expect(photoFromDataUrl("data:image/jpeg;base64,QUJD")).toEqual(
        O.some({ type: "jpeg", base64: "QUJD" }),
    );
    expect(photoFromDataUrl("data:text/plain;base64,QUJD")).toEqual(O.none);
});
