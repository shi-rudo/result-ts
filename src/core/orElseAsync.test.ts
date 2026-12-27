import { describe, expect, it, vi } from 'vitest';

import { err, ok, type Result } from './result';
import { InvalidResultStateError } from '../errors';
import { orElseAsync } from './orElseAsync';

describe('orElseAsync', () => {
    it('returns the original Ok and does not call the fallback', async () => {
        const source: Result<number, string> = ok(1);
        const fallback = vi.fn(async () => ok(99));

        const result = await orElseAsync(source, fallback);

        expect(result).toBe(source);
        expect(fallback).not.toHaveBeenCalled();
    });

    it('awaits the Result of the fallback, which gets the error', async () => {
        const result = await orElseAsync(err('offline'), async error => ok(`cached after ${error}`));

        expect(result).toEqual(ok('cached after offline'));
    });

    it('returns the Err of the fallback', async () => {
        const result = await orElseAsync(err('offline'), async () => err('no cache'));

        expect(result).toEqual(err('no cache'));
    });

    it('works in an async pipe with an async and with a synchronous fallback', async () => {
        const source: Result<number, string> = err('offline');

        await expect(source.pipeAsync(orElseAsync(async () => ok(7)))).resolves.toEqual(ok(7));
        await expect(source.pipeAsync(orElseAsync(() => ok(8)))).resolves.toEqual(ok(8));
    });

    it('rejects with the reason of a fallback that rejects', async () => {
        const reason = new Error('bug');

        await expect(orElseAsync(err('offline'), async () => { throw reason; })).rejects.toBe(reason);
    });

    it('rejects for malformed Result values', async () => {
        const malformed = { isOk: () => false, isErr: () => false } as unknown as Result<number, string>;

        await expect(orElseAsync(malformed, async () => ok(0))).rejects.toBeInstanceOf(InvalidResultStateError);
        await expect(orElseAsync(async () => ok(0))(malformed)).rejects.toBeInstanceOf(InvalidResultStateError);
    });
});
