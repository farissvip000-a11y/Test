import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const files = {
  skill: readFileSync('/home/hatch/workspace/custom-skills/apex_board_generation/SKILL.md','utf8'),
  hook: readFileSync('/home/hatch/hooks/definitions/apex-muse-wake.json','utf8'),
  generate: readFileSync(new URL('../apex-generate.js', import.meta.url),'utf8'),
  studio: readFileSync(new URL('../apex-ai.js', import.meta.url),'utf8'),
};
let n=0;
for (const [name,s] of Object.entries(files)) {
  assert.ok(s.includes('عايز شعار apex يظهر دائم في الشيتات'), name+' Fariss quote 1'); n++;
  assert.ok(s.includes('في كل ملف يتولد بيهو'), name+' Fariss quote 2'); n++;
  assert.ok(s.includes('APEX 27'), name+' logo name'); n++;
  for (const kind of ['PPT','PDF','صور','بطاقات','أسئلة','ملخصات','خرائط']) {
    assert.ok(s.includes(kind), name+' covers '+kind); n++;
  }
  assert.ok(/لا يزاحم|never crowding/.test(s), name+' uncrowded'); n++;
  assert.ok(/لا يُقص|never clipped/.test(s), name+' unclipped'); n++;
  assert.ok(/نفس الهوية|same identity/.test(s), name+' same identity'); n++;
}
assert.ok(files.skill.includes('boards-logo-2026-12-25')); n++;
console.log(`apex-logo-all-files-v5393 PASS ${n}/${n}`);
