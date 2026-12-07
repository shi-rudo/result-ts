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
