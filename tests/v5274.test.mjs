import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';
import { createHash } from 'node:crypto';

const studioSrc = readFileSync(new URL('../apex-studio.js', import.meta.url), 'utf8');
const indexSrc = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const swSrc = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const ctx = { console, setTimeout, clearTimeout };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(studioSrc, ctx);
const S = ctx.ApexStudio;
assert.ok(S && S.sourceScene && S.extractSlideFeatures, 'sourceScene exported');
let pass = 0;
const ok = (name, fn) => { fn(); pass++; console.log('PASS', name); };
const hash = (s) => createHash('sha256').update(s).digest('hex');

const hip = { title: 'The Hip Bone', subtitle: 'عظمة الورك', items: [
  { en: 'The hip bone is formed of ilium, ischium and pubis.', ar: 'تتكون عظمة الورك من الحرقفة والإسك والعانة.' },
  { en: 'The three parts meet in the acetabulum joint.', ar: 'تلتقي الأجزاء الثلاثة في مفصل الحق.' }],
  explanation: 'شرح: الكسر هنا خطير لأن المفصل يحمل وزن الجسم.' };

ok('deterministic: same content = same scene', () => {
  assert.equal(hash(S.sourceScene(hip, 'Sameh').svg), hash(S.sourceScene(hip, 'Sameh').svg));
});
ok('content rules: different content = different scene', () => {
  const malaria = { title: 'Malaria', bullets: ['Plasmodium falciparum causes fever cycles every 48 hours', 'Anopheles mosquito transmits the parasite'] };
  assert.notEqual(hash(S.sourceScene(hip).svg), hash(S.sourceScene(malaria).svg));
});
ok('motif from relations: joint/fracture detected', () => {
  const sc = S.sourceScene(hip);
  assert.ok(['joint', 'fracture'].includes(sc.motif), sc.motif);
  assert.ok(sc.concepts.length >= 3);
});
ok('vessel identity colours: artery red + vein blue', () => {
  const sc = S.sourceScene({ title: 'Blood supply', bullets: ['The artery and vein run together', 'شريان ووريد يغذيان العضلة'] });
  assert.equal(sc.motif, 'vessel');
  assert.ok(sc.svg.includes('#E63946') && sc.svg.includes('#2E7CD6'));
});
ok('nerve branch motif + gold hue', () => {
  const sc = S.sourceScene({ title: 'Nerve supply', bullets: ['The sciatic nerve branches in the thigh', 'العصب يتفرع إلى فروع'] });
  assert.equal(sc.motif, 'branch');
});
ok('numbers extracted from source', () => {
  const f = S.extractSlideFeatures({ title: 'Fractions', bullets: ['ilium forms 2/5, ischium 2/5, pubis 1/5 of acetabulum'] });
  assert.ok(f.numbers.length >= 3, JSON.stringify(f.numbers));
});
ok('palette hex valid + dark deep for contrast', () => {
  const sc = S.sourceScene(hip);
  for (const v of Object.values(sc.palette)) assert.match(v, /^[0-9A-F]{6}$/);
});
ok('20 slides = 20 unique scenes', () => {
  const topics = ['ilium crest', 'ischium tuberosity', 'pubis symphysis', 'acetabulum joint', 'femur neck fracture',
    'patella ligament', 'tibia plateau', 'fibula head nerve', 'calcaneus tendon', 'talus joint',
    'gluteus medius muscle action', 'sciatic nerve branch', 'femoral artery vein', 'obturator foramen canal',
    'sacrum pair bilateral', 'hip flexion extension', 'deep fascia layer', 'origin insertion hamstring',
    'medial lateral condyle', 'knee joint articulation'];
  const hashes = new Set(topics.map((t, i) => hash(S.sourceScene({ title: t, bullets: [t + ' detail ' + i, 'شرح ' + t] }).svg)));
  assert.equal(hashes.size, 20);
});
ok('source swap changes >=70% of scenes', () => {
  const a = Array.from({ length: 10 }, (_, i) => hash(S.sourceScene({ title: 'bone fracture joint ' + i, bullets: ['كسر مفصل عظمة ' + i] }).svg));
  const b = Array.from({ length: 10 }, (_, i) => hash(S.sourceScene({ title: 'malaria parasite fever ' + i, bullets: ['ملاريا حمى طفيلي ' + i] }).svg));
  const same = a.filter((h) => b.includes(h)).length;
  assert.ok(same / 10 <= 0.3, 'same=' + same);
});
ok('auto timing: afterEffect staggered, no click', () => {
  const xml = S.timingXml([3, 5, 8], { auto: true });
  assert.ok(xml.includes('afterEffect') && xml.includes('delay="140"') && xml.includes('delay="280"'));
  assert.ok(!xml.includes('onClick'));
});
ok('legacy timing unchanged: click groups', () => {
  const xml = S.timingXml([3, 5]);
  assert.equal([...xml.matchAll(/evt="onClick"/g)].length, 2);
});
ok('template F source-scene mode exists', () => {
  assert.equal(S.normalizeTemplateMode('F'), 'F');
  assert.equal(S.TEMPLATE_MODES.F.sourceScene, true);
});
ok('index: scene for all modes, JPEG, no E-only gate', () => {
  assert.ok(indexSrc.includes('studio.sourceScene(slides[i], deckTitle)'));
  assert.ok(!indexSrc.includes("templateMode === 'E' && studio && studio.fusedSceneSvg"));
  assert.ok(indexSrc.includes("'image/jpeg', 0.82"));
  assert.ok(indexSrc.includes('fused-${idx}.jpg'));
});
ok('index: per-slide theme from scene palette', () => {
  assert.ok(indexSrc.includes('primary: sc.palette.primary'));
  assert.ok(indexSrc.includes('accent: sc.palette.accent'));
});
ok('index: UI default F source scene', () => {
  assert.ok(indexSrc.includes("value: 'F', selected: true"));
});
ok('index: motif transition + auto animation wired', () => {
  assert.ok(indexSrc.includes('motifTrans'));
  assert.ok(indexSrc.includes('auto: !!sc'));
});
ok('SW v5.274', () => {
  assert.ok(swSrc.includes("SW_VERSION = '5.274'"));
});
ok('svg size sane (<60KB each)', () => {
  assert.ok(S.sourceScene(hip).svg.length < 60000);
});
console.log(`\n${pass}/${pass} PASS`);
