import {
    err,
    matchTag,
    ok,
    type AsyncErrorMatchBuilder,
    type AsyncErrorToResultMatchBuilder,
    type ErrorMatchBuilder,
    type ErrorToResultMatchBuilder,
    type Result,
} from '../index';

type Equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends
    (<T>() => T extends B ? 1 : 2) ? true : false;

type Expect<T extends true> = T;

class NetworkError extends Error {
    private readonly __networkError!: void;
}

class ValidationError extends Error {
    private readonly __validationError!: void;
}

type TaggedError =
    | { readonly type: 'network'; readonly retryAfter: number }
    | { readonly type: 'validation'; readonly field: string };

const result: Result<number, NetworkError | ValidationError> = err(new ValidationError('bad'));

if (!result.isErr()) {
    throw new Error('expected Err');
}

const matched = result
    .matchError()
    .when(NetworkError, () => 'network' as const)
    .when(ValidationError, () => 'validation' as const)
    .run();

type MatchErrorChainsAllErrorConstructors = Expect<
    Equal<typeof matched, 'network' | 'validation'>
>;

const recovered = result
    .matchErrorToResult()
    .when(NetworkError, () => ok(1))
    .when(ValidationError, () => ok(2))
    .run();

type MatchErrRequiresResultHandlers = Expect<
    Equal<typeof recovered, Result<number, never>>
>;

// @ts-expect-error matchErrorToResult handlers must return Result explicitly.
result.matchErrorToResult().when(NetworkError, () => 1);

// @ts-expect-error matchErrorToResult guarded handlers must return Result explicitly.
result.matchErrorToResult().whenGuard((error): error is NetworkError => error instanceof NetworkError, () => 1);

// @ts-expect-error matchErrorToResult otherwise handlers must return Result explicitly.
result.matchErrorToResult().otherwise(() => 1);

const tagged: Result<number, TaggedError> = err({ type: 'network', retryAfter: 30 });

if (!tagged.isErr()) {
    throw new Error('expected Err');
}

const taggedMessage = tagged
    .matchError()
    .whenTag('type', 'network', error => `retry:${error.retryAfter}` as const)
    .whenTag('type', 'validation', error => `field:${error.field}` as const)
    .run();

type MatchErrorNarrowsDiscriminatedUnions = Expect<
    Equal<typeof taggedMessage, `retry:${number}` | `field:${string}`>
>;

const objectTaggedMessage = matchTag(tagged, 'type', {
    network: error => `retry:${error.retryAfter}` as const,
    validation: error => `field:${error.field}` as const,
});

type MatchTagObjectHandlersAreExhaustive = Expect<
    Equal<typeof objectTaggedMessage, `retry:${number}` | `field:${string}`>
>;

// @ts-expect-error matchTag requires a handler for every tag.
matchTag(tagged, 'type', {
    network: error => `retry:${error.retryAfter}` as const,
});

matchTag(tagged, 'type', {
    network: error => {
        const retryAfter: number = error.retryAfter;
        return retryAfter;
    },
    validation: error => {
        const field: string = error.field;
        return field;
    },
});

const taggedRecovery = tagged
    .matchErrorToResult()
    .whenTag('type', 'network', error => ok(error.retryAfter))
    .whenTag('type', 'validation', error => err(error))
    .run();

type MatchErrWhenTagPreservesResultTypes = Expect<
    Equal<typeof taggedRecovery, Result<number, { readonly type: 'validation'; readonly field: string }>>
>;

// @ts-expect-error matchErrorToResult whenTag handlers must return Result explicitly.
tagged.matchErrorToResult().whenTag('type', 'network', error => error.retryAfter);

const asyncTaggedMessage = tagged
    .matchErrorAsync()
    .whenTag('type', 'network', async error => `retry:${error.retryAfter}` as const)
    .whenTag('type', 'validation', async error => `field:${error.field}` as const)
    .run();

type MatchErrorAsyncNarrowsDiscriminatedUnions = Expect<
    Equal<typeof asyncTaggedMessage, Promise<`retry:${number}` | `field:${string}`>>
>;

const asyncTaggedRecovery = tagged
    .matchErrorToResultAsync()
    .whenTag('type', 'network', async error => ok(error.retryAfter))
    .whenTag('type', 'validation', async error => err(error))
    .run();

type MatchErrAsyncWhenTagPreservesResultTypes = Expect<
    Equal<typeof asyncTaggedRecovery, Promise<Result<number, { readonly type: 'validation'; readonly field: string }>>>
>;

// @ts-expect-error matchErrorToResultAsync handlers must return Result explicitly.
tagged.matchErrorToResultAsync().whenTag('type', 'network', async error => error.retryAfter);

const errorBuilder = result.matchError();
const asyncErrorBuilder = result.matchErrorAsync();
const errBuilder = result.matchErrorToResult();
const asyncErrBuilder = result.matchErrorToResultAsync();

type MatchErrorReturnsTheExportedBuilder = Expect<
    Equal<typeof errorBuilder, ErrorMatchBuilder<NetworkError | ValidationError, never>>
>;

type MatchErrorAsyncReturnsTheExportedBuilder = Expect<
    Equal<typeof asyncErrorBuilder, AsyncErrorMatchBuilder<NetworkError | ValidationError, never>>
>;

type MatchErrReturnsTheExportedBuilder = Expect<
    Equal<typeof errBuilder, ErrorToResultMatchBuilder<number, NetworkError | ValidationError, never, never>>
>;

type MatchErrAsyncReturnsTheExportedBuilder = Expect<
    Equal<typeof asyncErrBuilder, AsyncErrorToResultMatchBuilder<number, NetworkError | ValidationError, never, never>>
>;

// @ts-expect-error run() requires every distinguishable error class to be handled.
result.matchError().when(NetworkError, () => 'network' as const).run();
// @ts-expect-error the same holds for the async matcher.
result.matchErrorAsync().when(NetworkError, () => 'network' as const).run();
// @ts-expect-error the same holds for the matcher that returns a Result.
result.matchErrorToResult().when(NetworkError, () => ok(1)).run();
// @ts-expect-error the same holds for the async matcher that returns a Result.
result.matchErrorToResultAsync().when(NetworkError, () => ok(1)).run();

class LookalikeNotFound extends Error {}
class LookalikeTimeout extends Error {}

const lookalike: Result<number, LookalikeNotFound | LookalikeTimeout> = err(new LookalikeTimeout('slow'));

if (!lookalike.isErr()) {
    throw new Error('expected Err');
}

// Documented limit: classes of the same shape count as one case, so this compiles
// and rethrows the Timeout at runtime. A distinguishing member per class restores the guard.
lookalike.matchError().when(LookalikeNotFound, () => 'not found' as const).run();

declare const broadTag: string;
declare const eitherTag: 'network' | 'validation';

// @ts-expect-error a tag of type string can match no member, so it handles no case.
tagged.matchError().whenTag('type', broadTag, () => 'handled').run();
// @ts-expect-error a union tag matches one member at runtime, so it handles no case.
tagged.matchError().whenTag('type', eitherTag, () => 'handled').run();
// @ts-expect-error the same holds for the async matcher.
tagged.matchErrorAsync().whenTag('type', broadTag, () => 'handled').run();
// @ts-expect-error the same holds for the matcher that returns a Result.
tagged.matchErrorToResult().whenTag('type', broadTag, () => ok(1)).run();
// @ts-expect-error the same holds for the async matcher that returns a Result.
tagged.matchErrorToResultAsync().whenTag('type', broadTag, () => ok(1)).run();

const broadTagWithFallback = tagged
    .matchError()
    .whenTag('type', broadTag, error => error)
    .otherwise(error => error.type);
type ABroadTagKeepsEveryCaseOpen = Expect<Equal<typeof broadTagWithFallback, TaggedError | 'network' | 'validation'>>;

// @ts-expect-error an annotated handler parameter does not count as more handled cases.
tagged.matchError().whenTag('type', 'network', (_error: TaggedError) => 'handled').run();

class ApiError extends Error {
    readonly code!: 'not_found' | 'forbidden';
}

declare const apiFailure: Result<number, ApiError | { readonly code: 'offline'; readonly since: number }>;
if (!apiFailure.isErr()) throw new Error('expected Err');

const unionTagHandlers = matchTag(apiFailure, 'code', {
    not_found: error => [error.code, error.message] as const,
    forbidden: error => [error.code, error.message] as const,
    offline: error => error.since,
});
type MatchTagNarrowsAMemberWithAUnionTag = Expect<
    Equal<typeof unionTagHandlers, readonly ['not_found', string] | readonly ['forbidden', string] | number>
>;

const partlyHandled = apiFailure
    .matchError()
    .whenTag('code', 'not_found', error => error.code)
    .whenTag('code', 'offline', error => error.since)
    .when(ApiError, error => error.name)
    .run();
type AMemberWithAUnionTagStaysOpenUntilItsClassIsHandled = Expect<Equal<typeof partlyHandled, string | number>>;

// @ts-expect-error one tag of a member with a union tag does not handle the member.
apiFailure.matchError().whenTag('code', 'not_found', () => 1).whenTag('code', 'offline', () => 2).run();

declare const broadFailure: Result<never, { readonly code: string }>;
// @ts-expect-error a map cannot hold a handler for every string.
matchTag(broadFailure, 'code', { other: () => 1 });

declare const nestedFailure: Result<never, { readonly detail: { readonly id: number }; readonly retry: 1 | undefined }>;
// @ts-expect-error an object is no tag.
matchTag(nestedFailure, 'detail', {});
// @ts-expect-error a tag that can be missing has no handler for that case.
matchTag(nestedFailure, 'retry', { 1: () => 1 });

declare const unknownFailure: Result<number, unknown>;
if (!unknownFailure.isErr()) throw new Error('expected Err');
const unknownCode = unknownFailure.matchError().whenTag('code', 'ENOENT', error => error).otherwise(() => null);
type WhenTagNarrowsAnUnknownError = Expect<Equal<typeof unknownCode, { readonly code: 'ENOENT' } | null>>;

// An Err-only matcher throws `MatchOnOkError` on an Ok, so it requires a Result that cannot be one.
declare const open: Result<number, TaggedError>;
declare const openVoid: Result<void, TaggedError>;
const everyTag = { network: () => 1, validation: () => 2 };
// @ts-expect-error narrow with `.isErr()` first.
open.matchError();
// @ts-expect-error narrow with `.isErr()` first.
open.matchErrorAsync();
// @ts-expect-error narrow with `.isErr()` first.
matchTag(open, 'type', everyTag);
// @ts-expect-error an Ok without a value is still an Ok.
openVoid.matchError();
if (open.isOk()) {
    // @ts-expect-error an Ok holds no error.
    open.matchError();
} else {
    open.matchError();
    open.matchErrorAsync();
    matchTag(open, 'type', everyTag);
}

// `never` as the Ok type proves the same without a check.
declare const failure: TaggedError;
err(failure).matchError();
err(failure).matchErrorAsync();
matchTag(err(failure), 'type', everyTag);

// A matcher that passes an Ok through accepts every Result.
open.matchErrorToResult();
open.matchErrorToResultAsync();

export function matchGeneric<T, E>(result: Result<T, E>): string {
    // @ts-expect-error narrow with `.isErr()` first.
    result.matchError();
    if (result.isOk()) return 'ok';
    return result.matchError().otherwise(error => String(error));
}

export function matchTagGeneric<R extends Result<unknown, TaggedError>>(result: R): number {
    if (result.isErr()) return matchTag(result, 'type', everyTag);
    return 0;
}
