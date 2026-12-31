// Fariss 2026-12-31: audit Origin/Insertion of every muscle vs Snell.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const src = readFileSync(root + 'apex-muscle-oi-data.js', 'utf8');
const D = new Function('window', src + ';return window.APEX_MUSCLE_OI;')({});
let pass = 0; const t = (n, fn) => { fn(); pass++; console.log('ok', n); };
t('259 entries, all with O/I EN+AR', () => {
  assert.equal(Object.keys(D).length, 259);
  for (const [k, d] of Object.entries(D)) assert(d.o && d.i && d.oAr && d.iAr, k);
});
t('every real muscle concept covered; uncovered are fascia/bursa/sheath only', () => {
  const names = JSON.parse(readFileSync(root + 'anatomy/names.json', 'utf8'));
  const keys = Object.keys(D);
  const concepts = [...new Set(Object.values(names).filter(v => v.system === 'muscles').map(v => (v.concept || '').toLowerCase()))].filter(Boolean);
  const miss = concepts.filter(c => !keys.some(k => c.includes(k)));
  assert(miss.every(c => /fascia|bursa|sheath|retinaculum|aponeurosis|septum|ligament|tendon|ring|tarsus|tract|linea alba|arch/.test(c)), miss.join(','));
});
t('Snell corrections 2026-12-31', () => {
  assert(D['adductor minimus'].o.includes('Inferior pubic ramus'));
  assert(D['dorsal parts of lateral intertransversarii lumborum'].o.includes('Accessory processes'));
  assert(D['medial lumbar intertransversarius'].o.includes('Accessory process'));
  assert(D['medial lumbar intertransversarius'].i.includes('Mammillary'));
  assert(D['levatores costarum longi'].o.includes('T7-T10'));
  assert(D['vastus intermedius'].i.includes('tibial tuberosity'));
  assert(D['fibularis tertius'].o.includes('interosseous membrane'));
  assert(D['brachialis'].o.includes('Lower half'));
  assert(D['pectoralis major'].o.includes('external oblique'));
  assert(D['flexor digitorum longus'].o.includes('soleal line'));
  assert(D['quadratus plantae'].o.includes('Medial and lateral'));
  assert(D['genioglossus'].o.includes('Superior mental spine'));
  assert(D['diaphragm'].o.includes('L1-L3'));
});
console.log('PASS', pass);
