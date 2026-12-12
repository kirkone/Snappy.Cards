/**
 * An optional value: `Some` holds a value, `None` holds nothing.
 * Used instead of `null` / `undefined` so that absence has to be handled explicitly.
 */

export type None = Readonly<{ _tag: "None" }>;
export type Some<A> = Readonly<{ _tag: "Some"; value: A }>;
export type Option<A> = None | Some<A>;

export const none: Option<never> = { _tag: "None" };

export const some = <A>(value: A): Option<A> => ({ _tag: "Some", value });

export const isSome = <A>(option: Option<A>): option is Some<A> => option._tag === "Some";

export const isNone = <A>(option: Option<A>): option is None => option._tag === "None";

export const fromNullable = <A>(value: A | null | undefined): Option<A> =>
    value === null || value === undefined ? none : some(value);

export function fromPredicate<A, B extends A>(refinement: (a: A) => a is B): (a: A) => Option<B>;
export function fromPredicate<A>(predicate: (a: A) => boolean): (a: A) => Option<A>;
export function fromPredicate<A>(predicate: (a: A) => boolean): (a: A) => Option<A> {
    return (a) => (predicate(a) ? some(a) : none);
}

export const map =
    <A, B>(f: (a: A) => B) =>
    (option: Option<A>): Option<B> =>
        isSome(option) ? some(f(option.value)) : none;

export const flatMap =
    <A, B>(f: (a: A) => Option<B>) =>
    (option: Option<A>): Option<B> =>
        isSome(option) ? f(option.value) : none;

export function filter<A, B extends A>(
    refinement: (a: A) => a is B,
): (option: Option<A>) => Option<B>;
export function filter<A>(predicate: (a: A) => boolean): (option: Option<A>) => Option<A>;
export function filter<A>(predicate: (a: A) => boolean): (option: Option<A>) => Option<A> {
    return (option) => (isSome(option) && predicate(option.value) ? option : none);
}

/** Returns the first option if it is `Some`, otherwise the lazily computed alternative. */
export const orElse =
    <A>(alternative: () => Option<A>) =>
    (option: Option<A>): Option<A> =>
        isSome(option) ? option : alternative();

export const getOrElse =
    <A>(onNone: () => A) =>
    (option: Option<A>): A =>
        isSome(option) ? option.value : onNone();

export const match =
    <A, R>(cases: Readonly<{ onNone: () => R; onSome: (a: A) => R }>) =>
    (option: Option<A>): R =>
        isSome(option) ? cases.onSome(option.value) : cases.onNone();

export const toUndefined = <A>(option: Option<A>): A | undefined =>
    isSome(option) ? option.value : undefined;

/** Keeps the values of all `Some`s, in order. */
export const compact = <A>(options: ReadonlyArray<Option<A>>): ReadonlyArray<A> =>
    options.flatMap((option) => (isSome(option) ? [option.value] : []));
