import type { AnyResult, OkValueOf } from './resultMembers';
import { InvalidResultStateError } from '../errors';

/**
 * Returns the value or throws the original Err value (not wrapped).
 * Useful to preserve `Error` instances including stack traces.
 */
export function unwrapOrThrow<R extends AnyResult>(result: R): OkValueOf<R> {
    if (result.isOk()) return result.value;
    if (result.isErr()) throw result.error;
    throw new InvalidResultStateError('unwrapOrThrow');
}
