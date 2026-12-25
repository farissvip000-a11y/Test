// v5.383: library search keyboard wrote one letter then stopped; generated
// file (subjectId null) invisible except via search.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const lib = readFileSync(new URL('../apex-library.js', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

t('root toolbar/search mounted once, draw repaints results only', () => {
  assert.match(lib, /const toolbar = h\('div', \{ class: 'toolbar' \}, searchBox, semSlot, viewSlot, tabsSlot\)/);
  assert.match(lib, /body\.append\(toolbar, out\)/);
  assert.ok(!/body\.textContent = '';\n    const semSel/.test(lib), 'old body-clearing draw gone');
});
t('draw race guard: newer keystroke wins', () => assert.match(lib, /if \(seq !== drawSeq\) return/));
t('subject search persistent', () => {
  assert.match(lib, /const subjSearch = h\('input'/);
  assert.match(lib, /body\.append\(h\('div', \{ class: 'toolbar' \}, subjSearch, subjViewSlot\), subjOut\)/);
  assert.ok(!lib.includes("const search = h('input', { type: 'search', placeholder: t('search_in_subject')"), 'recreated subject search gone');
});
t('notes search persistent', () => {
  assert.match(lib, /const notesSearch = h\('input'/);
  assert.ok(!lib.includes("h('input', { type: 'search', placeholder: t('search_notes'), value: q"), 'recreated notes search gone');
});
t('all-files tab shows subjectless generated files', () => {
  assert.match(lib, /\{ id: 'all', label: L\('كل الملفات'/);
  assert.match(lib, /tab === 'all'/);
});
t('latest files section on library home', () => assert.match(lib, /أحدث الملفات في مكتبة APEX/));
t('recent includes updated/created (generated)', () => assert.match(lib, /d\.lastOpened \|\| d\.updated \|\| d\.created/));
t('version 5.383', () => {
  assert.match(idx, /apex-library\.js\?v=5\.383/);
  assert.match(sw, /SW_VERSION = '5\.383'/);
});
console.log(`library-search-v5379: ${n}/${n} PASS`);
