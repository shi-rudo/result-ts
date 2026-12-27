// Exercises the built package through its public API, with no runtime API
// of its own, so that Node.js, Bun, Deno and workerd run the same checks.
// Each check covers a language or platform feature that a runtime can lack
// or implement differently: generators, private fields, static blocks, the
// cause option of Error, symbols, promise brand checks and JSON.

class NotFoundError extends Error {
    code = 'not-found';
}

class RateLimitError extends Error {
    code = 'rate-limited';
}

const expectEqual = (failures, check, actual, expected) => {
    const actualText = JSON.stringify(actual);
    const expectedText = JSON.stringify(expected);
    if (actualText !== expectedText) failures.push(`${check}: expected ${expectedText}, received ${actualText}`);
};

const thrownBy = (run) => {
    try {
        run();
    } catch (error) {
        return error;
    }
    return undefined;
};

// Returns the failed checks, each with what it expected and what it received.
export async function checkLibrary(lib) {
    const { Result, ok, err, map, flatMap, mapErr, mapAsync, fold, task, matchTag, sequence, sequenceRecord } = lib;
    const failures = [];

    expectEqual(failures, 'pipe', ok(2).pipe(map(value => value * 3), flatMap(value => ok(value + 1)), fold({ ok: value => value, err: () => -1 })), 7);
    expectEqual(failures, 'pipe on Err', err('boom').pipe(map(value => value * 3), mapErr(error => `mapped ${error}`)).toSerialized(), { _tag: 'Err', error: 'mapped boom' });

    const piped = await ok(2).pipeAsync(mapAsync(async value => value + 1), map(value => value * 2));
    expectEqual(failures, 'pipeAsync', piped.toSerialized(), { _tag: 'Ok', value: 6 });

    const tasked = await task(function* () {
        const left = yield* ok(1);
        const right = yield* ok(2);
        return ok(left + right);
    });
    expectEqual(failures, 'task', tasked.toSerialized(), { _tag: 'Ok', value: 3 });
    const shortCircuited = await task(function* () {
        yield* err('stop');
        return ok('unreached');
    });
    expectEqual(failures, 'task short circuit', shortCircuited.toSerialized(), { _tag: 'Err', error: 'stop' });

    const matched = err(new RateLimitError('slow down'))
        .matchError()
        .when(NotFoundError, () => 'not found')
        .when(RateLimitError, error => `retry: ${error.message}`)
        .run();
    expectEqual(failures, 'matchError', matched, 'retry: slow down');
    expectEqual(failures, 'matchTag', matchTag(err({ code: 'network', retryAfter: 30 }), 'code', { network: error => error.retryAfter }), 30);

    const firstOk = await lib.collectFirstOkAsync([Promise.reject(new Error('down')), Promise.resolve(ok('cache'))]);
    expectEqual(failures, 'collectFirstOkAsync', firstOk.toSerialized(), { _tag: 'Ok', value: 'cache' });
    const firstOkParallel = await lib.collectFirstOkParallelAsync([Promise.reject(new Error('down')), () => ok('replica')]);
    expectEqual(failures, 'collectFirstOkParallelAsync', firstOkParallel.toSerialized(), { _tag: 'Ok', value: 'replica' });

    const key = Symbol('id');
    const record = sequenceRecord({ name: ok('ada'), [key]: ok(7) });
    expectEqual(failures, 'sequenceRecord', [record.unwrap().name, record.unwrap()[key]], ['ada', 7]);
    expectEqual(failures, 'sequence', sequence([ok(1), err('second'), err('third')]).toSerialized(), { _tag: 'Err', error: 'second' });

    const payload = new Error('db down');
    const unwrapError = thrownBy(() => err(payload).unwrap());
    expectEqual(failures, 'unwrap on Err', {
        name: unwrapError?.name,
        code: unwrapError?.code,
        isResultError: unwrapError instanceof lib.ResultError,
        isLibraryClass: unwrapError instanceof lib.UnwrapOnErrError,
        keepsCause: unwrapError?.cause === payload,
    }, { name: 'UnwrapOnErrError', code: lib.ERR_UNWRAP_ON_ERR, isResultError: true, isLibraryClass: true, keepsCause: true });

    const wire = JSON.parse(JSON.stringify(ok({ id: 1 }).toSerialized()));
    expectEqual(failures, 'serialization round trip', lib.fromSerialized(wire).unwrap(), { id: 1 });
    expectEqual(failures, 'isResult', [lib.isResult(ok(1)), lib.isResult({ _tag: 'Ok', value: 1 })], [true, false]);

    const parsed = Result.try(() => JSON.parse('not json'));
    expectEqual(failures, 'Result.try', parsed.isErr() && parsed.error.name, 'SyntaxError');

    return failures;
}
