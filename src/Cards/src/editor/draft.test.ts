import { describe, expect, test } from "vitest";
import * as O from "../fp/option";
import { freeEntry, platformEntry } from "../model/card";
import { expandParams, packedLink } from "../model/compression";
import { decodeCard } from "../model/url-codec";
import {
    addEntry,
    cardLink,
    DEFAULT_THEME,
    type Draft,
    emptyDraft,
    fromCard,
    heldChoice,
    imageSource,
    linkedCard,
    moveEntry,
    moveEntryTo,
    removeEntry,
    shownSource,
    toCard,
    typeFromValue,
    typeValue,
    updateEntry,
    visibleOptions,
} from "./draft";

const phone = { kind: "platform", platform: "phone" } as const;
const mail = { kind: "platform", platform: "mail" } as const;

const withEntries = (...values: ReadonlyArray<string>): Draft =>
    values.reduce((draft, value) => {
        const added = addEntry(draft, phone);
        const last = added.entries.at(-1);

        return last ? updateEntry(added, last.id, { value }) : added;
    }, emptyDraft as Draft);

describe("imageSource", () => {
    test("tells a color, a built-in image, an own URL and none apart", () => {
        expect(imageSource("color:200.40.35", O.none)).toBe("color");
        expect(imageSource("snappy:1027", O.none)).toBe("library");
        expect(imageSource("https://example.com/a.jpg", O.none)).toBe("url");
        expect(imageSource("", O.none)).toBe("none");
    });

    test("an empty field keeps the source just chosen", () => {
        expect(imageSource("  ", O.some("url"))).toBe("url");
        expect(imageSource("", O.some("library"))).toBe("library");
    });

    test("an empty field is no color, even right after a color was chosen", () => {
        expect(imageSource("", O.some("color"))).toBe("none");
    });

    test("a filled field says itself where its image comes from", () => {
        expect(imageSource("https://example.com/a.jpg", O.some("library"))).toBe("url");
        expect(imageSource("color:200.40.35", O.some("library"))).toBe("color");
    });

    test("an own URL, once chosen, keeps whatever is in it", () => {
        expect(imageSource("snappy:1027", O.some("url"))).toBe("url");
        expect(imageSource("color:200.40.35", O.some("url"))).toBe("url");
    });
});

describe("heldChoice", () => {
    test("the choice holds for the value the picker wrote", () => {
        expect(heldChoice(O.some("url"), "color:200.40.35", O.some("color:200.40.35"))).toEqual(
            O.some("url"),
        );
    });

    test("a value from elsewhere, like an undo, drops the choice", () => {
        expect(heldChoice(O.some("url"), "color:200.40.35", O.some(""))).toEqual(O.none);
        expect(heldChoice(O.some("library"), "", O.none)).toEqual(O.none);
    });
});

describe("shownSource", () => {
    const all = ["library", "url", "color", "none"] as const;

    test("shows a source the picker offers", () => {
        expect(shownSource("color", all, true)).toBe("color");
        expect(shownSource("library", all, true)).toBe("library");
    });

    test("a color that does not read, or is not offered, stays editable as text", () => {
        expect(shownSource("color", all, false)).toBe("url");
        expect(shownSource("color", ["library", "url", "none"], true)).toBe("url");
    });
});

describe("toCard", () => {
    test("an empty draft is an empty card without theme", () => {
        expect(toCard(emptyDraft)).toEqual(decodeCard(""));
    });

    test("a background color goes from the link into the form and back", () => {
        const card = decodeCard("background=color:200.40.35");
        const draft = fromCard(card);

        expect(draft.background).toBe("color:200.40.35");
        expect(toCard(draft)).toEqual(card);
    });

    test("trims fields and leaves out empty ones", () => {
        const card = toCard({ ...emptyDraft, name: "  Max  ", job: "   " });

        expect(card.name).toEqual(O.some("Max"));
        expect(card.job).toEqual(O.none);
    });

    test("leaves out entries without value and empty display texts", () => {
        const draft = updateEntry(withEntries("+49 1", "", "+49 3"), 0, { label: " " });

        expect(toCard(draft).entries).toEqual([
            platformEntry("phone", "+49 1"),
            platformEntry("phone", "+49 3"),
        ]);
    });

    test("keeps a theme only when it differs from the default", () => {
        expect(toCard({ ...emptyDraft, theme: DEFAULT_THEME }).theme).toEqual(O.none);
        const theme = { ...DEFAULT_THEME, hue: 60 };
        expect(toCard({ ...emptyDraft, theme }).theme).toEqual(O.some(theme));
    });

    test("reads images and the number of visible entries like the link does", () => {
        const card = toCard({
            ...emptyDraft,
            avatar: "snappy:0001",
            background: "no image",
            maxDetails: "3",
        });

        expect(card.avatar).toEqual(O.some({ kind: "snappy", id: "0001" }));
        expect(card.background).toEqual(O.none);
        expect(card.maxDetails).toEqual(O.some(3));
    });
});

describe("fromCard", () => {
    test("gives back the same card", () => {
        const card = decodeCard(
            "name=Max&job=Dev&sub=hi&avatar=snappy:0001&background=https://example.com/a.jpg" +
                "&cfgMaxDetails=2&theme=60.30.90.55.30&text=330.60.70&phone=%2B49%201|Office&x-cake=12 March",
        );

        expect(toCard(fromCard(card))).toEqual(card);
    });

    test("uses the default theme for a card without one", () => {
        expect(fromCard(decodeCard("")).theme).toEqual(DEFAULT_THEME);
    });
});

describe("entries", () => {
    test("new entries get their own ids", () => {
        const draft = addEntry(addEntry(emptyDraft, phone), mail);

        expect(draft.entries.map((e) => e.id)).toEqual([0, 1]);
        expect(addEntry(removeEntry(draft, 0), phone).entries.map((e) => e.id)).toEqual([1, 2]);
    });

    test("updates only the given entry", () => {
        const draft = updateEntry(withEntries("a", "b"), 1, { type: mail, label: "Work" });

        expect(draft.entries).toEqual([
            { id: 0, type: phone, value: "a", label: "" },
            { id: 1, type: mail, value: "b", label: "Work" },
        ]);
    });

    test("moves entries up and down, but not past the ends", () => {
        const draft = withEntries("a", "b", "c");
        const values = (d: Draft) => d.entries.map((e) => e.value);

        expect(values(moveEntry(draft, 2, -1))).toEqual(["a", "c", "b"]);
        expect(values(moveEntry(draft, 0, 1))).toEqual(["b", "a", "c"]);
        expect(moveEntry(draft, 0, -1)).toBe(draft);
        expect(moveEntry(draft, 2, 1)).toBe(draft);
        expect(moveEntry(draft, 9, 1)).toBe(draft);
        expect(values(moveEntryTo(draft, 0, 2))).toEqual(["b", "c", "a"]);
        expect(values(moveEntryTo(draft, 2, 0))).toEqual(["c", "a", "b"]);
        expect(moveEntryTo(draft, 1, 1)).toBe(draft);
        expect(moveEntryTo(draft, 1, 3)).toBe(draft);
    });
});

describe("typeValue and typeFromValue", () => {
    test("round-trip platforms and free fields", () => {
        for (const type of [phone, { kind: "free", icon: "cake" } as const]) {
            expect(typeFromValue(typeValue(type))).toEqual(O.some(type));
        }
    });

    test("reject unknown values", () => {
        expect(typeFromValue("x-unknown")).toEqual(O.none);
        expect(typeFromValue("x-")).toEqual(O.none);
        expect(typeFromValue("nope")).toEqual(O.none);
    });
});

describe("cardLink", () => {
    const card = toCard({
        ...emptyDraft,
        name: "Max Mustermann",
        entries: [{ id: 0, type: { kind: "free", icon: "cake" }, value: "12 March", label: "" }],
    });

    test("puts readable parameters into the fragment", () => {
        expect(cardLink("https://snappy.cards/", card)).toBe(
            "https://snappy.cards/#name=Max%20Mustermann&x-cake=12%20March",
        );
    });

    test("its packed form for the QR code expands to the same card", async () => {
        const link = await packedLink(cardLink("https://snappy.cards/", card));
        const hash = link.slice(link.indexOf("#") + 1);

        expect(hash).toMatch(/^1\d+$/);
        const expanded = await expandParams(hash);
        expect(expanded._tag === "Ok" && decodeCard(expanded.value)).toEqual(card);
        expect(card.entries).toEqual([freeEntry("cake", "12 March")]);
    });
});

describe("visibleOptions", () => {
    const values = (count: number, current = "") =>
        visibleOptions(count, current).map((o) => o.value);

    test("offers all, the first few and none", () => {
        expect(values(4)).toEqual(["", "1", "2", "3", "0"]);
        expect(visibleOptions(2, "")[1]).toEqual({ value: "1", label: "The first 1" });
    });

    test("offers only all and none for one entry or none", () => {
        expect(values(1)).toEqual(["", "0"]);
        expect(values(0)).toEqual(["", "0"]);
    });

    test("keeps a value from the link that is larger than the entries", () => {
        expect(values(2, "5")).toEqual(["", "1", "5", "0"]);
        expect(values(2, "1")).toEqual(["", "1", "0"]);
        expect(values(2, "nonsense")).toEqual(["", "1", "0"]);
    });
});

describe("avatar shape", () => {
    test("round, the default, needs no parameter", () => {
        expect(toCard({ ...emptyDraft, shape: "round" }).shape).toEqual(O.none);
    });

    test("other shapes go into the card", () => {
        expect(toCard({ ...emptyDraft, shape: "portrait" }).shape).toEqual(O.some("portrait"));
    });

    test("a card without shape opens as round", () => {
        expect(fromCard(toCard(emptyDraft)).shape).toBe("round");
    });
});

describe("linkedCard", () => {
    test("shows a value as its link reads it: a pipe starts the display text", () => {
        const draft = addEntry(emptyDraft, { kind: "free", icon: "cake" });
        const [entry] = draft.entries;
        const card = linkedCard(entry ? updateEntry(draft, entry.id, { value: "A|B" }) : draft);

        expect(card.entries).toEqual([freeEntry("cake", "A", O.some("B"))]);
    });
});
