import { describe, expect, test } from "vitest";
import { absurd, constant, flow, identity, pipe } from "./function";
import * as O from "./option";
import * as R from "./result";

const double = (n: number) => n * 2;
const increment = (n: number) => n + 1;
const isEven = (n: number) => n % 2 === 0;

describe("function", () => {
    test("pipe applies functions left to right", () => {
        expect(pipe(3, double, increment)).toBe(7);
    });

    test("pipe without functions returns the value", () => {
        expect(pipe(3)).toBe(3);
    });

    test("flow composes functions left to right", () => {
        expect(flow(double, increment)(3)).toBe(7);
    });

    test("flow passes all arguments to the first function", () => {
        expect(flow((a: number, b: number) => a + b, double)(1, 2)).toBe(6);
    });

    test("identity and constant", () => {
        expect(identity("snappy")).toBe("snappy");
        expect(constant("snappy")()).toBe("snappy");
    });

    test("absurd throws when an impossible value shows up at runtime", () => {
        expect(() => absurd("unexpected" as never)).toThrow("Unexpected value");
    });
});

describe("option", () => {
    test("fromNullable", () => {
        expect(O.fromNullable(null)).toEqual(O.none);
        expect(O.fromNullable(undefined)).toEqual(O.none);
        expect(O.fromNullable(0)).toEqual(O.some(0));
    });

    test("fromPredicate", () => {
        expect(O.fromPredicate(isEven)(2)).toEqual(O.some(2));
        expect(O.fromPredicate(isEven)(3)).toEqual(O.none);
    });

    test("map and flatMap only touch Some", () => {
        expect(pipe(O.some(2), O.map(double))).toEqual(O.some(4));
        expect(pipe(O.none, O.map(double))).toEqual(O.none);
        expect(pipe(O.some(3), O.flatMap(O.fromPredicate(isEven)))).toEqual(O.none);
        expect(pipe(O.some(4), O.flatMap(O.fromPredicate(isEven)))).toEqual(O.some(4));
    });

    test("filter", () => {
        expect(pipe(O.some(2), O.filter(isEven))).toEqual(O.some(2));
        expect(pipe(O.some(3), O.filter(isEven))).toEqual(O.none);
    });

    test("orElse only evaluates the alternative for None", () => {
        expect(
            pipe(
                O.some(1),
                O.orElse(() => O.some(2)),
            ),
        ).toEqual(O.some(1));
        expect(
            pipe(
                O.none,
                O.orElse(() => O.some(2)),
            ),
        ).toEqual(O.some(2));
    });

    test("getOrElse, match and toUndefined", () => {
        expect(pipe(O.none, O.getOrElse(constant(5)))).toBe(5);
        expect(pipe(O.some(1), O.getOrElse(constant(5)))).toBe(1);
        expect(pipe(O.some(1), O.match({ onNone: constant("none"), onSome: String }))).toBe("1");
        expect(pipe(O.none, O.match({ onNone: constant("none"), onSome: String }))).toBe("none");
        expect(O.toUndefined(O.none)).toBeUndefined();
    });

    test("compact keeps the values of all Somes in order", () => {
        expect(O.compact([O.some(1), O.none, O.some(3)])).toEqual([1, 3]);
    });
});

describe("result", () => {
    const parse = (s: string): R.Result<number, string> =>
        Number.isNaN(Number(s)) ? R.err(`not a number: ${s}`) : R.ok(Number(s));

    test("map and mapErr only touch their side", () => {
        expect(pipe(parse("2"), R.map(double))).toEqual(R.ok(4));
        expect(pipe(parse("x"), R.map(double))).toEqual(R.err("not a number: x"));
        expect(
            pipe(
                parse("x"),
                R.mapErr((e) => e.length),
            ),
        ).toEqual(R.err(15));
    });

    test("flatMap chains operations that can fail", () => {
        const positive = (n: number) => (n > 0 ? R.ok(n) : R.err("not positive"));
        expect(pipe(parse("2"), R.flatMap(positive))).toEqual(R.ok(2));
        expect(pipe(parse("-2"), R.flatMap(positive))).toEqual(R.err("not positive"));
    });

    test("match and getOrElse", () => {
        expect(pipe(parse("2"), R.match({ onErr: constant(0), onOk: double }))).toBe(4);
        expect(pipe(parse("x"), R.getOrElse(constant(0)))).toBe(0);
    });

    test("fromOption", () => {
        expect(pipe(O.some(1), R.fromOption(constant("missing")))).toEqual(R.ok(1));
        expect(pipe(O.none, R.fromOption(constant("missing")))).toEqual(R.err("missing"));
    });

    test("tryCatch captures exceptions", () => {
        expect(R.tryCatch(() => JSON.parse("1"), String)).toEqual(R.ok(1));
        expect(R.isErr(R.tryCatch(() => JSON.parse("{"), String))).toBe(true);
    });

    test("fromPromise captures rejections", async () => {
        expect(await R.fromPromise(() => Promise.resolve(1), String)).toEqual(R.ok(1));
        expect(await R.fromPromise(() => Promise.reject(new Error("no")), String)).toEqual(
            R.err("Error: no"),
        );
    });
});
