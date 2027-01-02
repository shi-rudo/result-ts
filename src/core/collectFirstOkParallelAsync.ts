import type { Awaitable } from './pipeable';
import type { Result } from './result';
import { err, ok } from './result';
import { isResult } from './isResult';
import { InvalidResultStateError } from '../errors';
import { describeValue } from '../describeValue';
import { discardRejection } from '../discardRejection';

type CollectFirstOkAsyncInput = Promise<Result<any, any>> | (() => Awaitable<Result<any, any>>);

type ResolvedResult<I> = I extends () => infer R ? Awaited<R> : I extends Promise<infer R> ? R : never;
type OkValueOfInput<I> = ResolvedResult<I> extends Result<infer T, any> ? T : never;
type ErrValueOfInput<I> = ResolvedResult<I> extends Result<any, infer E> ? E : never;

/**
 * Parallel version of `collectFirstOkAsync`.
 *
 * - Runs every thunk immediately, in input order. A thunk that throws
 *   synchronously is a programmer error: the call rejects with that exception,
 *   as `collectFirstOkAsync` does, and calls the `then` of no thenable input.
 * - Reads each attempt with `Promise.resolve`, like `Promise.all`. A value
 *   from an untyped caller that is neither a promise nor a thunk therefore
 *   counts as fulfilled, as it does in `collectFirstOkAsync`.
 * - Returns the first `Ok` as soon as it is available.
 * - If no `Ok` is found, returns an `Err` with all error values (in input order).
 * - A fulfilled value that is not a `Result` is a programmer error: the call
 *   rejects with `InvalidResultStateError`, unless an `Ok` already won the race.
 * - A rejected input counts as a failed attempt. Without `errorMapper` the
 *   collected errors are `unknown[]`, because a rejection reason can be
 *   anything. `errorMapper` turns each rejection reason into a typed error;
 *   `Err` values pass through untouched, and bugs inside the mapper are rethrown.
 *   The mapper runs only after every input failed, never when an `Ok` wins.
 *   The calls of an async mapper run at the same time. A mapper that throws
 *   synchronously is not called for the later inputs.
 * - If multiple inputs provide an `Ok`, the one that completes first wins.
 *   In case of simultaneous completion, the first observed result wins.
 * - If no `Ok` arrives and at least one input never settles, the Promise remains pending.
 */
export function collectFirstOkParallelAsync<const Inputs extends readonly CollectFirstOkAsyncInput[]>(
    inputs: Inputs
): Promise<Result<OkValueOfInput<Inputs[number]>, unknown[]>>;
export function collectFirstOkParallelAsync<const Inputs extends readonly CollectFirstOkAsyncInput[], F>(
    inputs: Inputs,
    errorMapper: (error: unknown) => Awaitable<F>
): Promise<Result<OkValueOfInput<Inputs[number]>, Array<ErrValueOfInput<Inputs[number]> | F>>>;
export async function collectFirstOkParallelAsync<const Inputs extends readonly CollectFirstOkAsyncInput[], F>(
    inputs: Inputs,
    errorMapper?: (error: unknown) => Awaitable<F>
): Promise<Result<OkValueOfInput<Inputs[number]>, Array<ErrValueOfInput<Inputs[number]> | F>>> {
    type OkValue = OkValueOfInput<Inputs[number]>;
    type ErrValue = ErrValueOfInput<Inputs[number]> | F;

    if (inputs.length === 0) {
        return err<ErrValue[], OkValue>([]);
    }

    // A thunk that throws abandons every input. The handlers keep an abandoned
    // rejection from surfacing as an unhandled rejection: the promise inputs
    // get theirs before any thunk runs, the started thunks get theirs in the
    // catch branch.
    for (const input of inputs) discardRejection(input);

    const attempts: unknown[] = [];
    try {
        for (const input of inputs) {
            attempts.push(typeof input === 'function' ? Promise.resolve(input()) : input);
        }
    } catch (bug) {
        for (const attempt of attempts) discardRejection(attempt);
        throw bug;
    }

    // The result of a thunk is wrapped at once, because its work has started
    // and its rejection needs a handler even when a later thunk throws. A
    // thenable input is wrapped only after every thunk ran, so that a thunk
    // that throws leaves a lazy thenable unstarted.
    const started = attempts.map(attempt => Promise.resolve(attempt));

    let decided = false;
    const firstOk = new Promise<Result<OkValue, ErrValue[]>>((resolve, reject) => {
        for (const [index, promise] of started.entries()) {
            promise.then(
                (value) => {
                    // Nothing awaits the promise of this handler, so an
                    // exception that leaves it is an unhandled rejection.
                    try {
                        if (!isResult(value)) {
                            throw new InvalidResultStateError('collectFirstOkParallelAsync', `input ${index} fulfilled with ${describeValue(value)}, not a Result`);
                        }
                        if (!value.isOk()) return;
                        resolve(ok<OkValue, ErrValue[]>(value.value as OkValue));
                    } catch (bug) {
                        reject(bug);
                    }
                    decided = true;
                },
                () => {
                    // A rejection is a failed attempt; allSettled below collects it.
                }
            );
        }
    });

    const allErrors = Promise.allSettled(started).then(async (settled) => {
        if (decided) return firstOk;

        // The `Err` wraps each value, because `Promise.all` would otherwise
        // resolve an error value that is a thenable.
        const failures: Array<Result<never, ErrValue> | Promise<Result<never, ErrValue>>> = [];
        const awaitMapped = async (mapped: Awaitable<F>): Promise<Result<never, ErrValue>> => err(await mapped);
        try {
            for (const entry of settled) {
                if (entry.status === 'rejected') {
                    failures.push(errorMapper ? awaitMapped(errorMapper(entry.reason)) : err(entry.reason as F));
                    continue;
                }
                // firstOk already rejected the call for a value that is no Result.
                const result = entry.value as Result<OkValue, ErrValue>;
                if (!result.isErr()) throw new InvalidResultStateError('collectFirstOkParallelAsync');
                failures.push(err(result.error));
            }
        } catch (bug) {
            for (const failure of failures) discardRejection(failure);
            throw bug;
        }
        return err<ErrValue[], OkValue>((await Promise.all(failures)).map(failure => failure.unwrapErr()));
    });

    return Promise.race([firstOk, allErrors]);
}
