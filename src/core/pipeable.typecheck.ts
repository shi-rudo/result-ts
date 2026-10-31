import { err, flatMap, flatMapAsync, map, mapAsync, mapErr, ok, type Ok, type Result } from '../index';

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
