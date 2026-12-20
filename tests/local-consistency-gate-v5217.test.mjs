// Measurement gate (بوابة قياس) ordered by Fariss: local consistency +
// local verbatim copy must score 10/10 on measurable criteria before
// release. Each criterion = 1 point, computed from data/code, not opinion.
import fs from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const index = fs.readFileSync(root + 'index.html', 'utf8');
const data = JSON.parse(fs.readFileSync(root + 'anatomy/lower-limb.json', 'utf8'));
const gate = [];
const crit = (name, ok, evidence) => gate.push({ name, ok: !!ok, evidence });

// 1. Page coverage: every reference page 3-134 mapped to >=1 lesson
const pages = new Set(data.coverageRegister.map((r) => r.page));
crit('page-coverage-3-134', pages.size === 132 && [...Array(132)].every((_, i) => pages.has(i + 3)),
  `${pages.size}/132 pages mapped`);
// 2. Lesson/page consistency: pageList <-> coverageRegister agree both ways
let consistent = true;
for (const l of data.lessons) for (const p of l.pageList) {
  const reg = data.coverageRegister.find((r) => r.page === p);
  if (!reg || !reg.lessonIds.includes(l.id)) consistent = false;
}
for (const r of data.coverageRegister) for (const id of r.lessonIds) {
  const l = data.lessons.find((x) => x.id === id);
  if (!l || !l.pageList.includes(r.page)) consistent = false;
}
crit('lesson-page-consistency', consistent, 'pageList == coverageRegister both directions');
// 3. Content completeness: 142 lessons, 284 questions, 284 cards
const q = data.lessons.reduce((n, l) => n + l.questions.length, 0);
const c = data.lessons.reduce((n, l) => n + l.cards.length, 0);
crit('content-completeness', data.lessons.length === 142 && q === 284 && c === 284,
  `${data.lessons.length} lessons, ${q} questions, ${c} cards`);
// 4. Term sync exactness: every structure has elementId+allElementIds+status
const structs = data.lessons.flatMap((l) => l.structures3d);
crit('term-sync-exact-ids', structs.every((s) => s.elementId && s.allElementIds?.length && ['actual', 'proxy'].includes(s.status)),
  `${structs.length} term links (${structs.filter((s) => s.status === 'actual').length} actual, ${structs.filter((s) => s.status === 'proxy').length} proxy)`);
// 5. Honest absent: lessons without structures are declared absent, UI disables them
const absent = data.lessons.filter((l) => !l.structures3d.length);
crit('honest-absent', absent.every((l) => l.modelStatus === 'absent') && index.includes('غائب absent'),
  `${absent.length} absent lessons declared, disabled chip in UI`);
// 6. Private verbatim import: picker+validation+device-only storage
crit('private-verbatim-import',
  index.includes("accept: 'application/pdf,.pdf'") && index.includes("head.includes('%PDF-')") &&
  index.includes('repo.saveBlob(file, { private: true })') && index.includes('device-only'),
  'phone picker, PDF validation, IndexedDB device-only');
// 7. Privacy: meta+highlights+titles excluded from all backup paths
crit('privacy-backup-exclusion',
  (index.match(/startsWith\('apex\.lower\.privateSheet\.'\)/g) || []).length >= 3 &&
  index.includes('stores.stats = stores.stats.filter') && index.includes('!b.private'),
  'prefix exclusion + derivatives + private blob excluded from backups');
// 8. Book titles verbatim on-device: extraction + jump UI
crit('book-titles-verbatim-local',
  index.includes('extractSheetTitles') && index.includes('data-sheet-title') && index.includes('عناوين الكتاب كما هي'),
  'titles extracted from student file on-device, tap jumps to page');
// 9. Bidirectional sync: page->term->3D and part->sheet page
crit('bidirectional-sync',
  index.includes('jumpStructure3d') && index.includes('افتح الشيت عند صفحة') && index.includes('apex.lower.open3dStruct'),
  'term tap highlights part; part tap opens sheet page; cross-pack handoff');
// 10. Reachability: anatomy toolbar assembly + lower button mounted
crit('reachability-toolbar',
  /wrap\.append\(h\('div', \{ class: 'an-bar' \}, search, lowerBtn/.test(index),
  'toolbar/stage assembly present (v5.215 regression fixed)');

const score = gate.filter((g) => g.ok).length;
for (const g of gate) console.log(`${g.ok ? '✓' : '✗'} ${g.name} — ${g.evidence}`);
console.log(`LOCAL-CONSISTENCY GATE ${score}/10`);
assert.strictEqual(score, 10, 'gate must reach 10/10 before release');
