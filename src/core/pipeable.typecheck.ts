import { err, flatMap, flatMapAsync, fold, map, mapAsync, mapErr, ok, type Err, type Ok, type Result } from '../index';

type Equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends
    (<T>() => T extends B ? 1 : 2) ? true : false;

type Expect<T extends true> = T;

declare const condition: boolean;

// The inferred return type is the union Err<never, 'negative'> | Ok<number, never>.
function parse(value: number) {
    if (value < 0) return err('negative' as const);
    return ok(value);
}

const mappedConditional = (condition ? ok(1) : err('invalid' as const)).pipe(map(value => value + 1));
type PipeAcceptsAConditionalOfOkAndErr = Expect<Equal<typeof mappedConditional, Result<number, 'invalid'>>>;

const chained = parse(1).pipe(
    map(value => value * 2),
    flatMap(value => (value > 2 ? ok(String(value)) : err('small' as const)))
);
type PipeAcceptsTheInferredReturnOfAFunction = Expect<Equal<typeof chained, Result<string, 'negative' | 'small'>>>;

const errorMapped = parse(1).pipe(mapErr(error => error.length));
type PipeInfersTheErrorOfTheUnion = Expect<Equal<typeof errorMapped, Result<number, number>>>;

const afterCustomStep = ok(1).pipe(
    source => (source.isOk() ? ok(String(source.value)) : err(0)),
    map(value => value.length)
);
type PipeAcceptsAUnionFromAnEarlierStep = Expect<Equal<typeof afterCustomStep, Result<number, number>>>;

declare const narrowed: Ok<number, string>;
const narrowedValue = narrowed.pipe(source => source.value);
type PipeKeepsANarrowedOk = Expect<Equal<typeof narrowedValue, number>>;

const mappedAsync = parse(1).pipeAsync(
    mapAsync(async value => value + 1),
    flatMapAsync(async value => ok(String(value)))
);
type PipeAsyncAcceptsTheInferredReturnOfAFunction = Expect<
    Equal<typeof mappedAsync, Promise<Result<string, 'negative'>>>
>;

export function formatOr<T>(result: Result<T, string>, fallback: T, format: (value: T) => string): string {
    return result.pipe(fold({ ok: value => value, err: () => fallback }), format);
}

export function loadThenFormat<T>(
    result: Result<T, string>,
    load: (value: T) => Promise<T>,
    format: (value: T) => string
): Promise<string> {
    return result.pipeAsync(async source => load(source.unwrap()), format);
}

type CardOrIban = Result<'card', 'declined'> | Result<'iban', 'invalid'>;
declare const payment: CardOrIban;
declare function describePayment(payment: CardOrIban): string;
declare function describePaymentLater(payment: CardOrIban): Promise<string>;
const describedPayment = payment.pipe(describePayment);
const describedPaymentLater = payment.pipeAsync(describePaymentLater, text => text.length);
type PipeAcceptsAStepForTheExactUnion = [
    Expect<Equal<typeof describedPayment, string>>,
    Expect<Equal<typeof describedPaymentLater, Promise<number>>>,
];

declare const traced: (Ok<number, never> & { traceId: 'trace' }) | (Err<never, string> & { traceId: 'trace' });
const traceId = traced.pipe(source => source.traceId);
const mappedTraced = traced.pipe(map(value => value + 1));
type PipeKeepsAnAddedProperty = [
    Expect<Equal<typeof traceId, 'trace'>>,
    Expect<Equal<typeof mappedTraced, Result<number, string>>>,
];

// @ts-expect-error The step reads a string, but the Result holds a number.
ok(1).pipe(map((value: string) => value));
