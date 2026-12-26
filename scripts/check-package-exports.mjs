import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const tempDir = await mkdtemp(join(tmpdir(), 'result-package-exports-'));

async function run(command, args, options = {}) {
    try {
        return await exec(command, args, {
            cwd: tempDir,
            maxBuffer: 1024 * 1024,
            ...options,
        });
    } catch (error) {
        const output = [
            error.stdout,
            error.stderr,
        ].filter(Boolean).join('\n');
        throw new Error(`${command} ${args.join(' ')} failed\n${output}`);
    }
}

try {
    // A link to the repository would also resolve a file that `files` in
    // package.json leaves out of the package. `npm publish --dry-run` passes its
    // dry run on to every npm command below it, and npm would then write nothing.
    await run('npm', ['pack', repoRoot, '--ignore-scripts', '--dry-run=false']);
    const tarball = (await readdir(tempDir)).find(name => name.endsWith('.tgz'));
    if (tarball === undefined) throw new Error('npm pack wrote no tarball');

    await writeFile(join(tempDir, 'package.json'), JSON.stringify({ private: true }));
    await run('npm', [
        'install', `./${tarball}`, '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--dry-run=false',
    ]);

    await run('node', ['--input-type=module', '-e', `
        import { Result } from '@shirudo/result';
        import { InvalidResultStateError } from '@shirudo/result/errors';
        import { map } from '@shirudo/result/operators';
        import { sequence } from '@shirudo/result/collections';

        if (Result.ok(1).pipe(map(value => value + 1)).unwrap() !== 2) {
            throw new Error('root/operators ESM export failed');
        }
        if (typeof InvalidResultStateError !== 'function') {
            throw new Error('errors ESM export failed');
        }
        if (!sequence([Result.ok(1)]).isOk()) {
            throw new Error('collections ESM export failed');
        }
    `]);

    await run('node', ['-e', `
        const { Result } = require('@shirudo/result');
        const { InvalidResultStateError } = require('@shirudo/result/errors');
        const { map } = require('@shirudo/result/operators');
        const { sequence } = require('@shirudo/result/collections');

        if (Result.ok(1).pipe(map(value => value + 1)).unwrap() !== 2) {
            throw new Error('root/operators CJS export failed');
        }
        if (typeof InvalidResultStateError !== 'function') {
            throw new Error('errors CJS export failed');
        }
        if (!sequence([Result.ok(1)]).isOk()) {
            throw new Error('collections CJS export failed');
        }
    `]);

    // Every value export of a subpath entry must also reach the root entry. The
    // root entry re-exports ./operators and ./collections instead of listing
    // their modules again, and this pins that it keeps doing so.
    await run('node', ['--input-type=module', '-e', `
        import * as root from '@shirudo/result';
        import * as errors from '@shirudo/result/errors';
        import * as operators from '@shirudo/result/operators';
        import * as collections from '@shirudo/result/collections';

        const missing = Object.entries({ errors, operators, collections }).flatMap(
            ([entry, module]) => Object.keys(module)
                .filter(name => !(name in root))
                .map(name => \`\${entry}/\${name}\`)
        );

        if (missing.length > 0) {
            throw new Error('subpath exports missing from the root entry: ' + missing.join(', '));
        }
    `]);

    await writeFile(join(tempDir, 'tsconfig.json'), JSON.stringify({
        compilerOptions: {
            strict: true,
            target: 'ES2022',
            module: 'NodeNext',
            moduleResolution: 'NodeNext',
            skipLibCheck: false,
            noEmit: true,
        },
        include: ['consumer.ts'],
    }, null, 2));

    await writeFile(join(tempDir, 'consumer.ts'), `
        import { Result, type Result as ResultType } from '@shirudo/result';
        import { InvalidResultStateError } from '@shirudo/result/errors';
        import { map } from '@shirudo/result/operators';
        import { sequence } from '@shirudo/result/collections';

        const result: ResultType<number, string> = Result.ok(1);
        const mapped: ResultType<number, string> = result.pipe(map(value => value + 1));
        const sequenced: ResultType<[number], string> = sequence([mapped] as const);
        const error = new InvalidResultStateError('consumer');

        void sequenced;
        void error;
    `);

    await run('node', [join(repoRoot, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.json']);

    // Under Node16 a CommonJS file cannot import a module that TypeScript
    // types as ESM, so each format must resolve the declarations of its own
    // build. The extension fixes the format of each consumer.
    await writeFile(join(tempDir, 'tsconfig.node16.json'), JSON.stringify({
        compilerOptions: {
            strict: true,
            target: 'ES2022',
            module: 'Node16',
            moduleResolution: 'Node16',
            skipLibCheck: false,
            noEmit: true,
        },
        include: ['commonjs-consumer.cts', 'esm-consumer.mts'],
    }, null, 2));

    const formatConsumer = `
        import { Result, type Result as ResultType } from '@shirudo/result';
        import { InvalidResultStateError } from '@shirudo/result/errors';
        import { map } from '@shirudo/result/operators';
        import { sequence } from '@shirudo/result/collections';

        const mapped: ResultType<number, string> = Result.ok(1).pipe(map(value => value + 1));
        export const sequenced: ResultType<[number], string> = sequence([mapped] as const);
        export const error = new InvalidResultStateError('consumer');
    `;
    await writeFile(join(tempDir, 'commonjs-consumer.cts'), formatConsumer);
    await writeFile(join(tempDir, 'esm-consumer.mts'), formatConsumer);

    await run('node', [join(repoRoot, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.node16.json']);

    // A Result crosses the module formats when an ESM app calls a CommonJS
    // package that returns one, or the reverse. Both formats must therefore
    // name the same class declarations.
    const resultProducer = `
        import { ok, type Result } from '@shirudo/result';

        export function findCount(): Result<number, 'missing'> {
            return ok(1);
        }
    `;
    await writeFile(join(tempDir, 'commonjs-producer.cts'), resultProducer);
    await writeFile(join(tempDir, 'esm-producer.mts'), resultProducer);
    await writeFile(join(tempDir, 'esm-app.mts'), `
        import { unwrapOr, type Result } from '@shirudo/result';
        import { InvalidResultStateError } from '@shirudo/result/errors';
        import { map } from '@shirudo/result/operators';
        import { sequence } from '@shirudo/result/collections';
        import { findCount } from './commonjs-producer.cjs';

        export const assigned: Result<number, 'missing'> = findCount();
        export const mapped: Result<string, 'missing'> = findCount().pipe(map(count => count.toFixed(1)));
        export const unwrapped: number = unwrapOr(findCount(), 0);
        export const sequenced: Result<[number], 'missing'> = sequence([findCount()]);
        export const error = new InvalidResultStateError('esm-app');
    `);
    // TypeScript lets a CommonJS file import an ES module only as a type under Node16.
    await writeFile(join(tempDir, 'commonjs-app.cts'), `
        import { unwrapOr, type Result } from '@shirudo/result';
        import type { findCount } from './esm-producer.mjs' with { 'resolution-mode': 'import' };

        declare const count: ReturnType<typeof findCount>;
        export const assigned: Result<number, 'missing'> = count;
        export const unwrapped: number = unwrapOr(count, 0);
    `);

    for (const [module, moduleResolution] of [['Node16', 'Node16'], ['NodeNext', 'NodeNext'], ['Preserve', 'Bundler']]) {
        const config = `tsconfig.mixed-${module.toLowerCase()}.json`;
        await writeFile(join(tempDir, config), JSON.stringify({
            compilerOptions: {
                strict: true,
                target: 'ES2022',
                module,
                moduleResolution,
                skipLibCheck: false,
                noEmit: true,
            },
            include: ['commonjs-producer.cts', 'esm-producer.mts', 'esm-app.mts', 'commonjs-app.cts'],
        }, null, 2));

        await run('node', [join(repoRoot, 'node_modules/typescript/bin/tsc'), '-p', config]);
    }

    // The declarations of both builds must not need a lib newer than the one of a consumer
    // that checks them, such as a global type from ES2022.
    await writeFile(join(tempDir, 'tsconfig.es2020.json'), JSON.stringify({
        compilerOptions: {
            strict: true,
            target: 'ES2020',
            lib: ['ES2020'],
            module: 'NodeNext',
            moduleResolution: 'NodeNext',
            skipLibCheck: false,
            noEmit: true,
        },
        include: ['commonjs-consumer.cts', 'esm-consumer.mts'],
    }, null, 2));

    await run('node', [join(repoRoot, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.es2020.json']);

    // A consumer that is itself a library: declaration emit must be able to
    // name every type the public API returns.
    await writeFile(join(tempDir, 'tsconfig.declaration.json'), JSON.stringify({
        compilerOptions: {
            strict: true,
            target: 'ES2022',
            module: 'NodeNext',
            moduleResolution: 'NodeNext',
            skipLibCheck: false,
            declaration: true,
            emitDeclarationOnly: true,
            outDir: 'declaration-out',
        },
        include: ['library-consumer.ts'],
    }, null, 2));

    await writeFile(join(tempDir, 'library-consumer.ts'), `
        import {
            err,
            type AsyncErrorToResultMatchBuilder,
            type AsyncErrorMatchBuilder,
            type ErrorToResultMatchBuilder,
            type ErrorMatchBuilder,
        } from '@shirudo/result';

        export function startMatchError(error: Error) {
            return err(error).matchError();
        }
        export function startMatchErrorAsync(error: Error) {
            return err(error).matchErrorAsync();
        }
        export function startMatchErr(error: Error) {
            return err<Error, number>(error).matchErrorToResult();
        }
        export function startMatchErrAsync(error: Error) {
            return err<Error, number>(error).matchErrorToResultAsync();
        }

        export const annotatedMatchError: ErrorMatchBuilder<Error, never> = startMatchError(new Error('x'));
        export const annotatedMatchErrorAsync: AsyncErrorMatchBuilder<Error, never> = startMatchErrorAsync(new Error('x'));
        export const annotatedMatchErr: ErrorToResultMatchBuilder<number, Error, never, never> = startMatchErr(new Error('x'));
        export const annotatedMatchErrAsync: AsyncErrorToResultMatchBuilder<number, Error, never, never> = startMatchErrAsync(new Error('x'));
    `);

    await run('node', [join(repoRoot, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.declaration.json']);
} finally {
    await rm(tempDir, { recursive: true, force: true });
}
