import { describe, expect, it } from 'vitest';

import { InvalidResultStateError } from '../errors';
import { task } from '../task';
import { RESULT_BRAND } from './brand';
import { and } from './and';
import { collectAllErrors } from './collectAllErrors';
import { collectFirstOk } from './collectFirstOk';
import { collectFirstOkAsync } from './collectFirstOkAsync';
import { collectFirstOkParallelAsync } from './collectFirstOkParallelAsync';
import { contains } from './contains';
import { containsErr } from './containsErr';
import { expectErr } from './expectErr';
import { expectOk } from './expectOk';
import { filter } from './filter';
import { filterAsync } from './filterAsync';
import { flatMap } from './flatMap';
import { flatMapAsync } from './flatMapAsync';
import { flatten } from './flatten';
import { fold } from './fold';
import { foldAsync } from './foldAsync';
import { isErr } from './isErr';
import { isOk } from './isOk';
import { map } from './map';
import { mapAsync } from './mapAsync';
import { mapBoth } from './mapBoth';
import { mapErr } from './mapErr';
import { mapErrAsync } from './mapErrAsync';
import { matchTag } from './matcher';
import { or } from './or';
import { orElse } from './orElse';
import { orElseAsync } from './orElseAsync';
import { partition } from './partition';
import { recover, recoverElse } from './recover';
import { recoverElseAsync } from './recoverElseAsync';
import type { Result } from './result';
import { err, ok } from './result';
import { sequence } from './sequence';
import { sequenceRecord } from './sequenceRecord';
import { swap } from './swap';
import { tap } from './tap';
import { tapAsync } from './tapAsync';
import { toNullable } from './toNullable';
import { toPromise } from './toPromise';
import { tryCatch } from './tryCatch';
import { tryCatchAsync } from './tryCatchAsync';
import { tryMap } from './tryMap';
import { tryMapAsync } from './tryMapAsync';
import { unwrap } from './unwrap';
import { unwrapErr } from './unwrapErr';
import { unwrapOr } from './unwrapOr';
import { unwrapOrElse } from './unwrapOrElse';
import { unwrapOrThrow } from './unwrapOrThrow';
import { combine, zip } from './zip';

describe('pipe operators invalid Result state handling', () => {
    const malformed = {
        isOk: () => false,
        isErr: () => false,
    } as unknown as Result<number, string>;
    const brandedMalformed = {
        [RESULT_BRAND]: true,
        _tag: 'Ok',
        value: 0,
        isOk: () => false,
        isErr: () => false,
    } as unknown as Result<number, string>;
    const method = ok<number, string>(0);

    it.each<[context: string, run: () => unknown]>([
        ['and', () => and(malformed, ok(1))],
        ['collectAllErrors', () => collectAllErrors([brandedMalformed])],
        ['collectFirstOk', () => collectFirstOk([brandedMalformed])],
        ['combine', () => combine(malformed, ok(1))],
        ['combine', () => combine(ok(1), malformed)],
        ['contains', () => contains(malformed, 1)],
        ['containsErr', () => containsErr(malformed, 'error')],
        ['expectErr', () => expectErr(malformed, 'must be err')],
        ['expectOk', () => expectOk(malformed, 'must be ok')],
        ['filter', () => filter((value: number) => value > 0, () => 'too small')(malformed)],
        ['flatMap', () => flatMap((value: number) => ok(value))(malformed)],
        ['flatten', () => flatten(malformed as never)],
        ['fold', () => fold<number, string, number>(value => value, error => error.length)(malformed)],
        ['isErr', () => isErr(malformed)],
        ['isOk', () => isOk(malformed)],
        ['map', () => map((value: number) => value)(malformed)],
        ['mapBoth', () => mapBoth((value: number) => value + 1, (error: string) => error.length)(malformed)],
        ['mapErr', () => mapErr((error: string) => error.length)(malformed)],
        ['matchTag', () => matchTag(malformed as never, 'type' as never, {} as never)],
        ['or', () => or(malformed, ok(1))],
        ['orElse', () => orElse(malformed, () => ok(0))],
        ['partition', () => partition([brandedMalformed])],
        ['recover', () => recover<number, string, number>(0)(malformed)],
        ['recoverElse', () => recoverElse<number, string, number>(error => error.length)(malformed)],
        ['sequence', () => sequence([brandedMalformed])],
        ['sequenceRecord', () => sequenceRecord({ value: brandedMalformed })],
        ['swap', () => swap(malformed)],
        ['tap', () => tap<number, string>({})(malformed)],
        ['toNullable', () => toNullable(malformed)],
        ['toPromise', () => toPromise(malformed)],
        ['tryCatch', () => tryCatch(() => 1)(malformed)],
        ['tryMap', () => tryMap((value: number) => value)(malformed)],
        ['unwrap', () => unwrap(malformed)],
        ['unwrapErr', () => unwrapErr(malformed)],
        ['unwrapOr', () => unwrapOr(malformed, 0)],
        ['unwrapOrElse', () => unwrapOrElse(malformed, error => error.length)],
        ['unwrapOrThrow', () => unwrapOrThrow(malformed)],
        ['zip', () => zip(malformed, ok(1))],
        ['zip', () => zip(ok(1), malformed)],
        ['Result.isOk', () => method.isOk.call(malformed)],
        ['Result.isErr', () => method.isErr.call(malformed)],
        ['Result.unwrapOr', () => method.unwrapOr.call(malformed, 0)],
        ['Result.unwrap', () => method.unwrap.call(malformed)],
        ['Result.unwrapErr', () => method.unwrapErr.call(malformed)],
        ['Result.unwrapOrElse', () => method.unwrapOrElse.call(malformed, () => 0)],
        ['Result.unwrapOrThrow', () => method.unwrapOrThrow.call(malformed)],
        ['Result.expect', () => method.expect.call(malformed, 'must be ok')],
        ['Result.expectErr', () => method.expectErr.call(malformed, 'must be err')],
        ['Result.toPromise', () => method.toPromise.call(malformed)],
        ['Result.toNullable', () => method.toNullable.call(malformed)],
        ['Result.fold', () => method.fold.call(malformed, () => 0, () => 0)],
        ['Result.matchError', () => method.matchError.call(malformed as never)],
        ['Result.matchErrorAsync', () => method.matchErrorAsync.call(malformed as never)],
        ['ErrorToResultMatchBuilder.fromResult', () => method.matchErrorToResult.call(malformed)],
        ['AsyncErrorToResultMatchBuilder.fromResult', () => method.matchErrorToResultAsync.call(malformed)],
        ['Result.toSerialized', () => method.toSerialized.call(malformed)],
    ])('%s names itself when the Result is neither Ok nor Err', (context, run) => {
        const error = thrownBy(run);

        expect(error).toBeInstanceOf(InvalidResultStateError);
        expect(error).toHaveProperty('message', neitherOkNorErr(context));
    });

    it.each<[context: string, run: () => Promise<unknown>]>([
        ['collectFirstOkAsync', () => collectFirstOkAsync([Promise.resolve(brandedMalformed)])],
        ['collectFirstOkParallelAsync', () => collectFirstOkParallelAsync([Promise.resolve(brandedMalformed)])],
        ['filterAsync', () => filterAsync((value: number) => value > 0, () => 'too small')(malformed)],
        ['flatMapAsync', () => flatMapAsync((value: number) => ok(value))(malformed)],
        ['foldAsync', () => foldAsync<number, string, number>(async value => value, async error => error.length)(malformed)],
        ['mapAsync', () => mapAsync((value: number) => value)(malformed)],
        ['mapErrAsync', () => mapErrAsync((error: string) => error.length)(malformed)],
        ['orElseAsync', () => orElseAsync(malformed, () => ok(0))],
        ['recoverElseAsync', () => recoverElseAsync((error: string) => error.length)(malformed)],
        ['tapAsync', () => tapAsync<number, string>({})(malformed)],
        ['task', () => task(function* () { yield brandedMalformed; })],
        ['tryCatchAsync', () => tryCatchAsync(() => 1)(malformed)],
        ['tryMapAsync', () => tryMapAsync((value: number) => value)(malformed)],
    ])('%s rejects and names itself when the Result is neither Ok nor Err', async (context, run) => {
        const error = await run().catch((reason: unknown) => reason);

        expect(error).toBeInstanceOf(InvalidResultStateError);
        expect(error).toHaveProperty('message', neitherOkNorErr(context));
    });

    it('sequenceRecord names itself when it rejects an array or a property', () => {
        expect(() => sequenceRecord([ok(1)] as never)).toThrow('use sequence() for a list (context: sequenceRecord)');
        expect(() => sequenceRecord({ a: null } as never)).toThrow('property a holds null, not a Result (context: sequenceRecord)');
    });

    it('the async collection helpers name the input that is no Result', async () => {
        const inputs = [Promise.resolve(err('first')), Promise.resolve(1 as never)];

        await expect(collectFirstOkAsync(inputs)).rejects.toThrow('input 1 fulfilled with 1, not a Result (context: collectFirstOkAsync)');
        await expect(collectFirstOkParallelAsync(inputs)).rejects.toThrow('input 1 fulfilled with 1, not a Result (context: collectFirstOkParallelAsync)');
    });

    it('tap and tapAsync without callbacks return an Ok unchanged', async () => {
        const source = ok(1);

        expect(tap<number, string>({})(source)).toBe(source);
        expect(await tapAsync<number, string>({})(source)).toBe(source);
    });

    it('collectFirstOkParallelAsync returns an Err without errors for no input', async () => {
        await expect(collectFirstOkParallelAsync([])).resolves.toEqual(err([]));
    });

    it.each([
        ['sequence', sequence, ok(0)],
        ['partition', partition, ok(0)],
        ['collectFirstOk', collectFirstOk, err('first')],
        ['collectAllErrors', collectAllErrors, err('first')],
    ] as const)('%s names the input that is no Result, such as parsed JSON', (name, collect, first) => {
        const parsed = JSON.parse('{"_tag":"Ok","value":1}') as Result<number, string>;

        const run = () => collect([first, parsed]);

        expect(run).toThrow(InvalidResultStateError);
        expect(run).toThrow(`input 1 is [object Object], not a Result (context: ${name})`);
    });

    it.each([
        ['sequence', sequence, ok([1, 2])],
        ['partition', partition, [[1, 2], []]],
        ['collectFirstOk', collectFirstOk, ok(1)],
        ['collectAllErrors', collectAllErrors, ok([1, 2])],
    ] as const)('%s reads an iterable of an untyped caller', (_name, collect, expected) => {
        const inputs = new Map([['a', ok(1)], ['b', ok(2)]]).values() as unknown as Array<Result<number, string>>;

        expect(collect(inputs)).toEqual(expected);
    });

    it('zip reports an invalid left before it returns the Err on the right', () => {
        expect(() => zip(malformed, err('right'))).toThrow(InvalidResultStateError);
        expect(() => zip(err('right'))(malformed)).toThrow(InvalidResultStateError);
    });
});

const neitherOkNorErr = (context: string): string => `ERR_INVALID_RESULT_STATE: Result is neither Ok nor Err (context: ${context})`;

function thrownBy(run: () => unknown): unknown {
    try {
        run();
    } catch (error) {
        return error;
    }
    throw new Error('expected a throw');
}
