import type { Result } from './result';
import { ok } from './result';
import { InvalidResultStateError } from '../errors';
import { describeValue } from '../describeValue';
import { isResult } from './isResult';
import { hasResultShape } from './resultShape';

type OkValueOf<R> = R extends Result<infer T, any> ? T : never;
type ErrValueOf<R> = R extends Result<any, infer E> ? E : never;
// `keyof` of a union holds only the keys that every member shares, so each
// record of a union is read on its own.
type RecordErrorOf<R> = R extends unknown ? ErrValueOf<R[keyof R]> : never;

// `keyof R` also holds the getters of a class, which live on its prototype.
function recordKeys(record: object): PropertyKey[] {
    const keys = new Set(Reflect.ownKeys(record));
    let prototype: object | null = Object.getPrototypeOf(record);
    while (prototype !== null && prototype !== Object.prototype) {
        for (const key of Reflect.ownKeys(prototype)) keys.add(key);
        prototype = Object.getPrototypeOf(prototype);
    }
    return [...keys];
}

/**
 * Like `sequence`, but for Records/Objects.
 * Short-circuits on the first Err.
 *
 * A non-enumerable own property and an inherited property, such as a getter of a
 * class, are inputs only when they hold a `Result`. A helper field of another
 * type is ignored there. An array does not compile,
 * unless a type such as `Record<number, Result<T, E>>` widens it first. An array
 * that arrives anyway throws, because its indices would sequence into an object.
 * Use `sequence` for a list. A key that holds `undefined` is left out, like a
 * missing key.
 */
export function sequenceRecord<
    // The mapped half maps a tuple onto a tuple, so alone it admits an array.
    // The `length` of an array is a number, so the second half rejects it. A
    // record can still hold a Result under the key `length`. A conditional
    // parameter type would also reject an array, but it stays unresolved for a
    // generic record and rejects that too.
    const R extends { readonly [K in keyof R]: Result<any, any> } & { readonly length?: Result<any, any> }
>(
    record: R
): Result<{ -readonly [K in keyof R]: OkValueOf<R[K]> }, RecordErrorOf<R>> {
    type Out = { -readonly [K in keyof R]: OkValueOf<R[K]> };
    type E = RecordErrorOf<R>;

    // An array reaches this point through JavaScript, `any`, a cast, or a type
    // that widens it, such as `Record<number, Result<T, E>>`. It would
    // sequence into an object keyed by its indices, because `length` is a
    // non-enumerable non-Result and the rule below skips it. A list of Results
    // belongs to `sequence()`, so the mistake fails here and returns no wrong shape.
    if (Array.isArray(record)) throw new InvalidResultStateError('sequenceRecord', 'received an array; use sequence() for a list');

    const out: Partial<Out> = {};

    // `recordKeys` keeps the symbol keys, which the signature supports, and it
    // also visits the non-enumerable and the inherited properties. `keyof R` sees
    // those too, so a hidden Result stays an input. A hidden value of another type
    // is a helper field, and it is skipped instead of rejected.
    for (const key of recordKeys(record) as Array<keyof R>) {
        const result = record[key];

        if (!isResult(result)) {
            // hasResultShape() throws for a broken Result, which is no helper field.
            const isHidden = !Object.getOwnPropertyDescriptor(record, key)?.enumerable;
            if (isHidden && !hasResultShape(result)) continue;
            // The constraint admits `undefined` only under an optional key, so it
            // counts as a missing key. A required key holds it only when an
            // untyped caller put it there.
            if (result === undefined) continue;
            throw new InvalidResultStateError('sequenceRecord', `property ${String(key)} holds ${describeValue(result)}, not a Result`);
        }

        if (result.isOk()) {
            // An assignment to the key `__proto__` runs the setter of
            // `Object.prototype` and replaces the prototype of `out`. A record
            // built from `JSON.parse` output can hold that key as its own.
            Object.defineProperty(out, key, { value: result.value, enumerable: true, writable: true, configurable: true });
            continue;
        }
        if (result.isErr()) return result as unknown as Result<Out, E>;
        throw new InvalidResultStateError('sequenceRecord');
    }

    return ok<Out, E>(out as Out);
}
