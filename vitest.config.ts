import { configDefaults, defineConfig, type ViteUserConfig } from 'vitest/config';

const config: ViteUserConfig = defineConfig({
    test: {
        // Claude Code keeps git worktrees with older copies of the sources
        // under .claude/worktrees.
        exclude: [...configDefaults.exclude, '.claude/**'],
    },
});

export default config;
