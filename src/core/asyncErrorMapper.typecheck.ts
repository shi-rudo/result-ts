import {
    collectFirstOkAsync,
    collectFirstOkParallelAsync,
    err,
    fromPromise,
    task,
    tryAsync,
    tryCatchAsync,
    tryMapAsync,
    type Result,
} from '../index';

type Equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
        ? (<T>() => T extends B ? 1 : 2) extends <T>() => T extends A ? 1 : 2 ? true : false
        : false;
type Expect<T extends true> = T;

type Mapped = { code: 'mapped' };
declare const asyncMapper: (error: unknown) => Promise<Mapped>;
declare const load: () => Promise<number>;
declare const source: Result<string, 'source'>;
declare const attempt: () => Promise<Result<number, 'attempt'>>;

const viaFromPromise = fromPromise(load(), asyncMapper);
type FromPromiseAwaitsTheMapper = Expect<Equal<typeof viaFromPromise, Promise<Result<number, Mapped>>>>;

const viaTryAsync = tryAsync(load, asyncMapper);
type TryAsyncAwaitsTheMapper = Expect<Equal<typeof viaTryAsync, Promise<Result<number, Mapped>>>>;

const viaTryCatchAsync = source.pipeAsync(tryCatchAsync(load, asyncMapper));
type TryCatchAsyncAwaitsTheMapper = Expect<Equal<typeof viaTryCatchAsync, Promise<Result<number, 'source' | Mapped>>>>;

const viaTryMapAsync = source.pipeAsync(tryMapAsync(load, asyncMapper));
type TryMapAsyncAwaitsTheMapper = Expect<Equal<typeof viaTryMapAsync, Promise<Result<number, 'source' | Mapped>>>>;

const viaTask = task(function* () {
    yield* err('yielded' as const);
    return 1 as number;
}, asyncMapper);
type TaskAwaitsTheMapper = Expect<Equal<typeof viaTask, Promise<Result<number, 'yielded' | Mapped>>>>;

const viaCollect = collectFirstOkAsync([attempt], asyncMapper);
type CollectFirstOkAsyncAwaitsTheMapper = Expect<Equal<typeof viaCollect, Promise<Result<number, Array<'attempt' | Mapped>>>>>;

const viaCollectParallel = collectFirstOkParallelAsync([attempt], asyncMapper);
type CollectFirstOkParallelAsyncAwaitsTheMapper = Expect<Equal<typeof viaCollectParallel, Promise<Result<number, Array<'attempt' | Mapped>>>>>;

// A mapper that can return a plain value or a promise gives one error type.
const viaMixed = fromPromise(load(), (cause): 'sync' | Promise<'async'> => (cause ? 'sync' : Promise.resolve('async')));
type MixedMapperUnionsBothErrors = Expect<Equal<typeof viaMixed, Promise<Result<number, 'sync' | 'async'>>>>;

// A mapper that only throws adds no error.
const viaThrowing = fromPromise(load(), (cause): never => { throw cause; });
type ThrowingMapperGivesNever = Expect<Equal<typeof viaThrowing, Promise<Result<number, never>>>>;

// The error type of a generic wrapper stays the type parameter of the wrapper.
async function wrap<T, E>(promise: Promise<T>, errorMapper: (error: unknown) => E): Promise<Result<T, E>> {
    return fromPromise(promise, errorMapper);
}

// A generic wrapper that accepts an async mapper declares the promise, so that
// its callers get the awaited error.
async function wrapAwaitable<T, E>(promise: Promise<T>, errorMapper: (error: unknown) => E | PromiseLike<E>): Promise<Result<T, E>> {
    return fromPromise(promise, errorMapper);
}
const viaWrapper = wrapAwaitable(load(), asyncMapper);
type AwaitableWrapperGivesTheAwaitedError = Expect<Equal<typeof viaWrapper, Promise<Result<number, Mapped>>>>;

const explicit: Promise<Result<number, Mapped>> = fromPromise<number, Mapped>(load(), asyncMapper);
const literal: Promise<Result<number, Mapped>> = fromPromise(load(), async () => ({ code: 'mapped' }));
