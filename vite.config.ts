import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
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

export default defineConfig({ base: './', plugins: [react(), serviceWorkerBuildId()] });
