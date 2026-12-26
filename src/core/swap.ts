import type { AnyResult, ErrValueOf, OkValueOf } from './resultMembers';
import type { Result } from './result';
import { err, ok } from './result';
import { InvalidResultStateError } from '../errors';

/**
 * Swaps Ok and Err.
 * Result<T, E> → Result<E, T>
 */
export function swap<R extends AnyResult>(result: R): Result<ErrValueOf<R>, OkValueOf<R>> {
    if (result.isOk()) {
        return err<OkValueOf<R>, ErrValueOf<R>>(result.value);
    }
    if (result.isErr()) {
        return ok<ErrValueOf<R>, OkValueOf<R>>(result.error);
    }
    throw new InvalidResultStateError('swap');
}
