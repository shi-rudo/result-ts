import {
    and, combine, contains, containsErr, err, expectErr, expectOk, flatMap, flatMapAsync, fold, isErr, isOk, map, matchTag, ok, or, orElse,
    recoverElse, swap, toNullable, toPromise, unwrap, unwrapErr, unwrapOr, unwrapOrElse, unwrapOrThrow, zip, type Ok, type Result,
} from '../index';

type Equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends
    (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;

class NotFound extends Error { readonly code = 'NOT_FOUND' as const; }
class Forbidden extends Error { readonly code = 'FORBIDDEN' as const; }
type User = { id: number };

// The inferred return type is Err<never, NotFound> | Err<never, Forbidden> | Ok<User, never>.
function load(id: number) {
    if (id < 0) return err(new NotFound('x'));
    if (id > 9) return err(new Forbidden('y'));
    return ok({ id });
}
const loaded = load(5);
type LoadError = NotFound | Forbidden;

function narrowsWithTheMethods() {
    if (loaded.isOk()) { const value: User = loaded.value; return value; }
    const error: LoadError = loaded.error;
    return error;
}
function narrowsWithIsErr() {
    if (loaded.isErr()) { const error: LoadError = loaded.error; return error; }
    return loaded.value.id;
}
function narrowsWithTheFunctions() {
    if (isErr(loaded)) { const error: LoadError = loaded.error; return error; }
    if (isOk(loaded)) return loaded.value.id;
    return loaded;
}

const methods = {
    unwrap: loaded.unwrap(),
    unwrapErr: loaded.unwrapErr(),
    unwrapOr: loaded.unwrapOr({ id: 0 }),
    unwrapOrElse: loaded.unwrapOrElse(error => ({ id: error.code.length })),
    unwrapOrThrow: loaded.unwrapOrThrow(),
    expect: loaded.expect('user'),
    expectErr: loaded.expectErr('error'),
    toNullable: loaded.toNullable(),
    toPromise: loaded.toPromise(),
    fold: loaded.fold(user => user.id, error => error.code),
    serialized: loaded.toSerialized(),
};
type MethodsReadEveryMemberOfTheUnion = Expect<Equal<typeof methods, {
    unwrap: User;
    unwrapErr: LoadError;
    unwrapOr: User;
    unwrapOrElse: User;
    unwrapOrThrow: User;
    expect: User;
    expectErr: LoadError;
    toNullable: User | null;
    toPromise: Promise<User>;
    fold: number | 'NOT_FOUND' | 'FORBIDDEN';
    serialized: { readonly _tag: 'Ok'; readonly value: User } | { readonly _tag: 'Err'; readonly error: LoadError };
}>>;

const failedLoad = loaded.isErr() ? loaded : err(new NotFound('z'));
const matched = failedLoad.matchError().when(NotFound, () => 1).when(Forbidden, () => 2).run();
const matchedAsync = failedLoad.matchErrorAsync().when(NotFound, () => 1).when(Forbidden, () => 2).run();
const matchedTag = matchTag(failedLoad, 'code', { NOT_FOUND: () => 1, FORBIDDEN: () => 2 });
const recovered = loaded.matchErrorToResult().when(NotFound, () => ok('guest')).when(Forbidden, error => err(error)).run();
const recoveredAsync = loaded.matchErrorToResultAsync().when(NotFound, () => ok('guest')).when(Forbidden, error => err(error)).run();
type MatchersReadEveryMemberOfTheUnion = [
    Expect<Equal<typeof matched, number>>,
    Expect<Equal<typeof matchedAsync, Promise<number>>>,
    Expect<Equal<typeof matchedTag, number>>,
    Expect<Equal<typeof recovered, Result<User | string, Forbidden>>>,
    Expect<Equal<typeof recoveredAsync, Promise<Result<User | string, Forbidden>>>>,
];

const functions = {
    unwrap: unwrap(loaded),
    unwrapErr: unwrapErr(loaded),
    unwrapOr: unwrapOr(loaded, { id: 0 }),
    unwrapOrElse: unwrapOrElse(loaded, error => ({ id: error.code.length })),
    unwrapOrThrow: unwrapOrThrow(loaded),
    expectOk: expectOk(loaded, 'user'),
    expectErr: expectErr(loaded, 'error'),
    toNullable: toNullable(loaded),
    toPromise: toPromise(loaded),
    contains: contains(loaded, { id: 1 }),
    containsErr: containsErr(loaded, new NotFound('z')),
    swap: swap(loaded),
    and: and(loaded, load(1)),
    or: or(loaded, load(1)),
    orElse: orElse(loaded, () => load(1)),
    zip: zip(loaded, load(1)),
    combine: combine(loaded, load(1)),
};
type FunctionsReadEveryMemberOfTheUnion = Expect<Equal<typeof functions, {
    unwrap: User;
    unwrapErr: LoadError;
    unwrapOr: User;
    unwrapOrElse: User;
    unwrapOrThrow: User;
    expectOk: User;
    expectErr: LoadError;
    toNullable: User | null;
    toPromise: Promise<User>;
    contains: boolean;
    containsErr: boolean;
    swap: Result<LoadError, User>;
    and: Result<User, LoadError>;
    or: Result<User, LoadError>;
    orElse: Result<User, LoadError>;
    zip: Result<[User, User], LoadError>;
    combine: Result<[User, User], LoadError[]>;
}>>;

const piped = loaded.pipe(map(user => user.id), flatMap(id => load(id)), orElse(() => load(2)), recoverElse(error => error.code));
type OperatorsAcceptTheUnionFromACallback = Expect<Equal<typeof piped, Result<User | 'NOT_FOUND' | 'FORBIDDEN', never>>>;
const pipedArguments = loaded.pipe(and(load(1)), or(load(2)), zip(load(3)), fold(pair => pair.length, error => error.code));
type OperatorsAcceptTheUnionAsAnArgument = Expect<Equal<typeof pipedArguments, 2 | 'NOT_FOUND' | 'FORBIDDEN'>>;
const pipedAsync = ok(1).pipeAsync(flatMapAsync(async id => load(id)), flatMapAsync(({ id }) => load(id)));
type AsyncOperatorsAcceptTheUnionFromACallback = Expect<Equal<typeof pipedAsync, Promise<Result<User, LoadError>>>>;

// Two Ok types and a union of two declared Results.
declare const either: Result<number, NotFound> | Result<string, Forbidden>;
const eitherValue = either.unwrapOr(0);
type AUnionOfResultsJoinsBothSides = Expect<Equal<typeof eitherValue, string | number>>;

// The default still has to match the Ok type.
// @ts-expect-error a string is no User.
loaded.unwrapOr('none');
// @ts-expect-error a string is no User.
unwrapOr(loaded, 'none');

// A generic caller reads the declared type parameters.
export function generic<T, E>(result: Result<T, E>, fallback: T): T {
    if (result.isErr()) { const error: E = result.error; void error; return fallback; }
    const value: T = result.unwrapOr(fallback);
    const viaFunction: T = unwrapOr(result, value);
    return isOk(result) ? result.fold(ok => ok, () => viaFunction) : fallback;
}

// Point-free use needs one generic signature per function.
declare const list: Array<Result<number, 'e'>>;
const pointFree = {
    unwrapped: list.map(unwrap),
    nullable: list.map(toNullable),
    errors: list.map(unwrapErr),
    oks: list.filter(isOk),
    piped: ok<number, 'e'>(1).pipe(unwrap),
    swapped: ok<number, 'e'>(1).pipe(swap),
    awaited: Promise.resolve(list[0]!).then(unwrap),
};
type PointFreeUseKeepsTheTypes = Expect<Equal<typeof pointFree, {
    unwrapped: number[];
    nullable: Array<number | null>;
    errors: 'e'[];
    oks: Array<Ok<number, 'e'>>;
    piped: number;
    swapped: Result<'e', number>;
    awaited: Promise<number>;
}>>;

// A fallback of a wider type widens the result.
declare const plain: Result<number, 'e'>;
const widened = {
    method: plain.unwrapOr(null),
    function: unwrapOr(plain, null),
    lazyMethod: plain.unwrapOrElse(() => undefined),
    onNever: err('x').unwrapOr(5),
    functionOnNever: unwrapOr(err('x'), 5),
};
type AWiderFallbackWidensTheResult = Expect<Equal<typeof widened, {
    method: number | null;
    function: number | null;
    lazyMethod: number | undefined;
    onNever: number;
    functionOnNever: number;
}>>;

declare const untyped: any;
const fromAny = [unwrap(untyped), unwrapErr(untyped)] as const;
type AnUntypedInputGivesUnknown = Expect<Equal<typeof fromAny, readonly [unknown, unknown]>>;
