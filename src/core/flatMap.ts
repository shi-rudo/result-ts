import type { AnyResult, ErrValueOf, OkValueOf } from './resultMembers';
import type { Result } from './result';
import { InvalidResultStateError } from '../errors';

/**
 * Chains another operation that returns a Result.
 * Corresponds to Rust `and_then` or JS `flatMap`.
 */
export function flatMap<T, E, R extends AnyResult>(project: (value: T) => R) {
    return (source: Result<T, E>): Result<OkValueOf<R>, E | ErrValueOf<R>> => {
        if (source.isOk()) {
            return project(source.value);
        }
        if (source.isErr()) return source as unknown as Result<OkValueOf<R>, E | ErrValueOf<R>>;
        throw new InvalidResultStateError('flatMap');
    };
}
