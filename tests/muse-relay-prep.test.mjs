/* Muse relay prep tests: helpers, static guards, relay-core flow with the
   exact payload shapes apex-muse.js sends. Run: node tests/muse-relay-prep.test.mjs */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const api = require('../apex-muse.js');
const src = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const features = readFileSync(new URL('../apex-features100.js', import.meta.url), 'utf8');
let n = 0; const ok = (name, fn) => { fn(); console.log('ok', ++n, name); };

ok('dynamic button label: Fariss seed زولاي, offline suffix, rename wins', () => {
  assert.equal(api.museButtonLabel(null, true), 'زولاي');
  assert.equal(api.museButtonLabel('زولاي', false), 'زولاي • أوفلاين');
  assert.equal(api.museButtonLabel('Nova', true), 'Nova');
  assert.equal(api.cleanName('<b>x</b>'), 'bx/b');
});
ok('relay URL validation: https only (+localhost for tests)', () => {
  assert.equal(api.normalizeBase('https://r.workers.dev/'), 'https://r.workers.dev');
  assert.equal(api.normalizeBase('http://evil.example'), null);
  assert.equal(api.normalizeBase('http://localhost:8787'), 'http://localhost:8787');
  assert.equal(api.normalizeBase('javascript:alert(1)'), null);
});
ok('waiting + last-seen labels are honest', () => {
  assert.equal(api.stateLabel('pending', 'زولاي'), 'بانتظار زولاي');
  assert.equal(api.stateLabel('claimed', 'زولاي'), 'بانتظار زولاي');
  assert.match(api.stateLabel('queued_offline', 'زولاي'), /أوفلاين|النت/);
  const now = Date.now();
  assert.equal(api.lastSeenLabel(true, 0, now), 'متصل الآن');
  assert.equal(api.lastSeenLabel(false, now - 5 * 60000, now), 'آخر ظهور قبل 5 دقيقة');
  assert.match(api.lastSeenLabel(false, 0, now), /غير متاح/);
});
ok('merge: server rows win, local queued survive, both reply shapes', () => {
  const merged = api.mergeMessages(
    [{ client_id: 'a', text: 'hi', state: 'queued_offline', ts: 1 },
     { client_id: 'b', text: 'queued', state: 'queued_offline', ts: 3 }],
    [{ id: '1', client_id: 'a', text: 'hi', state: 'answered', reply_text: 'core-shape', ts: 1 },
     { id: '2', client_id: 'c', text: 'yo', state: 'answered', reply: { text: 'worker-shape', ts: 2 }, ts: 2 }]);
  assert.equal(merged.length, 3);
  assert.equal(merged[0].reply.text, 'core-shape');
  assert.equal(merged[1].reply.text, 'worker-shape');
  assert.equal(merged[2].state, 'queued_offline');
});
ok('static guards: real Muse only, no exit, setup+unlink/delete/export, outbox', () => {
  assert.ok(!/gemini|generativelanguage|openai|anthropic\.com/i.test(src.replace(/no Gemini|لا Gemini|ولا Gemini|زي Gemini|بلا بديل/g, '')), // guide mentions only, no endpoint
    'no AI-provider endpoint/fallback');
  assert.ok(!/window\.open|location\.href\s*=|target=["']_blank/.test(src), 'no button leaves APEX');
  for (const s of ['/v1/activate', '/v1/apex/messages', '/v1/unlink', '/v1/me', '/v1/export',
                   'apex-muse-outbox', 'كود الدعوة', 'الموافقة الصريحة', 'بانتظار', 'آخر ظهور'])
    assert.ok(src.includes(s), 'missing: ' + s);
  assert.ok(src.includes('#zb-boot-fab,.zb-fab{display:none'), 'exactly one Muse pill');
  assert.ok(src.includes('ApexBridge.open'), 'old Zolai tools panel preserved in-app');
});
ok('index hook is one line; features100 exclusion untouched (67/69/70)', () => {
  assert.equal((index.match(/apex-muse\.js/g) || []).length, 1);
  assert.ok(features.includes('EXCLUDED = [67, 69, 70]'));
});
ok('relay-core flow with client payloads: invite+consent→send→claim→reply→inbox→export→unlink', async () => {
  const { Relay } = await import('../../apex-muse-relay/src/relay-core.mjs');
  const r = new Relay(); const invite = r.invite();
  assert.equal(r.activate({ invite, consent: false, muse_name: 'زولاي' }).status, 400);
  const act = r.activate({ invite, consent: true, muse_name: 'زولاي' });
  assert.equal(act.status, 201); assert.equal(act.muse_name, 'زولاي');
  const sent = r.send(act.apex_token, { client_id: 'c1', text: 'سلام' });
  assert.equal(sent.state, 'pending');
  assert.equal(r.send(act.apex_token, { client_id: 'c1', text: 'سلام' }).status, 409, 'client_id dedupe');
  let inbox = r.inbox(act.apex_token);
  assert.equal(api.stateLabel(inbox.messages[0].state, inbox.muse_name), 'بانتظار زولاي');
  const claimed = r.claim(act.muse_token); assert.equal(claimed.messages.length, 1);
  r.reply(act.muse_token, { message_id: sent.message_id, text: 'وعليكم السلام' });
  inbox = r.inbox(act.apex_token);
  assert.equal(inbox.muse_online, true);
  assert.equal(api.mergeMessages([], inbox.messages)[0].reply.text, 'وعليكم السلام');
  assert.equal(r.export(act.apex_token).messages.length, 1);
  assert.equal(r.unlink(act.apex_token).status, 200);
  assert.equal(r.inbox(act.apex_token).status, 401, 'unlink is immediate');
});
ok('v5.319 fast check: 1.5s waiting, 4s idle, backoff, light merge keeps cached attachment', () => {
  assert.equal(api.pollDelay([{ state: 'pending' }], 0), 1500);
  assert.equal(api.pollDelay([{ state: 'answered' }], 0), 4000);
  assert.ok(api.pollDelay([], 3) > 4000);
  const m = api.mergeMessages(
    [{ client_id: 'a', text: 'hi', state: 'answered', ts: 1, reply: { text: 'r', b64: 'QUJD' } }],
    [{ id: '1', client_id: 'a', text: 'hi', state: 'answered', reply_text: 'r', reply_has_b64: 1, ts: 1 }]);
  assert.equal(m[0].reply.b64, 'QUJD');
  assert.ok(src.includes("'?light=1'") && src.includes('if-none-match') && src.includes('visibilitychange'));
  assert.ok(!src.includes('POLL_MS = 25000'));
});
console.log(`\n${n}/${n} PASS`);
