// v5.346 Fariss: exams screen redesign, same release. Constraints:
// original screen functionally intact, v5.336 glow + question numbers
// clear, deleted items never return, unified APEX identity, responsive.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const css = readFileSync(root + 'apex-v5333.css', 'utf8');
const study = readFileSync(root + 'apex-study.js', 'utf8');
const idx = readFileSync(root + 'index.html', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(css.includes('v5.346 Fariss: exams screen redesign'), 'redesign block present');
ok(css.includes('linear-gradient(135deg,#4C2FB3,#6948CC 45%,#0EA5A4)'), 'unified APEX gradient header');
ok(css.includes('.ds-exam-bar') && css.includes('.ds-exam-nav'), 'exam bar + nav redesigned');
ok(css.includes('.qnum button.cur') && css.includes('.qnum button.ans') && css.includes('.qnum button.flagged'), 'question number states clear');
// v5.336 glow preserved untouched
for (const s of ['.q-opt.sel', '.q-opt.right', '.q-opt.wrong', 'apex-answer-glow'])
  ok(css.includes(s), 'glow kept ' + s);
ok(css.includes('.q-opt:not(.sel):not(.right):not(.wrong):hover'), 'hover never overrides glow states');
// deleted items do not return in exam UI code
for (const s of ['حالات متدرجة', 'اختبار أوفلاين', 'stageCases', 'offlineTest'])
  ok(!study.includes(s), 'deleted stays deleted in exam code: ' + s);
ok(!study.includes('>النماذج<') && !study.includes("t('models')"), 'no models button in exams');
// functionality intact: same handlers/ids, no feature removed
for (const s of ['takeExam', 'submit(false)', 'ds-exam-nav', 'qnum', "class: 'q-opt'", 'resultView', 'only_incorrect'])
  ok(study.includes(s), 'exam feature intact ' + s);
// responsive, no hidden buttons
ok(css.includes('@media(max-width:560px)') && css.includes('@media(min-width:1100px)'), 'phone + laptop adaptation');
ok(!/data-v33-route="exams"[^}]*display:none/.test(css), 'no exam button hidden');
ok(idx.includes('apex-v5333.css?v=5.347'), 'css cache-bust 5.347');
console.log('exams-redesign-v5346', n + '/' + n, 'PASS');
