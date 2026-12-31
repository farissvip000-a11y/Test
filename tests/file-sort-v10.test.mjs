// Fariss 2026-12-31: sort files by size or anything inside folders.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const lib = readFileSync(root + 'apex-library.js', 'utf8');
let pass = 0; const t = (n, fn) => { fn(); pass++; console.log('ok', n); };
t('all sort modes offered incl size both ways', () => {
  for (const m of ['manual','name-asc','name-desc','size-desc','size-asc','date-desc','date-asc','type','opened-desc','progress-desc','fav-first'])
    assert(lib.includes(`'${m}'`), m);
  assert(lib.includes('الحجم: الأكبر أولاً') && lib.includes('ترتيب الملفات داخل المجلد'));
});
t('sort control inside subject, auto folder and all-files; persisted', () => {
  assert(lib.includes('subjSortSlot.append(sortSelect(draw))'));
  assert(lib.includes('sortSelect(draw),'));
  assert(lib.includes("setPref('librarySort', e.target.value)"));
  assert(lib.includes('sortDocsBy(await orderItems(here'));
  assert(lib.includes('sortDocsBy(docs.filter((d) => autoFolderKey'));
});
t('manual drag order protected: drag only in manual mode', () => {
  assert(lib.includes("if (!q && sortMode() === 'manual') attachReorder"));
});
t('comparator actually sorts by size/name/date/type', () => {
  const chunk = lib.slice(lib.indexOf('const SORT_MODES'), lib.indexOf('function folderLabel'));
  const fn = new Function('getPrefs','setPref','h','L','kindName','docAdded',
    chunk + '; return { sortDocsBy, SORT_MODES };');
  const { sortDocsBy } = fn(() => ({}), async () => {}, () => ({}), (a) => a,
    (k) => k, (d) => d.created || 0);
  const docs = [
    { id:'1', name:'Bones 10', size:300, created:3, kind:'pdf', order:2 },
    { id:'2', name:'Bones 2', size:100, created:1, kind:'pptx', order:0 },
    { id:'3', name:'Axilla', size:200, created:2, kind:'pdf', order:1 }];
  assert.deepEqual(sortDocsBy(docs,'size-desc').map(d=>d.id), ['1','3','2']);
  assert.deepEqual(sortDocsBy(docs,'size-asc').map(d=>d.id), ['2','3','1']);
  assert.deepEqual(sortDocsBy(docs,'name-asc').map(d=>d.id), ['3','2','1']); // numeric names
  assert.deepEqual(sortDocsBy(docs,'date-asc').map(d=>d.id), ['2','3','1']);
  assert.deepEqual(sortDocsBy(docs,'manual').map(d=>d.id), ['2','3','1']);
  assert.deepEqual(sortDocsBy(docs,'type').map(d=>d.id), ['3','1','2']);
});
console.log('file-sort-v10 PASS', pass + '/' + pass);
