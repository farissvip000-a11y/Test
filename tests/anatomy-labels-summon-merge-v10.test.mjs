/* Parallel-audit merge: one naming function, one systems table,
   one summon gate. Node only; device unverified. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const m = require('../apex-identity-search.js');
let n = 0; const ok = (c, msg) => { assert.ok(c, msg); n++; console.log('PASS', msg); };

const pec = m.nameFor('(Sternocostal head of pectoralis major muscle)',
  'رأس العضلة الصدرية الكبيرة القصي — يمين', 'right');
ok(pec.pill === 'Pectoralis major', 'pill = short main only: ' + pec.pill);
ok(pec.card === 'Pectoralis major — Sternocostal head · يمين Right', 'card = Main — Part · Side: ' + pec.card);
ok(!pec.arMissing && /الصدرية/.test(pec.arMain), 'Arabic main present: ' + pec.arMain);

const idx = JSON.parse(readFileSync(new URL('../apex-anatomy-overlay-index.json', import.meta.url)));
const missing = idx.items.filter((x) => m.nameFor(x[1], x[2], x[3]).arMissing);
ok(missing.length === 569, '569 entries announce missing Arabic (got ' + missing.length + ')');
ok(m.nameFor(missing[0][1], missing[0][2], missing[0][3]).arNote.includes('لا يوجد اسم عربي موثّق'),
  'absence announced, not faked');

ok(m.SYSTEMS.length === 13 && m.systemName('muscles').ar === 'العضلات', 'one systems table (13)');
const overlay = readFileSync(new URL('../apex-anatomy-overlay.js', import.meta.url), 'utf8');
ok(!overlay.includes('var SYS_LABELS'), 'overlay has no second systems table');
ok(overlay.includes('showSummonGate'), 'overlay single summon gate present');
ok(!/saved\.fjs\.length\) \{\s*if \(saved\.samehId\)/.test(overlay), 'saved restore not automatic');

ok(m.summonGateDecision({ item: {} }, {}).action === 'confirm', 'no explicit intent -> confirm');
ok(m.summonGateDecision({ item: {}, ambiguous: true, options: [{}] }, { explicit: true }).action === 'options',
  'ambiguous -> options even when explicit');
ok(m.summonGateDecision({ item: {} }, { explicit: true }).action === 'summon', 'explicit+clear -> summon');
ok(m.summonGateDecision(null, { explicit: true }).action === 'absent', 'absent -> absent');
console.log('PASS labels-summon-merge', n + '/' + n);
