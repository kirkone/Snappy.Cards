import { describe, expect, test } from "vitest";
import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type {
    Card,
    Entry,
    Background as ModelBackground,
    ImageRef as ModelImageRef,
} from "../model/card";
import { decodeCard, encodeCard, paramsFromLocation } from "../model/url-codec";
import { toVCard } from "../model/vcard";
import {
    type Background,
    type ExpectedCard,
    type ExpectedEntry,
    type ImageRef,
    urlContractCases,
    vCardContractCases,
} from "./url-contract.fixtures";

// Adapter between the implementation and the implementation-free contract.

const toImageRef = (image: ModelImageRef): ImageRef =>
    image.kind === "snappy" ? { snappy: image.id } : { url: image.url };

const toBackground = (background: ModelBackground): Background =>
    background.kind === "color"
        ? { color: [background.hue, background.chroma, background.lightness] }
        : toImageRef(background);

const optional = <K extends string, A>(key: K, value: O.Option<A>): Partial<Record<K, A>> =>
    pipe(value, O.match({ onNone: () => ({}), onSome: (v) => ({ [key]: v }) as Record<K, A> }));

const toExpectedEntry = ({ type, value, label }: Entry): ExpectedEntry => {
    const key = type.kind === "platform" ? type.platform : (`x-${type.icon}` as const);

    return pipe(
        label,
        O.match({
            onNone: (): ExpectedEntry => [key, value],
            onSome: (l): ExpectedEntry => [key, value, l],
        }),
    );
};

const toExpectedCard = (card: Card): ExpectedCard => ({
    ...optional("name", card.name),
    ...optional("job", card.job),
    ...optional("sub", card.sub),
    ...optional("avatar", pipe(card.avatar, O.map(toImageRef))),
    ...optional("shape", card.shape),
    ...optional("background", pipe(card.background, O.map(toBackground))),
    ...optional("maxDetails", card.maxDetails),
    ...optional(
        "theme",
        pipe(
            card.theme,
            O.map(
                ({ hue, chroma, lightness, alpha, blur }) =>
                    [hue, chroma, lightness, alpha, blur] as const,
            ),
        ),
    ),
    ...optional(
        "textColor",
        pipe(
            card.textColor,
            O.map(({ hue, chroma, lightness }) => [hue, chroma, lightness] as const),
        ),
    ),
    entries: card.entries.map(toExpectedEntry),
});

describe("URL contract: URL to card", () => {
    test.each(urlContractCases)("$description", ({ search, hash, card }) => {
        expect(
            toExpectedCard(
                decodeCard(paramsFromLocation(new URL(`https://snappy.cards/${search}${hash}`))),
            ),
        ).toEqual(card);
    });
});

describe("URL contract: a card survives writing and reading the URL", () => {
    test.each(urlContractCases)("$description", ({ search, hash }) => {
        const card = decodeCard(
            paramsFromLocation(new URL(`https://snappy.cards/${search}${hash}`)),
        );

        expect(decodeCard(encodeCard(card))).toEqual(card);
    });
});

describe("URL contract: URL to vCard", () => {
    test.each(vCardContractCases)("$description", ({ hash, vCardLines }) => {
        expect(toVCard(decodeCard(paramsFromLocation({ hash })))).toBe(
            `${vCardLines.join("\r\n")}\r\n`,
        );
    });
});
