// usage: npm run publish [-- patch|minor|major]
// Bumps the version. extension/manifest.json is the source of truth; package.json follows it.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = join(root, existsSync(join(root, 'ext/manifest.json')) ? 'ext' : 'extension', 'manifest.json');
const level = process.argv[2] ?? 'patch';
if (!['patch', 'minor', 'major'].includes(level)) throw new Error(`Unknown level "${level}": use patch, minor or major`);

const current = JSON.parse(readFileSync(manifest, 'utf8')).version;
let [a, b, c] = current.split('.').map(Number);
if (level === 'major') [a, b, c] = [a + 1, 0, 0];
else if (level === 'minor') [b, c] = [b + 1, 0];
else c += 1;
const next = `${a}.${b}.${c}`;

// replace only the value, so each file keeps its formatting ("manifest_version" doesn't match)
for (const file of [manifest, join(root, 'package.json')]) {
  writeFileSync(file, readFileSync(file, 'utf8').replace(/("version"\s*:\s*")[^"]*(")/, `$1${next}$2`));
}
console.log(`${current} -> ${next}`);
