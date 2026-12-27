import { fold, foldAsync, type Result } from '../index';

type Equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends
    (<T>() => T extends B ? 1 : 2) ? true : false;

type Expect<T extends true> = T;

declare const source: Result<number, 'parse'>;

const method = source.fold(value => value, error => error);
const operator = source.pipe(fold(value => value, error => error));
type FoldMethodReturnsTheUnionOfBothBranches = Expect<Equal<typeof method, number | 'parse'>>;
type FoldOperatorReturnsTheUnionOfBothBranches = Expect<Equal<typeof operator, number | 'parse'>>;

const sameType = source.pipe(fold(value => value, () => 0));
type FoldOperatorKeepsASingleTypeForEqualBranches = Expect<Equal<typeof sameType, number>>;

const asyncOperator = source.pipeAsync(foldAsync(async value => value, error => error));
type FoldAsyncOperatorReturnsTheUnionOfBothBranches = Expect<Equal<typeof asyncOperator, Promise<number | 'parse'>>>;

// `ok` and `err` are both required, so they are arguments, as in `.fold()`. Only `tap` takes an object.
// @ts-expect-error `fold({ ok, err })` does not exist, use `fold(onOk, onErr)`.
source.pipe(fold({ ok: (value: number) => value, err: () => 0 }));
// @ts-expect-error `foldAsync({ ok, err })` does not exist, use `foldAsync(onOk, onErr)`.
source.pipeAsync(foldAsync({ ok: (value: number) => value, err: () => 0 }));
