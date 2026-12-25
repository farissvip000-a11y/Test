// v5.392: sexual terms blocked in image search; medical science allowed.
import { readFileSync } from 'node:fs';
const core = readFileSync(new URL('../apex-core.js', import.meta.url), 'utf8');
const lib = readFileSync(new URL('../apex-library.js', import.meta.url), 'utf8');
const window = {};
eval(core.slice(0, core.indexOf('window.apexSplitAdts')));
const blocked = window.apexAdultBlocked;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fails++; };
for (const q of ['porn', 'p0rn', 'nude girl', 'سكس', 'اباحي', 'شرموطة', 'onlyfans', 'hentai', 'sexy', 'مثير', 'عريان'])
  ok(blocked(q, { medical: true }), 'blocked: ' + q);
for (const q of ['penis anatomy diagram', 'vagina histology', 'sexual dysfunction disease', 'تشريح القضيب مخطط', 'امراض المهبل علاج', 'heart anatomy', 'تشريح القلب', 'breast cancer diagnosis', 'uterus anatomy atlas'])
  ok(!blocked(q, { medical: true }), 'medical allowed: ' + q);
ok(blocked('penis'), 'scientific term without medical context still blocked in image search');
ok(lib.includes('-nude -nudity -erotic') && lib.includes('-nsfw -xxx'), 'provider query carries safe-search exclusions');
ok(lib.includes('apexAdultBlocked(q, { medical: true })'), 'query checked before provider');
ok(lib.includes('هذا النوع من البحث غير مسموح به في التطبيق'), 'calm Arabic block message');
console.log(fails ? fails + ' FAIL' : 'ALL PASS');
process.exit(fails ? 1 : 0);
