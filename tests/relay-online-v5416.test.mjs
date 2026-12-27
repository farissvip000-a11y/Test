import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const s = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
// No send/flush/poll gate on navigator.onLine (it lies false on Android while connected)
assert.ok(!s.includes('!configured() || !navigator.onLine'), 'flushOutbox must not gate on onLine');
assert.ok(!s.includes('configured() && navigator.onLine'), 'background poll must not gate on onLine');
assert.ok(!s.includes("parts.push('جهازك أوفلاين')"), 'status must not claim device offline from onLine');
assert.ok(!s.includes("museButtonLabel(name(), navigator.onLine)"), 'fab label from relayReachable');
// Real relay attempt decides reachability
assert.ok(s.includes('relayReachable = true'), 'HTTP response marks reachable');
assert.ok(s.includes('relayReachable = false'), 'network failure marks unreachable');
// Queue + automatic retry preserved
assert.ok(s.includes('scheduleOutboxRetry'), 'retry scheduler exists');
assert.ok(s.includes('outbox.push(m0); save(OUT_KEY, outbox)'), 'failed send queues and persists');
assert.ok(s.includes('تُرسل تلقائيًا'), 'honest Arabic queued wording');
assert.ok(s.includes('حالة النت غير مؤكدة'), 'uncertain wording, no false offline claim');
console.log('relay-online-v5416: PASS');
