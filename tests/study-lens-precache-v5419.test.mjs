// v5.419 regression: study plan (no silent paid retry, no impossible
// dates, no duplicate tasks/days), term lens (deterministic chunk merge,
// honest decomposition, honest anatomy absence), precache gate script.
// Local only: no Gemini requests, no precache generation, no publishing.
import assert from 'node:assert';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { checkPrecache, fileRefs, precacheEntries } from '../scripts/check-precache.mjs';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

/* ---------- study plan: dates ---------- */
const P3 = createRequire(import.meta.url)('../apex-phase3.js');
ok(P3.isRealDate('2027-02-28') && P3.isRealDate('2028-02-29'), 'real dates pass');
ok(!P3.isRealDate('2027-02-30') && !P3.isRealDate('2027-02-29') && !P3.isRealDate('2027-13-01')
   && !P3.isRealDate('10/01/2027') && !P3.isRealDate(''), 'impossible dates rejected');

const rec = { subjects: [{ name: 'تشريح', difficulty: 5, level: 'ضعيف', exam: '2027-01-10' }],
  freeHours: [2, 2, 2, 2, 2, 0, 4], sessionMin: 50, goal: 'النجاح', start: '2026-12-28', weeks: 2, constraints: '' };
ok(P3.validateRecord(rec, '2026-12-28').ok, 'valid record with future exam');
ok(!P3.validateRecord({ ...rec, subjects: [{ ...rec.subjects[0], exam: '2027-02-30' }] }, '2026-12-28').ok,
  'impossible exam date 2027-02-30 rejected');
ok(!P3.validateRecord({ ...rec, subjects: [{ ...rec.subjects[0], exam: '2026-12-01' }] }, '2026-12-28').ok,
  'past exam date rejected');
ok(!P3.validateRecord({ ...rec, start: '2026-02-30' }, '2026-12-28').ok, 'impossible start date rejected');
ok(!P3.validateRecord({ ...rec, start: '2026-12-20' }, '2026-12-28').ok, 'past start rejected when today known');
ok(!P3.validateRecord({ ...rec, subjects: [rec.subjects[0], { ...rec.subjects[0] }] }, '2026-12-28').ok,
  'duplicate subject in record rejected');

/* ---------- study plan: duplicate days/tasks, impossible plan dates ---------- */
const sess = (task) => ({ subject: 'تشريح', minutes: 50, task, method: 'استرجاع' });
const good = { days: [{ date: '2026-12-28', sessions: [sess('عظام الطرف العلوي')] },
                      { date: '2026-12-29', sessions: [sess('عضلات الطرف العلوي')] }] };
ok(P3.validatePlan(good, rec, { today: '2026-12-28' }).ok, 'clean plan passes');
const dupDay = { days: [{ date: '2026-12-28', sessions: [sess('أ')] }, { date: '2026-12-28', sessions: [sess('ب')] }] };
const dd = P3.validatePlan(dupDay, rec, { today: '2026-12-28' });
ok(!dd.ok && dd.violations.some((v) => v.includes('مكرر')), 'duplicate day rejected, not silently merged');
const dupTask = { days: [{ date: '2026-12-28', sessions: [sess('عظام الطرف العلوي')] },
                          { date: '2026-12-29', sessions: [sess('عظام الطرف العلوي')] }] };
const dt = P3.validatePlan(dupTask, rec, { today: '2026-12-28' });
ok(!dt.ok && dt.violations.some((v) => v.includes('مهمة مكررة')), 'duplicate task across days rejected');
const dupSameDay = { days: [{ date: '2026-12-28', sessions: [sess('عظام'), sess('عظام')] }] };
ok(!P3.validatePlan(dupSameDay, rec, { today: '2026-12-28' }).ok, 'duplicate task same day rejected');
ok(!P3.validatePlan({ days: [{ date: '2027-02-30', sessions: [sess('أ')] }] }, rec).ok,
  'impossible plan date rejected (no March rollover)');
ok(!P3.validatePlan({ days: [{ date: '2026-12-27', sessions: [sess('أ')] }] }, rec, { today: '2026-12-28' }).ok,
  'past plan day rejected');
ok(!P3.validatePlan({ days: [{ date: '2027-01-11', sessions: [sess('أ')] }] },
  { ...rec, weeks: 4 }, { today: '2026-12-28' }).ok, 'session after exam date rejected');
ok(!P3.validatePlan({ days: [{ date: '2026-12-28', sessions: [sess('')] }] }, rec, { today: '2026-12-28' }).ok,
  'empty task rejected');
const prompt = P3.buildPlanPrompt(rec);
ok(prompt.includes('مرة واحدة فقط') && prompt.includes('لا تكرر نفس المهمة'), 'prompt forbids duplicate days/tasks');

/* ---------- study plan: no silent paid retry ---------- */
const ph = read('apex-phase3.js');
ok(!/attempt\s*<\s*2/.test(ph) && !ph.includes('أطلب من Gemini إصلاحها مرة واحدة'),
  'no automatic second attempt loop');
ok(ph.includes('requestPlanOnce') && ph.includes('planRequests++') && ph.includes('طلب رقم'),
  'each request counted out loud');
ok(ph.includes('أصلحها بطلب إضافي واحد (بيستهلك طلبًا من حصتك)'),
  'repair only via explicit counted press');
ok(ph.includes('ما أرسلت طلب إصلاح تلقائيًا'), 'invalid plan states no auto-repair was sent');
// one callModel site for the plan (inside requestPlanOnce) + one for spell
ok((ph.match(/aiSvc\(\)\.callModel/g) || []).length === 2, 'plan has a single callModel site per press');

/* ---------- term lens harness (stubbed DOM, real chunk files) ---------- */
function loadLens() {
  const win = {};
  const ctx = vm.createContext({ window: win, console,
    document: { addEventListener() {}, createElement: () => ({ style: {} }),
      head: { appendChild() {} }, querySelector: () => null },
    localStorage: { getItem: () => null, setItem() {} } });
  vm.runInContext(read('apex-term-lens.js'), ctx);
  return { win, ctx, L: win.ApexTermLens };
}
const CHUNK_FILES = ['apex-terms-anatomy.js', 'apex-terms-physio.js', 'apex-terms-pharm.js',
  'apex-terms-path.js', 'apex-terms-clinical.js', 'apex-terms-misc.js'];
function loadChunks(ctx) { for (const f of CHUNK_FILES) vm.runInContext(read(f), ctx); }

/* deterministic merge: shuffled arrival order, same winner; built-in wins */
{
  const { win, ctx, L } = loadLens(); loadChunks(ctx);
  const chunks = win.ApexTermChunks;
  const orders = [chunks, [...chunks].reverse(),
    [chunks[3], chunks[0], chunks[5], chunks[1], chunks[4], chunks[2]]];
  const results = orders.map((o) => {
    const dict = { clavicle: ['BUILTIN', '', ''] };
    const affix = { prefix: {}, root: {}, suffix: {} };
    L.mergeChunks(o, dict, affix);
    return { dict, affix };
  });
  for (const r of results) {
    ok(r.dict.clavicle[0] === 'BUILTIN', 'built-in original wins over chunks');
    ok(r.dict.neuron[0] === 'خلية عصبية/عصبون', 'anatomy (first priority) wins neuron conflict in any order');
  }
  const key = (d) => Object.keys(d).sort().map((k) => k + '=' + d[k][0]).join('|');
  ok(key(results[0].dict) === key(results[1].dict) && key(results[0].dict) === key(results[2].dict),
    'merge result identical regardless of chunk arrival order');
  ok(Object.keys(results[0].dict).length > 3000, 'merged dictionary is comprehensive');
  // synthetic conflict: earlier chunk wins, unknown cat last
  const d2 = {}; const a2 = { prefix: {}, root: {}, suffix: {} };
  L.mergeChunks([{ cat: 'misc', terms: { x: ['misc', '', ''] } },
                 { cat: 'anatomy', terms: { x: ['anatomy', '', ''] } },
                 { cat: 'zzz-unknown', terms: { x: ['unknown', '', ''], y: ['unknown-y', '', ''] } }], d2, a2);
  ok(d2.x[0] === 'anatomy' && d2.y[0] === 'unknown-y', 'priority order fixed, unknown cats last');
}

/* honest decomposition: exact cover or null */
{
  const { win, ctx, L } = loadLens(); loadChunks(ctx); L.mergeChunks(win.ApexTermChunks);
  const parts = (w) => { const d = L.decompose(w); return d ? d.parts.join('+') : null; };
  ok(parts('hyperglycemia') === 'prefix:hyper+root:glyc+suffix:emia', 'hyperglycemia decomposed');
  ok(parts('cardiomyopathy') === 'root:cardio+root:my+suffix:pathy', 'cardiomyopathy decomposed');
  ok(parts('tachycardia') === 'prefix:tachy+root:cardi+inflection:a', 'tachycardia with disclosed inflection');
  ok(parts('hepatitis') === 'root:hepat+suffix:itis', 'hepatitis decomposed');
  ok(L.decompose('cardinal') === null, 'cardi- inside cardinal is NOT a decomposition');
  ok(L.decompose('anemia') === null, 'anemia is not anus+blood');
  ok(L.decompose('hyperactive') === null, 'unexplained residue -> null, no invented meaning');
  ok(L.decompose('banana') === null && L.decompose('surgical neck') === null, 'nonsense/phrase -> null');
  const d = L.decompose('hyperglycemia');
  ok(d.explain.includes('ما تعريف مؤكد') && d.source.includes('تحقق بالسؤال'),
    'decomposition labeled approximate, verify-when-in-doubt');
  ok(L.lookup('clavicle').ar === 'الترقوة', 'built-in clavicle survives chunk merge');
}

/* honest anatomy absence: tri-state */
{
  const { win, L } = loadLens();
  const call = () => new Promise((res) => L.summonAnatomy('clavicle', res));
  ok(await call() === 'unavailable', 'overlay not loaded -> unavailable, never absent');
  win.ApexAnatomyOverlay = { resolveWord: () => Promise.reject(new Error('index load failed')), open() {} };
  ok(await call() === 'unavailable', 'index load failure -> unavailable, never absent');
  win.ApexAnatomyOverlay = { resolveWord: () => Promise.resolve(null), open() {} };
  ok(await call() === 'absent', 'index loaded + no hit -> truly absent');
  let opened = false;
  win.ApexAnatomyOverlay = { resolveWord: () => Promise.resolve({ item: { en: 'Clavicle' } }),
    open: () => { opened = true; } };
  ok(await call() === 'found' && opened, 'hit -> found and model summoned');
  const lens = read('apex-term-lens.js');
  ok(lens.includes('ما بقدر أجزم') && lens.includes("state === 'absent'"),
    'absence claimed only in the absent state');
}

/* ---------- precache gate ---------- */
{
  const root = new URL('..', import.meta.url).pathname;
  const before = read('precache-manifest.json') + read('service-worker.js');
  const res = checkPrecache(root);
  ok(res.missing.length === 0, 'real tree: every index/lazy ref is precache-listed: ' + JSON.stringify(res.missing));
  ok(res.referenced >= 80 && res.listed >= 140, 'gate actually scans refs and lists');
  ok(read('precache-manifest.json') + read('service-worker.js') === before,
    'checker writes nothing (no precache generation)');
  ok(precacheEntries(read('scripts/gen-precache.mjs')).has('apex-terms-misc.js'),
    'lazy term chunks are listed');
  // contextual extraction: downloads/virtual modules are not loads
  const refs = fileRefs("download('apex-groups.json', x); __r('js/app.js'); s.src='apex-new.js?v=1';", 'js');
  ok(refs.has('apex-new.js') && !refs.has('apex-groups.json') && !refs.has('js/app.js'),
    'only real loads are collected');
  // negative fixture: unlisted index + lazy refs must fail the gate
  const tmp = mkdtempSync(join(tmpdir(), 'precache-gate-'));
  try {
    mkdirSync(join(tmp, 'scripts'));
    writeFileSync(join(tmp, 'scripts', 'gen-precache.mjs'),
      "const SHELL = ['./index.html'];\nconst CRITICAL = ['./a.js'];\nconst OPTIONAL = [];\nconst ANATOMY_CORE = [];\n");
    writeFileSync(join(tmp, 'index.html'),
      '<script src="a.js"></script><script src="missing-index.js?v=1"></script>');
    writeFileSync(join(tmp, 'a.js'),
      "var CHUNKS=['missing-chunk.js']; var s=document.createElement('script'); s.src='missing-lazy.js?v=1';");
    const bad = checkPrecache(tmp);
    const paths = bad.missing.map((m) => m.path);
    ok(paths.includes('missing-index.js') && paths.includes('missing-chunk.js')
       && paths.includes('missing-lazy.js') && !paths.includes('a.js'),
      'gate fails on unlisted index + lazy refs: ' + paths.join(','));
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

console.log('study-lens-precache v5.419 tests PASS (' + n + ' assertions)');
