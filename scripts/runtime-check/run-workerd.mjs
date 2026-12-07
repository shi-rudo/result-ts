// Runs the scenario in workerd, the runtime of Cloudflare Workers, with no
// Node.js compatibility flag. Usage: node scripts/runtime-check/run-workerd.mjs
import { spawnSync } from 'node:child_process';
import { cp, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const workerd = join(repoRoot, 'node_modules', '.bin', 'workerd');

// The worker modules keep their paths from the repository root, so that the
// relative imports of the worker and of the build resolve inside workerd.
const modulePaths = [
    'scripts/runtime-check/worker.mjs',
    'scripts/runtime-check/scenario.mjs',
    ...(await readdir(join(repoRoot, 'dist')))
        .filter(name => name.endsWith('.mjs'))
        .map(name => `dist/${name}`),
];

// workerd reads embedded files relative to its config, so the run copies the
// modules next to a generated config.
const runDir = await mkdtemp(join(tmpdir(), 'result-workerd-'));
try {
    for (const path of modulePaths) {
        await cp(join(repoRoot, path), join(runDir, path), { recursive: true });
    }

    const modules = modulePaths
        .map(path => `      (name = "${path}", esModule = embed "${path}")`)
        .join(',\n');
    await writeFile(join(runDir, 'config.capnp'), `using Workerd = import "/workerd/workerd.capnp";

const config :Workerd.Config = (
  services = [(name = "main", worker = .worker)],
);

const worker :Workerd.Worker = (
  modules = [
${modules}
  ],
  compatibilityDate = "2026-07-30",
);
`);

    const run = spawnSync(workerd, ['test', join(runDir, 'config.capnp')], { stdio: 'inherit' });
    if (run.error) throw run.error;
    process.exitCode = run.status ?? 1;
} finally {
    await rm(runDir, { recursive: true, force: true });
}
