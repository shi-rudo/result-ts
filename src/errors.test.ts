import { describe, expect, it, onTestFinished } from 'vitest';

import {
    ERR_EXPECT_OK,
    ERR_INVALID_RESULT_STATE,
    ExpectErrError,
    ExpectOkError,
    InvalidResultStateError,
    MatchHandlerNotResultError,
    MatchOnOkError,
    MatchTagMissingHandlerError,
    ResultError,
    TaskYieldNotResultError,
    UnwrapErrOnOkError,
    UnwrapOnErrError,
} from './errors';

describe('errors', () => {
    it('uses Result-specific code names for Result-specific errors', () => {
        const error = new InvalidResultStateError('test');

        expect(error.code).toBe(ERR_INVALID_RESULT_STATE);
    });

    it('reports a value that is neither Ok nor Err by default', () => {
        const error = new InvalidResultStateError('map');

        expect(error.message).toBe('ERR_INVALID_RESULT_STATE: Result is neither Ok nor Err (context: map)');
    });

    it('reports what the throw site observed and keeps the code', () => {
        const error = new InvalidResultStateError('sequenceRecord', 'received an array; use sequence() for a list');

        expect(error.code).toBe(ERR_INVALID_RESULT_STATE);
        expect(error.message).toBe('ERR_INVALID_RESULT_STATE: received an array; use sequence() for a list (context: sequenceRecord)');
    });

    it.each([
        ['UnwrapOnErrError', (payload: unknown) => new UnwrapOnErrError(payload)],
        ['ExpectOkError', (payload: unknown) => new ExpectOkError('must be ok', payload)],
    ])('%s carries the Err payload as a native cause', (_name, create) => {
        const payload = new Error('db down');

        const error = create(payload);

        expect(error.cause).toBe(payload);
        expect(Object.getOwnPropertyDescriptor(error, 'cause')?.enumerable).toBe(false);
    });

    it.each([
        ['UnwrapOnErrError', () => new UnwrapOnErrError(undefined)],
        ['ExpectOkError', () => new ExpectOkError('must be ok', undefined)],
    ])('%s sets no cause for an undefined Err payload', (_name, create) => {
        const error = create();

        expect(Object.hasOwn(error, 'cause')).toBe(false);
    });

    it.each([
        ['UnwrapErrOnOkError', (value: unknown) => new UnwrapErrOnOkError(value)],
        ['ExpectErrError', (value: unknown) => new ExpectErrError('must be err', value)],
    ])('%s sets no cause, because an Ok value is no error', (_name, create) => {
        const value = { id: 1 };

        const error = create(value);

        expect(Object.hasOwn(error, 'cause')).toBe(false);
    });

    it.each([
        ['InvalidResultStateError', () => new InvalidResultStateError('map')],
        ['TaskYieldNotResultError', () => new TaskYieldNotResultError(1)],
        ['MatchOnOkError', () => new MatchOnOkError('matchError')],
        ['MatchHandlerNotResultError', () => new MatchHandlerNotResultError('when', 1)],
        ['MatchTagMissingHandlerError', () => new MatchTagMissingHandlerError('tag')],
        ['UnwrapOnErrError', () => new UnwrapOnErrError('error')],
        ['UnwrapErrOnOkError', () => new UnwrapErrOnOkError(1)],
        ['ExpectOkError', () => new ExpectOkError('must be ok', 'error')],
        ['ExpectErrError', () => new ExpectErrError('must be err', 1)],
    ])('%s is a ResultError, so one instanceof check finds every library error', (_name, create) => {
        const error = create();

        expect(error).toBeInstanceOf(ResultError);
    });

    it.each([
        ['ResultError', ResultError, () => new ResultError('message', ERR_EXPECT_OK)],
        ['InvalidResultStateError', InvalidResultStateError, () => new InvalidResultStateError('map')],
        ['TaskYieldNotResultError', TaskYieldNotResultError, () => new TaskYieldNotResultError(1)],
        ['MatchOnOkError', MatchOnOkError, () => new MatchOnOkError('matchError')],
        ['MatchHandlerNotResultError', MatchHandlerNotResultError, () => new MatchHandlerNotResultError('when', 1)],
        ['MatchTagMissingHandlerError', MatchTagMissingHandlerError, () => new MatchTagMissingHandlerError('tag')],
        ['UnwrapOnErrError', UnwrapOnErrError, () => new UnwrapOnErrError('error')],
        ['UnwrapErrOnOkError', UnwrapErrOnOkError, () => new UnwrapErrOnOkError(1)],
        ['ExpectOkError', ExpectOkError, () => new ExpectOkError('must be ok', 'error')],
        ['ExpectErrError', ExpectErrError, () => new ExpectErrError('must be err', 1)],
    ] as const)('%s keeps its name after a minifier renames the class', (name, errorClass, create) => {
        renameLikeAMinifier(errorClass);

        const error = create();

        expect(error.name).toBe(name);
    });

    it.each([
        ['ResultError', () => new (class DbError extends ResultError {})('message', ERR_EXPECT_OK), 'DbError'],
        ['UnwrapOnErrError', () => new (class LoggedUnwrapError extends UnwrapOnErrError {})('error'), 'LoggedUnwrapError'],
    ] as const)('a subclass of %s outside the library reports its own name', (_parent, create, name) => {
        const error = create();

        expect(error.name).toBe(name);
    });
});

function renameLikeAMinifier(errorClass: Function): void {
    const original = Object.getOwnPropertyDescriptor(errorClass, 'name')!;
    Object.defineProperty(errorClass, 'name', { ...original, value: 't' });
    onTestFinished(() => {
        Object.defineProperty(errorClass, 'name', original);
    });
}
