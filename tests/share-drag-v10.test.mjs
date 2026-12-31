// Fariss 2026-12-31: share button dead, share into any folder, long-press drag.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const lib = readFileSync(root + 'apex-library.js', 'utf8');
const st = readFileSync(root + 'apex-share-target.js', 'utf8');
const man = JSON.parse(readFileSync(root + 'manifest.json', 'utf8'));
let pass = 0; const t = (n, fn) => { fn(); pass++; console.log('ok', n); };
t('outbound share: files prepared at select/menu, share synchronous in tap', () => {
  assert(lib.includes('prepareShareFile(d);'));
  assert(lib.includes("act('upload', L('مشاركة', 'Share'), () => shareDocs("));
  const fn = lib.slice(lib.indexOf('function sharePrepared'), lib.indexOf('async function shareDocs'));
  assert(fn.includes('navigator.share({ files'));
  assert(!fn.slice(0, fn.indexOf('navigator.share({')).replace(/\/\*[\s\S]*?\*\//g,'').includes('await'));
  assert(!lib.includes("navigator.share({ files, title: 'APEX 27' }).catch(() => {})"));
});
t('outbound share: real extension + error surfaced + download fallback', () => {
  assert(lib.includes('shareFileName(d, blob)'));
  assert(lib.includes("'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx'"));
  assert(lib.includes('تعذّرت المشاركة'));
  assert(lib.includes('مشاركة لباقي التطبيقات'));
});
t('inbound share: folder chooser, any subject/nested, last remembered, new folder', () => {
  assert(st.includes('chooseDest'));
  assert(st.includes('اختر المجلد الذي تُحفظ فيه'));
  assert(st.includes('apex-share-dest'));
  assert(st.includes('مجلد جديد'));
  assert(st.includes('moveDocument(dup.id, dest)'));
  assert(st.includes('findPending'));
});
t('manifest share_target valid accept (no application/* wildcard)', () => {
  const acc = man.share_target.params.files[0].accept;
  assert(!acc.includes('application/*'));
  assert(acc.includes('.pptx') && acc.includes('application/pdf'));
  assert(man.share_target.method === 'POST');
});
t('long-press drag: lift-ready blocks select, drag moves, release selects', () => {
  assert(lib.includes('lpDragReady'));
  assert(lib.includes('apex-lp-select'));
  assert(lib.includes("store !== 'documents'"));
  assert(lib.includes('if (st.drag || st.liftReady) e.preventDefault()'));
});
console.log('share-drag-v10 PASS', pass + '/' + pass);
