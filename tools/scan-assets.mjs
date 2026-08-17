/**
 * scan-assets.mjs
 *
 * Checks which media files actually exist under assets/ and updates the
 * `present` flags in assets/data/asset-manifest.json accordingly.
 *
 * The site never requests a file the manifest reports as absent, so running
 * this after copying media in is what switches the designed typographic
 * plates over to the real documentary material.
 *
 *   node tools/scan-assets.mjs
 *   node tools/scan-assets.mjs --report      (check only, change nothing)
 */

import { readFile, writeFile, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(here, '..');
const manifestPath = join(rootDir, 'assets', 'data', 'asset-manifest.json');
const reportOnly = process.argv.includes('--report');

const exists = async (rel) => {
  if (!rel) return false;
  try {
    await access(join(rootDir, 'assets', rel), constants.R_OK);
    return true;
  } catch {
    return false;
  }
};

const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));

let found = 0;
let missing = 0;
const lines = [];

for (const a of manifest.assets ?? []) {
  const has = await exists(a.file);
  a.present = has;
  if (a.poster) a.poster_present = await exists(a.poster);
  has ? found++ : missing++;
  lines.push(`${has ? 'present' : 'absent '}  ${a.id.padEnd(20)} ${a.file}`);
}

if (manifest.film) {
  manifest.film.present = await exists(manifest.film.video);
  manifest.film.poster_present = await exists(manifest.film.poster);
  manifest.film.captions_present = await exists(manifest.film.captions);
  lines.push(`${manifest.film.present ? 'present' : 'absent '}  ${'film'.padEnd(20)} ${manifest.film.video}`);
}

if (manifest.audio) {
  manifest.audio.present = await exists(manifest.audio.opening_music);
  lines.push(`${manifest.audio.present ? 'present' : 'absent '}  ${'soundtrack'.padEnd(20)} ${manifest.audio.opening_music}`);
}

console.log(lines.join('\n'));
console.log(`\n${found} documentary slot(s) filled, ${missing} still awaiting media.`);

if (reportOnly) {
  console.log('Report only — manifest not modified.');
} else {
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log('Manifest updated.');
}
