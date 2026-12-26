import type { AnyResult, ErrMemberOf } from './resultMembers';
import { InvalidResultStateError } from '../errors';

/**
 * Checks if a Result is Err.
 * Pure function alternative to the instance method.
 */
export function isErr<R extends AnyResult>(result: R): result is ErrMemberOf<R> {
    if (result.isErr()) return true;
    if (result.isOk()) return false;
    throw new InvalidResultStateError('isErr');
}
