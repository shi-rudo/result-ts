import { describe, expect, it, vi } from 'vitest';

import { Result, ok, err } from './result';
import { InvalidResultStateError } from '../errors';
import { tapAsync } from './tapAsync';

describe('tapAsync', () => {
    it('executes ok callback on Ok', async () => {
        const callback = vi.fn();
        const result = ok(42);
        const tapped = await result.pipeAsync(tapAsync({ ok: callback }));

        expect(tapped).toBe(result); // Gleiche Instanz
        expect(callback).toHaveBeenCalledWith(42);
    });

    it('executes err callback on Err', async () => {
        const callback = vi.fn();
        const result = err('error');
        const tapped = await result.pipeAsync(tapAsync({ err: callback }));

        expect(tapped).toBe(result); // Gleiche Instanz
        expect(callback).toHaveBeenCalledWith('error');
    });

    it('executes async callbacks', async () => {
        const callback = vi.fn(async (value) => {
            await Promise.resolve();
            return value * 2;
        });

        const result = ok(21);
        await result.pipeAsync(tapAsync({ ok: async (v) => { await callback(v); return Promise.resolve(); } }));

        expect(callback).toHaveBeenCalledWith(21);
    });

    it.each([
        ['ok', ok<number, string>(42)],
        ['err', err<string, number>('error')],
    ])('waits until the async %s callback is done', async (_state, source) => {
        const events: string[] = [];
        const callback = async (): Promise<void> => {
            await new Promise(resolve => setTimeout(resolve, 0));
            events.push('callback done');
        };

        await tapAsync<number, string>({ ok: callback, err: callback })(source);
        events.push('tapAsync done');

        expect(events).toEqual(['callback done', 'tapAsync done']);
    });

    it.each([
        ['ok', ok<number, string>(42)],
        ['err', err<string, number>('error')],
    ])('rejects when the async %s callback rejects', async (_state, source) => {
        const failure = new Error('audit log is down');
        const callback = async (): Promise<void> => { throw failure; };

        await expect(tapAsync<number, string>({ ok: callback, err: callback })(source)).rejects.toBe(failure);
    });

    it('works in async pipe chains', async () => {
        const seen: string[] = [];
        const result = await ok(2).pipeAsync(
            tapAsync({ ok: async (v) => { seen.push(`start:${v}`); return Promise.resolve(); } }),
            (r) => Promise.resolve(r),
            tapAsync({ ok: async (v) => { seen.push(`end:${v}`); return Promise.resolve(); } })
        );

        expect(seen).toEqual(['start:2', 'end:2']);
    });

    it('skips callbacks if not defined', async () => {
        const okCallback = vi.fn();
        const errCallback = vi.fn();

        const okResult = ok(42);
        const errResult = err('error');

        // Nur ok callback definiert
        await okResult.pipeAsync(tapAsync({ ok: okCallback }));
        expect(okCallback).toHaveBeenCalledWith(42);

        await errResult.pipeAsync(tapAsync({ ok: okCallback }));
        expect(okCallback).toHaveBeenCalledTimes(1); // Immer noch nur 1 Aufruf

        // Nur err callback definiert
        await errResult.pipeAsync(tapAsync({ err: errCallback }));
        expect(errCallback).toHaveBeenCalledWith('error');
    });

    it('rejects for malformed Result values', async () => {
        const malformed = {
            isOk: () => false,
            isErr: () => false,
        } as unknown as Result<number, string>;

        await expect(tapAsync({ ok: vi.fn(), err: vi.fn() })(malformed)).rejects.toBeInstanceOf(InvalidResultStateError);
    });
});
