import type { AnyResult, ErrValueOf, OkValueOf } from './resultMembers';
import type { Result } from './result';
import { InvalidResultStateError } from '../errors';

/**
 * Flattens a nested Result.
 * Result<Result<T, F>, E> → Result<T, E | F>
 * Corresponds to Rust `flatten`.
 */
export function flatten<R extends Result<AnyResult, any>>(
    result: R
): Result<OkValueOf<OkValueOf<R>>, ErrValueOf<R> | ErrValueOf<OkValueOf<R>>>;
export function flatten(result: Result<AnyResult, any>): AnyResult {
    if (result.isOk()) {
        return result.value;
    }
    if (result.isErr()) return result as unknown as AnyResult;
    throw new InvalidResultStateError('flatten');
}
