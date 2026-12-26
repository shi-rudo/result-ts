import type { AnyResult, ErrValueOf } from './resultMembers';
import { ExpectErrError, InvalidResultStateError } from '../errors';

/**
 * Returns the error or throws an Error with a custom message.
 * Corresponds to Rust `expect_err`.
 */
export function expectErr<R extends AnyResult>(result: R, message: string): ErrValueOf<R> {
    if (result.isErr()) {
        return result.error;
    }
    if (result.isOk()) {
        throw new ExpectErrError(message, result.value);
    }
    throw new InvalidResultStateError('expectErr');
}
