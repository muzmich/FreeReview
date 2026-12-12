// Cross-platform build: bundles src/ into extension/ (or ext/ if it exists).
import { build } from 'esbuild';
import { copyFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const out = existsSync('ext') ? 'ext' : 'extension';

await build({ entryPoints: ['src/content.js'], bundle: true, format: 'iife', minify: true, loader: { '.json': 'json' }, outfile: `${out}/content.js` });
await build({ entryPoints: ['src/offscreen.js'], bundle: true, format: 'esm', outfile: `${out}/offscreen.js` });
await build({ entryPoints: ['src/options.js'], bundle: true, format: 'esm', outfile: `${out}/options.js` });
copyFileSync('src/background.js', `${out}/background.js`);
copyFileSync('src/early.js', `${out}/early.js`);
console.log(`Built into ${out}/`);
