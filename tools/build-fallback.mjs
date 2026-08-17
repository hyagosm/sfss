/**
 * build-fallback.mjs
 *
 * Produces fallback.html: a single self-contained file with the stylesheet,
 * the script and every data file inlined. It needs no server and no network,
 * so it opens correctly straight from disk — useful for archiving, for
 * submission on a USB stick, or if fetch() is unavailable for any reason.
 *
 *   node tools/build-fallback.mjs
 *
 * Media still lives in assets/ and is referenced by relative path, so keep
 * fallback.html next to the assets folder.
 */

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const read = (p) => readFile(join(root, p), 'utf8');

const [html, css, js] = await Promise.all([read('index.html'), read('styles.css'), read('app.js')]);

const dataFiles = {
  manifest: 'assets/data/asset-manifest.json',
  bibliography: 'assets/data/bibliography.json',
  claims: 'assets/data/claims.json',
  geo: 'assets/data/tanzania-regions.geojson',
  coffee: 'assets/data/coffee-geography.json'
};

const data = {};
for (const [key, path] of Object.entries(dataFiles)) {
  data[key] = JSON.parse(await read(path));
}

// `<` is escaped so no payload can terminate the script element early.
const payload = JSON.stringify(data).replace(/</g, '\\u003c');

// Replacements are passed as functions: a string replacement would treat `$$`,
// `$&` and friends as substitution patterns and quietly corrupt the source
// (every `$$(...)` selector call in app.js would collapse to `$(...)`).
let out = html
  .replace('<link rel="stylesheet" href="styles.css">', () => '<style>\n' + css + '\n</style>')
  .replace(
    '<script src="app.js"></script>',
    () => '<script>window.__TWNW__=' + payload + ';</script>\n<script>\n' + js + '\n</script>'
  );

if (out.includes('href="styles.css"') || out.includes('src="app.js"')) {
  console.error('Inlining failed: index.html markup did not match the expected tags.');
  process.exit(1);
}

out = out.replace('<title>', () => '<!-- Self-contained build. Regenerate with: node tools/build-fallback.mjs -->\n<title>');

// Guard against silent corruption of the inlined script.
const marker = "$$(':scope > li'";
if (js.includes(marker) && !out.includes(marker)) {
  console.error('Inlined script was altered during assembly. Aborting rather than shipping a broken build.');
  process.exit(1);
}

await writeFile(join(root, 'fallback.html'), out);
console.log('fallback.html written (' + Math.round(Buffer.byteLength(out) / 1024) + ' KB, no network required).');
