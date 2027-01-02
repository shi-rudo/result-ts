# Result API

## Creation and Conversion

- `ok(value)` / `err(error)`: Create basic Result instances.
- `okIf(condition, okValue, errValue)`: Conditionally create `Ok` or `Err`.
- `okIfLazy(condition, okFn, errFn)`: Lazy conditional creation.
- `Result.ok(value)` / `Result.err(error)`: Static factory variants.
- `Result.try(fn, errorMapper?)`: Execute a synchronous function and catch exceptions as `Err`. Without `errorMapper` the error is `unknown`.
- `Result.fromThrowable(fn, errorMapper?)`: Wrap a throwing function and return a function that produces `Result`. Like `Result.try`, it is synchronous and does not await an `errorMapper`.
- `Result.tryAsync(fn, errorMapper?)`: Execute a function, await its return value, and catch exceptions and rejections as `Err`. The call awaits an `errorMapper` that returns a promise.
- `Result.fromNullable(value, fallback)`: Convert `null | undefined` to `Err`.
- `fromSerialized(data)`: Rebuild a Result from the shape that `.toSerialized()` returns. It checks the envelope, not the payload, so validate foreign payloads first. It throws `InvalidResultStateError` for data in another shape.
- `Result.fromPromise(promise, errorMapper?)`: Convert a promise, or another thenable such as a lazy database query, to `Promise<Result>`. Rejections become `Err`. The call awaits an `errorMapper` that returns a promise or another thenable; exceptions thrown by `errorMapper` are rethrown. In a generic wrapper, declare the mapper as `(error: unknown) => E | PromiseLike<E>`, so that `E` is the awaited error also for an async mapper.
- `Result.sequence(results)`: Convert a tuple or array of Results into a Result of values.
- `Result.combine(left, right)`: Combine two Results and collect one or both errors in an array.
- `.toPromise()`: Convert `Ok` to a resolved promise and `Err` to a rejected promise.
- `.toNullable()`: Convert `Ok` to the value and `Err` to `null`.

## Instance Methods

- `.isOk()`: Type guard for `Ok`.
- `.isErr()`: Type guard for `Err`.
- `.unwrap()`: Return the `Ok` value or throw `UnwrapOnErrError`.
- `.unwrapErr()`: Return the `Err` value or throw `UnwrapErrOnOkError`.
- `.unwrapOr(defaultValue)`: Return the `Ok` value or a default.
- `.unwrapOrElse(fn)`: Return the `Ok` value or compute a default from the error.
- `.unwrapOrThrow()`: Return the `Ok` value or throw the original error.
- `.expect(message)`: Return the `Ok` value or throw `ExpectOkError`.
- `.expectErr(message)`: Return the `Err` value or throw `ExpectErrError`.
- `.fold(onOk, onErr)`: Handle both states and return a single value.
- `.pipe(...)`: Chain synchronous operators.
- `.pipeAsync(...)`: Chain asynchronous operators.
- `.matchError()`: Start an Err-only fluent matcher. It compiles only after `.isErr()` narrowing, or if the Ok type is `never`.
- `.matchErrorAsync()`: Async variant of `.matchError()`.
- `.matchErrorToResult()`: Transform Err cases while returning a `Result`.
- `.matchErrorToResultAsync()`: Async variant of `.matchErrorToResult()`.

The matcher methods return the builder types `ErrorMatchBuilder`, `AsyncErrorMatchBuilder`, `ErrorToResultMatchBuilder`, and `AsyncErrorToResultMatchBuilder`. The package exports them as types, so a function that returns a started builder can be annotated and compiled with `declaration: true`.
- `.toSerialized()`: Convert to the plain discriminated shape `{ _tag: 'Ok', value } | { _tag: 'Err', error }` (`SerializedResult<T, E>`), which `JSON.stringify` encodes exactly as it encodes the Result itself. Rebuild with `fromSerialized()`. `JSON.stringify` drops a key whose value is `undefined`, so `Ok(undefined)` arrives as `{"_tag":"Ok"}` and `fromSerialized()` rebuilds it. `SerializedResult<T, E>` marks the payload key optional exactly where `T` or `E` admits `undefined`, so a schema typed as `SerializedResult<void, ApiError>` describes that payload. A generic helper over `SerializedResult<T, E>` reads the payload as `T | undefined`, because TypeScript cannot resolve the condition while `T` is a type parameter; `fromSerialized()` carries the cast that such a rebuild needs. `JSON.stringify` also loses the non-enumerable fields of an `Error`. `err(new Error('boom'))` arrives as `{"_tag":"Err","error":{}}`. An `Error` subclass keeps its own enumerable fields, such as `code`, and loses `message` and `stack`. `fromSerialized()` then returns a plain object typed as `E`. Before `.toSerialized()`, map `E` to a JSON-safe payload with a stable code. If `E` has a `toJSON()` method, `JSON.stringify` calls it. Check what it writes. A log serialization can carry the stack and the technical details, so never send it to a client.

## Data-First Functions

Each function does what the instance method of the same name does, with the Result as its first argument. A function reference can replace a lambda, for example in `results.filter(isOk)`.

- `isOk(result)` / `isErr(result)`: Type guards, like `.isOk()` and `.isErr()`.
- `unwrap(result)`: Like `.unwrap()`.
- `unwrapErr(result)`: Like `.unwrapErr()`.
- `unwrapOr(result, defaultValue)`: Like `.unwrapOr()`.
- `unwrapOrElse(result, fn)`: Like `.unwrapOrElse()`.
- `unwrapOrThrow(result)`: Like `.unwrapOrThrow()`.
- `expectOk(result, message)`: Like `.expect()`. The name `expect` would clash with the global `expect` of test runners.
- `expectErr(result, message)`: Like `.expectErr()`.
- `toPromise(result)` / `toNullable(result)`: Like `.toPromise()` and `.toNullable()`.

## Utilities

All APIs remain available from the package root. Focused subpath exports are also available for users who prefer narrower imports:

- `@shirudo/result/errors`
- `@shirudo/result/operators`
- `@shirudo/result/collections`

- `isResult(value)`: Check whether a value is a valid branded `Result` with a matching `_tag` and payload shape.
- `matchTag(result, key, handlers)`: Exhaustively match discriminated-union Err values by tag. It has the same precondition as `.matchError()`.
- `contains(result, value)`: Check whether an `Ok` contains a value.
- `containsErr(result, error)`: Check whether an `Err` contains an error.
