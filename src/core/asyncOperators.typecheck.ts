import {
    collectFirstOkAsync,
    filterAsync,
    flatMapAsync,
    foldAsync,
    fromPromise,
    mapAsync,
    mapErrAsync,
    orElseAsync,
    recoverElseAsync,
    Result,
    tapAsync,
    tryCatchAsync,
    tryMapAsync,
} from '../index';

type Equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends
    (<T>() => T extends B ? 1 : 2) ? true : false;

type Expect<T extends true> = T;

declare const source: Result<number, 'parse'>;
declare function parse(value: number): Result<string, 'range'>;
declare function parseLater(value: number): Promise<Result<string, 'range'>>;

const mappedSync = source.pipeAsync(mapAsync(value => value + 1));
const mappedAsync = source.pipeAsync(mapAsync(async value => value + 1));
type MapAsyncAcceptsASynchronousProjection = Expect<Equal<typeof mappedSync, Promise<Result<number, 'parse'>>>>;
type MapAsyncUnwrapsAnAsynchronousProjection = Expect<Equal<typeof mappedAsync, Promise<Result<number, 'parse'>>>>;

const errorMappedSync = source.pipeAsync(mapErrAsync(error => `${error}!` as const));
type MapErrAsyncAcceptsASynchronousProjection = Expect<Equal<typeof errorMappedSync, Promise<Result<number, 'parse!'>>>>;

const chainedSync = source.pipeAsync(flatMapAsync(parse));
const chainedAsync = source.pipeAsync(flatMapAsync(parseLater));
type FlatMapAsyncAcceptsASynchronousProjection = Expect<Equal<typeof chainedSync, Promise<Result<string, 'parse' | 'range'>>>>;
type FlatMapAsyncUnwrapsAnAsynchronousProjection = Expect<Equal<typeof chainedAsync, Promise<Result<string, 'parse' | 'range'>>>>;

const seen: number[] = [];
const tapped = source.pipeAsync(tapAsync({ ok: value => seen.push(value), err: error => console.log(error) }));
type TapAsyncAcceptsSynchronousObservers = Expect<Equal<typeof tapped, Promise<Result<number, 'parse'>>>>;

const filtered = source.pipeAsync(filterAsync(value => value > 0, () => 'parse' as const));
type FilterAsyncAcceptsASynchronousPredicateAndErrorFactory = Expect<Equal<typeof filtered, Promise<Result<number, 'parse'>>>>;

const folded = source.pipeAsync(foldAsync(value => value * 2, async () => 0));
type FoldAsyncAcceptsSynchronousAndAsynchronousHandlers = Expect<Equal<typeof folded, Promise<number>>>;

const caught = source.pipeAsync(tryCatchAsync(() => JSON.parse('{}') as unknown, () => 'json' as const));
type TryCatchAsyncAcceptsASynchronousFunction = Expect<Equal<typeof caught, Promise<Result<unknown, 'parse' | 'json'>>>>;

const triedMap = source.pipeAsync(tryMapAsync(value => value.toFixed(2), () => 'format' as const));
type TryMapAsyncAcceptsASynchronousProjection = Expect<Equal<typeof triedMap, Promise<Result<string, 'parse' | 'format'>>>>;

const fallbacks = {
    orElse: source.pipeAsync(orElseAsync(async error => (error === 'parse' ? parse(0) : parseLater(1)))),
    orElseSynchronous: source.pipeAsync(orElseAsync(() => parse(0))),
    orElseDataFirst: orElseAsync(source, () => parseLater(0)),
    recoverElse: source.pipeAsync(recoverElseAsync(async error => error)),
    recoverElseSynchronous: source.pipeAsync(recoverElseAsync(() => null)),
};
type TheAsyncFallbacksUnwrapTheirCallback = Expect<Equal<typeof fallbacks, {
    orElse: Promise<Result<number | string, 'range'>>;
    orElseSynchronous: Promise<Result<number | string, 'range'>>;
    orElseDataFirst: Promise<Result<number | string, 'range'>>;
    recoverElse: Promise<Result<number | 'parse', never>>;
    recoverElseSynchronous: Promise<Result<number | null, never>>;
}>>;

// A lazy query of a database library is often a `PromiseLike` without `catch` and `finally`.
declare class Rows implements PromiseLike<string[]> {
    where(column: string): this;
    then<A = string[], B = never>(
        onFulfilled?: ((rows: string[]) => A | PromiseLike<A>) | null,
        onRejected?: ((reason: unknown) => B | PromiseLike<B>) | null
    ): PromiseLike<A | B>;
}
declare function query(): Rows;
declare const condition: boolean;
declare function queryResult(): PromiseLike<Result<string, 'range'>>;

const thenables = {
    mapAsync: source.pipeAsync(mapAsync(query)),
    mapErrAsync: source.pipeAsync(mapErrAsync(query)),
    tryMapAsync: source.pipeAsync(tryMapAsync(query, () => 'query' as const)),
    tryCatchAsync: source.pipeAsync(tryCatchAsync(query, () => 'query' as const)),
    foldAsync: source.pipeAsync(foldAsync(query, query)),
    flatMapAsync: source.pipeAsync(flatMapAsync(queryResult)),
    orElseAsync: source.pipeAsync(orElseAsync(queryResult)),
    recoverElseAsync: source.pipeAsync(recoverElseAsync(query)),
    eitherBranch: source.pipeAsync(mapAsync(async () => (condition ? query() : 'cached' as const))),
    thunk: collectFirstOkAsync([queryResult]),
};
type AsyncCallbacksUnwrapAThenable = Expect<Equal<typeof thenables, {
    mapAsync: Promise<Result<string[], 'parse'>>;
    mapErrAsync: Promise<Result<number, string[]>>;
    tryMapAsync: Promise<Result<string[], 'parse' | 'query'>>;
    tryCatchAsync: Promise<Result<string[], 'parse' | 'query'>>;
    foldAsync: Promise<string[]>;
    flatMapAsync: Promise<Result<string, 'parse' | 'range'>>;
    orElseAsync: Promise<Result<number | string, 'range'>>;
    recoverElseAsync: Promise<Result<number | string[], never>>;
    eitherBranch: Promise<Result<string[] | 'cached', 'parse'>>;
    thunk: Promise<Result<string, unknown[]>>;
}>>;

const converted = {
    fromPromise: fromPromise(query()),
    fromPromiseMapped: Result.fromPromise(query(), () => 'query' as const),
    tryAsync: Result.tryAsync(query),
    tryAsyncMapped: Result.tryAsync(query, () => 'query' as const),
    tryAsyncSynchronous: Result.tryAsync(() => 1),
    tryAsyncEitherBranch: Result.tryAsync(() => (condition ? query() : null)),
    tryAsyncThrows: Result.tryAsync(async () => { throw new Error('boom'); }),
};
type TheConversionsUnwrapAThenable = Expect<Equal<typeof converted, {
    fromPromise: Promise<Result<string[], unknown>>;
    fromPromiseMapped: Promise<Result<string[], 'query'>>;
    tryAsync: Promise<Result<string[], unknown>>;
    tryAsyncMapped: Promise<Result<string[], 'query'>>;
    tryAsyncSynchronous: Promise<Result<number, unknown>>;
    tryAsyncEitherBranch: Promise<Result<string[] | null, unknown>>;
    tryAsyncThrows: Promise<Result<never, unknown>>;
}>>;

// @ts-expect-error a plain value is no promise, use `ok(value)`.
fromPromise(1);

export function convertLater<T>(load: () => Promise<T>): Promise<Result<T, unknown>> {
    return Result.tryAsync(load);
}

declare const failed: Result<number, Error>;
if (!failed.isErr()) throw new Error('expected Err');
const matchedThenable = failed.matchErrorAsync().when(Error, query).run();
const fallbackThenable = failed.matchErrorAsync().otherwise(query);
const recoveredThenable = failed.matchErrorToResultAsync().when(Error, queryResult).run();
type AsyncMatchersUnwrapAThenable = [
    Expect<Equal<typeof matchedThenable, Promise<string[]>>>,
    Expect<Equal<typeof fallbackThenable, Promise<string[]>>>,
    Expect<Equal<typeof recoveredThenable, Promise<Result<number | string, 'range'>>>>,
];

// A generic caller keeps its own type parameter instead of `Awaited<U>`.
export function mapLater<T, E, U>(result: Result<T, E>, project: (value: T) => U | PromiseLike<U>): Promise<Result<U, E>> {
    return result.pipeAsync(mapAsync(project));
}
