import { filter, filterAsync, ok, type Result } from '../index';

type Equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends
    (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;

class DbError extends Error { readonly code = 'db' as const; }
class Inactive extends Error {
    readonly code = 'inactive' as const;
    constructor(readonly user: User) { super(); }
}
type User = { readonly id: number; readonly active: boolean };

declare const user: Result<User, DbError>;
declare const shape: Result<string | number, 'parse' | 'range'>;
declare const isActive: (user: User) => Promise<boolean>;
const isString = (value: string | number): value is string => typeof value === 'string';

const filtered = {
    joined: user.pipe(filter(({ active }) => active, rejected => new Inactive(rejected))),
    narrowed: shape.pipe(filter(isString, () => 'parse')),
    narrowedInline: shape.pipe(filter((value): value is string => typeof value === 'string', value => (value === 1 ? 'parse' : 'range'))),
    knownLiteral: shape.pipe(filter(value => value !== 1, () => 'parse')),
    noErrorBefore: ok(42).pipe(filter(value => value > 40, () => 'too small')),
};
type FilterJoinsTheErrorsAndNarrowsWithAGuard = Expect<Equal<typeof filtered, {
    joined: Result<User, DbError | Inactive>;
    narrowed: Result<string, 'parse' | 'range'>;
    narrowedInline: Result<string, 'parse' | 'range'>;
    knownLiteral: Result<string | number, 'parse' | 'range'>;
    noErrorBefore: Result<number, string>;
}>>;

const filteredLater = {
    joined: user.pipeAsync(filterAsync(isActive, async rejected => new Inactive(rejected))),
    narrowed: shape.pipeAsync(filterAsync(isString, () => 'parse')),
    knownLiteral: shape.pipeAsync(filterAsync(async value => value !== 1, () => 'parse')),
    knownLiteralAsync: shape.pipeAsync(filterAsync(async value => value !== 1, async () => 'parse' as const)),
};
type FilterAsyncJoinsTheErrorsAndNarrowsWithAGuard = Expect<Equal<typeof filteredLater, {
    joined: Promise<Result<User, DbError | Inactive>>;
    narrowed: Promise<Result<string, 'parse' | 'range'>>;
    knownLiteral: Promise<Result<string | number, 'parse' | 'range'>>;
    knownLiteralAsync: Promise<Result<string | number, 'parse' | 'range'>>;
}>>;

export function filterGeneric<T, E, F>(result: Result<T, E>, keep: (value: T) => boolean, error: F): Result<T, E | F> {
    return result.pipe(filter(keep, () => error));
}

// Only the source and the predicate decide the Ok type, not the parameter of the error function.
class TooShort extends Error { readonly code = 'short' as const; }
declare const text: Result<string, TooShort>;
declare const createError: (message?: string) => TooShort;
declare const createFromRest: (...args: any[]) => TooShort;
declare const createFromUnknown: (value: unknown) => TooShort;
const longEnough = {
    optionalParameter: text.pipe(filter(value => value.length > 2, createError)),
    restParameter: text.pipe(filter(value => value.length > 2, createFromRest)),
    widerParameter: text.pipe(filter(value => value.length > 2, createFromUnknown)),
};
type LongEnough = Result<string, TooShort>;
type TheErrorFunctionDoesNotChangeTheOkType = Expect<Equal<typeof longEnough, {
    optionalParameter: LongEnough;
    restParameter: LongEnough;
    widerParameter: LongEnough;
}>>;
const longEnoughLater = {
    optionalParameter: text.pipeAsync(filterAsync(value => value.length > 2, createError)),
    restParameter: text.pipeAsync(filterAsync(async value => value.length > 2, createFromRest)),
    widerParameter: text.pipeAsync(filterAsync(value => value.length > 2, createFromUnknown)),
};
type TheAsyncErrorFunctionDoesNotChangeTheOkType = Expect<Equal<typeof longEnoughLater, {
    optionalParameter: Promise<LongEnough>;
    restParameter: Promise<LongEnough>;
    widerParameter: Promise<LongEnough>;
}>>;

// Outside a pipe no source names the error type, so the error function does.
const atLeast = (length: number) => filter((value: string) => value.length >= length, () => new TooShort());
const atLeastLater = (length: number) => filterAsync((value: string) => value.length >= length, () => new TooShort());
const reused = [text.pipe(atLeast(3)), atLeast(3)(text)] as const;
const reusedLater = text.pipeAsync(atLeastLater(3));
type AReusableOperatorKeepsItsErrorType = [
    Expect<Equal<typeof reused, readonly [LongEnough, LongEnough]>>,
    Expect<Equal<typeof reusedLater, Promise<LongEnough>>>,
];

// Two explicit type arguments name the Ok type and one error type for both sides.
const explicit = ok<string, TooShort>('a').pipe(filter<string, TooShort>(value => value.length > 2, createError));
type ExplicitTypeArgumentsNameTheOkAndTheErrorType = Expect<Equal<typeof explicit, LongEnough>>;

export function filterWithTheValue<T, E, F>(result: Result<T, E>, keep: (value: T) => boolean, create: (value: T) => F): Result<T, E | F> {
    return result.pipe(filter(keep, value => create(value)));
}
