import fs from 'node:fs'; import assert from 'node:assert';
const s=fs.readFileSync('apex-notes-max.js','utf8');
assert(s.includes("⋯ أدوات الملاحظات")&&s.includes("⋯ أدوات الملاحظة"));
assert(s.includes("root.append(h('div', { class: 'anm' }, head, title, ed))"));
assert(s.includes("root.append(h('div', { class: 'anm' }, head, out))"));
console.log('notes-calm PASS');
