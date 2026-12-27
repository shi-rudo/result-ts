import type { AnyResult, ErrValueOf, OkValueOf } from './resultMembers';
import type { Awaitable } from './pipeable';
import type { Result } from './result';
import { InvalidResultStateError } from '../errors';

async function orElseAsyncImpl(result: AnyResult, fn: (error: any) => Awaitable<AnyResult>): Promise<AnyResult> {
    if (result.isOk()) return result;
    if (result.isErr()) return await fn(result.error);
    throw new InvalidResultStateError('orElseAsync');
}

/**
 * Async version of `orElse`.
 */
export function orElseAsync<R extends AnyResult, S extends AnyResult>(result: R, fn: (error: ErrValueOf<R>) => Awaitable<S>): Promise<Result<OkValueOf<R> | OkValueOf<S>, ErrValueOf<S>>>;
export function orElseAsync<T, E, S extends AnyResult>(fn: (error: E) => Awaitable<S>): (result: Result<T, E>) => Promise<Result<T | OkValueOf<S>, ErrValueOf<S>>>;
export function orElseAsync(...args: unknown[]): unknown {
    if (args.length === 1) {
        const fn = args[0] as (error: any) => Awaitable<AnyResult>;
        return (result: AnyResult) => orElseAsyncImpl(result, fn);
    }
    const [result, fn] = args as [AnyResult, (error: any) => Awaitable<AnyResult>];
    return orElseAsyncImpl(result, fn);
}
