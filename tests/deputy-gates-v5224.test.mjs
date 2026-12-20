import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const idx = readFileSync(join(root, 'index.html'), 'utf8');
const sw = readFileSync(join(root, 'service-worker.js'), 'utf8');
const pageAudit = JSON.parse(readFileSync(join(root, 'anatomy/lower-page-audit.json'), 'utf8'));
const audit = JSON.parse(readFileSync(join(root, 'anatomy/lower-audit.json'), 'utf8'));
const names = JSON.parse(readFileSync(join(root, 'anatomy/names.json'), 'utf8'));
test('version v5.224 everywhere', () => { assert.ok(idx.includes('5.224')); assert.ok(sw.includes('apex-27-v5.224')); assert.ok(!idx.includes('5.223')); });
test('page-by-page audit: 139 pages, covered 3-134, no uncovered content', () => {
  assert.equal(pageAudit.pages.length, 139);
  assert.deepEqual(pageAudit.summary.coveredPrintedPages, [3, 134]);
  assert.deepEqual(pageAudit.summary.uncoveredContentPages, []);
  assert.deepEqual(pageAudit.summary.pagesWithoutText, [1, 139]);
  assert.ok(pageAudit.pages.every((p) => p.textSha256 && p.status));
});
test('page audit stores metadata only, no book text', () => {
  const raw = readFileSync(join(root, 'anatomy/lower-page-audit.json'), 'utf8');
  assert.ok(!raw.includes('Femoral triangle')); assert.ok(raw.includes('Metadata only'));
});
test('138/142 audit: counts and every piece element exists in names', () => {
  assert.deepEqual([audit.summary.lessons, audit.summary.actual, audit.summary.proxy, audit.summary.absent], [142, 133, 8, 1]);
  for (const l of audit.lessons) for (const p of l.pieces) assert.ok(names[p.elementId], l.id + ' ' + p.elementId);
});
test('semantic guard: no artery lesson links a vein as actual', () => { for (const l of audit.lessons) if (/arter/i.test(l.titleEn)) for (const pc of l.pieces) assert.ok(!(pc.status==='actual' && /vein/i.test(pc.en)), l.id+' '+pc.en); });
test('proxy/absent lessons declared with gaps', () => {
  const bad = audit.lessons.filter((l) => l.modelStatus !== 'actual');
  assert.equal(bad.length, 9); assert.ok(bad.every((l) => l.gap));
});
test('audit report button in sheet options', () => { assert.ok(idx.includes('data-lower-audit')); assert.ok(idx.includes('lower-page-audit.json?v=5.224')); });
test('offline core includes lower sync packs and audits', () => {
  for (const f of ['lower-limb.json','lower-audit.json','lower-page-audit.json','muscles-leg-lod1.glb','cardio-vessels-lod1.glb','joints-lod1.glb','nervous-lod1.glb']) { assert.ok(sw.includes(f), f); assert.ok(existsSync(join(root,'anatomy',f)), f); }
});
test('anatomy json refreshes, models cache-first', () => { assert.ok(sw.includes("!bare.endsWith('.json')")); });
test('sheet save shows autosave proof', () => { assert.ok(idx.includes("__apexAutosave('sheet')")); });
test('unified sheet guards kept', () => { assert.ok(idx.includes('an-split-on')); assert.ok(!idx.includes('SAMEH_DOSS')); });
