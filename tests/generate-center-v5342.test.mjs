// v5.342 unified generation center: one button, one job engine, all kinds.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const gen = readFileSync(root + 'apex-generate.js', 'utf8');
const idx = readFileSync(root + 'index.html', 'utf8');
const sw = readFileSync(root + 'service-worker.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

for (const k of ['ppt', 'audio', 'image', 'video', 'video-translate', 'transcribe'])
  ok(gen.includes(k + ':') || gen.includes("'" + k + "':"), 'task kind ' + k);
ok(gen.includes("ORDER = ['ppt', 'audio', 'image', 'video', 'video-translate', 'transcribe']"), 'all six kinds in one center');
ok(gen.includes('agc-fab') && gen.includes('مركز التوليد'), 'one new generate button');
ok(idx.includes('apex-generate.js?v=5.342'), 'wired in index');
ok(sw.includes("SW_VERSION = '5.342'"), 'SW bumped');
ok(gen.includes('askFile'), 'Muse complete-file path');
ok(gen.includes('callGeminiImage'), 'Gemini image real path');
ok(gen.includes('responseModalities'), 'Gemini TTS real path');
ok(gen.includes('inlineData'), 'Gemini inline transcribe/translate');
ok(gen.includes('video: { muse:') && gen.includes('gemini: null'), 'honest Gemini video limit');
ok(gen.includes('apex_generate_jobs_v1') && gen.includes('cancel'), 'job lifecycle + cancel');
ok(gen.includes('fariss-uni') && gen.includes('saveToLibrary'), 'outputs saved to library');
ok(gen.includes('getFeatureProvider') && gen.includes('setFeatureProvider'), 'provider choice saved per feature');
ok(!/apiKey\s*[:=]\s*['"][A-Za-z0-9_-]{20,}/.test(gen), 'no embedded key');
ok(gen.includes('DEVICE UNVERIFIED'), 'honest label');
console.log('generate-center-v5342', n + '/' + n, 'PASS');
