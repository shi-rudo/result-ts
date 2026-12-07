import { describe, expect, it } from 'vitest';

import { buildNameChecks, extractApiEntryNames } from './check-docs.mjs';

describe('buildNameChecks', () => {
    it('declares one check for a method that two entries document', () => {
        const entryNames = extractApiEntryNames([
            '- `.fold(onOk, onErr)`: folds both states.',
            '- `.fold(handlers)`: folds both states with an object.',
        ].join('\n'), 'docs/api/result.md');

        const { lines } = buildNameChecks(entryNames);

        expect(lines.filter(line => line.startsWith('type Check_Result_method_fold '))).toHaveLength(1);
    });

    it('declares one check for a namespace member that two entries document', () => {
        const entryNames = extractApiEntryNames([
            '- `Result.try(fn)`: runs fn.',
            '- `Result.try(fn, errorMapper)`: runs fn and maps the exception.',
        ].join('\n'), 'docs/api/result.md');

        const { lines } = buildNameChecks(entryNames);

        expect(lines.filter(line => line.startsWith('type Check_Result_try '))).toHaveLength(1);
    });

    it('maps each check to the first entry that documents the name', () => {
        const entryNames = extractApiEntryNames([
            '- `.fold(onOk, onErr)`: folds both states.',
            '- `.fold(handlers)`: folds both states with an object.',
        ].join('\n'), 'docs/api/result.md');

        const { lines, locations } = buildNameChecks(entryNames);

        expect(locations[lines.findIndex(line => line.startsWith('type Check_Result_method_fold '))]).toBe('docs/api/result.md:1');
    });
});

describe('method entries', () => {
    it('checks a method under a heading that names a generic type as a method of that type', () => {
        const entryNames = extractApiEntryNames([
            '## `ErrorMatchBuilder<E, R>`',
            '',
            '- `.when(ErrorClass, handler)`: handles one error class.',
        ].join('\n'), 'docs/api/result.md');

        const { lines } = buildNameChecks(entryNames);

        expect(lines).toEqual([
            "import type { ErrorMatchBuilder } from '@shirudo/result';",
            "type Check_ErrorMatchBuilder_method_when = ErrorMatchBuilder<any, any>['when'];",
        ]);
    });

    it('checks a method under a heading that names a non-generic type as a method of that type', () => {
        const entryNames = extractApiEntryNames([
            '## `Clock`',
            '',
            '- `.now()`: reads the time.',
        ].join('\n'), 'docs/api/clock.md');

        const { lines } = buildNameChecks(entryNames);

        expect(lines).toContain("type Check_Clock_method_now = Clock['now'];");
    });

    it('checks a method under any other heading as a method of Result', () => {
        const entryNames = extractApiEntryNames([
            '## `ErrorMatchBuilder<E, R>`',
            '',
            '- `.when(ErrorClass, handler)`: handles one error class.',
            '',
            '## Instance Methods',
            '',
            '- `.fold(onOk, onErr)`: folds both states.',
        ].join('\n'), 'docs/api/result.md');

        const { lines } = buildNameChecks(entryNames);

        expect(lines).toContain("type Check_Result_method_fold = Result<unknown, unknown>['fold'];");
    });

    it('keeps the owner for a method under a subsection of the type heading', () => {
        const entryNames = extractApiEntryNames([
            '## `ErrorMatchBuilder<E, R>`',
            '',
            '### Matching',
            '',
            '- `.when(ErrorClass, handler)`: handles one error class.',
        ].join('\n'), 'docs/api/result.md');

        const { lines } = buildNameChecks(entryNames);

        expect(lines).toContain("type Check_ErrorMatchBuilder_method_when = ErrorMatchBuilder<any, any>['when'];");
    });

    it('fills each top-level type parameter of a nested generic owner with any', () => {
        const entryNames = extractApiEntryNames([
            '## `AsyncMatchBuilder<Promise<T>, E>`',
            '',
            '- `.run()`: runs the matcher.',
        ].join('\n'), 'docs/api/result.md');

        const { lines } = buildNameChecks(entryNames);

        expect(lines).toContain("type Check_AsyncMatchBuilder_method_run = AsyncMatchBuilder<any, any>['run'];");
    });

    it('rejects a method under a code span heading that names no type it can read', () => {
        const markdown = [
            '## `ErrorMatchBuilder` methods',
            '',
            '- `.when(ErrorClass, handler)`: handles one error class.',
        ].join('\n');

        expect(() => extractApiEntryNames(markdown, 'docs/api/result.md')).toThrow('docs/api/result.md:3');
    });

    it('accepts a code span heading that names no type when no method entry follows it', () => {
        const markdown = [
            '## `pipe()`',
            '',
            '- `pipe(value, ...operators)`: runs the operators.',
        ].join('\n');

        const entryNames = extractApiEntryNames(markdown, 'docs/api/operators.md');

        expect(entryNames.map(entry => entry.name)).toEqual(['pipe']);
    });
});
