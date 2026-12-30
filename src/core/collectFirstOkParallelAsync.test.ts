import { describe, expect, it, vi } from 'vitest';

import type { Result } from './result';
import { err, ok } from './result';
import { InvalidResultStateError } from '../errors';
import { collectFirstOkParallelAsync } from './collectFirstOkParallelAsync';

type Deferred<T> = {
    promise: Promise<T>;
    resolve: (value: T) => void;
    reject: (reason?: unknown) => void;
};

function deferred<T>(): Deferred<T> {
    let resolve!: (value: T) => void;
    let reject!: (reason?: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

// zone.js replaces the global Promise with a class whose `then` rejects a
// native promise, while async functions keep returning native promises.
class PromiseReplacement {
    then(): never {
        throw new TypeError('not a replaced promise');
    }
}

function resultWithThrowingIsOk(): Result<number, string> {
    return new Proxy(ok(1), {
        get(target, key) {
            if (key === 'isOk') return () => { throw new Error('unreadable'); };
            return Reflect.get(target, key, target);
        },
    }) as Result<number, string>;
}

describe('collectFirstOkParallelAsync', () => {
    it('returns the first Ok by completion time (race)', async () => {
        const p1 = deferred<Result<number, string>>();
        const p2 = deferred<Result<number, string>>();

        const pending = collectFirstOkParallelAsync([p1.promise, p2.promise] as const);

        p2.resolve(ok(42));
        const result = await pending;

        expect(result.isOk()).toBe(true);
        if (result.isOk()) {
            const value: number = result.value;
            expect(value).toBe(42);
        }

        p1.resolve(err('error1'));
    });

    it('prefers the first fulfilled Ok over input order', async () => {
        const p1 = deferred<Result<number, string>>();
        const p2 = deferred<Result<number, string>>();

        const pending = collectFirstOkParallelAsync([p1.promise, p2.promise] as const);

        p2.resolve(ok(2));
        p1.resolve(ok(1));

        const result = await pending;

        expect(result.isOk()).toBe(true);
        if (result.isOk()) {
            const value: number = result.value;
            expect(value).toBe(2);
        }
    });

    it('collects Errors in input order if no Ok is found', async () => {
        const p1 = deferred<Result<number, string>>();
        const p2 = deferred<Result<number, string>>();
        const p3 = deferred<Result<number, string>>();

        const pending = collectFirstOkParallelAsync([p1.promise, p2.promise, p3.promise] as const);

        p2.reject('promise error');
        p3.resolve(err('error3'));
        p1.resolve(err('error1'));

        const result = await pending;

        expect(result.isErr()).toBe(true);
        if (result.isErr()) {
            expect(result.error).toEqual(['error1', 'promise error', 'error3']);
        }
    });

    it('supports Thunks', async () => {
        const result = await collectFirstOkParallelAsync([() => err('error1'), () => Promise.resolve(ok(42))] as const);
        expect(result.isOk()).toBe(true);
        if (result.isOk()) {
            const value: number = result.value;
            expect(value).toBe(42);
        }
    });

    it('rethrows malformed fulfilled values as programmer errors', async () => {
        const malformed = Promise.resolve({
            isOk: () => false,
            isErr: () => false,
        }) as unknown as Promise<Result<number, string>>;

        await expect(collectFirstOkParallelAsync([malformed])).rejects.toBeInstanceOf(InvalidResultStateError);
    });

    it('rejects with InvalidResultStateError when a non-Result input is observed before any Ok', async () => {
        const notAResult = Promise.resolve(undefined) as unknown as Promise<Result<number, string>>;

        await expect(
            collectFirstOkParallelAsync([notAResult, Promise.resolve(ok(1))] as const),
        ).rejects.toBeInstanceOf(InvalidResultStateError);
        await expect(
            collectFirstOkParallelAsync([notAResult, Promise.resolve(ok(1))] as const),
        ).rejects.toThrow('input 0 fulfilled with undefined, not a Result');
    });

    it('rejects with InvalidResultStateError when a non-Result input arrives and no Ok wins', async () => {
        const notAResult = Promise.resolve(undefined) as unknown as Promise<Result<number, string>>;

        await expect(
            collectFirstOkParallelAsync([notAResult, Promise.resolve(err('error1'))] as const),
        ).rejects.toBeInstanceOf(InvalidResultStateError);
        await expect(
            collectFirstOkParallelAsync([notAResult, Promise.resolve(err('error1'))] as const),
        ).rejects.toThrow('input 0 fulfilled with undefined, not a Result');
    });

    it('keeps an Ok that won before a non-Result input was observed, without an unhandled rejection', async () => {
        const notAResult = Promise.resolve(undefined) as unknown as Promise<Result<number, string>>;
        const unhandled = vi.fn();
        process.once('unhandledRejection', unhandled);

        const result = await collectFirstOkParallelAsync([Promise.resolve(ok(1)), notAResult] as const);

        expect(result.isOk()).toBe(true);
        if (result.isOk()) {
            expect(result.value).toBe(1);
        }

        await new Promise(resolve => setTimeout(resolve, 0));
        process.removeListener('unhandledRejection', unhandled);
        expect(unhandled).not.toHaveBeenCalled();
    });

    it('keeps an Ok that won before an unreadable input arrives, without an unhandled rejection', async () => {
        const unreadable = deferred<Result<number, string>>();
        const unhandled = vi.fn();
        process.once('unhandledRejection', unhandled);

        const result = await collectFirstOkParallelAsync([Promise.resolve(ok(1)), unreadable.promise]);
        unreadable.resolve(resultWithThrowingIsOk());

        await new Promise(resolve => setTimeout(resolve, 0));
        process.removeListener('unhandledRejection', unhandled);
        expect(result.unwrap()).toBe(1);
        expect(unhandled).not.toHaveBeenCalled();
    });

    it('rejects with the exception of an unreadable input, without an unhandled rejection', async () => {
        const unhandled = vi.fn();
        process.once('unhandledRejection', unhandled);

        const call = collectFirstOkParallelAsync([Promise.resolve(resultWithThrowingIsOk())]);

        await expect(call).rejects.toThrow('unreadable');
        await new Promise(resolve => setTimeout(resolve, 0));
        process.removeListener('unhandledRejection', unhandled);
        expect(unhandled).not.toHaveBeenCalled();
    });

    it('collects the raw rejection reason without errorMapper', async () => {
        const result = await collectFirstOkParallelAsync([
            Promise.reject('promise error'),
            Promise.resolve(err('error2')),
        ] as const);

        expect(result.isErr()).toBe(true);
        if (result.isErr()) {
            expect(result.error).toEqual(['promise error', 'error2']);
        }
    });

    it('maps rejection reasons through errorMapper and leaves Err values untouched', async () => {
        const result = await collectFirstOkParallelAsync(
            [
                Promise.resolve(err('error1')),
                Promise.reject(new Error('down')),
                Promise.resolve(err('error3')),
            ] as const,
            reason => `rejected: ${(reason as Error).message}`,
        );

        expect(result.isErr()).toBe(true);
        if (result.isErr()) {
            expect(result.error).toEqual(['error1', 'rejected: down', 'error3']);
        }
    });

    it('does not call errorMapper when an Ok wins', async () => {
        const errorMapper = vi.fn((error: unknown) => String(error));
        const late = deferred<Result<number, string>>();

        const result = await collectFirstOkParallelAsync([Promise.reject(new Error('early')), Promise.resolve(ok(1)), late.promise], errorMapper);
        late.reject(new Error('late'));
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(result.unwrap()).toBe(1);
        expect(errorMapper).not.toHaveBeenCalled();
    });

    it('does not call errorMapper when a non-Result input rejects the call', async () => {
        const errorMapper = vi.fn((error: unknown) => String(error));
        const notAResult = Promise.resolve(undefined) as unknown as Promise<Result<number, string>>;

        const call = collectFirstOkParallelAsync([Promise.reject(new Error('early')), notAResult], errorMapper);

        await expect(call).rejects.toBeInstanceOf(InvalidResultStateError);
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(errorMapper).not.toHaveBeenCalled();
    });

    it('rethrows errorMapper failures as programmer errors', async () => {
        const bug = new Error('mapper bug');

        await expect(
            collectFirstOkParallelAsync([Promise.reject('promise error')] as const, () => { throw bug; }),
        ).rejects.toBe(bug);
    });

    it('rethrows synchronous thunk errors as programmer errors', async () => {
        const bug = new Error('bug');
        const throwingThunk = () => {
            throw bug;
        };

        await expect(collectFirstOkParallelAsync([throwingThunk])).rejects.toBe(bug);
    });

    it('rethrows a synchronous thunk error even when another input yields Ok', async () => {
        const bug = new Error('bug');
        const throwingThunk = () => {
            throw bug;
        };

        await expect(
            collectFirstOkParallelAsync([throwingThunk, () => Promise.resolve(ok(1))] as const),
        ).rejects.toBe(bug);
    });

    it('abandons already started attempts without an unhandled rejection when a later thunk throws', async () => {
        const bug = new Error('bug');
        const late = deferred<Result<number, string>>();
        const unhandled = vi.fn();
        process.once('unhandledRejection', unhandled);

        await expect(
            collectFirstOkParallelAsync([() => late.promise, () => { throw bug; }] as const),
        ).rejects.toBe(bug);
        late.reject('late rejection');

        await new Promise(resolve => setTimeout(resolve, 0));
        process.removeListener('unhandledRejection', unhandled);
        expect(unhandled).not.toHaveBeenCalled();
    });

    it('handles the late rejection of a promise input behind a thunk that throws', async () => {
        const bug = new Error('bug');
        const late = deferred<Result<number, string>>();
        const unhandled = vi.fn();
        process.once('unhandledRejection', unhandled);

        await expect(
            collectFirstOkParallelAsync([() => { throw bug; }, late.promise] as const),
        ).rejects.toBe(bug);
        late.reject('late rejection');

        await new Promise(resolve => setTimeout(resolve, 0));
        process.removeListener('unhandledRejection', unhandled);
        expect(unhandled).not.toHaveBeenCalled();
    });

    it('handles the late rejection of a native promise after a library replaced the global Promise', async () => {
        const late = deferred<Result<number, string>>();
        const unhandled = vi.fn();
        process.once('unhandledRejection', unhandled);

        vi.stubGlobal('Promise', PromiseReplacement);
        const call = collectFirstOkParallelAsync([late.promise, () => { throw new Error('thunk bug'); }]);
        vi.unstubAllGlobals();
        await expect(call).rejects.toThrow('thunk bug');
        late.reject('late rejection');

        await new Promise(resolve => setTimeout(resolve, 0));
        process.removeListener('unhandledRejection', unhandled);
        expect(unhandled).not.toHaveBeenCalled();
    });

    it('rethrows a synchronous thunk error after a thenable input without a catch method', async () => {
        const bug = new Error('bug');
        const thenable = { then: () => {} } as unknown as Promise<Result<number, string>>;

        await expect(
            collectFirstOkParallelAsync([thenable, () => { throw bug; }] as const),
        ).rejects.toBe(bug);
    });

    it('reads a thenable that claims the Promise tag as a thenable', async () => {
        const thenable = { [Symbol.toStringTag]: 'Promise', then: (resolve: (value: unknown) => void) => resolve(ok(1)) };

        const result = await collectFirstOkParallelAsync([thenable] as never);

        expect(result).toEqual(ok(1));
    });

    it('reads a thenable whose Symbol.toStringTag getter throws as a thenable', async () => {
        const then = (resolve: (value: unknown) => void) => resolve(ok(1));
        const thenable = new Proxy({}, {
            get: (_target, key) => {
                if (key === Symbol.toStringTag) throw new Error('hostile tag');
                return key === 'then' ? then : undefined;
            },
        });

        const result = await collectFirstOkParallelAsync([thenable] as never);

        expect(result).toEqual(ok(1));
    });

    it('reads a Result that an untyped caller passes directly as a fulfilled input', async () => {
        const result = await collectFirstOkParallelAsync([Promise.reject('down'), ok(2)] as never);

        expect(result).toEqual(ok(2));
    });

    it('rejects a plain input that is no Result with InvalidResultStateError', async () => {
        await expect(collectFirstOkParallelAsync([5] as never)).rejects.toBeInstanceOf(InvalidResultStateError);
    });

    it('calls the then of a thenable input once', async () => {
        const then = vi.fn((resolve: (value: unknown) => void) => resolve(ok(3)));

        const result = await collectFirstOkParallelAsync([{ then }] as never);

        expect(result).toEqual(ok(3));
        expect(then).toHaveBeenCalledTimes(1);
    });

    it('does not start a thenable input when a later thunk throws', async () => {
        const bug = new Error('bug');
        const then = vi.fn();

        await expect(collectFirstOkParallelAsync([{ then }, () => { throw bug; }] as never)).rejects.toBe(bug);
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(then).not.toHaveBeenCalled();
    });

    it('handles the late rejection of a thenable that a thunk returned before a later thunk throws', async () => {
        const bug = new Error('bug');
        const inner = deferred<Result<number, string>>();
        const started = { then: (onFulfilled: (value: unknown) => unknown, onRejected: (reason: unknown) => unknown) => inner.promise.then(onFulfilled, onRejected) };
        const unhandled = vi.fn();
        process.once('unhandledRejection', unhandled);

        await expect(collectFirstOkParallelAsync([() => started, () => { throw bug; }] as never)).rejects.toBe(bug);
        inner.reject('late rejection');

        await new Promise(resolve => setTimeout(resolve, 0));
        process.removeListener('unhandledRejection', unhandled);
        expect(unhandled).not.toHaveBeenCalled();
    });
});
