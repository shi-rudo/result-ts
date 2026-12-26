import {
    collectAllErrors,
    collectFirstOk,
    collectFirstOkAsync,
    collectFirstOkParallelAsync,
    err,
    ok,
    partition,
    Result,
    sequence,
    sequenceRecord,
} from '../index';

type Equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends
    (<T>() => T extends B ? 1 : 2) ? true : false;

type Expect<T extends true> = T;

const sequenced = sequence([
    ok<number, 'number-error'>(1),
    ok<string, 'string-error'>('a'),
] as const);

type SequencePreservesTupleValuesAndErrorUnion = Expect<
    Equal<typeof sequenced, Result<[number, string], 'number-error' | 'string-error'>>
>;

const collectedAllOk = collectAllErrors([
    ok<number, 'number-error'>(1),
    ok<string, 'string-error'>('a'),
] as const);

type CollectAllErrorsPreservesTupleValuesAndErrorArrayUnion = Expect<
    Equal<typeof collectedAllOk, Result<[number, string], Array<'number-error' | 'string-error'>>>
>;

const collectedWithErrors = collectAllErrors([
    ok<number, 'number-error'>(1),
    err<'string-error', string>('string-error'),
] as const);

type CollectAllErrorsUnionsOkValuesAndErrorArray = Expect<
    Equal<typeof collectedWithErrors, Result<[number, string], Array<'number-error' | 'string-error'>>>
>;

const collectedFirstOk = collectFirstOk([
    err<'number-error', number>('number-error'),
    ok<string, 'string-error'>('a'),
] as const);

type CollectFirstOkUnionsOkValuesAndErrorArray = Expect<
    Equal<typeof collectedFirstOk, Result<number | string, Array<'number-error' | 'string-error'>>>
>;

const collectedFirstOkAsync = collectFirstOkAsync([
    Promise.resolve(err<'number-error', number>('number-error')),
    async () => ok<string, 'string-error'>('a'),
] as const);

type CollectFirstOkAsyncWithoutMapperCollectsUnknownErrors = Expect<
    Equal<typeof collectedFirstOkAsync, Promise<Result<number | string, unknown[]>>>
>;

const collectedFirstOkAsyncMapped = collectFirstOkAsync(
    [
        Promise.resolve(err<'number-error', number>('number-error')),
        async () => ok<string, 'string-error'>('a'),
    ] as const,
    reason => ({ rejected: reason }),
);

type CollectFirstOkAsyncWithMapperUnionsErrValuesAndMappedRejections = Expect<
    Equal<
        typeof collectedFirstOkAsyncMapped,
        Promise<Result<number | string, Array<'number-error' | 'string-error' | { rejected: unknown }>>>
    >
>;

const collectedFirstOkParallelAsync = collectFirstOkParallelAsync([
    Promise.resolve(err<'number-error', number>('number-error')),
    () => ok<string, 'string-error'>('a'),
] as const);

type CollectFirstOkParallelAsyncWithoutMapperCollectsUnknownErrors = Expect<
    Equal<typeof collectedFirstOkParallelAsync, Promise<Result<number | string, unknown[]>>>
>;

const collectedFirstOkParallelAsyncMapped = collectFirstOkParallelAsync(
    [
        Promise.resolve(err<'number-error', number>('number-error')),
        () => ok<string, 'string-error'>('a'),
    ] as const,
    reason => ({ rejected: reason }),
);

type CollectFirstOkParallelAsyncWithMapperUnionsErrValuesAndMappedRejections = Expect<
    Equal<
        typeof collectedFirstOkParallelAsyncMapped,
        Promise<Result<number | string, Array<'number-error' | 'string-error' | { rejected: unknown }>>>
    >
>;

const sequencedRecord = sequenceRecord({ a: ok<number, 'a-error'>(1), b: ok<string, 'b-error'>('x') });

type SequenceRecordMapsValuesAndUnionsErrors = Expect<
    Equal<typeof sequencedRecord, Result<{ a: number; b: string }, 'a-error' | 'b-error'>>
>;

const sequencedRecordValues = sequenceRecord({ a: ok<number, 'a-error'>(1) }).unwrap();
sequencedRecordValues.a = 2;

const sequencedListValues = sequence([ok<number, 'a-error'>(1)] as const).unwrap();
sequencedListValues[0] = 2;

const recordSymbol = Symbol('id');
const sequencedSymbolRecord = sequenceRecord({ [recordSymbol]: ok<number, 'id-error'>(1) });

type SequenceRecordKeepsSymbolKeys = Expect<
    Equal<typeof sequencedSymbolRecord, Result<{ [recordSymbol]: number }, 'id-error'>>
>;

const sequencedLengthRecord = sequenceRecord({ length: ok<number, 'length-error'>(3) });

type SequenceRecordAcceptsAResultUnderTheKeyLength = Expect<
    Equal<typeof sequencedLengthRecord, Result<{ length: number }, 'length-error'>>
>;

declare const includeOptional: boolean;
const sequencedOptionalRecord = sequenceRecord({
    a: ok<number, 'a-error'>(1),
    ...(includeOptional ? { b: ok<number, 'b-error'>(2) } : {}),
});

type SequenceRecordKeepsAnOptionalKeyOptional = Expect<
    Equal<typeof sequencedOptionalRecord, Result<{ a: number; b?: number | undefined }, 'a-error' | 'b-error'>>
>;

function sequenceGenericRecord<R extends Record<string, Result<number, string>>>(record: R) {
    return sequenceRecord(record);
}

const sequencedGenericRecord = sequenceGenericRecord({ a: ok<number, string>(1), b: ok<number, string>(2) });

type SequenceRecordKeepsTheReturnTypeOfAGenericCaller = Expect<
    Equal<typeof sequencedGenericRecord, Result<{ a: number; b: number }, string>>
>;

// Documented limit: an array is assignable to a record with numeric keys, so a
// parameter of that type widens it past the constraint, and the runtime check throws.
function sequenceNumericRecord(record: Record<number, Result<number, string>>) {
    return sequenceRecord(record);
}
sequenceNumericRecord([ok(1), ok(2)]);

declare const resultList: Result<number, string>[];
declare const readonlyResultList: readonly Result<number, string>[];

// @ts-expect-error An array belongs to sequence(), not sequenceRecord().
sequenceRecord([ok(1), ok(2)]);

// @ts-expect-error A tuple belongs to sequence(), not sequenceRecord().
sequenceRecord([ok(1), ok('x')] as const);

// @ts-expect-error An array variable belongs to sequence(), not sequenceRecord().
sequenceRecord(resultList);

// @ts-expect-error A readonly array variable belongs to sequence(), not sequenceRecord().
sequenceRecord(readonlyResultList);

// `ok()` and `err()` written inline infer their other type argument as `never`,
// not as `any` from the `Result<any, any>` constraint of the collection.
const sequencedInline = sequence([ok(1), err('inline-error' as const)]);

type SequenceKeepsTheErrorOfAnInlineErr = Expect<Equal<typeof sequencedInline, Result<[number, never], 'inline-error'>>>;

const namespaceSequencedInline = Result.sequence([ok(1), ok('a')]);

type ResultSequenceGivesNeverForInlineOks = Expect<Equal<typeof namespaceSequencedInline, Result<[number, string], never>>>;

const sequencedRecordInline = sequenceRecord({ id: ok(1), name: err('name-error' as const) });

type SequenceRecordKeepsTheErrorOfAnInlineErr = Expect<
    Equal<typeof sequencedRecordInline, Result<{ id: number; name: never }, 'name-error'>>
>;

const collectedAllErrorsInline = collectAllErrors([ok(1), err('inline-error' as const)]);

type CollectAllErrorsKeepsTheErrorOfAnInlineErr = Expect<
    Equal<typeof collectedAllErrorsInline, Result<[number, never], Array<'inline-error'>>>
>;

const collectedFirstOkInline = collectFirstOk([err('inline-error' as const), ok('a')]);

type CollectFirstOkKeepsTheValueOfAnInlineOk = Expect<Equal<typeof collectedFirstOkInline, Result<string, Array<'inline-error'>>>>;

const partitionedInline = partition([ok(1), err('inline-error' as const)]);

type PartitionKeepsBothSidesOfInlineResults = Expect<
    Equal<typeof partitionedInline, [oks: Array<number>, errs: Array<'inline-error'>]>
>;

const collectedFirstOkAsyncInline = collectFirstOkAsync([() => ok(1), async () => err('inline-error' as const)]);

type CollectFirstOkAsyncKeepsTheValueOfAnInlineOk = Expect<
    Equal<typeof collectedFirstOkAsyncInline, Promise<Result<number, unknown[]>>>
>;

const collectedFirstOkParallelAsyncInline = collectFirstOkParallelAsync([() => ok(1), async () => err('inline-error' as const)]);

type CollectFirstOkParallelAsyncKeepsTheValueOfAnInlineOk = Expect<
    Equal<typeof collectedFirstOkParallelAsyncInline, Promise<Result<number, unknown[]>>>
>;

interface Signal<T> {
    get: () => T;
    set: (value: T) => void;
}
declare function signal<T>(value: T): Signal<T>;
export const okSignal: Signal<Result<number, string>> = signal(ok(1));
export const errSignal: Signal<Result<number, string>> = signal(err('missing'));

declare const payment: { card: Result<string, 'card-declined'> } | { iban: Result<string, 'iban-invalid'> };
const sequencedPayment = sequenceRecord(payment);
type SequenceRecordKeepsTheErrorsOfEveryRecordInAUnion = Expect<
    Equal<typeof sequencedPayment, Result<{ card: string } | { iban: string }, 'card-declined' | 'iban-invalid'>>
>;

declare const detail: { kind: Result<string, 'kind'> } | { kind: Result<string, 'kind'>; extra: Result<number, 'extra'> };
const sequencedDetail = sequenceRecord(detail);
type SequenceRecordKeepsTheErrorOfAKeyThatOneRecordHolds = Expect<
    Equal<typeof sequencedDetail, Result<{ kind: string } | { kind: string; extra: number }, 'kind' | 'extra'>>
>;
