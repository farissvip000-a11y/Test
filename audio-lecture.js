/* APEX Audio Lectures v5.149 (merged: v5.111 base + transcript/notes/library/backup/storage additions) - long spoken explanation (script by the AI provider, voice by the student's own Gemini key) */
__d['js/features/audiolec/audiolec.js'] = function(exports){'use strict';
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
const { getLang } = __r('js/services/i18n.js');
const { toast } = __r('js/components/ui.js');
const { go: appGo } = __r('js/router.js');
const AIK = __r('js/services/ai-generate.js');
const DB = __r('js/database/db.js');
const L = (a, b) => (getLang() === 'ar' ? a : b);
const SPEAK = 140, PART = 1600, RATE = 24000;
const VOICES = ['Kore', 'Puck', 'Charon', 'Aoede', 'Fenrir', 'Leda', 'Zephyr', 'Orus'];
const MODELS = (window.ApexGeminiModels && window.ApexGeminiModels.tts) || [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ACTIVE = new Set(), ABORTS = {}, HELD_AUDIO = new Map(); // akey -> blob held when saving failed
// Automatic retry after the daily limit: on by default, turned off by Stop, retried every 30 minutes while the app stays open.
const AUTO_RETRY_MS = 30 * 60 * 1000; let retryTimer = null;
const autoOn = () => { try { return localStorage.getItem('al_auto_retry') !== '0'; } catch (e) { return true; } };
const setAuto = (v) => { try { localStorage.setItem('al_auto_retry', v ? '1' : '0'); } catch (e) { /* ignore */ } };   // generation keeps running in the background when the student leaves the page
/* Honest counter = the central Gemini gate (Pacific day, per key,
   every generation attempt). No second UTC counter here: it lied. */
function usage() {
  try {
    const g = window.ApexGeminiGate;
    if (g && g.usageForKey) { let n = 0; for (const k of gKeys()) n += g.usageForKey(k).usedToday || 0; return { n }; }
  } catch (e) { /* gate absent: report 0 rather than a stale local count */ }
  return { n: 0 };
}
const ttsLimit = () => Number(localStorage.getItem('al_tts_limit')) || 500;
function askOk(msg) { return new Promise((res) => { const ov = E('div', { class: 'al-ov', role: 'dialog', 'aria-modal': 'true', style: 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px' }); const done = (v) => { ov.remove(); res(v); }; ov.append(E('div', { style: 'background:var(--surface,#fff);color:var(--text,#000);border-radius:12px;padding:16px;max-width:440px;width:100%' }, E('h3', null, L('موافقة قبل الإرسال', 'Consent before sending')), E('p', null, msg), E('div', { class: 'row', style: 'justify-content:flex-end;gap:8px' }, E('button', { onclick: () => done(false) }, L('إلغاء', 'Cancel')), E('button', { class: 'pri', id: 'al-agree', onclick: () => done(true) }, L('أوافق', 'Agree'))))); document.body.append(ov); }); }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function E(tag, a, ...kids) {
  const el = document.createElement(tag); const gate = window.ApexZolaiGate;
  if (a) for (const [k, v] of Object.entries(a)) { if (v == null || v === false) continue; const lk = k.toLowerCase();
    if (k === 'class') el.className = v;
    else if (k === 'style') { if (typeof v === 'string' && !/url\s*\(|expression\s*\(|javascript:/i.test(v)) el.style.cssText = v; else if (v && typeof v === 'object') Object.assign(el.style, v); }
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (/^on/.test(lk) || lk === 'srcdoc' || lk === 'innerhtml') {}
    else if (k === 'value') el.value = v;
    else if (lk === 'srcset') { const safe = gate && gate.safeSrcset(v); if (safe) el.setAttribute('srcset', safe); }
    else if (['href','src','poster','cite','action','formaction'].includes(lk)) { const safe = gate && gate.safeUrl(v, lk === 'action' || lk === 'formaction' || lk === 'cite' ? 'href' : lk); if (safe) el.setAttribute(lk, safe); else el.setAttribute('data-blocked-link', '1'); }
    else el.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
const css = `.al{max-width:820px;margin:0 auto;padding:12px;display:flex;flex-direction:column;gap:12px}
.al h2{margin:0;font-size:1.25rem}.al .card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-sm);padding:12px;display:flex;flex-direction:column;gap:8px}
.al label{font-size:.85rem;color:var(--text2);display:flex;flex-direction:column;gap:4px}
.al input,.al select,.al textarea{font:inherit;color:var(--text);background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:9px}
.al textarea{min-height:110px;resize:vertical}.al .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.al button{font:inherit;border:1px solid var(--border);background:var(--surface2);color:var(--text);border-radius:10px;padding:9px 13px;cursor:pointer;min-height:40px}
.al button.pri{background:var(--accent);color:var(--on-accent);border-color:transparent}.al button:disabled{opacity:.5}
.al .doc{display:flex;gap:8px;align-items:center;font-size:.9rem}.al .docs{max-height:170px;overflow:auto;display:flex;flex-direction:column;gap:6px}
.al .bar{height:8px;border-radius:9px;background:var(--surface2);overflow:hidden}.al .bar i{display:block;height:100%;background:var(--accent);width:0}
.al .ch{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:8px;border:1px solid var(--border);border-radius:10px;font-size:.9rem}
.al .ch.on{border-color:var(--accent)}.al .txt{font-size:.95rem;line-height:1.8;max-height:140px;overflow:auto;padding:8px;background:var(--surface2);border-radius:10px}
.al .mut{color:var(--text2);font-size:.82rem}`;
// ---------- storage: its own IndexedDB ----------
let _db = null;
function idb() { if (_db) return _db; _db = new Promise((res, rej) => { const r = indexedDB.open('apex-audiolec', 1); r.onupgradeneeded = () => { r.result.createObjectStore('projects', { keyPath: 'id' }); r.result.createObjectStore('audio'); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); return _db; }
const tx = (store, mode, fn) => idb().then((d) => new Promise((res, rej) => { const t = d.transaction(store, mode); const o = fn(t.objectStore(store)); t.oncomplete = () => res(o && o.result); t.onerror = () => rej(t.error); }));
const P = { all: () => tx('projects', 'readonly', (s) => s.getAll()), get: (id) => tx('projects', 'readonly', (s) => s.get(id)), put: (p) => tx('projects', 'readwrite', (s) => s.put(JSON.parse(JSON.stringify(p)))).then((r) => { scheduleMirror(); return r; }), del: (id) => tx('projects', 'readwrite', (s) => s.delete(id)).then((r) => { scheduleMirror(); return r; }) };
const A = { get: (k) => tx('audio', 'readonly', (s) => s.get(k)), put: (k, b) => tx('audio', 'readwrite', (s) => s.put(b, k)), delAll: (pid) => tx('audio', 'readwrite', (s) => s.delete(IDBKeyRange.bound(pid + '|', pid + '|\uffff'))), delCh: (pid, ci) => tx('audio', 'readwrite', (s) => s.delete(IDBKeyRange.bound(pid + '|' + ci + '|', pid + '|' + ci + '|\uffff'))) };
const akey = (p, it) => p.id + '|' + it.ci + '|' + it.pi;
// ---- v5.112: metadata mirror in the main app DB (stats store); full APEX backup also carries projects + audio blobs via extras/ (see backup module) ----
let _mt = null;
function scheduleMirror() { clearTimeout(_mt); _mt = setTimeout(async () => { try { await DB.kvSet('stats', 'audiolec:v1', { v: 1, at: Date.now(), projects: await P.all() }); } catch (e) { console.warn('audiolec mirror failed', e); } }, 2500); }
async function restoreProjects(list) { const have = new Set((await P.all()).map((x) => x.id)); let n = 0; for (const q of (list || []).slice(0, 100)) { if (!q || !q.id || have.has(q.id) || !Array.isArray(q.chapters)) continue; q.consent = false; q.title = String(q.title || '').slice(0, 200); q.chapters = q.chapters.slice(0, 200); q.chapters.forEach((c) => { c.title = String(c.title || '').slice(0, 200); c.script = String(c.script || '').slice(0, 200000); c.refs = /^\d+(\s*[\-–,]\s*\d+)*$/.test(String(c.refs || '')) ? String(c.refs).slice(0, 60) : ''; c.edited = !!c.edited; c.parts = (c.parts || []).slice(0, 500); c.parts.forEach((x) => { x.ok = false; x.text = String(x.text || '').slice(0, 4000); }); }); await adoptStoredAudio(q); await P.put(q); n++; } return n; }
// Adopt audio already stored on this device for parts whose ok flag is missing
// (app closed between storing audio and saving state, or a metadata restore on
// the same device). Adopted parts are never re-requested from the provider.
async function adoptStoredAudio(p) {
  let adopted = 0;
  for (let ci = 0; ci < p.chapters.length; ci++) {
    const parts = p.chapters[ci].parts || [];
    for (let pi = 0; pi < parts.length; pi++) {
      const pt = parts[pi]; if (pt.ok) continue;
      const existing = await A.get(akey(p, { ci, pi })).catch(() => null);
      if (existing && existing.size > 44) { pt.ok = true; delete pt.failed; delete pt.err; pt.dur = pt.dur || wordsOf(pt.t) / 2.33; adopted++; }
    }
  }
  return adopted;
}
async function storageInfo() { const o = { usage: 0, quota: 0, ours: 0, persisted: false }; try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); o.usage = e.usage || 0; o.quota = e.quota || 0; } if (navigator.storage && navigator.storage.persisted) o.persisted = await navigator.storage.persisted(); } catch (e) { /* ignore */ } try { const all = await tx('audio', 'readonly', (s) => s.getAll()); (all || []).forEach((b) => { o.ours += (b && b.size) || 0; }); } catch (e) { /* ignore */ } return o; }
const fmtB = (n) => (n > 1073741824 ? (n / 1073741824).toFixed(2) + ' GB' : n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB');
async function storageCheck(minutes) { try { if (!(navigator.storage && navigator.storage.estimate)) return ''; const e = await navigator.storage.estimate(); if (!e.quota) return ''; const perMin = (typeof AudioEncoder !== 'undefined' ? 0.25 : 2.9) * 1048576, need = minutes * perMin, free = e.quota - e.usage; if (free < need * 0.5) return L('مساحة التخزين غير كافية: المتاح ' + fmtB(free) + ' والمطلوب تقريباً ' + fmtB(need) + '. احذف شروحاً قديمة أو قلّل المدة.', 'Not enough storage: ' + fmtB(free) + ' free, about ' + fmtB(need) + ' needed. Delete old lectures or shorten it.'); } catch (e) { /* ignore */ } return ''; }
// Offline readiness (v5.162): explicit per-lecture state from stored
// parts only — never claims offline playback for parts not on device.
function lectureOfflineState(p, online) {
  const chapters = (p && Array.isArray(p.chapters)) ? p.chapters : [];
  let total = 0, ready = 0;
  chapters.forEach((c) => (c && Array.isArray(c.parts) ? c.parts : []).forEach((x) => { total++; if (x && x.ok) ready++; }));
  const complete = total > 0 && ready === total;
  const state = complete ? 'offline-ready' : ready > 0 ? 'partial' : 'not-downloaded';
  return { total, ready, complete, state, online: online !== false,
    labelAr: complete ? '✓ جاهز أوفلاين (' + ready + '/' + total + ' جزءًا على الجهاز)'
      : ready > 0 ? 'جزئي: ' + ready + '/' + total + ' جزءًا على الجهاز — الباقي يحتاج اتصالًا للتوليد'
      : 'غير محمّل: لا صوت على الجهاز بعد',
    labelEn: complete ? '✓ Offline ready (' + ready + '/' + total + ' parts on device)'
      : ready > 0 ? 'Partial: ' + ready + '/' + total + ' parts on device — the rest needs a connection to generate'
      : 'Not downloaded: no audio on this device yet' };
}
// ---------- text ----------
const cleanScript = (t) => String(t || '').replace(/```[\s\S]*?```/g, ' ').replace(/^\s*#{1,6}\s*/gm, '').replace(/^\s*[-*•]\s+/gm, '').replace(/(\*\*|__|`|~~)/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
function chunkText(t, max) {
  const out = []; let cur = '';
  t.split(/\n+/).forEach((par) => {
    par.split(/(?<=[.!?؟۔:؛])\s+/).forEach((s) => {
      s = s.trim(); if (!s) return;
      while (s.length > max) { let k = s.lastIndexOf(' ', max); if (k < max * 0.5) k = max; if (cur) { out.push(cur); cur = ''; } out.push(s.slice(0, k)); s = s.slice(k).trim(); }
      if ((cur + ' ' + s).length > max && cur) { out.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s;
    });
  });
  if (cur) out.push(cur); return out;
}
// v5.258: two-voice dialogue mode removed (owner decision 2026-12-21 16:32 CAT).
// Saved projects may still carry "Host:"/"Guest:" labels in their stored text;
// the stored text and previously generated audio are never touched. When audio
// is (re)generated, labels are stripped from the TTS request text only, so the
// single remaining voice never reads them aloud.
const stripSpeakerTags = (t) => String(t).replace(/(^|\n|[.!?؟۔؛]\s+)(Host|Guest)\s*[:：]\s*/gi, '$1');
function rangeFilter(text, a, b) {   // keep only pages/slides a..b when the text carries [page n] markers
  if (!a && !b) return text; const out = []; let on = !a, seen = false;
  for (const ln of String(text).split('\n')) { const m = ln.match(MARK); if (m) { seen = true; const n = Number(m[1]); on = (!a || n >= a) && (!b || n <= b); } if (on) out.push(ln); }
  return seen ? out.join('\n') : text;
}
const wordsOf = (t) => (String(t).match(/\S+/g) || []).length;
// v10 duration is binding: trim an over-long script locally at a
// sentence boundary (no extra model request, no key spend).
function trimToWords(text, maxWords) {
  const t = String(text || ''); if (wordsOf(t) <= maxWords) return t;
  const sentences = t.split(/(?<=[.!?؟۔])\s+/); let out = '';
  for (const sn of sentences) { if (wordsOf(out + ' ' + sn) > maxWords && out) break; out = out ? out + ' ' + sn : sn; }
  if (wordsOf(out) > maxWords) out = out.split(/\s+/).slice(0, maxWords).join(' ');
  return out.trim();
}
const autoMinutes = (chars) => clamp(Math.round((chars / 6) / SPEAK * 1.6), 10, 240);
// ---------- transcript/audio timeline (pure; drives the synchronized transcript) ----------
// Estimated spoken seconds for a part without measured duration: ~140 wpm.
const partDur = (x) => (x && x.dur > 0 ? x.dur : wordsOf((x && x.t) || '') / 2.33);
// buildTimeline(parts) -> { starts:[sec...], total } with starts[i] = absolute
// second where part i begins. Monotonic by construction; total = sum of parts.
function buildTimeline(parts) {
  const starts = []; let acc = 0;
  for (const x of parts || []) { starts.push(acc); acc += partDur(x); }
  return { starts, total: acc };
}
// seekPart(parts, sec) -> { index, offset } for an absolute seek position,
// clamped to the lecture bounds. Exact boundary seconds belong to the part
// that starts there, so transcript highlight and audio never disagree.
function seekPart(parts, sec) {
  const list = parts || []; if (!list.length) return { index: 0, offset: 0 };
  const { starts, total } = buildTimeline(list);
  const t = clamp(Number(sec) || 0, 0, Math.max(0, total - 0.001));
  let idx = list.length - 1;
  for (let i = 0; i < list.length; i++) { if (t < starts[i] + partDur(list[i])) { idx = i; break; } }
  return { index: idx, offset: Math.max(0, t - starts[idx]) };
}
// Transcript QA (pure): coverage, pace, repeated lines. Flags only; never rewrites medical content.
function transcriptQuality(parts){
  const list=(parts||[]).filter(x=>x&&String(x.t||'').trim()); let words=0,secs=0,repeats=0; const seen=new Set();
  list.forEach(x=>{words+=wordsOf(x.t);secs+=partDur(x);String(x.t).split(/[.!؟\n]/).map(v=>v.trim().toLowerCase()).filter(v=>v.length>25).forEach(v=>{if(seen.has(v))repeats++;seen.add(v);});});
  const wpm=secs?Math.round(words/(secs/60)):0;
  const score=list.length?Math.max(0,Math.min(100,Math.round(100-Math.abs(wpm-140)/3-repeats*5))):0;
  return {parts:list.length,words,wpm,repeats,score,verdict:!list.length?'لا نص بعد':score>=85?'تفريغ متماسك الإيقاع':score>=65?'قابل للاستخدام — راجع التكرار/الإيقاع':'راجع التفريغ قبل بناء بطاقات منه'};
}
// Data-saver preference (Settings → توفير البيانات): when on, generation asks
// before downloads of 5MB+ (not only on cellular) — honored in run() below.
const dataSaverOn = () => { try { return __r('js/services/prefs.js').getPrefs().dataSaver === true; } catch (e) { return false; } };
function wavHeader(len, rate) {
  const b = new ArrayBuffer(44), v = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + len, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, len, true); return b;
}
// ---------- script (AI provider) ----------
const LANGS = { ar: ['العربية الفصحى المبسطة', 'Simple Arabic', 'اكتب بالعربية الفصحى المبسطة.'], sd: ['عامية سودانية', 'Sudanese dialect', 'اكتب بالعامية السودانية البسيطة المفهومة، كأن دكتور سوداني بيشرح لطالب، وأبقِ المصطلحات العلمية بالإنجليزية.'], eg: ['عامية مصرية', 'Egyptian dialect', 'اكتب بالعامية المصرية البسيطة وأبقِ المصطلحات العلمية بالإنجليزية.'], en: ['English', 'English', 'Write in clear English.'] };
const PROMPT_AR = 'اشرح هذا المحتوى كأنك دكتور شاطر بيشرح لطالب طب. ابدأ من الأساس وتدرّج للتفاصيل، بتبسيط وأمثلة سريرية. لا تقرأ النص حرفياً، بل فسّره بكلامك. ركّز على النقاط المهمة للامتحان ونبّه عليها بعبارة مثل «ركّز هنا». كرّر الفكرة الأساسية بصيغة مختلفة. اربط الأجزاء ببعضها. اذكر المصطلحات الإنجليزية الطبية كما هي مع شرحها. في آخر كل فصل لخّص أهم نقاطه في جملتين أو ثلاث.';
const PROMPT_EN = 'Explain this content like a great professor teaching a medical student. Start from the basics and build up to the details, simply and with clinical examples. Do not read the text word for word: explain it in your own words. Stress what is likely to be examined ("focus here"), restate key ideas differently, link the parts together, keep medical terms with a short explanation, and end each chapter with a two or three sentence summary.';
const SYSTEM = 'You write a spoken lecture that will be read aloud by a text-to-speech voice. Output plain spoken text only: no Markdown, no bullet symbols, no headings, no stage directions, no emojis. Write numbers and abbreviations the way they are pronounced. Keep English medical terms in Latin letters. Stay faithful to the source and never invent facts that it does not support.';
// ---------- Opus compression (WebCodecs + Ogg muxing). Falls back to WAV when unsupported ----------
const CRC_T = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let r = (i << 24) >>> 0; for (let j = 0; j < 8; j++) r = (r & 0x80000000) ? (((r << 1) ^ 0x04c11db7) >>> 0) : ((r << 1) >>> 0); t[i] = r; } return t; })();
const crc32 = (u) => { let c = 0; for (let i = 0; i < u.length; i++) c = (((c << 8) >>> 0) ^ CRC_T[((c >>> 24) ^ u[i]) & 255]) >>> 0; return c >>> 0; };
const cat = (arrs) => { const n = arrs.reduce((s, a) => s + a.length, 0), o = new Uint8Array(n); let k = 0; for (const a of arrs) { o.set(a, k); k += a.length; } return o; };
function oggPage(flags, gran, seq, segs, body) {
  const h = new Uint8Array(27 + segs.length + body.length), v = new DataView(h.buffer);
  h.set([79, 103, 103, 83, 0, flags], 0); v.setUint32(6, gran % 4294967296, true); v.setUint32(10, Math.floor(gran / 4294967296), true); v.setUint32(14, 1, true); v.setUint32(18, seq, true); h[26] = segs.length; h.set(segs, 27); h.set(body, 27 + segs.length); v.setUint32(22, crc32(h), true); return h;
}
const lace = (pk) => { const s = []; let n = pk.length; while (n >= 255) { s.push(255); n -= 255; } s.push(n); return s; };
const isOgg = (u) => u.length >= 4 && u[0] === 79 && u[1] === 103 && u[2] === 103 && u[3] === 83;
async function toOpus(wav) {
  try {
    if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return null;
    const cfg = { codec: 'opus', sampleRate: RATE, numberOfChannels: 1, bitrate: 32000 };
    const sup = await AudioEncoder.isConfigSupported(cfg); if (!sup || !sup.supported) return null;
    const i16 = new Int16Array((await wav.arrayBuffer()).slice(44)); if (!i16.length) return null; const f32 = new Float32Array(i16.length); for (let i = 0; i < i16.length; i++) f32[i] = i16[i] / 32768;
    const pk = []; let desc = null, err = null, total = 0;
    const enc = new AudioEncoder({ output: (c, m) => { const u = new Uint8Array(c.byteLength); c.copyTo(u); pk.push({ u, d: Math.round((c.duration || 20000) * 0.048) }); if (!desc && m && m.decoderConfig && m.decoderConfig.description) { const d = m.decoderConfig.description; desc = new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d); } }, error: (e) => { err = e; } });
    enc.configure(cfg);
    const FR = RATE * 2; for (let o = 0; o < f32.length; o += FR) { const part = f32.slice(o, Math.min(f32.length, o + FR)); enc.encode(new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: part.length, numberOfChannels: 1, timestamp: Math.round(o / RATE * 1e6), data: part })); while (enc.encodeQueueSize > 6) await wait(0); }
    await enc.flush(); enc.close(); if (err || !pk.length) return null;
    if (!desc || desc.length < 19) { desc = new Uint8Array(19); desc.set([79, 112, 117, 115, 72, 101, 97, 100, 1, 1, 56, 1], 0); new DataView(desc.buffer).setUint32(12, RATE, true); }
    const tags = cat([new TextEncoder().encode('OpusTags'), new Uint8Array([4, 0, 0, 0]), new TextEncoder().encode('APEX'), new Uint8Array([0, 0, 0, 0])]);
    const pages = [oggPage(2, 0, 0, lace(desc), desc), oggPage(0, 0, 1, lace(tags), tags)]; let seq = 2;
    for (let i = 0; i < pk.length; i += 40) { const grp = pk.slice(i, i + 40); total += grp.reduce((s, x) => s + x.d, 0); const last = i + 40 >= pk.length; pages.push(oggPage(last ? 4 : 0, total, seq++, grp.flatMap((x) => lace(x.u)), cat(grp.map((x) => x.u)))); }
    return new Blob(pages, { type: 'audio/ogg; codecs=opus' });
  } catch (e) { return null; }
}
function oggParse(u) { const out = []; let o = 0; while (o + 27 <= u.length && isOgg(u.subarray(o))) { const n = u[o + 26], segs = Array.from(u.subarray(o + 27, o + 27 + n)), len = segs.reduce((a, b) => a + b, 0), v = new DataView(u.buffer, u.byteOffset + o); out.push({ flags: u[o + 5], gran: v.getUint32(6, true) + v.getUint32(10, true) * 4294967296, segs, body: u.subarray(o + 27 + n, o + 27 + n + len) }); o += 27 + n + len; } return out; }
async function oggMerge(blobs) {
  const pages = []; let seq = 0, off = 0, last = 0;
  for (let k = 0; k < blobs.length; k++) { const ps = oggParse(new Uint8Array(await blobs[k].arrayBuffer())); const body = k ? ps.slice(2) : ps; for (const p of body) { const eos = p.flags & 4; const fl = (p.flags & 2) | ((eos && k === blobs.length - 1) ? 4 : 0); const g = p.gran > 0 ? p.gran + off : 0; if (p.gran > 0) last = p.gran; pages.push(oggPage(fl, g, seq++, p.segs, p.body)); } off += last; last = 0; }
  return new Blob(pages, { type: 'audio/ogg' });
}
const perCall = (prov) => (prov === 'groq' ? 700 : prov === 'openrouter' ? 1100 : 1800);
const MARK = /^\s*\[(?:صفحة|page|slide|شريحة)\s*(\d+)\]/i;
const isHead = (l) => { const t = l.trim(); return t.length > 2 && t.length < 80 && !/[.!?؟۔:؛,،]$/.test(t) && !MARK.test(t); };
function plan(text, minutes, prov) {
  const total = minutes * SPEAK, per = perCall(prov);
  const n = Math.max(1, Math.ceil(total / per), Math.ceil(text.length / Math.max(4000, (AIK.budgetFor ? AIK.budgetFor(prov) : 14000) * 0.8)));
  const paras = text.split(/\n+/).filter((x) => x.trim()), goal = text.length / n, slices = []; let cur = '';
  for (const pr of paras) {
    const bound = MARK.test(pr) || isHead(pr);   // prefer cutting at page/slide markers or headings, forced cut at 1.3x
    if (slices.length < n - 1 && cur && ((cur.length >= goal * 0.8 && bound) || cur.length >= goal * 1.3)) { slices.push(cur); cur = ''; }
    cur += (cur ? '\n' : '') + pr;
  }
  if (cur) slices.push(cur);
  const w = Math.round(total / slices.length);
  return slices.map((sl) => { const ms = (sl.match(/^\s*\[(?:صفحة|page|slide|شريحة)\s*\d+\]/gim) || []).map((m) => m.replace(/\D/g, '')); return { src: sl, words: w, title: '', script: '', parts: [], refs: ms.length ? ms[0] + (ms.length > 1 ? '–' + ms[ms.length - 1] : '') : '' }; });
}

// ---- TTS pool (restored: was referenced but undefined, killing paid scripts) ----
function gKeys() {
  const raw = (window.ApexKeyPolicy && window.ApexKeyPolicy.getGeminiKey && window.ApexKeyPolicy.getGeminiKey()) || (AIK.getKey && AIK.getKey('gemini')) || '';
  return [...new Set(String(raw).split(/[\s,;،]+/).map((k) => k.replace(/[^\x21-\x7E]/g, '')).filter(Boolean))];
}
function poolStat(pool) {
  const ks = pool || [];
  return { live: ks.filter((k) => !k.dead).length, cooling: ks.filter((k) => k.coolUntil > Date.now()).length,
    invalid: ks.filter((k) => k.dead === 'invalid').length, quota: ks.filter((k) => k.dead === 'quota').length,
    limited: ks.filter((k) => k.dead === 'limited' || k.dead === 'perm').length };
}
async function ttsOnce(job, key, voice, signal, budget) {
  let last = null;
  for (const model of (MODELS.length ? MODELS : ['gemini-2.5-flash-preview-tts'])) {
    let res;
    try {
      /* Central gate paces/counts (5/min, 500/day); gemFetch classifies
         (403 perm/quota never dead) and cools the key. One attempt per
         model, all from the shared attempt budget. */
      const doFetch = (k) => fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
        method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': k },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Say clearly and calmly:\n\n' + job.t }] }],
          generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice || 'Kore' } } } } })
      });
      res = (AIK.gemFetch)
        ? await AIK.gemFetch(key, doFetch, { signal, rounds: 1, model, budget })
        : await doFetch(key);
    } catch (e) {
      if (e && (e.name === 'AbortError' || e.gemGate)) throw e;
      last = e;
      /* Model fallback ONLY when the model itself is unavailable;
         quota/perm/dead/rate stop here (another model burns the key). */
      if (!(['model', 'bad'].includes(e && e.gemClass) || ((e && e.status) === 404))) throw e;
      continue;
    }
    if (res.ok) {
      const j = await res.json();
      const part = (((j.candidates || [])[0] || {}).content || {}).parts?.find((x) => x.inlineData && x.inlineData.data);
      if (!part) { const e = new Error('no audio returned'); e.status = 0; e.code = 'parse'; throw e; }
      const bin = atob(part.inlineData.data), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return new Blob([wavHeader(u8.length, RATE), u8], { type: 'audio/wav' });
    }
    let msg = ''; try { msg = (await res.clone().json()).error.message || ''; } catch (e) {}
    last = new Error('HTTP ' + res.status + (msg ? ': ' + msg : '')); last.status = res.status; last.msg = msg;
    if (!((res.status === 404 || res.status === 400) && /model|not found|supported|modalit/i.test(msg))) throw last;
  }
  throw last || new Error('tts failed');
}
async function ttsRun(jobs, keys, opts) {
  opts = opts || {};
  const pool = (keys || []).map((k) => ({ k, tail: k.slice(-4), dead: null, ok: 0, coolUntil: 0, last: 0 }));
  /* Attempt budget: one per part + a small failure allowance. Model
     fallbacks and key rotations all spend from it; past it, nothing
     fires. Successes are the parts themselves, so a long lecture is
     never strangled, but a retry storm stops. */
  const budget = opts.budget || { left: jobs.length + 8, used: 0 };
  const queue = jobs.slice(); let failed = 0, lastErr = '', done = 0, inflight = 0;
  const held = [];
  const state = () => { if (opts.onState) opts.onState(poolStat(pool)); };
  state();
  async function worker(slot) {
    for (;;) {
      if (opts.signal && opts.signal.aborted) return;
      if (slot.dead) return;
      const job = queue.shift();
      if (!job) { if (!inflight) return; await wait(60); continue; }
      inflight++;
      try {
        const blob = await ttsOnce(job, slot.k, opts.voice, opts.signal, budget);
        slot.ok++;
        /* Hold-then-commit: the paid blob is committed locally with
           local retries; if saving still fails it is HELD (returned +
           kept by the caller) and never re-requested from Gemini. */
        let savedOk = false, saveErr = null;
        for (let t = 0; t < 3 && !savedOk; t++) {
          try { if (opts.onDone) await opts.onDone(job, blob); savedOk = true; }
          catch (e) { saveErr = e; if (t < 2) await wait(400 * (t + 1)); }
        }
        if (savedOk) done++;
        else { held.push({ job, blob, error: String((saveErr && saveErr.message) || saveErr || 'save failed') }); failed++; lastErr = held[held.length - 1].error.slice(0, 160); if (opts.onFail) await opts.onFail(job, L('الصوت اتولّد واتحجز عندك لكن الحفظ فشل — إعادة المحاولة تحفظه دون طلب جيمني جديد: ', 'Audio generated and held, but saving failed — retry saves it with no new Gemini request: ') + lastErr); }
      } catch (e) {
        if (e && e.name === 'AbortError') { queue.unshift(job); return; }
        const st = e && e.status, msg = String((e && (e.msg || e.message)) || ''), cls = e && e.gemClass;
        if (cls === 'daily' || (e && e.gemGate === 'daily')) slot.dead = 'quota';
        else if (cls === 'rate' || st === 429 || /quota|resource_exhausted/i.test(msg)) slot.dead = /per day|daily/i.test(msg) ? 'quota' : 'limited';
        else if (cls === 'dead' || st === 401 || /API_KEY_INVALID|api key not valid/i.test(msg)) slot.dead = 'invalid';
        else if (cls === 'perm' || st === 403) slot.dead = 'perm'; // permission: key not dead, do not label invalid
        lastErr = msg.slice(0, 160);
        /* Key-class failure: this part goes to another live key instead
           of failing outright (tried keys remembered, budget caps it). */
        job._tried = job._tried || new Set(); job._tried.add(slot.k);
        const otherLive = pool.some((x) => !x.dead && !job._tried.has(x.k));
        if (slot.dead && otherLive && !(e && e.gemGate === 'budget')) queue.push(job);
        else { failed++; if (opts.onFail) await opts.onFail(job, lastErr); }
        if (slot.dead) { state(); inflight--; return; }
      }
      inflight--;
      state();
    }
  }
  await Promise.all(pool.map((slot) => worker(slot)));
  const left = jobs.length - done;
  return { failed, left, held, budgetUsed: budget.used, lastErr, stat: poolStat(pool), keys: pool.map((k) => ({ dead: k.dead, ok: k.ok, tail: k.tail })) };
}

async function genOutline(p, signal, onStatus) {
  const N = p.chapters.length; if (N < 2) return;
  const _fc = AIK.featureCreds ? AIK.featureCreds('audio-lecture') : { provider: AIK.getProvider(), apiKey: AIK.getKey(AIK.getProvider()), model: AIK.getModel(AIK.getProvider()) }; const prov = _fc.provider, apiKey = _fc.apiKey, model = _fc.model;
  const digest = p.chapters.map((c, i) => '#' + (i + 1) + (c.refs ? ' [' + c.refs + ']' : '') + ': ' + c.src.slice(0, 450).replace(/\s+/g, ' ')).join('\n');
  const pr = 'OUTLINE\nPlan an audio lecture of exactly ' + N + ' chapters, one per numbered source section below, in the same order. Return ONLY a JSON array of ' + N + ' objects {"title": short chapter title, "points": 3-5 key points unique to that chapter (no overlap with other chapters)}. Use ' + (p.settings.lang === 'en' ? 'English' : 'Arabic') + ' for titles and points; keep English medical terms.\n\n' + digest;
  try {
    const raw = String(await AIK.callModel({ provider: prov, apiKey, model, system: 'You are a careful curriculum planner. Reply with valid JSON only.', prompt: pr, maxTokens: prov === 'groq' ? 2000 : 3500, signal, onStatus, zolai: { task: 'audio-outline', module: 'audio-lecture' } }));
    const a = raw.indexOf('['), b = raw.lastIndexOf(']'); const arr = JSON.parse(raw.slice(a, b + 1));
    if (Array.isArray(arr) && arr.length === N && arr.every((x) => x && typeof x.title === 'string')) p.outline = arr.map((x) => ({ title: x.title.slice(0, 100), points: (Array.isArray(x.points) ? x.points : []).slice(0, 6).map((q) => String(q).slice(0, 160)) }));
  } catch (e) { if (e && e.name === 'AbortError') throw e; /* outline is optional: continue without it */ }
}
const LATIN = (t) => [...new Set((String(t).match(/[A-Za-z][A-Za-z-]{3,}/g) || []).map((x) => x.toLowerCase()))];
function coverage(c) { const terms = LATIN(c.src); if (terms.length < 6) return null; const sc = String(c.script).toLowerCase(); return terms.filter((t) => sc.includes(t)).length / terms.length; }
async function genScript(p, ci, signal, onStatus) {
  const _fc = AIK.featureCreds ? AIK.featureCreds('audio-lecture') : { provider: AIK.getProvider(), apiKey: AIK.getKey(AIK.getProvider()), model: AIK.getModel(AIK.getProvider()) }; const prov = _fc.provider, apiKey = _fc.apiKey, model = _fc.model, c = p.chapters[ci], N = p.chapters.length;
  const prev = ci ? p.chapters[ci - 1].script.slice(-400) : ''; const ol = p.outline ? L('خطة المحاضرة كاملة (التزم بنقاط هذا الفصل فقط ولا تكرر نقاط غيره):', 'Full lecture plan (cover only this chapter\'s points; do not repeat other chapters\' points):') + '\n' + p.outline.map((x, i) => (i === ci ? '>> ' : '- ') + (i + 1) + '. ' + x.title + ' — ' + x.points.join('; ')).join('\n') + '\n' : ''; const lvl = p.settings.level ? L('مستوى الطالب: ', 'Student level: ') + p.settings.level + '. ' : '';
  const titles = p.chapters.slice(0, ci).map((x, i) => (i + 1) + '. ' + x.title).join(' | ');
  const prompt = `${p.settings.prompt}\n${lvl}${c.refs ? L('هذا الفصل يغطي الصفحات/الشرائح ', 'This chapter covers pages/slides ') + c.refs + '. ' : ''}${L('اعتمد على المصدر فقط ولا تخترع معلومات غير موجودة فيه.', 'Rely on the source only; do not invent facts that are not in it.')}\n${ol}\n${L('الفصل', 'Chapter')} ${ci + 1} / ${N}. ${titles ? L('الفصول السابقة: ', 'Previous chapters: ') + titles + '. ' : ''}\n${L('الطول المطلوب: حوالي', 'Target length: about')} ${c.words} ${L('كلمة (لا تقل عن', 'words (not fewer than')} ${Math.round(c.words * 0.85)}${L(' كلمة).', ').')}\n${ci === 0 ? L('ابدأ بمقدمة قصيرة.', 'Start with a short introduction.') : L('لا تكرر المقدمة، أكمل مباشرة.', 'Do not repeat the introduction; continue directly.')} ${ci === N - 1 ? L('اختم بملخص عام للمحاضرة كلها.', 'Finish with an overall summary.') : L('لا تختم الشرح كله، سيأتي فصل بعده.', 'Do not conclude the whole lecture; another chapter follows.')}\n${L('اكتب في السطر الأول: العنوان: ثم عنوان الفصل، ثم النص المنطوق.', 'On the first line write "Title: " plus the chapter title, then the spoken text.')}\n${prev ? L('نهاية الفصل السابق للاستمرارية: ', 'End of the previous chapter, for continuity: ') + prev + '\n' : ''}\n${L('المصدر', 'SOURCE')}:\n${c.src}`;
  const sys = SYSTEM + ' ' + LANGS[p.settings.lang][2];
  const call = (pr) => AIK.callModel({ provider: prov, apiKey, model, system: sys, prompt: pr, maxTokens: prov === 'groq' ? 2400 : prov === 'openrouter' ? 3800 : 9000, signal, onStatus, cont: true, zolai: { task: 'audio-script', module: 'audio-lecture' }, sourceRefs: c.refs ? [{ id: 'SRC', title: p.title || '', locator: 'pages/slides ' + c.refs }] : [] });
  let raw = String(await call(prompt)); const tm = raw.match(/^\s*(?:العنوان|Title)\s*[:：]\s*(.+)$/mi);
  let body = cleanScript(tm ? raw.replace(tm[0], '') : raw);
  for (let tryN = 0; tryN < 2 && wordsOf(body) < c.words * 0.85; tryN++) { try { const more = cleanScript((await call(`${L('وسّع هذا الشرح بتفاصيل وأمثلة أكثر من المصدر حتى يقارب', 'Expand this explanation with more detail and examples from the source to about')} ${c.words} ${L('كلمة، مع الحفاظ على الأسلوب ولا تضف عناوين. أعد النص كاملاً.', 'words, same style, no headings. Return the full text.')}\n\n${body}\n\n${L('المصدر', 'SOURCE')}:\n${c.src}`)).replace(/^\s*(?:العنوان|Title)\s*[:：].*$/mi, '')); if (wordsOf(more) > wordsOf(body)) body = more; else break; } catch (e) { if (e && e.name === 'AbortError') throw e; break; } }
  if (wordsOf(body) > c.words * 1.1) body = trimToWords(body, Math.ceil(c.words * 1.1)); // v10 respect chosen minutes locally
  c.title = (tm ? tm[1].trim().slice(0, 120) : '') || c.title || (L('الفصل ', 'Chapter ') + (ci + 1));
  c.script = body; c.parts = chunkText(body, PART).map((x) => ({ t: x, ok: false })); c.cov = coverage(c);
  return c; // paid text is assigned before return; caller saves it, retry never regenerates
}
const download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); };
const fmtMin = (m) => (m >= 60 ? Math.floor(m / 60) + L(' س ', ' h ') + (m % 60 ? m % 60 + L(' د', ' m') : '') : m + L(' دقيقة', ' min'));
// ---------- screens ----------
const AL_CSS_V2 = `
.card:has(#al-run),.card:has(#al-txt),.card:has(#al-tr){background:linear-gradient(180deg,#1b2747,#141e38);border:1px solid #2a3a66;border-radius:20px;padding:18px;box-shadow:0 12px 30px rgba(5,10,30,.35)}
.card:has(#al-run) .mut{color:#9fb0d8;font-size:13px;line-height:1.7}
.card:has(#al-run) .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
#al-run,#al-preview,#al-stop{border-radius:14px;padding:12px 18px;min-height:48px;font-weight:700;font-size:15px;border:1px solid #3a4f8a;background:#1f2d55;color:#fff;cursor:pointer;transition:transform .15s,background .2s,opacity .2s}
#al-run{background:linear-gradient(135deg,#8a6cf0,#6a4fd6);border-color:transparent;box-shadow:0 8px 20px rgba(118,86,214,.35)}
#al-stop{background:#3a1f2b;border-color:#7a3a4f;color:#ffd6dd}
#al-run:hover,#al-preview:hover,#al-stop:hover{transform:translateY(-1px)}
#al-run:disabled,#al-preview:disabled,#al-stop:disabled{opacity:.5;cursor:not-allowed;transform:none}
#al-quota{font-size:13px;line-height:1.8;color:#c8d3f0;background:#0f1a36;border:1px solid #223160;border-radius:14px;padding:12px 14px}
#al-msg{font-size:13px;line-height:1.7;color:#ffd58a;background:#33280f;border:1px solid #5a4818;border-radius:14px;padding:10px 12px}
#al-txt{background:#0f1a36;border:1px solid #223160;border-radius:16px;padding:16px;line-height:2;font-size:15px;color:#e8edff}
#al-seek{width:100%;height:8px;accent-color:#8a6cf0;cursor:pointer}
#al-time{font-variant-numeric:tabular-nums;color:#a9b6d9;font-size:13px}
#al-rate,#al-trsearch,#al-noteinput,#al-limit{border-radius:12px;border:1px solid #2c3d6b;background:#0f1a36;color:#e8edff;padding:10px 12px;font:inherit}
#al-prev,#al-play,#al-next{border-radius:14px;min-width:52px;min-height:48px;border:1px solid #2c3d6b;background:#1a2748;color:#fff;cursor:pointer;font-size:18px}
#al-play{background:linear-gradient(135deg,#8a6cf0,#6a4fd6);border-color:transparent}
.ch{border:1px solid #223160;border-radius:16px;background:#131d38;padding:12px 14px;transition:border-color .2s,background .2s}
.ch:hover{border-color:#5a4fb0;background:#16213f}
.ch .mut{color:#8fa0c9;font-size:12px;line-height:1.6}
.ch button{border-radius:12px;min-width:40px;min-height:40px;border:1px solid #2c3d6b;background:#1a2748;color:#e8edff;cursor:pointer;transition:border-color .2s}
.ch button:hover{border-color:#8a6cf0}
.ch button:focus-visible,#al-run:focus-visible,#al-seek:focus-visible{outline:2px solid #b9a6ff;outline-offset:2px}
`;
function style() { if (!document.getElementById('al-css')) document.head.append(E('style', { id: 'al-css' }, css)); if (!document.getElementById('al-css-v2')) document.head.append(E('style', { id: 'al-css-v2' }, AL_CSS_V2)); }
// Overflow (three-dot) menu: rare actions grouped, per APEX design system.
function alMenu(items, label) {
  const wrap = E('span', { style: 'position:relative;display:inline-flex' });
  const pop = E('div', { class: 'al-menu-pop', hidden: true, role: 'menu' }, items.filter(Boolean).map((it) => E('button', { type: 'button', class: 'al-menu-item' + (it.danger ? ' dng' : ''), role: 'menuitem', onclick: async () => { pop.hidden = true; await it.run(); } }, it.label)));
  const b = E('button', { type: 'button', 'aria-label': label || L('المزيد', 'More'), 'aria-haspopup': 'menu', title: label || L('المزيد', 'More'), onclick: (e) => { e.stopPropagation(); const open = pop.hidden; document.querySelectorAll('.al-menu-pop').forEach((x) => { x.hidden = true; }); pop.hidden = !open; } }, '⋯');
  wrap.append(b, pop);
  return wrap;
}
async function renderList(root) {
  style(); let list = (await P.all()); const q = { s: '', sort: 'new', lst: '', fav: false };
  const box = E('div', { style: 'display:flex;flex-direction:column;gap:12px' }); const down = (blob, n) => download(blob, n);
  const draw = () => {
    box.replaceChildren(...[...list].filter((p) => (!q.s || (p.title || '').toLowerCase().includes(q.s.toLowerCase())) && (!q.lst || p.list === q.lst) && (!q.fav || p.fav)).sort((a, b) => (q.sort === 'name' ? (a.title || '').localeCompare(b.title || '') : q.sort === 'dur' ? b.minutes - a.minutes : b.created - a.created)).map((p) => { const off = lectureOfflineState(p, navigator.onLine); return E('div', { class: 'card' }, E('b', null, (p.fav ? '★ ' : '') + p.title), E('div', { class: 'mut', role: 'status', 'data-offline-state': off.state }, L(off.labelAr, off.labelEn)), E('div', { class: 'mut' }, `${fmtMin(p.minutes)} · ${p.chapters.length} ${L('فصول', 'chapters')}` + (p.list ? ' · 📁 ' + p.list : '') + (p.chapters.some((c) => c.parts.some((x) => !x.ok)) ? ' · ' + L('الصوت ناقص/غير موجود', 'audio incomplete') : '')),
      E('div', { class: 'row' }, E('button', { class: 'pri', 'data-primary': '1', onclick: () => appGo('audiolec/' + p.id) }, L('فتح', 'Open')),
        alMenu([
          { label: (p.fav ? '★ ' : '☆ ') + L('مفضلة', 'Favorite'), run: async () => { p.fav = !p.fav; await P.put(p); draw(); } },
          { label: '✎ ' + L('إعادة تسمية', 'Rename'), run: async () => { const n = prompt(L('اسم جديد', 'New name'), p.title); if (n && n.trim()) { p.title = n.trim(); await P.put(p); draw(); } } },
          { label: '📁 ' + L('قائمة تشغيل', 'Playlist'), run: async () => { const n = prompt(L('اسم القائمة (فارغ = بدون)', 'List name (empty = none)'), p.list || ''); if (n !== null) { p.list = n.trim(); await P.put(p); list = await P.all(); draw(); renderFilter(); } } },
          { label: L('حذف', 'Delete'), danger: true, run: async () => { if (confirm(L('حذف هذا الشرح وصوته؟', 'Delete this lecture and its audio?'))) { await P.del(p.id); await A.delAll(p.id); appGo('audiolec'); } } }
        ], p.title))); }));
    if (!box.children.length) box.append(E('div', { class: 'mut' }, L('لا توجد شروح مطابقة. أنشئ أول واحد من محاضرة في مكتبتك.', 'Nothing matches. Create your first one from a lecture in your library.')));
  };
  const lstSel = E('select', { onchange: (e) => { q.lst = e.target.value; draw(); } });
  const renderFilter = () => lstSel.replaceChildren(E('option', { value: '' }, L('كل القوائم', 'All lists')), ...[...new Set(list.map((x) => x.list).filter(Boolean))].map((n) => E('option', { value: n, selected: n === q.lst }, n)));
  const si = await storageInfo();
  const netStatus = E('div', { class: 'mut', id: 'al-net-status', role: 'status', 'aria-live': 'polite' });
  const paintNet = () => { const on = navigator.onLine; const ready = list.filter((p) => lectureOfflineState(p, on).complete).length;
    netStatus.textContent = on
      ? L('متصل — التوليد متاح. محاضرات جاهزة أوفلاين: ', 'Online — generation available. Offline-ready lectures: ') + ready + '/' + list.length
      : L('أوفلاين الآن — التشغيل يعمل فقط للمحاضرات الجاهزة على الجهاز: ', 'Offline now — playback works only for lectures ready on this device: ') + ready + '/' + list.length; };
  paintNet();
  const onNet = () => { paintNet(); draw(); };
  window.addEventListener('online', onNet); window.addEventListener('offline', onNet);
  const persistBtn = E('button', { id: 'al-persist', onclick: async () => {
    try { const ok = navigator.storage && navigator.storage.persist ? await navigator.storage.persist() : false;
      toast(ok ? L('التخزين الدائم مفعّل: لن يحذف المتصفح الصوت تلقائيًا.', 'Persistent storage on: the browser will not auto-evict audio.')
               : L('المتصفح لم يمنح تخزينًا دائمًا؛ احتفظ بنسخة احتياطية.', 'Browser did not grant persistent storage; keep a backup.'), ok ? 'ok' : 'err');
    } catch (e) { toast(String((e && e.message) || e).slice(0, 160), 'err'); }
  } }, L('طلب تخزين دائم', 'Request persistent storage'));
  const bk = E('div', { class: 'card' }, E('b', null, L('التخزين والنسخ الاحتياطي', 'Storage & backup')), netStatus,
    E('div', { class: 'mut', id: 'al-storage' }, L('صوت الشروح: ', 'Lecture audio: ') + fmtB(si.ours) + (si.quota ? L(' · المستخدم ', ' · used ') + fmtB(si.usage) + L(' من ', ' of ') + fmtB(si.quota) : '') + L(' · تخزين دائم: ', ' · persistent: ') + (si.persisted ? L('نعم', 'yes') : L('لا', 'no'))),
    E('div', { class: 'mut' }, L('النسخة الاحتياطية الكاملة في APEX تحمل مشاريع الشرح والصوت معًا. زر الاستعادة هنا يقرأ مرآة النصوص فقط (بدون صوت) كحل احتياطي.', 'The full APEX backup carries audio-lecture projects and audio together. The restore button here reads the scripts-only mirror as a fallback.')),
    E('div', { class: 'row' }, persistBtn, E('button', { id: 'al-bk-save', onclick: async () => down(new Blob([JSON.stringify({ format: 'apex-audiolec-meta', v: 1, at: Date.now(), projects: await P.all() })], { type: 'application/json' }), 'apex-audio-lectures-data.json') }, L('حفظ ملف بيانات', 'Save data file')),
      E('label', { class: 'mut' }, L('استعادة من ملف', 'Restore from file'), E('input', { type: 'file', accept: '.json', id: 'al-bk-file', onchange: async (e) => { try { const f = e.target.files[0]; if (!f || f.size > 20 * 1024 * 1024) throw new Error('restore file too large'); const j = JSON.parse(await f.text()); const n = await restoreProjects(j.projects); toast(L('استُعيد ' + n + ' شرح (بدون صوت؛ اضغط «تابع التوليد» لإعادة الصوت)', n + ' restored (no audio; press Continue to rebuild audio)'), 'ok'); appGo('audiolec'); } catch (er) { toast(String(er.message || er), 'err'); } } })),
      E('button', { id: 'al-bk-app', onclick: async () => { try { const mm = await DB.kvGet('stats', 'audiolec:v1', null); if (!mm) { toast(L('لا توجد بيانات في نسخة التطبيق', 'No data in the app backup'), 'err'); return; } const n = await restoreProjects(mm.projects); toast(L('استُعيد ' + n + ' شرح (بدون صوت)', n + ' restored (no audio)'), 'ok'); if (n) appGo('audiolec'); } catch (er) { toast(String(er.message || er), 'err'); } } }, L('استعادة من نسخة APEX', 'Restore from APEX backup'))));
  root.append(E('div', { class: 'al' }, E('h2', null, '🎧 ' + L('الشرح الصوتي', 'Audio lectures')),
    E('button', { class: 'pri', 'data-primary': '1', id: 'al-new', onclick: () => appGo('audiolec/new') }, '+ ' + L('شرح صوتي جديد', 'New audio lecture')),
    E('div', { class: 'row' }, E('input', { id: 'al-search', placeholder: L('بحث…', 'Search…'), style: 'flex:1 1 140px', oninput: (e) => { q.s = e.target.value; draw(); } }),
      E('select', { onchange: (e) => { q.sort = e.target.value; draw(); } }, E('option', { value: 'new' }, L('الأحدث', 'Newest')), E('option', { value: 'name' }, L('الاسم', 'Name')), E('option', { value: 'dur' }, L('المدة', 'Length'))), lstSel,
      E('label', { class: 'mut' }, E('input', { type: 'checkbox', onchange: (e) => { q.fav = e.target.checked; draw(); } }), ' ★')), box, bk));
  renderFilter(); draw(); return () => { window.removeEventListener('online', onNet); window.removeEventListener('offline', onNet); };
}
// Shared-style source picker: searchable, sorted, cleaned names and a type badge per file.
function alSrcPicker(docs, chosen, onChange) {
  if (!document.getElementById('al-src-css')) {
    const st = document.createElement('style'); st.id = 'al-src-css';
    st.textContent = '.al-src{display:grid;gap:8px;margin-top:6px}.al-src-top{display:flex;gap:8px;align-items:center}.al-src-q{flex:1;padding:10px 12px;border-radius:12px;border:1px solid #2c3d6b;background:#0f1a36;color:inherit;font:inherit}.al-src-count{font-size:12px;opacity:.75;white-space:nowrap}.al-src-list{max-height:260px;overflow:auto;display:grid;gap:6px;padding:2px}.al-src-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:#0f1a36;border:1px solid #223160;cursor:pointer}.al-src-row:hover{border-color:#7656D6}.al-src-name{flex:1;font-size:14px;line-height:1.5}.al-src-kind{font-size:11px;font-weight:700;padding:3px 8px;border-radius:999px;color:#fff;white-space:nowrap}.k-pdf{background:#e0557a}.k-pptx{background:#e08a2a}.k-docx{background:#3b82f6}.k-txt{background:#10b981}.k-other{background:#64748b}';
    document.head.appendChild(st);
  }
  const clean = (n) => String(n || '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
  const KIND = { pdf: ['PDF', 'k-pdf'], pptx: ['PPTX', 'k-pptx'], docx: ['DOCX', 'k-docx'], txt: ['TXT', 'k-txt'] };
  const q = E('input', { type: 'search', class: 'al-src-q', placeholder: L('ابحث في مكتبتك', 'Search your library') });
  const count = E('span', { class: 'al-src-count' });
  const list = E('div', { class: 'al-src-list' });
  const sorted = docs.slice().sort((a, b) => clean(a.name).localeCompare(clean(b.name)));
  const showCount = () => { count.textContent = chosen.size ? chosen.size + ' ' + L('مختار', 'selected') : ''; };
  const draw = () => {
    list.innerHTML = ''; const term = q.value.trim().toLowerCase();
    sorted.filter((d) => !term || clean(d.name).toLowerCase().includes(term)).forEach((d) => {
      const k = KIND[d.kind] || [String(d.kind || 'file').toUpperCase(), 'k-other'];
      const box = E('input', { type: 'checkbox', checked: chosen.has(d.id), onchange: (e) => { e.target.checked ? chosen.add(d.id) : chosen.delete(d.id); showCount(); onChange(); } });
      list.append(E('label', { class: 'al-src-row' }, box, E('span', { class: 'al-src-name' }, clean(d.name)), E('span', { class: 'al-src-kind ' + k[1] }, k[0])));
    });
  };
  q.oninput = draw; showCount(); draw();
  return E('div', { class: 'al-src' }, E('div', { class: 'al-src-top' }, q, count), list);
}
async function renderNew(root, o) {
  style(); let docs = []; try { docs = (await DB.getAll('documents')).filter((d) => d.textCache && String(d.textCache).trim().length > 200); } catch (e) { /* ignore */ }
  const preset = window.__alPreset || []; window.__alPreset = null;
  const chosen = new Set(o && o.params && o.params.doc ? [o.params.doc] : preset); const est = E('div', { class: 'mut' });
  const title = E('input', { id: 'al-title', placeholder: L('عنوان الشرح', 'Title') }), paste = E('textarea', { id: 'al-paste', placeholder: L('أو الصق النص هنا…', 'Or paste text here…') });
  const mins = E('input', { id: 'al-min', type: 'number', min: 1, max: 300, placeholder: L('تلقائي حسب المصدر', 'Automatic') });
  const lang = E('select', { id: 'al-lang' }, ...Object.keys(LANGS).map((k) => E('option', { value: k }, L(LANGS[k][0], LANGS[k][1]))));
  if (getLang() !== 'ar') lang.value = 'en'; else lang.value = 'sd';
  const voice = E('select', { id: 'al-voice' }, ...VOICES.map((v) => E('option', { value: v }, v)));
  const prompt = E('textarea', { id: 'al-prompt', style: 'min-height:150px' }); const basePrompt = getLang() === 'ar' ? PROMPT_AR : PROMPT_EN; prompt.value = basePrompt;
  const TPL = [['deep', 'شرح معمّق', 'Deep explanation', ''], ['quick', 'مراجعة سريعة', 'Quick review', 'اجعل الشرح مراجعة سريعة مركّزة: النقاط الأهم فقط بإيجاز، بلا استطراد.'], ['story', 'قصة وتشبيهات', 'Story & analogies', 'اشرح بتشبيهات من الحياة اليومية وقصة حالة قصيرة تساعد على التذكر.'], ['exam', 'أسئلة امتحان', 'Exam questions', 'بعد كل فكرة أساسية اطرح سؤال امتحان قصير ثم أجب عنه، وركّز على ما يُسأل عنه عادة.']];
  const tpl = E('select', { id: 'al-tpl', onchange: () => { const t = TPL.find((x) => x[0] === tpl.value); prompt.value = basePrompt + (t && t[3] ? '\n' + t[3] : ''); } }, ...TPL.map((t) => E('option', { value: t[0] }, L(t[1], t[2]))));
  const level = E('select', { id: 'al-level' }, ...[['', 'عام', 'General'], ['سنة أولى طب', 'سنة أولى', 'Year 1'], ['سنوات ما قبل الإكلينيكي', 'ما قبل الإكلينيكي', 'Pre-clinical'], ['سنوات إكلينيكية', 'إكلينيكي', 'Clinical'], ['امتياز / امتحان تخصص', 'امتياز/تخصص', 'Intern / board prep']].map((x) => E('option', { value: x[0] }, L(x[1], x[2]))));
  let saved = []; try { saved = JSON.parse(localStorage.getItem('al_saved_prompts') || '[]'); } catch (e) { saved = []; }
  const savedSel = E('select', { id: 'al-saved', onchange: () => { const x = saved[Number(savedSel.value)]; if (x) prompt.value = x.text; } }, E('option', { value: '' }, L('— برومبتاتي المحفوظة —', '— My saved prompts —')), ...saved.map((x, i) => E('option', { value: String(i) }, x.name)));
  const saveName = E('input', { id: 'al-savename', placeholder: L('اسم للحفظ', 'Name') });
  const saveBtn = E('button', { id: 'al-savebtn', onclick: () => { const n = saveName.value.trim(); if (!n || !prompt.value.trim()) return; saved = saved.filter((x) => x.name !== n).concat([{ name: n, text: prompt.value }]).slice(-20); try { localStorage.setItem('al_saved_prompts', JSON.stringify(saved)); toast(L('تم حفظ البرومبت', 'Prompt saved'), 'ok'); } catch (e) { toast(L('تعذّر الحفظ', 'Could not save'), 'err'); } } }, L('حفظ البرومبت', 'Save prompt'));
  const pf = E('input', { id: 'al-pfrom', type: 'number', min: 1, placeholder: L('من صفحة/شريحة', 'From page/slide') }), pt = E('input', { id: 'al-pto', type: 'number', min: 1, placeholder: L('إلى صفحة/شريحة', 'To page/slide') });
  const rf = (t) => rangeFilter(t, Number(pf.value) || 0, Number(pt.value) || 0);
  const srcText = () => docs.filter((d) => chosen.has(d.id)).map((d) => d.name + '\n' + rf(d.textCache)).concat(paste.value.trim() ? [paste.value.trim()] : []).join('\n\n');
  const upd = () => { const n = srcText().length; est.textContent = n ? `${L('حجم المصدر', 'Source')}: ${n.toLocaleString()} ${L('حرف', 'chars')} · ${L('الزمن المتوقع', 'Estimated length')}: ${fmtMin(Number(mins.value) || autoMinutes(n))}` : L('اختر مصدراً أو الصق نصاً', 'Choose a source or paste text'); };
  paste.addEventListener('input', upd); mins.addEventListener('input', upd); pf.addEventListener('input', upd); pt.addEventListener('input', upd);
  const go = E('button', { class: 'pri', id: 'al-go', onclick: async () => {
    const text = cleanScript(srcText()); if (text.length < 200) return toast(L('المصدر قصير أو فارغ', 'Source is empty or too short'), 'err');
    const minutes = clamp(Number(mins.value) || autoMinutes(text.length), 1, 300), prov = AIK.getProvider();
    const p = { id: 'al' + Date.now().toString(36), created: Date.now(), title: title.value.trim() || (docs.find((d) => chosen.has(d.id)) || {}).name || L('شرح صوتي', 'Audio lecture'), minutes, settings: { lang: lang.value, voice: voice.value, level: level.value, template: tpl.value, prompt: prompt.value.trim() || PROMPT_AR }, chapters: plan(text, minutes, prov) };
    await P.put(p); window.__alAuto = p.id; appGo('audiolec/' + p.id);
  } }, L('ابدأ التوليد', 'Start'));
  const batch = E('button', { id: 'al-batch', onclick: async () => {
    const sel = docs.filter((d) => chosen.has(d.id)); if (sel.length < 2) return toast(L('اختر ملفين أو أكثر من مكتبتك', 'Choose two or more files from your library'), 'err');
    if (!(await askOk(L('سيُرسَل نص كل ملف (على شكل مقاطع) إلى مزود الذكاء الاصطناعي لكتابة شرحه، ثم النصوص إلى Gemini لتحويلها لصوت. سيُنشأ شرح منفصل لكل ملف ويُولَّد تباعاً. هل توافق؟', 'Each file\'s text will be sent to your AI provider to write its explanation, then to Gemini for audio. A separate lecture is created per file and generated one after another. Agree?')))) return;
    const prov = AIK.getProvider(), made = [];
    for (const d of sel) { const text = cleanScript(d.name + '\n' + rf(d.textCache)); if (text.length < 200) continue; const minutes = clamp(Number(mins.value) || autoMinutes(text.length), 1, 300);
      const p = { id: 'al' + Date.now().toString(36) + made.length, created: Date.now() + made.length, consent: true, title: d.name, minutes, settings: { lang: lang.value, voice: voice.value, level: level.value, template: tpl.value, prompt: prompt.value.trim() || PROMPT_AR }, chapters: plan(text, minutes, prov) }; await P.put(p); made.push(p.id); }
    if (!made.length) return toast(L('الملفات المختارة قصيرة أو فارغة', 'The chosen files are too short or empty'), 'err');
    window.__alQueue = made.slice(1); window.__alAuto = made[0]; toast(L('أُنشئ ' + made.length + ' شرحاً. يبدأ الأول الآن والبقية تباعاً (ابقَ التطبيق مفتوحاً).', made.length + ' lectures created. The first starts now, the rest follow (keep the app open).'), 'ok'); appGo('audiolec/' + made[0]);
  } }, L('شرح منفصل لكل ملف (تباعاً)', 'Separate lecture per file (one after another)'));
  root.append(E('div', { class: 'al' }, E('h2', null, L('شرح صوتي جديد', 'New audio lecture')),
    E('div', { class: 'card' }, E('label', null, L('العنوان', 'Title'), title),
      docs.length ? E('label', null, L('من مكتبتك', 'From your library'), alSrcPicker(docs, chosen, upd)) : null, paste, est),
    E('div', { class: 'card' }, E('label', null, L('زمن الشرح بالدقائق (اتركه فارغاً ليُحسب من حجم المصدر)', 'Length in minutes (leave empty to size it from the source)'), mins), E('div', { class: 'row' }, E('label', null, L('اللغة', 'Language'), lang), E('label', null, L('الصوت', 'Voice'), voice)), E('div', { class: 'row' }, pf, pt)),
    E('div', { class: 'card' }, E('div', { class: 'row' }, E('label', null, L('قالب', 'Template'), tpl), E('label', null, L('المستوى', 'Level'), level)), E('label', null, L('البرومبت (أسلوب الشرح) — عدّله كما تريد', 'Prompt (explanation style) — edit freely'), prompt), E('div', { class: 'row' }, savedSel, saveName, saveBtn)),
    go, docs.length > 1 ? batch : null, E('button', { onclick: () => appGo('audiolec') }, L('رجوع', 'Back')))); upd(); return () => {};
}
async function renderProject(root, id) {
  style(); const p = await P.get(id); if (!p) { appGo('audiolec'); return () => {}; }
  const flat = () => p.chapters.flatMap((c, ci) => c.parts.map((x, pi) => ({ ci, pi, t: x.t, ok: x.ok, dur: x.dur })));
  let keyMsg = '', cur = 0, off0 = 0, playing = false, rate = 1, url = null, tok = 0, ctl = null, running = false, sleepT = null, wl = null;
  const PA = window.ApexPersistentAudio || null; const audio = PA ? PA.element() : new Audio(), prog = E('div', { class: 'card' }), chs = E('div', { style: 'display:flex;flex-direction:column;gap:6px' }), pl = E('div', { class: 'card' });
  try { const sp = JSON.parse(localStorage.getItem('al_pos_' + id) || '0'); if (typeof sp === 'number') cur = sp; else if (sp) { cur = sp.c || 0; off0 = sp.t || 0; } } catch (e) { /* ignore */ }
  if (PA) { const c0 = PA.current(); if (c0 && c0.id.indexOf('al:' + id + ':') === 0) { playing = !!c0.playing; const n0 = Number(c0.id.split(':').pop()); if (Number.isFinite(n0)) cur = n0; } }
  const save = () => P.put(p).then(() => true).catch(() => false); // false = NOT saved; callers must not claim success
  const totals = () => { const f = flat(), sc = p.chapters.filter((c) => c.script).length; return { sc, parts: f.length, ok: f.filter((x) => x.ok).length }; };
  const quotaText = () => { const f = flat(); const need = f.length ? f.filter((x) => !x.ok).length : Math.ceil(p.minutes * SPEAK * 6 / PART); const u = usage().n, lim = ttsLimit(), nk = Math.max(1, gKeys().length); return L('طلبات الصوت المطلوبة: ', 'Audio requests needed: ') + need + L(' · استُعمل اليوم على هذا الجهاز: ', ' · used today on this device: ') + u + L(' · الحد اليومي لكل مفتاح (تقديري، غير مؤكد): ', ' · daily limit per key (estimate, unconfirmed): ') + lim + (need + u > lim * nk ? L(' ⚠ قد لا تكفي حصة اليوم؛ سيُستأنف لاحقاً.', ' ⚠ today\'s quota may not suffice; resume later.') : ''); };
  const paintProg = (msg) => { const t = totals(), N = p.chapters.length, pct = running || t.sc ? Math.round(((t.sc / N) * 0.4 + (t.parts ? (t.ok / t.parts) * 0.6 : 0)) * 100) : 0;
    prog.replaceChildren(...[E('b', null, p.title), E('div', { class: 'mut' }, `${fmtMin(p.minutes)} · ${L('نص', 'Script')} ${t.sc}/${N} · ${L('صوت', 'Audio')} ${t.ok}/${t.parts || '—'}`), E('div', { class: 'mut', id: 'al-quota' }, quotaText()), E('div', { class: 'bar' }, E('i', { style: 'width:' + pct + '%' })), (msg || keyMsg) ? E('div', { id: 'al-msg' }, msg || keyMsg) : null,
      E('div', { class: 'row' }, (running || ACTIVE.has(id)) ? E('button', { id: 'al-stop', onclick: () => { setAuto(false); clearTimeout(retryTimer); retryTimer = null; const c2 = ABORTS[id] || ctl; if (c2) c2.abort(); } }, L('إيقاف', 'Stop')) : E('button', { class: 'pri', id: 'al-run', onclick: () => run() }, t.sc < N || t.ok < t.parts ? L('تابع التوليد', 'Continue') : L('أعد الصوت', 'Rebuild audio'), ''), (running || ACTIVE.has(id)) ? null : E('button', { id: 'al-preview', onclick: () => run({ only: 1 }) }, L('معاينة (جزء واحد)', 'Preview (1 part)')), E('label', { class: 'mut' }, L('حد الطلبات اليومي', 'Daily request limit'), E('input', { id: 'al-limit', type: 'number', min: 1, value: ttsLimit(), style: 'width:90px', onchange: (e) => { try { localStorage.setItem('al_tts_limit', String(Number(e.target.value) || 100)); } catch (e2) { /* ignore */ } paintProg(); } })), alMenu([
          { label: L('تنزيل الصوت', 'Download audio'), run: exportWav },
          { label: L('تنزيل النص', 'Download text'), run: exportTxt },
          { label: L('رجوع إلى القائمة', 'Back to list'), run: () => appGo('audiolec') }
        ]))].filter(Boolean)); };
  const paintCh = () => { const f = flat(); chs.replaceChildren(...p.chapters.map((c, ci) => { const first = f.findIndex((x) => x.ci === ci), on = cur >= first && first >= 0 && f[cur] && f[cur].ci === ci; return E('div', { class: 'ch' + (on ? ' on' : '') }, E('span', null, (ci + 1) + '. ' + (c.title || L('لم يُكتب بعد', 'not written yet')) + (c.parts.length ? ` · ${c.parts.filter((x) => x.ok).length}/${c.parts.length} 🔊` : '')), E('span', { class: 'mut' }, c.parts.length ? mmss(c.parts.reduce((a, x) => a + pdur(x), 0)) : ''), c.parts.length ? E('button', { 'aria-label': L('تشغيل الفصل', 'Play chapter'), onclick: () => { cur = first; playing = true; startPart(); } }, '▶') : null, (c.script || c.parts.length) ? alMenu([
          c.script ? { label: '✏️ ' + L('تعديل النص', 'Edit text'), run: () => editCh(ci) } : null,
          c.script ? { label: '🔄 ' + L('إعادة كتابة الفصل', 'Rewrite chapter'), run: () => regenCh(ci, 'script') } : null,
          c.parts.length ? { label: '🔊 ' + L('إعادة توليد صوت الفصل', 'Regenerate chapter audio'), run: () => regenCh(ci, 'audio') } : null
        ]) : null); })); };
  const paintPl = () => { const f = flat(), it = f[cur]; pl.replaceChildren(E('div', { class: 'txt', id: 'al-txt' }, it ? it.t : L('لا يوجد نص بعد', 'No text yet')),
    E('input', { type: 'range', id: 'al-seek', min: 0, max: 1, value: 0, style: 'width:100%', 'aria-label': L('شريط التقدم', 'Seek'), oninput: () => { drag = true; const tm = document.getElementById('al-time'); if (tm) tm.textContent = mmss(Number(document.getElementById('al-seek').value)) + ' / ' + mmss(total()); }, onchange: () => { drag = false; seekAbs(Number(document.getElementById('al-seek').value)); } }), E('div', { class: 'mut', id: 'al-time', style: 'direction:ltr' }, '0:00 / 0:00'),
    E('div', { class: 'row' }, E('button', { id: 'al-prev', 'aria-label': L('السابق', 'Previous'), onclick: () => { cur = Math.max(0, cur - 1); playing = true; startPart(); } }, '⏮'), E('button', { class: 'pri', 'data-primary': '1', id: 'al-play', 'aria-label': L('تشغيل / إيقاف', 'Play / pause'), onclick: () => { if (playing) { playing = false; stopAll(); paintPl(); } else { playing = true; const o2 = off0; off0 = 0; startPart(o2); } } }, playing ? '⏸' : '▶'), E('button', { id: 'al-next', 'aria-label': L('التالي', 'Next'), onclick: () => { cur = Math.min(f.length - 1, cur + 1); playing = true; startPart(); } }, '⏭'),
      E('select', { id: 'al-rate', onchange: (e) => { rate = Number(e.target.value); audio.playbackRate = rate; } }, ...[0.75, 1, 1.25, 1.5, 1.75, 2].map((x) => E('option', { value: x, selected: x === rate }, x + '×'))),
      E('select', { onchange: (e) => { clearTimeout(sleepT); const m = Number(e.target.value); if (m) sleepT = setTimeout(() => { playing = false; stopAll(); paintPl(); }, m * 60000); } }, E('option', { value: 0 }, L('مؤقت النوم', 'Sleep timer')), ...[15, 30, 60].map((m) => E('option', { value: m }, m + L(' د', ' min')))))); tickUI(); };
  const pdur = partDur;
  const total = () => buildTimeline(flat()).total, before = (i) => buildTimeline(flat()).starts[i] || 0, pos = () => before(cur) + (audio.currentTime || 0);
  const mmss = (v) => { v = Math.max(0, Math.round(v)); const h = Math.floor(v / 3600), m = Math.floor(v % 3600 / 60), q = v % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(q).padStart(2, '0'); };
  let drag = false, lastSave = 0;
  function tickUI() {
    if (PA) { const c0 = PA.current(); if (c0 && c0.id.indexOf('al:' + id + ':') !== 0) return; }
    const T = total(), P0 = pos(), sk = document.getElementById('al-seek'), tm = document.getElementById('al-time');
    if (sk && !drag) { sk.max = String(Math.max(1, Math.round(T))); sk.value = String(Math.round(P0)); }
    if (tm && !drag) tm.textContent = mmss(P0) + ' / ' + mmss(T) + ' · -' + mmss(T - P0);
    if (Date.now() - lastSave > 5000) { lastSave = Date.now(); try { localStorage.setItem('al_pos_' + id, JSON.stringify({ c: cur, t: audio.currentTime || 0 })); } catch (e) { /* ignore */ } }
    try { if (navigator.mediaSession && navigator.mediaSession.setPositionState && T > 0) navigator.mediaSession.setPositionState({ duration: T, position: clamp(P0, 0, T), playbackRate: rate || 1 }); } catch (e) { /* ignore */ }
  }
  audio.addEventListener('timeupdate', tickUI);
  async function seekAbs(sec) { const f = flat(); if (!f.length) return; const s = seekPart(f, sec); cur = s.index; playing = true; await startPart(s.offset); }
  const stopAll = () => { tok++; try { if (PA) { const c0 = PA.current(); if (c0 && c0.id.indexOf('al:' + id + ':') === 0) PA.pause(); } else audio.pause(); } catch (e) { /* ignore */ } try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } };
  async function startPart(off) {
    const f = flat(), my = ++tok; stopAll(); tok = my; if (cur >= f.length) { playing = false; cur = 0; paintPl(); return; }
    try { localStorage.setItem('al_pos_' + id, JSON.stringify({ c: cur, t: off || 0 })); } catch (e) { /* ignore */ } const it = f[cur]; paintPl(); paintCh();
    const blob = it.ok ? await A.get(akey(p, it)) : null; if (my !== tok) return;
    const next = () => { if (my === tok && playing) { cur++; startPart(); } };
    if (blob) { if (PA) { PA.load({ id: 'al:' + id + ':' + cur, title: p.title, route: 'audiolec/' + id, blob, autoplay: true, onEnded: next }); audio.playbackRate = rate; if (off > 0) audio.addEventListener('loadedmetadata', () => { try { audio.currentTime = off; } catch (e) { /* ignore */ } }, { once: true }); } else { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); audio.src = url; audio.playbackRate = rate; if (off > 0) audio.addEventListener('loadedmetadata', () => { try { audio.currentTime = off; } catch (e) { /* ignore */ } }, { once: true }); audio.onended = next; audio.play().catch(() => { playing = false; paintPl(); }); } }
    else if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(stripSpeakerTags(it.t)); u.lang = p.settings.lang === 'en' ? 'en-US' : 'ar-SA'; u.rate = rate; u.onend = next; u.onerror = next; speechSynthesis.speak(u); }
    else { playing = false; toast(L('لا يوجد صوت لهذا الجزء بعد', 'No audio for this part yet'), 'err'); paintPl(); }
  }
  try { if (navigator.mediaSession) { navigator.mediaSession.metadata = new MediaMetadata({ title: p.title, artist: 'APEX 27', album: L('شرح صوتي', 'Audio lecture'), artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] }); navigator.mediaSession.setActionHandler('play', () => { playing = true; startPart(); }); navigator.mediaSession.setActionHandler('pause', () => { playing = false; stopAll(); paintPl(); }); navigator.mediaSession.setActionHandler('nexttrack', () => { cur++; playing = true; startPart(); }); navigator.mediaSession.setActionHandler('previoustrack', () => { cur = Math.max(0, cur - 1); playing = true; startPart(); }); navigator.mediaSession.setActionHandler('seekbackward', () => seekAbs(Math.max(0, pos() - 10))); navigator.mediaSession.setActionHandler('seekforward', () => seekAbs(pos() + 10)); try { navigator.mediaSession.setActionHandler('seekto', (d) => seekAbs(d.seekTime || 0)); } catch (e2) { /* ignore */ } } } catch (e) { /* ignore */ }
  function editCh(ci) {
    const c = p.chapters[ci]; const ta = E('textarea', { id: 'al-edit', style: 'width:100%;min-height:50dvh' }); ta.value = c.script;
    const ov = E('div', { class: 'al-ov', role: 'dialog', 'aria-modal': 'true', style: 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px' });
    ov.append(E('div', { class: 'al', style: 'background:var(--surface,#fff);color:var(--text,#000);border-radius:12px;padding:14px;max-width:640px;width:100%;max-height:92dvh;overflow:auto' }, E('b', null, (ci + 1) + '. ' + c.title), ta,
      E('div', { class: 'mut' }, L('بعد الحفظ يلزم إعادة توليد صوت هذا الفصل (زر 🔊 أو «تابع التوليد»).', 'After saving, this chapter\'s audio must be regenerated (🔊 or Continue).')),
      E('div', { class: 'row', style: 'justify-content:flex-end' }, E('button', { onclick: () => ov.remove() }, L('إلغاء', 'Cancel')), E('button', { class: 'pri', id: 'al-edit-save', onclick: async () => { const t = cleanScript(ta.value); if (t.length < 20) return; c.script = t; c.edited = true; c.parts = chunkText(t, PART).map((x) => ({ t: x, ok: false })); await A.delCh(p.id, ci); await save(); ov.remove(); paintProg(); paintCh(); paintPl(); } }, L('حفظ', 'Save')))));
    document.body.append(ov);
  }
  async function regenCh(ci, what) {
    if (running || ACTIVE.has(id)) return toast(L('انتظر انتهاء التوليد الجاري أو أوقفه أولاً.', 'Wait for the current generation or stop it first.'), 'err');
    const c = p.chapters[ci]; await A.delCh(p.id, ci);
    if (what === 'script') { c.script = ''; c.parts = []; c.title = ''; } else c.parts.forEach((x) => { x.ok = false; delete x.dur; });
    await save(); paintProg(); paintCh(); paintPl(); run();
  }
  async function exportWav() {
    const bl = []; for (const it of flat()) { if (!it.ok) continue; const b = await A.get(akey(p, it)); if (b) bl.push(b); }
    if (!bl.length) return toast(L('لا يوجد صوت جاهز بعد', 'No audio ready yet'), 'err');
    const kinds = await Promise.all(bl.map(async (b) => isOgg(new Uint8Array(await b.slice(0, 4).arrayBuffer()))));
    if (kinds.every(Boolean)) return download(await oggMerge(bl), p.title + '.ogg');
    if (kinds.some(Boolean)) return toast(L('الأجزاء مختلطة (WAV وOpus). أعد توليد الصوت ثم نزّله.', 'Mixed WAV/Opus parts. Rebuild the audio, then download.'), 'err');
    download(new Blob([wavHeader(bl.reduce((s, b) => s + b.size - 44, 0), RATE), ...bl.map((b) => b.slice(44))], { type: 'audio/wav' }), p.title + '.wav');
  }
  const exportTxt = () => download(new Blob([p.title + '\n' + L('زولاي وجّه وتحقّق آليًا · النموذج ولّد المسودة · بلا مراجعة طبية بشرية', 'Directed and machine-checked by Zolai · model-generated draft · no human medical review') + '\n\n' + p.chapters.map((c, i) => (i + 1) + '. ' + c.title + (c.refs ? '\n' + L('المصدر: صفحات/شرائح ', 'Source: pages/slides ') + c.refs : '\n' + L('المصدر: بلا إحالات صفحات', 'Source: no page refs')) + (c.edited ? ' · ' + L('عُدّل يدويًا بعد التوليد', 'manually edited after generation') : '') + '\n\n' + c.script).join('\n\n\n')], { type: 'text/plain;charset=utf-8' }), p.title + '.txt');
  const notifyDone = () => { const t = totals(); if (t.sc < p.chapters.length || t.ok < t.parts) return; toast(L('اكتمل الشرح الصوتي: ', 'Audio lecture finished: ') + p.title, 'ok'); try { if (window.Notification && Notification.permission === 'granted') (navigator.serviceWorker ? navigator.serviceWorker.ready.then((r) => r.showNotification(L('اكتمل الشرح الصوتي', 'Audio lecture ready'), { body: p.title, icon: 'icon-192.png', dir: 'rtl', lang: 'ar' })) : Promise.reject(new Error('no sw'))).catch(() => { try { new Notification(L('اكتمل الشرح الصوتي', 'Audio lecture ready'), { body: p.title, icon: 'icon-192.png' }); } catch (e2) {} }); } catch (e) { /* ignore */ } };
  async function run(opts) {
    opts = opts || {}; setAuto(true);
    { const sc = await storageCheck(p.minutes); if (sc) { toast(sc, 'err'); return; } }
    if (running || ACTIVE.has(id)) { toast(L('التوليد جارٍ بالفعل (ربما في الخلفية).', 'Generation is already running (maybe in the background).'), 'err'); return; }
    if (!p.consent) { if (!(await askOk(L('سيُرسَل نص المصدر (على شكل مقاطع) إلى مزود الذكاء الاصطناعي الذي اخترته لكتابة الشرح، ثم نصوص الشرح إلى Gemini لتحويلها لصوت، بمفاتيحك أنت. هل توافق؟', 'The source text (in pieces) is sent to your chosen AI provider to write the script, then the script text to Gemini for voice, using your own keys. Do you agree?')))) return; p.consent = true; await save(); }
    running = true; ACTIVE.add(id); ctl = new AbortController(); ABORTS[id] = ctl; const sig = ctl.signal; paintProg(L('جارٍ العمل… يمكنك مغادرة الصفحة وسيستمر التوليد ما دام التطبيق مفتوحاً.', 'Working… you can leave this page; it keeps going while the app stays open.'));
    try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { /* ignore */ }
    try { if (navigator.wakeLock) wl = await navigator.wakeLock.request('screen'); } catch (e) { /* ignore */ }
    try {
      if (!opts.only && !p.outline && p.chapters.length > 1 && !p.chapters.some((x) => x.script)) { paintProg(L('أضع خطة المحاضرة…', 'Planning the lecture…')); await genOutline(p, sig, (m) => paintProg(m)); await save(); }
      const lim = opts.only ? 1 : p.chapters.length;
      for (let ci = 0; ci < lim; ci++) {
        if (p.chapters[ci].script) continue;
        paintProg(`${L('أكتب الفصل', 'Writing chapter')} ${ci + 1}/${p.chapters.length}…`);
        await genScript(p, ci, sig, (m) => paintProg(m)); await save(); paintCh(); paintPl();
      }
      const low = p.chapters.map((x, i) => (x.cov != null && x.cov < 0.35 ? i + 1 : 0)).filter(Boolean); if (low.length) toast(L('تغطية المصطلحات ضعيفة (تقدير تقريبي) في الفصول: ', 'Low term coverage (rough estimate) in chapters: ') + low.join(', '), 'err');
      const ks = gKeys();
      const ttsMuse = AIK.getFeatureProvider && AIK.getFeatureProvider('tts') === 'muse';
      if (ttsMuse) {
        // v5.331: voice by the user's own Muse (voice-message attachment per part), no Gemini key.
        if (await adoptStoredAudio(p)) { await save(); paintProg(); paintCh(); }
        let jobs = flat().filter((x) => !x.ok); if (opts.only) jobs = jobs.slice(0, 1);
        let doneN = 0;
        for (const j of jobs) {
          if (sig.aborted) break;
          paintProg(L('أطلب الصوت من Muse… ', 'Asking Muse for voice… ') + (doneN + 1) + '/' + jobs.length);
          const r = await window.ApexMuseRelay.ask('اقرأ النص التالي بصوت واضح وأرسله رسالة صوتية مرفقة فقط، بلا شرح:\n\n' + j.t, { signal: sig });
          const rep = r.reply || {};
          if (!rep.b64 || !/audio/.test(rep.att_mime || '')) throw new Error(L('لم يرجع Muse صوتًا لهذا الجزء؛ الرد في دردشته.', 'Muse returned no audio for this part; see its chat.'));
          const bin = atob(rep.b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          const blob = new Blob([u8], { type: rep.att_mime });
          await A.put(akey(p, j), blob);
          const pt = p.chapters[j.ci].parts[j.pi]; pt.ok = true; delete pt.failed; delete pt.err; pt.dur = 0;
          doneN++; await save(); paintProg(); paintCh(); tickUI();
        }
        if (doneN) toast(L('صوت Muse جاهز ✓', 'Muse voice ready ✓'), 'ok');
      }
      else if (!ks.length) { toast(L('للصوت أضف مفتاح Gemini في إعدادات الذكاء الاصطناعي، أو اختر Muse من إعدادات الذكاء. الآن يمكنك الاستماع بصوت الجهاز.', 'Add a Gemini key for voice, or choose Muse in AI settings. Meanwhile you can listen with the device voice.'), 'err'); }
      else {
        // Resume dedupe: adopt stored audio whose ok flag was lost, then queue
        // each remaining part exactly once (by storage key) so a part can never
        // be requested twice in one run.
        if (await adoptStoredAudio(p)) { await save(); paintProg(); paintCh(); }
        /* Held paid audio from a failed save: commit locally first,
           zero Gemini requests for these parts. */
        for (const [hk, hb] of [...HELD_AUDIO.entries()]) {
          if (!hk.startsWith(p.id + '|')) continue;
          try { await A.put(hk, (await toOpus(hb)) || hb); HELD_AUDIO.delete(hk); } catch (e) { /* stays held */ }
        }
        if (await adoptStoredAudio(p)) { await save(); paintProg(); paintCh(); }
        const seenJobs = new Set();
        let jobs = flat().filter((x) => !x.ok).filter((x) => { const k = akey(p, x); if (seenJobs.has(k)) return false; seenJobs.add(k); return true; });
        if (opts.only) jobs = jobs.slice(0, 1);
        const mb = Math.round(jobs.reduce((a, j) => a + wordsOf(j.t) / SPEAK * 60, 0) * 64000 / 1e6);   // 24 kHz x 16-bit PCM, base64 (x4/3): fixed by the API, cannot be compressed before download
        toast(L('تقدير تنزيل الصوت قبل البدء: حوالي ', 'Estimated audio download before starting: about ') + mb + ' MB (' + jobs.length + ' ' + L('أجزاء', 'parts') + L(' · ', ' · ') + ks.length + L(' مفاتيح تعمل معاً)', ' keys in parallel)'), 'ok');
        { const cn = navigator.connection || {}; const saver = dataSaverOn() || cn.saveData; const threshold = saver ? 5 : 20; if (jobs.length && mb >= threshold && (cn.type === 'cellular' || saver) && !(await askOk(L('أنت على بيانات الجوال (أو وضع توفير البيانات). التوليد سيحمّل حوالي ' + mb + ' ميجابايت من باقتك. هل تتابع؟ (الأفضل Wi-Fi)', 'You are on mobile data (or Data Saver). Generation will download about ' + mb + ' MB. Continue? (Wi-Fi is better)')))) jobs = []; }
        const keyLine = (s2) => { keyMsg = L('المفاتيح: ', 'Keys: ') + (s2.live - s2.cooling) + L(' تعمل الآن', ' active') + (s2.cooling ? ' · ' + s2.cooling + L(' راحة قصيرة', ' resting') : '') + (s2.invalid ? ' · ' + s2.invalid + L(' غير صالح', ' invalid') : '') + (s2.quota ? ' · ' + s2.quota + L(' بلغ الحد اليومي', ' at daily limit') : '') + (s2.limited ? ' · ' + s2.limited + L(' مقيَّد', ' limited') : ''); };
        const res = await ttsRun(jobs, ks, { signal: sig, voice: p.settings.voice, onState: (s2) => { keyLine(s2); paintProg(); }, onDone: async (j, b) => { const dur = Math.max(0, (b.size - 44) / (RATE * 2)); await A.put(akey(p, j), (await toOpus(b)) || b); const pt = p.chapters[j.ci].parts[j.pi]; pt.ok = true; delete pt.failed; delete pt.err; pt.dur = dur; if (!(await save())) { pt.ok = false; throw new Error(L('حُفظ الصوت لكن فشل حفظ حالة الشرح', 'Audio stored but lecture state save failed')); } paintProg(); paintCh(); tickUI(); }, onFail: async (j, msg) => { const pt = p.chapters[j.ci] && p.chapters[j.ci].parts[j.pi]; if (pt) { pt.failed = true; pt.err = String(msg || '').slice(0, 160); await save(); paintProg(); paintCh(); } } });
        const st2 = res.stat, bad = res.keys.filter((k) => k.dead === 'invalid').map((k) => '…' + k.tail);
        (res.held || []).forEach((h) => HELD_AUDIO.set(akey(p, h.job), h.blob));
        if (res.held && res.held.length) toast(L('⚠️ ' + res.held.length + ' جزء صوت اتولّد واتحجز عندك لكن حفظه فشل — اضغط «تابع التوليد» وسيُحفظ دون طلب جيمني جديد ودون حرق حصة.', '⚠️ ' + res.held.length + ' audio part(s) generated and held, but saving failed — press Continue and they save with no new Gemini request.'), 'err');
        if (bad.length) toast(L('تم تجاهل مفتاح غير صالح (لم يؤثر على الباقي): ', 'Ignored invalid key(s) (the others were not affected): ') + bad.join(', '), 'err');
        if (res.left && !sig.aborted && !st2.live) window.__alQueue = []; // nothing can run: do not start the next lecture
        if (st2.quota && !sig.aborted && !st2.live && autoOn()) { clearTimeout(retryTimer); retryTimer = setTimeout(() => { retryTimer = null; if (!running && !ACTIVE.has(id) && autoOn()) run(); }, AUTO_RETRY_MS); toast(L('بلغت المفاتيح الحد اليومي. سأعيد المحاولة تلقائياً كل 30 دقيقة ما دام التطبيق مفتوحاً.', 'Keys are at the daily limit. I will retry every 30 minutes while the app stays open.'), 'err'); }
        if (res.left && !sig.aborted && !st2.live) toast(st2.quota ? L('بلغت المفاتيح الحد اليومي. اضغط «تابع التوليد» لاحقاً أو أضف مفتاحاً من مشروع آخر.', 'All keys hit the daily limit. Press Continue later or add a key from another project.') : L('لا يوجد مفتاح صالح للعمل. تحقق من المفاتيح في إعدادات الذكاء الاصطناعي.', 'No usable key left. Check the keys in the AI settings.'), 'err');
        else if (res.failed && !sig.aborted) toast(L('تعذّر ' + res.failed + ' جزء من الصوت، والأجزاء الناجحة محفوظة: ', res.failed + ' audio part(s) failed; successful parts are saved: ') + res.lastErr, 'err');
        else if (opts.only && !sig.aborted) toast(L('المعاينة جاهزة: اضغط ▶ للاستماع قبل صرف باقي الحصة.', 'Preview ready: press ▶ before spending the rest of the quota.'), 'ok');
      }
    } catch (e) { if (!(e && e.name === 'AbortError')) toast(String(e && e.message || e).slice(0, 200), 'err'); }
    finally { running = false; ACTIVE.delete(id); delete ABORTS[id]; if (sig.aborted) { clearTimeout(retryTimer); retryTimer = null; } try { if (wl) wl.release(); } catch (e) { /* ignore */ } wl = null; paintProg(sig.aborted ? L('أُوقف. التقدم محفوظ.', 'Stopped. Progress is saved.') : ''); paintCh(); paintPl(); paintTr(); if (!sig.aborted && !opts.only) notifyDone(); }
    { const nx = (window.__alQueue || [])[0]; if (nx && !ctl.signal.aborted) { window.__alQueue.shift(); window.__alAuto = nx; toast(L('بدأ الشرح التالي في الطابور', 'Starting the next lecture in the queue'), 'ok'); appGo('audiolec/' + nx); } else if (ctl.signal.aborted) window.__alQueue = []; }
  }
  let wasBg = false, lastSnap = ''; const poll = setInterval(async () => { if (document.hidden) return; const act = ACTIVE.has(id); if (running || (!act && !wasBg)) return; wasBg = act; try { const f = await P.get(id); if (f) { Object.assign(p, f); const snap = JSON.stringify((p.chapters || []).map((c) => ({ t: c.title, s: !!c.sc, ok: (c.parts || []).map((x) => !!x.ok) }))); if (snap === lastSnap) return; lastSnap = snap; paintProg(act ? L('التوليد مستمر في الخلفية…', 'Running in the background…') : ''); paintCh(); paintPl(); paintTr(); } } catch (e) { /* ignore */ } }, 4000);
  // ---- v5.112: synchronized transcript (per audio part), search, notes/bookmarks, questions ----
  const trCard = E('div', { class: 'card', id: 'al-tr' }); const notesKey = 'al_notes_' + id; let notes = []; try { notes = JSON.parse(localStorage.getItem(notesKey) || '[]'); } catch (e) { notes = []; }
  const saveNotes = () => { try { localStorage.setItem(notesKey, JSON.stringify(notes)); } catch (e) { /* ignore */ } };
  let trEls = [], hits = [], hi = -1, curEl = null;
  function paintTr() {
    const f = flat(); trEls = []; const body = E('div', { class: 'txt', id: 'al-trbody', style: 'max-height:42vh;line-height:1.9;user-select:text;-webkit-user-select:text' });
    p.chapters.forEach((c, ci) => { if (!c.parts.length) return; body.append(E('div', { style: 'font-weight:700;margin:8px 0 2px' }, (ci + 1) + '. ' + (c.title || ''))); const para = E('p', { style: 'margin:0' }); c.parts.forEach((x, pi) => { const i = f.findIndex((z) => z.ci === ci && z.pi === pi); const el = E('span', { class: 'al-sg', 'data-i': i, style: 'cursor:pointer;border-radius:6px;padding:1px 2px', onclick: () => { cur = i; playing = true; startPart(); } }, x.t + ' '); trEls[i] = el; para.append(el); }); body.append(para); });
    const sIn = E('input', { id: 'al-trsearch', placeholder: L('بحث في النص…', 'Search transcript…'), style: 'flex:1 1 140px', oninput: () => { const s = sIn.value.trim().toLowerCase(); trEls.forEach((e) => e && (e.style.textDecoration = '')); hits = s ? trEls.filter((e) => e && e.textContent.toLowerCase().includes(s)) : []; hits.forEach((e) => { e.style.textDecoration = 'underline wavy orange'; }); hi = -1; cnt.textContent = s ? hits.length + L(' نتيجة', ' matches') : ''; }, onkeydown: (e) => { if (e.key === 'Enter' && hits.length) { hi = (hi + 1) % hits.length; hits[hi].click(); hits[hi].scrollIntoView({ block: 'center' }); } } }); const cnt = E('span', { class: 'mut' });
    const nIn = E('input', { id: 'al-noteinput', placeholder: L('ملاحظة عند هذه اللحظة…', 'Note at this moment…'), style: 'flex:1 1 140px' });
    const addNote = (type) => { const t = nIn.value.trim() || (type === 'bookmark' ? L('إشارة مرجعية', 'Bookmark') : ''); if (!t) return; notes.push({ id: Date.now().toString(36), c: cur, t: audio.currentTime || 0, type, text: t, pos: pos() }); saveNotes(); nIn.value = ''; paintNotes(); };
    const nBox = E('div', { id: 'al-notes' }); const paintNotes = () => nBox.replaceChildren(...notes.slice().sort((a, b) => a.pos - b.pos).map((n) => E('div', { class: 'ch' }, E('span', null, (n.type === 'bookmark' ? '🔖 ' : '📝 ') + mmss(n.pos) + ' — ' + n.text), E('span', { class: 'row' }, E('button', { onclick: () => { cur = n.c; playing = true; startPart(n.t); } }, '▶'), E('button', { onclick: () => { notes = notes.filter((x) => x.id !== n.id); saveNotes(); paintNotes(); } }, '✕'))))); paintNotes();
    const qa=transcriptQuality(f); trCard.replaceChildren(E('b', null, L('النص المتزامن (على مستوى المقطع الصوتي)', 'Synchronized transcript (per audio part)')), E('div',{class:'mut'},L('جودة النص: ','Transcript quality: ')+qa.score+'/100 — '+qa.verdict), E('div', { class: 'row' }, sIn, cnt), body, E('div', { class: 'row' }, nIn, E('button', { id: 'al-addnote', onclick: () => addNote('note') }, L('حفظ ملاحظة', 'Save note')), E('button', { title: L('إشارة مرجعية', 'Bookmark'), onclick: () => addNote('bookmark') }, '🔖'), E('button', { id: 'al-quiz', onclick: quiz }, L('أسئلة من الشرح', 'Questions from this lecture'))), nBox);
    hlTr();
  }
  function hlTr() { const e = trEls[cur]; if (e === curEl) return; if (curEl) { curEl.style.background = ''; curEl.style.outline = ''; } curEl = e || null; if (e) { e.style.background = 'var(--accent-soft)'; e.style.outline = '1px solid var(--accent)'; const body = document.getElementById('al-trbody'); if (body) { const r = e.getBoundingClientRect(), b = body.getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom) body.scrollTop += r.top - b.top - b.height / 3; } } }
  audio.addEventListener('timeupdate', hlTr); audio.addEventListener('play', hlTr);
  async function quiz() {
    const src = p.chapters.filter((c) => c.script).map((c) => c.title + ':\n' + c.script).join('\n\n').slice(0, 24000); if (!src) { toast(L('لا يوجد نص بعد', 'No text yet'), 'err'); return; }
    try { toast(L('جارٍ كتابة الأسئلة…', 'Writing questions…')); const _fc = AIK.featureCreds ? AIK.featureCreds('audio-lecture') : { provider: AIK.getProvider(), apiKey: AIK.getKey(AIK.getProvider()), model: AIK.getModel(AIK.getProvider()) }; const prov = _fc.provider, apiKey = _fc.apiKey, model = _fc.model;
      const raw = String(await AIK.callModel({ provider: prov, apiKey, model, system: 'Reply with a valid JSON array only.', prompt: 'From the lecture text below write 8 exam questions answerable ONLY from this text. JSON array of {"q":"...","a":"short answer"}. Same language as the text. Add no facts that are not in the text.\n\n' + src, maxTokens: 3000, zolai: { task: 'audio-quiz', module: 'audio-lecture' } }));
      const j = JSON.parse(raw.slice(raw.indexOf('['), raw.lastIndexOf(']') + 1)).filter((x) => x && x.q && x.a).slice(0, 20).map((x) => ({ q: String(x.q).slice(0, 1000), a: String(x.a).slice(0, 2000) })); if (!j.length) throw new Error(L('لم تُنتج أسئلة صالحة', 'No valid questions'));
      const ov = E('div', { style: 'position:fixed;inset:6% 4%;z-index:9999;overflow:auto;background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:14px;box-shadow:var(--shadow-lg)' }, E('b', null, L('أسئلة المراجعة', 'Review questions')), ...j.map((x, i) => E('div', { class: 'ch' }, E('span', null, (i + 1) + '. ' + x.q + ' — ', E('span', { class: 'mut' }, x.a)))),
        E('div', { class: 'row' }, E('button', { class: 'pri', onclick: async (ev) => { if (ev.currentTarget.disabled) return; ev.currentTarget.disabled = true; const { newSchedule } = __r('js/services/srs.js'); const deck = await DB.create('decks', { name: 'Audio — ' + p.title, parentId: null }, 'deck'); const now = Date.now(), esc = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])); for (const x of j) await DB.create('cards', { deckId: deck.id, noteId: DB.uid('note'), guid: DB.uid('g').slice(2), ord: 0, type: 'basic', fields: { front: esc(x.q), back: esc(x.a) }, tags: ['audio-lecture'], ...newSchedule(now) }, 'card'); toast(L('حُفظت البطاقات', 'Cards saved'), 'ok'); } }, L('حفظ كبطاقات', 'Save as flashcards')), E('button', { onclick: () => ov.remove() }, L('إغلاق', 'Close'))));
      document.body.append(ov); } catch (e) { toast(String(e && e.message || e).slice(0, 200), 'err'); }
  }
  root.append(E('div', { class: 'al' }, prog, pl, chs, trCard)); paintProg(); paintCh(); paintPl(); paintTr();
  if (window.__alAuto === id) { window.__alAuto = null; run(); }
  return () => { /* persistent audio keeps playing after leaving (Fariss); only speechSynthesis stops */ try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } clearTimeout(sleepT); clearInterval(poll); if (url) URL.revokeObjectURL(url); };
}
async function render(root, o) {
  const id = o && o.args && o.args[0];
  return id === 'new' ? renderNew(root, o) : id ? renderProject(root, id) : renderList(root);
}
// Test hooks (round 2): exposed only when the harness asks for them; the app
// never sets __APEX_TEST_HOOKS__, so production behaviour is unchanged.
if (typeof globalThis !== 'undefined' && globalThis.__APEX_TEST_HOOKS__) {
  globalThis.__APEX_TEST_HOOKS__.audio = { chunkText, stripSpeakerTags, cleanScript, plan, partDur, buildTimeline, seekPart, wordsOf, transcriptQuality, trimToWords, lectureOfflineState, autoMinutes, wavHeader, ttsRun, poolStat, adoptStoredAudio, restoreProjects, P, A, akey, SPEAK, PART, RATE, AUTO_RETRY_MS, _setDb: (db) => { _db = db; } };
}
};
