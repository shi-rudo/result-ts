import type { AnyResult, ErrValueOf, OkValueOf } from './resultMembers';
import type { Awaitable } from './pipeable';
import type { Result } from './result';
import { InvalidResultStateError } from '../errors';

/**
 * Async version of flatMap.
 */
export function flatMapAsync<T, E, R extends AnyResult>(project: (value: T) => Awaitable<R>) {
    return async (source: Result<T, E>): Promise<Result<OkValueOf<R>, E | ErrValueOf<R>>> => {
        if (source.isOk()) {
            return await project(source.value);
        }
        if (source.isErr()) return source as unknown as Result<OkValueOf<R>, E | ErrValueOf<R>>;
        throw new InvalidResultStateError('flatMapAsync');
    };
}
