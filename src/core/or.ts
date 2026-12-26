import type { AnyResult, ErrValueOf, OkValueOf } from './resultMembers';
import type { Result } from './result';
import { InvalidResultStateError } from '../errors';

function orImpl<T, E, U, F>(result: Result<T, E>, other: Result<U, F>): Result<T | U, F> {
    if (result.isOk()) return result as unknown as Result<T | U, F>;
    if (result.isErr()) return other as Result<T | U, F>;
    throw new InvalidResultStateError('or');
}

/**
 * Fallback to another Result if the first is Err.
 * Corresponds to Rust `or`.
 */
export function or<R extends AnyResult, S extends AnyResult>(result: R, other: S): Result<OkValueOf<R> | OkValueOf<S>, ErrValueOf<S>>;
export function or<T, E, S extends AnyResult>(other: S): (result: Result<T, E>) => Result<T | OkValueOf<S>, ErrValueOf<S>>;
export function or(...args: unknown[]): unknown {
    if (args.length === 1) {
        const other = args[0] as Result<any, any>;
        return (result: Result<any, any>) => orImpl(result, other);
    }
    const [result, other] = args as [Result<any, any>, Result<any, any>];
    return orImpl(result, other);
}
