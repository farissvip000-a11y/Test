import fs from 'node:fs'; import assert from 'node:assert'; import crypto from 'node:crypto';
const root = new URL('..', import.meta.url).pathname;
const index = fs.readFileSync(root + 'index.html', 'utf8');
const data = JSON.parse(fs.readFileSync(root + 'anatomy/lower-limb.json', 'utf8'));
const names = JSON.parse(fs.readFileSync(root + 'anatomy/names.json', 'utf8'));
const man = JSON.parse(fs.readFileSync(root + 'anatomy/manifest.json', 'utf8'));
const audit = JSON.parse(fs.readFileSync(root + 'anatomy/lower-audit.json', 'utf8'));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
// exact pack exists, licensed, hashed
for (const f of ['lower-exact.glb', 'lower-exact-lod1.glb']) {
  const buf = fs.readFileSync(root + 'anatomy/' + f);
  ok(buf.subarray(0, 4).toString() === 'glTF', f + ' glb magic');
  const row = man.packs.find(p => p.file === f);
  ok(row && row.bytes === buf.length && row.sha256 === crypto.createHash('sha256').update(buf).digest('hex'), f + ' manifest hash');
  ok(row.license === 'CC BY-SA 4.0', f + ' sharealike declared');
}
const za = Object.keys(names).filter(k => /^ZA\d+$/.test(k));
ok(za.length === 176, '176 ZA elements: ' + za.length);
ok(za.every(k => names[k].pack === 'lower-exact' && names[k].system === 'lower-exact' && names[k].ar && names[k].en), 'ZA names complete');
// proxy collapse: 59 -> 4 links, absent 4 -> 1 lesson, honest remainder
ok(data.stats.proxyLinks === 4 && data.stats.absent === 1 && data.stats.actual === 138, 'stats ' + JSON.stringify(data.stats));
ok(data.lessons.filter(l => l.modelStatus === 'proxy').map(l => l.id).join(',') === '2.1,11.4,16.4', 'honest proxy lessons');
ok(data.lessons.find(l => l.id === '16.18').modelStatus === 'absent', 'dermatomes absent declared');
// exact nerves/ligaments/menisci/nodes now actual
for (const [id, en] of [['16.9','sciatic nerve'],['16.5','femoral nerve'],['17.9','anterior cruciate ligament'],['17.8','medial meniscus'],['15.2','deep popliteal nodes'],['2.2','fascia lata'],['11.3','flexor retinaculum of ankle'],['12.2','plantar aponeurosis']]) {
  const l = data.lessons.find(x => x.id === id);
  ok(l.structures3d.some(s => s.en === en && s.status === 'actual' && /^ZA/.test(s.elementId)), id + ' exact ' + en);
}
// audit lesson-by-lesson
ok(audit.lessons.length === 142 && audit.summary.proxyLinks === 4, 'audit 142 lessons');
ok(audit.verbatim.sourcePdfPages === 139 && audit.verbatim.pagesWithoutTextLayer.join(',') === '1,139', 'verbatim fidelity measured');
// split screen reference+anatomy
ok(index.includes('an-split-panel') && index.includes('المرجع والتشريح في شاشة واحدة'), 'split screen UI');
ok(index.includes('ensurePackLayer'), 'cross-pack layer keeps sheet');
ok(index.includes("classList.contains('an-split-panel')"), 'highlight keeps sheet open');
ok(index.includes('data-fidelity'), 'fidelity measure displayed');
ok(index.includes("'lower-exact': ['lower-exact', 'lower-exact']"), 'pack target wired');
ok(index.includes('Z-Anatomy, CC BY-SA 4.0'), 'attribution in UI');
console.log(`lower-exact-v5221 ${n}/${n}`);
