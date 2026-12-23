// Phase4: notes (Obsidian parity) / pen smoothness logic / cards+library
// visible actions / timer dock. Pure logic + static wiring asserts.
// DEVICE UNVERIFIED until Fariss tests on his phone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const { ApexNotesLinks: NL, ApexPenLogic: PL } = req('../apex-parity.js');
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

const notes = [
  { id: 'n1', title: 'العضلة ذات الرأسين', body: '[[عظم العضد]]', folder: 'تشريح/عضلات', pinned: 1, updated: 5 },
  { id: 'n2', title: 'عظم العضد', aliases: ['Humerus'], body: '[[العضلة ذات الرأسين]]', updated: 4 },
  { id: 'n3', title: 'محذوفة', body: '', trashedAt: 123, updated: 9 },
  { id: 'n4', title: 'التهاب الوتر', body: '', folder: 'تشريح', updated: 3 },
];

test('notes: folders/pin/trash filter, pinned first, trash excluded', () => {
  assert.deepEqual(NL.foldersOf(notes), ['تشريح', 'تشريح/عضلات']);
  assert.deepEqual(NL.filterNotes(notes).map((n) => n.id), ['n1', 'n2', 'n4']);
  assert.deepEqual(NL.filterNotes(notes, { trash: true }).map((n) => n.id), ['n3']);
  assert.deepEqual(NL.filterNotes(notes, { folder: 'تشريح' }).map((n) => n.id), ['n4']);
});

test('notes: [[ autocomplete by title/alias, Arabic-normalized, no trash/self', () => {
  assert.equal(NL.suggestLinks(notes, 'عضد', 'n1')[0].id, 'n2');
  assert.equal(NL.suggestLinks(notes, 'humer', 'n1')[0].id, 'n2');
  assert.equal(NL.suggestLinks(notes, 'العضله', 'n2')[0].id, 'n1'); // ة/ه fold
  assert.ok(!NL.suggestLinks(notes, '', null).some((x) => x.id === 'n3'));
  assert.ok(!NL.suggestLinks(notes, '', 'n1').some((x) => x.id === 'n1'));
});

test('notes: backlinks + graph layout deterministic, focus centered', () => {
  const r = NL.resolveNoteLinks(notes.filter((n) => !n.trashedAt));
  assert.ok(NL.backlinks(r.edges).get('note:n1').some((e) => e.from === 'note:n2'));
  const g = NL.graphLayout(r.edges, 'note:n1', 2, 320, 240);
  const focus = g.nodes.find((n) => n.key === 'note:n1');
  assert.equal(focus.x, 160); assert.equal(focus.y, 120);
  for (const n of g.nodes) { assert.ok(n.x >= 0 && n.x <= 320 && n.y >= 0 && n.y <= 240); }
  assert.deepEqual(NL.graphLayout(r.edges, 'note:n1', 2, 320, 240).nodes.map((n) => [n.key, n.x, n.y]),
    g.nodes.map((n) => [n.key, n.x, n.y]));
});

test('notes: unified search sees pageNotes/sheets/mind (blind-spot fix kept)', () => {
  const items = NL.collectSearchItems({ notes,
    documents: [{ id: 'd1', name: 'Sameh', pageNotes: [{ id: 'p1', page: 3, text: 'التهاب', updated: 1 }] }],
    sheetsByDoc: { d1: [{ id: 's1', after: 3, text: 'ورقة التهاب', created: 1 }] },
    mindmaps: [{ id: 'm1', title: 'خريطة', nodes: { a: { id: 'a', text: 'التهاب العضلة' } } }] });
  const types = new Set(NL.searchItems(items, 'الالتهاب', 50).map((i) => i.type));
  assert.ok(types.has('page') && types.has('sheet') && types.has('mindnode') && types.has('note'));
});

test('backup: notes filter keeps pageNotes/highlights/ink/sheets, drops private', () => {
  const stores = {
    notes: notes.slice(),
    documents: [
      { id: 'd1', pageNotes: [{ id: 'p1' }] }, { id: 'd2', highlights: [{ id: 'h1' }] },
      { id: 'd3', kind: 'note', noteId: 'n1' }, { id: 'd4' }],
    stats: [
      { key: 'ink:d1:3', value: {} }, { key: 'sheets:d1', value: [] },
      { key: 'ink:lower-private-sheet-v1:1', value: {} }, { key: 'pomo-state', value: {} }],
  };
  const out = NL.notesBackupFilter(stores);
  assert.deepEqual(out.documents.map((d) => d.id), ['d1', 'd2', 'd3']);
  assert.deepEqual(out.stats.map((r) => r.key), ['ink:d1:3', 'sheets:d1']);
  assert.equal(out.notes.length, 4); // trash included: restore can recover it
  assert.equal(stores.documents.length, 4); // input not mutated
});

test('markdown: Obsidian frontmatter with folder/pinned/source/wikilinks', () => {
  const md = NL.noteToMarkdown({ ...notes[0], documentId: 'd1', tags: ['تشريح'], created: 1 }, {});
  assert.ok(md.startsWith('---'));
  assert.ok(md.includes('folder: "تشريح/عضلات"') && md.includes('pinned: true'));
  assert.ok(md.includes('source_document: "doc:d1"') && md.includes('[[عظم العضد]]'));
});

test('pen: decimate/smooth/pressure/history + frame budget', () => {
  const pts = Array.from({ length: 200 }, (_, i) => [i / 200, Math.sin(i / 9) * 0.1 + 0.5, 0.2 + i / 300]);
  const dec = PL.decimate(pts, 0.01);
  assert.ok(dec.length < pts.length && dec[dec.length - 1] === pts[199]);
  const sm = PL.smooth(pts);
  assert.deepEqual(sm[0], pts[0]); assert.deepEqual(sm[sm.length - 1], pts[199]);
  assert.ok(sm.every((p) => p[2] != null));
  assert.ok(PL.pressureWidth(3, 1, 'pen') > PL.pressureWidth(3, 0.1, 'pen'));
  assert.equal(PL.pressureWidth(3, 1, 'highlighter'), 3);
  const h = PL.createHistory(3);
  h.push(['a']); h.push(['a', 'b']);
  assert.deepEqual(h.undo(['a', 'b', 'c']), ['a', 'b']);
  assert.deepEqual(h.redo(['a', 'b']), ['a', 'b', 'c']);
  h.push(['x']); assert.equal(h.canRedo(), false);
  // frame logic cost: smoothing+decimating a long stroke must be << 16ms
  const m = PL.frameMeter();
  for (let i = 0; i < 50; i++) { const t0 = performance.now(); PL.smooth(PL.decimate(pts)); m.sample(performance.now() - t0); }
  const st = m.stats();
  console.log('pen frame logic', st);
  assert.ok(st.emaMs < 4, 'ema ' + st.emaMs + 'ms');
});

test('wiring: visible card/library actions, timer dock, pen redo/pressure', () => {
  const study = read('apex-study.js'), lib = read('apex-library.js'),
    core = read('apex-core.js'), css = read('apex-design.css'), parity = read('apex-parity.js');
  assert.ok(study.includes("class: 'apex-action-row'") && study.includes("t('ai_gen_cards_btn')")
    && study.includes('onclick: importFlow') && study.includes("go('flashcards/browse')"));
  assert.ok(lib.includes('apex-action-row') && lib.includes("t('add_folder')")
    && lib.includes("t('add_note')") && lib.includes('openMedicalImageSearch'));
  assert.ok(lib.includes('attachLinkAutocomplete') && lib.includes('trashedAt') && lib.includes('folderIn'));
  assert.ok(lib.includes('ink.redo') && lib.includes("e.pointerType === 'pen'") && lib.includes('getCoalescedEvents'));
  assert.ok(core.includes('function dock()') && core.includes('Math.max(120, y)'));
  assert.ok(css.includes('.apex-action-row'));
  assert.ok(parity.includes('attachLinkAutocomplete') && parity.includes('apex-graph'));
  assert.ok(study.includes('collectMindExtras') && study.includes("scope === 'notes'"));
});
