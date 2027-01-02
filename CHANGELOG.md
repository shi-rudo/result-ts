# Changelog

## 2.1.0 - Unreleased

### Changed

- `fromPromise()`, `tryAsync()`, `tryCatchAsync`, `tryMapAsync`, `collectFirstOkAsync()` and `collectFirstOkParallelAsync()` await an `errorMapper` that returns a promise, and `task()` awaits `onThrow`. The `Err` held the promise itself, and a rejection of that promise was an unhandled rejection. The `Err` now holds the mapped error, its type is the awaited type, and a rejection of the mapper rejects the call, as an exception in a synchronous mapper does. Code that awaited the promise in `result.error` still works. Code that calls `.then()` on it must use the value instead. The compiler reports such a call, except behind a generic wrapper that passes on a mapper of type `(error: unknown) => E`: with an async mapper, its `E` is still inferred as the promise. Declare the mapper there as `(error: unknown) => E | PromiseLike<E>`.
- The same functions await every thenable that the mapper returns, as `mapErrAsync` does. An error that has a `then` method of its own, such as a lazy database query, was stored in the `Err` as it is. Return it inside an object, such as `{ query }`, to keep it.

## 2.0.1 - 2026-12-30

### Fixed

- `collectFirstOkAsync()`, `collectFirstOkParallelAsync()`, `task()` and `.matchErrorToResult()` no longer let a native promise end the Node.js process under zone.js. zone.js replaces the global `Promise`, and the `then` of that class throws for a native promise, such as the one an async function returns. A late rejection of an input that the call no longer reads was therefore an unhandled rejection.
- `collectFirstOkParallelAsync()` no longer ends the Node.js process when an input fulfils with a value that throws while the call reads it, such as a Proxy. The exception was an unhandled rejection, also after another input won with an `Ok`. It now rejects the call, or is discarded when an `Ok` already won.
- `collectFirstOkParallelAsync()` calls `errorMapper` only when every input failed. It also ran after an `Ok` won, and an exception from it was lost.
- `isResult()` returns `false` for a value that throws while the check reads it, such as a revoked Proxy. It passed the exception on. The collection helpers now throw `InvalidResultStateError` for such an input.

## 2.0.0 - 2026-12-30

`docs/migration/v2.md` lists every breaking change with its replacement.

### Removed

- `.serialize()`, deprecated in 1.1.0. Use `.toSerialized()`. The shape changes from `{ isSuccess, data?, error? }` to `{ _tag: 'Ok', value } | { _tag: 'Err', error }`, so a receiver reads the state from `_tag`.
- The `.toUserFriendly()` method. It copied `error.message` into its return value, so a response built from it could show a client the host name, path or query of an internal error. Its type was no discriminated union either: `data` stayed optional after a check of `isSuccess`. Use `.fold()` and map each error to a text that is safe for the client.
- `unwrapOrDefault()`, deprecated in 1.1.0. Use `unwrapOr()`, which takes the same arguments.
- `ERR_INVALID_STATE`, deprecated in 1.1.0. Use `ERR_INVALID_RESULT_STATE`, which holds the same string.
- The operators `match`, `matchAsync`, `mapOr` and `mapOrElse`. `match` and `matchAsync` were identical to `fold` and `foldAsync`, and `mapOr` and `mapOrElse` computed the same value with positional arguments. Use `fold` and `foldAsync`.
- The aliases `bimap`, `all`, `Result.all` and `gen`. Use `mapBoth`, `sequence`, `Result.sequence` and `task`.
- The aliases `tryFn` and `Result.is`. Use `Result.try` and `isResult`. Each was a second name for one function, while the name table promises one name per concept.
- `ResultTypeError`. Every library error now extends `ResultError`, so one `error instanceof ResultError` check finds them all. Before, `unwrap()` and `expect()` threw errors without a common base class: one extended `TypeError`, the other `ResultError`. `error instanceof TypeError` is no longer true for `TaskYieldNotResultError`, `MatchOnOkError`, `MatchHandlerNotResultError`, `MatchTagMissingHandlerError`, `UnwrapOnErrError` and `UnwrapErrOnOkError`. Names and codes are unchanged.
- The types `OperatorFunction` and `AsyncOperatorFunction`. No signature of the library used them.
- The `.match()` method of a Result, deprecated in 1.0.0 as an alias of `.matchError()`. Use `.matchError()`, which returns the same builder, or `fold` for both states.

### Added

- `filter` and `filterAsync` join the error types of the source and of the error function, as `flatMap` does. A new error class in the error function did not compile. The error function gets the rejected value, and a type guard narrows the Ok type. In `filterAsync` only a synchronous guard narrows. An error function with an optional parameter now receives the rejected value there.
- `fromPromise()` accepts a `PromiseLike`, such as the lazy query of a database library, and the callback of `Result.tryAsync()` can return a `PromiseLike` or a plain value. Both calls awaited such a value already, but the types rejected it.
- `orElseAsync` and `recoverElseAsync`, the async versions of `orElse` and `recoverElse`. In a `.pipeAsync()` chain `orElse(async ...)` did not compile, and `recoverElse(async ...)` returned an `Ok` that held the promise.
- `flatten` accepts another error type on each level and returns `Result<T, E | F>`.

### Changed

- `fromSerialized()` stays; the deprecation from 1.2.0 is withdrawn. The recommended replacement, a hand-written check of `_tag`, turns a broken payload such as `{ _tag: 'Nope' }` into `err(undefined)`, while `fromSerialized()` rejects it. It takes a `SerializedResult<T, E>`, and its error names the expected shape.
- `expectResult()` is now `expectOk()`. It matches `ExpectOkError`, `ERR_EXPECT_OK` and its counterpart `expectErr()`. The instance method `.expect()` keeps its name.
- `recoverWith()` is now `recoverElse()`. A variant that computes its fallback with a function ends in `Else`: `unwrapOrElse`, `orElse`, `recoverElse`. `okIfLazy()` keeps its name, because both of its sides are computed, not only a fallback.
- `and`, `or` and `orElse` also work as pipe operators, for example `result.pipe(or(fallback))`. Both forms type each side on its own: `and` returns `Result<U, E | F>`, and `or` and `orElse` return `Result<T | U, F>`.
- `flatten` moved from `@shirudo/result/collections` to `@shirudo/result/operators`. The root entry exports it as before.
- `matchErr()` and `matchErrAsync()` are now `matchErrorToResult()` and `matchErrorToResultAsync()`. Next to `matchError()` the old name differed only by an abbreviation, although one matcher returns a value and the other a Result. The builder types are `ErrorToResultMatchBuilder` and `AsyncErrorToResultMatchBuilder`, and the error for a handler that returns no Result is `MatchHandlerNotResultError` with the code `ERR_MATCH_HANDLER_NOT_RESULT`.
- `ResultType<T, E>` is now `SerializedResult<T, E>`. The type is the serialized shape that `toSerialized()` returns, not the type of a Result.
- Node.js 22 or later is required. `engines` says `>=22`, and the CommonJS build targets Node.js 22. Node.js 20 has reached its end of life, and the build tool tsdown 0.23 no longer runs on it.
- CI runs the test suite on Bun and Deno as well, and runs the built package in Node.js, Bun, Deno and workerd, the runtime of Cloudflare Workers. The README names these runtimes instead of "edge runtimes".
- `ok(value)` and `err(error)` type the other state as `never`, not as `any`, when the context names no type for it. The argument gives no inference for that type, so TypeScript takes it from the contextual type. Inside a collection call that was the constraint `Result<any, any>`: `sequence([ok(1), err('e')])` returned `Result<[number, any], any>`, and `sequenceRecord({ id: ok(1) })` had the error type `any`. This affected `sequence`, `Result.sequence`, `sequenceRecord`, `collectAllErrors`, `collectFirstOk`, `partition`, `collectFirstOkAsync` and `collectFirstOkParallelAsync`. An explicit `ok<number, 'e'>(1)` and the assignment of `ok(1)` to a wider `Result<number, E>` work as before. An explicit `any`, such as `ok<number, any>(1)`, becomes `never` too.
- The functions and methods that read a Result take its whole type as one type parameter instead of `T` and `E`. A call with explicit type arguments, such as `isOk<User, AppError>(result)`, no longer compiles. Remove the type arguments. `and`, `or`, `orElse`, `zip` and `combine` take one type parameter per Result, and `flatMap` and `flatMapAsync` take three instead of four.
- `.matchError()`, `.matchErrorAsync()` and `matchTag()` compile only on a Result that cannot be an `Ok`. Before, a call without a check compiled and threw `MatchOnOkError` when the Result was an `Ok`. Narrow with `.isErr()` first. A Result with the Ok type `never`, such as `err(error)`, needs no check. `.matchErrorToResult()` passes an `Ok` through and accepts every Result, as before.
- The `MatchOnOkError` constructor requires the name of the method that was called on an `Ok`. The default was `'match'`, the name of the removed method, and every caller inside the library already passed a name. TypeScript code that constructs the error without an argument no longer compiles. JavaScript code still runs, and the message then starts with `undefined()` instead of a method name.
- `sequenceRecord()` rejects an array or a tuple at compile time. Such a call compiled before and always threw `InvalidResultStateError`. Use `sequence()` for a list. An argument typed as a union of an array and a record also stops compiling. A record with the key `length` and a generic caller over `Record<string, Result<T, E>>` still compile.
- `sequenceRecord()` leaves out a key that holds `undefined`, like a missing key. Before, it threw `InvalidResultStateError`, although the type of an optional key admits `undefined`. Other values that are no `Result` still throw.
- `InvalidResultStateError` no longer starts its message with "Unreachable:". An optional second constructor argument replaces the default message. `sequenceRecord()`, `collectFirstOkAsync()` and `collectFirstOkParallelAsync()` use it to name the value that is no `Result`. The code `ERR_INVALID_RESULT_STATE` is unchanged.
- A GitHub release of a version below the current `latest` publishes under the dist-tag `latest-<major>`, for example `latest-1`. `npm install @shirudo/result` keeps resolving to the newest major.
- `Result.try()` takes an optional `errorMapper`, like `Result.tryAsync()`, `Result.fromThrowable()` and `Result.fromPromise()`. A typed error no longer needs a second step with `mapErr`. An exception that `errorMapper` throws is rethrown. A direct reference such as `fns.map(Result.try)` passes the array index as `errorMapper` and throws a `TypeError`; use `fns.map(fn => Result.try(fn))`.
- The async operators `mapAsync`, `mapErrAsync`, `flatMapAsync`, `filterAsync`, `tapAsync`, `foldAsync`, `tryCatchAsync` and `tryMapAsync` accept callbacks that return a plain value, not only a promise. A synchronous step in a `.pipeAsync()` chain needed an `async` wrapper before, and `tapAsync({ ok: console.log })` did not compile. The async matchers already accepted both.
- The operators `fold` and `foldAsync` take two functions, `fold(onOk, onErr)`, like the method `.fold()` and like `mapBoth`. They took an object `{ ok, err }`, so the same name had two call forms. Handlers that are required are arguments, and handlers that are optional, as in `tap`, are keys of an object.
- The operators `fold` and `foldAsync` return the union of both branches, like the method `.fold()`. They forced one type on both handlers, so `fold(value => value, error => error.message)` did not compile. A call with three explicit type arguments keeps compiling, because the type of the `err` branch defaults to the type of the `ok` branch.
- The API reference lists the data-first functions, such as `unwrap(result)` and `expectOk(result, message)`, which the root entry exports next to the instance methods. `pnpm docs:check` now checks their names as well.
- `ExpectErrError` no longer sets `cause`. It set the Ok value there, but an Ok value is no error, and a logger that follows the cause chain showed it as the origin of the failure. The value stays in `okValue`. `UnwrapErrOnOkError` sets no `cause` either.

### Fixed

- `sequence()`, `partition()`, `collectFirstOk()` and `collectAllErrors()` throw `InvalidResultStateError` for an input that is no `Result`, and the message names its index. They threw a raw `TypeError` without a code, for example for `JSON.parse` output. They now check each input with `isResult()`, as `sequenceRecord()` does, so a hand-written object with `isOk` and `isErr` is rejected too.
- `zip()` throws `InvalidResultStateError` for an invalid left Result when the right one is an `Err`. It returned the `Err` before and hid the invalid input. `combine()` already threw.
- `task()` passes an exception of the function that creates the generator to `onThrow`. The call rejected with it before, although `onThrow` maps every other exception.
- `collectFirstOkAsync()` no longer ends the Node.js process when a started promise input rejects before the call awaits it. A promise input had a handler only once the loop awaited it. A rejection that arrived while the call awaited an earlier input, or after the call returned at the first `Ok`, at a non-Result value or at a throw, was an unhandled rejection, which ends Node.js by default. The call now attaches a handler to every native promise input when it starts, as `collectFirstOkParallelAsync()` already did, and the loop still collects the rejection as a failed attempt.
- `sequenceRecord()` keeps the errors of every record in a union. The call read only the keys that all records share, so `{ card: Result<string, 'a'> } | { iban: Result<string, 'b'> }` gave the error type `never`.
- `sequenceRecord()` reads a getter that a class declares. The type of the result named the key, but the call skipped it, so an `Err` from the getter was lost and the result was an `Ok` without that key. An inherited property that holds no `Result` is still ignored.
- The async operators and the async matchers unwrap a `PromiseLike`, such as the lazy query of a database library. `mapAsync(() => query)` typed the value as the query, although the call awaits it. `Awaitable<T>` is now `T | PromiseLike<T>`, so `flatMapAsync` and the thunks of `collectFirstOkAsync` and `collectFirstOkParallelAsync` accept a thenable of a Result as well.
- `collectFirstOkParallelAsync()` no longer leaves a promise input without a handler when an earlier thunk throws synchronously. Before, only the inputs that started before the throw got a handler. A later promise input that rejected was then an unhandled rejection. The call now attaches a handler to every native promise input before it runs a thunk, as `collectFirstOkAsync()` does. A thenable input before the throwing thunk no longer replaces the exception of the thunk with a `TypeError`. Both functions recognize a native promise by its internal slot, not by its `Symbol.toStringTag`.
- `collectFirstOkParallelAsync()` reads every input like `Promise.all` does, as `collectFirstOkAsync()` already did. A plain value from an untyped caller threw a raw `TypeError`. A `Result` now counts as a fulfilled input, and another value rejects the call with `InvalidResultStateError`. The `then` of a thenable input ran twice; it now runs once, and not at all when a later thunk throws.
- `task()` returns the value of a `finally` block that ends the generator itself. After an `Err`, a `return` in a `finally` block and the value of a later attempt after a `continue` were dropped, and the caller got the first `Err`. The same `finally` block after a `throw` already replaced the exception. A generator that completes with `undefined` keeps the `Err`.
- `task()` discards the rejection of a promise that a generator yields without `yield*`. The call rejected with `TaskYieldNotResultError`, but the promise had no handler, so its rejection ended Node.js although the caller caught the error. `.matchErrorToResult()` does the same for an async handler from an untyped caller.
- Every error class of the library keeps its `name` in a minified bundle. Before, the base classes read the name from the class at runtime. A minifier such as terser, or esbuild without `keepNames`, renames the class. `error.name` then became a short name such as `t` in logs and stack traces. Each class now sets its name as a string literal. A subclass outside the library keeps the name of its class. The `code` was not affected.
- `.whenTag()` counts a case as handled only if the tag is one literal. With a tag of type `string` or of a union type, `.run()` compiled and then threw the unhandled error. An annotated handler parameter such as `(error: AppError) => ...` had the same effect. The method lost the type parameter for the matched error, so a call with explicit type arguments no longer compiles.
- `.whenTag()` and `matchTag()` narrow an error type with several tags, such as a class with `code: 'not_found' | 'forbidden'`, and an `unknown` error. The handler received `never` before. `matchTag()` rejects an error type whose tag is not a literal, such as `code: string`, because no map can hold a handler for every value.
- The operators `tryCatch` and `tryCatchAsync` throw `InvalidResultStateError` for a Result-like value that is neither `Ok` nor `Err`, as `tryMap` and `tryMapAsync` do. They checked only for `Err`, ran the function for every other value and returned an `Ok`.
- `sequenceRecord()` types the keys of its result as writable, like `sequence()` does for its tuple. The `const` type parameter made the keys of an object literal `readonly`. The result type kept that, although the call returns a fresh object. `sequenceRecord({ a: ok(1) }).unwrap().a = 2` failed with TS2540.
- A CommonJS project under `module: Node16` or `NodeNext` now resolves the CommonJS declarations. Each entry in `exports` named one `types` file for both conditions, so TypeScript read `.d.mts` for a `require` as well, typed the package as ESM and rejected the import with TS1479. The `import` and `require` conditions now name their own declarations, and the top-level `types` matches `main`.
- `.pipe()` and `.pipeAsync()` accept a Result whose type is a union of `Ok` and `Err` with different type arguments. Two branches that return `ok(value)` and `err(error)` give such a union, for example `cond ? ok(1) : err('x')` or a function without a return annotation. On it, every operator that infers its types, such as `map` or `flatMap`, failed with TS2684, because TypeScript inferred `never` for its type parameters. Each step now receives the union as one `Result<T, E>`. A narrowed `Ok` or `Err` keeps its type.
- `task()` keeps the error of a `return err(...)` in its type when another branch returns a plain value. The type read the whole return union at once, so `if (!active) return err('inactive'); return id;` gave `Result<number | Result<never, 'inactive'>, E>`, while the call resolved to `Err('inactive')`. Each member of the return union now counts on its own, and the type is `Result<number, E | 'inactive'>`.
- `sequenceRecord()` keeps an own key `__proto__` as a property of the result. It assigned each value with `out[key] = value`, and for the key `__proto__` that assignment ran the setter of `Object.prototype`. A record built from `JSON.parse('{"__proto__": {"isAdmin": true}}')` therefore gave a result whose prototype held `isAdmin: true`, and the key itself was missing. A primitive value under that key was dropped. The result now gets each key as an own data property, and its prototype stays `Object.prototype`.
- A Result whose type is a union with several error or value types works with every method, function and operator. A function that returns `err(new NotFound())`, `err(new Forbidden())` and `ok(user)` without a return annotation gives such a union. `.isOk()`, `.unwrapOr()`, `.fold()` and `isOk(result)` failed on it with TS2684 or TS2345, and so did `matchTag()`, and `flatMap`, `flatMapAsync` and `orElse` with a callback that returns it.
- `UnwrapOnErrError` now carries the Err payload as `cause`, as `ExpectOkError` already did. `err(dbError).unwrap()` lost the original error from the cause chain, so a logger showed no stack of it. Both errors and `fromSerialized()` now set `cause` through the constructor option of `Error`, which makes it non-enumerable like a native cause. The constructors of `ResultError` and `InvalidResultStateError` accept that option as their last argument.

## 1.2.0 - 2026-09-22

### Deprecated

- `fromSerialized()` is deprecated and will be removed in 2.0. It validates only the envelope, the `_tag` discriminant plus the absence of the key of the other state, while its type parameters claim `T` and `E` for whatever `JSON.parse` returned, the same kind of unverified type claim that 1.1.0 removed from `fromPromise<T, MyError>(promise)`; and it throws `InvalidResultStateError` for malformed input at exactly the boundary where a Result should be returned. Validate foreign payloads with your schema tool and rebuild with `parsed._tag === 'Ok' ? ok(parsed.value) : err(parsed.error)`; the shape is exported as `ResultType<T, E>`.

### Changed
- `ResultType<T, E>` now marks the payload key optional exactly where `T` or `E` admits `undefined`. `JSON.stringify` drops a key whose value is `undefined`, so `Ok(undefined)` arrives as `{"_tag":"Ok"}`, but the type demanded `value` for every `T`. A payload validated against `ResultType<void, ApiError>` therefore could not be described at all, and the documented rebuild `parsed._tag === 'Ok' ? ok(parsed.value) : err(parsed.error)` needed a cast for every `Result<void, E>`. The key stays required wherever `T` or `E` excludes `undefined`, and `toSerialized()` still writes it in every case. The condition has a price: a generic helper over `ResultType<T, E>` reads the payload as `T | undefined` and needs a cast, because TypeScript cannot resolve the condition while `T` is a type parameter. At a concrete instantiation the payload keeps its type. The type tests pin all three. The change is breaking at the type level for a consumer that names the previous shape: `{ _tag: 'Ok'; value: T } | { _tag: 'Err'; error: E }` no longer accepts the return of `toSerialized()` wherever `T` or `E` admits `undefined`, although the returned object always carries the key.

- `toSerialized()` documentation no longer promises a `fromSerialized()` round-trip; it describes the plain discriminated `ResultType<T, E>` shape, which `JSON.stringify` encodes exactly as it encodes the Result, and the `ok`/`err` rebuild. The `serialize()` deprecation notice points to `toSerialized()` alone. README, the API reference, and the agent skill were updated accordingly, and the skill's boundary example now validates the payload instead of asserting its type.
- `toSerialized()` is now tested on its own in `result.test.ts` (shape, `Ok(undefined)`, `JSON.stringify` equivalence, JSON round-trip via `ok`/`err`, malformed state) instead of only through the `fromSerialized()` tests.
- `collectFirstOkAsync()` and `collectFirstOkParallelAsync()` now type the collected errors honestly and accept an optional `errorMapper`. Both collect a rejected input as a failed attempt, but they pushed the raw rejection reason into an array typed as the inputs' `E`, so `E[]` could hold an unmapped `unknown` at runtime. Without `errorMapper` the error array is now `unknown[]`; with `errorMapper: (error: unknown) => F` it is `Array<E | F>`, `Err` values pass through untouched, and bugs inside the mapper are rethrown, the same contract as `fromPromise` and `tryAsync`. Callers that relied on the old `E[]` type without a mapper must add one.
- The compile-time exhaustiveness guarantee of `matchError()`, `matchErr()` and their async variants is now documented with its precondition. The check is structural, so each error class needs a distinguishing member such as a literal `readonly code`; two classes of the same shape count as one case, `run()` compiles with one of them unhandled, and the unhandled error is rethrown at runtime. README, the matching guide and the builder docstring state the rule, and the type tests pin both the guard for distinguishable classes and the limit for look-alike classes.

- The `./operators` and `./collections` entries now re-export their modules with `export *`, and the root entry re-exports those two entries instead of listing their modules a second time. The exported names of all four entries are unchanged. Before, every operator and collection stood in three hand-maintained lists that nothing compared, so a new export in a core module reached the root entry and could miss its subpath entry in silence. `pnpm check` now also verifies that every value export of `./errors`, `./operators` and `./collections` reaches the root entry.
- A GitHub release now publishes the package. The workflow `release.yml` checks that the release tag matches the version in `package.json`, and it publishes through npm trusted publishing, so npm attaches a provenance attestation to the version. `SECURITY.md` describes this release pipeline and the other trust boundaries of the library.

### Fixed

- `collectFirstOkAsync()` and `collectFirstOkParallelAsync()` now validate every fulfilled value with `isResult()` and reject with `InvalidResultStateError` when an input fulfils with something that is not a Result. Previously the sequential variant, and the parallel variant when no `Ok` arrived, leaked a raw `TypeError` from calling `isOk()` on the value, and the parallel variant's first-Ok race swallowed that `TypeError` in its rejection guard, so a malformed input was hidden entirely whenever another input was observed as `Ok` first. An `Ok` that won the race before the malformed value was observed still wins.
- `collectFirstOkParallelAsync()` now rethrows a thunk's synchronous exception as a programmer error, as `collectFirstOkAsync()` always did. Previously the parallel variant deferred the thunk call into a promise chain, so a synchronous throw was silently collected as an error value, or hidden entirely when another input yielded `Ok`. Attempts that already started are abandoned without an unhandled rejection.
- The matcher builder classes `ErrorMatchBuilder`, `AsyncErrorMatchBuilder`, `ErrMatchBuilder`, and `AsyncErrMatchBuilder` are now exported as types from the root entry. They are the return types of `.matchError()`, `.matchErrorAsync()`, `.matchErr()`, and `.matchErrAsync()`, but a consumer could not name them: a library compiled with `declaration: true` that exported a function returning a builder failed with TS4094 and TS7056, and an explicit annotation was impossible because the import failed with TS2305. The package export check now compiles such a library consumer with declaration emit.
- `task()` now applies the yield protocol inside `finally` blocks that run during an `Err` short-circuit or before a `TaskYieldNotResultError`: `yield*` on an `Ok` receives the Ok value, an `Err` yielded there replaces the pending `Err` (as a `throw` inside `finally` replaces a pending exception) and skips the rest of that block while outer `finally` blocks still run, and a plain value yielded there throws `TaskYieldNotResultError`. Previously the cleanup was resumed with `undefined`, so `const conn = yield* ok(resource)` in a `finally` block produced a `TypeError` that hid the original `Err`, and an `Err` yielded during cleanup was silently dropped.
- `fromSerialized()` now accepts JSON payloads in which `JSON.stringify` dropped an `undefined` `value` or `error` key. Its docstring promises the shape that `JSON.stringify` produces for a Result, but the guards also demanded the key, so the payloads `{"_tag":"Ok"}` and `{"_tag":"Err"}` threw `InvalidResultStateError`. Every `Result<void, E>` that crossed a JSON boundary failed here, while the in-memory round trip through `toSerialized()` kept working, because that object always carries the key. The guards no longer demand that key, so `{ _tag: 'Ok' }` rebuilds as `Ok(undefined)` and `{ _tag: 'Err' }` as `Err(undefined)`. A truncated `Err` payload therefore rebuilds instead of failing at the parse point. A payload with an unknown `_tag` is still rejected, and so is one that carries an own key of the other state, including an explicit `error: undefined` on an `Ok`, which `structuredClone` and `postMessage` preserve although `JSON.stringify` drops it. Both this guard and `hasValidPayload()` in `isResult()` read own properties, so an inherited key does not reject a valid payload; `isResult()` still demands the payload key of the state, which this guard no longer does. A payload that throws while the envelope is read, for example a Proxy whose `getOwnPropertyDescriptor` trap throws, is rejected with `InvalidResultStateError` and carries the original error as its `cause`. An `Ok` payload without the `value` key rebuilds as `Ok(undefined)` for every `T`, so a truncated response arrives as a success that holds `undefined`; validate foreign payloads with your schema tool, as the deprecation notice says. The `toSerialized()` docstring, the README, the API reference, and the agent skill now state that `JSON.stringify` drops the `undefined` `value` key and that `ok(parsed.value)` rebuilds the value.
- Every error message that formats a payload now survives a value that cannot be converted to a string. `UnwrapOnErrError`, `UnwrapErrOnOkError`, `ExpectOkError`, `ExpectErrError`, `MatchTagMissingHandlerError` and `toUserFriendly()` ran `String(value)` on the payload, which calls the `toString`, `valueOf` or `Symbol.toPrimitive` of that value. An object with a null prototype has none of them, so `err(Object.create(null)).unwrap()` threw a raw `TypeError` with no `code`, and a hostile converter threw its own exception; a caller that matches on the code never saw the intended error. The payload is now described through a guarded conversion that falls back to `Object.prototype.toString`, and to `[unprintable <type>]` when the `Symbol.toStringTag` of the value throws as well.
- `toUserFriendly()` now also guards the access to the payload, not only its conversion. It read `'message' in error` and `error.message` outside the guard, so a `message` getter that throws, or a Proxy whose `has` trap throws, still escaped as a raw error without a `code`. Both cases now describe the error value itself.
- The API reference no longer documents a `fromResult(fn)` utility. The library never exported that name; `Result.try(fn)` and `Result.fromThrowable(fn, errorMapper?)` are the real exports and were already listed. `docs/api/errors.md` now carries `MatchTagMissingHandlerError` and `ERR_MATCH_TAG_MISSING_HANDLER`, which `matchTag()` throws and which the reference of the error classes left out. `pnpm docs:check` now guards both cases: every name that the API reference documents as an entry must be importable from the root entry, a documented namespace member such as `Result.try` must exist, and every error class and `ERR_` code of `src/errors.ts` must appear in the reference. Before, the gate only compiled the `ts` code fences, so drift in prose passed. The name check now reads every entry head, which covers the tables and the bare-name bullets of `docs/api/operators.md` as well, not only the list items that open with a call. The head is the leading run of code spans, so prose in the description of an entry is not mistaken for a claimed export, and fenced blocks are skipped, because they are compiled as examples.
- `sequenceRecord()` now skips a non-enumerable own property whose value is not a `Result`. It iterated `Reflect.ownKeys()` and demanded a `Result` behind every key, so a hidden helper field on an otherwise valid record threw `InvalidResultStateError` although the call type-checked. A non-enumerable property that holds a `Result` stays an input, because `keyof` does not skip it either, and dropping it would return an `Ok` whose object misses a key that its own type promises. Symbol keys stay supported. An array now throws instead of sequencing into an object keyed by its indices: its `length` is a non-enumerable non-`Result`, and a list of Results belongs to `sequence()`. A non-enumerable property that holds no `Result` stays ignored, even where the type of the record declares that key.

## 1.1.1 - 2026-07-04

### Changed

- Documentation only, no code changes. The README was rewritten: the intro leads with the signature payoff, the Why sections argue the pattern and the library's guarantees, the Quick Start shows pipe composition instead of a switch block, error discriminants use `code` instead of `type` across all examples, an exhaustive `matchError` workflow example and a When Not to Use It section were added, and static version badges were removed.
- CI actions were updated to their current majors (checkout v7, setup-node v6, codecov v7).

## 1.1.0 - 2026-07-04

### Added

- `toSerialized()` serializes a Result into the discriminated shape `{ _tag: 'Ok', value }` / `{ _tag: 'Err', error }`, and the new `fromSerialized()` rebuilds a real Result from it — including an unambiguous `Ok(undefined)` and JSON round-trips.

### Deprecated

- `serialize()` — its format cannot round-trip (`Ok(undefined)` is indistinguishable from a missing `data` field). Use `toSerialized()` / `fromSerialized()`.
- `unwrapOrDefault()` — misleading name (Rust's `unwrap_or_default` takes no argument); use `unwrapOr()`.
- `ERR_INVALID_STATE` — use `ERR_INVALID_RESULT_STATE`.

### Fixed

- `matchErrorAsync()` and `matchErrAsync()` now evaluate handlers lazily on the first awaited `run()`/`otherwise()` call (memoized). Abandoned builder chains no longer start handler promises, so a rejecting handler can no longer cause an unhandled rejection, and handler side effects no longer run when the chain is never consumed.
- `matchTag()` no longer resolves handlers from the prototype chain: a tag value like `"toString"` previously invoked `Object.prototype.toString` as a handler instead of failing. A missing handler now throws the new `MatchTagMissingHandlerError` (code `ERR_MATCH_TAG_MISSING_HANDLER`, carries `tagValue`) instead of a misleading `InvalidResultStateError`.
- `expect()`, `expectErr()`, `expectResult()`, and the `expectErr` utility now preserve the original Result payload on the thrown error: `ExpectOkError` carries `errorValue`, `ExpectErrError` carries `okValue`, both set `cause` and include the value in the message.
- `task()` now completes generator cleanup on all abort paths: cleanup errors on the yield-not-a-Result path route through `onThrow` when provided, and `finally` blocks containing `yield` are driven to completion instead of being abandoned mid-cleanup.
- `contains()` and `containsErr()` compare with `Object.is` (SameValue), so `NaN` values are found; `+0`/`-0` are now distinct.

### Changed

- The internal Result brand symbol now lives on the shared prototype instead of being defined per instance, making `ok()`/`err()` construction roughly 5x faster (the remaining cost is the deliberate `Object.freeze` immutability guarantee). `isResult()` behavior is unchanged.
- `fromPromise`, `tryAsync`, `fromThrowable`, `tryCatch`, `tryCatchAsync`, `tryMap`, and `tryMapAsync` now require the `errorMapper` argument when an explicit error type parameter is supplied. Previously, calls like `fromPromise<T, MyError>(promise)` compiled without a mapper while the runtime error stayed unmapped (`unknown`), so the declared error type was a lie. Such calls are now compile errors; calls without explicit type parameters keep returning `unknown` errors as before.

## 1.0.2 - 2026-06-28

### Fixed

- `task()` now runs the generator's `finally` blocks before the `TaskYieldNotResultError` and `InvalidResultStateError` paths, matching the cleanup already performed on the normal `Err` short-circuit.

### Changed

- Clarified the deprecated `Result.match()` JSDoc to distinguish it from the `match({ ok, err })` pipe operator.

## 1.0.1 - 2026-05-28

### Fixed

- Fixed the release-quality CI order so package exports are built before documentation examples are type-checked in clean checkouts.
- Added Node 20 and Node 22 CI coverage for the quality workflow.
- Added an edge-runtime compatibility check for built ESM artifacts.
- Added the missing MIT license file.
- Removed the Codecov badge from the README.

## 1.0.0 - 2026-05-27

### Breaking Changes

- `Ok` no longer exposes an `error` property and `Err` no longer exposes a `value` property. Access `result.value` or `result.error` only after narrowing with `.isOk()` or `.isErr()`.
- `Result.fromPromise()` / `fromPromise()` now rethrow exceptions raised by `errorMapper` instead of converting mapper bugs into `Err` values.
- `matchErr()` handlers must now return a `Result` explicitly. Return `ok(value)` for recovery and `err(error)` for mapped errors.
- `matchErr().when(...)`, `matchErr().whenGuard(...)`, and `matchErr().otherwise(...)` now reject non-Result handler returns at runtime with `MatchErrHandlerNotResultError`.
- The package is promoted to the `1.0.0` major line.

### Migration

Before:

```ts
result
  .matchErr()
  .when(ParseError, error => new ValidationError(error.message))
  .otherwise(error => new UnknownError(String(error)));
```

After:

```ts
result
  .matchErr()
  .when(ParseError, error => err(new ValidationError(error.message)))
  .otherwise(error => err(new UnknownError(String(error))));
```

For recovery, wrap the recovered value in `ok(...)`:

```ts
result
  .matchErr()
  .when(NetworkError, () => ok(cachedValue))
  .otherwise(error => err(error));
```

### Fixed

- Added `Result.is`, `Result.fromThrowable`, `Result.tryAsync`, `Result.sequence`, `Result.all`, and `Result.combine` as namespace entrypoints.
- Added `matchTag(result, key, handlers)` for exhaustive object matching over discriminated-union errors.
- Added subpath exports for `@shirudo/result/errors`, `@shirudo/result/operators`, and `@shirudo/result/collections`, backed by ESM/CJS/type resolution checks.
- Added `pnpm docs:check` to compile-check TypeScript examples from README and docs.
- Added `pnpm check`, `pnpm check:clean`, and a GitHub Actions CI workflow for the full release quality chain.
- Documented the 1.0 decision to keep async composition on `Promise<Result<T, E>>` instead of adding a lazy async wrapper.
- Hardened `isResult` with a stable internal brand and `_tag`/payload validation instead of relying on `instanceof` only.
- Added `.matchError()` as the explicit name for Err-only fluent matching. `.match()` remains available as a compatibility alias.
- Added `.whenTag(key, value, handler)` to fluent matchers for discriminated-union error types.
- Added `.matchErrorAsync()` and `.matchErrAsync()` for fluent async matching.
- Removed the `matchErr()` footgun where naked handler return values were silently interpreted as `Err(value)`.
- Updated matcher documentation to use the actual `.when(...)` / `.whenGuard(...)` API.
