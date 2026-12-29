// v10 Fariss 2026-12-28: action button never appeared; muscles deformed
// with many missing triangles; complete muscles, rebuild from licensed
// source, no patching. Guards: (1) quality tier mapping crash,
// (2) Origin/Insertion/Action + play button at card TOP, no duplicate,
// (3) muscle GLBs carry NORMAL and near-raw triangle counts.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const vt = readFileSync(root + 'apex-vt.js', 'utf8');
const desc = readFileSync(root + 'apex-anatomy-describe.js', 'utf8');
let pass = 0; const t = (name, fn) => { fn(); pass++; console.log('ok', name); };

t('quality tier maps to a QUALITY key (no labels-of-undefined crash)', () => {
  assert(vt.includes("resolveProfile('auto').qualityKey"), 'qualityKey used');
  assert(!vt.includes("resolveProfile('auto').tier"), 'tier not used as quality');
  assert(vt.includes("if (!QUALITY[quality]) quality = 'med'"), 'guard present');
});
t('OI + play button at card top, describe duplicate suppressed', () => {
  const cardAt = vt.indexOf('function showStudioCard'); const seg = vt.slice(cardAt, cardAt + 30000);
  const titleAt = seg.indexOf("dispName(p)");
  const oiAt = seg.indexOf("'data-oi': oi.k");
  const explainAt = seg.indexOf('an-explain');
  assert(titleAt > 0 && oiAt > titleAt && vt.includes('ta.after(ob)'), 'OI box repositioned right after title at runtime');
  assert(vt.includes('hideOI: true'), 'describe mount hides duplicate OI');
  assert(desc.includes('!opts.hideOI'), 'describe honours hideOI');
  assert(vt.includes('افتحها في الحركة المتناسقة') && !vt.includes('شغّل الفعل'), 'identity link, no atlas play (closed 2026-12-30)');
});
t('no derived abdomen patch sheets', () => {
  assert(!vt.includes('(derived) · العضلة المستقيمة'), 'no rectus sheet');
  assert(vt.includes('ABSENT from BodyParts3D'), 'absence declared in code');
});
t('muscle GLBs: NORMAL present, near-raw triangles', () => {
  let total = 0;
  for (const pack of ['muscles-head', 'muscles-arm', 'muscles-leg', 'muscles-trunk']) {
    for (const lod of ['', '-lod1']) {
      const f = `${root}anatomy/${pack}${lod}.glb`;
      assert(existsSync(f), f);
      const d = readFileSync(f);
      const ln = d.readUInt32LE(12);
      const j = JSON.parse(d.subarray(20, 20 + ln).toString());
      let tris = 0, prims = 0, withNormal = 0;
      for (const m of j.meshes) for (const p of m.primitives) {
        prims++; if (p.attributes.NORMAL != null) withNormal++;
        tris += j.accessors[p.indices].count / 3;
      }
      assert.strictEqual(withNormal, prims, `${pack}${lod} every primitive has NORMAL`);
      if (!lod) total += tris;
      console.log(pack + lod, 'tris', tris, 'prims', prims);
    }
  }
  // raw source = 1,912,606 tris; old destructive build was 446,461.
  assert(total > 900000, 'LOD0 near-raw total, got ' + total);
});
console.log('PASS', pass);
