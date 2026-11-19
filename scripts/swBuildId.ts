import { createHash } from 'node:crypto';

/** A short id that changes whenever any emitted file name changes (names carry content hashes). */
export function buildIdFrom(fileNames: string[]): string {
  return createHash('sha1').update([...fileNames].sort().join('\n')).digest('hex').slice(0, 10);
}

/** Write the build id into the service worker source. Fails loudly if the placeholder is missing. */
export function injectBuildId(code: string, id: string): string {
  if (!code.includes('__BUILD_ID__')) throw new Error('sw.js has no __BUILD_ID__ placeholder');
  return code.split('__BUILD_ID__').join(id);
}
