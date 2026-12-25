import type { AnyResult, OkValueOf } from './resultMembers';
import { InvalidResultStateError } from '../errors';

/**
 * Converts a Result to a Promise.
 * Ok → resolve(value), Err → reject(error)
 */
export function toPromise<R extends AnyResult>(result: R): Promise<OkValueOf<R>> {
    if (result.isOk()) {
        return Promise.resolve(result.value);
    }
    if (result.isErr()) return Promise.reject(result.error);
    throw new InvalidResultStateError('toPromise');
}
