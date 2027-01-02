# Error Classes

`Result` is designed for typed domain errors via `Err<E>`. The exported error classes are reserved for API misuse, unsafe unwrapping, invalid internal state, and integration mistakes.

Every library error extends `ResultError`, which extends `Error`, and exposes a stable `code` field. One `error instanceof ResultError` check finds them all.

```ts
import {
    ERR_UNWRAP_ON_ERR,
    ResultError,
    UnwrapOnErrError,
} from '@shirudo/result/errors';
import { err } from '@shirudo/result';

const result = err('not available');
const reportLibraryMisuse = (code: string, message: string) => {
    console.error(code, message);
};

try {
    result.unwrap();
} catch (error) {
    if (error instanceof UnwrapOnErrError && error.code === ERR_UNWRAP_ON_ERR) {
        console.error('Tried to unwrap an Err:', error.errorValue);
    }

    if (error instanceof ResultError) {
        reportLibraryMisuse(error.code, error.message);
    }
}
```

| Class | Code | When it is thrown | Extra fields |
| :---- | :--- | :---------------- | :----------- |
| `InvalidResultStateError` | `ERR_INVALID_RESULT_STATE` | A value breaks at runtime what the types promise: a Result-like value is neither a valid `Ok` nor a valid `Err`, a value that is no `Result` stands where one is expected, or an input has the wrong kind, such as an array in `sequenceRecord()`. | `context?: string` |
| `TaskYieldNotResultError` | `ERR_TASK_YIELD_NOT_RESULT` | `task()` receives a yielded value that is not a `Result`; usually caused by `yield` instead of `yield*`. | `yieldedValue: unknown` |
| `MatchOnOkError` | `ERR_MATCH_ON_OK` | `.matchError()`, `.matchErrorAsync()` or `matchTag()` is called on an `Ok`. Typed code cannot make this call without a cast. | none |
| `MatchHandlerNotResultError` | `ERR_MATCH_HANDLER_NOT_RESULT` | A `.matchErrorToResult()` / `.matchErrorToResultAsync()` handler returns a naked value instead of `ok(...)` or `err(...)`. | `handlerName: string`, `returnedValue: unknown` |
| `MatchTagMissingHandlerError` | `ERR_MATCH_TAG_MISSING_HANDLER` | `matchTag()` finds no own handler for the tag of the `Err` value, or the handler is not a function. | `tagValue: unknown` |
| `UnwrapOnErrError` | `ERR_UNWRAP_ON_ERR` | `.unwrap()` is called on an `Err`. | `errorValue: unknown` |
| `UnwrapErrOnOkError` | `ERR_UNWRAP_ERR_ON_OK` | `.unwrapErr()` is called on an `Ok`. | `okValue: unknown` |
| `ExpectOkError` | `ERR_EXPECT_OK` | `.expect(message)` is called on an `Err`. | `expectedMessage: string`, `errorValue: unknown` |
| `ExpectErrError` | `ERR_EXPECT_ERR` | `.expectErr(message)` is called on an `Ok`. | `expectedMessage: string`, `okValue: unknown` |

The default message of `InvalidResultStateError` is "Result is neither Ok nor Err". A throw site that knows more replaces it through the second constructor argument, `new InvalidResultStateError(context?, message?, options?)`. `sequenceRecord()` names an array and the property that holds no `Result`. `sequence()`, `partition()`, `collectFirstOk()` and `collectAllErrors()` name the index of the input that is no `Result`, and `collectFirstOkAsync()` and `collectFirstOkParallelAsync()` name the input that fulfilled with no `Result`. `fromSerialized()` names the envelope that it received. The code stays `ERR_INVALID_RESULT_STATE` in every case.

`UnwrapOnErrError` and `ExpectOkError` carry the Err payload as the standard `cause`, so a logger that follows the cause chain shows the original error and its stack. An `undefined` payload sets no `cause`. An Ok value is no error, so `UnwrapErrOnOkError` and `ExpectErrError` set no `cause`; they hold the value in `okValue`. `fromSerialized()` carries the exception that it caught while it read the envelope.

## Error Code Constants

- `ERR_INVALID_RESULT_STATE`
- `ERR_TASK_YIELD_NOT_RESULT`
- `ERR_MATCH_ON_OK`
- `ERR_MATCH_HANDLER_NOT_RESULT`
- `ERR_MATCH_TAG_MISSING_HANDLER`
- `ERR_UNWRAP_ON_ERR`
- `ERR_UNWRAP_ERR_ON_OK`
- `ERR_EXPECT_OK`
- `ERR_EXPECT_ERR`
