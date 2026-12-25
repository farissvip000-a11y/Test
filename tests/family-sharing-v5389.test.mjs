// v5.391 friend sharing UI: host management + friend redeem, same limits.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(src.includes('/v1/family/invite') && src.includes('/v1/family/list') && src.includes('/v1/family/revoke'), 'host invite/list/revoke wired');
ok(src.includes('/v1/family/redeem') && src.includes('family_member'), 'friend redeem wired');
ok(src.includes('مشاركة صديق') && src.includes('توليد كود مشاركة لصديق') && src.includes('كود مشاركة الصديق') && src.includes('دخول بمشاركة الصديق') && src.includes('بنفس حدودك'), 'friend naming, same limits as host');
ok(!/أخوي|أخيك|أخوك|مشاركة عائلية/.test(src), 'no brother/family naming left in UI');
ok(!src.includes('20 رسالة') && !src.includes('توليد واحد'), 'no restrictive guest caps in UI');
ok(src.includes('عدّاد استعماله فقط، لا محتوى رسائله'), 'host sees counter only');
ok(src.includes('إيقاف فوري'), 'instant revoke button');
ok(idx.includes('?v=5.391') && sw.includes("SW_VERSION = '5.391'"), 'version 5.391');
console.log(`PASS family-sharing-v5389 ${n}/${n}`);
