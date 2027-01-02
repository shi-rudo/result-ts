# Collections

Collection helpers compose multiple Results.

```ts
import { sequence, sequenceRecord } from '@shirudo/result/collections';
```

- `sequence(results)`: Convert `Result<T, E>[]` to `Result<T[], E>`. The first error stops the process.
- `sequenceRecord(record)`: Convert a record of Results to a Result of record values. An array or a tuple does not compile; use `sequence` for a list. A getter of a class that returns a Result is an input too. A key that holds `undefined` is left out, like a missing key.
- `collectFirstOk(results)`: Return the first success, or all errors if none succeed.
- `collectFirstOkAsync(inputs, errorMapper?)`: Async sequential version of `collectFirstOk`. Inputs are promises or thunks. A thunk that throws synchronously is a programmer error and rejects the call, and so is a fulfilled value that is not a `Result`, which rejects the call with `InvalidResultStateError`. A rejected input counts as a failed attempt: without `errorMapper` the collected errors are `unknown[]`, with `errorMapper` each rejection reason becomes a typed error next to the `Err` values. The call awaits an `errorMapper` that returns a promise before the next input starts. No rejection of a promise input becomes an unhandled rejection: an early one counts when the call reaches its input, and one after the call ends is discarded. A thunk that the call did not reach never starts.
- `collectFirstOkParallelAsync(inputs, errorMapper?)`: Parallel variant where the first success wins. Same input and `errorMapper` contract as `collectFirstOkAsync`, but `errorMapper` runs only after every input failed, and the calls of an async `errorMapper` run at the same time.
- `collectAllErrors(results)`: Return all values only if every Result is `Ok`; otherwise collect all errors.
- `partition(results)`: Split Results into `[oks, errs]`.

Every collection helper throws `InvalidResultStateError` for an input that is no `Result`, such as `JSON.parse` output.

```ts
import { err, ok } from '@shirudo/result';
import { collectAllErrors, sequenceRecord } from '@shirudo/result/collections';

sequenceRecord({
    id: ok(1),
    name: ok('Ada'),
}); // Ok({ id: 1, name: 'Ada' })

collectAllErrors([ok(1), err('a'), err('b')]); // Err(['a', 'b'])
```
