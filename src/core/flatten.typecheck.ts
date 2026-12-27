import { err, flatten, ok, type Result } from '../index';

type Equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends
    (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;

class ParseError extends Error { readonly code = 'parse' as const; }
class LoadError extends Error { readonly code = 'load' as const; }

function parse(id: number) {
    if (id < 0) return err(new ParseError());
    if (id > 9) return err('range' as const);
    return ok({ id });
}

declare const nested: Result<Result<number, ParseError>, LoadError>;
declare const nestedUnion: Result<ReturnType<typeof parse>, LoadError>;

const flattened = {
    dataFirst: flatten(nested),
    inAPipe: nested.pipe(flatten),
    pointFree: [nested].map(flatten),
    innerUnion: flatten(nestedUnion),
    onlyOk: flatten(ok(ok(1))),
    innerErr: flatten(ok(err('x'))),
};
type FlattenJoinsTheErrorsOfBothLevels = Expect<Equal<typeof flattened, {
    dataFirst: Result<number, ParseError | LoadError>;
    inAPipe: Result<number, ParseError | LoadError>;
    pointFree: Array<Result<number, ParseError | LoadError>>;
    innerUnion: Result<{ id: number }, ParseError | 'range' | LoadError>;
    onlyOk: Result<number, never>;
    innerErr: Result<never, string>;
}>>;

export function flattenGeneric<T, E, F>(result: Result<Result<T, F>, E>): Result<T, E | F> {
    return flatten(result);
}

declare const flat: Result<number, LoadError>;
// @ts-expect-error the Ok value has to be a Result.
flatten(flat);
