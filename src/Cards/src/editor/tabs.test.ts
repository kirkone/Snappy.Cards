import { describe, expect, test } from "vitest";
import { nextTab } from "./tabs";

describe("nextTab", () => {
    test("the arrow keys go to the neighbors", () => {
        expect(nextTab("images", "ArrowRight")).toBe("look");
        expect(nextTab("images", "ArrowLeft")).toBe("content");
    });

    test("the arrow keys wrap around at both ends", () => {
        expect(nextTab("link", "ArrowRight")).toBe("content");
        expect(nextTab("content", "ArrowLeft")).toBe("link");
    });

    test("Home and End go to the first and the last tab", () => {
        expect(nextTab("look", "Home")).toBe("content");
        expect(nextTab("content", "End")).toBe("link");
    });

    test("other keys leave the tab alone", () => {
        expect(nextTab("look", "Enter")).toBeUndefined();
        expect(nextTab("look", "ArrowUp")).toBeUndefined();
    });
});
