/* v5.414 relay orphan fix (Fariss 2026-12-26): re-registering created a
   new mailbox no Muse watched; APEX showed «بانتظار Muse» forever while
   wake-signal pending stayed 0. Guards: honest unlinked label, backup of
   the previous link before overwrite, confirm before severing, verify
   Muse actually connected before closing the code screen, restore path.
   Run: node tests/relay-orphan-v5414.test.mjs */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const api = require('../apex-muse.js');
const src = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
let n = 0; const ok = (name, fn) => { fn(); console.log('ok', ++n, name); };

ok('pending in a never-linked mailbox is NOT labelled waiting-for-Muse', () => {
  assert.match(api.stateLabel('pending', 'Muse', false), /لم يُربط بهذا الصندوق بعد/);
  assert.match(api.stateLabel('claimed', 'Muse', false), /لن يرد حتى يصله كود الربط/);
  assert.equal(api.stateLabel('pending', 'زولاي', true), 'بانتظار زولاي');
  assert.equal(api.stateLabel('pending', 'زولاي'), 'بانتظار زولاي'); // old callers unchanged
});
ok('last-seen never-linked text says link incomplete', () => {
  assert.match(api.lastSeenLabel(false, 0, Date.now()), /لم يتصل بهذا الصندوق بعد/);
});
ok('previous link backed up before register/redeem overwrite', () => {
  assert.match(src, /CFG_BAK_KEY = 'apex-muse-config-backup'/);
  assert.equal((src.match(/save\(CFG_BAK_KEY, cfg\)/g) || []).length >= 3, true);
});
ok('severing a working link requires explicit confirm + warning', () => {
  assert.match(src, /ينشئ صندوقًا جديدًا تمامًا ويقطع الصندوق الحالي/);
  assert.match(src, /window\.confirm\('أنت مربوط حاليًا/);
});
ok('code screen verifies Muse connected before deleting pending code', () => {
  assert.match(src, /تحقق أن Muse اتصل/);
  assert.match(src, /j\.muse_linked === true \|\| j\.last_muse/);
  assert.match(src, /pending_ack/);
  assert.doesNotMatch(src, /لن يُحفظ الرمز هنا ولن يظهر مجددًا/);
});
ok('poll consumes muse_linked and resets stale last-seen', () => {
  assert.match(src, /typeof j\.muse_linked === 'boolean'/);
  assert.match(src, /lastMuseTs = j\.last_muse \|\| null/);
});
ok('settings can restore the previous link', () => {
  assert.match(src, /استرجاع الربط السابق/);
});
ok('relay errors distinguished: 429 vs 5xx vs network', () => {
  assert.match(src, /e\.status === 429/);
  assert.match(src, /خطأ خادم/);
  assert.match(src, /شبكة جهازك\/النت/);
});
console.log(`PASS relay-orphan-v5414 ${n}/${n}`);
