// ideas batch3 (21/22/24/25/27/28/29/30/32/33/35/37/39) vectors
// run: node tests/ideas-batch3-v10.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const b = require('../apex-ideas-batch3.js');

// 21 tokens + gap audit
assert.strictEqual(b.TOKENS['--apex-touch'], '44px');
const audit = b.gapAudit([{top:0,bottom:100},{top:108,bottom:200},{top:260,bottom:300}], 16);
assert.deepStrictEqual(audit.gaps, [8, 60]);
assert.strictEqual(audit.bad.length, 1);
assert.strictEqual(b.gapAudit([], 16).max, 0);

// 22 nav groups
assert.strictEqual(b.navGroupFor('المكتبة').en, 'Main');
assert.strictEqual(b.navGroupFor('التشريح').en, 'Learn');
assert.strictEqual(b.navGroupFor('الإعدادات').en, 'Account');
assert.strictEqual(b.navGroupFor('غير معروف'), null);

// 24 course summary, subjectId optional
const data = {
  decks: [{id:'d1', subjectId:'msk'}, {id:'d2'}],
  cards: [{deckId:'d1', due:0}, {deckId:'d2', due:0}, {subjectId:'msk', due:9999999999999}, {deckId:'d1', due:0, state:'suspended'}],
  questions: [{subjectId:'msk'}, {}], exams: [{subjectId:'msk'}],
  tasks: [{subjectId:'msk', done:false}, {done:false}, {subjectId:'msk', done:true}],
};
const all = b.courseSummary(data, null, 1000);
assert.strictEqual(all.dueCards, 2); assert.strictEqual(all.questions, 2);
assert.strictEqual(all.openTasks, 2);
const msk = b.courseSummary(data, 'msk', 1000);
assert.strictEqual(msk.dueCards, 1); assert.strictEqual(msk.questions, 1);
assert.strictEqual(msk.exams, 1); assert.strictEqual(msk.openTasks, 1); assert.strictEqual(msk.decks, 1);

// 25 classification
assert.strictEqual(b.classifyStructure('Biceps brachii', 'muscular').key, 'muscle');
assert.strictEqual(b.classifyStructure('Radial nerve', '').key, 'nerve');
assert.strictEqual(b.classifyStructure('Humerus', 'skeleton').key, 'bone');
assert.strictEqual(b.classifyStructure('Cephalic vein', '').key, 'vein');
assert.strictEqual(b.classifyStructure('Xyz', '').key, 'other');
assert.ok(b.CLASSES.every(c => c.color && c.ar && c.en));

// 27 due summary
assert.deepStrictEqual(b.dueSummary([{due:0},{due:5000},{due:0,state:'suspended'}], 1000),
  {due:1, total:3, nextDue:5000});

// 28 timeline start-end + now marker
const tl = b.timelineToday([
  {title:'B', date:'2027-01-02', start:'10:00', end:'11:00'},
  {title:'A', date:'2027-01-02', start:'08:00', end:'09:30', done:true},
  {title:'X', date:'2027-01-03', start:'08:00', end:'09:00'},
  {title:'no-time', date:'2027-01-02'},
], '2027-01-02', 630);
assert.strictEqual(tl.items.length, 2);
assert.strictEqual(tl.items[0].title, 'A'); assert.strictEqual(tl.items[1].now, true);
assert.ok(tl.nowPct > 0 && tl.nowPct < 100);
assert.strictEqual(b.timelineToday([], '2027-01-02', 600).nowPct, null);

// 29 strips from existing fields
const docs = [
  {id:'1', name:'old', created:100, lastOpened:900, progress:0.4},
  {id:'2', name:'new', created:800, lastOpened:0, progress:0},
  {id:'3', name:'done', created:700, lastOpened:950, progress:1},
];
const strips = b.libraryStrips(docs);
assert.strictEqual(strips.fresh[0].id, '2');
assert.strictEqual(strips.continueReading[0].id, '1');

// 30 last files + offline flags (no download implied)
assert.strictEqual(b.lastFiles(docs, 3)[0].id, '3');
const off = b.offlineStatus({ocr:true, translation:false, anatomy:true});
assert.deepStrictEqual(off.map(s=>s.ready), [true,false,true]);

// 32/33 sheet preview + pack source statement, user sheet only
const doc = {id:'doc1', name:'Upper Limb Sheet', subjectId:'msk',
  highlights:[{text:'Biceps brachii flexes the elbow and supinates the forearm.', page:3},
              {text:'Radial nerve injury causes wrist drop.', page:5}]};
const cards = b.sheetPreviewCards(doc);
assert.strictEqual(cards.length, 2);
assert.ok(cards[0].back.includes('صفحة 3'));
const pack = b.buildPack(doc);
assert.strictEqual(pack.ready, true); assert.strictEqual(pack.subjectId, 'msk');
assert.ok(pack.source.includes('شيت المستخدم') && pack.source.includes('لا زرع تلقائي'));
assert.strictEqual(b.buildPack({id:'x', name:'empty'}).ready, false);
// dedupe prevents repeats
assert.strictEqual(b.dedupeCards(cards.map(c=>({fields:{front:c.front}})), cards).length, 0);
assert.strictEqual(b.dedupeCards([{aib3Key:cards[0].aib3Key}], cards).length, 1);

// 35 forgotten points
const missed = b.forgottenPoints('biceps flexes elbow supinates forearm',
  ['Biceps brachii flexes the elbow and supinates the forearm.', 'Radial nerve injury causes wrist drop.']);
assert.strictEqual(missed.length, 1); assert.ok(missed[0].includes('Radial'));

// 37 case template + status tag
const cc = b.caseCard({ageSex:'30M', complaint:'wrist drop', history:'humeral fracture',
  exam:'cannot extend wrist', investigations:'X-ray', diagnosis:'radial nerve palsy', status:'يحتاج إعادة'});
assert.strictEqual(cc.valid, true); assert.ok(cc.tags.includes('status:يحتاج إعادة'));
assert.ok(cc.front.includes('wrist drop') && cc.back.includes('radial nerve palsy'));
assert.strictEqual(b.caseCard({complaint:'x'}).valid, false);
assert.strictEqual(b.caseCard({complaint:'x', diagnosis:'y', status:'bogus'}).status, 'جديد');

// 39 unified draft + provider choice (last chosen)
const draft = b.makeCardDraft({kind:'note', title:'ملاحظة', text:'نص مهم للمراجعة', subjectId:'msk'});
assert.strictEqual(draft.valid, true); assert.ok(draft.aib3Key.startsWith('from:note:'));
assert.strictEqual(b.makeCardDraft({kind:'file', title:'f', text:''}).valid, false);
assert.strictEqual(b.providerChoicePure({'cards-questions':'muse'}, 'gemini'), 'muse');
assert.strictEqual(b.providerChoicePure({}, 'muse'), 'muse');
assert.strictEqual(b.providerChoicePure({}, null), 'gemini');

// source guards: in-flow only, no floating, no auto-download/seed, no Sameh content
const src = readFileSync(new URL('../apex-ideas-batch3.js', import.meta.url), 'utf8');
assert.ok(!/position:\s*fixed/.test(src), 'no fixed floating element');
assert.ok(!/سامح|Sameh/i.test(src), 'no Sameh content in batch3');
assert.ok(src.includes('apex_ocr_pack_done_v1') && src.includes('apex_bergamot_enar_done_v1'));
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.ok(idx.includes('apex-ideas-batch3.js'), 'batch3 wired in index');
const gen = readFileSync(new URL('../scripts/gen-precache.mjs', import.meta.url), 'utf8');
assert.ok(gen.includes('apex-ideas-batch3.js'), 'batch3 in precache generator');

console.log('BATCH3 UNIT ALL PASS');
