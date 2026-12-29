// Fariss 2026-12-29: «افحصه طبقة طبقة ما عايز أي شيء ناقص» + clear
// hide/isolate/dim buttons at the top of the part card.
import fs from 'node:fs';
import crypto from 'node:crypto';
const root = new URL('..', import.meta.url).pathname;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const names = JSON.parse(fs.readFileSync(root + 'anatomy/names.json', 'utf8'));
const man = JSON.parse(fs.readFileSync(root + 'anatomy/manifest.json', 'utf8'));
const cov = JSON.parse(fs.readFileSync(root + 'anatomy/coverage.json', 'utf8'));
const seen = new Map(); const lodSets = {}, fullSets = {};
for (const p of man.packs) {
  const d = fs.readFileSync(root + 'anatomy/' + p.file);
  ok(crypto.createHash('sha256').update(d).digest('hex') === p.sha256, p.pack + ' sha');
  ok(d.length === p.bytes, p.pack + ' bytes');
  const ln = d.readUInt32LE(12); const js = JSON.parse(d.subarray(20, 20 + ln).toString());
  let tris = 0, empty = 0;
  for (const m of js.meshes) for (const pr of m.primitives) {
    const ic = pr.indices != null ? js.accessors[pr.indices].count : js.accessors[pr.attributes.POSITION].count;
    tris += Math.floor(ic / 3); if (ic < 3) empty++;
  }
  ok(tris === p.tris, p.pack + ' tris manifest=' + p.tris + ' actual=' + tris);
  ok(empty === 0, p.pack + ' no empty primitives');
  const ids = [];
  const walk = (i, chain) => { const n = js.nodes[i]; const ch = chain.concat(n.name);
    if (n.mesh != null) { const cand = ch.filter(Boolean); ids.push(cand[cand.length - 1] || ''); }
    (n.children || []).forEach(c => walk(c, ch)); };
  js.scenes[js.scene || 0].nodes.forEach(i => walk(i, []));
  ok(ids.length === p.elements, p.pack + ' elements');
  ok(ids.every(id => names[id] && names[id].ar && names[id].en), p.pack + ' every element named ar+en');
  const key = p.pack.replace(/-lod1$/, '');
  if (p.pack.endsWith('lod1')) lodSets[key] = new Set(ids);
  else { fullSets[key] = new Set(ids); ids.forEach(id => seen.set(id, (seen.get(id) || 0) + 1)); }
}
ok(seen.size === 3398, '3398 unique elements, got ' + seen.size);
ok([...seen.values()].every(v => v === 1), 'no element duplicated across packs');
ok(Object.keys(names).every(id => seen.has(id)), 'no orphan names');
for (const k of Object.keys(fullSets))
  ok(lodSets[k] && lodSets[k].size === fullSets[k].size && [...fullSets[k]].every(id => lodSets[k].has(id)), k + ' LOD1 same elements as full');
ok(cov.elements === 3398 && /Z-Anatomy/.test(cov.model_en), 'coverage.json current Z-Anatomy 3398');
const vt = fs.readFileSync(root + 'apex-vt.js', 'utf8');
for (const label of ['🙈 إخفاء هذا الجزء', '👁 إظهار هذا الجزء', '🎯 عزل هذا الجزء', '🎯 إنهاء العزل', '🌫 تعتيم الباقي', '👁 إظهار الكل'])
  ok(vt.includes(label), 'card button: ' + label);
ok(vt.indexOf('🙈 إخفاء هذا الجزء') < vt.indexOf('أجزاء العظمة ملوّنة'), 'hide/isolate row near top of card');
ok(!vt.includes("L('إخفاء', 'Hide')"), 'no duplicate buried hide button');
ok(vt.includes('Z-Anatomy CC BY-SA 4.0'), 'card source label Z-Anatomy');
console.log(`anatomy-layer-audit: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
