import { describe, expect, it } from 'vitest';

import { Result, ok } from './result';
import { InvalidResultStateError } from '../errors';
import { sequenceRecord } from './sequenceRecord';

describe('sequenceRecord', () => {
    it('returns Ok(record) if all are Ok', () => {
        const result = sequenceRecord({ a: ok(1), b: ok('x') } as const);
        expect(result.isOk()).toBe(true);
        if (result.isOk()) {
            expect(result.value).toEqual({ a: 1, b: 'x' });
            const a: number = result.value.a;
            const b: string = result.value.b;
            expect([a, b]).toEqual([1, 'x']);
        }
    });

    it('rejects an array, which belongs to sequence()', () => {
        expect(() => sequenceRecord([ok(1), ok(2)] as never)).toThrow(InvalidResultStateError);
        expect(() => sequenceRecord([ok(1), ok(2)] as never)).toThrow('received an array; use sequence() for a list');
    });

    it('sequences a record that holds a Result under the key length', () => {
        expect(sequenceRecord({ length: ok(3) }).unwrap()).toEqual({ length: 3 });
    });

    it('keeps a non-enumerable own property that holds a Result', () => {
        const record = Object.defineProperty(
            { a: ok(1) } as { a: Result<number, never>; b: Result<number, never> },
            'b',
            { value: ok(2), enumerable: false }
        );

        const result = sequenceRecord(record);

        expect(result.isOk()).toBe(true);
        expect(result.unwrap()).toEqual({ a: 1, b: 2 });
    });

    it('ignores non-enumerable own properties', () => {
        const record = Object.defineProperty({ a: ok(1) }, 'hidden', { value: 'not a Result', enumerable: false });

        const result = sequenceRecord(record);

        expect(result.isOk()).toBe(true);
        expect(result.unwrap()).toEqual({ a: 1 });
    });

    it('ignores a non-enumerable symbol property', () => {
        const hidden = Symbol('hidden');
        const record = Object.defineProperty({ a: ok(1) }, hidden, { value: 'not a Result', enumerable: false });

        const result = sequenceRecord(record);

        expect(result.isOk()).toBe(true);
        expect(result.unwrap()).toEqual({ a: 1 });
    });

    it('preserves symbol keys', () => {
        const id = Symbol('id');
        const result = sequenceRecord({ [id]: ok(1), name: ok('alice') } as const);

        expect(result.isOk()).toBe(true);
        if (result.isOk()) {
            expect(result.value[id]).toBe(1);
            expect(result.value.name).toBe('alice');
            const symbolValue: number = result.value[id];
            expect(symbolValue).toBe(1);
        }
    });

    it('sequences a record without a prototype', () => {
        const record: Record<string, Result<number, never>> = Object.assign(Object.create(null), { a: ok(1) });

        expect(sequenceRecord(record).unwrap()).toEqual({ a: 1 });
    });

    it('returns ordinary properties that a caller can assign and delete', () => {
        const value = sequenceRecord({ a: ok(1) }).unwrap();

        expect(Object.getOwnPropertyDescriptor(value, 'a')).toEqual({ value: 1, enumerable: true, writable: true, configurable: true });
    });

    it('short-circuits on first Err', () => {
        const result = sequenceRecord({ a: ok(1), b: Result.err('boom'), c: ok(3) } as const);
        expect(result.isErr()).toBe(true);
        if (result.isErr()) {
            expect(result.error).toBe('boom');
        }
    });

    it('throws for a value that is no Result instead of returning partial Ok', () => {
        const record = { a: ok(1), b: null } as unknown as Record<string, Result<number, string>>;

        expect(() => sequenceRecord(record)).toThrow(InvalidResultStateError);
        expect(() => sequenceRecord(record)).toThrow('property b holds null, not a Result');
    });

    it('leaves out a key that holds undefined, like a missing key', () => {
        const record: { a: Result<number, never>; b?: Result<number, never> } = { a: ok(1), b: undefined };

        const result = sequenceRecord(record);

        expect(result.unwrap()).toEqual({ a: 1 });
        expect('b' in result.unwrap()).toBe(false);
    });

    it('keeps an own key __proto__ as a property and leaves the prototype alone', () => {
        const parsed = JSON.parse('{"name": "a", "__proto__": {"isAdmin": true}}') as Record<string, unknown>;
        const record = Object.fromEntries(Object.entries(parsed).map(([key, value]) => [key, ok(value)]));

        const value = sequenceRecord(record).unwrap() as Record<string, unknown>;

        expect(Object.getPrototypeOf(value)).toBe(Object.prototype);
        expect(Object.keys(value)).toEqual(['name', '__proto__']);
        expect(Object.getOwnPropertyDescriptor(value, '__proto__')?.value).toEqual({ isAdmin: true });
        expect(value.isAdmin).toBeUndefined();
    });

    it('keeps a primitive value under an own key __proto__', () => {
        const record = Object.fromEntries([['__proto__', ok(42)]]);

        const value = sequenceRecord(record).unwrap();

        expect(Object.getOwnPropertyDescriptor(value, '__proto__')?.value).toBe(42);
    });

    it('sequences a conditionally spread key', () => {
        const withB = sequenceRecord({ a: ok(1), ...(true as boolean ? { b: ok(2) } : {}) });
        const withoutB = sequenceRecord({ a: ok(1), ...(false as boolean ? { b: ok(2) } : {}) });

        expect(withB.unwrap()).toEqual({ a: 1, b: 2 });
        expect(withoutB.unwrap()).toEqual({ a: 1 });
    });

    it('sequences a getter that a class declares', () => {
        class Form {
            readonly #name: string;
            constructor(name: string) { this.#name = name; }
            get name(): Result<string, 'name missing'> {
                return this.#name === '' ? Result.err('name missing' as const) : ok(this.#name);
            }
        }
        class AgeForm extends Form {
            age: Result<number, 'age missing'> = ok(30);
        }

        expect(sequenceRecord(new AgeForm('Ada')).unwrap()).toEqual({ name: 'Ada', age: 30 });
        expect(sequenceRecord(new AgeForm('')).unwrapErr()).toBe('name missing');
    });

    it('ignores an inherited property that holds no Result', () => {
        const record = Object.assign(Object.create({ label: 'defaults' }) as object, { a: ok(1) });

        expect(sequenceRecord(record).unwrap()).toEqual({ a: 1 });
    });

    it('does not read a Result from a polluted Object.prototype', () => {
        Object.defineProperty(Object.prototype, 'injected', { value: Result.err('injected'), configurable: true });

        try {
            expect(sequenceRecord({ a: ok(1) }).unwrap()).toEqual({ a: 1 });
        } finally {
            Reflect.deleteProperty(Object.prototype, 'injected');
        }
    });

    it('an own key that holds undefined hides an inherited Result', () => {
        const defaults: { a?: Result<number, string> } = { a: Result.err('inherited') };
        const record = Object.create(defaults, { a: { value: undefined, enumerable: true } }) as typeof defaults;

        expect(sequenceRecord(record).unwrap()).toEqual({});
    });

    it('throws when a getter of a class returns a Result that throws while it is read', () => {
        class Form {
            get name() {
                return new Proxy(ok('Ada'), {
                    get(target, key) {
                        if (key === '_tag') throw new Error('unreadable');
                        return Reflect.get(target, key, target);
                    },
                });
            }
        }

        expect(() => sequenceRecord(new Form())).toThrow('unreadable');
    });
});
