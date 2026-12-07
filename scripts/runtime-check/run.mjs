// Runs the scenario against the ESM and the CommonJS build in the current
// runtime. Node.js, Bun and Deno all provide node:module, so one script
// serves all three. Usage: <runtime> scripts/runtime-check/run.mjs
import { createRequire } from 'node:module';

import { checkLibrary } from './scenario.mjs';

const runtime = globalThis.Bun
    ? `Bun ${globalThis.Bun.version}`
    : globalThis.Deno
        ? `Deno ${globalThis.Deno.version.deno}`
        : `Node.js ${process.version}`;

const builds = {
    esm: await import('../../dist/index.mjs'),
    cjs: createRequire(import.meta.url)('../../dist/index.cjs'),
};

let failed = false;
for (const [format, lib] of Object.entries(builds)) {
    const failures = await checkLibrary(lib);
    if (failures.length === 0) {
        console.log(`${runtime}, ${format} build: all checks passed`);
        continue;
    }
    failed = true;
    console.error(`${runtime}, ${format} build: failed checks:`);
    for (const failure of failures) console.error(`  ${failure}`);
}

if (failed) process.exitCode = 1;
