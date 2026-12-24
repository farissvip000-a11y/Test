// v5.346: Fariss — «يظهر نفس خيارات زر التوليد القبيل»: the same six
// generation options appear DIRECTLY inside the file AI menu as tiles,
// not one "generation center" item that opens the center first.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const ai = readFileSync(root + 'apex-ai.js', 'utf8');
const gen = readFileSync(root + 'apex-generate.js', 'utf8');
const idx = readFileSync(root + 'index.html', 'utf8');
const sw = readFileSync(root + 'service-worker.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
for (const [kind, label] of [
  ['ppt', 'عرض PPT كامل'],
  ['audio', 'صوت / شرح صوتي'],
  ['image', 'صورة'],
  ['video', 'فيديو'],
  ['video-translate', 'ترجمة فيديو'],
  ['transcribe', 'تفريغ صوتي'],
]) {
  ok(ai.includes(`['${kind}'`), 'menu tile kind ' + kind);
  ok(ai.includes(label), 'menu tile label ' + label);
  ok(gen.includes(kind === 'video-translate' ? "'video-translate':" : kind + ':'), 'center kind ' + kind);
}
ok(ai.includes('apex-gen-kinds') && ai.includes("'data-gen-kind': kind"), 'tiles grid in menu');
ok(ai.includes('window.ApexGenerate.open(kind, { file, prompt })'), 'tile opens center preset to kind with file');
ok(!ai.includes("item('ai', L('✨ مركز التوليد — كل شيء في زر واحد'"), 'single center item removed');
ok(ai.includes('✨ التوليد — اختر النوع'), 'generate heading in menu');
ok(idx.includes('apex-ai.js?v=5.347'), 'cache-bust');
ok(sw.includes("SW_VERSION = '5.347'"), 'SW bumped');
console.log('generate-options-in-menu-v5345', n + '/' + n, 'PASS');
// redesigned generation page opens directly from ✨
const gen2 = readFileSync(root + 'apex-generate.js', 'utf8');
assert(gen2.includes('agc-head') && gen2.includes('linear-gradient(135deg,#4C2FB3'), 'redesigned gradient header');
assert(gen2.includes('ماذا تريد أن تولّد؟'), 'page section heading');
assert(gen2.includes('_setTools') && gen2.includes('اسأل واشرح وأدوات هذا الملف'), 'file tools on page');
assert(ai.includes('GENERATION PAGE') && ai.includes("window.ApexGenerate.open('ppt', {"), 'card ✨ opens page directly');
assert(idx.includes('apex-generate.js?v=5.347'), 'generate cache-bust');
console.log('generate-page-redesign-v5345 5/5 PASS');
assert(ai.includes('شرح — اسأل عن الملف'), 'explain button');
assert(ai.includes('apex-prov-seg') && ai.includes("setFeatureProvider('file-chat', p)"), 'visible Gemini/Muse choice in explain chat');
console.log('explain-provider-choice-v5345 2/2 PASS');
