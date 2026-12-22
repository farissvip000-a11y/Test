// APEX v5.290 slice: RUN lane-hint symbols + repeatable static buttons audit
// + obstacle-fairness arithmetic. Static only: repo code is read as text and
// syntax-compiled (vm.Script, never executed), except the pure laneHintDir
// function which is extracted and run in an empty vm context.
// Usage: node tests/v5290-buttons.test.mjs [--json]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const JSON_OUT = process.argv.includes('--json');
let failures = 0;
const fail = (m) => { failures++; console.log('FAIL', m); };
const ok = (m) => console.log('PASS', m);

/* ================= RUN: lane hint ◀▶ / ✕-only-when-closed ================= */
const runSrc = readFileSync(join(ROOT, 'apex-run.js'), 'utf8');
try { new vm.Script(runSrc, { filename: 'apex-run.js' }); ok('apex-run.js syntax compiles (not executed)'); }
catch (e) { fail('apex-run.js syntax: ' + e.message); }

const runChecks = [
  ['no ✕ as lane-change instruction', !/غيّر المسار ✕|Change lane ✕/.test(runSrc)],
  ['overlay hint uses laneHintGlyph(hb)', runSrc.includes('laneHintGlyph(hb)')],
  ['obstacle plate uses openLaneDir(o)', runSrc.includes('var ldir = openLaneDir(o)')],
  ['hint word labels اقفز/انزلق/غيّر مسار', ['اقفز', 'انزلق', 'غيّر مسار'].every((s) => runSrc.includes(s))],
  ['forward legend on countdown', runSrc.includes('⬆ اجري للأمام · ▲ اقفز · ▼ انزلق · ◀▶ غيّر مسار')],
  ['closed-gate ✕ kept (إغلاق فقط)', runSrc.includes("cell ? cell.letter : '✕'")],
  ['row-offset fairness 0.58 kept', /cruiseSpeed\(\) \* 0\.58 \+ 0\.8/.test(runSrc)],
  ['pattern-gap fairness 1.08 kept', /lastFront \+ cruiseSpeed\(\) \* 1\.08 \+ 1\.2/.test(runSrc)],
];
for (const [name, pass] of runChecks) pass ? ok('RUN ' + name) : fail('RUN ' + name);

// extract + run ONLY the pure helper
function extractFn(src, name) {
  const i = src.indexOf('function ' + name + '(');
  if (i < 0) return null;
  let depth = 0;
  for (let j = src.indexOf('{', i); j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}' && --depth === 0) return src.slice(i, j + 1);
  }
  return null;
}
const fnText = extractFn(runSrc, 'laneHintDir');
if (!fnText) fail('laneHintDir not found');
else {
  const ctx = vm.createContext({ NL: 4 });
  vm.runInContext(fnText + '\nthis.f = laneHintDir;', ctx);
  const f = ctx.f;
  const cases = [
    // [lane, blocked, playerLane, soft, expected, label]
    [0, [0], 0, [], 1, 'left edge -> ▶'],
    [3, [3], 3, [], -1, 'right edge -> ◀'],
    [1, [1, 2], 1, [], -1, 'nearest open is lane0'],
    [1, [0, 1], 1, [], 1, 'nearest open is lane2'],
    [2, [0, 1, 2, 3], 2, [], 0, 'all closed -> 0 (✕)'],
    [2, [2], 0, [3], -1, 'soft-blocked lane3 avoided'],
    [1, [1], 3, [], 1, 'tie broken toward player lane'],
    [1, [1], 0, [], -1, 'tie broken toward player lane (left)'],
  ];
  let passed = 0;
  for (const [lane, blocked, pl, soft, exp, label] of cases) {
    const got = f(lane, blocked, pl, soft);
    if (got === exp) passed++; else fail(`laneHintDir ${label}: got ${got} want ${exp}`);
  }
  if (passed === cases.length) ok(`laneHintDir ${passed}/${cases.length} cases`);
}

/* ================= fairness arithmetic (R8/R9 formulas, extracted) ================= */
const rowCoef = Number((runSrc.match(/var rowOff = cruiseSpeed\(\) \* ([\d.]+) \+ ([\d.]+)/) || [])[1]);
const rowAdd = Number((runSrc.match(/var rowOff = cruiseSpeed\(\) \* ([\d.]+) \+ ([\d.]+)/) || [])[2]);
const patCoef = Number((runSrc.match(/lastFront \+ cruiseSpeed\(\) \* ([\d.]+) \+ ([\d.]+)/) || [])[1]);
const patAdd = Number((runSrc.match(/lastFront \+ cruiseSpeed\(\) \* ([\d.]+) \+ ([\d.]+)/) || [])[2]);
if (!(rowCoef > 0 && patCoef > 0)) fail('fairness coefficients not extractable');
else {
  // front-edge to front-edge seconds. Row cases mirror spawnPattern():
  // block: blocker(len 1.1|2.4) centre z -> T_LOW(0.7) centre z+max(3,rowOff)
  // train: front z -> barrier(0.9) centre z+max(2,rowOff)
  // mixed: blocker centre z -> barrier/crate(0.9|1.5) centre z+max(4,rowOff)
  // pattern: next front >= obsNextZ-0.9 (platform len 1.8 is the worst),
  //          obsNextZ >= lastFront + v*patCoef + patAdd
  let minRow = 1e9, minPat = 1e9;
  for (const v of [8, 12, 17, 20, 25.5, 30.6]) {
    const rowOff = v * rowCoef + rowAdd;
    const rows = [
      Math.max(3, rowOff) - 0.35 + 1.1 / 2, Math.max(3, rowOff) - 0.35 + 2.4 / 2,
      Math.max(2, rowOff) - 0.45,
      Math.max(4, rowOff) - 0.75 + 1.1 / 2, Math.max(4, rowOff) - 0.45 + 2.4 / 2,
    ];
    minRow = Math.min(minRow, ...rows.map((d) => d / v));
    minPat = Math.min(minPat, (v * patCoef + patAdd - 0.9) / v);
  }
  // seeded Monte-Carlo over the same spacing formulas (20k patterns)
  let seed = 5290; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  let mcRow = 1e9, mcPat = 1e9;
  for (let i = 0; i < 20000; i++) {
    const v = 8 + rnd() * 22.6, rowOff = v * rowCoef + rowAdd;
    mcRow = Math.min(mcRow, (Math.max(2, rowOff) - 0.45) / v); // tightest row case
    mcPat = Math.min(mcPat, (v * patCoef + patAdd - rnd() * 0.9) / v);
  }
  console.log(`fairness: rowOff=v*${rowCoef}+${rowAdd} minRowGap=${minRow.toFixed(3)}s (limit 0.55) ` +
    `pattern=v*${patCoef}+${patAdd} minPatternGap=${minPat.toFixed(3)}s (limit 1.0) ` +
    `MC20k minRow=${mcRow.toFixed(3)}s minPattern=${mcPat.toFixed(3)}s`);
  (minRow >= 0.55 && mcRow >= 0.55) ? ok('row offset >= 0.55s at all speeds') : fail('row offset below 0.55s');
  (minPat >= 1.0 && mcPat >= 1.0) ? ok('pattern gap >= 1.0s at all speeds') : fail('pattern gap below 1.0s');
}

/* ================= static buttons audit =================
   A "site" = one source occurrence that creates a clickable element:
   <button>, <a href>, h/el/cls/E/createElement('button'|'a'), and the
   btn/mkBtn/makeBtn/tileBtn/backBtn/tBtn/convertBtn/periodBtns/pb factories
   (factory definitions and their internal element creation are excluded).
   This counts SOURCE SITES, not runtime instances: one site inside a loop
   or list render produces many on-screen buttons, which is why the runtime
   audit total (1038) is larger. Excluded files: service-worker.js (no UI),
   pdfjs-src.js (vendored), build-run.js (build script). */
const EXCLUDE = new Set(['service-worker.js', 'pdfjs-src.js', 'build-run.js']);
const files = ['index.html', ...readdirSync(ROOT).filter((f) => f.endsWith('.js') && !EXCLUDE.has(f)).sort()];
const srcOf = new Map(files.map((f) => [f, readFileSync(join(ROOT, f), 'utf8')]));
const lineOf = (src, idx) => src.slice(0, idx).split('\n').length;

// classes handled by delegated click handlers anywhere (closest('.x')/matches('.x'))
const delegated = new Set();
for (const src of srcOf.values())
  for (const m of src.matchAll(/(?:closest|matches)\(\s*['"]\.([\w-]+)['"]\)/g)) delegated.add(m[1]);

const SITE_PATTERNS = [
  ['tag-button', /<button\b[^>]{0,300}>/g],
  ['tag-a', /<a\s[^>]{0,300}?href\s*=\s*["']([^"']*)["'][^>]{0,200}>/g],
  ['factory-el', /\b(?:h|el|cls|E)\(\s*['"](?:button|a)['"]/g],
  ['createElement', /createElement\(\s*['"](?:button|a)['"]\s*\)/g],
  ['btn-call', /(?<![\w$.])btn\(/g],
  ['btn-factory-call', /(?<![\w$.])(?:mkBtn|makeBtn|tileBtn|backBtn|tBtn|convertBtn|periodBtns)\(/g],
];
const FACTORY_DEF_BEFORE = /(?:function\s+(?:\w*[Bb]tn\w*|pb)\s*\([^)]*\)\s*\{[^}]*|(?:const|let|var)\s+btn\s*=[^;]*=>\s*)$/s;

// balanced-paren call text starting at idx (strings/templates skipped roughly)
function callText(src, idx) {
  const open = src.indexOf('(', idx);
  if (open < 0 || open - idx > 30) return src.slice(idx, idx + 300);
  let depth = 0, q = null;
  for (let i = open; i < Math.min(src.length, open + 6000); i++) {
    const c = src[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') q = c;
    else if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return src.slice(idx, i + 1);
  }
  return src.slice(idx, open + 6000);
}
function topCommas(call) {
  let depth = 0, q = null, n = 0;
  for (let i = call.indexOf('('); i < call.length; i++) {
    const c = call[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') q = c;
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (c === ',' && depth === 1) n++;
  }
  return n;
}

function classify(file, src, idx, kind, matchText) {
  // evidence must live inside THIS site's tag/call, not in following code
  const snip = kind.startsWith('tag-') ? matchText
    : kind === 'createElement' ? src.slice(idx, idx + 320)
    : kind === 'factory-el' && /['"]a['"]/.test(matchText) ? callText(src, idx) + src.slice(idx, idx + 260)
    : callText(src, idx);
  const before = src.slice(Math.max(0, idx - 90), idx);
  // silent: empty / no-op handler written at the site
  if (/onclick\s*[:=]\s*["']\s*(?:return false;?|void\(0\);?)?\s*["']/.test(snip) ||
      /onclick\s*[:=]\s*(?:async\s*)?(?:\(\s*\)\s*=>\s*\{\s*\}|function\s*\(\s*\)\s*\{\s*\})/.test(snip) ||
      /,\s*(?:async\s*)?\(\s*\)\s*=>\s*\{\s*\}\s*\)/.test(snip.slice(0, 300)))
    return ['silent', 'empty/no-op handler at site'];
  // dead: link that goes nowhere
  if (kind === 'tag-a') {
    const href = (matchText.match(/href\s*=\s*["']([^"']*)["']/) || [])[1] ?? '';
    if (href === '' || href === '#' || /^javascript:\s*(void|;|$)/.test(href)) return ['dead', `href="${href}"`];
    return ['wired', 'href=' + href.slice(0, 40)];
  }
  // handler evidence
  let wired = null;
  if (/\bonclick\b|\bonpointerdown\s*[:=]|\bon\s*:\s*\{\s*click\b/.test(snip)) wired = 'click/pointer handler at site';
  else if (/\bhref\s*[:=]|\.href\s*=/.test(snip)) wired = 'href set at/after creation';
  else if ((kind === 'btn-call' || kind === 'pb-call') && topCommas(snip) >= 1) wired = 'handler argument (factory contract)';
  else if (kind === 'btn-factory-call' && /=>|function\s*\(/.test(snip)) wired = 'handler argument';
  else if (kind === 'btn-factory-call') { // factory wires it itself (backBtn/makeBtn/periodBtns...)
    const name = (matchText.match(/^(\w+)\(/) || [])[1];
    const def = name && src.match(new RegExp('function\\s+' + name + '\\s*\\('));
    if (def && /onclick|addEventListener|\bbtn\(|\bpb\(/.test(src.slice(def.index, def.index + 900))) wired = name + ' factory wires handler';
  }
  else if (/type\s*[:=]\s*['"]submit['"]/.test(snip)) wired = 'submit';
  if (!wired) { // assigned variable wired later: x.onclick / x.addEventListener('click')
    const vm2 = before.match(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*$/) || before.match(/([A-Za-z_$][\w$.]*)\s*=\s*$/);
    if (vm2) {
      const v = vm2[1].split('.').pop();
      // distinctive names: search whole file; short reused names (b, btn): nearby only
      const hay = v.length >= 4 ? src : src.slice(idx, idx + 4000);
      if (new RegExp('\\b' + v + '\\.(?:onclick\\s*=|addEventListener\\(\\s*[\'"](?:click|pointerdown))').test(hay)) wired = v + ' wired after creation';
      else if (new RegExp('\\b' + v + '\\.disabled\\s*=\\s*true').test(src.slice(idx, idx + 300))) wired = v + ' disabled status element';
    }
  }
  if (!wired) { // id referenced by a lookup elsewhere
    const id = (snip.match(/\bid\s*[:=]\s*['"]([\w-]+)['"]/) || [])[1];
    if (id && [...srcOf.values()].some((s) => s.includes("getElementById('" + id + "')") || s.includes('getElementById("' + id + '")') || s.includes("'#" + id + "'") || s.includes('"#' + id + '"')))
      wired = 'id #' + id + ' looked up';
  }
  if (!wired) { // class handled by delegation, or data-* with a click delegator in file
    const cls = (snip.match(/\bclass(?:Name)?\s*[:=]\s*['"]([^'"]+)['"]/) || [])[1];
    if (cls && cls.split(/\s+/).some((c) => delegated.has(c))) wired = 'delegated class .' + cls.split(/\s+/).find((c) => delegated.has(c));
    else if (/\bdata-[\w-]+\s*[:=]/.test(snip) && /addEventListener\(\s*['"]click/.test(src)) wired = 'data-* + click delegation in file';
  }
  if (!wired) return ['uncertain', 'no static handler evidence'];
  // needs-key-explained: wired, and the site itself talks about a key
  if (/(gemini|api[\s-]?key|مفتاح|🔑)/i.test(snip) && /(أدخل|يحتاج|بدون|enter|no key|missing|required|إعداد|settings)/i.test(snip))
    return ['needs-key', wired + ' + key explanation at site'];
  return ['wired', wired];
}

const sites = [];
for (const file of files) {
  const src = srcOf.get(file);
  const patterns = file === 'apex-run.js' ? [...SITE_PATTERNS, ['pb-call', /(?<![\w$.])pb\(/g]] : SITE_PATTERNS;
  for (const [kind, re] of patterns) {
    for (const m of src.matchAll(re)) {
      const before600 = src.slice(Math.max(0, m.index - 600), m.index);
      if ((kind === 'factory-el' || kind === 'createElement' || kind === 'btn-call') && FACTORY_DEF_BEFORE.test(before600)) continue; // inside a btn factory
      const lineBefore = src.slice(src.lastIndexOf('\n', m.index) + 1, m.index);
      if (/^\s*(?:\/\*|\*)/.test(lineBefore)) continue; // block-comment line, not a site
      const bcStart = Math.max(src.startsWith('/*') ? 0 : -1, src.lastIndexOf('\n/*', m.index), src.lastIndexOf('\n /*', m.index));
      if (bcStart > src.lastIndexOf('*/', m.index)) continue; // inside a line-anchored block comment
      if (/(^|\s)\/\/\s/.test(lineBefore) && !lineBefore.includes('://')) continue; // mention inside a // comment, not a site
      if ((kind === 'btn-call' || kind === 'btn-factory-call' || kind === 'pb-call') &&
          /(?:function\s+)$/.test(src.slice(Math.max(0, m.index - 12), m.index))) continue; // definition
      const [cat, why] = classify(file, src, m.index, kind, m[0]);
      sites.push({ file, line: lineOf(src, m.index), kind, cat, why, text: src.slice(m.index, m.index + 90).replace(/\s+/g, ' ') });
    }
  }
}
sites.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
const cats = { wired: 0, 'needs-key': 0, dead: 0, silent: 0, uncertain: 0 };
for (const s of sites) cats[s.cat]++;
const N = sites.length, sum = Object.values(cats).reduce((a, b) => a + b, 0);
console.log(`buttons audit (static source sites, ${files.length} files): N=${N} ` +
  `wired=${cats.wired} needs-key=${cats['needs-key']} dead=${cats.dead} silent=${cats.silent} uncertain=${cats.uncertain} sum=${sum}`);
sum === N ? ok(`categories sum = N (${sum} = ${N})`) : fail(`categories sum ${sum} != N ${N}`);

const byFile = {};
for (const s of sites) (byFile[s.file] ??= { n: 0, wired: 0, 'needs-key': 0, dead: 0, silent: 0, uncertain: 0 })[s.cat]++, byFile[s.file].n++;
for (const [f, c] of Object.entries(byFile))
  console.log(`  ${f}: n=${c.n} wired=${c.wired} needs-key=${c['needs-key']} dead=${c.dead} silent=${c.silent} uncertain=${c.uncertain}`);

for (const cat of ['dead', 'silent']) {
  const list = sites.filter((s) => s.cat === cat);
  console.log(`${cat} (${list.length}):`);
  for (const s of list) console.log(`  ${s.file}:${s.line} [${s.kind}] ${s.why} :: ${s.text}`);
  if (list.some((s) => s.file === 'apex-run.js')) fail(`${cat} site inside apex-run.js (this slice must fix it)`);
}
console.log(`uncertain (${cats.uncertain}): no static handler evidence — runtime check needed, not proof of death (use --json for the list)`);

/* legacy runtime audit arithmetic: 846+35+23+1+5+33 = 943, not 1038 */
const legacy = { total: 1038, buckets: { works: 846, consoleError: 35, needsKey: 23, dead: 1, silent: 5, uncertain: 33 } };
const legacySum = Object.values(legacy.buckets).reduce((a, b) => a + b, 0);
const legacyGap = legacy.total - legacySum;
const detailInRepo = existsSync(join(ROOT, 'buttons-max-2026-12-22/audit/BUTTON-AUDIT.md'));
console.log(`legacy audit: buckets sum=${legacySum} total=${legacy.total} unaccounted=${legacyGap} detailFileInRepo=${detailInRepo}`);
console.log('legacy explanation: the published buckets are arithmetically incomplete ' +
  `(${legacySum} of ${legacy.total}); the per-element detail (buttons-max-2026-12-22/audit/) is ` +
  (detailInRepo ? 'in the repo' : 'NOT in this repo') +
  `, so the ${legacyGap} cannot be assigned to any category from repo evidence — ` +
  'they were counted in the total but left out of every bucket. This audit enforces sum=N so it cannot recur.');
legacyGap === 95 ? ok('legacy gap is exactly 95 unaccounted') : fail('legacy gap changed: ' + legacyGap);

if (JSON_OUT) console.log(JSON.stringify({ N, cats, byFile, sites }, null, 1));
console.log(failures ? `RESULT FAIL (${failures})` : 'RESULT PASS');
process.exit(failures ? 1 : 0);
