// Stage .51 — merge stabilization: 20 atlas muscles -> HBD by
// canonical id (10+ multi-action), right/left side carried, return
// restores atlas state, zero identity swaps, zero old motion engine,
// unsupported muscle gets an honest message.
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const data = JSON.parse(readFileSync(root + 'anatomy/hbd/muscle-movements.json', 'utf8'));
const hbd = readFileSync(root + 'apex-hbd-motion.js', 'utf8');
const index = readFileSync(root + 'index.html', 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };

const norm = t => String(t || '').toLowerCase().replace(/\((right|left)\)/g, '')
  .replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
const sideOf = t => { const m = String(t).match(/\((right|left)\)/i); return m ? m[1].toLowerCase() : null; };
function resolve(name) {
  const ident = data.identity[norm(name)];
  if (!ident) return null;
  return { id: ident.id, core: ident.core, rel: ident.rel, side: sideOf(name),
    moves: ident.core.flatMap(c => data.muscles[c] || []) };
}
// 20 atlas muscles: 12 multi-action exact, 4 alias/split, 4 sided
const CASES = [
  'Biceps brachii', 'Latissimus dorsi', 'Serratus anterior', 'Supraspinatus',
  'Infraspinatus', 'Subscapularis', 'Brachialis', 'Brachioradialis',
  'Sternocleidomastoid', 'Levator scapulae', 'Rhomboid major', 'Coracobrachialis',
  'Deltoid', 'Trapezius', 'Pectoralis major', 'Triceps brachii',
  'Biceps brachii (right)', 'Biceps brachii (left)',
  'Deltoid (right)', 'Latissimus dorsi (left)',
];
ok(CASES.length === 20, '20 cases');
let multi = 0; const ids = new Set();
for (const name of CASES) {
  const r = resolve(name);
  ok(!!r, name + ' resolves');
  if (!r) continue;
  ok(/^muscle:[a-z0-9-]+$/.test(r.id), name + ' canonical id ' + r.id);
  ok(r.core.every(c => data.muscles[c] || data.noMovement.includes(c)),
    name + ' core targets exist');
  if (r.moves.length > 1) multi++;
  const key = r.id + '|' + (r.side || '');
  ok(!ids.has(key) || name.includes('('), name + ' no identity swap');
  ids.add(key);
}
ok(multi >= 10, 'at least 10 multi-action, got ' + multi);
ok(resolve('Biceps brachii (right)').side === 'right', 'right side carried');
ok(resolve('Biceps brachii (left)').side === 'left', 'left side carried');
ok(resolve('Biceps brachii (right)').id === resolve('Biceps brachii (left)').id,
  'same muscle same id both sides');
ok(resolve('Nonexistent muscle xyz') === null, 'unsupported resolves null');
ok(hbd.includes('غير موجودة في استوديو الحركة'), 'honest unsupported message');
ok(!hbd.includes('غير مطابقة بالاسم'), 'no vague unmatched wording');
ok(hbd.includes('snapshotAtlas') && hbd.includes('restoreAtlas'),
  'atlas state snapshot/restore wired');
ok(hbd.includes('data-hbd-canonical-id'), 'canonical id exposed in UI');
ok(!/apex-(joint-motion|motion-engine|bone-motion)\.js/.test(index),
  'zero old motion engine loaded');
const allIds = Object.values(data.identity).map(v => v.id);
ok(new Set(allIds).size === allIds.length, 'identity ids unique: ' + allIds.length);
console.log(`stage51 ${pass}/${pass + fail} multi=${multi} identities=${allIds.length}`);
process.exit(fail ? 1 : 0);
