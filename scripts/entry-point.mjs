import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Tells whether node started the module with the given URL as its script.
// Node resolves symlinks for `import.meta.url` but not for `process.argv[1]`,
// so a plain comparison fails when the script is started through a symlinked
// path, and the script then does nothing and exits with 0.
export function isEntryPoint(moduleUrl) {
    const startedScript = process.argv[1];
    return startedScript !== undefined && realpathSync(startedScript) === fileURLToPath(moduleUrl);
}
