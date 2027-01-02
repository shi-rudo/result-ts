import type { Awaitable } from './pipeable';
import type { Result } from './result';
import { ok, err } from './result';
import { InvalidResultStateError } from '../errors';

/**
 * Async version of tryCatch.
 */
export function tryCatchAsync<T>(fn: () => Awaitable<T>): <SE>(source: Result<unknown, SE>) => Promise<Result<T, unknown>>;
export function tryCatchAsync<T, E>(
    fn: () => Awaitable<T>,
    errorMapper: (error: unknown) => Awaitable<E>
): <SE>(source: Result<unknown, SE>) => Promise<Result<T, SE | E>>;
export function tryCatchAsync<T, E>(
    fn: () => Awaitable<T>,
    errorMapper?: (error: unknown) => Awaitable<E>
): <SE>(source: Result<unknown, SE>) => Promise<Result<T, SE | E>> {
    return async <SE>(source: Result<unknown, SE>): Promise<Result<T, SE | E>> => {
        if (source.isErr()) return source as unknown as Result<T, SE | E>;
        if (!source.isOk()) throw new InvalidResultStateError('tryCatchAsync');

        try {
            return ok<T, SE | E>(await fn());
        } catch (error) {
            return err<SE | E, T>(errorMapper ? await errorMapper(error) : error as E);
        }
    };
}
