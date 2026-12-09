import { describe, expect, test, vi } from "vitest";
import * as O from "../fp/option";
import { decodeCard } from "../model/url-codec";
import { shareWith } from "./effects";

const url = "https://snappy.cards/?name=Ada";

const fakeClipboard = () => ({ writeText: vi.fn(async (_: string) => {}) });

describe("sharing", () => {
    test("opens the share sheet", async () => {
        const nav = { share: vi.fn(async () => {}), clipboard: fakeClipboard() };

        expect(await shareWith(nav)("share", url)).toBe("share");
        expect(nav.share).toHaveBeenCalledWith({ url });
        expect(nav.clipboard.writeText).not.toHaveBeenCalled();
    });

    test("copies the link when the share sheet fails to open (#82)", async () => {
        const nav = {
            share: vi.fn(async () => {
                throw new DOMException("Not allowed", "NotAllowedError");
            }),
            clipboard: fakeClipboard(),
        };

        expect(await shareWith(nav)("share", url)).toBe("clipboard");
        expect(nav.clipboard.writeText).toHaveBeenCalledWith(url);
    });

    test("closing the share sheet copies nothing", async () => {
        const nav = {
            share: vi.fn(async () => {
                throw new DOMException("Canceled", "AbortError");
            }),
            clipboard: fakeClipboard(),
        };

        await expect(shareWith(nav)("share", url)).rejects.toThrow("Canceled");
        expect(nav.clipboard.writeText).not.toHaveBeenCalled();
    });

    test("copies the link where there is no share sheet", async () => {
        const nav = { clipboard: fakeClipboard() };

        expect(await shareWith(nav)("clipboard", url)).toBe("clipboard");
        expect(nav.clipboard.writeText).toHaveBeenCalledWith(url);
    });

    test("fails when neither is available", async () => {
        await expect(
            shareWith({
                share: async () => {
                    throw new Error("broken");
                },
            })("share", url),
        ).rejects.toThrow();
    });
});

test("unknown parameters such as type=undefined do not change the card (#64)", () => {
    expect(decodeCard("name=Ada&type=undefined")).toEqual(decodeCard("name=Ada"));
    expect(decodeCard("type=undefined&name=Ada").name).toEqual(O.some("Ada"));
});
