import { describe, expect, it, vi } from 'vitest';

import {
    collectFirstOkAsync,
    collectFirstOkParallelAsync,
    err,
    fromPromise,
    ok,
    task,
    tryAsync,
    tryCatchAsync,
    tryMapAsync,
    type Result,
} from '../index';

type ErrorMapper = (error: unknown) => string | PromiseLike<string>;

const down = new Error('down');
const failing = async (): Promise<number> => { throw down; };
const rejectingAttempt = async (): Promise<Result<number, string>> => { throw down; };
const source = ok<number, string>(1);

const calls: Array<[name: string, call: (errorMapper: ErrorMapper) => Promise<Result<unknown, unknown>>, expected: unknown]> = [
    ['fromPromise', errorMapper => fromPromise(failing(), errorMapper), 'mapped: down'],
    ['tryAsync', errorMapper => tryAsync(failing, errorMapper), 'mapped: down'],
    ['tryCatchAsync', errorMapper => source.pipeAsync(tryCatchAsync(failing, errorMapper)), 'mapped: down'],
    ['tryMapAsync', errorMapper => source.pipeAsync(tryMapAsync(failing, errorMapper)), 'mapped: down'],
    ['task with a body that throws', errorMapper => task(async function* () { return await failing(); }, errorMapper), 'mapped: down'],
    ['task with a makeGenerator that throws', errorMapper => task((): Generator<never, number> => { throw down; }, errorMapper), 'mapped: down'],
    ['task with a rejected return value', errorMapper => task(function* () { return failing(); }, errorMapper), 'mapped: down'],
    ['task with a finally block that throws', errorMapper => task(function* () {
        try {
            yield* err('pending');
        } finally {
            throw down;
        }
    }, errorMapper), 'mapped: down'],
    ['collectFirstOkAsync', errorMapper => collectFirstOkAsync([rejectingAttempt], errorMapper), ['mapped: down']],
    ['collectFirstOkParallelAsync', errorMapper => collectFirstOkParallelAsync([rejectingAttempt], errorMapper), ['mapped: down']],
];

describe.each(calls)('async errorMapper of %s', (_name, call, expected) => {
    it('puts the value that the promise of the mapper fulfils with into the Err', async () => {
        const result = await call(async error => `mapped: ${(error as Error).message}`);

        expect(result).toEqual(err(expected));
    });

    it('rejects the call when the promise of the mapper rejects', async () => {
        const bug = new Error('mapper bug');

        await expect(call(async () => { throw bug; })).rejects.toBe(bug);
    });

    it('still accepts a mapper that returns a plain value', async () => {
        const result = await call(error => `mapped: ${(error as Error).message}`);

        expect(result).toEqual(err(expected));
    });
});

describe('a rejection reason that is a thenable', () => {
    const then = vi.fn();
    const lazyQuery = { then };
    const rejectWithQuery = async (): Promise<number> => { throw lazyQuery; };

    it('stays in the Err without errorMapper, and its then() is never called', async () => {
        const results = [
            await fromPromise(rejectWithQuery()),
            await tryAsync(rejectWithQuery),
            await source.pipeAsync(tryCatchAsync(rejectWithQuery)),
            await source.pipeAsync(tryMapAsync(rejectWithQuery)),
        ];

        for (const result of results) expect(result.unwrapErr()).toBe(lazyQuery);

        const rejectingWithQuery = async (): Promise<Result<number, string>> => { throw lazyQuery; };
        expect((await collectFirstOkAsync([rejectingWithQuery])).unwrapErr()[0]).toBe(lazyQuery);
        expect((await collectFirstOkParallelAsync([rejectingWithQuery])).unwrapErr()[0]).toBe(lazyQuery);
        expect(then).not.toHaveBeenCalled();
    });
});

describe('an errorMapper that returns a thenable', () => {
    it.each(calls)('is awaited in %s like one that returns a promise', async (_name, call, expected) => {
        const thenable: PromiseLike<string> = { then: (...handlers) => Promise.resolve('mapped: down').then(...handlers) };

        expect(await call(() => thenable)).toEqual(err(expected));
    });
});

describe('several async error mappers', () => {
    it('run one after the other in collectFirstOkAsync, before the next input starts', async () => {
        const log: string[] = [];
        const attempt = (name: string) => async (): Promise<Result<number, string>> => {
            log.push(`start ${name}`);
            throw name;
        };

        await collectFirstOkAsync([attempt('a'), attempt('b')], async name => {
            await Promise.resolve();
            log.push(`mapped ${String(name)}`);
        });

        expect(log).toEqual(['start a', 'mapped a', 'start b', 'mapped b']);
    });

    it('run at the same time in collectFirstOkParallelAsync, and the errors keep the input order', async () => {
        const started: unknown[] = [];
        let releaseFirst!: () => void;
        const firstReleased = new Promise<void>(resolve => { releaseFirst = resolve; });

        const result = await collectFirstOkParallelAsync(
            [Promise.reject('a'), Promise.resolve(err<string, number>('b')), Promise.reject('c')],
            async reason => {
                started.push(reason);
                if (reason === 'a') await firstReleased;
                else releaseFirst();
                return `mapped ${String(reason)}`;
            },
        );

        expect(started).toEqual(['a', 'c']);
        expect(result.unwrapErr()).toEqual(['mapped a', 'b', 'mapped c']);
    });

    it('cause no unhandled rejection in collectFirstOkParallelAsync when more than one rejects', async () => {
        const unhandled = vi.fn();
        process.on('unhandledRejection', unhandled);

        const call = collectFirstOkParallelAsync([Promise.reject('a'), Promise.reject('b')], async reason => { throw reason; });

        await expect(call).rejects.toBe('a');
        await new Promise(resolve => setTimeout(resolve, 0));
        process.removeListener('unhandledRejection', unhandled);
        expect(unhandled).not.toHaveBeenCalled();
    });

    it('do not start in collectFirstOkParallelAsync after one throws synchronously', async () => {
        const mapped: unknown[] = [];

        const call = collectFirstOkParallelAsync(
            [Promise.reject('a'), Promise.reject('b'), Promise.reject('c')],
            (reason): string => {
                mapped.push(reason);
                throw reason;
            },
        );

        await expect(call).rejects.toBe('a');
        expect(mapped).toEqual(['a']);
    });

    it('cause no unhandled rejection when one rejects and a later one throws synchronously', async () => {
        const unhandled = vi.fn();
        process.on('unhandledRejection', unhandled);

        const call = collectFirstOkParallelAsync([Promise.reject('a'), Promise.reject('b')], (reason): Promise<string> => {
            if (reason === 'a') return Promise.reject(reason);
            throw reason;
        });

        await expect(call).rejects.toBe('b');
        await new Promise(resolve => setTimeout(resolve, 0));
        process.removeListener('unhandledRejection', unhandled);
        expect(unhandled).not.toHaveBeenCalled();
    });
});
