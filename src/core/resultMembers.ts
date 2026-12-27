import type { Err, Ok, Result } from './result';

export type AnyResult = Result<any, any>;

/**
 * A Result that cannot be an `Ok`: either `.isErr()` narrowed it, or its Ok type
 * is `never`, as in the return type of `err(error)`.
 */
export type ErrOnlyResult = Err<any, any> | Ok<never, any>;

// A function that returns `err(new A())`, `err(new B())` and `ok(value)` has the
// return type `Err<never, A> | Err<never, B> | Ok<T, never>`. A signature with
// `Result<T, E>` as its input infers one candidate for `E` from that union and
// rejects the other. A signature that takes the whole input type and reads it
// with these conditions joins every member.
export type OkValueOf<R> = R extends Result<infer T, any> ? T : never;
export type ErrValueOf<R> = R extends Result<any, infer E> ? E : never;
export type OkMemberOf<R> = Extract<R, { readonly _tag: 'Ok' }>;
export type ErrMemberOf<R> = Extract<R, { readonly _tag: 'Err' }>;
