import { describe, expect, it, vi } from 'vitest';

import { err, ok, type Result } from './result';
import { InvalidResultStateError } from '../errors';
import { recoverElseAsync } from './recoverElseAsync';

describe('recoverElseAsync', () => {
    it('keeps an Ok and does not call the fallback', async () => {
        const source: Result<number, string> = ok(1);
        const fallback = vi.fn(async () => 99);

        const result = await source.pipeAsync(recoverElseAsync(fallback));

        expect(result).toBe(source);
        expect(fallback).not.toHaveBeenCalled();
    });

    it('converts an Err to an Ok with the awaited fallback, which gets the error', async () => {
        const source: Result<number, string> = err('offline');

        const result = await source.pipeAsync(recoverElseAsync(async error => error.length));

        expect(result).toEqual(ok(7));
    });

    it('accepts a synchronous fallback', async () => {
        const source: Result<number, string> = err('offline');

        await expect(source.pipeAsync(recoverElseAsync(() => 0))).resolves.toEqual(ok(0));
    });

    it('rejects with the reason of a fallback that rejects', async () => {
        const reason = new Error('bug');

        await expect(recoverElseAsync(async () => { throw reason; })(err('offline'))).rejects.toBe(reason);
    });

    it('rejects for malformed Result values', async () => {
        const malformed = { isOk: () => false, isErr: () => false } as unknown as Result<number, string>;

        await expect(recoverElseAsync(async () => 0)(malformed)).rejects.toBeInstanceOf(InvalidResultStateError);
    });
});
