import { describeValue } from './describeValue';

export const ERR_INVALID_RESULT_STATE = 'ERR_INVALID_RESULT_STATE' as const;
export const ERR_TASK_YIELD_NOT_RESULT = 'ERR_TASK_YIELD_NOT_RESULT' as const;
export const ERR_MATCH_ON_OK = 'ERR_MATCH_ON_OK' as const;
export const ERR_MATCH_HANDLER_NOT_RESULT = 'ERR_MATCH_HANDLER_NOT_RESULT' as const;
export const ERR_MATCH_TAG_MISSING_HANDLER = 'ERR_MATCH_TAG_MISSING_HANDLER' as const;
export const ERR_UNWRAP_ON_ERR = 'ERR_UNWRAP_ON_ERR' as const;
export const ERR_UNWRAP_ERR_ON_OK = 'ERR_UNWRAP_ERR_ON_OK' as const;
export const ERR_EXPECT_OK = 'ERR_EXPECT_OK' as const;
export const ERR_EXPECT_ERR = 'ERR_EXPECT_ERR' as const;

export type ResultErrorCode =
    | typeof ERR_INVALID_RESULT_STATE
    | typeof ERR_TASK_YIELD_NOT_RESULT
    | typeof ERR_MATCH_ON_OK
    | typeof ERR_MATCH_HANDLER_NOT_RESULT
    | typeof ERR_MATCH_TAG_MISSING_HANDLER
    | typeof ERR_UNWRAP_ON_ERR
    | typeof ERR_UNWRAP_ERR_ON_OK
    | typeof ERR_EXPECT_OK
    | typeof ERR_EXPECT_ERR;

const formatResultErrorMessage = (code: ResultErrorCode, message: string, context?: string): string => {
    if (context) {
        return `${code}: ${message} (context: ${context})`;
    }
    return `${code}: ${message}`;
};

// The Err payload of a failed unwrap or expect is the cause of the thrown
// error. An undefined payload adds no cause, so the error does not claim one.
// An Ok value is no error, so the errors thrown on an Ok carry no cause.
const causeOf = (payload: unknown): { cause?: unknown } | undefined => (payload === undefined ? undefined : { cause: payload });

// A library class names itself on its prototype, because a minifier renames
// the class and `new.target.name` would then read a short name such as `t`.
// A subclass outside the library has no name of its own there and keeps the
// name of its class.
const nameOf = (errorClass: Function): string =>
    Object.hasOwn(errorClass.prototype, 'name') ? errorClass.prototype.name : errorClass.name;

export class ResultError extends Error {
    static {
        this.prototype.name = 'ResultError';
    }

    readonly code: ResultErrorCode;
    readonly context?: string;

    constructor(message: string, code: ResultErrorCode, context?: string, options?: { cause?: unknown }) {
        super(formatResultErrorMessage(code, message, context), options);
        this.code = code;
        this.context = context;
        this.name = nameOf(new.target);
        Object.setPrototypeOf(this, new.target.prototype);
    }
}

export class ResultTypeError extends TypeError {
    static {
        this.prototype.name = 'ResultTypeError';
    }

    readonly code: ResultErrorCode;
    readonly context?: string;

    constructor(message: string, code: ResultErrorCode, context?: string, options?: { cause?: unknown }) {
        super(formatResultErrorMessage(code, message, context), options);
        this.code = code;
        this.context = context;
        this.name = nameOf(new.target);
        Object.setPrototypeOf(this, new.target.prototype);
    }
}

const INVALID_RESULT_STATE_MESSAGE = 'Result is neither Ok nor Err';

export class InvalidResultStateError extends ResultError {
    static {
        this.prototype.name = 'InvalidResultStateError';
    }

    constructor(context?: string, message: string = INVALID_RESULT_STATE_MESSAGE, options?: { cause?: unknown }) {
        super(message, ERR_INVALID_RESULT_STATE, context, options);
    }
}

export class TaskYieldNotResultError extends ResultTypeError {
    static {
        this.prototype.name = 'TaskYieldNotResultError';
    }

    readonly yieldedValue: unknown;

    constructor(yieldedValue: unknown) {
        super('task() expected yielded values to be Result. Use `yield*` on a Result.', ERR_TASK_YIELD_NOT_RESULT);
        this.yieldedValue = yieldedValue;
    }
}

export class MatchOnOkError extends ResultTypeError {
    static {
        this.prototype.name = 'MatchOnOkError';
    }

    constructor(methodName: string) {
        super(`${methodName}() can only be called on Err results. Use \`if (result.isErr()) { ... }\` first.`, ERR_MATCH_ON_OK);
    }
}

export class MatchHandlerNotResultError extends ResultTypeError {
    static {
        this.prototype.name = 'MatchHandlerNotResultError';
    }

    readonly handlerName: string;
    readonly returnedValue: unknown;

    constructor(handlerName: string, returnedValue: unknown) {
        super(`matchErrorToResult().${handlerName}() handlers must return a Result. Wrap values with ok(...) or err(...).`, ERR_MATCH_HANDLER_NOT_RESULT);
        this.handlerName = handlerName;
        this.returnedValue = returnedValue;
    }
}

export class MatchTagMissingHandlerError extends ResultTypeError {
    static {
        this.prototype.name = 'MatchTagMissingHandlerError';
    }

    readonly tagValue: unknown;

    constructor(tagValue: unknown) {
        super(`matchTag() has no handler for tag "${describeValue(tagValue)}".`, ERR_MATCH_TAG_MISSING_HANDLER);
        this.tagValue = tagValue;
    }
}

export class UnwrapOnErrError extends ResultTypeError {
    static {
        this.prototype.name = 'UnwrapOnErrError';
    }

    readonly errorValue: unknown;

    constructor(errorValue: unknown) {
        super(`Called unwrap() on Err: ${describeValue(errorValue)}`, ERR_UNWRAP_ON_ERR, undefined, causeOf(errorValue));
        this.errorValue = errorValue;
    }
}

export class UnwrapErrOnOkError extends ResultTypeError {
    static {
        this.prototype.name = 'UnwrapErrOnOkError';
    }

    readonly okValue: unknown;

    constructor(okValue: unknown) {
        super(`Called unwrapErr() on Ok: ${describeValue(okValue)}`, ERR_UNWRAP_ERR_ON_OK);
        this.okValue = okValue;
    }
}

export class ExpectOkError extends ResultError {
    static {
        this.prototype.name = 'ExpectOkError';
    }

    readonly expectedMessage: string;
    readonly errorValue: unknown;

    constructor(expectedMessage: string, errorValue?: unknown) {
        super(errorValue === undefined ? expectedMessage : `${expectedMessage}: ${describeValue(errorValue)}`, ERR_EXPECT_OK, undefined, causeOf(errorValue));
        this.expectedMessage = expectedMessage;
        this.errorValue = errorValue;
    }
}

export class ExpectErrError extends ResultError {
    static {
        this.prototype.name = 'ExpectErrError';
    }

    readonly expectedMessage: string;
    readonly okValue: unknown;

    constructor(expectedMessage: string, okValue?: unknown) {
        super(okValue === undefined ? expectedMessage : `${expectedMessage}: ${describeValue(okValue)}`, ERR_EXPECT_ERR);
        this.expectedMessage = expectedMessage;
        this.okValue = okValue;
    }
}
