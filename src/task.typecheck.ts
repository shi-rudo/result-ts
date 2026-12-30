import { err, ok, task, type Result } from './index';

type Equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends
    (<T>() => T extends B ? 1 : 2) ? true : false;

type Expect<T extends true> = T;

const generated = task(function* () {
    const id = yield* ok<number, 'id-error'>(1);
    const name = yield* ok<string, 'name-error'>('alice');
    return String(id) + ':' + name;
});

type GenUnionsYieldedErrors = Expect<
    Equal<typeof generated, Promise<Result<string, 'id-error' | 'name-error'>>>
>;

const generatedReturningResult = task(function* () {
    yield* ok<number, 'yield-error'>(1);
    return err<'return-error', string>('return-error');
});

type GenUnionsYieldedAndReturnedResultErrors = Expect<
    Equal<typeof generatedReturningResult, Promise<Result<string, 'yield-error' | 'return-error'>>>
>;

declare const active: boolean;

const generatedReturningValueOrErr = task(function* () {
    const id = yield* ok<number, 'id-error'>(1);
    if (!active) return err<'inactive', never>('inactive');
    return id;
});

type GenKeepsTheErrorOfAnEarlyReturnNextToAValue = Expect<
    Equal<typeof generatedReturningValueOrErr, Promise<Result<number, 'id-error' | 'inactive'>>>
>;

const asyncGeneratedReturningValueOrErr = task(async function* () {
    const id = yield* ok<number, 'id-error'>(1);
    if (!active) return err<'inactive', never>('inactive');
    return id;
});

type AsyncGenKeepsTheErrorOfAnEarlyReturnNextToAValue = Expect<
    Equal<typeof asyncGeneratedReturningValueOrErr, Promise<Result<number, 'id-error' | 'inactive'>>>
>;

const generatedWithOnThrow = task(
    function* () {
        return yield* ok<number, 'id-error'>(1);
    },
    (caught): { readonly type: 'unexpected'; readonly cause: unknown } => ({ type: 'unexpected', cause: caught })
);

type OnThrowAddsItsReturnTypeToTheErrors = Expect<
    Equal<typeof generatedWithOnThrow, Promise<Result<number, 'id-error' | { readonly type: 'unexpected'; readonly cause: unknown }>>>
>;
