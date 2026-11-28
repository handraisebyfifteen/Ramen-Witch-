import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { configDefaults, defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { buildIdFrom, injectBuildId } from './scripts/swBuildId.ts';

/** Gives every build its own service worker file and cache name, so a deploy reaches installed apps. */
function serviceWorkerBuildId(): Plugin {
  let id = '';
  let outDir = 'dist';
  return {
    name: 'sw-build-id',
    apply: 'build',
    // outDir may be absolute, so resolve (not join)
    configResolved(c) { outDir = resolve(c.root, c.build.outDir); },
    generateBundle(_o, bundle) { id = buildIdFrom(Object.keys(bundle)); },
    closeBundle() {
      const file = resolve(outDir, 'sw.js');
      writeFileSync(file, injectBuildId(readFileSync(file, 'utf8'), id));
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), serviceWorkerBuildId()],
  // backend/ has its own dependencies and Vitest suite (`npm test` inside backend/).
  // .claude/ holds other sessions' git worktrees, whose tests must not run here.
  test: { exclude: [...configDefaults.exclude, 'backend/**', '.claude/**'] },
});
