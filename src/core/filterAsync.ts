import type { Awaitable } from './pipeable';
import type { Result } from './result';
import type { Uninferred } from './uninferred';
import { err } from './result';
import { InvalidResultStateError } from '../errors';

/**
 * Async version of filter. Only a synchronous type guard narrows the Ok type,
 * because TypeScript has no type predicate for a promise.
 */
export function filterAsync<T, S extends T, F, E = F>(
    predicate: (value: T) => value is S,
    errorFn: (value: Uninferred<T>) => Awaitable<F | Uninferred<E>>
): (source: Result<T, E>) => Promise<Result<S, E | F>>;
export function filterAsync<T, F, E = F>(
    predicate: (value: T) => Awaitable<boolean>,
    errorFn: (value: Uninferred<T>) => Awaitable<F | Uninferred<E>>
): (source: Result<T, E>) => Promise<Result<T, E | F>>;
export function filterAsync<T, E, F>(
    predicate: (value: T) => Awaitable<boolean>,
    errorFn: (value: T) => Awaitable<F>
): (source: Result<T, E>) => Promise<Result<T, E | F>> {
    return async (source) => {
        if (source.isOk()) {
            if (await predicate(source.value)) {
                return source;
            }
            return err(await errorFn(source.value));
        }
        if (source.isErr()) return source;
        throw new InvalidResultStateError('filterAsync');
    };
}
