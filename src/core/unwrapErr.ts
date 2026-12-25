import type { AnyResult, ErrValueOf } from './resultMembers';
import { InvalidResultStateError, UnwrapErrOnOkError } from '../errors';

/**
 * Returns the error or throws an Error.
 * Corresponds to Rust `unwrap_err`.
 */
export function unwrapErr<R extends AnyResult>(result: R): ErrValueOf<R> {
    if (result.isErr()) {
        return result.error;
    }
    if (result.isOk()) throw new UnwrapErrOnOkError(result.value);
    throw new InvalidResultStateError('unwrapErr');
}
