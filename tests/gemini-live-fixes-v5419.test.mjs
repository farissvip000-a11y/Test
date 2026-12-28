// v5.419 regression: live Gemini trial bugs. No key, no network.
import fs from 'node:fs';
import assert from 'node:assert';
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ai = read('apex-ai.js'), ph = read('apex-phase3.js'), au = read('audio-lecture.js'), core = read('apex-core.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 1) __timer defined in generatorCard scope; results spread, not stringified
const gen = ai.slice(ai.indexOf('function generatorCard'), ai.indexOf("};\n__d['js/features/ai/ai-actions.js']"));
ok(gen.includes('const __timer = setInterval'), 'timer defined before finally');
ok(!gen.includes('cancelBtn'), 'no undefined cancelBtn in generatorCard');
ok(gen.includes('...boxes.map(({ q, cb })') && gen.includes('...boxes.map(({ c, cb })'), 'question/card rows spread into append');
ok(!/out\.append\([^)]*,\s*boxes\.map/.test(gen), 'no array passed to native append');

// 2) phase3 el() flattens option arrays (difficulty/level selects)
ok(ph.includes('Array.isArray(c)') && ph.includes('c.forEach(add)'), 'el flattens arrays');
{ // simulate el child handling
  const kids = []; const add = (c) => { if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(add); return; } kids.push(c); };
  add([[1,2,3,4,5].map((d) => 'صعوبة ' + d)]); assert.deepEqual(kids, ['صعوبة 1','صعوبة 2','صعوبة 3','صعوبة 4','صعوبة 5']); n++;
}

// 3) PPT count: 9 selectable, instruction count parsed, local adjust exact
ok(ai.includes('[0, 3, 4, 5, 6, 7, 8, 9, 10,'), '9 slides selectable');
ok(ai.includes('شرائح|شريحة|سلايدات'), 'explicit count in instructions parsed');
const adjSrc = ai.slice(ai.indexOf('function adjustSlideCount'), ai.indexOf("const KINDS ="));
const adjustSlideCount = eval(adjSrc + '; adjustSlideCount');
const deck8 = [{ layout: 'title', title: 'T' }, ...Array.from({ length: 7 }, (_, i) => ({ layout: 'bullets', title: 'S' + i, bullets: ['a' + i, 'b' + i, 'c' + i, 'd' + i] }))];
ok(adjustSlideCount(deck8, 9).length === 9, '8 -> 9 by splitting, no extra request');
ok(adjustSlideCount(deck8, 6).length === 6, '8 -> 6 by merging');
ok(adjustSlideCount([{ layout: 'title', title: 'T' }], 9).length === 1, 'cannot invent: unchanged, caller declares');

// 4) audio duration: 1 minute allowed, script trimmed locally to budget
ok(au.includes('min: 1, max: 300') && !au.includes('autoMinutes(text.length), 5, 300'), '1 minute not clamped to 5');
const trimSrc = au.slice(au.indexOf('function trimToWords'), au.indexOf('const autoMinutes'));
const wordsOf = (t) => (String(t).match(/\S+/g) || []).length;
const trimToWords = eval(trimSrc + '; trimToWords');
const long = Array.from({ length: 40 }, (_, i) => 'جملة رقم ' + i + ' فيها خمس كلمات هنا.').join(' ');
ok(wordsOf(trimToWords(long, 154)) <= 154, 'over-long script trimmed to 1-min budget');
ok(au.includes('trimToWords(body, Math.ceil(c.words * 1.1))'), 'trim applied in genScript, no condense request');

// 5) IDB closing: single opening + reopen-retry on InvalidStateError
ok(core.includes('_dbOpening') && core.includes('txRetry'), 'single open + tx retry');
ok(core.includes("e.name === 'InvalidStateError'"), 'closing connection retries once');
ok(!core.includes('return db.transaction(name, mode).objectStore(name)'), 'store() goes through retry');

console.log('gemini-live-fixes-v5419: ALL PASS (' + n + ')');
