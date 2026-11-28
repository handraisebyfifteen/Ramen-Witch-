/**
 * Writes seed/catalog.v1.json from the app's built-in ingredient table (src/data/tareIngredients.ts,
 * brief v3.0 section 6.5). Run `npm run seed:build` after that table changes; test/catalog.test.ts
 * fails while the two differ.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildSeed } from '../src/catalog/seedFromApp';

const out = fileURLToPath(new URL('../seed/catalog.v1.json', import.meta.url));
writeFileSync(out, `${JSON.stringify(buildSeed(), null, 2)}\n`);
console.log(`Wrote ${out}`);
