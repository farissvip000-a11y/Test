// Fariss device 2026-12-30: 'pectoralis major' said not found.
// Case/space/order/side/suffix-insensitive matching, head mapping.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const root = new URL('..', import.meta.url).pathname;
const src = readFileSync(root + 'apex-hbd-motion.js', 'utf8');
const data = JSON.parse(readFileSync(root + 'anatomy/hbd/muscle-movements.json', 'utf8'));
const sandbox = { window: {}, document: { querySelector: () => null, createElement: () => ({ style: {}, appendChild() {}, setAttribute() {} }), head: { appendChild() {} }, body: { classList: { contains: () => false } } },
  localStorage: { getItem: () => null, setItem() {} }, sessionStorage: { getItem: () => null, setItem() {} },
  setInterval: () => 0, MutationObserver: class { observe() {} disconnect() {} }, addEventListener() {}, dispatchEvent() {}, navigator: {}, location: { hash: '' }, fetch: () => Promise.reject(new Error('x')), console, Promise, Event: class {} };
sandbox.window = sandbox; sandbox.globalThis = sandbox;
try { vm.runInNewContext(src, sandbox); } catch (e) { console.log('vm:', e.message); }
const H = sandbox.APEX_HBD;
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
ok(!!(H && H.matchMuscle), 'matcher exposed');
const cases = [
  ['pectoralis major', r => r && r.parts && r.parts.length === 2],
  ['Pectoralis major', r => r && r.parts && r.parts.length === 2],
  ['  PECTORALIS   MAJOR  muscle ', r => r && r.parts && r.parts.length === 2],
  ['major pectoralis', r => r && r.parts && r.parts.length === 2],
  ['Sternocostal head of pectoralis major muscle', r => r && r.name === 'Lower pectoralis major'],
  ['Clavicular head of pectoralis major (left)', r => r && r.name === 'Upper pectoralis major' && r.side === 'left'],
  ['pectoralis major — يسار', r => r && r.parts && r.side === null || (r && r.parts)],
  ['Biceps brachii', r => r && r.moves && r.moves.length === 5],
  ['brachii biceps', r => r && r.moves && r.moves.length === 5],
  ['nonexistent muscle xyz', r => r === null],
];
for (const [name, check] of cases) ok(check(H.matchMuscle(data, name)), name);
ok(src.includes("muscle-movements.json?v="), 'versioned map fetch (no stale cache)');
console.log(`pectoralis-match ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
