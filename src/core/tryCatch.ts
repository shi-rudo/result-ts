import type { Result } from './result';
import { ok, err } from './result';
import { InvalidResultStateError } from '../errors';

/**
 * Runs `fn` when the source is Ok, and converts an exception into Err.
 * `fn` does not receive the Ok value, and its return value replaces that value.
 * Use `tryMap` when `fn` needs the value, and `Result.try` outside a pipe.
 */
export function tryCatch<T>(fn: () => T): <SE>(source: Result<unknown, SE>) => Result<T, unknown>;
export function tryCatch<T, E>(
    fn: () => T,
    errorMapper: (error: unknown) => E
): <SE>(source: Result<unknown, SE>) => Result<T, SE | E>;
export function tryCatch<T, E>(
    fn: () => T,
    errorMapper?: (error: unknown) => E
): <SE>(source: Result<unknown, SE>) => Result<T, SE | E> {
    return <SE>(source: Result<unknown, SE>): Result<T, SE | E> => {
        if (source.isErr()) return source as unknown as Result<T, SE | E>;
        if (!source.isOk()) throw new InvalidResultStateError('tryCatch');

        try {
            return ok<T, SE | E>(fn());
        } catch (error) {
            return err<SE | E, T>(errorMapper ? errorMapper(error) : error as E);
        }
    };
}
