import fs from 'node:fs';
const src = fs.readFileSync(new URL('../apex-ai.js', import.meta.url), 'utf8');
const grab = (name) => { const m = src.match(new RegExp(`function ${name}[\\s\\S]*?\\n}`)); if (!m) throw new Error('missing ' + name); return m[0]; };
const rules = src.match(/const ANTI_META_RULES = '[^']*';/)[0];
eval(rules + '\n' + grab('isMetaItemText') + '\n' + grab('filterMetaItems') + '\n' + grab('sourceTooShort') +
  '\n;globalThis.__t = { isMetaItemText, filterMetaItems, sourceTooShort, ANTI_META_RULES };');
const { isMetaItemText, filterMetaItems, sourceTooShort, ANTI_META_RULES } = globalThis.__t;
let pass = 0; const ok = (c, n) => { if (!c) throw new Error('FAIL ' + n); pass++; };
for (const q of ['اسم الدرس شنو؟','المحاضر منو؟','بدرس وين؟','صفحة 5 فيها شنو؟','What is the title of the lecture?','Who is the lecturer?','What is on page 3?'])
  ok(isMetaItemText(q), 'meta rejected: ' + q);
for (const q of ['ما وظيفة عظمة العضد؟','Which nerve supplies the deltoid?','صفحة العضلات: ما عمل العضلة ذات الرأسين؟'])
  ok(!isMetaItemText(q), 'content kept: ' + q);
const items = filterMetaItems([{text:'اسم الدرس شنو؟'},{text:'ما وظيفة القلب؟'}], 'questions');
ok(items.length === 1 && items.rejectedMeta === 1, 'filter declares rejected');
ok(sourceTooShort('Humerus lecture'), 'short source stops');
ok(!sourceTooShort('word '.repeat(60)), 'sufficient source passes');
ok(/FORBIDDEN meta/.test(ANTI_META_RULES) && /empty JSON array/.test(ANTI_META_RULES), 'prompt rules present');
ok(src.includes('${ANTI_META_RULES}') && (src.match(/\$\{ANTI_META_RULES\}/g) || []).length >= 2, 'rules in both prompts');
console.log('ALL PASS (' + pass + ')');
