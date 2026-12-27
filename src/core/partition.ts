import type { Result } from './result';
import { InvalidResultStateError } from '../errors';
import { describeValue } from '../describeValue';
import { isResult } from './isResult';

type OkValueOf<R> = R extends Result<infer T, any> ? T : never;
type ErrValueOf<R> = R extends Result<any, infer E> ? E : never;

/**
 * Partitions Results into Ok values and Err errors.
 */
export function partition<const Results extends readonly Result<any, any>[]>(
    results: Results
): [oks: Array<OkValueOf<Results[number]>>, errs: Array<ErrValueOf<Results[number]>>] {
    const oks: Array<OkValueOf<Results[number]>> = [];
    const errs: Array<ErrValueOf<Results[number]>> = [];

    let index = 0;
    for (const result of results) {
        if (!isResult(result)) {
            throw new InvalidResultStateError('partition', `input ${index} is ${describeValue(result)}, not a Result`);
        }
        index += 1;
        if (result.isOk()) {
            oks.push(result.value as OkValueOf<Results[number]>);
            continue;
        }
        if (result.isErr()) {
            errs.push(result.error as ErrValueOf<Results[number]>);
            continue;
        }
        throw new InvalidResultStateError('partition');
    }

    return [oks, errs];
}
