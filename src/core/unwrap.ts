import type { AnyResult, OkValueOf } from './resultMembers';
import { InvalidResultStateError, UnwrapOnErrError } from '../errors';

/**
 * Returns the value or throws an Error.
 * Corresponds to Rust `unwrap`.
 */
export function unwrap<R extends AnyResult>(result: R): OkValueOf<R> {
    if (result.isOk()) {
        return result.value;
    }
    if (result.isErr()) throw new UnwrapOnErrError(result.error);
    throw new InvalidResultStateError('unwrap');
}
