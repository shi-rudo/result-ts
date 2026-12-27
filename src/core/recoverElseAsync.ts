import type { Awaitable } from './pipeable';
import type { Result } from './result';
import { ok } from './result';
import { InvalidResultStateError } from '../errors';

/**
 * Async version of `recoverElse`.
 */
export function recoverElseAsync<T, E, F>(fn: (error: E) => Awaitable<F>): (source: Result<T, E>) => Promise<Result<T | F, never>> {
    return async (source) => {
        if (source.isOk()) return source as unknown as Result<T | F, never>;
        if (source.isErr()) return ok(await fn(source.error));
        throw new InvalidResultStateError('recoverElseAsync');
    };
}
