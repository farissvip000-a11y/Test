// v10 Fariss: Origin/Insertion drawn + Action text; movement itself in
// «الحركة المتناسقة» since atlas motion closed 2026-12-30 (proven wrong).
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const vt = readFileSync(root + 'apex-vt.js', 'utf8');
const idx = readFileSync(root + 'index.html', 'utf8');
const gen = readFileSync(root + 'scripts/gen-precache.mjs', 'utf8');
let pass = 0; const t = (name, fn) => { fn(); pass++; console.log('ok', name); };
t('data file wired + precached', () => {
  assert(idx.includes('apex-muscle-oi-data.js'));
  assert(gen.includes('apex-muscle-oi-data.js'));
});
t('card shows Origin/Insertion/Action + buttons', () => {
  for (const s of ['Origin · المنشأ', 'Insertion · المغرز', 'Action · الفعل', 'أظهر المنشأ والمغرز', 'افتحها في الحركة المتناسقة'])
    assert(vt.includes(s), s);
});
t('drawn points derived + declared approximate', () => {
  assert(vt.includes('oiEndpoints') && vt.includes('drawOI'));
  assert(vt.includes('مشتقتان من هندسة العضلة'));
});
t('action: atlas motion closed, identity link to studio (2026-12-30)', () => {
  assert(!vt.includes('movesForMuscle(oi.k'));
  assert(!vt.includes('oiContract'));
  assert(vt.includes('hbdContractFor(p, oi.k)'));
});
t('data coverage honest', () => {
  const src = readFileSync(root + 'apex-muscle-oi-data.js', 'utf8');
  const D = new Function('window', src + ';return window.APEX_MUSCLE_OI;')({});
  const names = JSON.parse(readFileSync(root + 'anatomy/names.json', 'utf8'));
  const muscles = Object.values(names).filter((v) => v.system === 'muscles');
  const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  const keys = Object.keys(D);
  const matched = muscles.filter((m) => keys.some((k) => norm(m.en).includes(k) || norm(m.concept).includes(k)));
  console.log('OI entries', keys.length, 'matched parts', matched.length + '/' + muscles.length);
  assert(keys.length >= 80, 'entries');
  assert(matched.length >= 150, 'coverage');
  for (const [k, d] of Object.entries(D)) assert(d.o && d.i && d.a, k);
});
t('no duplicate OI keys, merged actions keep every action', () => {
  const src = readFileSync(root + 'apex-muscle-oi-data.js', 'utf8');
  const keys = [...src.matchAll(/^"([^"]+)": \{/gm)].map((m) => m[1]);
  assert.equal(keys.length, 252); /* +3 trapezius parts 2026-12-29 */
  assert.equal(new Set(keys).size, keys.length, 'duplicate keys');
  const D = new Function('window', src + ';return window.APEX_MUSCLE_OI;')({});
  assert(D['opponens digiti minimi of hand'].a.includes('cups palm'));
  assert(D['opponens digiti minimi of foot'].a.includes('Flexes 5th metatarsal'));
  assert(D['opponens digiti minimi of foot'].a.includes('supports lateral longitudinal arch'));
  assert(D['buccinator'].a.includes('against teeth') && D['buccinator'].a.includes('keeps food on teeth'));
  assert(D['lumbricals of hand'].a.includes('metacarpophalangeal'));
  assert(D['dorsal interossei of hand'].a.includes('middle finger'));
  assert(D['dorsal interossei of foot'].a.includes('2nd toe'));
});
console.log('PASS', pass);
