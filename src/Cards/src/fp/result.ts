/**
 * The outcome of an operation that can fail: `Ok` holds the value, `Err` the error.
 * Used instead of throwing, so that failures are part of the type.
 */

import type { Option } from "./option";

export type Ok<A> = Readonly<{ _tag: "Ok"; value: A }>;
export type Err<E> = Readonly<{ _tag: "Err"; error: E }>;
export type Result<A, E> = Ok<A> | Err<E>;

export const ok = <A>(value: A): Result<A, never> => ({ _tag: "Ok", value });

export const err = <E>(error: E): Result<never, E> => ({ _tag: "Err", error });

export const isOk = <A, E>(result: Result<A, E>): result is Ok<A> => result._tag === "Ok";

export const isErr = <A, E>(result: Result<A, E>): result is Err<E> => result._tag === "Err";

export const map =
    <A, B>(f: (a: A) => B) =>
    <E>(result: Result<A, E>): Result<B, E> =>
        isOk(result) ? ok(f(result.value)) : result;

export const mapErr =
    <E, F>(f: (e: E) => F) =>
    <A>(result: Result<A, E>): Result<A, F> =>
        isErr(result) ? err(f(result.error)) : result;

export const flatMap =
    <A, B, F>(f: (a: A) => Result<B, F>) =>
    <E>(result: Result<A, E>): Result<B, E | F> =>
        isOk(result) ? f(result.value) : result;

export const getOrElse =
    <E, A>(onErr: (e: E) => A) =>
    (result: Result<A, E>): A =>
        isOk(result) ? result.value : onErr(result.error);

export const match =
    <A, E, R>(cases: Readonly<{ onErr: (e: E) => R; onOk: (a: A) => R }>) =>
    (result: Result<A, E>): R =>
        isOk(result) ? cases.onOk(result.value) : cases.onErr(result.error);

export const fromOption =
    <E>(onNone: () => E) =>
    <A>(option: Option<A>): Result<A, E> =>
        option._tag === "Some" ? ok(option.value) : err(onNone());

/** Runs a function that may throw and captures the exception as `Err`. */
export const tryCatch = <A, E>(f: () => A, onThrow: (error: unknown) => E): Result<A, E> => {
    try {
        return ok(f());
    } catch (error) {
        return err(onThrow(error));
    }
};

/** Awaits a promise that may reject and captures the rejection as `Err`. */
export const fromPromise = async <A, E>(
    f: () => Promise<A>,
    onReject: (error: unknown) => E,
): Promise<Result<A, E>> => {
    try {
        return ok(await f());
    } catch (error) {
        return err(onReject(error));
    }
};
