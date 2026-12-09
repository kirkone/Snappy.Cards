import * as O from "fp-ts/Option";
import * as R from "fp-ts/Record";

import { AppData, ImageDataAdt, getAppDataFromUrlParams } from "../model/app-data";
import { ExpectedCard, ImageRef, urlContractCases, vCardContractCases } from "./url-contract.fixtures";
import { afterEach, describe, expect, test, vi } from "vitest";
import { getVCardUrl, vCardFieldsFromAppData } from "../model/v-card-url";

import { getParametersFromUrl } from "../model/url-data";
import { pipe } from "fp-ts/function";

// Adapter between the current implementation and the implementation-free contract.

const appDataFromLocation = (search: string, hash: string): AppData => {
    vi.stubGlobal("document", { location: { search, hash } });

    return getAppDataFromUrlParams(getParametersFromUrl().urlParams);
};

const toImageRef = ImageDataAdt.matchStrict<ImageRef>({
    Snappy: ({ name }) => ({ snappy: name.replace(/^snappy:/, "") }),
    Url: ({ url }) => ({ url }),
});

const toExpectedCard = ({
    name,
    job,
    sub,
    avatar,
    background,
    config,
    ...details
}: AppData): ExpectedCard => ({
    ...R.compact({ name, job, sub }),
    ...R.compact({
        avatar: pipe(avatar, O.map(toImageRef)),
        background: pipe(background, O.map(toImageRef)),
    }),
    ...R.compact({ maxDetails: config.maximumDetailsVisible }),
    details: R.compact(details),
});

const vCardTextFromLocation = async (hash: string) => {
    const createObjectURL = vi.spyOn(URL, "createObjectURL");

    getVCardUrl({
        ...vCardFieldsFromAppData(appDataFromLocation("", hash)),
        avatarBase64: O.none,
    });

    const blob = createObjectURL.mock.calls[0]?.[0];

    return blob instanceof Blob ? blob.text() : undefined;
};

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe("URL contract: URL to card", () => {
    test.each(urlContractCases)("$description", ({ search, hash, card }) => {
        expect(toExpectedCard(appDataFromLocation(search, hash))).toEqual(card);
    });
});

describe("URL contract: URL to vCard", () => {
    test.each(vCardContractCases)("$description", async ({ hash, vCard }) => {
        expect(await vCardTextFromLocation(hash)).toEqual(vCard);
    });
});
