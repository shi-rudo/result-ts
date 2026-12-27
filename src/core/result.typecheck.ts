import { err, fromPromise, fromSerialized, ok, Result, type SerializedResult, tryCatch, tryCatchAsync, tryMap, tryMapAsync } from '../index';
import * as rootEntry from '../index';

type Equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends
    (<T>() => T extends B ? 1 : 2) ? true : false;

type Expect<T extends true> = T;

const okResult = ok<number, string>(42);
const errResult = err<string, number>('error');
const unionResult: Result<number, string> = Math.random() > 0.5 ? okResult : errResult;

if (okResult.isOk()) {
    const value: number = okResult.value;
    value satisfies number;
}

if (errResult.isErr()) {
    const error: string = errResult.error;
    error satisfies string;
}

// @ts-expect-error Ok results do not expose an impossible Err field.
okResult.error;

// @ts-expect-error Err results do not expose an impossible Ok field.
errResult.value;

// @ts-expect-error Result values must be narrowed before reading the Ok field.
unionResult.value;

// @ts-expect-error Result values must be narrowed before reading the Err field.
unionResult.error;

const throwableParser = Result.fromThrowable(
    (input: string): number => Number.parseInt(input, 10),
    (error): { type: 'parse'; cause: unknown } => ({ type: 'parse', cause: error })
);

type FromThrowablePreservesParametersAndResult = Expect<
    Equal<typeof throwableParser, (input: string) => Result<number, { type: 'parse'; cause: unknown }>>
>;

const tryAsyncResult = Result.tryAsync(
    async (): Promise<number> => 1,
    (error): { type: 'async'; cause: unknown } => ({ type: 'async', cause: error })
);

type TryAsyncReturnsPromiseResult = Expect<
    Equal<typeof tryAsyncResult, Promise<Result<number, { type: 'async'; cause: unknown }>>>
>;

const tryResult = Result.try(
    (): number => 1,
    (error): { type: 'sync'; cause: unknown } => ({ type: 'sync', cause: error })
);

type TryTypesTheErrorThroughErrorMapper = Expect<
    Equal<typeof tryResult, Result<number, { type: 'sync'; cause: unknown }>>
>;

type TryWithoutErrorMapperKeepsUnknown = Expect<
    Equal<ReturnType<typeof Result.try<number>>, Result<number, unknown>>
>;

const namespaceSequence = Result.sequence([
    ok<number, 'number-error'>(1),
    ok<string, 'string-error'>('a'),
] as const);

type ResultNamespaceSequencePreservesTupleValuesAndErrorUnion = Expect<
    Equal<typeof namespaceSequence, Result<[number, string], 'number-error' | 'string-error'>>
>;

const namespaceCombined = Result.combine(
    err<'left-error', number>('left-error'),
    ok<string, 'right-error'>('value')
);

type ResultNamespaceCombineCollectsErrorArray = Expect<
    Equal<typeof namespaceCombined, Result<[number, string], Array<'left-error' | 'right-error'>>>
>;

// --- errorMapper is required when an explicit error type is supplied (result-ts-7er) ---
// Without a mapper the caught value is passed through unmapped, so claiming a
// typed error without providing a mapper would be a lie the type system allows.

declare const numberPromise: Promise<number>;

// @ts-expect-error fromPromise with an explicit error type must receive an errorMapper.
fromPromise<number, Error>(numberPromise);

const fromPromiseDefault = fromPromise(numberPromise);
type FromPromiseWithoutMapperKeepsUnknownError = Expect<
    Equal<typeof fromPromiseDefault, Promise<Result<number, unknown>>>
>;

const fromPromiseMapped = fromPromise(numberPromise, (cause): { type: 'mapped'; cause: unknown } => ({ type: 'mapped', cause }));
type FromPromiseWithMapperUsesMappedError = Expect<
    Equal<typeof fromPromiseMapped, Promise<Result<number, { type: 'mapped'; cause: unknown }>>>
>;

// @ts-expect-error tryAsync with an explicit error type must receive an errorMapper.
Result.tryAsync<number, Error>(async () => 1);

const tryAsyncDefault = Result.tryAsync(async (): Promise<number> => 1);
type TryAsyncWithoutMapperKeepsUnknownError = Expect<
    Equal<typeof tryAsyncDefault, Promise<Result<number, unknown>>>
>;

// @ts-expect-error fromThrowable with an explicit error type must receive an errorMapper.
Result.fromThrowable<[string], number, Error>((input: string) => input.length);

const fromThrowableDefault = Result.fromThrowable((input: string): number => input.length);
type FromThrowableWithoutMapperKeepsUnknownError = Expect<
    Equal<typeof fromThrowableDefault, (input: string) => Result<number, unknown>>
>;

// @ts-expect-error tryCatch with an explicit error type must receive an errorMapper.
tryCatch<number, Error>(() => 1);

const tryCatchMapped = tryCatch(() => 1, (): 'boom' => 'boom')(ok<string, 'src'>('x'));
type TryCatchWithMapperUnionsSourceAndMappedErrors = Expect<
    Equal<typeof tryCatchMapped, Result<number, 'src' | 'boom'>>
>;

// @ts-expect-error tryCatchAsync with an explicit error type must receive an errorMapper.
tryCatchAsync<number, Error>(async () => 1);

// @ts-expect-error tryMap with an explicit mapped-error type must receive an errorMapper.
tryMap<number, string, number, Error>(value => value + 1);

const tryMapMapped = ok<number, 'src'>(1).pipe(tryMap(value => value + 1, (): 'boom' => 'boom'));
type TryMapWithMapperUnionsSourceAndMappedErrors = Expect<
    Equal<typeof tryMapMapped, Result<number, 'src' | 'boom'>>
>;

// @ts-expect-error tryMapAsync with an explicit mapped-error type must receive an errorMapper.
tryMapAsync<number, string, number, Error>(async value => value + 1);

// `JSON.stringify` drops a key whose value is `undefined`, so the serialized
// shape must describe the payload that arrives without it.
const voidPayload = { _tag: 'Ok' } satisfies SerializedResult<void, string>;

const optionalValuePayload = { _tag: 'Ok' } satisfies SerializedResult<number | undefined, string>;

const undefinedErrorPayload = { _tag: 'Err' } satisfies SerializedResult<number, undefined>;

// @ts-expect-error A value that cannot be undefined must carry the value key.
const missingValue = { _tag: 'Ok' } satisfies SerializedResult<number, string>;

// @ts-expect-error An error that cannot be undefined must carry the error key.
const missingError = { _tag: 'Err' } satisfies SerializedResult<number, string>;

// At a concrete instantiation the rebuild that the docs promote compiles.
function rebuildConcrete(parsed: SerializedResult<void, string>): Result<void, string> {
    if (parsed._tag === 'Ok') return ok<void, string>(parsed.value);
    return err<string, void>(parsed.error);
}
void rebuildConcrete;

// In a generic wrapper TypeScript cannot resolve the conditional, so it widens
// the payload and the same rebuild needs a cast. If a future TypeScript
// resolves the conditional, these directives turn into errors and the limit
// can be documented away.
function rebuildGeneric<T, E>(parsed: SerializedResult<T, E>): Result<T, E> {
    // @ts-expect-error The deferred conditional widens the payload to `T | undefined`.
    if (parsed._tag === 'Ok') return ok<T, E>(parsed.value);
    // @ts-expect-error The deferred conditional widens the payload to `E | undefined`.
    return err<E, T>(parsed.error);
}
void rebuildGeneric;

// fromSerialized carries the cast that the generic rebuild needs.
function rebuildGenericWithFromSerialized<T, E>(parsed: SerializedResult<T, E>): Result<T, E> {
    return fromSerialized(parsed);
}
void rebuildGenericWithFromSerialized;

const rebuiltVoid = fromSerialized({ _tag: 'Ok' } as SerializedResult<void, string>);

type FromSerializedKeepsTheTypesOfTheShape = Expect<
    Equal<typeof rebuiltVoid, Result<void, string>>
>;

// These names are not part of the API. Each directive fails if one of them comes back.

// @ts-expect-error `.serialize()` does not exist, use `.toSerialized()`.
okResult.serialize();

// @ts-expect-error `.toUserFriendly()` does not exist, use `.fold()`.
okResult.toUserFriendly();

// @ts-expect-error `.match()` does not exist, use `.matchError()`.
errResult.match();

// @ts-expect-error `unwrapOrDefault()` does not exist, use `unwrapOr()`.
void rootEntry.unwrapOrDefault;

// @ts-expect-error `ERR_INVALID_STATE` does not exist, use `ERR_INVALID_RESULT_STATE`.
void rootEntry.ERR_INVALID_STATE;

// @ts-expect-error `bimap` does not exist, use `mapBoth`.
void rootEntry.bimap;

// @ts-expect-error `all` does not exist, use `sequence`.
void rootEntry.all;

// @ts-expect-error `Result.all` does not exist, use `Result.sequence`.
void Result.all;

// @ts-expect-error `gen` does not exist, use `task`.
void rootEntry.gen;

// @ts-expect-error `tryFn` does not exist, use `Result.try`.
void rootEntry.tryFn;

// @ts-expect-error `Result.is` does not exist, use `isResult`.
void Result.is;

// @ts-expect-error `ResultType` does not exist, use `SerializedResult`.
void (null as unknown as rootEntry.ResultType<number, string>);

// @ts-expect-error The `match` operator does not exist, use `fold`.
void rootEntry.match;

// @ts-expect-error `matchAsync` does not exist, use `foldAsync`.
void rootEntry.matchAsync;

// @ts-expect-error `mapOr` does not exist, use `fold`.
void rootEntry.mapOr;

// @ts-expect-error `mapOrElse` does not exist, use `fold`.
void rootEntry.mapOrElse;

// @ts-expect-error `.matchErr()` does not exist, use `.matchErrorToResult()`.
errResult.matchErr();

// @ts-expect-error `.matchErrAsync()` does not exist, use `.matchErrorToResultAsync()`.
errResult.matchErrAsync();

// @ts-expect-error `ErrMatchBuilder` does not exist, use `ErrorToResultMatchBuilder`.
void (null as unknown as rootEntry.ErrMatchBuilder<number, string, never, never>);

// @ts-expect-error `AsyncErrMatchBuilder` does not exist, use `AsyncErrorToResultMatchBuilder`.
void (null as unknown as rootEntry.AsyncErrMatchBuilder<number, string, never, never>);

// @ts-expect-error `MatchErrHandlerNotResultError` does not exist, use `MatchHandlerNotResultError`.
void rootEntry.MatchErrHandlerNotResultError;

// @ts-expect-error `ERR_MATCH_ERR_HANDLER_NOT_RESULT` does not exist, use `ERR_MATCH_HANDLER_NOT_RESULT`.
void rootEntry.ERR_MATCH_ERR_HANDLER_NOT_RESULT;

// @ts-expect-error `recoverWith` does not exist, use `recoverElse`.
void rootEntry.recoverWith;

// @ts-expect-error `expectResult` does not exist, use `expectOk`.
void rootEntry.expectResult;

// @ts-expect-error `ResultTypeError` does not exist, use `ResultError`.
void rootEntry.ResultTypeError;

// @ts-expect-error `OperatorFunction` does not exist, write the function type.
void (null as unknown as rootEntry.OperatorFunction<number, string, number>);

// @ts-expect-error `AsyncOperatorFunction` does not exist, write the function type.
void (null as unknown as rootEntry.AsyncOperatorFunction<number, string, number>);
