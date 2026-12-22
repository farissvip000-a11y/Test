// v5.305 parity + Image Occlusion: committee modules integrated.
// Pure-logic tests (Node) + static wiring asserts. Device behaviour is
// DEVICE UNVERIFIED until Fariss tests on his phone/tablet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const { ApexNotesLinks: NL, ApexAnkiParity: A, ApexOcclusion: O } = req('../apex-parity.js');
const MP = req('../mind-parity-core.js');
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const IMG = 'data:image/png;base64,' + Buffer.from('fake-png').toString('base64');

/* ---------- notes links ---------- */
test('notes: wikilinks, backlinks, ambiguous never guessed, Arabic norm', () => {
  const notes = [
    { id: 'n1', title: 'العضلة ذات الرأسين', body: '<p>ترتبط بـ[[عظم العضد]] و[[مفقودة]] #تشريح/عضلات</p>',
      tags: ['تشريح'], subjectId: 's1', documentId: 'd1', created: 1, updated: 2,
      anchors: [{ type: 'anatomy', id: 'a1', structureId: 'FJ1234' }, { type: 'page', id: 'p1', docId: 'd1', page: 12 }] },
    { id: 'n2', title: 'عظم العضد', aliases: ['Humerus'], body: '[[العضلة ذات الرأسين|Biceps]]', tags: [], updated: 3 },
    { id: 'n3', title: 'مكررة', body: '' }, { id: 'n4', title: 'مكررة', body: '[[مكررة]]' },
  ];
  const r = NL.resolveNoteLinks(notes);
  assert.ok(r.edges.some((e) => e.from === 'note:n1' && e.to === 'note:n2'));
  assert.ok(r.edges.some((e) => e.to === 'doc:d1'));
  assert.ok(r.edges.some((e) => e.to === 'anatomy:a1'));
  assert.deepEqual(r.unresolved.map((x) => x.target), ['مفقودة']);
  assert.equal(r.ambiguous.length, 1);
  assert.ok(NL.backlinks(r.edges).get('note:n1').length >= 1);
  assert.equal(NL.norm('الإِلْتِهابُ'), 'الالتهاب');
  const md = NL.noteToMarkdown(notes[0], { subjectName: 'تشريح' });
  assert.ok(md.startsWith('---') && md.includes('source_anatomy') && md.includes('[[عظم العضد]]'));
});

test('notes search: pageNotes/sheets/highlights/mind nodes (flat + tree) searchable', () => {
  const docs = [{ id: 'd1', name: 'Sameh', subjectId: 's1',
    pageNotes: [{ id: 'pn1', page: 5, text: 'التهاب الوتر', updated: 9 }],
    highlights: [{ id: 'h1', page: 6, text: 'femoral triangle' }] }];
  const items = NL.collectSearchItems({ notes: [], documents: docs,
    sheetsByDoc: { d1: [{ id: 'sh1', after: 5, text: 'ملخص الورقة', created: 1 }] },
    mindmaps: [
      { id: 'm1', title: 'خريطة', root: { id: 'x1', text: 'عضد', children: [] } },
      { id: 'm2', title: 'استوديو', nodes: { a: { id: 'a', text: 'Femur', notes: 'عظم الفخذ' } }, roots: ['a'] },
    ] });
  assert.deepEqual([...new Set(items.map((i) => i.type))].sort(),
    ['highlight', 'mindnode', 'page', 'sheet']);
  assert.equal(items.filter((i) => i.type === 'mindnode').length, 2, 'tree + flat studio maps');
  assert.equal(NL.searchItems(items, 'الالتهاب')[0].type, 'page');
  assert.equal(NL.searchItems(items, 'type:sheet ملخص')[0].type, 'sheet');
});

/* ---------- Anki parity ---------- */
test('anki search: tag:/is:due/is:leech/prop:/negation/errors', () => {
  const now = 1_700_000_000_000;
  const cards = [
    { id: 'c1', deckId: 'd1', type: 'basic', fields: { front: 'Femur' }, tags: ['anatomy::lower'], state: 'review', due: now - 1, interval: 30, lapses: 9, reps: 12 },
    { id: 'c2', deckId: 'd1', type: 'basic', fields: { front: 'Tibia' }, tags: ['anatomy'], state: 'new', due: now, interval: 0, lapses: 0, reps: 0 },
    { id: 'c3', deckId: 'd2', type: 'cloze', fields: { cloze: 'x' }, tags: [], state: 'review', due: now + 86400000, interval: 5, lapses: 0, reps: 3, suspended: 1 },
  ];
  const q = (s) => A.searchCards(cards, s, { now, deckNames: { d1: 'تشريح', d2: 'أخرى' } });
  assert.deepEqual(q('tag:anatomy').list.map((c) => c.id), ['c1', 'c2']);
  assert.deepEqual(q('is:due').list.map((c) => c.id), ['c1']);
  assert.deepEqual(q('is:leech').list.map((c) => c.id), ['c1']);
  assert.deepEqual(q('prop:ivl>=21').list.map((c) => c.id), ['c1']);
  assert.deepEqual(q('tag:anatomy -femur').list.map((c) => c.id), ['c2']);
  assert.deepEqual(q('is:bogus').errors, ['is:bogus']);
});

test('anki stats: true retention young/mature, forecast, calibration honesty', () => {
  const now = Date.now();
  const reviews = [
    { ts: now - 1000, rating: 3, prevState: 'review', prevInterval: 30 },
    { ts: now - 2000, rating: 1, prevState: 'review', prevInterval: 30 },
    { ts: now - 3000, rating: 4, prevState: 'review', prevInterval: 5 },
    { ts: now - 4000, rating: 2, prevState: 'learning', prevInterval: 0 },
  ];
  const ret = A.retentionStats(reviews, { now, days: 30 });
  assert.equal(ret.mature.rate, 0.5); assert.equal(ret.young.rate, 1);
  assert.equal(ret.buttons.again, 1);
  const fut = A.futureDue([
    { state: 'review', due: now - 86400000 }, { state: 'review', due: now + 2 * 86400000 },
    { state: 'new', due: now }, { state: 'review', due: now, suspended: 1 },
  ], { now, days: 30 });
  assert.equal(fut.overdue, 1); assert.equal(fut.newCards, 1); assert.ok(fut.total >= 2);
  const cal = A.calibrationReport(reviews, { now });
  assert.equal(cal.optimizerReady, false);
  assert.match(cal.advice, /not-enough-data/);
  const sim = A.simulateWorkload({ newPerDay: 20, desiredRetention: 0.9 });
  assert.equal(sim.estimate, true); assert.ok(sim.steadyStatePerDay > 20);
});

test('anki: sibling burying + type-in grading (Arabic-normalized)', () => {
  const cards = [
    { id: 'a', noteId: 'n1', state: 'review' }, { id: 'b', noteId: 'n1', state: 'new' },
    { id: 'c', noteId: 'n1', state: 'review', suspended: 1 }, { id: 'd', noteId: 'n2', state: 'new' },
  ];
  assert.deepEqual(A.siblingsToBury(cards, cards[0], {}), ['b']);
  assert.equal(A.gradeTyped('الشريان الفخذي', 'الشريان الفخذي').verdict, 'correct');
  assert.equal(A.gradeTyped('femoral artery', 'Femoral Artery').verdict, 'correct');
  assert.equal(A.gradeTyped('', 'x').verdict, 'empty');
  assert.equal(A.gradeTyped('zzzz', 'Femoral artery').verdict, 'wrong');
});

/* ---------- Image Occlusion ---------- */
const payload = () => ({ kind: 'apex-occlusion', version: 1, prompt: 'ما هذا؟', extra: 'شرح',
  tags: ['anatomy'], mode: 'hide-all', image: IMG, imgW: 1000, imgH: 500, typeIn: 1,
  rects: [
    { id: 'r1', x: 0.1, y: 0.1, w: 0.2, h: 0.1, label: 'Femoral artery' },
    { id: 'r2', x: 0.6, y: 0.5, w: 0.2, h: 0.1, label: 'Femoral vein' },
  ],
  source: { docId: 'doc1', page: 12, label: 'Sameh Doss' } });

test('occlusion: one FSRS card per rect, shared note, source kept', () => {
  const cards = O.expandPayload(payload(), { deckId: 'deck1', noteId: 'noteX', now: 123 });
  assert.equal(cards.length, 2);
  assert.ok(cards.every((c) => c.type === 'occlusion' && c.noteId === 'noteX' && c.deckId === 'deck1'));
  assert.deepEqual(cards.map((c) => c.ord), [0, 1]);
  assert.equal(cards[0].fields.occlusion.target, 'r1');
  assert.equal(cards[1].fields.occlusion.source.page, 12);
  assert.equal(cards[0].state, 'new');
  const back = O.payloadFromCards(cards, 'تشريح');
  assert.equal(back.rects.length, 2); assert.equal(back.source.docId, 'doc1');
});

test('occlusion render: question masks target+others, answer reveals target only (hide-all)', () => {
  const cards = O.expandPayload(payload(), { deckId: 'd' });
  const q = O.renderHtml(cards[0], false).question;
  assert.match(q, /apex-occ-wrap/);
  assert.equal((q.match(/<rect /g) || []).length, 2, 'both masked');
  assert.ok(!q.includes('Femoral artery') && !q.includes('Femoral vein'), 'labels never leak');
  assert.ok(!/style=/.test(q), 'no inline style (sanitizer strips it)');
  const a = O.renderHtml(cards[0], true).answer;
  assert.ok(a.includes('Femoral artery'), 'target label on answer');
  assert.ok(!a.includes('Femoral vein'), 'other label stays hidden');
  assert.equal((a.match(/<rect /g) || []).length, 2, 'target outline + other mask');
  assert.equal(O.expectedAnswer(cards[1]), 'Femoral vein');
});

test('occlusion render: hide-one masks only target', () => {
  const p = payload(); p.mode = 'hide-one';
  const cards = O.expandPayload(p, { deckId: 'd' });
  assert.equal((O.renderHtml(cards[0], false).question.match(/<rect /g) || []).length, 1);
  assert.equal((O.renderHtml(cards[0], true).answer.match(/<rect /g) || []).length, 1, 'outline only');
});

test('occlusion import validation: untrusted payloads rejected/clamped', () => {
  assert.equal(O.validatePayload({ image: 'https://x/y.png', rects: [{ x: 0, y: 0, w: .5, h: .5 }] }).ok, false);
  assert.equal(O.validatePayload({ image: IMG, rects: [] }).ok, false);
  const v = O.validatePayload({ image: IMG, rects: [{ x: 0.95, y: -1, w: 0.5, h: 0.1, label: 'x' }], source: { page: -3 } });
  assert.equal(v.ok, true);
  assert.ok(v.payload.rects[0].x + v.payload.rects[0].w <= 1.0001);
  assert.equal(v.payload.source.page, null);
});

/* ---------- mind parity core ---------- */
test('mind: migrate/layouts/outline/exports/collapse/reparent cycle-safe', () => {
  const m = MP.migrate({ id: 'm', title: 'T', roots: ['a'], relations: [],
    nodes: { a: { id: 'a', text: 'A', parent: null, children: ['b', 'c'] },
             b: { id: 'b', text: 'B', parent: 'a', children: [] },
             c: { id: 'c', text: 'C', parent: 'a', children: [] } } });
  for (const kind of ['radial', 'tree-right', 'tree-left', 'org']) {
    MP.layout(m, kind); assert.ok(Number.isFinite(m.nodes.b.x), kind);
  }
  MP.layout(m, 'free'); const bx = m.nodes.b.x;
  MP.layout(m, 'free'); assert.equal(m.nodes.b.x, bx, 'free keeps user positions');
  assert.deepEqual(MP.outline(m).map((r) => r.number), ['1', '1.1', '1.2']);
  assert.match(MP.toOPML(m), /<opml/);
  assert.match(MP.toMarkdown(m), /# T/);
  assert.match(MP.toPrintHTML(m, '<svg></svg>'), /window\.print/);
  MP.collapseToDepth(m, 0); assert.equal(m.nodes.a.collapsed, true);
  MP.expandAll(m); assert.equal(m.nodes.a.collapsed, false);
  assert.equal(MP.reparent(m, 'a', 'b'), false, 'cycle rejected');
  assert.equal(MP.STYLES.length, 6);
});

/* ---------- wiring (static) ---------- */
test('wiring: index loads parity, SW precaches new files, version 5.305', () => {
  const idx = read('index.html');
  assert.match(idx, /apex-parity\.js\?v=5\.305/);
  assert.match(idx, /apex-core\.js\?v=5\.305/);
  const sw = read('service-worker.js');
  assert.match(sw, /SW_VERSION = '5\.(305|306|307|308)'/); // 5.306 features100, 5.308 players buttons bumped SW
  assert.match(sw, /apex-parity\.js/);
  assert.match(sw, /mind-parity-core\.js/);
  assert.match(sw, /mind-studio\.html/);
});

test('wiring: mind studio durable storage + layouts + outline, separate DB', () => {
  const ms = read('mind-studio.html');
  assert.match(ms, /mind-parity-core\.js\?v=5\.305/);
  assert.match(ms, /MP\.store\.list\(\)/);
  assert.match(ms, /openOutline/);
  assert.match(ms, /openLayouts/);
  const core = read('mind-parity-core.js');
  assert.match(core, /apex-mind-studio/, 'must not share apex-mindmaps v1 tree DB');
});

test('wiring: backup covers mind DBs + notes scope, old notes backups still parse', () => {
  const st = read('apex-study.js');
  assert.match(st, /apex-mindmaps/);
  assert.match(st, /apex-mind-studio/);
  assert.match(st, /mind-studio-blobs/);
  assert.match(st, /notes: \['notes', 'documents', 'stats'\]/);
  assert.match(st, /manifest\.scope === 'notes' \? \['notes'\]/);
  assert.match(st, /lower-private-sheet-v1/, 'private sheet exclusion kept');
});

test('wiring: search + notes + flashcards integration points', () => {
  const lib = read('apex-library.js');
  assert.match(lib, /srch_pagenotes/);
  assert.match(lib, /pageNotes/);
  assert.match(lib, /mountNoteLinks/);
  const st = read('apex-study.js');
  assert.match(st, /searchCards/);
  assert.match(st, /burySiblings/);
  assert.match(st, /openOcclusionStudio/);
  assert.match(st, /gradeTyped/);
  const core = read('apex-core.js');
  assert.match(core, /card\.type === 'occlusion'/);
});
