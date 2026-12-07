import { mkdtemp, mkdir, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { isEntryPoint } from './entry-point.mjs';

const exec = promisify(execFile);
const repoRoot = fileURLToPath(new URL('..', import.meta.url));

async function listMarkdownFiles(dir) {
    const entries = await readdir(dir, { withFileTypes: true });
    const files = await Promise.all(entries.map(async entry => {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) return listMarkdownFiles(path);
        return entry.isFile() && entry.name.endsWith('.md') ? [path] : [];
    }));

    return files.flat().sort();
}

function extractTypeScriptBlocks(markdown, sourcePath) {
    const blocks = [];
    const fencePattern = /^```(ts|typescript)(?:[ \t]+([^\n]*))?\n([\s\S]*?)^```/gm;
    let match;

    while ((match = fencePattern.exec(markdown)) !== null) {
        const meta = match[2] ?? '';
        if (meta.includes('docs-check:skip')) continue;

        const beforeFence = markdown.slice(0, match.index);
        const line = beforeFence.split('\n').length;
        blocks.push({
            sourcePath,
            line,
            code: match[3],
        });
    }

    return blocks;
}

// The API reference documents an entry either as a list item that opens with
// the signature, or as a table row whose first cell holds it. Everything up to
// the description is the head of the entry, and every name in the head claims
// an export. The prose of the description does not, so it stays unchecked.
function extractEntryHead(text) {
    const row = /^\s*\|([^|]+)\|/.exec(text);
    if (row) return row[1];

    const item = /^\s*-\s+(`.*)$/.exec(text);
    if (!item) return null;

    // The head is the leading run of code spans, which an entry can separate
    // with a slash or a comma. The description starts at the first prose, and
    // an entry that writes prose without a colon keeps its names checked while
    // its prose does not.
    const head = /^(?:`[^`\n]+`[\s,/]*)+/.exec(item[1]);
    return head === null ? null : head[0];
}

const RESULT_OWNER = { name: 'Result', type: 'Result<unknown, unknown>', level: 0 };

// Counts the type parameters of a heading such as `Foo<Promise<T>, E>`. Only
// a comma at the top level separates two parameters.
function countTypeParameters(parameters) {
    let depth = 0;
    let count = 1;
    for (const character of parameters) {
        if ('<([{'.includes(character)) depth += 1;
        else if ('>)]}'.includes(character)) depth -= 1;
        else if (character === ',' && depth === 0) count += 1;
    }
    return count;
}

// A heading that is one code span with a type name, such as
// `` ## `ErrorMatchBuilder<E, R>` ``, owns the method entries below it, its
// subsections included. The next heading of the same or a higher level gives
// them back to Result. The check fills each type parameter with `any`,
// because only the existence of the method counts, so a generic type must
// name its parameters in the heading. A heading that starts with a code span
// but names no type that this parser can read owns the methods as well; a
// method below it fails the check instead of falling back to Result.
function extractMethodOwner(text, owner) {
    const heading = /^(#{1,6})\s+(.*)$/.exec(text);
    if (!heading) return owner;

    const level = heading[1].length;
    const title = heading[2].trim();
    const type = /^`([A-Za-z_$][\w$]*)(?:<(.+)>)?`$/.exec(title);
    if (type) {
        const [, name, parameters] = type;
        if (parameters === undefined) return { name, type: name, level };
        return { name, type: `${name}<${Array(countTypeParameters(parameters)).fill('any').join(', ')}>`, level };
    }
    if (title.startsWith('`')) return { unreadable: title, level };

    return level <= owner.level ? RESULT_OWNER : owner;
}

// A span that starts with a dot documents a method of an instance, not a
// module export. The method claims the import of its owner type instead.
export function extractApiEntryNames(markdown, sourcePath) {
    const names = [];
    let owner = RESULT_OWNER;

    // A fenced block is compiled as an example, so its lines are not entries.
    const withoutFences = markdown.replaceAll(/^```[\s\S]*?^```/gm, match => match.replaceAll(/[^\n]/g, ''));

    withoutFences.split('\n').forEach((text, index) => {
        owner = extractMethodOwner(text, owner);

        const head = extractEntryHead(text);
        if (head === null) return;

        for (const match of head.matchAll(/`([^`\n]+)`/g)) {
            const span = match[1].trim();

            const method = /^\.([A-Za-z_$][\w$]*)(?:\s*[(<].*)?$/.exec(span);
            if (method) {
                if (owner.unreadable) {
                    throw new Error(`${sourcePath}:${index + 1}: the method .${method[1]}() stands below the heading ${owner.unreadable}, which names no type that docs:check can read.`);
                }
                names.push({ sourcePath, line: index + 1, name: owner.name, ownerType: owner.type, method: method[1] });
                continue;
            }

            const entry = /^([A-Za-z_$][\w$]*)(?:\.([A-Za-z_$][\w$]*))?(?:\s*[(<].*)?$/.exec(span);
            if (!entry) continue;

            names.push({ sourcePath, line: index + 1, name: entry[1], member: entry[2] });
        }
    });

    return names;
}

// Builds the snippet that proves every documented name exists, and the doc
// location of each snippet line. A documented member such as `Result.try(fn)`
// needs the value import, so that `typeof` can prove the member exists. Every
// other name is checked as a type import, which also covers the type-only
// exports. A documented method such as `.unwrap()` must exist as a property of
// its owner type.
export function buildNameChecks(entryNames) {
    const namesWithMember = new Set(entryNames.filter(entry => entry.member).map(entry => entry.name));
    const lines = [];
    const locations = [];
    const declared = new Set();

    // A name that two entries document gets one line, mapped to the first
    // entry. A second line would declare the same type alias twice.
    const declareOnce = (line, entry) => {
        if (declared.has(line)) return;
        declared.add(line);
        lines.push(line);
        locations.push(`${entry.sourcePath}:${entry.line}`);
    };

    for (const entry of entryNames) {
        const kind = namesWithMember.has(entry.name) ? 'import' : 'import type';
        declareOnce(`${kind} { ${entry.name} } from '@shirudo/result';`, entry);

        if (entry.member) {
            declareOnce(`type Check_${entry.name}_${entry.member} = typeof ${entry.name}.${entry.member};`, entry);
        }

        if (entry.method) {
            declareOnce(`type Check_${entry.name}_method_${entry.method} = ${entry.ownerType}['${entry.method}'];`, entry);
        }
    }

    return { lines, locations };
}

// The class table and the code list of errors.md claim to be the reference of
// the exported error classes. A new class that nobody adds there stays
// invisible, which no snippet can catch.
async function checkErrorReferenceIsComplete() {
    const source = await readFile(join(repoRoot, 'src/errors.ts'), 'utf8');
    const exported = [
        ...source.matchAll(/^export class (\w+)/gm),
        ...source.matchAll(/^export const (ERR_\w+)/gm),
    ].map(match => match[1]);

    const reference = await readFile(join(repoRoot, 'docs/api/errors.md'), 'utf8');
    const missing = exported.filter(name => !reference.includes(`\`${name}\``));

    if (missing.length > 0) {
        throw new Error(`docs/api/errors.md does not mention: ${missing.join(', ')}`);
    }
}

function rewriteSnippetLocations(output, sourceByLocation) {
    return output.replaceAll(/^(\S+)\((\d+),\d+\)/gm, (match, file, line) => {
        return sourceByLocation.get(`${file.replaceAll('\\', '/')}:${line}`) ?? match;
    });
}

async function run(command, args, cwd) {
    try {
        return await exec(command, args, {
            cwd,
            maxBuffer: 1024 * 1024,
        });
    } catch (error) {
        const output = [
            error.stdout,
            error.stderr,
        ].filter(Boolean).join('\n');
        throw new Error(`${command} ${args.join(' ')} failed\n${output}`);
    }
}

async function main() {
    const docs = [
        'README.md',
        ...(await listMarkdownFiles(join(repoRoot, 'docs'))).map(path => relative(repoRoot, path)),
        ...(await listMarkdownFiles(join(repoRoot, 'skills'))).map(path => relative(repoRoot, path)),
    ];

    const tempDir = await mkdtemp(join(tmpdir(), 'result-docs-examples-'));
    try {
        const scopedDir = join(tempDir, 'node_modules', '@shirudo');
        await mkdir(scopedDir, { recursive: true });
        await symlink(repoRoot, join(scopedDir, 'result'), 'dir');
        await writeFile(join(tempDir, 'package.json'), JSON.stringify({ type: 'module' }, null, 2));

        await checkErrorReferenceIsComplete();

        const snippetPaths = [];
        const sourceByLocation = new Map();

        for (const doc of docs) {
            const markdown = await readFile(join(repoRoot, doc), 'utf8');
            const blocks = extractTypeScriptBlocks(markdown, doc);

            for (const [index, block] of blocks.entries()) {
                const snippetPath = join(tempDir, 'snippets', `${doc.replaceAll('/', '__')}.${index + 1}.ts`);
                await mkdir(dirname(snippetPath), { recursive: true });
                await writeFile(snippetPath, [
                    `// Source: ${block.sourcePath}:${block.line}`,
                    block.code,
                    '',
                ].join('\n'));
                snippetPaths.push(relative(tempDir, snippetPath));
            }

            if (!doc.startsWith('docs/api/')) continue;

            // Every documented name must be importable from the root entry, which
            // re-exports the errors, operators and collections entries.
            const entryNames = extractApiEntryNames(markdown, doc);
            if (entryNames.length === 0) continue;

            const { lines, locations } = buildNameChecks(entryNames);

            const snippetPath = join(tempDir, 'snippets', `${doc.replaceAll('/', '__')}.names.ts`);
            await mkdir(dirname(snippetPath), { recursive: true });
            await writeFile(snippetPath, [...lines, ''].join('\n'));

            const snippetRelativePath = relative(tempDir, snippetPath);
            locations.forEach((source, index) => {
                sourceByLocation.set(`${snippetRelativePath.replaceAll('\\', '/')}:${index + 1}`, source);
            });
            snippetPaths.push(snippetRelativePath);
        }

        await writeFile(join(tempDir, 'tsconfig.json'), JSON.stringify({
            compilerOptions: {
                strict: true,
                target: 'ES2022',
                module: 'NodeNext',
                moduleResolution: 'NodeNext',
                lib: ['ES2022', 'DOM'],
                skipLibCheck: false,
                noEmit: true,
            },
            include: snippetPaths,
        }, null, 2));

        try {
            await run('node', [join(repoRoot, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.json'], tempDir);
        } catch (error) {
            throw new Error(rewriteSnippetLocations(error.message, sourceByLocation));
        }
    } finally {
        await rm(tempDir, { recursive: true, force: true });
    }
}

if (isEntryPoint(import.meta.url)) {
    await main();
}
