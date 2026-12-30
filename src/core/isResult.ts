import type { Result } from './result';
import { hasResultShape } from './resultShape';

/**
 * Checks whether a value is a Result.
 * Pure function alternative for runtime checks.
 *
 * A value that throws while the check reads it, such as a revoked Proxy, is no
 * Result.
 */
export function isResult(value: unknown): value is Result<any, any> {
    try {
        return hasResultShape(value);
    } catch {
        return false;
    }
}
