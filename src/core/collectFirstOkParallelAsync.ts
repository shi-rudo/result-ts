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
 * - If multiple inputs provide an `Ok`, the one that completes first wins.
 *   In case of simultaneous completion, the first observed result wins.
 * - If no `Ok` arrives and at least one input never settles, the Promise remains pending.
 */
export function collectFirstOkParallelAsync<const Inputs extends readonly CollectFirstOkAsyncInput[]>(
    inputs: Inputs
): Promise<Result<OkValueOfInput<Inputs[number]>, unknown[]>>;
export function collectFirstOkParallelAsync<const Inputs extends readonly CollectFirstOkAsyncInput[], F>(
    inputs: Inputs,
    errorMapper: (error: unknown) => F
): Promise<Result<OkValueOfInput<Inputs[number]>, Array<ErrValueOfInput<Inputs[number]> | F>>>;
export async function collectFirstOkParallelAsync<const Inputs extends readonly CollectFirstOkAsyncInput[], F>(
    inputs: Inputs,
    errorMapper?: (error: unknown) => F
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

    const firstOk = new Promise<Result<OkValue, ErrValue[]>>((resolve, reject) => {
        for (const [index, promise] of started.entries()) {
            promise.then(
                (value) => {
                    if (!isResult(value)) {
                        reject(new InvalidResultStateError('collectFirstOkParallelAsync', `input ${index} fulfilled with ${describeValue(value)}, not a Result`));
                    } else if (value.isOk()) {
                        resolve(ok<OkValue, ErrValue[]>(value.value as OkValue));
                    }
                },
                () => {
                    // A rejection is a failed attempt; allSettled below collects it.
                }
            );
        }
    });

    const allErrors = Promise.allSettled(started).then((settled) => {
        const errors: ErrValue[] = [];
        for (const [index, entry] of settled.entries()) {
            if (entry.status === 'rejected') {
                errors.push(errorMapper ? errorMapper(entry.reason) : (entry.reason as F));
                continue;
            }
            const result = entry.value;
            if (!isResult(result)) {
                throw new InvalidResultStateError('collectFirstOkParallelAsync', `input ${index} fulfilled with ${describeValue(result)}, not a Result`);
            }
            if (result.isErr()) {
                errors.push(result.error as ErrValue);
                continue;
            }
            if (result.isOk()) continue;
            throw new InvalidResultStateError('collectFirstOkParallelAsync');
        }
        return err<ErrValue[], OkValue>(errors);
    });

    return Promise.race([firstOk, allErrors]);
}
