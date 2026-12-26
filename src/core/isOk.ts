import type { AnyResult, OkMemberOf } from './resultMembers';
import { InvalidResultStateError } from '../errors';

/**
 * Checks if a Result is Ok.
 * Pure function alternative to the instance method.
 */
export function isOk<R extends AnyResult>(result: R): result is OkMemberOf<R> {
    if (result.isOk()) return true;
    if (result.isErr()) return false;
    throw new InvalidResultStateError('isOk');
}
