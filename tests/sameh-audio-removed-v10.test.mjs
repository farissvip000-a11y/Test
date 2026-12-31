// Fariss 2026-12-31: Sameh Doss AUDIO deleted completely from APEX —
// file, player module, entry card/mini bar, SW cache+fetch branch.
// Book/sheets/overlay/cards are NOT audio and must stay.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
assert.equal(existsSync(join(root, 'audio/sameh-doss-1-14.opus')), false, 'opus file gone');
assert.equal(existsSync(join(root, 'apex-sameh-audio.js')), false, 'player module gone');
const audioDir = existsSync(join(root, 'audio')) ? readdirSync(join(root, 'audio')) : [];
assert.deepEqual(audioDir.filter(f => /sameh/i.test(f)), [], 'no sameh files in audio/');
for (const f of ['index.html', 'scripts/gen-precache.mjs']) {
  assert.doesNotMatch(read(f), /apex-sameh-audio|sameh-doss-1-14|ApexSamehAudio|sah-mini|sah-entry/, f + ' has no sameh audio refs');
}
const sw = read('service-worker.js');
assert.doesNotMatch(sw, /SAMEH_CACHE|sameh-doss-1-14\.opus/, 'SW: no sameh cache/fetch branch (activate purges apex-sameh-audio-v1)');
assert.doesNotMatch(read('precache-manifest.json'), /apex-sameh-audio/, 'precache manifest clean');
// not audio -> kept
assert.equal(existsSync(join(root, 'sameh-overlay-map.json')), true, 'overlay map (sheets) kept');
console.log('PASS sameh-audio-removed');
