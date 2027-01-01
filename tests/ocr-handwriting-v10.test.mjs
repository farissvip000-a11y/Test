import fs from 'node:fs';
import assert from 'node:assert';
import vm from 'node:vm';
const root = new URL('..', import.meta.url).pathname;
const pack = fs.readFileSync(root + 'apex-ocr-offline.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* Handwriting mode (opt-in, same offline pack): Tesseract is a printed
   -text engine, so this must improve honestly — gentler prep, several
   attempts, strongest wins, weak words kept and named — never claim
   10/10 and never add a download. */

// Static contract: no new pack files, honest wording, PSM/threshold set.
ok((pack.match(/sha: '[0-9a-f]{64}'/g) || []).length === 6, 'pack unchanged: still 6 pinned files, no new download');
ok(pack.includes('recognizeHandwriting') && pack.includes('prepHandwriting'), 'handwriting API exported');
ok(pack.includes("tessedit_pageseg_mode: '4'") && pack.includes("tessedit_pageseg_mode: '6'"), 'PSM 4 + 6 handwriting attempts');
ok(pack.includes("thresholding_method: '2'"), 'engine Sauvola attempt');
ok(!pack.includes("thresholding_method: '1'"), 'adaptive Otsu never used (measured catastrophic: CER>3, 17-22s)');
ok(pack.includes('hwSauvola') && pack.includes('ink dilation'), 'own Sauvola binarize + thin-stroke dilation');
ok(pack.includes('hwBase(canvas, 2400)'), 'handwriting upscale 2400, printed fast path untouched');
ok(pack.includes('never hard-clipped'), 'no hard contrast clip erasing pencil');
ok(pack.includes('المحرك مصمم للمطبوع'), 'honest UI note: engine is for print');
ok(!/خط اليد 10\/10|handwriting 10\/10/.test(pack), 'no 10/10 handwriting claim');
ok(pack.includes('restoreParams'), 'worker params restored after handwriting read');

// Functional: load the real file with stub DOM/canvas, fake worker.
function fakeCtx(canvas) {
  return {
    canvas, imageSmoothingEnabled: true, fillStyle: '',
    drawImage() {}, fillRect() {},
    getImageData(x, y, w, h) {
      const data = new Uint8ClampedArray(w * h * 4);
      for (let i = 0; i < data.length; i += 4) { data[i] = data[i + 1] = data[i + 2] = 235; data[i + 3] = 255; }
      // a dark stroke block so percentile/Sauvola paths see ink
      for (let yy = 10; yy < 30; yy++) for (let xx = 10; xx < 120; xx++) {
        const i = (yy * w + xx) * 4; if (i + 2 < data.length) { data[i] = data[i + 1] = data[i + 2] = 90; }
      }
      return { data, width: w, height: h };
    },
    createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; },
    putImageData() {},
  };
}
const store = {};
const sandbox = {
  console, setTimeout, clearTimeout, Promise, Date, Math, JSON,
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } },
  document: {
    readyState: 'complete',
    createElement: () => { const c = { width: 0, height: 0 }; c.getContext = () => fakeCtx(c); return c; },
    head: { append() {} },
  },
  navigator: {},
  caches: { open: async () => ({ match: async () => null }) },
  crypto: { subtle: { digest: async () => new ArrayBuffer(32) } },
  URL, Blob, Response: class {}, fetch: async () => { throw new Error('no net in test'); },
  WebAssembly, Uint8Array, Uint32Array, Float64Array, ArrayBuffer,
};
sandbox.window = sandbox;
sandbox.window.addEventListener = () => {};
vm.createContext(sandbox);
vm.runInContext(pack, sandbox);
const P = sandbox.window.ApexOcrOffline;
ok(P && typeof P.recognizeHandwriting === 'function', 'API loads');
ok(P.handwritingPref() === false, 'handwriting off by default (opt-in)');
P.setHandwritingPref(true);
ok(P.handwritingPref() === true, 'handwriting preference persists');
ok(P.handwritingAttempts.length === 3, 'three attempts planned');

// Score: confidence + letters, weak/garbage penalized.
const strong = P.scoreHandwriting({ confidence: 85, text: 'scapula humerus clavicle muscle nerve artery vein bone joint', words: [{ t: 'scapula', c: 90 }] });
const weak = P.scoreHandwriting({ confidence: 85, text: 'scapula humerus clavicle muscle nerve artery vein bone joint', words: [{ t: 'scapula', c: 20 }, { t: 'humerus', c: 10 }] });
ok(strong > weak, 'weak words lower the score');
ok(P.scoreHandwriting({ confidence: 40, text: '||| --- ***', words: [] }) < 40, 'garbage tokens penalized');

const src = { width: 800, height: 1000, getContext: () => fakeCtx(null) };
const word = (text, confidence, x0) => ({ text, confidence, bbox: { x0, y0: 100, x1: x0 + 120, y1: 150 } });
function fakeWorker(reads) {
  const calls = [];
  return {
    calls,
    async setParameters(p) { calls.push(['params', { ...p }]); },
    async recognize() {
      const r = reads.shift();
      calls.push(['recognize', r.confidence]);
      return { data: r };
    },
  };
}
const mkData = (confidence, words) => ({
  confidence,
  text: words.map((w) => w.text).join(' '),
  words,
  blocks: [{ paragraphs: [{ lines: [{ words }] }] }],
});

// Multi-attempt: weak first read, stronger second wins; weak words kept.
{
  const w = fakeWorker([
    mkData(45, [word('scapula', 30, 100), word('humerus', 40, 300)]),
    mkData(72, [word('scapula', 80, 100), word('humerus', 35, 300), word('clavicle', 75, 500)]),
    mkData(60, [word('scapula', 60, 100)]),
  ]);
  const r = await P.recognizeHandwriting(w, src, {
    restoreParams: { tessedit_pageseg_mode: '3', thresholding_method: '0' },
  });
  ok(r.attempt === 'gray-sauvola-psm3', 'strongest attempt wins, got ' + r.attempt);
  ok(r.attempts.length === 3 && r.attempts.every((a) => a.id && a.ms >= 0), 'attempt metadata reported');
  ok(r.text.includes('humerus'), 'low-confidence word stays in text, not deleted');
  ok(r.lowWords.includes('humerus'), 'low-confidence word named for review');
  ok(r.words.every((x) => x.x.every((v) => v >= 0 && v <= 1)), 'word boxes mapped to source fractions');
  const lastParams = w.calls.filter((c) => c[0] === 'params').pop()[1];
  ok(lastParams.tessedit_pageseg_mode === '3' && lastParams.thresholding_method === '0', 'worker params restored');
  const psms = w.calls.filter((c) => c[0] === 'params').map((c) => c[1].tessedit_pageseg_mode);
  ok(psms.includes('4') && psms.includes('3') && psms.includes('6'), 'attempts use PSM 4, 3 and 6');
}
// Coverage: confident attempt that drops most of the page must lose.
{
  const full = Array.from({ length: 10 }, (_, i) => word('muscle' + i, 65, 60 + i * 130));
  const w = fakeWorker([
    mkData(95, [word('bone', 95, 10), word('joint', 95, 200)]),
    mkData(65, full),
    mkData(60, full.slice(0, 8)),
  ]);
  const r = await P.recognizeHandwriting(w, src, {});
  ok(r.attempt === 'gray-sauvola-psm3', 'fuller page beats confident partial page, got ' + r.attempt);
}
// Early stop: strong first read does not burn time on more attempts.
{
  const many = Array.from({ length: 12 }, (_, i) => word('muscle' + i, 92, 60 + i * 130));
  const w = fakeWorker([mkData(91, many), mkData(10, [word('x', 5, 0)])]);
  const r = await P.recognizeHandwriting(w, src, {});
  ok(r.attempts.length === 1, 'strong first read stops early (speed)');
  ok(w.calls.filter((c) => c[0] === 'recognize').length === 1, 'only one recognition run');
}
// Cancel: stops before recognizing, params still restored.
{
  const w = fakeWorker([mkData(90, [word('bone', 90, 10)])]);
  let threw = null;
  try { await P.recognizeHandwriting(w, src, { isCancelled: () => true }); } catch (e) { threw = e; }
  ok(threw && threw.ocrKind === 'cancelled', 'cancel honored');
  ok(w.calls.filter((c) => c[0] === 'recognize').length === 0, 'cancelled before recognition');
}
// Prep shapes: padded canvas larger than scaled source, mapping present.
{
  const gray = P.prepHandwriting(src, 'gray');
  const bin = P.prepHandwriting(src, 'bin');
  ok(gray.canvas.width > 800 && gray.pad === 32 && gray.scale > 1, 'gray prep upscales + quiet-zone pad');
  ok(bin.canvas.width === gray.canvas.width, 'bin prep same geometry');
}
console.log('ocr-handwriting PASS ' + n + '/' + n);
