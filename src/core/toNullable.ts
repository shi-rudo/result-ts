import type { AnyResult, OkValueOf } from './resultMembers';
import { InvalidResultStateError } from '../errors';

/**
 * Converts a Result to `T | null`.
 * Ok → value, Err → null
 */
export function toNullable<R extends AnyResult>(result: R): OkValueOf<R> | null {
    if (result.isOk()) return result.value;
    if (result.isErr()) return null;
    throw new InvalidResultStateError('toNullable');
}
