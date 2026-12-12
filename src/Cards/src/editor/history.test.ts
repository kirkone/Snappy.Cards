import { describe, expect, test } from "vitest";
import { canRedo, canUndo, MAX_STEPS, record, redo, STEP_PAUSE, start, undo } from "./history";

describe("history", () => {
    test("a new history has nothing to undo or redo", () => {
        const history = start("a");

        expect(canUndo(history)).toBe(false);
        expect(canRedo(history)).toBe(false);
        expect(undo(history)).toBe(history);
        expect(redo(history)).toBe(history);
    });

    test("undo and redo walk the steps back and forth", () => {
        const history = record(record(start("a"), "b", 1000), "c", 1000 + STEP_PAUSE);

        expect(undo(history).present).toBe("b");
        expect(undo(undo(history)).present).toBe("a");
        expect(redo(undo(undo(history))).present).toBe("b");
        expect(redo(redo(undo(undo(history)))).present).toBe("c");
    });

    test("changes in quick succession are one step", () => {
        const typed = ["A", "Al", "Ale", "Alex"].reduce(
            (history, name, i) => record(history, name, 1000 + i * 100),
            start(""),
        );

        expect(typed.present).toBe("Alex");
        expect(undo(typed).present).toBe("");
        expect(canUndo(undo(typed))).toBe(false);
    });

    test("typing on without a pause stays one step", () => {
        const step = STEP_PAUSE / 2;
        const typed = Array.from({ length: 10 }, (_, i) => "x".repeat(i + 1)).reduce(
            (history, value, i) => record(history, value, 1000 + i * step),
            start(""),
        );

        expect(undo(typed).present).toBe("");
    });

    test("a change after undo drops what could be redone", () => {
        const history = record(undo(record(start("a"), "b", 1000)), "c", 5000);

        expect(history.present).toBe("c");
        expect(canRedo(history)).toBe(false);
        expect(undo(history).present).toBe("a");
    });

    test("the same value is no step", () => {
        const history = start("a");

        expect(record(history, "a", 1000)).toBe(history);
    });

    test("only the last steps are kept", () => {
        const long = Array.from({ length: MAX_STEPS + 20 }, (_, i) => i).reduce(
            (history, n) => record(history, n + 1, (n + 1) * STEP_PAUSE * 2),
            start(0),
        );

        expect(long.past).toHaveLength(MAX_STEPS);
    });
});
