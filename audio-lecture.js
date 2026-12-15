/* APEX Audio Lectures v5.108 - long spoken explanation (script by the AI provider, voice by the student's own Gemini key) */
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
const MODELS = ['gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function E(tag, a, ...kids) {
  const el = document.createElement(tag);
  if (a) for (const [k, v] of Object.entries(a)) { if (v == null || v === false) continue; if (k === 'class') el.className = v; else if (k === 'style') el.style.cssText = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'value') el.value = v; else el.setAttribute(k, v === true ? '' : v); }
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
const P = { all: () => tx('projects', 'readonly', (s) => s.getAll()), get: (id) => tx('projects', 'readonly', (s) => s.get(id)), put: (p) => tx('projects', 'readwrite', (s) => s.put(JSON.parse(JSON.stringify(p)))), del: (id) => tx('projects', 'readwrite', (s) => s.delete(id)) };
const A = { get: (k) => tx('audio', 'readonly', (s) => s.get(k)), put: (k, b) => tx('audio', 'readwrite', (s) => s.put(b, k)), delAll: (pid) => tx('audio', 'readwrite', (s) => s.delete(IDBKeyRange.bound(pid + '|', pid + '|\uffff'))) };
const akey = (p, it) => p.id + '|' + it.ci + '|' + it.pi;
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
const wordsOf = (t) => (String(t).match(/\S+/g) || []).length;
const autoMinutes = (chars) => clamp(Math.round((chars / 6) / SPEAK * 1.6), 10, 240);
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
const perCall = (prov) => (prov === 'groq' ? 700 : prov === 'openrouter' ? 1100 : 1800);
function plan(text, minutes, prov) {
  const total = minutes * SPEAK, per = perCall(prov);
  const n = Math.max(1, Math.ceil(total / per), Math.ceil(text.length / Math.max(4000, (AIK.budgetFor ? AIK.budgetFor(prov) : 14000) * 0.8)));
  const paras = text.split(/\n+/).filter((x) => x.trim()), goal = text.length / n, slices = []; let cur = '';
  for (const pr of paras) { cur += (cur ? '\n' : '') + pr; if (cur.length >= goal && slices.length < n - 1) { slices.push(cur); cur = ''; } }
  if (cur) slices.push(cur);
  const w = Math.round(total / slices.length);
  return slices.map((s, i) => ({ src: s, words: w, title: '', script: '', parts: [] }));
}
async function genScript(p, ci, signal, onStatus) {
  const prov = AIK.getProvider(), apiKey = AIK.getKey(prov), model = AIK.getModel(prov), c = p.chapters[ci], N = p.chapters.length;
  const prev = ci ? p.chapters[ci - 1].script.slice(-400) : '';
  const titles = p.chapters.slice(0, ci).map((x, i) => (i + 1) + '. ' + x.title).join(' | ');
  const prompt = `${p.settings.prompt}\n\n${L('الفصل', 'Chapter')} ${ci + 1} / ${N}. ${titles ? L('الفصول السابقة: ', 'Previous chapters: ') + titles + '. ' : ''}\n${L('الطول المطلوب: حوالي', 'Target length: about')} ${c.words} ${L('كلمة (لا تقل عن', 'words (not fewer than')} ${Math.round(c.words * 0.85)}${L(' كلمة).', ').')}\n${ci === 0 ? L('ابدأ بمقدمة قصيرة.', 'Start with a short introduction.') : L('لا تكرر المقدمة، أكمل مباشرة.', 'Do not repeat the introduction; continue directly.')} ${ci === N - 1 ? L('اختم بملخص عام للمحاضرة كلها.', 'Finish with an overall summary.') : L('لا تختم الشرح كله، سيأتي فصل بعده.', 'Do not conclude the whole lecture; another chapter follows.')}\n${L('اكتب في السطر الأول: العنوان: ثم عنوان الفصل، ثم النص المنطوق.', 'On the first line write "Title: " plus the chapter title, then the spoken text.')}\n${prev ? L('نهاية الفصل السابق للاستمرارية: ', 'End of the previous chapter, for continuity: ') + prev + '\n' : ''}\n${L('المصدر', 'SOURCE')}:\n${c.src}`;
  const sys = SYSTEM + ' ' + LANGS[p.settings.lang][2];
  const call = (pr) => AIK.callModel({ provider: prov, apiKey, model, system: sys, prompt: pr, maxTokens: prov === 'groq' ? 2400 : prov === 'openrouter' ? 3800 : 9000, signal, onStatus, cont: true });
  let raw = String(await call(prompt)); const tm = raw.match(/^\s*(?:العنوان|Title)\s*[:：]\s*(.+)$/mi);
  let body = cleanScript(tm ? raw.replace(tm[0], '') : raw);
  if (wordsOf(body) < c.words * 0.6) { try { const more = cleanScript((await call(`${L('وسّع هذا الشرح بتفاصيل وأمثلة أكثر حتى يقارب', 'Expand this explanation with more detail and examples to about')} ${c.words} ${L('كلمة، مع الحفاظ على الأسلوب ولا تضف عناوين. أعد النص كاملاً.', 'words, same style, no headings. Return the full text.')}\n\n${body}\n\n${L('المصدر', 'SOURCE')}:\n${c.src}`)).replace(/^\s*(?:العنوان|Title)\s*[:：].*$/mi, '')); if (wordsOf(more) > wordsOf(body)) body = more; } catch (e) { if (e && e.name === 'AbortError') throw e; } }
  if (!body) throw new Error(L('رجع الرد فارغاً', 'Empty reply'));
  c.title = (tm && tm[1].trim().replace(/[*#"]/g, '')) || (L('الفصل ', 'Chapter ') + (ci + 1)); c.script = body; c.parts = chunkText(body, PART).map((t) => ({ t, ok: false }));
}
// ---------- voice (student's own Gemini keys) ----------
const gKeys = () => { const o = [], seen = {}; String(localStorage.getItem('fariss_ai_key_gemini') || '').split(/[\s,;،]+/).forEach((k) => { k = k.replace(/[^\x21-\x7E]/g, ''); if (k && !seen[k]) { seen[k] = 1; o.push(k); } }); return o; };
async function ttsOnce(text, key, model, voice, signal) {
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 90000), on = () => ac.abort(); if (signal) signal.addEventListener('abort', on);
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', { method: 'POST', signal: ac.signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }) });
    if (!res.ok) { let m = ''; try { m = (await res.json()).error.message; } catch (e) { /* ignore */ } const er = new Error('HTTP ' + res.status + (m ? ': ' + m : '')); er.status = res.status; throw er; }
    const j = await res.json(), pt = (((j.candidates || [])[0] || {}).content || {}).parts || [], d = pt.filter((x) => x.inlineData && x.inlineData.data)[0];
    if (!d) { const e2 = new Error(L('لم يرجع صوت', 'No audio returned')); e2.status = 0; throw e2; }
    const rate = Number((String(d.inlineData.mimeType || '').match(/rate=(\d+)/) || [])[1]) || RATE, bin = atob(d.inlineData.data), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Blob([wavHeader(u8.length, rate), u8], { type: 'audio/wav' });
  } finally { clearTimeout(to); if (signal) signal.removeEventListener('abort', on); }
}
async function ttsPart(text, ks, start, voice, signal) {
  let mi = 0, last = null;
  for (let a = 0; a < 5; a++) {
    if (signal && signal.aborted) throw new DOMException('aborted', 'AbortError');
    try { return await ttsOnce(text, ks[(start + a) % ks.length], MODELS[mi], voice, signal); }
    catch (e) {
      if (e && e.name === 'AbortError' && signal && signal.aborted) throw e; last = e; const st = e && e.status;
      if ((st === 404 || st === 400) && mi < MODELS.length - 1 && /model|not found|supported|modalit/i.test(String(e.message))) { mi++; continue; }
      if (st === 429 && /day|quota|RESOURCE/i.test(String(e.message)) && a >= ks.length - 1) { e.quota = true; throw e; }
      if (st === 400 || st === 401 || st === 403) { if (a < ks.length - 1) continue; throw e; }
      await wait(2500 * (a + 1));
    }
  }
  throw last || new Error('tts failed');
}
const download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); };
const fmtMin = (m) => (m >= 60 ? Math.floor(m / 60) + L(' س ', ' h ') + (m % 60 ? m % 60 + L(' د', ' m') : '') : m + L(' دقيقة', ' min'));
// ---------- screens ----------
function style() { if (!document.getElementById('al-css')) document.head.append(E('style', { id: 'al-css' }, css)); }
async function renderList(root) {
  style(); const list = (await P.all()).sort((a, b) => b.created - a.created);
  root.append(E('div', { class: 'al' }, E('h2', null, '🎧 ' + L('الشرح الصوتي', 'Audio lectures')),
    E('button', { class: 'pri', id: 'al-new', onclick: () => appGo('audiolec/new') }, '+ ' + L('شرح صوتي جديد', 'New audio lecture')),
    ...list.map((p) => E('div', { class: 'card' }, E('b', null, p.title), E('div', { class: 'mut' }, `${fmtMin(p.minutes)} · ${p.chapters.length} ${L('فصول', 'chapters')}`),
      E('div', { class: 'row' }, E('button', { class: 'pri', onclick: () => appGo('audiolec/' + p.id) }, L('فتح', 'Open')), E('button', { onclick: async () => { if (confirm(L('حذف هذا الشرح؟', 'Delete this lecture?'))) { await P.del(p.id); await A.delAll(p.id); appGo('audiolec'); } } }, L('حذف', 'Delete'))))),
    !list.length ? E('div', { class: 'mut' }, L('لا توجد شروح بعد. أنشئ أول واحد من محاضرة في مكتبتك.', 'Nothing yet. Create your first one from a lecture in your library.')) : null));
  return () => {};
}
async function renderNew(root) {
  style(); let docs = []; try { docs = (await DB.getAll('documents')).filter((d) => d.textCache && String(d.textCache).trim().length > 200); } catch (e) { /* ignore */ }
  const chosen = new Set(); const est = E('div', { class: 'mut' });
  const title = E('input', { id: 'al-title', placeholder: L('عنوان الشرح', 'Title') }), paste = E('textarea', { id: 'al-paste', placeholder: L('أو الصق النص هنا…', 'Or paste text here…') });
  const mins = E('input', { id: 'al-min', type: 'number', min: 5, max: 300, placeholder: L('تلقائي حسب المصدر', 'Automatic') });
  const lang = E('select', { id: 'al-lang' }, ...Object.keys(LANGS).map((k) => E('option', { value: k }, L(LANGS[k][0], LANGS[k][1]))));
  if (getLang() !== 'ar') lang.value = 'en'; else lang.value = 'sd';
  const voice = E('select', { id: 'al-voice' }, ...VOICES.map((v) => E('option', { value: v }, v)));
  const prompt = E('textarea', { id: 'al-prompt', style: 'min-height:150px' }); prompt.value = getLang() === 'ar' ? PROMPT_AR : PROMPT_EN;
  const srcText = () => docs.filter((d) => chosen.has(d.id)).map((d) => d.name + '\n' + d.textCache).concat(paste.value.trim() ? [paste.value.trim()] : []).join('\n\n');
  const upd = () => { const n = srcText().length; est.textContent = n ? `${L('حجم المصدر', 'Source')}: ${n.toLocaleString()} ${L('حرف', 'chars')} · ${L('الزمن المتوقع', 'Estimated length')}: ${fmtMin(Number(mins.value) || autoMinutes(n))}` : L('اختر مصدراً أو الصق نصاً', 'Choose a source or paste text'); };
  paste.addEventListener('input', upd); mins.addEventListener('input', upd);
  const go = E('button', { class: 'pri', id: 'al-go', onclick: async () => {
    const text = cleanScript(srcText()); if (text.length < 200) return toast(L('المصدر قصير أو فارغ', 'Source is empty or too short'), 'err');
    const minutes = clamp(Number(mins.value) || autoMinutes(text.length), 5, 300), prov = AIK.getProvider();
    const p = { id: 'al' + Date.now().toString(36), created: Date.now(), title: title.value.trim() || (docs.find((d) => chosen.has(d.id)) || {}).name || L('شرح صوتي', 'Audio lecture'), minutes, settings: { lang: lang.value, voice: voice.value, prompt: prompt.value.trim() || PROMPT_AR }, chapters: plan(text, minutes, prov) };
    await P.put(p); window.__alAuto = p.id; appGo('audiolec/' + p.id);
  } }, L('ابدأ التوليد', 'Start'));
  root.append(E('div', { class: 'al' }, E('h2', null, L('شرح صوتي جديد', 'New audio lecture')),
    E('div', { class: 'card' }, E('label', null, L('العنوان', 'Title'), title),
      docs.length ? E('label', null, L('من مكتبتك', 'From your library'), E('div', { class: 'docs' }, ...docs.map((d) => E('label', { class: 'doc' }, E('input', { type: 'checkbox', onchange: (e) => { e.target.checked ? chosen.add(d.id) : chosen.delete(d.id); upd(); } }), d.name)))) : null, paste, est),
    E('div', { class: 'card' }, E('label', null, L('زمن الشرح بالدقائق (اتركه فارغاً ليُحسب من حجم المصدر)', 'Length in minutes (leave empty to size it from the source)'), mins), E('div', { class: 'row' }, E('label', null, L('اللغة', 'Language'), lang), E('label', null, L('الصوت', 'Voice'), voice))),
    E('div', { class: 'card' }, E('label', null, L('البرومبت (أسلوب الشرح) — عدّله كما تريد', 'Prompt (explanation style) — edit freely'), prompt)),
    go, E('button', { onclick: () => appGo('audiolec') }, L('رجوع', 'Back')))); upd(); return () => {};
}
async function renderProject(root, id) {
  style(); const p = await P.get(id); if (!p) { appGo('audiolec'); return () => {}; }
  const flat = () => p.chapters.flatMap((c, ci) => c.parts.map((x, pi) => ({ ci, pi, t: x.t, ok: x.ok })));
  let cur = Number(localStorage.getItem('al_pos_' + id)) || 0, playing = false, rate = 1, url = null, tok = 0, ctl = null, running = false, sleepT = null, wl = null;
  const audio = new Audio(), prog = E('div', { class: 'card' }), chs = E('div', { style: 'display:flex;flex-direction:column;gap:6px' }), pl = E('div', { class: 'card' });
  const save = () => P.put(p).catch(() => {});
  const totals = () => { const f = flat(), sc = p.chapters.filter((c) => c.script).length; return { sc, parts: f.length, ok: f.filter((x) => x.ok).length }; };
  const paintProg = (msg) => { const t = totals(), N = p.chapters.length, pct = running || t.sc ? Math.round(((t.sc / N) * 0.4 + (t.parts ? (t.ok / t.parts) * 0.6 : 0)) * 100) : 0;
    prog.replaceChildren(...[E('b', null, p.title), E('div', { class: 'mut' }, `${fmtMin(p.minutes)} · ${L('نص', 'Script')} ${t.sc}/${N} · ${L('صوت', 'Audio')} ${t.ok}/${t.parts || '—'}`), E('div', { class: 'bar' }, E('i', { style: 'width:' + pct + '%' })), msg ? E('div', { id: 'al-msg' }, msg) : null,
      E('div', { class: 'row' }, running ? E('button', { id: 'al-stop', onclick: () => ctl && ctl.abort() }, L('إيقاف', 'Stop')) : E('button', { class: 'pri', id: 'al-run', onclick: () => run() }, t.sc < N || t.ok < t.parts ? L('تابع التوليد', 'Continue') : L('أعد الصوت', 'Rebuild audio'), ''), E('button', { onclick: exportWav }, L('تنزيل الصوت WAV', 'Download WAV')), E('button', { onclick: exportTxt }, L('تنزيل النص', 'Download text')), E('button', { onclick: () => appGo('audiolec') }, L('رجوع', 'Back')))].filter(Boolean)); };
  const paintCh = () => { const f = flat(); chs.replaceChildren(...p.chapters.map((c, ci) => { const first = f.findIndex((x) => x.ci === ci), on = cur >= first && first >= 0 && f[cur] && f[cur].ci === ci; return E('div', { class: 'ch' + (on ? ' on' : '') }, E('span', null, (ci + 1) + '. ' + (c.title || L('لم يُكتب بعد', 'not written yet')) + (c.parts.length ? ` · ${c.parts.filter((x) => x.ok).length}/${c.parts.length} 🔊` : '')), c.parts.length ? E('button', { onclick: () => { cur = first; playing = true; startPart(); } }, '▶') : null); })); };
  const paintPl = () => { const f = flat(), it = f[cur]; pl.replaceChildren(E('div', { class: 'txt', id: 'al-txt' }, it ? it.t : L('لا يوجد نص بعد', 'No text yet')),
    E('div', { class: 'row' }, E('button', { id: 'al-prev', onclick: () => { cur = Math.max(0, cur - 1); playing = true; startPart(); } }, '⏮'), E('button', { class: 'pri', id: 'al-play', onclick: () => { if (playing) { playing = false; stopAll(); paintPl(); } else { playing = true; startPart(); } } }, playing ? '⏸' : '▶'), E('button', { id: 'al-next', onclick: () => { cur = Math.min(f.length - 1, cur + 1); playing = true; startPart(); } }, '⏭'),
      E('select', { id: 'al-rate', onchange: (e) => { rate = Number(e.target.value); audio.playbackRate = rate; } }, ...[0.75, 1, 1.25, 1.5, 1.75, 2].map((x) => E('option', { value: x, selected: x === rate }, x + '×'))),
      E('select', { onchange: (e) => { clearTimeout(sleepT); const m = Number(e.target.value); if (m) sleepT = setTimeout(() => { playing = false; stopAll(); paintPl(); }, m * 60000); } }, E('option', { value: 0 }, L('مؤقت النوم', 'Sleep timer')), ...[15, 30, 60].map((m) => E('option', { value: m }, m + L(' د', ' min')))))); };
  const stopAll = () => { tok++; try { audio.pause(); } catch (e) { /* ignore */ } try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } };
  async function startPart() {
    const f = flat(), my = ++tok; stopAll(); tok = my; if (cur >= f.length) { playing = false; cur = 0; paintPl(); return; }
    localStorage.setItem('al_pos_' + id, String(cur)); const it = f[cur]; paintPl(); paintCh();
    const blob = it.ok ? await A.get(akey(p, it)) : null; if (my !== tok) return;
    const next = () => { if (my === tok && playing) { cur++; startPart(); } };
    if (blob) { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); audio.src = url; audio.playbackRate = rate; audio.onended = next; audio.play().catch(() => { playing = false; paintPl(); }); }
    else if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(it.t); u.lang = p.settings.lang === 'en' ? 'en-US' : 'ar-SA'; u.rate = rate; u.onend = next; u.onerror = next; speechSynthesis.speak(u); }
    else { playing = false; toast(L('لا يوجد صوت لهذا الجزء بعد', 'No audio for this part yet'), 'err'); paintPl(); }
  }
  try { if (navigator.mediaSession) { navigator.mediaSession.metadata = new MediaMetadata({ title: p.title, artist: 'APEX 27' }); navigator.mediaSession.setActionHandler('play', () => { playing = true; startPart(); }); navigator.mediaSession.setActionHandler('pause', () => { playing = false; stopAll(); paintPl(); }); navigator.mediaSession.setActionHandler('nexttrack', () => { cur++; playing = true; startPart(); }); navigator.mediaSession.setActionHandler('previoustrack', () => { cur = Math.max(0, cur - 1); playing = true; startPart(); }); } } catch (e) { /* ignore */ }
  async function exportWav() {
    const bl = []; for (const it of flat()) { if (!it.ok) continue; const b = await A.get(akey(p, it)); if (b) bl.push(b); }
    if (!bl.length) return toast(L('لا يوجد صوت جاهز بعد', 'No audio ready yet'), 'err');
    download(new Blob([wavHeader(bl.reduce((s, b) => s + b.size - 44, 0), RATE), ...bl.map((b) => b.slice(44))], { type: 'audio/wav' }), p.title + '.wav');
  }
  const exportTxt = () => download(new Blob([p.chapters.map((c, i) => (i + 1) + '. ' + c.title + '\n\n' + c.script).join('\n\n\n')], { type: 'text/plain;charset=utf-8' }), p.title + '.txt');
  async function run() {
    if (running) return; running = true; ctl = new AbortController(); const sig = ctl.signal; paintProg(L('جارٍ العمل… اترك الشاشة مفتوحة.', 'Working… keep the screen on.'));
    try { if (navigator.wakeLock) wl = await navigator.wakeLock.request('screen'); } catch (e) { /* ignore */ }
    try {
      for (let ci = 0; ci < p.chapters.length; ci++) {
        if (p.chapters[ci].script) continue;
        paintProg(`${L('أكتب الفصل', 'Writing chapter')} ${ci + 1}/${p.chapters.length}…`);
        await genScript(p, ci, sig, (m) => paintProg(m)); await save(); paintCh(); paintPl();
      }
      const ks = gKeys();
      if (!ks.length) { toast(L('للصوت أضف مفتاح Gemini في إعدادات الذكاء الاصطناعي. الآن يمكنك الاستماع بصوت الجهاز.', 'Add a Gemini key in the AI settings for voice. Meanwhile you can listen with the device voice.'), 'err'); }
      else {
        const jobs = flat().filter((x) => !x.ok); let next = 0, quota = false, lastErr = '';
        const worker = async (wi) => { while (!sig.aborted && !quota) { const j = jobs[next++]; if (!j) return; try { const b = await ttsPart(j.t, ks, wi, p.settings.voice, sig); await A.put(akey(p, j), b); p.chapters[j.ci].parts[j.pi].ok = true; await save(); paintProg(); paintCh(); } catch (e) { if (e && e.name === 'AbortError') return; if (e && e.quota) quota = true; lastErr = String(e && e.message || e).slice(0, 120); next = jobs.length; } } };
        await Promise.all(Array.from({ length: Math.min(ks.length, 4) }, (_, i) => worker(i)));
        if (quota) toast(L('وصل المفتاح للحد اليومي. اضغط «تابع التوليد» لاحقاً أو أضف مفتاحاً آخر.', 'Daily key limit reached. Press Continue later or add another key.'), 'err');
        else if (lastErr && !sig.aborted) toast(L('تعذّر جزء من الصوت: ', 'An audio part failed: ') + lastErr, 'err');
      }
    } catch (e) { if (!(e && e.name === 'AbortError')) toast(String(e && e.message || e).slice(0, 200), 'err'); }
    finally { running = false; try { if (wl) wl.release(); } catch (e) { /* ignore */ } wl = null; paintProg(sig.aborted ? L('أُوقف. التقدم محفوظ.', 'Stopped. Progress is saved.') : ''); paintCh(); paintPl(); }
  }
  root.append(E('div', { class: 'al' }, prog, pl, chs)); paintProg(); paintCh(); paintPl();
  if (window.__alAuto === id) { window.__alAuto = null; run(); }
  return () => { stopAll(); clearTimeout(sleepT); if (ctl) ctl.abort(); if (url) URL.revokeObjectURL(url); };
}
async function render(root, o) {
  const id = o && o.args && o.args[0];
  return id === 'new' ? renderNew(root) : id ? renderProject(root, id) : renderList(root);
}
};
