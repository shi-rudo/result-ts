// The worker that run-workerd.mjs loads into workerd. `workerd test` calls
// its test() handler and fails when the handler throws.
import * as lib from '../../dist/index.mjs';

import { checkLibrary } from './scenario.mjs';

export default {
    async test() {
        const failures = await checkLibrary(lib);
        if (failures.length > 0) {
            throw new Error(`workerd, esm build: failed checks:\n  ${failures.join('\n  ')}`);
        }
        console.log('workerd, esm build: all checks passed');
    },
};
