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
  assert.ok(s.includes('الشرح والصور متناسقات يكونن ما تركز علي الصور اكتر'), name+' Fariss quote'); n++;
  assert.ok(/متوازنان متناسقان|balanced and harmonious/.test(s), name+' balanced'); n++;
  assert.ok(/لا يزاحمه الرسم ولا الشخصية|neither the drawing nor the character crowds/.test(s), name+' uncrowded'); n++;
  assert.ok(/يخدمان الشرح|serve and clarify the explanation/.test(s), name+' drawing serves'); n++;
}
assert.ok(files.skill.includes('boards-balance-2026-12-25')); n++;
console.log(`ppt-balance-v5392 PASS ${n}/${n}`);
