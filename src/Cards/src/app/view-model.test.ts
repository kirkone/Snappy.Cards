// cspell:ignore octocat QUJD
import { describe, expect, test } from "vitest";
import * as O from "../fp/option";
import type { Card, Entry } from "../model/card";
import {
    avatarUrl,
    backgroundSource,
    entryLink,
    findSnappyImage,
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
    const images = [
        { id: "0018", widths: [1024] },
        { id: "1023", widths: [1024, 2048] },
    ];
    const snappy = (id: string) => ({ kind: "snappy", id }) as const;

    test.each(["0018.jpeg", "018.jpeg", "0018", "0018.jpg"])("%s is a built-in image", (id) => {
        expect(findSnappyImage(images)(id)).toEqual(O.some(images[0]));
    });

    test.each(["9999.jpeg", "../0018.jpeg", "18.jpeg", "0018.png", ""])(
        "%s is not a built-in image",
        (id) => {
            expect(findSnappyImage(images)(id)).toEqual(O.none);
        },
    );

    test("built-in avatars are JPEG, so they can be the vCard photo", () => {
        expect(avatarUrl("/base/", images)(snappy("018.jpeg"))).toEqual(
            O.some("/base/images/snappy/0018/avatar.jpeg"),
        );
    });

    test("built-in backgrounds offer every width that exists", () => {
        expect(backgroundSource("/", images)(snappy("1023.jpeg"))).toEqual(
            O.some({
                src: "/images/snappy/1023/1024.avif",
                srcset: O.some(
                    "/images/snappy/1023/1024.avif 1024w, /images/snappy/1023/2048.avif 2048w",
                ),
            }),
        );
    });

    test("other images keep their URL", () => {
        const url = { kind: "url", url: "https://example.com/a.jpg" } as const;

        expect(avatarUrl("/", images)(url)).toEqual(O.some("https://example.com/a.jpg"));
        expect(backgroundSource("/", images)(url)).toEqual(
            O.some({ src: "https://example.com/a.jpg", srcset: O.none }),
        );
    });

    test("unknown built-in images are left out", () => {
        expect(avatarUrl("/", images)(snappy("9999.jpeg"))).toEqual(O.none);
        expect(backgroundSource("/", images)(snappy("9999.jpeg"))).toEqual(O.none);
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
