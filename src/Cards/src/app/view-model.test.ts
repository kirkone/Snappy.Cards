// cspell:ignore octocat QUJD
import { describe, expect, test } from "vitest";
import * as O from "../fp/option";
import * as R from "../fp/result";
import { type Card, type Entry, freeEntry, platformEntry } from "../model/card";
import { packedLink } from "../model/compression";
import { NEUTRAL_ICON } from "../model/free-icons";
import { decodeCard } from "../model/url-codec";
import { qrCode, qrPngSize, qrSvg, scannableLink } from "./qr";
import {
    avatarUrl,
    backgroundImage,
    backgroundSource,
    backgroundStyle,
    cardFileName,
    editorLink,
    entryLink,
    findSnappyImage,
    isApple,
    isEmptyCard,
    pageAt,
    pageForKey,
    photoFromDataUrl,
    qrFailure,
    scrollWithin,
    shareMode,
    textStyle,
    themeStyle,
    vCardFileName,
    viewFor,
    visibleEntries,
    windowTitle,
} from "./view-model";

const emptyCard: Card = {
    name: O.none,
    job: O.none,
    sub: O.none,
    avatar: O.none,
    background: O.none,
    shape: O.none,
    maxDetails: O.none,
    theme: O.none,
    textColor: O.none,
    entries: [],
};

const entries: ReadonlyArray<Entry> = [
    platformEntry("phone", "1"),
    platformEntry("mail", "a@example.com"),
    platformEntry("github", "octocat"),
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

describe("entry links", () => {
    test("platforms link to their site; phone and mail stay in the same tab", () => {
        expect(entryLink(platformEntry("phone", "+49 1"))).toMatchObject({
            href: O.some("tel:+491"),
            caption: "+49 1",
            external: false,
        });
        expect(entryLink(platformEntry("github", "octocat"))).toMatchObject({
            href: O.some("https://github.com/octocat"),
            external: true,
        });
    });

    test("a display text replaces the value, the link stays (#96)", () => {
        expect(entryLink(platformEntry("web", "example.com", O.some("Blog")))).toMatchObject({
            href: O.some("https://example.com"),
            caption: "Blog",
        });
    });

    test("free fields: links are clickable, text is not (#52)", () => {
        expect(entryLink(freeEntry("book", "https://example.com/b", O.some("Book")))).toEqual({
            href: O.some("https://example.com/b"),
            caption: "Book",
            icon: "book-open-line",
            label: "book",
            external: true,
        });
        expect(entryLink(freeEntry("cake", "12 March"))).toMatchObject({
            href: O.none,
            caption: "12 March",
            icon: "cake-2-line",
        });
        expect(entryLink(freeEntry("javascript", "javascript:alert(1)")).href).toEqual(O.none);
    });

    test("unknown free icons get the neutral icon", () => {
        expect(entryLink(freeEntry("unknown", "x")).icon).toBe(NEUTRAL_ICON);
        expect(entryLink(freeEntry("constructor", "x")).icon).toBe(NEUTRAL_ICON);
    });
});

test("empty card", () => {
    expect(isEmptyCard(emptyCard)).toBe(true);
    expect(isEmptyCard({ ...emptyCard, background: O.some({ kind: "snappy", id: "1" }) })).toBe(
        true,
    );
    expect(isEmptyCard({ ...emptyCard, entries })).toBe(false);
});

describe("viewFor", () => {
    const card: Card = { ...emptyCard, name: O.some("Grace Hopper") };
    const read = (params: string) => O.some(R.ok(decodeCard(params)));

    test("a link without parameters shows the start page, without a notice", () => {
        expect(viewFor("", O.none)).toEqual({ kind: "start", notice: O.none });
    });

    test("a card shows the card", () => {
        expect(viewFor("name=Grace", O.some(R.ok(card)))).toEqual({
            kind: "card",
            card: O.some(card),
        });
    });

    test("while a short link is read, the card page waits", () => {
        expect(viewFor("c=1.abc", O.none)).toEqual({ kind: "card", card: O.none });
    });

    test.each([
        ["an old compressed link", "data=abc123"],
        ["unknown parameters only", "foo=bar&type=undefined"],
        ["only how it looks", "background=snappy:1067&shape=square&theme=265.10.30.20.20"],
        ["empty values", "name=&mail="],
    ])("%s holds no card: start page with a notice", (_, params) => {
        expect(viewFor(params, read(params))).toEqual({
            kind: "start",
            notice: O.some("unreadable"),
        });
    });

    test("a damaged short link: start page with a notice", () => {
        expect(viewFor("c=1.x", O.some(R.err({ type: "InvalidData" } as const)))).toEqual({
            kind: "start",
            notice: O.some("unreadable"),
        });
    });

    test("a short link from a newer version: start page, asking to reload", () => {
        expect(
            viewFor("c=9.x", O.some(R.err({ type: "UnknownVersion", version: "9" } as const))),
        ).toEqual({
            kind: "start",
            notice: O.some("newer"),
        });
    });

    test("a single line is a card", () => {
        expect(viewFor("mail=a@b.de", read("mail=a@b.de")).kind).toBe("card");
    });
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

describe("themeStyle", () => {
    test("sets the five custom properties of a theme", () => {
        expect(
            themeStyle(O.some({ hue: 265, chroma: 10, lightness: 30, alpha: 20, blur: 25 })),
        ).toEqual({ "--h": 265, "--c": 10, "--l": 30, "--a": 20, "--b": 25 });
    });

    test("leaves the defaults of the stylesheet without a theme", () => {
        expect(themeStyle(O.none)).toEqual({});
    });
});

describe("background color or image", () => {
    const color = { kind: "color", hue: 200, chroma: 50, lightness: 40 } as const;
    const image = { kind: "snappy", id: "1027" } as const;

    test("a color becomes the light of the backdrop, in the scale of the theme", () => {
        expect(backgroundStyle(O.some(color))).toEqual({
            "--background-color": "oklch(0.4 0.2 200)",
        });
    });

    test("behind the glass, an image is not known: the glass decides the text", () => {
        expect(backgroundStyle(O.some(image))).toEqual({ "--behind": "var(--color-primary)" });
    });

    test("no background leaves the light to the glass", () => {
        expect(backgroundStyle(O.none)).toEqual({});
    });

    test("only an image is shown as image", () => {
        expect(backgroundImage(image)).toEqual(O.some(image));
        expect(backgroundImage(color)).toEqual(O.none);
    });
});

describe("editorLink", () => {
    test("opens the editor empty or with the parameters of a card", () => {
        expect(editorLink("/", "")).toBe("/editor/");
        expect(editorLink("/cards/", "name=Max&c=1.x")).toBe("/cards/editor/#name=Max&c=1.x");
    });
});

describe("packed QR codes", () => {
    // The example card of the README
    const link =
        "https://snappy.cards/#name=Max%20Mustermann&job=Developer&phone=%2B49%20123%204567890&mail=no@mail.de&web=blog.undefined.de&gh=maxmustermann&sub=Mustermann&avatar=snappy:1023&background=snappy:1067";

    test("are smaller than the QR code of the readable link", async () => {
        const packed = await packedLink(link);

        expect(qrCode(packed).size).toBeLessThan(qrCode(link).size);
        expect(qrCode(packed).size).toBe(49);
    });

    test("store the digits in numeric mode: more digits than a byte code could hold", async () => {
        const packed = await packedLink(link);
        // In byte mode the same text would need a larger code than in numeric mode
        expect(packed.length).toBeGreaterThan(link.length);
        expect(qrCode(packed).size).toBeLessThan(qrCode(link).size);
    });
});

describe("qrSvg", () => {
    test("is a standalone SVG, black on white with a quiet zone of 4 modules", () => {
        const { size, path } = qrCode("https://snappy.cards/");
        const svg = qrSvg("https://snappy.cards/");

        expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
        expect(svg).toContain(`viewBox="-4 -4 ${size + 8} ${size + 8}"`);
        expect(svg).toContain('fill="#fff"');
        expect(svg).toContain(`<path d="${path}" fill="#000"/>`);
    });
});

describe("cardFileName", () => {
    test("uses the name of the card with the given extension", () => {
        expect(cardFileName(O.some("Max / Mustermann"), "svg")).toBe("Max  Mustermann.svg");
        expect(cardFileName(O.none, "png")).toBe("SnappyCard.png");
    });
});

describe("qrPngSize", () => {
    test("gives every module the same whole number of pixels", () => {
        const modules = qrCode("https://snappy.cards/").size + 8;
        const size = qrPngSize("https://snappy.cards/", 1024);

        expect(size).toBeGreaterThanOrEqual(1024);
        expect(size % modules).toBe(0);
        expect(size - modules).toBeLessThan(1024);
    });
});

describe("qrFailure", () => {
    test("a link longer than any QR code can carry is too long", () => {
        const link = `https://snappy.cards/#name=${"x".repeat(5000)}`;
        let error: unknown;
        try {
            qrCode(link);
        } catch (thrown) {
            error = thrown;
        }

        expect(qrFailure(error)).toBe("tooLong");
    });

    test("any other error is a plain failure", () => {
        expect(qrFailure(new TypeError("Failed to fetch"))).toBe("failed");
    });
});

describe("pageForKey", () => {
    const pages = ["card", "qr", "info"] as const;

    test.each([
        ["ArrowRight", "card", "qr"],
        ["ArrowDown", "card", "qr"],
        ["PageDown", "qr", "info"],
        ["ArrowLeft", "qr", "card"],
        ["ArrowUp", "info", "qr"],
        ["PageUp", "qr", "card"],
        ["Home", "info", "card"],
        ["End", "card", "info"],
    ] as const)("%s on %s goes to %s", (key, current, target) => {
        expect(pageForKey(key, current, pages)).toEqual(O.some(target));
    });

    test.each([
        ["ArrowRight", "info"],
        ["ArrowLeft", "card"],
        ["Home", "card"],
        ["End", "info"],
        ["Enter", "qr"],
        ["a", "card"],
    ] as const)("%s on %s stays", (key, current) => {
        expect(pageForKey(key, current, pages)).toEqual(O.none);
    });
});

describe("scannableLink", () => {
    test("encodes @, : and / after the #", () => {
        expect(
            scannableLink(
                "https://snappy.cards/#mail=alex@example.com&avatar=snappy:1027&web=a.b/c",
            ),
        ).toBe("https://snappy.cards/#mail=alex%40example.com&avatar=snappy%3A1027&web=a.b%2Fc");
    });

    test("keeps what is already encoded, and + which stands for a space", () => {
        expect(scannableLink("https://snappy.cards/#name=Alex%20Example&phone=+49")).toBe(
            "https://snappy.cards/#name=Alex%20Example&phone=+49",
        );
    });

    test("leaves the address before the # alone", () => {
        expect(scannableLink("https://a.b/pr-1/?x=1:2")).toBe("https://a.b/pr-1/?x=1:2");
    });

    test("a link a scanner sent to the search: ^ and @ get encoded", () => {
        const link =
            "https://snappycards.z1.web.core.windows.net/pr-116/#name=Max%20Mustermann&phone=%2b49%20123%204567890&mail=me@mail.com&web=awesomesite.com&sub==^..^=";
        const scannable = scannableLink(link);

        expect(scannable).toContain("mail=me%40mail.com");
        expect(scannable).toContain("sub==%5E..%5E=");
        expect(decodeCard(scannable.split("#")[1] ?? "")).toEqual(
            decodeCard(link.split("#")[1] ?? ""),
        );
    });

    test("the card reads the same", () => {
        const link = "https://snappy.cards/#name=Ä Ö&mail=a@b.c&avatar=snappy:1027&x-heart=I|you";
        const params = (l: string) => l.slice(l.indexOf("#") + 1);

        expect(decodeCard(params(scannableLink(link)))).toEqual(decodeCard(params(link)));
    });
});

describe("textStyle", () => {
    test("a text color of its own, in the scale of the theme", () => {
        expect(textStyle(O.some({ hue: 330, chroma: 60, lightness: 70 }))).toEqual({
            "--text-color": "oklch(0.7 0.24 330)",
        });
    });

    test("without one the stylesheet picks white or black", () => {
        expect(textStyle(O.none)).toEqual({});
    });
});

describe("pageAt", () => {
    const pages = [
        { id: "card", top: -2300, bottom: 900 },
        { id: "qr", top: 900, bottom: 1700 },
    ] as const;

    test("the page across the line, even when another page's middle is nearer", () => {
        // The card's middle is 1100 px away, the QR page's only 900: still the card is seen
        expect(pageAt(400, pages)).toEqual(O.some("card"));
    });

    test("else the page nearest the line", () => {
        expect(pageAt(2000, pages)).toEqual(O.some("qr"));
    });

    test("no page, no answer", () => {
        expect(pageAt(400, [])).toEqual(O.none);
    });
});

describe("scrollWithin", () => {
    const height = 800;

    test("a long page scrolls on with the arrow and page keys, at most to its edge", () => {
        expect(scrollWithin("ArrowDown", { top: -100, bottom: 2000 }, height)).toBe(80);
        expect(scrollWithin("PageDown", { top: -100, bottom: 2000 }, height)).toBe(720);
        expect(scrollWithin("PageDown", { top: -100, bottom: 1000 }, height)).toBe(199);
        expect(scrollWithin("ArrowUp", { top: -500, bottom: 1500 }, height)).toBe(-80);
        expect(scrollWithin("PageUp", { top: -300, bottom: 1500 }, height)).toBe(-299);
    });

    test("at its edge, or on a page that fits, the key goes to the next page", () => {
        expect(scrollWithin("ArrowDown", { top: -1200, bottom: 800 }, height)).toBe(0);
        expect(scrollWithin("ArrowUp", { top: 0, bottom: 2000 }, height)).toBe(0);
        expect(scrollWithin("ArrowDown", { top: 0, bottom: 800 }, height)).toBe(0);
    });

    test("other keys never scroll within", () => {
        expect(scrollWithin("ArrowRight", { top: -100, bottom: 2000 }, height)).toBe(0);
        expect(scrollWithin("End", { top: -100, bottom: 2000 }, height)).toBe(0);
    });
});
