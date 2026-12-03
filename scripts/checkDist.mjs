// Run after `npm run build`. Fails when the build output is not safe to ship.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WITCH_IMAGE_LIMIT = 600 * 1024;

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const sha = (file) => createHash('sha1').update(readFileSync(file)).digest('hex');

/** Returns a list of problems (empty when the build is fine). */
export function checkDist(distDir, artDir) {
  const problems = [];
  const files = walk(distDir);
  if (files.length === 0) return [`no files in ${distDir}`];

  const sw = join(distDir, 'sw.js');
  if (!existsSync(sw)) problems.push('dist/sw.js is missing');
  else if (readFileSync(sw, 'utf8').includes('__BUILD_ID__')) problems.push('dist/sw.js still contains __BUILD_ID__');

  // Files that must never ship: the owner's originals, the cutouts and the roster sheet.
  const banned = new Map();
  for (const sub of ['original', 'cutout']) for (const f of walk(join(artDir, 'witches', sub))) banned.set(sha(f), f);
  for (const f of files) {
    const h = sha(f);
    if (banned.has(h)) problems.push(`dist contains a copy of ${banned.get(h)}: ${f}`);
    if (/\/(original|cutout)\//.test(f) || /roster\./.test(f)) problems.push(`dist contains a banned path: ${f}`);
  }

  // Two sets of witch art: the Halloween set (costume theme) and the everyday set, named *-plain (grimoire theme).
  // A visitor loads only the set of their theme (the service worker caches images as they are used, it does not
  // download them ahead), so each set has its own limit.
  const webp = files.filter((f) => f.endsWith('.webp'));
  const sets = { costume: webp.filter((f) => !/-plain-/.test(f)), plain: webp.filter((f) => /-plain-/.test(f)) };
  for (const [name, list] of Object.entries(sets)) {
    const bytes = list.reduce((s, f) => s + statSync(f).size, 0);
    if (bytes > WITCH_IMAGE_LIMIT) problems.push(`${name} witch images are ${bytes} bytes, over ${WITCH_IMAGE_LIMIT}`);
  }
  return problems;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(fileURLToPath(import.meta.url), '..', '..');
  const problems = checkDist(join(root, 'dist'), join(root, 'art'));
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log('dist check passed');
}
