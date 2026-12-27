import type { Result } from './result';
import type { Uninferred } from './uninferred';
import { err } from './result';
import { InvalidResultStateError } from '../errors';

/**
 * Checks a condition. If false, the Result becomes Err with the error that
 * `errorFn` builds from the rejected value. A type guard narrows the Ok type.
 *
 * `E` comes from the source Result. A reusable operator that stands outside a
 * pipe has no source, and `E` is then the error type of `errorFn`.
 *
 * Corresponds to Rust `filter` (partially).
 */
export function filter<T, S extends T, F, E = F>(
    predicate: (value: T) => value is S,
    errorFn: (value: Uninferred<T>) => F | Uninferred<E>
): (source: Result<T, E>) => Result<S, E | F>;
export function filter<T, F, E = F>(
    predicate: (value: T) => boolean,
    errorFn: (value: Uninferred<T>) => F | Uninferred<E>
): (source: Result<T, E>) => Result<T, E | F>;
export function filter<T, E, F>(predicate: (value: T) => boolean, errorFn: (value: T) => F): (source: Result<T, E>) => Result<T, E | F> {
    return (source) => {
        if (source.isOk()) {
            if (predicate(source.value)) {
                return source;
            }
            return err(errorFn(source.value));
        }
        if (source.isErr()) return source;
        throw new InvalidResultStateError('filter');
    };
}
