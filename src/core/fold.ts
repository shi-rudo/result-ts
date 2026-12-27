import type { Result } from './result';
import { InvalidResultStateError } from '../errors';

/**
 * Folds the Result into a single value by applying one of two functions.
 * The end of the pipe.
 *
 * This is the pipe operator equivalent of the `.fold()` instance method.
 */
export function fold<T, E, R1, R2 = R1>(onOk: (value: T) => R1, onErr: (error: E) => R2) {
    return (source: Result<T, E>): R1 | R2 => {
        if (source.isOk()) {
            return onOk(source.value);
        }
        if (source.isErr()) return onErr(source.error);
        throw new InvalidResultStateError('fold');
    };
}
