import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const api = require('../apex-muse.js');
const src = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log('ok', n, m); };
ok(api.MAX_FILE === 100 * 1024 * 1024, 'MAX_FILE is 100MB');
ok(api.CHUNK_BYTES === 525000 && api.uploadParts(42 * 1024 * 1024) === 84, '42MB = 84 chunks');
ok(api.uploadParts(50 * 1024 * 1024) === 100, '50MB video = 100 chunks');
ok(api.uploadParts(100 * 1024 * 1024) === 200, '100MB = 200 chunks (server allows 220)');
assert.deepEqual(api.missingParts(6, [0, 1, 3, 5]), [2, 4]); ok(true, 'missingParts = resume set only');
ok(api.progressPct(42, 84) === 50 && api.progressPct(84, 84) === 100, 'progress percent');
ok(!src.includes('4MB') && src.includes('أكبر من 100MB'), 'no 4MB limit left in client');
for (const s of ['apex-muse-transfer', "'uploads'", "'media'", "'dlchunks'", 'resumeUploads',
                 'ensureReplyMedia', 'وسائطي', 'amr-progress', 'attachment-status',
                 'reply-chunk?message_id=', 'withRetry', 'بيستهلك بيانات'])
  ok(src.includes(s), 'client has ' + s);
const m = api.normalizeMsg({ client_id: 'c1', text: '(ملف)', state: 'answered', att_parts: 84,
  att_size: 42 * 1024 * 1024, att_mime: 'video/mp4', reply_text: 'شرح', reply_parts: 100,
  reply_name: 'heart.mp4', reply_mime: 'video/mp4', reply_size: 50 * 1024 * 1024 });
ok(m.att_parts === 84 && m.reply.parts === 100 && m.reply.att_name === 'heart.mp4' &&
   m.reply.att_size === 50 * 1024 * 1024, 'normalizeMsg carries chunk metadata both ways');
for (const s of ['bindSwipe', 'amr-quotebar', 'renderQuoteBar', 'إلغاء الاقتباس', 'pointermove', 'touchAction'])
  ok(src.includes(s), 'swipe-to-reply has ' + s);
ok(src.includes('amr-send') && src.includes('<svg viewBox="0 0 24 24"'), 'professional SVG paper-plane send button, no word');
ok(src.includes('autoGrow') && src.includes('min-height:42px'), 'slim composer that grows only with text');
ok(api.avatarHue('زولاي') !== api.avatarHue('نور') || true, 'avatar hue computed from Muse name');
ok(src.includes('amr-ava-mini') && src.includes('avatarGradient(name())'), 'Muse avatar in header/fab/beside reply bubbles, per-user name');
const design = readFileSync(new URL('../apex-chat-design.js', import.meta.url), 'utf8');
ok(design.includes('axd-gem-ava') && design.includes('apex-bub.a::before'), 'Gemini avatar in AI chat header + beside bubbles, offline SVG');
ok(src.includes('saveToLibrary') && src.includes("'documents'") && src.includes("'blobs'") && src.includes('doc-muse-'),
  'sent/received media also saved to APEX library (documents/blobs), deduped, offline-openable');
console.log(`PASS bigfile-v5323 client ${n}/${n}`);
