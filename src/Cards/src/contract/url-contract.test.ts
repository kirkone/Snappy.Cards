import { describe, expect, test } from "vitest";
import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type { Card, ImageRef as ModelImageRef } from "../model/card";
import { decodeCard, encodeCard, paramsFromLocation } from "../model/url-codec";
import { toVCard } from "../model/vcard";
import {
    type ExpectedCard,
    type ImageRef,
    urlContractCases,
    vCardContractCases,
} from "./url-contract.fixtures";

// Adapter between the implementation and the implementation-free contract.

const toImageRef = (image: ModelImageRef): ImageRef =>
    image.kind === "snappy" ? { snappy: image.id } : { url: image.url };

const optional = <K extends string, A>(key: K, value: O.Option<A>): Partial<Record<K, A>> =>
    pipe(value, O.match({ onNone: () => ({}), onSome: (v) => ({ [key]: v }) as Record<K, A> }));

const toExpectedCard = (card: Card): ExpectedCard => ({
    ...optional("name", card.name),
    ...optional("job", card.job),
    ...optional("sub", card.sub),
    ...optional("avatar", pipe(card.avatar, O.map(toImageRef))),
    ...optional("background", pipe(card.background, O.map(toImageRef))),
    ...optional("maxDetails", card.maxDetails),
    entries: card.entries.map(({ platform, value }) => [platform, value] as const),
});

describe("URL contract: URL to card", () => {
    test.each(urlContractCases)("$description", ({ search, hash, card }) => {
        expect(toExpectedCard(decodeCard(paramsFromLocation({ search, hash })))).toEqual(card);
    });
});

describe("URL contract: a card survives writing and reading the URL", () => {
    test.each(urlContractCases)("$description", ({ search, hash }) => {
        const card = decodeCard(paramsFromLocation({ search, hash }));

        expect(decodeCard(encodeCard(card))).toEqual(card);
    });
});

describe("URL contract: URL to vCard", () => {
    test.each(vCardContractCases)("$description", ({ hash, vCardLines }) => {
        expect(toVCard(decodeCard(paramsFromLocation({ search: "", hash })))).toBe(
            `${vCardLines.join("\r\n")}\r\n`,
        );
    });
});
