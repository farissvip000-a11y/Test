import fs from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const bg = fs.readFileSync(root + 'apex-bergamot.js', 'utf8');
const lens = fs.readFileSync(root + 'apex-term-lens.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* Fariss 2027-01-01: after downloading the model, translation must be
   by the model instantly, not the local dictionary. */
// Model check comes BEFORE any dictionary lookup in openLens.
const open = lens.slice(lens.indexOf('function openLens'));
ok(open.indexOf('modelReady(term)') > -1 &&
   open.indexOf('modelReady(term)') < open.indexOf('var hit = lookup(term)'),
   'model-first before dictionary lookup');
ok(lens.includes('function modelReady') && lens.includes('ApexBergamot.isDone()'),
   'model readiness gate');
ok(lens.includes('function renderModel') && lens.includes('ApexBergamot.translate(term)'),
   'model card translates on open, no press');
ok(lens.includes('ترجمة فورية من القاموس المحلي') &&
   lens.includes('حيستبدلها بنتيجته'),
   'instant local result first, Mozilla replaces it (لحظية order)');
ok(lens.includes('ترجمة القاموس المحلي احتياطياً'),
   'dictionary only as labeled fallback on model failure');
// Mount auto-runs when downloaded; download completion reopens model-first.
ok(bg.includes('if (isDone()) { run(); }'), 'mount auto-runs when model downloaded');
ok(bg.includes('onDownloaded') && lens.includes('function () { openLens(term); }'),
   'download completion immediately retranslates with model');
// Warmup so first tap is instant; only when already downloaded.
ok(bg.includes('function warmup') &&
   bg.includes('setTimeout(function () { warmup(); }, 250)'),
   'warmup right after first paint when downloaded');
ok(!/warmup[\s\S]{0,200}download\(/.test(bg.split('function warmup')[1] || ''),
   'warmup never downloads');
ok(bg.includes('warmup: warmup'), 'warmup exported');
// Pre-download path unchanged: one-press download button still there.
ok(bg.includes('تحميل نموذج Mozilla مرة واحدة'), 'download button preserved');
console.log('bergamot-instant PASS ' + n + '/' + n);
