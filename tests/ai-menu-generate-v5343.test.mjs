// v5.343: generation center FIRST inside the file AI menu (Fariss updated
// to v5.342 and saw no change because the center was a separate FAB and
// this menu was untouched), with the file preset as source.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const ai = readFileSync(root + 'apex-ai.js', 'utf8');
const gen = readFileSync(root + 'apex-generate.js', 'utf8');
const idx = readFileSync(root + 'index.html', 'utf8');
const sw = readFileSync(root + 'service-worker.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

const menuAt = ai.indexOf('function aiMenu');
const genItem = ai.indexOf('مركز التوليد — كل شيء في زر واحد', menuAt);
const askItem = ai.indexOf("t('ai_menu_ask')", menuAt);
ok(menuAt > 0 && genItem > menuAt, 'generate center item inside aiMenu');
ok(genItem < askItem, 'generate center is FIRST, before ask');
for (const k of ['PPT كامل مصمم', 'صوت', 'صورة', 'فيديو', 'ترجمة فيديو', 'تفريغ صوتي'])
  ok(ai.slice(genItem, genItem + 400).includes(k), 'menu names ' + k);
ok(ai.includes('window.ApexGenerate.open'), 'opens the center');
ok(ai.includes('repo.getBlob(d.blobId)') && ai.includes('new File([blob], d.name'), 'this file preset as source');
ok(gen.includes("fileName.textContent = curFile ?"), 'preset file name shown in center');
ok(idx.includes('apex-ai.js?v=5.343') && idx.includes('apex-generate.js?v=5.343'), 'cache-bust tags bumped');
ok(sw.includes("SW_VERSION = '5.343'"), 'SW bumped');
console.log('ai-menu-generate-v5343', n + '/' + n, 'PASS');
