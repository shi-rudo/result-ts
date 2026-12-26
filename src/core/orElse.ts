import type { AnyResult, ErrValueOf, OkValueOf } from './resultMembers';
import type { Result } from './result';
import { InvalidResultStateError } from '../errors';

function orElseImpl<T, E, U, F>(result: Result<T, E>, fn: (error: E) => Result<U, F>): Result<T | U, F> {
    if (result.isOk()) return result as unknown as Result<T | U, F>;
    if (result.isErr()) return fn(result.error) as Result<T | U, F>;
    throw new InvalidResultStateError('orElse');
}

/**
 * Fallback with a function that returns a Result.
 * Corresponds to Rust `or_else`.
 */
export function orElse<R extends AnyResult, S extends AnyResult>(result: R, fn: (error: ErrValueOf<R>) => S): Result<OkValueOf<R> | OkValueOf<S>, ErrValueOf<S>>;
export function orElse<T, E, S extends AnyResult>(fn: (error: E) => S): (result: Result<T, E>) => Result<T | OkValueOf<S>, ErrValueOf<S>>;
export function orElse(...args: unknown[]): unknown {
    if (args.length === 1) {
        const fn = args[0] as (error: any) => Result<any, any>;
        return (result: Result<any, any>) => orElseImpl(result, fn);
    }
    const [result, fn] = args as [Result<any, any>, (error: any) => Result<any, any>];
    return orElseImpl(result, fn);
}
