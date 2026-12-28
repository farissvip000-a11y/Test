// v10 Fariss: single-part hide/isolate/dim + hidden list/restore +
// finer derived muscle peeling (declared order, counter, restore).
// Pure logic only — synthetic fixtures, no invented anatomy claims.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'apex-anatomy-part-tools.js'), 'utf8');
const T = createRequire(import.meta.url)(join(root, 'apex-anatomy-part-tools.js'));
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log('PASS', m); };

// Purity / weak-phone / honesty guards.
ok(!/\bdocument\b|\bfetch\b|setInterval|setTimeout|localStorage/.test(src), 'pure: no DOM/network/timers/storage');
ok(src.includes('BodyParts3D') && src.includes('مشتق تقريبي'), 'source + derived order declared');
ok(T.DEPTH_NOTE_AR.includes('ليس تصنيفًا كتابيًا'), 'honest depth limit declared');
ok(T.LABELS.hide === 'إخفاء' && T.LABELS.peel.includes('قشّر'), 'Arabic labels');

const part = (name, en, layer, c, half = 0.1) => ({
  name, en, ar: 'ع-' + name, layer, visible: true,
  center: c, radius: half,
  bbox: { a: [c[0] - half, c[1] - half, c[2] - half], b: [c[0] + half, c[1] + half, c[2] + half] },
});
function fixture() {
  return [
    part('bone1', 'femur', 'skeleton', [0, 0, 0], 0.2),
    part('bone2', 'tibia', 'skeleton', [0, -2, 0], 0.2),
    part('m-surface', 'surface muscle', 'muscles', [1.0, 0, 0]),
    part('m-mid', 'mid muscle', 'muscles', [0.6, 0, 0]),
    part('m-deep', 'deep muscle', 'muscles', [0.25, 0, 0]),
    part('m-low', 'low muscle', 'muscles', [0.9, -2, 0]),
    part('tendon1', 'calcaneal tendon', 'muscles', [1.4, 0, 0]),
    { name: 'm-nogeo', en: 'no geometry muscle', ar: '', layer: 'muscles', visible: true },
    part('nerve1', 'some nerve', 'nervous', [0.4, 0, 0.4]),
  ];
}

// Hide / show / toggle / unknown / duplicate-name group.
{
  const parts = fixture();
  parts.push(part('m-mid', 'mid muscle', 'muscles', [0.6, 0.3, 0])); // same structure, 2nd mesh
  const t = T.create(parts, { system: 'muscles' });
  ok(t.hide('m-mid').ok && parts.filter(p => p.name === 'm-mid').every(p => !p.visible), 'hide hides whole name group');
  ok(!t.hide('m-mid').ok, 'double hide honest no-op');
  ok(!t.hide('invented-structure').ok && t.counts().hidden === 1, 'unknown name: no-op, nothing invented');
  ok(t.isHidden(3) && t.toggleHide('m-mid').ok && parts[3].visible, 'toggle by index shows again');
  ok(t.hide(parts[2]).ok && t.show('m-surface').ok, 'resolve by part object');
  ok(/أُخفي|أُظهر/.test(t.hide('nerve1').messageAr), 'Arabic result messages');
}

// Isolate restores exact prior state (prior hidden + peel survive).
{
  const parts = fixture(); const t = T.create(parts, { system: 'muscles' });
  t.hide('nerve1'); t.peelOne();
  const peeledName = t.hiddenList().find(h => h.reason === 'peel').name;
  ok(t.isolate('m-deep').ok && parts.filter(p => p.visible).length === 1, 'isolate: only target visible');
  ok(t.isolate('m-mid').ok && parts.find(p => p.name === 'm-mid').visible, 'switch isolate target');
  ok(t.exitIsolate().ok, 'exit isolate');
  ok(!parts.find(p => p.name === 'nerve1').visible, 'prior hidden preserved after isolate');
  ok(!parts.find(p => p.name === peeledName).visible && t.peelStatus().peeled === 1, 'prior peel preserved after isolate');
  ok(parts.find(p => p.name === 'm-deep').visible, 'others restored after isolate');
  ok(!t.exitIsolate().ok, 'exit without isolate honest no-op');
}

// Dim single / dim others / level clamp.
{
  const parts = fixture(); const t = T.create(parts);
  ok(t.dim('m-mid').ok && parts[3].dim && parts[3].dimOpacity === 0.25, 'dim single part');
  ok(t.dimOthers('m-surface').ok && !parts[2].dim && parts[3].dim && parts[0].dim, 'dim others keeps target solid');
  ok(t.setDimLevel(5) === 0.9 && parts[3].dimOpacity === 0.9, 'dim level clamped');
  ok(t.undimAll().ok && t.counts().dimmed === 0 && !parts[3].dim, 'undim all');
  ok(!t.dim('nope').ok, 'dim unknown no-op');
}

// Hidden list: reasons, single restore syncs peel, scoped restore-all.
{
  const parts = fixture(); const t = T.create(parts, { system: 'muscles' });
  t.hide('nerve1'); t.peel({ count: 2 });
  const list = t.hiddenList();
  ok(list.length === 3 && list[0].reasonAr === 'أخفيته' && list[1].reasonAr === 'تقشير', 'hidden list with Arabic reasons');
  const peelName = list[1].name;
  ok(t.restoreHidden(peelName).ok && t.peelStatus().peeled === 1, 'restore from list syncs peel counter');
  ok(t.restoreAllHidden().ok && t.counts().hidden === 1, 'restore-all default keeps peel');
  ok(t.restoreAllHidden({ includePeel: true }).ok && t.counts().hidden === 0, 'restore-all incl. peel');
}

// Depth order: surface reach beats centre, profundus later, tendon/no-geo excluded.
{
  const parts = fixture();
  // Long muscle: centre deep (0.3) but bbox surface reaches 1.2 -> superficial.
  const long = part('m-long', 'long muscle', 'muscles', [0.3, 0, 0]);
  long.bbox = { a: [-0.2, -0.1, -0.1], b: [1.2, 0.1, 0.1] };
  parts.push(long);
  const d = T.depthOrder(parts);
  const names = d.order.map(r => r.name);
  ok(names[0] === 'm-long', 'bbox surface reach outranks centre distance');
  ok(names.indexOf('m-surface') < names.indexOf('m-mid') && names.indexOf('m-mid') < names.indexOf('m-deep'), 'radial order superficial->deep');
  ok(!names.includes('tendon1') && d.skipped.includes('m-nogeo'), 'tendon excluded, no-geometry skipped+reported');
  ok(d.axisFrom === 'bones' && d.bands >= 1, 'local axis from bones per height band');
  const p2 = [part('b', 'bone', 'skeleton', [0, 0, 0]), part('b2', 'bone2', 'skeleton', [0, 1, 0]),
    part('s', 'flexor digitorum superficialis', 'muscles', [0.5, 0, 0]),
    part('d', 'flexor digitorum profundus', 'muscles', [0.55, 0, 0])];
  const n2 = T.depthOrder(p2).order.map(r => r.name);
  ok(n2[0] === 's' && n2[1] === 'd', 'superficialis/profundus source-name hint');
}

// Peel: preview, finer step, keep selected, counter, restore layers, peelTo.
{
  const parts = fixture(); const t = T.create(parts, { system: 'muscles' });
  const prev = t.peelPreview({ count: 1 });
  ok(prev.next[0].name === 'm-surface' && prev.remaining === 4 && prev.skipped.includes('m-nogeo'), 'peel preview + skipped reported');
  ok(t.peel({ keep: ['m-surface'] }).ok && parts[2].visible, 'peel keeps studied muscle');
  ok(t.peelStatus().peeled === 1 && /طبقة/.test(t.peelStatus().textAr), 'peel counter Arabic');
  t.peelOne(); ok(t.peelStatus().layers === 2, 'peelOne adds finer layer');
  ok(t.unpeel().ok && t.peelStatus().layers === 1, 'unpeel last layer');
  ok(t.unpeelAll().ok && t.peelStatus().peeled === 0 && parts.every(p => p.name === 'm-nogeo' || p.visible), 'unpeel all restores');
  ok(!t.unpeel().ok, 'unpeel empty honest no-op');
  ok(t.peelTo(0.5).ok && t.peelStatus().peeled === 2, 'peelTo 50% depth slider');
  ok(t.peelTo(0.25).ok && t.peelStatus().peeled === 1, 'peelTo shallower restores');
  ok(t.peelTo(0).ok && t.peelStatus().peeled === 0, 'peelTo 0 clears');
  const all = T.create(fixture(), { system: 'muscles' });
  let guard = 0; while (all.peel({ fraction: 0.08 }).ok && guard++ < 20) {}
  ok(all.peelStatus().remainingMuscles === 0 && guard <= 6, 'repeated fine peel exhausts honestly');
}

// Undo / reset only touches tracked state.
{
  const parts = fixture(); parts[8].visible = false; // hidden outside tools
  const t = T.create(parts);
  t.hide('m-mid'); t.dim('m-deep');
  ok(t.undo().ok && t.counts().dimmed === 0 && t.counts().hidden === 1, 'undo last action only');
  ok(t.reset().ok && parts[3].visible && !parts[8].visible, 'reset restores tracked, leaves external state');
}

// Snapshot round-trip + sanitization (unknown dropped, never invented).
{
  const a = T.create(fixture(), { system: 'muscles' });
  a.hide('nerve1'); a.dim('m-mid'); a.peelOne();
  const snap = a.snapshot();
  snap.hidden.push({ name: 'ghost-structure', reason: 'user' });
  snap.dimmed.push('also-ghost');
  const parts2 = fixture(); const b = T.create(parts2, { system: 'muscles' });
  const r = b.restoreSnapshot(snap);
  ok(r.ok && r.dropped.length === 2 && b.counts().hidden === 2 && b.counts().dimmed === 1, 'snapshot sanitized, ghosts dropped+reported');
  ok(b.peelStatus().peeled === 1, 'snapshot restores peel layers');
  ok(!b.restoreSnapshot(null).ok && !b.restoreSnapshot([1]).ok, 'bad snapshot honest no-op');
}

// Refresh across systems: other-system peel dormant, same-system ghosts dropped.
{
  const t = T.create(fixture(), { system: 'muscles' });
  t.peelOne(); t.hide('nerve1');
  const r = t.refresh([part('bone1', 'femur', 'skeleton', [0, 0, 0])], 'skeleton');
  ok(!r.dropped.length && t.hiddenList().some(h => h.name === 'nerve1'), 'other-system hidden kept dormant');
  ok(t.peelStatus().peeled === 0 && t.hiddenList().some(h => h.reason === 'peel'), 'other-system peel kept dormant');
  const back = fixture(); t.refresh(back, 'muscles');
  ok(t.peelStatus().peeled === 1 && !back.find(p => p.name === 'm-surface').visible, 'returning system reapplies peel');
  ok(!back.find(p => p.name === 'nerve1').visible, 'returning system reapplies hidden');
  const r2 = t.refresh([part('bone1', 'femur', 'skeleton', [0, 0, 0])], 'muscles');
  ok(r2.dropped.includes('nerve1'), 'same-system absent hidden dropped+reported');
}

// Summary + scale sanity on weak-phone-sized input (2400 parts).
{
  const many = [];
  for (let i = 0; i < 2400; i++)
    many.push(part('m' + i, 'muscle ' + i, i % 3 ? 'muscles' : 'skeleton', [Math.sin(i), i / 100, Math.cos(i)]));
  const t = T.create(many, { system: 'muscles' });
  const t0 = Date.now(); const r = t.peel(); const ms = Date.now() - t0;
  ok(r.ok && ms < 1000, `2400-part peel fast (${ms}ms)`);
  ok(/ظاهر/.test(t.summary().textAr), 'Arabic summary line');
}
console.log(`anatomy-part-tools-v10: ${n}/${n} PASS`);
