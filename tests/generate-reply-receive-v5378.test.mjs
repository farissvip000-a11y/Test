// v5.385 Fariss: after update, resumed PPT job sat at 18m «استئناف انتظار»
// while the reply was already answered on the relay. Cause: ask() poll
// fetched FULL history (every attachment body joined) every few seconds;
// on mobile it never finished, so the answered reply was never seen.
import { readFileSync } from 'node:fs';
const muse = readFileSync(new URL('../apex-muse.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };

// poll is light + ETag, bounded tries/timeout
t('ask poll light', muse.includes("call('/v1/apex/messages?light=1', { tries: 2, timeoutMs: 20000,"));
t('ask poll etag', muse.includes("headers: inboxEtag ? { 'if-none-match': inboxEtag } : {}"));
t('ask poll 304 keeps local msgs for reply check', muse.includes('if (!j.notModified) {'));
t('no full-history poll in ask', !muse.includes("return call('/v1/apex/messages').then(function (j) {\n        if (j.muse_name"));
// reply detection works on light shape (text/parts/has_b64, no bodies)
t('reply detect light fields', muse.includes('mine.reply.text || mine.reply.b64 || mine.reply.has_b64'));
t('normalize light reply parts', muse.includes('m.reply_text || m.reply_b64 || m.reply_has_b64 || m.reply_parts'));
// file downloads once: chunks + wait + status; single-shot one full fetch
t('askFile arrival status', muse.includes('وصل رد '));
t('askFile chunk wait loop', muse.includes('var waitMedia = function ()') && muse.includes('sleep(1000).then(waitMedia)'));
t('askFile download progress status', muse.includes("pr.done + '/' + pr.total"));
t('askFile single-shot one full fetch', muse.includes("call('/v1/apex/messages', { tries: 2, timeoutMs: 120000 })"));
t('chunk timeout 120s', muse.includes("idx=' + idx, { timeoutMs: 120000 }"));
// timeout covers body read
t('call timeout covers body', muse.indexOf('Timeout now covers the whole body') > 0 &&
  muse.indexOf('if (timer) clearTimeout(timer);\n        if (!r.ok') > muse.indexOf('r.json()'));
// no background full-history escalation
t('full fetch only when chat open', muse.includes("missingAttachment && panel.classList.contains('open')"));
// resume still zero re-send
t('resumeOnly sends nothing', muse.includes('send = Promise.resolve({ resumed: true })'));
t('SW 5.385', sw.includes("SW_VERSION = '5.385'"));
console.log(`generate-reply-receive-v5378: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
