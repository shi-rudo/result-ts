import { describe, expect, it } from 'vitest';

import { InvalidResultStateError } from '../errors';
import { RESULT_BRAND } from './brand';
import { collectAllErrors } from './collectAllErrors';
import { collectFirstOk } from './collectFirstOk';
import { collectFirstOkAsync } from './collectFirstOkAsync';
import { collectFirstOkParallelAsync } from './collectFirstOkParallelAsync';
import { fold } from './fold';
import { foldAsync } from './foldAsync';
import { mapBoth } from './mapBoth';
import { orElse } from './orElse';
import { partition } from './partition';
import { recover, recoverElse } from './recover';
import type { Result } from './result';
import { err, ok } from './result';
import { sequence } from './sequence';
import { sequenceRecord } from './sequenceRecord';
import { swap } from './swap';
import { tap } from './tap';
import { tapAsync } from './tapAsync';
import { toPromise } from './toPromise';
import { tryCatch } from './tryCatch';
import { tryCatchAsync } from './tryCatchAsync';
import { unwrap } from './unwrap';
import { unwrapErr } from './unwrapErr';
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

    it('throws InvalidResultStateError from synchronous operators', () => {
        expect(() => fold<number, string, number>(
            value => value,
            error => error.length,
        )(malformed)).toThrow(InvalidResultStateError);

        expect(() => collectAllErrors([malformed])).toThrow(InvalidResultStateError);
        expect(() => collectFirstOk([malformed])).toThrow(InvalidResultStateError);
        expect(() => mapBoth((value: number) => value + 1, (error: string) => error.length)(malformed)).toThrow(InvalidResultStateError);
        expect(() => orElse(malformed, () => ok(0))).toThrow(InvalidResultStateError);
        expect(() => partition([malformed])).toThrow(InvalidResultStateError);
        expect(() => recover<number, string, number>(0)(malformed)).toThrow(InvalidResultStateError);
        expect(() => recoverElse<number, string, number>(error => error.length)(malformed)).toThrow(InvalidResultStateError);
        expect(() => sequence([malformed])).toThrow(InvalidResultStateError);
        expect(() => sequenceRecord({ value: brandedMalformed })).toThrow(InvalidResultStateError);
        expect(() => swap(malformed)).toThrow(InvalidResultStateError);
        expect(tap<number, string>({})(ok(1))).toEqual(ok(1));
        expect(() => tap<number, string>({})(malformed)).toThrow(InvalidResultStateError);
        expect(() => toPromise(malformed)).toThrow(InvalidResultStateError);
        expect(() => tryCatch(() => 1)(malformed)).toThrow(InvalidResultStateError);
        expect(() => unwrap(malformed)).toThrow(InvalidResultStateError);
        expect(() => unwrapErr(malformed)).toThrow(InvalidResultStateError);
        expect(() => unwrapOrElse(malformed, error => error.length)).toThrow(InvalidResultStateError);
        expect(() => unwrapOrThrow(malformed)).toThrow(InvalidResultStateError);
        expect(() => zip(malformed, ok(1))).toThrow(InvalidResultStateError);
        expect(() => combine(malformed, ok(1))).toThrow(InvalidResultStateError);
        expect(() => combine(ok(1), malformed)).toThrow(InvalidResultStateError);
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

    it('rejects InvalidResultStateError from async operators', async () => {
        await expect(collectFirstOkParallelAsync([])).resolves.toEqual(err([]));
        await expect(foldAsync<number, string, number>(
            async value => value,
            async error => error.length,
        )(malformed)).rejects.toThrow(InvalidResultStateError);

        await expect(tapAsync<number, string>({})(ok(1))).resolves.toEqual(ok(1));
        await expect(tapAsync<number, string>({})(malformed)).rejects.toThrow(InvalidResultStateError);
        await expect(tryCatchAsync(() => 1)(malformed)).rejects.toThrow(InvalidResultStateError);
        await expect(collectFirstOkParallelAsync([Promise.resolve(brandedMalformed)])).rejects.toThrow(InvalidResultStateError);
        await expect(collectFirstOkParallelAsync([Promise.resolve(brandedMalformed)])).rejects.toThrow('Result is neither Ok nor Err');
        await expect(collectFirstOkAsync([Promise.resolve(brandedMalformed)])).rejects.toThrow('Result is neither Ok nor Err');
    });
});
