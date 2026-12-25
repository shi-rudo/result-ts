import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineConfig, type UserConfig } from 'tsdown'

const isProd = process.env.NODE_ENV === 'production'

const entry = {
    index: './src/index.ts',
    errors: './src/errors.ts',
    operators: './src/operators.ts',
    collections: './src/collections.ts',
}

// Both formats must share one set of declarations. TypeScript rejects the
// assignment between two copies of the generic Result classes, so a second set
// would make the Result of a CommonJS package unusable in an ESM app.
async function writeEsmDeclarations({ options }: { options: { outDir: string } }): Promise<void> {
    await Promise.all(Object.keys(entry).map(name =>
        writeFile(join(options.outDir, `${name}.d.mts`), `export * from './${name}.cjs';\n`)
    ))
}

const config: UserConfig = defineConfig({
    entry,
    // Emit ESM and CJS; keep ESM platform-neutral for browser usage.
    format: {
        esm: {
            target: ['es2022'],
            platform: 'neutral',
            dts: false,
            hooks: { 'build:done': writeEsmDeclarations },
        },
        cjs: {
            target: ['node22'],
        },
    },
    // Generate JS sourcemaps for easier debugging in consumers.
    sourcemap: true,
    // Clean dist before build to avoid stale artifacts.
    clean: true,
    // Minify only for production builds.
    minify: isProd,
    // Emit type declarations with sourcemaps. The ESM build turns this off.
    dts: {
        sourcemap: true,
    }
})

export default config
