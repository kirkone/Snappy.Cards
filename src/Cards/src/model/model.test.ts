// cspell:ignore httpfoo Igdghgtgpi QUJD
import { describe, expect, test } from "vitest";
import { pipe } from "../fp/function";
import * as O from "../fp/option";
import * as R from "../fp/result";
import { type Card, freeEntry, platformEntry } from "./card";
import { expandParams, packedLink, packParams } from "./compression";
import { platformHref, platformKeys, platforms } from "./platforms";
import { decodeCard, encodeCard, parseImage } from "./url-codec";
import { foldLine, toVCard } from "./vcard";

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

describe("platforms", () => {
    test("every URL parameter, including deprecated ones, belongs to exactly one platform", () => {
        const params = platformKeys.flatMap((key) => {
            const definition: { param: string; deprecatedParams?: ReadonlyArray<string> } =
                platforms[key];

            return [definition.param, ...(definition.deprecatedParams ?? [])];
        });

        expect(new Set(params).size).toBe(params.length);
    });

    test("parameters do not collide with the card's own parameters", () => {
        const own = ["name", "job", "sub", "avatar", "background", "cfgMaxDetails", "c"];

        expect(platformKeys.filter((key) => own.includes(platforms[key].param))).toEqual([]);
    });

    test.each(platformKeys)("%s links to a URL a browser can open", (key) => {
        expect(platformHref(key, "handle")).toMatch(/^(https:\/\/|tel:|mailto:)/);
    });

    test("handles are encoded in links", () => {
        expect(platformHref("github", "a b/c")).toBe("https://github.com/a%20b%2Fc");
    });

    test("web keeps an existing protocol and adds https otherwise", () => {
        expect(platformHref("web", "http://example.com")).toBe("http://example.com");
        expect(platformHref("web", "example.com")).toBe("https://example.com");
    });

    test("phone links lose what only makes the number readable", () => {
        expect(platformHref("phone", "+49 (123) 456-789")).toBe("tel:+49123456789");
        expect(platformHref("phone", "+49 123/456.789")).toBe("tel:+49123456789");
    });

    test("mail links hold the address alone, nothing that fills in the message", () => {
        expect(platformHref("mail", "ada@example.com")).toBe("mailto:ada@example.com");
        expect(platformHref("mail", " ada@example.com ")).toBe("mailto:ada@example.com");
        expect(platformHref("mail", "ada@example.com?bcc=eve@example.com&body=Hi")).toBe(
            "mailto:ada@example.com",
        );
        expect(platformHref("mail", "ada@example.com,eve@example.com")).toBe(
            "mailto:ada@example.com",
        );
    });

    test("phone links keep extensions, pauses and service codes", () => {
        expect(platformHref("phone", "+1 202 555 0100;ext=42")).toBe("tel:+12025550100;ext=42");
        expect(platformHref("phone", "+1 202 555 0100,42")).toBe("tel:+12025550100,42");
        expect(platformHref("phone", "*31#")).toBe("tel:*31%23");
    });
});

describe("url codec", () => {
    const card: Card = {
        ...emptyCard,
        name: O.some("Grace Hopper"),
        avatar: O.some({ kind: "snappy", id: "0018.jpeg" }),
        background: O.some({ kind: "url", url: "https://example.com/a b.jpg" }),
        maxDetails: O.some(0),
        entries: [
            platformEntry("phone", "+49 123"),
            platformEntry("mail", "grace@example.com"),
            platformEntry("twitter", "raven"),
        ],
    };

    test("writes readable parameters", () => {
        expect(encodeCard(card)).toBe(
            "name=Grace%20Hopper&avatar=snappy:0018.jpeg" +
                "&background=https://example.com/a%20b.jpg&cfgMaxDetails=0" +
                "&phone=%2B49%20123&mail=grace@example.com&x=raven",
        );
    });

    test("reads what it writes", () => {
        expect(decodeCard(encodeCard(card))).toEqual(card);
    });

    test("an empty card has no parameters", () => {
        expect(encodeCard(emptyCard)).toBe("");
    });

    test("the last non-empty value of a card parameter wins", () => {
        expect(decodeCard("name=First&name=Second&name=").name).toEqual(O.some("Second"));
    });

    test("images", () => {
        expect(parseImage("snappy:0001.jpeg")).toEqual(O.some({ kind: "snappy", id: "0001.jpeg" }));
        expect(parseImage("snappy:")).toEqual(O.none);
        expect(parseImage("http://example.com/a.jpg")).toEqual(
            O.some({ kind: "url", url: "http://example.com/a.jpg" }),
        );
        expect(parseImage("httpfoo")).toEqual(O.none);
        expect(parseImage("javascript:alert(1)")).toEqual(O.none);
    });
});

describe("packed links", () => {
    const card: Card = {
        ...emptyCard,
        name: O.some("Zoë Ångström 🙂"),
        job: O.some("Engineer & Co = 100% +1"),
        avatar: O.some({ kind: "snappy", id: "1023" }),
        entries: [
            ...Array.from({ length: 10 }, (_, i) => platformEntry("github", `account-number-${i}`)),
            freeEntry("cake", "12 March"),
        ],
    };
    const roundTrip = async (params: string) =>
        pipe(await expandParams(await packParams(params)), R.map(decodeCard));

    test("reads what it writes: the same card, also with non-ASCII and URL characters", async () => {
        expect(await roundTrip(encodeCard(card))).toEqual(R.ok(card));
    });

    test("keeps the order of the entries and entries that occur more than once", async () => {
        const params = "mail=a%40b.de&phone=1&mail=c%40d.de&name=Ada";
        expect(await expandParams(await packParams(params))).toEqual(
            R.ok("mail=a%40b.de&phone=1&mail=c%40d.de&name=Ada"),
        );
    });

    test("packs the look: theme, background color and text color", async () => {
        const params = "theme=60.30.90.55.30&background=color:200.40.45&text=330.60.70";
        expect(await roundTrip(params)).toEqual(R.ok(decodeCard(params)));
        expect(O.isSome(decodeCard(params).textColor)).toBe(true);
    });

    test("a small link that would unpack into far more than any card is refused", async () => {
        // Built by hand, as packing refuses this: version 1, deflated (2), 200 000 zero bytes
        const zeros = new Blob([new Uint8Array(200_000)])
            .stream()
            .pipeThrough(new CompressionStream("deflate-raw"));
        const deflated = new Uint8Array(await new Response(zeros).arrayBuffer());
        const hex = Array.from([2, ...deflated], (b) => b.toString(16).padStart(2, "0")).join("");
        const bomb = `1${BigInt(`0x${hex}`).toString(10)}`;

        expect(bomb.length).toBeLessThan(2000);
        expect(await expandParams(bomb)).toEqual(R.err({ type: "InvalidData" }));
    });

    test("a card too large to unpack again is not packed: its QR code is too long", async () => {
        await expect(packParams(`name=${"a".repeat(70_000)}`)).rejects.toBeInstanceOf(RangeError);
    });

    test("a packed link longer than any QR code holds is refused", async () => {
        expect(await expandParams(`1${"1".repeat(7090)}`)).toEqual(R.err({ type: "InvalidData" }));
    });

    test("an unknown name stays one name, whatever it holds", async () => {
        const params = "name=Ada&unknown%26mail=attacker%40example.com";
        expect(await roundTrip(params)).toEqual(R.ok(decodeCard(params)));
        expect(decodeCard(params).entries).toEqual([]);
    });

    test("keeps unknown parameters and free lines", async () => {
        expect(await expandParams(await packParams("x-bike=Tour&foo=bar"))).toEqual(
            R.ok("x-bike=Tour&foo=bar"),
        );
    });

    test("short cards stay raw, long ones are deflated; both read back", async () => {
        expect(await roundTrip("name=Ada")).toEqual(R.ok(decodeCard("name=Ada")));
        expect(await roundTrip(encodeCard(card))).toEqual(R.ok(card));
    });

    test("is digits only, starting with the format version", async () => {
        expect(await packParams(encodeCard(card))).toMatch(/^1\d+$/);
    });

    test("passes plain parameters through unchanged", async () => {
        expect(await expandParams("name=Ada")).toEqual(R.ok("name=Ada"));
    });

    test("rejects unknown versions", async () => {
        expect(await expandParams("9123")).toEqual(R.err({ type: "UnknownVersion", version: "9" }));
    });

    test.each(["1", "10", "1999999999999", "13", "1256"])(
        "rejects broken data: %s",
        async (params) => {
            expect(await expandParams(params)).toEqual(R.err({ type: "InvalidData" }));
        },
    );

    test("an entry with a code it does not know is skipped, the rest is read", async () => {
        // raw (1), code 200 with "x", then name (1) "Ada"
        const bytes = [1, 200, 1, 120, 1, 3, 65, 100, 97];
        const digits = BigInt(`0x${bytes.map((b) => b.toString(16).padStart(2, "0")).join("")}`);
        expect(await expandParams(`1${digits}`)).toEqual(R.ok("name=Ada"));
    });

    test("ignores the old lz format", async () => {
        expect(await expandParams("data=N4IgdghgtgpiBcIBiBXAdgUwI4")).toEqual(
            R.ok("data=N4IgdghgtgpiBcIBiBXAdgUwI4"),
        );
    });

    test("packedLink packs a card link and leaves others alone", async () => {
        const link = await packedLink("https://example.com/cards/#name=Ada&mail=a%40b.de");
        expect(link).toMatch(/^https:\/\/example\.com\/cards\/#1\d+$/);
        expect(await packedLink(link)).toBe(link);
        expect(await packedLink("https://example.com/cards/")).toBe("https://example.com/cards/");
        // A query string is never a card, so there is nothing to pack
        expect(await packedLink("https://example.com/?name=Ada")).toBe("https://example.com/");
    });
});

describe("vCard", () => {
    test("folds long lines at 75 octets", () => {
        const folded = foldLine(`PHOTO;ENCODING=b;TYPE=JPEG:${"A".repeat(200)}`);
        const lines = folded.split("\r\n");

        expect(lines.length).toBeGreaterThan(1);
        expect(lines.every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);
        expect(lines.slice(1).every((line) => line.startsWith(" "))).toBe(true);
        expect(lines.map((line, i) => (i === 0 ? line : line.slice(1))).join("")).toBe(
            `PHOTO;ENCODING=b;TYPE=JPEG:${"A".repeat(200)}`,
        );
    });

    test("never splits a multi-byte character", () => {
        const line = `FN:${"ä".repeat(60)}`;
        const parts = foldLine(line)
            .split("\r\n")
            .map((part, i) => (i === 0 ? part : part.slice(1)));

        expect(parts.join("")).toBe(line);
        expect(parts.every((part) => new TextEncoder().encode(part).length <= 75)).toBe(true);
    });

    test("adds the photo", () => {
        const vCard = toVCard(emptyCard, O.some({ type: "jpeg", base64: "QUJD" }));

        expect(vCard).toContain("\r\nPHOTO;ENCODING=b;TYPE=JPEG:QUJD\r\n");
    });

    // Every platform reaches the address book (#37, the tests of #98): contacts as
    // their own properties, profiles as X-SOCIALPROFILE with the platform and its link
    const lineFor = (key: (typeof platformKeys)[number]) =>
        toVCard({ ...emptyCard, entries: [platformEntry(key, "someone")] })
            .split("\r\n")
            .filter((line) => /^(TEL|EMAIL|URL|X-SOCIALPROFILE)[;:]/.test(line));

    test.each(platformKeys.filter((key) => platforms[key].kind === "profile"))(
        "%s becomes a social profile with its link",
        (key) => {
            expect(lineFor(key)).toEqual([
                `X-SOCIALPROFILE;TYPE=${key.toLowerCase()}:${platformHref(key, "someone")}`,
            ]);
        },
    );

    test.each(platformKeys.filter((key) => platforms[key].kind !== "profile"))(
        "%s becomes exactly one contact property",
        (key) => {
            expect(lineFor(key)).toHaveLength(1);
        },
    );

    test("repeated entries become repeated properties", () => {
        const vCard = toVCard({
            ...emptyCard,
            entries: [platformEntry("phone", "1"), platformEntry("phone", "2")],
        });

        expect(pipe(vCard.match(/^TEL/gm), (m) => m?.length)).toBe(2);
    });
});
