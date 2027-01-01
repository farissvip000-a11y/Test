import fs from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const lib = fs.readFileSync(root + 'apex-library.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* Fariss 2027-01-01: «عايز اضغط ocr وواصل قراءة وبعد ينتهي يتحفظ فوق
   النص الاصلي تلقائي» + «عايز زر يشوف تقدم OCR ماشي كيف».
   Root: OCR lived in a modal; closing it hid all progress and the
   finished layer only appeared after a manual save + page re-render. */
// Background: dialog closes on start, reading continues.
ok(lib.includes('if (dlg) dlg.close();'), 'dialog closes when OCR starts');
ok(lib.includes('OCR شغال في الخلفية — واصل قراءة'), 'background start announced');
ok(lib.includes('window.__apexOcrBusy'), 'one background OCR at a time');
// Progress button/bar: in-flow (never floating), live %, pages, cancel.
ok(lib.includes("id: 'apex-ocr-bg'"), 'progress bar exists');
ok(lib.includes("position:sticky;top:0"), 'progress bar in-flow sticky, not floating');
ok(lib.includes('OCR ${bar.value}% — ${doneCount}/${pagesAll.length} صفحة'), 'live percent + page count');
ok(lib.includes("'aria-label': 'تقدم OCR'"), 'progress button labelled');
ok(lib.includes('b.cancel.onclick = onCancel'), 'cancel from progress bar');
ok(lib.includes('min-height:44px'), 'touch target >=44px');
// Auto-save over original: per page + live overlay refresh + final toast.
ok(lib.includes("dispatchEvent(new CustomEvent('apex-ocr-saved'"), 'saved page broadcasts overlay refresh');
ok(lib.includes("addEventListener('apex-ocr-saved', onOcrSaved)"), 'PDF viewer listens');
ok(lib.includes('layoutOcr(layer, d.words, W, H)'), 'layer laid over original live');
ok(lib.includes("removeEventListener('apex-ocr-saved', onOcrSaved)"), 'listener cleaned on destroy');
ok(lib.includes('حُفظ تلقائياً فوق النص الأصلي'), 'auto-save over original stated');
ok(lib.includes('اكتمل OCR وحُفظ فوق النص الأصلي تلقائياً'), 'completion toast');
ok(lib.includes('ocrBgDone(`✅ OCR اكتمل'), 'progress bar shows completion');
console.log('ocr-background PASS ' + n + '/' + n);
