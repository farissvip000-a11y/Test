// v5.346 Fariss: «ديل ادمجهن في مركز التوليد بحيث المصدر البطاقة الضغطة
// منها الزر» — every old file-AI menu option inside ONE generation center,
// source preset = tapped card's file, no intermediate menu, no FAB.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const ai = readFileSync(root + 'apex-ai.js', 'utf8');
const gen = readFileSync(root + 'apex-generate.js', 'utf8');
const idx = readFileSync(root + 'index.html', 'utf8');
const sw = readFileSync(root + 'service-worker.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
// 1) center kinds: original six + flashcards + exam questions, all tiles
for (const [kind, label] of [
  ['ppt', 'عرض PPT كامل'], ['cards', 'توليد بطاقات مراجعة'],
  ['questions', 'توليد أسئلة امتحان'], ['audio', 'صوت / شرح صوتي'],
  ['image', 'صورة'], ['video', 'فيديو'],
  ['video-translate', 'ترجمة فيديو'], ['transcribe', 'تفريغ صوتي'],
]) {
  ok(gen.includes(kind + ': {') || gen.includes("'" + kind + "': {"), 'task kind ' + kind);
  ok(gen.includes(label), 'tile label ' + label);
  ok(gen.includes("'" + kind + "'"), 'order/cap kind ' + kind);
}
ok(gen.includes("var ORDER = ['ppt', 'cards', 'questions', 'audio', 'image', 'video', 'video-translate', 'transcribe']"), 'ORDER has all 8 kinds');
// 2) remaining old-menu options inside same page as tools under the kinds
for (const s of ['شرح — اسأل عن الملف', 'PPT Studio — ', 'شرائح من هذا الملف', 'توليد شرح صوتي', 'معاينة وحفظ في بطاقاتي', 'معاينة وحفظ في الامتحانات'])
  ok(ai.includes(s), 'merged tool ' + s);
ok(gen.includes('اسأل واشرح وأدوات هذا الملف — المصدر نفسه'), 'tools heading inside center');
ok(gen.indexOf('kinds,\n      toolsBox,') > 0, 'tools directly under kinds grid');
// 3) source = tapped card: file preset + name in header, every tool bound to d
ok(ai.includes("window.ApexGenerate.open('ppt', {"), 'card opens center directly');
ok(ai.includes('file, fileName: d.name'), 'card file preset as source');
ok(gen.includes("p._setHead(opts.fileName"), 'source name shown in header');
ok(gen.includes('if (opts.file) curFile = opts.file;'), 'source file preset for every kind');
for (const s of ['fn: () => aiAsk(d)', "aiGenerate({ kind: 'cards', doc: d })", "aiGenerate({ kind: 'questions', doc: d })", 'aiSlides({ doc: d })', 'window.__alPreset = [d.id]'])
  ok(ai.includes(s), 'tool bound to card doc: ' + s);
// 4) no intermediate menu, no floating button
ok(ai.includes('if (!(opts && opts.legacy) && window.ApexGenerate)'), 'center first, legacy fallback only');
ok(!gen.includes("fab.id = 'agc-fab'") && gen.includes("getElementById('agc-fab')"), 'no floating generate button');
// 5) provider choice + Muse marker complete-file tasks for new kinds
ok(gen.includes("cards: { muse: 'file', gemini: 'inline-text' }"), 'cards provider matrix');
ok(gen.includes("questions: { muse: 'file', gemini: 'inline-text' }"), 'questions provider matrix');
ok(gen.includes("'[APEX-GENERATE kind=' + kind"), 'APEX-GENERATE marker for muse tasks');
ok(gen.includes("feature: 'cards-questions'"), 'cards/questions provider saved per feature');
ok(gen.includes('أعد ملفًا واحدًا كاملًا'), 'complete file, not chat text');
// 6) version wiring
ok(idx.includes('apex-generate.js?v=5.347') && idx.includes('apex-ai.js?v=5.347'), 'cache-bust 5.347');
ok(sw.includes("SW_VERSION = '5.347'"), 'SW 5.347');
console.log('generate-merge-menu-v5346', n + '/' + n, 'PASS');
