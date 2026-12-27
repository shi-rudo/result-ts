import type { Err, Ok, Result } from './result';
import type { AnyResult, ErrOnlyResult, ErrValueOf } from './resultMembers';
import { InvalidResultStateError, MatchHandlerNotResultError, MatchOnOkError, MatchTagMissingHandlerError } from '../errors';
import { isResult } from './isResult';
import { discardRejection } from '../discardRejection';

export type Ctor<T> = abstract new (...args: any[]) => T;
export type TypeGuard<E, A extends E> = (error: E) => error is A;
type TaggedBy<K extends PropertyKey, V extends PropertyKey> = { readonly [P in K]: V };
type Awaitable<T> = T | PromiseLike<T>;
type TagValue<E, K extends keyof E> = Extract<E[K], PropertyKey>;
type IsAny<T> = 0 extends 1 & T ? true : false;
type IsUnion<T, Member = T> = T extends unknown ? ([Member] extends [T] ? false : true) : never;
// `{}` satisfies a record over `string`, `number` or a template literal, but
// not a record that requires one literal key.
type IsBroadKey<V extends PropertyKey> = V extends unknown ? ({} extends Record<V, 1> ? true : false) : never;
type IsSingleLiteral<V extends PropertyKey> = true extends IsBroadKey<V> | IsUnion<V> ? false : true;

/** The members of `E` that can carry the tag `V` under `K`, narrowed to that tag. */
type TaggedMember<E, K extends PropertyKey, V extends PropertyKey> = E extends unknown
    ? K extends keyof E
        ? [E[K] & V] extends [never]
            ? never
            : E extends TaggedBy<K, V>
              ? E
              : E & { readonly [P in K]: E[K] & V }
        : unknown extends E
          ? TaggedBy<K, V>
          : never
    : never;

// Only a single literal proves at compile time which members the tag handles.
type WithoutTag<E, K extends PropertyKey, V extends PropertyKey> =
    [IsSingleLiteral<K>, IsSingleLiteral<V>] extends [true, true] ? Exclude<E, TaggedBy<K, V>> : E;

// A map cannot hold a handler for every value of a tag such as `string`, and a
// value that is no property key, such as an object, is no tag.
type TagHandlerMap<E, K extends keyof E> =
    IsAny<TagValue<E, K>> extends true
        ? Readonly<Record<PropertyKey, (error: any) => unknown>>
        : [E[K]] extends [PropertyKey]
          ? true extends IsBroadKey<TagValue<E, K>>
              ? never
              : { readonly [V in TagValue<E, K>]: (error: TaggedMember<E, K, V>) => unknown }
          : never;
type TagHandlerReturn<Handlers> = {
    [K in keyof Handlers]: Handlers[K] extends (...args: any[]) => infer R ? R : never;
}[keyof Handlers];

const matchesTag = <K extends PropertyKey, V extends PropertyKey>(value: unknown, key: K, tag: V): boolean => {
    return value !== null && typeof value === 'object' && (value as Record<PropertyKey, unknown>)[key] === tag;
};

/**
 * Calls the handler for the tag that the error holds under `key`. The call
 * compiles only on a Result that cannot be an `Ok`, and with one handler per tag.
 */
export function matchTag<
    E extends Record<K, PropertyKey>,
    K extends keyof E & PropertyKey,
    Handlers extends TagHandlerMap<E, K>,
>(
    result: Err<any, E> | Ok<never, E>,
    key: K,
    handlers: Handlers
): TagHandlerReturn<Handlers>;
// A union of several Err types has no single `E` to infer, so this overload reads
// every member. A caller that is generic over the Result needs the first one.
export function matchTag<
    R extends ErrOnlyResult,
    K extends keyof ErrValueOf<R> & PropertyKey,
    Handlers extends TagHandlerMap<ErrValueOf<R>, K>,
>(
    result: R,
    key: K,
    handlers: Handlers
): TagHandlerReturn<Handlers>;
export function matchTag(result: AnyResult, key: PropertyKey, handlers: Readonly<Record<PropertyKey, unknown>>): unknown {
    if (result.isOk()) throw new MatchOnOkError('matchTag');

    if (result.isErr()) {
        const error = result.error;
        const tag = error[key];
        // Own-property lookup only: inherited members like Object.prototype.toString
        // must never be picked up as handlers.
        const handler = Object.hasOwn(handlers, tag) ? handlers[tag] : undefined;

        if (typeof handler !== 'function') throw new MatchTagMissingHandlerError(tag);

        return handler(error);
    }

    throw new InvalidResultStateError('matchTag');
}

/**
 * Matcher for Err values (returns an arbitrary return type, e.g. string messages).
 *
 * - `.when(Ctor, handler)` matches via `instanceof`
 * - `.whenGuard(guard, handler)` matches via Type-Guard
 * - `.run()` is only allowed if all error cases have been handled (`E` has been reduced to `never`).
 *   The reduction is structural: two error classes of the same shape count as one case, so each
 *   class needs a distinguishing member, for example a literal `readonly code`.
 */
export class ErrorMatchBuilder<E, R> {
    readonly #error: unknown;
    readonly #matched: boolean;
    readonly #value: unknown;

    constructor(error: unknown, matched = false, value?: unknown) {
        this.#error = error;
        this.#matched = matched;
        this.#value = value;
        Object.freeze(this);
    }

    when<A extends E, R1>(
        ctor: Ctor<A>,
        handler: (error: A) => R1
    ): ErrorMatchBuilder<Exclude<E, A>, R | R1> {
        if (this.#matched) return this as unknown as ErrorMatchBuilder<Exclude<E, A>, R | R1>;

        if (this.#error instanceof ctor) {
            return new ErrorMatchBuilder(this.#error, true, handler(this.#error as A)) as unknown as ErrorMatchBuilder<
                Exclude<E, A>,
                R | R1
            >;
        }

        return this as unknown as ErrorMatchBuilder<Exclude<E, A>, R | R1>;
    }

    whenGuard<A extends E, R1>(
        guard: TypeGuard<E, A>,
        handler: (error: A) => R1
    ): ErrorMatchBuilder<Exclude<E, A>, R | R1> {
        if (this.#matched) return this as unknown as ErrorMatchBuilder<Exclude<E, A>, R | R1>;

        const error = this.#error as E;
        if (guard(error)) {
            return new ErrorMatchBuilder(this.#error, true, handler(error)) as unknown as ErrorMatchBuilder<Exclude<E, A>, R | R1>;
        }

        return this as unknown as ErrorMatchBuilder<Exclude<E, A>, R | R1>;
    }

    whenTag<K extends PropertyKey, V extends PropertyKey, R1>(
        key: K,
        tag: V,
        handler: (error: TaggedMember<E, K, V>) => R1
    ): ErrorMatchBuilder<WithoutTag<E, K, V>, R | R1> {
        if (this.#matched) return this as unknown as ErrorMatchBuilder<WithoutTag<E, K, V>, R | R1>;

        if (matchesTag(this.#error, key, tag)) {
            return new ErrorMatchBuilder(this.#error, true, handler(this.#error as TaggedMember<E, K, V>)) as unknown as ErrorMatchBuilder<
                WithoutTag<E, K, V>,
                R | R1
            >;
        }

        return this as unknown as ErrorMatchBuilder<WithoutTag<E, K, V>, R | R1>;
    }

    otherwise<R2>(handler: (error: E) => R2): R | R2 {
        if (this.#matched) return this.#value as R;
        return handler(this.#error as E);
    }

    run(this: ErrorMatchBuilder<never, R>): R {
        if (this.#matched) return this.#value as R;
        throw this.#error;
    }
}

export class AsyncErrorMatchBuilder<E, R> {
    readonly #error: unknown;
    readonly #matched: boolean;
    readonly #handler: (() => Awaitable<unknown>) | undefined;
    // Lazily created on first run()/otherwise() so abandoned chains never
    // start the handler (and thus can never leak an unhandled rejection).
    #memo: Promise<unknown> | undefined;

    constructor(error: unknown, matched = false, handler?: () => Awaitable<unknown>) {
        this.#error = error;
        this.#matched = matched;
        this.#handler = handler;
        Object.freeze(this);
    }

    when<A extends E, R1>(
        ctor: Ctor<A>,
        handler: (error: A) => Awaitable<R1>
    ): AsyncErrorMatchBuilder<Exclude<E, A>, R | R1> {
        if (this.#matched) return this as unknown as AsyncErrorMatchBuilder<Exclude<E, A>, R | R1>;

        if (this.#error instanceof ctor) {
            const run = (): Awaitable<R1> => handler(this.#error as A);
            return new AsyncErrorMatchBuilder(this.#error, true, run) as unknown as AsyncErrorMatchBuilder<Exclude<E, A>, R | R1>;
        }

        return this as unknown as AsyncErrorMatchBuilder<Exclude<E, A>, R | R1>;
    }

    whenGuard<A extends E, R1>(
        guard: TypeGuard<E, A>,
        handler: (error: A) => Awaitable<R1>
    ): AsyncErrorMatchBuilder<Exclude<E, A>, R | R1> {
        if (this.#matched) return this as unknown as AsyncErrorMatchBuilder<Exclude<E, A>, R | R1>;

        const error = this.#error as E;
        if (guard(error)) {
            const run = (): Awaitable<R1> => handler(error);
            return new AsyncErrorMatchBuilder(this.#error, true, run) as unknown as AsyncErrorMatchBuilder<Exclude<E, A>, R | R1>;
        }

        return this as unknown as AsyncErrorMatchBuilder<Exclude<E, A>, R | R1>;
    }

    whenTag<K extends PropertyKey, V extends PropertyKey, R1>(
        key: K,
        tag: V,
        handler: (error: TaggedMember<E, K, V>) => Awaitable<R1>
    ): AsyncErrorMatchBuilder<WithoutTag<E, K, V>, R | R1> {
        if (this.#matched) return this as unknown as AsyncErrorMatchBuilder<WithoutTag<E, K, V>, R | R1>;

        if (matchesTag(this.#error, key, tag)) {
            const run = (): Awaitable<R1> => handler(this.#error as TaggedMember<E, K, V>);
            return new AsyncErrorMatchBuilder(this.#error, true, run) as unknown as AsyncErrorMatchBuilder<WithoutTag<E, K, V>, R | R1>;
        }

        return this as unknown as AsyncErrorMatchBuilder<WithoutTag<E, K, V>, R | R1>;
    }

    async otherwise<R2>(handler: (error: E) => Awaitable<R2>): Promise<R | R2> {
        if (this.#matched) return await this.#invoke() as R;
        return await handler(this.#error as E);
    }

    async run(this: AsyncErrorMatchBuilder<never, R>): Promise<R> {
        if (this.#matched) return await this.#invoke() as R;
        throw this.#error;
    }

    #invoke(): Promise<unknown> {
        // Private fields stay writable on frozen instances, so the memo works.
        this.#memo ??= Promise.resolve().then(this.#handler);
        return this.#memo;
    }
}

type OkOfResult<R> = R extends Result<infer T, any> ? T : never;
type ErrOfResult<R> = R extends Result<any, infer E> ? E : never;

const expectResultReturn = (value: unknown, handlerName: string): Result<any, any> => {
    if (isResult(value)) return value;
    discardRejection(value);
    throw new MatchHandlerNotResultError(handlerName, value);
};

/**
 * Matcher for `Result` Errors, which returns a `Result` again.
 *
 * Handlers must return a `Result`.
 * Wrap recovered values with `ok(...)` and mapped errors with `err(...)`.
 */
export class ErrorToResultMatchBuilder<T, E, OutT, OutE> {
    readonly #error: unknown;
    readonly #resolved: Result<any, any> | undefined;

    private constructor(error: unknown, resolved?: Result<any, any>) {
        this.#error = error;
        this.#resolved = resolved;
        Object.freeze(this);
    }

    static fromResult<T, E>(result: Result<T, E>): ErrorToResultMatchBuilder<T, E, never, never> {
        if (result.isOk()) return new ErrorToResultMatchBuilder<T, E, never, never>(undefined, result);
        if (result.isErr()) return new ErrorToResultMatchBuilder<T, E, never, never>(result.error);
        throw new InvalidResultStateError('ErrorToResultMatchBuilder.fromResult');
    }

    when<A extends E, R1 extends Result<any, any>>(
        ctor: Ctor<A>,
        handler: (error: A) => R1
    ): ErrorToResultMatchBuilder<T, Exclude<E, A>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>> {
        if (this.#resolved) {
            return this as unknown as ErrorToResultMatchBuilder<T, Exclude<E, A>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>>;
        }

        if (this.#error instanceof ctor) {
            const out = handler(this.#error as A);
            const resolved = expectResultReturn(out, 'when');
            return new ErrorToResultMatchBuilder(this.#error, resolved) as unknown as ErrorToResultMatchBuilder<
                T,
                Exclude<E, A>,
                OutT | OkOfResult<R1>,
                OutE | ErrOfResult<R1>
            >;
        }

        return this as unknown as ErrorToResultMatchBuilder<T, Exclude<E, A>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>>;
    }

    whenGuard<A extends E, R1 extends Result<any, any>>(
        guard: TypeGuard<E, A>,
        handler: (error: A) => R1
    ): ErrorToResultMatchBuilder<T, Exclude<E, A>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>> {
        if (this.#resolved) return this as unknown as ErrorToResultMatchBuilder<T, Exclude<E, A>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>>;

        const error = this.#error as E;
        if (guard(error)) {
            const out = handler(error);
            const resolved = expectResultReturn(out, 'whenGuard');
            return new ErrorToResultMatchBuilder(this.#error, resolved) as unknown as ErrorToResultMatchBuilder<
                T,
                Exclude<E, A>,
                OutT | OkOfResult<R1>,
                OutE | ErrOfResult<R1>
            >;
        }

        return this as unknown as ErrorToResultMatchBuilder<T, Exclude<E, A>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>>;
    }

    whenTag<K extends PropertyKey, V extends PropertyKey, R1 extends Result<any, any>>(
        key: K,
        tag: V,
        handler: (error: TaggedMember<E, K, V>) => R1
    ): ErrorToResultMatchBuilder<T, WithoutTag<E, K, V>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>> {
        if (this.#resolved) return this as unknown as ErrorToResultMatchBuilder<T, WithoutTag<E, K, V>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>>;

        if (matchesTag(this.#error, key, tag)) {
            const out = handler(this.#error as TaggedMember<E, K, V>);
            const resolved = expectResultReturn(out, 'whenTag');
            return new ErrorToResultMatchBuilder(this.#error, resolved) as unknown as ErrorToResultMatchBuilder<
                T,
                WithoutTag<E, K, V>,
                OutT | OkOfResult<R1>,
                OutE | ErrOfResult<R1>
            >;
        }

        return this as unknown as ErrorToResultMatchBuilder<T, WithoutTag<E, K, V>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>>;
    }

    otherwise<R2 extends Result<any, any>>(handler: (error: E) => R2): Result<T | OutT | OkOfResult<R2>, OutE | ErrOfResult<R2>> {
        if (this.#resolved) return this.#resolved as Result<T | OutT | OkOfResult<R2>, OutE | ErrOfResult<R2>>;

        const out = handler(this.#error as E);
        return expectResultReturn(out, 'otherwise') as Result<
            T | OutT | OkOfResult<R2>,
            OutE | ErrOfResult<R2>
        >;
    }

    run(this: ErrorToResultMatchBuilder<T, never, OutT, OutE>): Result<T | OutT, OutE> {
        if (this.#resolved) return this.#resolved as Result<T | OutT, OutE>;
        throw this.#error;
    }
}

export class AsyncErrorToResultMatchBuilder<T, E, OutT, OutE> {
    readonly #error: unknown;
    readonly #resolve: (() => Awaitable<Result<any, any>>) | undefined;
    // Lazily created on first run()/otherwise() so abandoned chains never
    // start the handler (and thus can never leak an unhandled rejection).
    #memo: Promise<Result<any, any>> | undefined;

    private constructor(error: unknown, resolve?: () => Awaitable<Result<any, any>>) {
        this.#error = error;
        this.#resolve = resolve;
        Object.freeze(this);
    }

    static fromResult<T, E>(result: Result<T, E>): AsyncErrorToResultMatchBuilder<T, E, never, never> {
        if (result.isOk()) return new AsyncErrorToResultMatchBuilder<T, E, never, never>(undefined, () => result);
        if (result.isErr()) return new AsyncErrorToResultMatchBuilder<T, E, never, never>(result.error);
        throw new InvalidResultStateError('AsyncErrorToResultMatchBuilder.fromResult');
    }

    when<A extends E, R1 extends Result<any, any>>(
        ctor: Ctor<A>,
        handler: (error: A) => Awaitable<R1>
    ): AsyncErrorToResultMatchBuilder<T, Exclude<E, A>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>> {
        if (this.#resolve) return this as unknown as AsyncErrorToResultMatchBuilder<T, Exclude<E, A>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>>;

        if (this.#error instanceof ctor) {
            const resolve = async (): Promise<Result<any, any>> => expectResultReturn(await handler(this.#error as A), 'when');
            return new AsyncErrorToResultMatchBuilder(this.#error, resolve) as unknown as AsyncErrorToResultMatchBuilder<
                T,
                Exclude<E, A>,
                OutT | OkOfResult<R1>,
                OutE | ErrOfResult<R1>
            >;
        }

        return this as unknown as AsyncErrorToResultMatchBuilder<T, Exclude<E, A>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>>;
    }

    whenGuard<A extends E, R1 extends Result<any, any>>(
        guard: TypeGuard<E, A>,
        handler: (error: A) => Awaitable<R1>
    ): AsyncErrorToResultMatchBuilder<T, Exclude<E, A>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>> {
        if (this.#resolve) return this as unknown as AsyncErrorToResultMatchBuilder<T, Exclude<E, A>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>>;

        const error = this.#error as E;
        if (guard(error)) {
            const resolve = async (): Promise<Result<any, any>> => expectResultReturn(await handler(error), 'whenGuard');
            return new AsyncErrorToResultMatchBuilder(this.#error, resolve) as unknown as AsyncErrorToResultMatchBuilder<
                T,
                Exclude<E, A>,
                OutT | OkOfResult<R1>,
                OutE | ErrOfResult<R1>
            >;
        }

        return this as unknown as AsyncErrorToResultMatchBuilder<T, Exclude<E, A>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>>;
    }

    whenTag<K extends PropertyKey, V extends PropertyKey, R1 extends Result<any, any>>(
        key: K,
        tag: V,
        handler: (error: TaggedMember<E, K, V>) => Awaitable<R1>
    ): AsyncErrorToResultMatchBuilder<T, WithoutTag<E, K, V>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>> {
        if (this.#resolve) return this as unknown as AsyncErrorToResultMatchBuilder<T, WithoutTag<E, K, V>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>>;

        if (matchesTag(this.#error, key, tag)) {
            const resolve = async (): Promise<Result<any, any>> => expectResultReturn(await handler(this.#error as TaggedMember<E, K, V>), 'whenTag');
            return new AsyncErrorToResultMatchBuilder(this.#error, resolve) as unknown as AsyncErrorToResultMatchBuilder<
                T,
                WithoutTag<E, K, V>,
                OutT | OkOfResult<R1>,
                OutE | ErrOfResult<R1>
            >;
        }

        return this as unknown as AsyncErrorToResultMatchBuilder<T, WithoutTag<E, K, V>, OutT | OkOfResult<R1>, OutE | ErrOfResult<R1>>;
    }

    async otherwise<R2 extends Result<any, any>>(
        handler: (error: E) => Awaitable<R2>
    ): Promise<Result<T | OutT | OkOfResult<R2>, OutE | ErrOfResult<R2>>> {
        if (this.#resolve) return await this.#invoke() as Result<T | OutT | OkOfResult<R2>, OutE | ErrOfResult<R2>>;

        const out = await handler(this.#error as E);
        return expectResultReturn(out, 'otherwise') as Result<T | OutT | OkOfResult<R2>, OutE | ErrOfResult<R2>>;
    }

    async run(this: AsyncErrorToResultMatchBuilder<T, never, OutT, OutE>): Promise<Result<T | OutT, OutE>> {
        if (this.#resolve) return await this.#invoke() as Result<T | OutT, OutE>;
        throw this.#error;
    }

    #invoke(): Promise<Result<any, any>> {
        // Private fields stay writable on frozen instances, so the memo works.
        this.#memo ??= Promise.resolve().then(this.#resolve);
        return this.#memo;
    }
}
