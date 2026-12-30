import { describe, expect, it } from 'vitest';

import type { Result } from './index';
import { err, ok, Result as ResultClass } from './index';
import { task } from './task';
import {
    ERR_TASK_YIELD_NOT_RESULT,
    InvalidResultStateError,
    TaskYieldNotResultError,
} from './errors';
import { RESULT_BRAND } from './core/brand';

describe('task (Do-Notation)', () => {
    describe('Basic functionality', () => {
        it('unwraps Ok via yield* and wraps return in Ok', async () => {
            const out = await task(function* () {
                const a = yield* ok(1);
                const b = yield* ok(a + 1);
                return b * 2;
            });

            expect(out.isOk()).toBe(true);
            if (out.isOk()) {
                expect(out.value).toBe(4);
            }
        });

        it('single yield* works', async () => {
            const out = await task(function* () {
                return yield* ok(42);
            });

            expect(out.isOk()).toBe(true);
            if (out.isOk()) {
                expect(out.value).toBe(42);
            }
        });

        it('no yields, just return works', async () => {
            const out = await task(function* () {
                return 42;
            });

            expect(out.isOk()).toBe(true);
            if (out.isOk()) {
                expect(out.value).toBe(42);
            }
        });

        it('empty generator works', async () => {
            const out = await task(function* () {
                // No yields, no return
            });

            expect(out.isOk()).toBe(true);
            if (out.isOk()) {
                expect(out.value).toBe(undefined);
            }
        });
    });

    describe('Error handling and short-circuiting', () => {
        it('short-circuits on first Err and runs finally', async () => {
            let cleaned = false;

            const out = await task(function* () {
                try {
                    const a = yield* ok(1);
                    const _b = yield* err<string, number>('boom');
                    return a;
                } finally {
                    cleaned = true;
                }
            });

            expect(cleaned).toBe(true);
            expect(out.isErr()).toBe(true);
            if (out.isErr()) {
                expect(out.error).toBe('boom');
            }
        });

        it('short-circuits in middle of chain', async () => {
            let executed = false;

            const out = await task(function* () {
                const a = yield* ok(1);
                const b = yield* ok(2);
                const _c = yield* err('fail');
                executed = true; // Should not execute
                const d = yield* ok(4);
                return a + b + d;
            });

            expect(executed).toBe(false);
            expect(out.isErr()).toBe(true);
            if (out.isErr()) {
                expect(out.error).toBe('fail');
            }
        });

        it('multiple finally blocks execute in reverse order', async () => {
            const log: string[] = [];

            const out = await task(function* () {
                try {
                    try {
                        const a = yield* ok(1);
                        const _b = yield* err('fail');
                        return a;
                    } finally {
                        log.push('inner finally');
                    }
                } finally {
                    log.push('outer finally');
                }
            });

            expect(log).toEqual(['inner finally', 'outer finally']);
            expect(out.isErr()).toBe(true);
        });
    });

    describe('Async generators', () => {
        it('also works with async generator', async () => {
            const out = await task(async function* () {
                const a = yield* ok(1);
                await Promise.resolve();
                const b = yield* ok(a + 1);
                return b;
            });

            expect(out.isOk()).toBe(true);
            if (out.isOk()) {
                expect(out.value).toBe(2);
            }
        });

        it('mixed sync and async operations in generator', async () => {
            const out = await task(async function* () {
                const a = yield* ok(1);
                await new Promise(resolve => setTimeout(resolve, 1));
                const b = yield* ok(a + 1);
                const c = yield* ok(b + 1); // sync
                await Promise.resolve();
                return c;
            });

            expect(out.isOk()).toBe(true);
            if (out.isOk()) {
                expect(out.value).toBe(3);
            }
        });
    });

    describe('Type inference', () => {
        it('infers error union from yielded Results', async () => {
            type DbError = { readonly _tag: 'DbError' };
            type ValidationError = { readonly _tag: 'ValidationError' };

            const out = await task(async function* () {
                const a = yield* ok<number, DbError>(1);
                const b = yield* ok<string, ValidationError>('x');
                return { a, b } as const;
            });

            const typed: Result<{ readonly a: number; readonly b: string }, DbError | ValidationError> = out;
            expect(typed.isOk()).toBe(true);
        });

        it('handles complex nested types', async () => {
            type ComplexError = { code: number; message: string };

            const out = await task(function* () {
                const data = yield* ok<{ items: number[] }, ComplexError>({ items: [1, 2, 3] });
                return data.items.length;
            });

            const typed: Result<number, ComplexError> = out;
            expect(typed.isOk()).toBe(true);
            if (typed.isOk()) {
                expect(typed.value).toBe(3);
            }
        });
    });

    describe('Result returns and double-wrap prevention', () => {
        it('returns returned Result directly (no double wrap)', async () => {
            const out = await task(function* () {
                return ResultClass.err('boom');
            });
            expect(out.isErr()).toBe(true);
            if (out.isErr()) expect(out.error).toBe('boom');
        });

        it('returned Ok Result is not double-wrapped', async () => {
            const out = await task(function* () {
                return ok(42);
            });
            expect(out.isOk()).toBe(true);
            if (out.isOk()) expect(out.value).toBe(42);
        });

        it('can return complex Result types', async () => {
            type CustomError = { type: 'Custom'; details: string };

            const out = await task(function* () {
                return ResultClass.err<CustomError, number>({ type: 'Custom', details: 'test' });
            });

            expect(out.isErr()).toBe(true);
            if (out.isErr()) {
                expect(out.error).toEqual({ type: 'Custom', details: 'test' });
            }
        });
    });

    describe('Exception handling via onThrow', () => {
        it('can map exceptions to Err via onThrow', async () => {
            type Thrown = { readonly _tag: 'Thrown' };

            const out = await task(
                function* () {
                    throw new Error('boom');
                },
                (_error): Thrown => ({ _tag: 'Thrown' })
            );

            expect(out.isErr()).toBe(true);
            if (out.isErr()) {
                const error = out.error as Thrown;
                expect(error._tag).toBe('Thrown');
            }
        });

        it('onThrow can map different error types', async () => {
            const out = await task(
                function* () {
                    throw 'string error';
                },
                (error) => ({ mapped: true, original: error })
            );

            expect(out.isErr()).toBe(true);
            if (out.isErr()) {
                expect(out.error).toEqual({ mapped: true, original: 'string error' });
            }
        });

        it('maps an exception of the function that creates the generator', async () => {
            const out = await task((): Generator<never, number> => { throw 'no generator'; }, error => ({ mapped: error }));

            expect(out).toEqual(err({ mapped: 'no generator' }));
        });

        it('rethrows an exception of the function that creates the generator without onThrow', async () => {
            await expect(task((): Generator<never, number> => { throw 'no generator'; })).rejects.toBe('no generator');
        });

        it('without onThrow, exceptions are rethrown', async () => {
            await expect(task(function* () {
                yield* ok(1);
                throw new Error('test');
            })).rejects.toThrow('test');
        });
    });

    describe('Advanced patterns', () => {
        it('supports nested generator calls', async () => {
            function* innerGen() {
                const x = yield* ok(10);
                return x * 2;
            }

            const out = await task(function* () {
                const a = yield* ok(1);
                const b = yield* innerGen();
                return a + b;
            });

            expect(out.isOk()).toBe(true);
            if (out.isOk()) {
                expect(out.value).toBe(21); // 1 + (10 * 2)
            }
        });

        it('handles early returns correctly', async () => {
            let executed = false;

            const out = await task(function* () {
                const a = yield* ok(1);
                if (a > 0) {
                    return 42; // Early return
                }
                executed = true; // Should not execute
                const b = yield* ok(2);
                return a + b;
            });

            expect(executed).toBe(false);
            expect(out.isOk()).toBe(true);
            if (out.isOk()) {
                expect(out.value).toBe(42);
            }
        });

        it('complex error recovery pattern', async () => {
            const out = await task(function* () {
                const a = yield* ok(1);
                const b = yield* err('first error');

                // This should not execute due to short-circuiting
                const c = yield* ok(a + b);
                return c;
            });

            expect(out.isErr()).toBe(true);
            if (out.isErr()) {
                expect(out.error).toBe('first error');
            }
        });

        it('very long chain of yields works', async () => {
            const out = await task(function* () {
                const a = yield* ok(1);
                const b = yield* ok(a + 1);
                const c = yield* ok(b + 1);
                const d = yield* ok(c + 1);
                const e = yield* ok(d + 1);
                const f = yield* ok(e + 1);
                const g = yield* ok(f + 1);
                const h = yield* ok(g + 1);
                const i = yield* ok(h + 1);
                const j = yield* ok(i + 1);
                return j;
            });

            expect(out.isOk()).toBe(true);
            if (out.isOk()) {
                expect(out.value).toBe(10); // Started at 1, added 1 nine times
            }
        });
    });

    describe('Edge cases', () => {
        it('handles undefined and null values', async () => {
            const out1 = await task(function* () {
                return yield* ok(undefined);
            });
            expect(out1.isOk()).toBe(true);
            if (out1.isOk()) expect(out1.value).toBe(undefined);

            const out2 = await task(function* () {
                return yield* ok(null);
            });
            expect(out2.isOk()).toBe(true);
            if (out2.isOk()) expect(out2.value).toBe(null);
        });

        it('works with zero and false values', async () => {
            const out = await task(function* () {
                const a = yield* ok(0);
                const b = yield* ok(false);
                return { a, b };
            });

            expect(out.isOk()).toBe(true);
            if (out.isOk()) {
                expect(out.value).toEqual({ a: 0, b: false });
            }
        });

        it('handles empty objects and arrays', async () => {
            const out = await task(function* () {
                const a = yield* ok({});
                const b = yield* ok([]);
                return { a, b };
            });

            expect(out.isOk()).toBe(true);
            if (out.isOk()) {
                expect(out.value).toEqual({ a: {}, b: [] });
            }
        });

        it('throws TaskYieldNotResultError when yielding non-Result value', async () => {
            let caughtError: unknown;
            try {
                await task(function* () {
                    yield 42; // Not a Result!
                });
            } catch (error) {
                caughtError = error;
            }

            expect(caughtError).toBeInstanceOf(TaskYieldNotResultError);
            expect((caughtError as TaskYieldNotResultError).code).toBe(ERR_TASK_YIELD_NOT_RESULT);
            expect((caughtError as TaskYieldNotResultError).message).toContain(
                'task() expected yielded values to be Result. Use `yield*` on a Result.'
            );
        });

        it('runs finally before throwing TaskYieldNotResultError', async () => {
            let cleaned = false;
            let caughtError: unknown;

            try {
                await task(function* () {
                    try {
                        yield 42; // Not a Result!
                    } finally {
                        cleaned = true;
                    }
                });
            } catch (error) {
                caughtError = error;
            }

            expect(cleaned).toBe(true);
            expect(caughtError).toBeInstanceOf(TaskYieldNotResultError);
        });

        it('runs finally before throwing InvalidResultStateError', async () => {
            const malformedResult = {
                [RESULT_BRAND]: true,
                _tag: 'Ok',
                value: 1,
                isOk: () => false,
                isErr: () => false,
            } as unknown as Result<number, string>;

            let cleaned = false;

            await expect(task(function* () {
                try {
                    yield malformedResult as never;
                } finally {
                    cleaned = true;
                }
            })).rejects.toThrow(InvalidResultStateError);

            expect(cleaned).toBe(true);
        });

        it('handles iterator.return() throwing with onThrow', async () => {
            // Create a generator that throws when return() is called
            const generator = function* () {
                const a = yield* ok(1);
                const _b = yield* err('error');
                return a;
            };
            
            const iterator = generator();
            // Override return() to throw
            const originalReturn = iterator.return.bind(iterator);
            iterator.return = function(value: unknown) {
                throw new Error('Iterator return failed');
            };
            
            const makeGenerator = () => iterator as any;
            
            const out = await task(
                makeGenerator,
                (error) => ({ mapped: true, original: String(error) })
            );

            // The error from iterator.return() should be caught and mapped
            expect(out.isErr()).toBe(true);
            if (out.isErr()) {
                expect(out.error).toEqual({ mapped: true, original: 'Error: Iterator return failed' });
            }
        });

        it('handles iterator.return() throwing without onThrow', async () => {
            // Create a generator that throws when return() is called
            const generator = function* () {
                const a = yield* ok(1);
                const _b = yield* err('error');
                return a;
            };
            
            const iterator = generator();
            // Override return() to throw
            iterator.return = function(value: unknown) {
                throw new Error('Iterator return failed');
            };
            
            const makeGenerator = () => iterator as any;

            // Without onThrow, the error should be rethrown
            await expect(
                task(makeGenerator)
            ).rejects.toThrow('Iterator return failed');
        });

        it('handles exception during return value await with onThrow', async () => {
            // Test the catch block when awaiting the return value throws
            const generator = function* () {
                yield* ok(1);
                // Return a promise that rejects
                return Promise.reject(new Error('Return value failed'));
            };
            
            const out = await task(
                generator,
                (error) => ({ mapped: true, original: String(error) })
            );

            expect(out.isErr()).toBe(true);
            if (out.isErr()) {
                expect(out.error).toEqual({ mapped: true, original: 'Error: Return value failed' });
            }
        });

        it('handles exception during return value await without onThrow', async () => {
            // Test the catch block when awaiting the return value throws
            const generator = function* () {
                yield* ok(1);
                // Return a promise that rejects
                return Promise.reject(new Error('Return value failed'));
            };
            
            // Without onThrow, the error should be rethrown
            await expect(
                task(generator)
            ).rejects.toThrow('Return value failed');
        });

        it('rejects malformed Result-like values', async () => {
            const malformedResult = {
                isOk: () => false,
                isErr: () => false,
                value: undefined,
                error: undefined,
            } as unknown as Result<number, string>;

            let caughtError: unknown;
            try {
                await task(function* () {
                    yield malformedResult as any;
                });
            } catch (error) {
                caughtError = error;
            }

            expect(caughtError).toBeInstanceOf(TaskYieldNotResultError);
            expect((caughtError as TaskYieldNotResultError).code).toBe(ERR_TASK_YIELD_NOT_RESULT);
            expect((caughtError as TaskYieldNotResultError).yieldedValue).toBe(malformedResult);
        });

        it('throws InvalidResultStateError when a branded Result has inconsistent state', async () => {
            const malformedResult = {
                [RESULT_BRAND]: true,
                _tag: 'Ok',
                value: 1,
                isOk: () => false,
                isErr: () => false,
            } as unknown as Result<number, string>;

            await expect(task(function* () {
                yield malformedResult as never;
            })).rejects.toThrow(InvalidResultStateError);
        });

        it('handles iterator without return() method', async () => {
            // Create a custom iterator without return() method
            const customIterator = {
                next() {
                    return { done: false, value: err('error') };
                },
                // No return() method
            };
            
            const makeGenerator = () => customIterator as any;
            
            const out = await task(makeGenerator);
            
            // Should handle gracefully even without return() method
            expect(out.isErr()).toBe(true);
            if (out.isErr()) {
                expect(out.error).toBe('error');
            }
        });
    });
});

describe('task() cleanup edge cases (result-ts-c55, result-ts-157)', () => {
    it('routes cleanup errors through onThrow on the yield-not-a-Result path', async () => {
        const cleanupError = new Error('cleanup failed');

        const out = await task(
            function* () {
                try {
                    yield 42 as never; // Not a Result — triggers cleanup before TaskYieldNotResultError
                } finally {
                    // eslint-disable-next-line no-unsafe-finally
                    throw cleanupError;
                }
            },
            error => ({ mapped: true, original: error })
        );

        expect(out.isErr()).toBe(true);
        if (out.isErr()) {
            expect(out.error).toEqual({ mapped: true, original: cleanupError });
        }
    });

    it('rethrows cleanup errors on the yield-not-a-Result path without onThrow', async () => {
        const cleanupError = new Error('cleanup failed');

        await expect(task(function* () {
            try {
                yield 42 as never;
            } finally {
                // eslint-disable-next-line no-unsafe-finally
                throw cleanupError;
            }
        })).rejects.toBe(cleanupError);
    });

    it('drives finally blocks containing yield to completion on Err short-circuit', async () => {
        const log: string[] = [];

        const out = await task(function* () {
            try {
                yield* err('boom');
                return 1;
            } finally {
                log.push('before yield');
                yield ok(99) as never;
                log.push('after yield');
            }
        });

        expect(out.isErr()).toBe(true);
        if (out.isErr()) expect(out.error).toBe('boom');
        expect(log).toEqual(['before yield', 'after yield']);
    });

    it('drives async finally blocks containing yield to completion', async () => {
        const log: string[] = [];

        const out = await task(async function* () {
            try {
                yield* err('boom');
                return 1;
            } finally {
                log.push('before yield');
                yield ok(99) as never;
                log.push('after yield');
            }
        });

        expect(out.isErr()).toBe(true);
        if (out.isErr()) expect(out.error).toBe('boom');
        expect(log).toEqual(['before yield', 'after yield']);
    });
});

describe('task() yield protocol inside finally blocks (result-ts-46w)', () => {
    it('sends the Ok value back to a yield* inside finally on Err short-circuit', async () => {
        const log: string[] = [];

        const out = await task(function* () {
            try {
                yield* err('first');
                return 1;
            } finally {
                const conn = yield* ok({ close: () => log.push('closed') });
                conn.close();
            }
        });

        expect(out.isErr()).toBe(true);
        if (out.isErr()) expect(out.error).toBe('first');
        expect(log).toEqual(['closed']);
    });

    it('sends the Ok value back to a yield* inside an async finally on Err short-circuit', async () => {
        const log: string[] = [];

        const out = await task(async function* () {
            try {
                yield* err('first');
                return 1;
            } finally {
                const conn = yield* ok({ close: () => log.push('closed') });
                conn.close();
            }
        });

        expect(out.isErr()).toBe(true);
        if (out.isErr()) expect(out.error).toBe('first');
        expect(log).toEqual(['closed']);
    });

    it('keeps the original Err when a yield* inside finally succeeds, also with onThrow', async () => {
        const out = await task(
            function* () {
                try {
                    yield* err('first');
                    return 1;
                } finally {
                    const conn = yield* ok({ close: () => undefined });
                    conn.close();
                }
            },
            error => ({ mapped: String(error) })
        );

        expect(out.isErr()).toBe(true);
        if (out.isErr()) expect(out.error).toBe('first');
    });

    it('an Err yielded inside finally replaces the pending Err and skips the rest of that finally', async () => {
        const log: string[] = [];

        const out = await task(function* () {
            try {
                yield* err('first');
                return 1;
            } finally {
                yield* err('second');
                log.push('after second');
            }
        });

        expect(out.isErr()).toBe(true);
        if (out.isErr()) expect(out.error).toBe('second');
        expect(log).toEqual([]);
    });

    it('an Err yielded inside an inner finally still runs the outer finally', async () => {
        const log: string[] = [];

        const out = await task(function* () {
            try {
                try {
                    yield* err('first');
                    return 1;
                } finally {
                    yield* err('second');
                }
            } finally {
                log.push('outer finally');
            }
        });

        expect(out.isErr()).toBe(true);
        if (out.isErr()) expect(out.error).toBe('second');
        expect(log).toEqual(['outer finally']);
    });

    it('sends the Ok value back to a yield* inside finally on the yield-not-a-Result path', async () => {
        const log: string[] = [];

        await expect(task(function* () {
            try {
                yield 42 as never;
            } finally {
                const value = yield* ok('cleanup value');
                log.push(value);
            }
        })).rejects.toBeInstanceOf(TaskYieldNotResultError);
        expect(log).toEqual(['cleanup value']);
    });

    it('a non-Result yielded inside finally throws TaskYieldNotResultError after the outer finally', async () => {
        const log: string[] = [];

        await expect(task(function* () {
            try {
                try {
                    yield* err('first');
                    return 1;
                } finally {
                    yield 42 as never;
                }
            } finally {
                log.push('outer finally');
            }
        })).rejects.toBeInstanceOf(TaskYieldNotResultError);
        expect(log).toEqual(['outer finally']);
    });
});

describe('task() when a finally block completes the generator itself', () => {
    it('returns the Ok of a later attempt when finally continues a retry loop', async () => {
        let attempts = 0;

        const result = await task(function* () {
            while (true) {
                attempts++;
                try {
                    return yield* attempts < 3 ? err('flaky') : ok(attempts);
                } finally {
                    if (attempts < 3) continue;
                }
            }
        });

        expect(attempts).toBe(3);
        expect(result.unwrap()).toBe(3);
    });

    it('a Result returned from finally replaces the pending Err', async () => {
        const withOk = await task(function* () {
            try {
                yield* err('failed');
            } finally {
                return ok('fallback');
            }
        });
        const withErr = await task(async function* () {
            try {
                yield* err('failed');
            } finally {
                return err('cleanup failed');
            }
        });

        expect(withOk.unwrap()).toBe('fallback');
        expect(withErr.unwrapErr()).toBe('cleanup failed');
    });

    it('a retry loop without a value reports the success of a later attempt with ok()', async () => {
        let attempts = 0;

        const result = await task(function* () {
            while (true) {
                attempts++;
                try {
                    yield* attempts < 2 ? err('flaky') : ok();
                    return ok();
                } finally {
                    if (attempts < 2) continue;
                }
            }
        });

        expect(result.isOk()).toBe(true);
    });

    it('a plain value returned from finally replaces the pending Err', async () => {
        const result = await task(function* () {
            try {
                yield* err('failed');
            } finally {
                return 'fallback';
            }
        });

        expect(result.unwrap()).toBe('fallback');
    });

    it('a return after a yield* inside finally replaces the pending Err', async () => {
        const result = await task(function* () {
            try {
                yield* err('failed');
            } finally {
                const status = yield* ok('closed');
                return status;
            }
        });

        expect(result.unwrap()).toBe('closed');
    });

    it('passes the rejection of a promise returned from finally to onThrow', async () => {
        const result = await task(
            function* () {
                try {
                    yield* err('failed');
                } finally {
                    return Promise.reject(new Error('cleanup rejected'));
                }
            },
            error => (error as Error).message
        );

        expect(result.unwrapErr()).toBe('cleanup rejected');
    });

    it('waits for the cleanup of an async generator after an Err in finally', async () => {
        const events: string[] = [];

        const result = await task(async function* () {
            try {
                yield* err('failed');
            } finally {
                try {
                    yield* err('cleanup failed');
                } finally {
                    await new Promise(resolve => setTimeout(resolve, 0));
                    events.push('released');
                }
            }
        });

        expect(result.unwrapErr()).toBe('cleanup failed');
        expect(events).toEqual(['released']);
    });

    it('keeps the pending Err when finally returns without a value', async () => {
        const result = await task(function* () {
            try {
                yield* err('failed');
            } finally {
                return;
            }
        });

        expect(result.unwrapErr()).toBe('failed');
    });

    it('keeps the pending Err when a delegated iterator drops the return value', async () => {
        let released = false;
        // Iterator helpers such as `values().map()` answer return() this way.
        const attempts: Generator<Result<number, string>, void, unknown> = {
            next: () => ({ done: false, value: err('failed') }),
            return: () => ({ done: true, value: undefined }),
            throw: (error: unknown) => { throw error; },
            [Symbol.iterator]() { return this; },
        } as unknown as Generator<Result<number, string>, void, unknown>;

        const result = await task(function* () {
            try {
                yield* attempts;
            } finally {
                released = yield* ok(true);
            }
        });

        expect(result.unwrapErr()).toBe('failed');
        expect(released).toBe(true);
    });
});

describe('task() with a yielded promise', () => {
    it('leaves no unhandled rejection when a promise is yielded without yield*', async () => {
        const unhandled: unknown[] = [];
        const record = (reason: unknown): void => { unhandled.push(reason); };
        process.on('unhandledRejection', record);

        try {
            await expect(task(function* () {
                yield Promise.reject(new Error('connection refused'));
            })).rejects.toBeInstanceOf(TaskYieldNotResultError);
            await new Promise(resolve => setTimeout(resolve, 10));
        } finally {
            process.off('unhandledRejection', record);
        }

        expect(unhandled).toEqual([]);
    });
});

describe('task() with a returned Result that throws while it is read', () => {
    const unreadableResult = new Proxy(ok(1), {
        get(target, key) {
            if (key === '_tag') throw new Error('unreadable');
            return Reflect.get(target, key, target);
        },
    });

    it('passes the exception to onThrow', async () => {
        const result = await task(function* () {
            return unreadableResult;
        }, error => (error as Error).message);

        expect(result.unwrapErr()).toBe('unreadable');
    });

    it('rejects with the exception without onThrow', async () => {
        await expect(task(function* () {
            return unreadableResult;
        })).rejects.toThrow('unreadable');
    });
});
