/* P1 cycle 5 — identity exceptions registry.
   ID -> Entity -> Side -> Source -> Viewer -> Status for every
   documented exception from stage .58, generated from the data
   itself (never hand-typed names). Read-only except the registry
   file it writes: anatomy/identity-exceptions-p1.json */
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const root = new URL('..', import.meta.url).pathname;
const J = (f) => JSON.parse(readFileSync(root + f, 'utf8'));
const names = J('anatomy/names.json');
const mm = J('anatomy/hbd/muscle-movements.json');
const build = J('build.json');
let audit = null;
try { audit = JSON.parse(execFileSync('node', ['scripts/audit-identity-58.mjs', '--json'], { cwd: root }).toString()); }
catch (e) { audit = JSON.parse(e.stdout.toString()); } /* exit 1 = documented errors remain */

const rows = [];
/* 4 sensory duplicate name+side pairs: distinct GLB mesh nodes
   (different vertex counts/bboxes, verified in the P1 report), so
   deleting a record would orphan real geometry. Runtime globalIndex
   dedupes the list; identity search resolves both to the muscle. */
for (const id of ['FJ1472', 'FJ1517', 'FJ1472M', 'FJ1517M', 'FJ1475', 'FJ1499', 'FJ1475M', 'FJ1499M']) {
  const m = names[id];
  rows.push({ id, entity: m.en, entityAr: m.ar, side: m.side,
    source: 'anatomy/names.json + anatomy/sensory.glb node ' + id,
    viewer: 'atlas sensory pack (list deduped at runtime); identity search -> muscle identity',
    status: 'duplicate-name-distinct-geometry-kept',
    note: 'Same name+side as its pair, different mesh geometry; classified sensory/عضو حسي in raw data although it is a forearm muscle part. Not deleted: geometry would be orphaned. Reclassification is a data decision for Fariss/deputy.' });
}
/* 2 non-muscle orphans: no HBD identity exists and none is invented */
for (const id of ['ZA1672', 'ZA1673', 'ZA1734', 'ZA1735']) {
  const m = names[id];
  rows.push({ id, entity: m.en, entityAr: m.ar, side: m.side,
    source: 'anatomy/names.json (' + m.pack + ')',
    viewer: 'atlas only; movement studio says plainly it has no driven movement',
    status: 'non-muscle-no-hbd-identity-honest',
    note: id.startsWith('ZA167')
      ? 'Calcaneal (Achilles) tendon: tendon of gastrocnemius+soleus, not a muscle with its own movement.'
      : 'Intermuscular septum: fascia, not a muscle with its own movement.' });
}
/* iliocostalis colli side gap: closed in P1 from node geometry */
for (const id of ['ZA1507', 'ZA1508']) {
  const m = names[id];
  rows.push({ id, entity: m.en, entityAr: m.ar, side: m.side,
    source: 'anatomy/names.json + anatomy/muscles-head.glb node translation x=' + (id === 'ZA1507' ? '-0.0497' : '+0.0497'),
    viewer: 'atlas muscles-head; identity muscle:iliocostalis-colli',
    status: 'resolved-p1-side-from-geometry',
    note: 'ZA1507 side was empty; left proven by mirrored node x (left is negative in this pack, cf. 15 known pairs).' });
}
const registry = {
  kind: 'apex-identity-exceptions-p1', build, date: new Date().toISOString(),
  columns: ['id', 'entity', 'side', 'source', 'viewer', 'status'],
  counts: {
    identities: audit.counts.identity, atlasStructures: audit.counts.atlasStructures,
    atlasToHbdUnresolvedUnique: audit.counts.atlasToHbd.unresolvedUnique,
    sensoryDuplicatePairs: audit.counts.duplicates.atlasSystemEnSide,
    hbdToAtlasReturnAvailable: audit.counts.hbdToAtlasExact.exactReturnAvailable,
    hbdToAtlasReturnAbsent: audit.counts.hbdToAtlasExact.exactReturnAbsent,
    identitiesNoOiOrigin: audit.counts.origin.identityNoOiOrigin,
  },
  errorsRemaining: audit.errors,
  gaps: audit.gaps,
  gapLists: {
    coreNoAtlasReturn: audit.lists.coreNoExactInAtlas,
  },
  rows,
};
writeFileSync(root + 'anatomy/identity-exceptions-p1.json', JSON.stringify(registry, null, 1));
console.log(JSON.stringify({ rows: rows.length, counts: registry.counts,
  errors: audit.errors.length, gaps: audit.gaps.map((g) => g.section) }, null, 1));
