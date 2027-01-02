__d['js/features/ai/assistant.js'] = function(exports){'use strict';
const keyLinkNode = (url) => h('a', { href: 'https://' + url, target: '_blank', rel: 'noopener noreferrer', class: 'keylink' }, url);

Object.defineProperty(exports,'modelRegistry',{enumerable:true,get:()=>modelRegistry});
Object.defineProperty(exports,'registerModelAdapter',{enumerable:true,get:()=>registerModelAdapter});
Object.defineProperty(exports,'hasModel',{enumerable:true,get:()=>hasModel});
Object.defineProperty(exports,'keyTerms',{enumerable:true,get:()=>keyTerms});
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
// AI Assistant. The core is local-only: a model slot is prepared (no cloud calls, no model shipped).
// Without a model it offers real offline tools: key-term extraction from document text and placeholder flashcards.
const db = __r('js/database/db.js');
const { h, esc, apexSrcOptions } = __r('js/services/utils.js');
const { t, getLang } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { emptyState, pageHead, toast, modal } = __r('js/components/ui.js');
const { newSchedule } = __r('js/services/srs.js');
const { go } = __r('js/router.js');
const repo = __r('js/services/repo.js');
const { GEMINI_NOTE, PROVIDERS, getProvider, setProvider, providerLabel, museName, getFeatureProvider, setFeatureProvider, featureCreds, getKey, setKey, clearKey, keyStorageState, getModel, setModel, buildQuestionsPrompt, buildCardsPrompt, callModel, parseQuestions, parseCards, extractPdfText, pageRangeFrom, AiError, listPuterModels, CHAT_SYSTEM, buildChatPrompt, budgetFor, PROF_MODES, PROF_STYLES, buildProfessorSystem, memorySummary, isLectureRequest, geminiPing, keyStatus, ensureChatStyles } = __r('js/services/ai-generate.js');

// Local model registry: nothing is bundled. A future build can register an adapter with this shape.
const modelRegistry = { adapters: [], active: null };
function registerModelAdapter(adapter) { modelRegistry.adapters.push(adapter); if (!modelRegistry.active) modelRegistry.active = adapter; }
const hasModel = () => !!modelRegistry.active;

const STOP = new Set(('the a an and or of to in on for with is are was were be by as at from this that it its into than then which who what when where how not no yes can will should may also such these those their there they we you your our'
  + ' و في من على إلى عن مع هذا هذه ذلك التي الذي أن إن أو لا ما هو هي كان كانت يكون تم كل بين ثم قد لم لن كما أي إذا حتى عند هناك').split(/\s+/));

// Pure: top terms by frequency, ignoring short tokens, stop words and pure numbers.
function keyTerms(text, n = 15) {
  const counts = new Map();
  for (const w of String(text || '').toLowerCase().normalize('NFKC').split(/[^\p{L}\p{N}]+/u)) {
    if (w.length < 3 || STOP.has(w) || /^\d+$/.test(w)) continue; counts.set(w, (counts.get(w) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([term, count]) => ({ term, count }));
}

/* v5.327 (Fariss: phone froze tapping the AI icon over his files):
   render() used to getAll('documents') — structured-cloning every
   document INCLUDING its textCache (up to 400k chars each) before
   painting anything. With a full library that froze the phone.
   Now the AI home paints immediately and the file list streams in
   light (id/name/kind only, no text retained); a document's text is
   fetched singly, only when actually used. */
async function lightDocs() {
  const kinds = ['txt', 'docx', 'pptx', 'pdf'];
  try {
    const idb = await db.openDB();
    return await new Promise((resolve) => {
      const out = [];
      const req = idb.transaction('documents', 'readonly').objectStore('documents').openCursor();
      req.onsuccess = () => { const c = req.result; if (!c) return resolve(out);
        const d = c.value || {};
        if (kinds.includes(d.kind)) out.push({ id: d.id, name: d.name, kind: d.kind, blobId: d.blobId, subjectId: d.subjectId, folderId: d.folderId, hasText: !!(d.textCache && d.textCache.trim().length > 0) });
        c.continue(); };
      req.onerror = () => resolve(out);
    });
  } catch (e) { return []; }
}
async function docTextOf(light) {
  if (!light) return '';
  if (light.textCache) return light.textCache;
  const full = await db.get('documents', light.id).catch(() => null);
  return (full && full.textCache) || '';
}
async function render(root) {
  const allDocs = [];
  const decks = [];
  const docsReady = lightDocs().then((list) => { allDocs.push(...list); return list; }).catch(() => []);
  db.getAll('decks').then((d) => decks.push(...d)).catch(() => {});
  const body = h('div', { class: 'grid' });
  const arR = (document.documentElement.lang || 'ar') !== 'en';
  const stage = h('div'); root.append(stage);
  /* v5.347 Fariss: «لازم المساعد يكون كدا برضو» — the AI assistant opens
     DIRECTLY as the same clean full-screen chat as the Gemini explanation
     screen (slim header, themed empty area, pill composer + round send).
     Home tiles/recents/studio/tools stay one back-tap away, nothing deleted. */
  const nav = { chat: async (o) => { stage.textContent = ''; stage.append(h('div', { class: 'axh-note' }, arR ? 'جارٍ تجهيز ملفاتك…' : 'Preparing your files…')); await docsReady; stage.textContent = ''; stage.append(askCard(allDocs, o || {}, showHome)); } };
  const more = h('details', { class: 'axh-more' }, h('summary', null, arR ? 'أدوات الذكاء الاصطناعي الإضافية' : 'More AI tools'), h('div', { class: 'mt' }, h('div', { class: 'banner mb' }, t('ai_no_model')), body));
  const studioCard = h('div', { class: 'card', 'data-ppt-studio-entry': '1' },
    h('div', { class: 'card-title', html: icon('ai') + `<h3>${arR ? 'PPT Studio — إنشاء وتحرير العروض' : 'PPT Studio — create & edit decks'}</h3>` }),
    h('p', { class: 'muted small mb' }, arR ? 'أنشئ عرضاً من موضوع أو ملف، حرّر كل شريحة (عنوان ونص وخط)، واحفظ وصدّر PPTX — كله من مكان واحد.' : 'Create a deck from a topic or file, edit every slide (title, body, font), save and export PPTX — all in one place.'),
    h('div', { class: 'row gap-s wrap' },
      h('button', { class: 'btn', type: 'button', onclick: () => __r('js/features/ai/ai-actions.js').openPptStudio({ mode: 'create' }) }, arR ? 'إنشاء عرض جديد' : 'Create new deck'),
      h('button', { class: 'btn secondary', type: 'button', onclick: () => __r('js/features/ai/ai-actions.js').openPptStudio({ mode: 'open' }) }, arR ? 'فتح محفوظ / متابعة التحرير' : 'Open saved / continue editing')));
  function showHome() { stage.textContent = ''; stage.append(h('div', { class: 'axh' }, aiHome(allDocs, nav), studioCard, more)); }
  nav.chat({});
  docsReady.then(() => { body.prepend(generatorCard(allDocs)); paintKeywords(); });
  const isAr = (document.documentElement.lang || 'ar') !== 'en';
  const kwHost = h('div'); body.append(kwHost);
  function paintKeywords() { const docs = allDocs.filter((d) => d.hasText);
  kwHost.append(h('div', { class: 'card' }, h('div', { class: 'card-title', html: icon('ai') + `<h3>${t('ai_offline_tools')}</h3>` }), h('h3', { class: 'small' }, t('ai_keywords')), h('p', { class: 'muted small mb' }, t('ai_keywords_desc')),
    docs.length === 0 ? emptyState(t('ai_no_text'), 'empty-library') : (() => {
      const sel = h('select', null, docs.map((d) => h('option', { value: d.id }, d.name)));
      const res = h('div', { class: 'mt' });
      const run = async () => {
        const d = docs.find((x) => x.id === sel.value); res.textContent = ''; const terms = keyTerms(await docTextOf(d));
        if (!terms.length) return res.append(h('p', { class: 'muted' }, t('ai_no_text')));
        res.append(h('div', { class: 'row wrap gap-s mb' }, terms.map((x) => h('span', { class: 'chip' }, `${x.term} · ${x.count}`))),
          h('button', { class: 'btn secondary', onclick: () => makeCards(d, terms), html: icon('cards') + `<span>${t('ai_make_cards')}</span>` }));
      };
      return h('div', null, h('div', { class: 'row wrap' }, h('div', { class: 'grow' }, sel), h('button', { class: 'btn', onclick: run, html: icon('search') + `<span>${t('ai_run')}</span>` })), res);
    })())); }
  body.append(h('div', { class: 'card' }, h('div', { class: 'card-title', html: icon('settings') + `<h3>${t('ai_model_status')}</h3>` }), h('p', null, hasModel() ? modelRegistry.active.name : t('ai_model_none'))));

  async function makeCards(doc, terms) {
    // Placeholder cards in a deck named after the document; the user writes the real answers.
    let deck = decks.find((d) => d.name === doc.name && !d.parentId);
    if (!deck) deck = await db.create('decks', { name: doc.name, parentId: null }, 'deck');
    const now = Date.now();
    for (const x of terms.slice(0, 10)) {
      await db.create('cards', { deckId: deck.id, noteId: db.uid('note'), guid: db.uid('g').slice(2), ord: 0, type: 'basic', fields: { front: `<b>${esc(x.term)}</b>`, back: `<i>${t('ai_cards_hint')}</i>` }, tags: ['ai-generated'], ...newSchedule(now) }, 'card');
    }
    toast(t('ai_cards_made', { n: Math.min(10, terms.length), d: doc.name }), 'ok'); go('flashcards/deck/' + deck.id);
  }
}


// ---------- Ask the sheet: chat about a document, with explanations ----------
// Provider + API key box shown inside the chat screens. Saves automatically as you type.
function aiKeyBox1(A) {
  const ar = (document.documentElement.lang || 'ar') !== 'en'; const m = (a, e) => (ar ? a : e);
  const sel = h('select', { onchange: () => { A.setProvider(sel.value); sync(); } }, Object.entries(A.PROVIDERS).filter(([k, pr]) => k === 'muse' || k === 'gemini' || !pr.noKey).map(([k, pr]) => h('option', { value: k, selected: k === A.getProvider() }, A.providerLabel ? A.providerLabel(k) : pr.label)));
  const remember = h('input', { type: 'checkbox', checked: true, onchange: () => A.setKey(key.value, sel.value, { remember: remember.checked }) });
  const key = h('input', { type: 'password', dir: 'ltr', autocomplete: 'off', oninput: () => A.setKey(key.value, sel.value, { remember: remember.checked }) });
  const dl = h('datalist', { id: 'apex-models-' + Math.random().toString(36).slice(2, 7) });
  const mdl = h('input', { type: 'text', dir: 'ltr', list: dl.id, oninput: () => A.setModel(mdl.value, sel.value) });
  const note = h('div', { class: 'small muted mt-s' });
  const keyPolicy = h('div', { class: 'small muted mt-s' },
    h('label', { class: 'row gap-s' }, remember, h('span', null, m('حفظ مفتاحي محليًا على هذا الجهاز فقط عند الاستخدام', 'Save my key locally on this device only when used'))),
    h('p', { class: 'mt-s' }, m('لا يوجد مفتاح افتراضي أو مضمّن من عندنا. إن ألغيت الخيار يبقى المفتاح في ذاكرة الجلسة فقط. localStorage ليس تشفيرًا قويًا؛ المفتاح مستبعد من النسخ والتصدير والسجلات والمهام.', 'There is no default or embedded key from us. If unchecked, the key stays in session memory only. localStorage is not strong encryption; the key is excluded from backups, export, logs and tasks.')),
    h('button', { class: 'btn ghost small mt-s', type: 'button', onclick: () => { if (A.clearKey) A.clearKey(sel.value); else A.setKey('', sel.value, { remember: false }); key.value = ''; remember.checked = true; sync(); } }, m('مسح المفتاح الحالي الآن', 'Clear current key now')));
  function sync() {
    const pr = A.PROVIDERS[sel.value]; key.value = A.getKey(sel.value); key.placeholder = pr.keyHint || ''; mdl.value = A.getModel(sel.value); dl.textContent = ''; pr.models.forEach((mm) => dl.append(h('option', { value: mm.id }, mm.label))); mdl.placeholder = m('اسم النموذج', 'Model name');
    key.hidden = mdl.hidden = !!pr.noKey; keyPolicy.hidden = !!pr.noKey;
    remember.checked = !A.keyStorageState || A.keyStorageState(sel.value) !== 'session';
    note.textContent = sel.value === 'muse' ? m('ينفّذها Muse حقك داخل APEX — بلا مفتاح Gemini، والاختيار محفوظ.', 'Your own Muse runs this inside APEX — no Gemini key, choice saved.') : pr.noKey ? m('هذا المزوّد مجاني ولا يحتاج مفتاحاً.', 'This provider is free and needs no key.') : m('أدخل مفتاحك أنت فقط. للحصول عليه: ', 'Enter your own key only. Get one at: ') + (sel.value === 'gemini' ? ' · ' + m(GEMINI_NOTE.ar, GEMINI_NOTE.en) : '');
    if (!pr.noKey && pr.keyUrl) note.append(' ', keyLinkNode(pr.keyUrl));
  }
  sync();
  return h('details', { class: 'mb', open: (!A.PROVIDERS[A.getProvider()].noKey && !A.getKey()) ? true : false }, h('summary', { style: { cursor: 'pointer' } }, m('المزوّد ومفتاح API', 'Provider & API key')), h('div', { class: 'grid cols-3 mt-s' }, sel, key, mdl, dl), note, keyPolicy, h('div', { class: 'mt-s' }, h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
    if (!window.confirm(m('سيُحذف كل مفتاح محفوظ بما فيه Gemini. متابعة؟', 'Delete every saved key including Gemini? Continue?'))) return;
    Object.keys(A.PROVIDERS).forEach((k) => { if (A.clearKey) A.clearKey(k); else A.setKey('', k, { remember: false }); });
    try { localStorage.removeItem('fariss_ai_key'); } catch (e) { /* ignore */ }
    sync(); } }, m('مسح كل المفاتيح بما فيها Gemini', 'Clear all keys including Gemini'))));
}
// ---- Student memory (persistent, editable): stored in the local key-value store; the student can view and delete it ----
const PROF_KEY = 'prof:memory';
const profEmpty = () => ({ name: '', level: '', goals: '', style: 'sudani', mode: 'lecture', lastDoc: null, lastPage: null, weak: [], strong: [], sessions: [], updated: 0 });
async function profLoad() { const m = await db.kvGet('stats', PROF_KEY, null); return Object.assign(profEmpty(), m || {}); }
async function profSave(m) { m.updated = Date.now(); await db.kvSet('stats', PROF_KEY, m); }
async function profDelete() { await db.remove('stats', PROF_KEY); }
window.APEX_PROF = { system: async () => { const m = await profLoad(); return buildProfessorSystem({ mode: m.mode, style: m.style, memory: m }) + await __r('js/services/agent.js').assistantContext({ actions: false }); }, load: profLoad, modes: PROF_MODES, styles: PROF_STYLES, setPrefs: async (p) => { const m = await profLoad(); Object.assign(m, p); await profSave(m); } };
// ===== v5.0 shared AI infrastructure: saved chats (local, deletable), voice-session saving, the AI settings sheet =====
const lsg = (k, d = '') => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
const lss = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } };
const CHAT_IDX = 'aichat:index';
const chatList = async () => (await db.kvGet('stats', CHAT_IDX, [])) || [];
const chatGet = (id) => db.kvGet('stats', 'aichat:' + id, null);
async function chatPut(c) {
  c.updated = Date.now(); await db.kvSet('stats', 'aichat:' + c.id, c);
  const idx = (await chatList()).filter((x) => x.id !== c.id);
  idx.unshift({ id: c.id, title: c.title, kind: c.kind, updated: c.updated, docName: c.docName || null, n: (c.messages || []).length });
  for (const old of idx.slice(60)) await db.remove('stats', 'aichat:' + old.id).catch(() => {});
  await db.kvSet('stats', CHAT_IDX, idx.slice(0, 60));
}
async function chatDel(id) { await db.remove('stats', 'aichat:' + id).catch(() => {}); await db.kvSet('stats', CHAT_IDX, (await chatList()).filter((x) => x.id !== id)); }
async function chatDelAll() { for (const x of await chatList()) await db.remove('stats', 'aichat:' + x.id).catch(() => {}); await db.kvSet('stats', CHAT_IDX, []); }
const keepHistory = () => lsg('apex_ai_keep_history', '1') !== '0';
async function noteFromTurns(title, msgs, doc) {
  const body = (doc ? `<h3>${esc(doc.name || doc.docName || '')}</h3>` : '') + msgs.map((x) => `<p><b>${esc(x.role === 'user' ? t('ai_you') : t('ai_tutor'))}:</b></p><div>${esc(x.text).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>')}</div>`).join('');
  const docRec = doc && (doc.docId || doc.id) ? await db.get('documents', doc.docId || doc.id).catch(() => null) : null;
  const n = await db.create('notes', { title, body, subjectId: docRec?.subjectId || null, tags: ['ai-chat'], favorite: 0, documentId: null, updated: Date.now() }, 'note');
  await db.create('documents', { name: title, kind: 'note', noteId: n.id, subjectId: docRec?.subjectId || null, folderId: docRec?.folderId || null, size: 0, favorite: 0, lastOpened: 0, progress: 0 }, 'doc');
}
// Called by the voice screen when a call ends. auto: keep the TEXT of the call on this device (never audio); otherwise: save it as a note.
window.APEX_SAVE_VOICE = async ({ turns, doc, dur, mode, auto }) => {
  const msgs = (turns || []).filter((x) => x.who === 'u' || x.who === 'a').map((x) => ({ role: x.who === 'u' ? 'user' : 'ai', text: x.text }));
  if (!msgs.length) return null;
  const first = msgs.find((x) => x.role === 'user');
  if (auto) {
    if (!keepHistory()) return null;
    const c = { id: db.uid('chat'), kind: 'voice', title: ((doc && doc.name) ? doc.name + ' — ' : '') + (first ? first.text.replace(/\s+/g, ' ').slice(0, 48) : (getLang() !== 'en' ? 'محادثة صوتية' : 'Voice chat')), docId: doc ? doc.docId : null, docName: doc ? doc.name : null, page: doc ? doc.page : null, mode, dur, messages: msgs };
    await chatPut(c);
    try { const p = await profLoad(); profNote(p, { question: first ? first.text : '', docName: doc ? doc.name : null, page: doc ? doc.page : null, mode: mode || 'lecture' }); await profSave(p); } catch (e) { /* memory is optional */ }
    return c.id;
  }
  await noteFromTurns(`${t('ai_chat_title')}${doc && doc.name ? ' — ' + doc.name : ''}`.slice(0, 120), msgs, doc);
  toast(t('ai_chat_saved'), 'ok'); return true;
};
function openAiSettings() {
  const ar = getLang() !== 'en'; const m = (a, e) => (ar ? a : e);
  const sec = (title, ...kids) => h('div', { class: 'axs-sec' }, h('h4', null, title), ...kids);
  const fld = (label, el, hint) => h('div', { class: 'field' }, h('label', null, label), el, hint ? h('div', { class: 'small muted mt-s' }, hint) : null);
  const tog = (label, key, def, hint) => { const cb = h('input', { type: 'checkbox', checked: lsg(key, def) === '1', onchange: () => lss(key, cb.checked ? '1' : '0') }); return h('label', { class: 'row gap-s', style: { minHeight: '44px', alignItems: 'center' } }, cb, h('span', null, label), hint ? h('small', { class: 'muted' }, ' — ' + hint) : null); };
  const provBox = aiKeyBox1({ PROVIDERS, getProvider, setProvider, providerLabel, getKey, setKey, clearKey, keyStorageState, getModel, setModel, geminiPing }); provBox.open = true;
  const pingOut = h('div', { class: 'small mt-s', dir: 'auto', role: 'status' });
  const pingBtn = h('button', { class: 'btn ghost sm', type: 'button', onclick: async () => { pingOut.textContent = m('جاري الاختبار...', 'Testing...'); try { const r = await geminiPing({ apiKey: getKey('gemini'), model: getModel('gemini') }); pingOut.textContent = (r.ok ? m('✔ رد جيمني', '✔ Gemini replied') : m('✖ فشل الاختبار', '✖ Test failed')) + ` (${r.ms} ms): ` + String(r.text).slice(0, 500); } catch (e) { pingOut.textContent = '✖ ' + (e.message || e); } } }, m('اختبر المفتاح', 'Test key'));
  const voiceSel = h('select', null, (window.APEX_VOICES || [['Kore', 'Kore']]).map((v) => h('option', { value: v[0], selected: v[0] === (lsg('apex_tts_voice') || 'Kore') }, v[1])));
  voiceSel.addEventListener('change', () => lss('apex_tts_voice', voiceSel.value));
  const rate = h('input', { type: 'range', min: 0.75, max: 1.5, step: 0.05, value: Number(lsg('apex_tts_rate')) || 1, oninput: () => { lss('apex_tts_rate', rate.value); rv.textContent = '×' + Number(rate.value).toFixed(2); } });
  const rv = h('span', { class: 'small muted' }, '×' + (Number(lsg('apex_tts_rate')) || 1).toFixed(2));
  const styleSel = h('select', null, Object.entries(PROF_STYLES).map(([k, v]) => h('option', { value: k }, ar ? v.ar : v.en)));
  const modeSel = h('select', null, Object.entries(PROF_MODES).map(([k, v]) => h('option', { value: k }, ar ? v.ar : v.en)));
  profLoad().then((mm) => { styleSel.value = mm.style || 'sudani'; modeSel.value = mm.mode || 'lecture'; }).catch(() => {});
  styleSel.addEventListener('change', () => window.APEX_PROF.setPrefs({ style: styleSel.value }));
  modeSel.addEventListener('change', () => window.APEX_PROF.setPrefs({ mode: modeSel.value }));
  const body = h('div', { style: { maxHeight: '68vh', overflowY: 'auto' } },
    sec(m('المزوّد والنموذج ومفتاح API', 'Provider, model and API key'), provBox, h('div', { class: 'row gap-s mt-s' }, pingBtn), pingOut),
    sec(m('اختيار كل ميزة: Gemini أو ' + museName() + ' (Muse) — محفوظ', 'Per-feature choice: Gemini or your Muse — saved'),
      ...[['chat', 'دردشة الذكاء وشرح الملفات'], ['cards-questions', 'البطاقات وأسئلة الامتحان'], ['ppt', 'PPT Studio'], ['file-chat', 'اسأل عن ملف'], ['explain', 'شرح صفحة/شريحة'], ['generate', 'توليد من مصدر'], ['audio-lecture', 'الشرح الصوتي (النص والأسئلة)'], ['tts', 'القراءة بصوت'], ['live-voice', 'المحادثة الصوتية'], ['transcribe', 'تفريغ الصوت والمحاضرات'], ['video-translate', 'مترجم الفيديو والترجمة المصاحبة'], ['ocr', 'تدقيق OCR'], ['plan', 'خطة المذاكرة'], ['anatomy-term', 'ترجمة مصطلح التشريح'], ['study-report', 'تقرير الدراسة']].map(([f, label]) => {
        const selF = h('select', { onchange: () => setFeatureProvider(f, selF.value) },
          h('option', { value: 'gemini', selected: getFeatureProvider(f) === 'gemini' }, 'Google Gemini (بمفتاحك)'),
          h('option', { value: 'muse', selected: getFeatureProvider(f) === 'muse' }, museName() + ' (Muse) — بلا مفتاح Gemini'));
        return fld(m(label, label), selF);
      }),
      h('p', { class: 'small muted' }, m('الاتصال الصوتي المباشر من لوحة زولاي بيكون مع Muse (زولاي) نفسه عبر الوسيط، بلا مفتاح Gemini: بتتكلم ورد زولاي بيوصلك بصوتو هو ويتشغل طوالي، لا صوت جهاز.', 'Live voice and read-aloud via Muse use voice messages inside APEX (not a live stream like Gemini Live).'))),
    sec(m('الصوت واللغة', 'Voice and language'),
      fld(m('صوت الدكتور (المحادثة المباشرة والقراءة)', 'Doctor voice (live chat and read-aloud)'), voiceSel, m('هذه أصوات Gemini المتاحة فعلاً. التغيير يُطبَّق عند بدء محادثة جديدة.', 'These are the Gemini voices actually available. Changes apply to the next conversation.')),
      fld(m('اللغة واللهجة', 'Language and dialect'), styleSel, m('الدكتور يبدّل بين العربية والإنجليزية حسب كلامك، والمصطلحات الطبية تبقى بالإنجليزية.', 'The doctor follows the language you speak; medical terms stay in English.')),
      fld(m('سرعة القراءة بصوت (زر «اقرأ بصوت» فقط)', 'Read-aloud speed (the “Read aloud” button only)'), h('div', { class: 'row gap-s' }, rate, rv), m('واجهة المحادثة المباشرة من Google لا تدعم تغيير السرعة؛ اطلب من الدكتور «تكلم ببطء».', 'Google’s live API has no speed control; ask the doctor to “speak slowly”.'))),
    sec(m('شخصية الدكتور وتفضيلات الشرح', 'Doctor persona and explanation'),
      fld(m('وضع الدراسة الافتراضي', 'Default study mode'), modeSel),
      fld(m('اسم الدكتور', 'Doctor name'), (function () { var ns = h('select', { onchange: () => { try { localStorage.setItem('apex_ai_name', ns.value); } catch (e) { /* ignore */ } } }, ['', 'ابن سينا', 'الخوارزمي', 'الرازي', 'ابن الهيثم', 'البيروني', 'ابن النفيس'].map((n) => h('option', { value: n }, n || m('الدكتور (افتراضي)', 'The Doctor (default)')))); try { ns.value = localStorage.getItem('apex_ai_name') || ''; } catch (e) { /* ignore */ } return ns; })(), m('اختيار اسم من علماء المسلمين، يُستخدم عند سؤاله عن اسمه.', 'Pick a name from Muslim scholars; used when asked who it is.')),
      fld(m('عن نفسك', 'About you'), (function () { var pt = h('textarea', { rows: 4, oninput: () => { try { localStorage.setItem('apex_ai_profile', pt.value.slice(0, 1500)); } catch (e) { /* ignore */ } } }); try { pt.value = localStorage.getItem('apex_ai_profile') || ''; } catch (e) { /* ignore */ } return pt; })(), m('اسمك، تخصصك، ما تحب وما تكره، وطريقتك في الدراسة. يُحفظ على جهازك فقط ويُرسل مع الأسئلة لتخصيص الشرح.', 'Your name, field, likes, dislikes and study habits. Stored on this device only and sent with questions to personalise explanations.')),
      tog(m('إظهار نص المحادثة الصوتية', 'Show live transcript in voice chat'), 'apex_live_text', '1'),
      tog(m('البحث في الإنترنت للمحادثة النصية', 'Web search for text chat'), 'apex_ai_web', '0', m('يستخدم Google Search عبر مفتاحك ويعرض المصادر تحت الرد. الصوت لا يستخدمه.', 'Uses Google Search with your key and lists sources under the reply. Not used for voice.')),
      tog(m('السماح للدكتور بتقليب الصفحات عند طلبك', 'Let the doctor turn pages when I ask'), 'apex_live_autonav', '0', m('معطّل افتراضياً', 'off by default'))),
    sec(m('الخصوصية', 'Privacy'),
      h('p', { class: 'small muted mb' }, m('الصوت يُرسل مباشرة من جهازك إلى Google Gemini بمفتاحك أنت، ولا يُسجَّل ولا يُخزَّن على الجهاز. يُرسل فقط نص الصفحة الحالية والتالية. لا توجد خوادم وسيطة تابعة للتطبيق.', 'Audio goes straight from your device to Google Gemini with your own key; it is never recorded or stored here. Only the text of the current and next page is sent. The app has no intermediate server.')),
      tog(m('حفظ نص المحادثات على هذا الجهاز', 'Keep conversation text on this device'), 'apex_ai_keep_history', '1', m('نص فقط، بلا تسجيلات', 'text only, no recordings')),
      h('div', { class: 'row wrap gap-s' },
        h('button', { class: 'btn ghost sm', type: 'button', onclick: () => openProfMemory() }, m('ذاكرة الدكتور', 'Doctor memory')),
        h('button', { class: 'btn ghost sm', type: 'button', style: { color: 'var(--err)' }, onclick: async () => { if (!window.confirm(m('حذف كل المحادثات المحفوظة؟', 'Delete all saved conversations?'))) return; await chatDelAll(); toast(m('تم الحذف', 'Deleted'), 'ok'); document.dispatchEvent(new CustomEvent('apex-ai-chats')); } }, m('حذف كل المحادثات', 'Delete all conversations')))),
    sec(m('الاستخدام والتكلفة', 'Usage and cost'), h('p', { class: 'small muted' }, ar ? GEMINI_NOTE.ar : GEMINI_NOTE.en), h('p', { class: 'small muted mt-s' }, m('المحادثة الصوتية المباشرة تستهلك من حصة مفتاحك في Google. أنهِ المحادثة عند الانتهاء لإيقاف الاستهلاك والميكروفون.', 'Live voice uses your Google key quota. End the call when finished to stop usage and release the microphone.'))));
  modal({ title: m('إعدادات الذكاء الاصطناعي', 'AI settings'), body, wide: true, actions: [{ label: t('close'), kind: 'ghost' }] });
}
window.APEX_AI_SETTINGS = openAiSettings;
window.APEX_TEXT = { range: (d, a, b) => rangeTextOf(d, a, b) };
// Records what the student asked: the document and page, and the topics they said they did not understand.
function profNote(m, { question, docName, page, mode }) {
  if (docName) m.lastDoc = docName;
  if (page) m.lastPage = page;
  const confused = /ما\s*(فهمت|فهمتش|فهمته|عرفت)|مش\s*فاهم|مو\s*فاهم|ما\s*فاهم|confus|don'?t\s+understand|don'?t\s+get|not\s+clear/i.test(question || '');
  if (confused) {
    const topic = String(question).replace(/\s+/g, ' ').slice(0, 90);
    if (!m.weak.includes(topic)) m.weak.push(topic);
    m.weak = m.weak.slice(-20);
  }
  m.sessions = [{ t: Date.now(), mode, doc: docName || null, page: page || null }, ...(m.sessions || [])].slice(0, 50);
  return m;
}
async function openProfMemory() {
  const m = await profLoad();
  const when = (x) => new Date(x).toLocaleString();
  const recent = (m.sessions || []).slice(0, 8).map((x) => `${when(x.t)} · ${x.doc || '-'}${x.page ? ' · ص ' + x.page : ''} · ${x.mode}`).join('\n');
  const dash = `${m.sessions.length} ${'جلسة'} · ${m.weak.length} ${'نقطة تحتاج مراجعة'}` + (m.lastDoc ? `\nآخر مكان: ${m.lastDoc}${m.lastPage ? ' — ص ' + m.lastPage : ''}` : '');
  const txt = (memorySummary(m) || t('prof_mem_empty')) + '\n\n' + dash + (recent ? '\n\nآخر الجلسات:\n' + recent : '');
  const body = h('div', null, h('pre', { style: { whiteSpace: 'pre-wrap', direction: 'auto', maxHeight: '50vh', overflow: 'auto', fontFamily: 'inherit' } }, txt), h('p', { class: 'small muted' }, t('prof_mem_note')));
  modal({ title: t('prof_mem_title'), body, actions: [
    { label: t('prof_mem_delete'), kind: 'danger', keepOpen: true, onClick: async () => { if (!window.confirm(t('prof_mem_confirm'))) return false; await profDelete(); toast(t('prof_mem_deleted'), 'ok'); return true; } },
    { label: t('close'), kind: 'ghost' }] });
}
// ===== v5.0 AI home + chat view =====
const AX_IC = {
  chat: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 8h6"/></svg>',
  quiz: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/></svg>',
  rev: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6"/></svg>',
  free: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  clip: '<svg viewBox="0 0 24 24"><path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.9-8.9a3.7 3.7 0 0 1 5.2 5.2l-8.9 8.9a1.8 1.8 0 0 1-2.6-2.6l8.2-8.2"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M5 3h11l3 3v15H5zM8 3v6h8M8 21v-7h8v7"/></svg>',
  voice: '<svg viewBox="0 0 24 24"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4"/></svg>'
};
function fmtRich(src) {
  const inline = (s) => {
    let x = esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,:؛،]|$)/g, '$1<i>$2</i>');
    const lat = (s.match(/[A-Za-z]/g) || []).length, arb = (s.match(/[؀-ۿ]/g) || []).length;
    if (arb > 0 && lat < arb * 2) x = x.replace(/(^|[^A-Za-z&;#>])([A-Z][A-Za-z\-']{3,}(?: [A-Za-z][A-Za-z\-']{2,}){0,3})/g, '$1<span class="tm">$2</span>');
    return x;
  };
  let html = '', open = '';
  const close = () => { if (open) { html += `</${open}>`; open = ''; } };
  for (const raw of String(src || '').replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd(); let mt;
    if (!line.trim()) { close(); continue; }
    if ((mt = line.match(/^\s{0,3}#{1,4}\s+(.*)$/))) { close(); html += `<h4>${inline(mt[1])}</h4>`; }
    else if ((mt = line.match(/^\s*[-*•]\s+(.*)$/))) { if (open !== 'ul') { close(); html += '<ul>'; open = 'ul'; } html += `<li>${inline(mt[1])}</li>`; }
    else if ((mt = line.match(/^\s*\d+[.)]\s+(.*)$/))) { if (open !== 'ol') { close(); html += '<ol>'; open = 'ol'; } html += `<li>${inline(mt[1])}</li>`; }
    else { close(); html += `<div>${inline(line)}</div>`; }
  }
  close(); return html;
}
function refChips(text, doc) {
  if (!doc) return null;
  const set = new Set(); const re = /(?:\[\s*)?(صفحة|شريحة|ص\.?|slide|page|p\.)\s*(\d{1,4})/gi; let mm;
  while ((mm = re.exec(String(text || '')))) set.add(+mm[2]);
  if (!set.size) return null;
  const lbl = doc.kind === 'pptx' ? (getLang() !== 'en' ? 'شريحة ' : 'Slide ') : (getLang() !== 'en' ? 'ص ' : 'p. ');
  return h('div', { class: 'axc-refs' }, [...set].sort((a, b) => a - b).slice(0, 8).map((n) => h('span', { title: doc.name }, `${doc.name.length > 22 ? doc.name.slice(0, 20) + '…' : doc.name} · ${lbl}${n}`)));
}
const axWhen = (ts) => { try { const d = new Date(ts), now = new Date(); const same = d.toDateString() === now.toDateString(); return same ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString([], { day: 'numeric', month: 'short' }); } catch (e) { return ''; } };

function aiHome(allDocs, nav) {
  const ar = getLang() !== 'en', m = (a, e) => (ar ? a : e);
  const hr = new Date().getHours();
  const part = hr < 5 ? m('سهرة موفقة', 'Late night study') : hr < 12 ? m('صباح الخير', 'Good morning') : hr < 18 ? m('مرحباً', 'Hello') : m('مساء الخير', 'Good evening');
  const lines = ar ? ['جاهز أشرح لك أي محاضرة، خطوة بخطوة.', 'افتح الشيت وتكلم معي، وأنا أتابع معك صفحة بصفحة.', 'اسألني عن أي مصطلح، ولا تتردد في المقاطعة.', 'خلينا نراجع سوا ونثبّت المعلومة.', 'هل نختبر نفسك قبل الامتحان؟'] : ['Ready to walk you through any lecture, step by step.', 'Open a sheet and talk to me; I follow page by page.', 'Ask about any term, and feel free to interrupt.', 'Let’s revise together and lock it in.', 'Shall we quiz you before the exam?'];
  const line = lines[Math.floor(Math.random() * lines.length)];
  const ksHome = keyStatus ? keyStatus() : null;
  const needKey = () => !!(ksHome && (ksHome.state === 'nokey' || ksHome.state === 'dead'));
  const voice = () => { if (!window.APEX_LIVE) { toast(m('المحادثة الصوتية غير متاحة الآن — اسأل كتابةً من «اسأل الذكاء الاصطناعي».', 'Voice chat is not available now — ask in text instead.'), 'err'); return; } window.APEX_LIVE.open(null, { layout: 'full', onText: () => nav.chat({}) }); };
  const hero = h('div', { class: 'axh-hero' },
    h('div', { class: 'axh-orb', html: AX_IC.voice }),
    h('div', { class: 'tx' }, h('h2', null, `${part}! ${m('أنا دكتورك الخاص', 'I’m your private doctor')}`), h('p', null, line + ' ' + m('أتكلم معك بالصوت أو بالكتابة، بالعربية أو الإنجليزية، وأعرف الصفحة التي تقرأها.', 'Talk by voice or text, in Arabic or English; I know the page you are reading.'))),
    h('div', { class: 'acts' }, h('button', { class: 'axh-cta', type: 'button', onclick: voice, html: AX_IC.mic + `<span>${m('ابدأ المحادثة الصوتية', 'Start voice chat')}</span>` }),
      h('button', { class: 'axh-ghost', type: 'button', onclick: () => openAiSettings(), 'aria-label': m('إعدادات الذكاء الاصطناعي', 'AI settings'), html: AX_IC.gear + `<span>${m('الإعدادات', 'Settings')}</span>` })));
  const keyNote = h('div', { class: 'axh-note', hidden: !needKey() }, (ksHome ? ksHome.label + ' ' : ''),
    h('button', { class: 'btn sm', type: 'button', onclick: () => openAiSettings() }, m('فتح الإعدادات', 'Open settings')));
  const resume = h('div', { class: 'axh-note', hidden: true });
  profLoad().then((p) => { if (!p.lastDoc) return; const doc = allDocs.find((x) => x.name === p.lastDoc); resume.hidden = false; resume.append(`${m('آخر جلسة', 'Last session')}: ${p.lastDoc}${p.lastPage ? (m(' — ص ', ' — p. ') + p.lastPage) : ''} `); if (doc) resume.append(h('button', { class: 'btn sm secondary', type: 'button', onclick: () => nav.chat({ docId: doc.id, mode: 'lecture' }) }, m('متابعة', 'Continue'))); }).catch(() => {});
  const tiles = [
    ['chat', m('اسأل الذكاء الاصطناعي', 'Ask the AI'), m('سؤال في أي موضوع', 'Any question'), () => nav.chat({ mode: 'discussion' })],
    ['book', m('اشرح لي محاضرة', 'Explain a lecture'), m('خطوة بخطوة من مكتبتك', 'Step by step, from your library'), () => nav.chat({ mode: 'lecture', needDoc: true, preset: m('اشرح لي المحاضرة دي', 'Explain this lecture to me') })],
    ['quiz', m('اختبرني', 'Quiz me'), m('أسئلة شفهية وتصحيح', 'Oral questions and grading'), () => nav.chat({ mode: 'oral', needDoc: true, preset: m('اختبرني في هذا الملف', 'Quiz me on this file') })],
    ['rev', m('راجع معي', 'Revise with me'), m('أهم النقاط قبل الامتحان', 'High-yield points before the exam'), () => nav.chat({ mode: 'review', needDoc: true, preset: m('راجع معي أهم النقاط', 'Revise the key points with me') })],
    ['file', m('اشرح ملفاً', 'Explain a file'), m('شرح مبسط لأي ملف', 'A simple explanation of any file'), () => nav.chat({ mode: 'simple', needDoc: true, preset: m('اشرح لي هذا الملف بشكل مبسط', 'Explain this file to me simply') })],
    ['free', m('محادثة حرة', 'Free chat'), m('تونّس واسأل بحرية', 'Just talk and ask freely'), () => nav.chat({ mode: 'discussion' })]
  ];
  const grid = h('div', { class: 'axh-grid' }, tiles.map(([ic, ti, sub, fn]) => h('button', { class: 'axh-tile', type: 'button', onclick: fn }, h('span', { class: 'ic', html: AX_IC[ic] }), h('b', null, ti), h('small', null, sub))));
  const recents = h('div', { class: 'axh-list' });
  const loadRecents = async () => {
    recents.textContent = ''; const list = await chatList().catch(() => []);
    if (!list.length) { recents.append(h('div', { class: 'axh-empty' }, m('لا توجد محادثات سابقة بعد. ابدأ بأول سؤال!', 'No conversations yet. Ask your first question!'))); return; }
    list.slice(0, 8).forEach((c) => recents.append(h('div', { class: 'axh-row' }, h('span', { class: 'ic', html: c.kind === 'voice' ? AX_IC.voice : AX_IC.chat }),
      h('div', { class: 'tx' }, h('b', null, c.title || '—'), h('small', null, `${axWhen(c.updated)} · ${c.n || 0} ${m('رسالة', 'msgs')}${c.kind === 'voice' ? m(' · صوتية', ' · voice') : ''}`)),
      h('button', { type: 'button', onclick: async () => { const full = await chatGet(c.id); if (full) nav.chat({ resume: full }); } }, m('استكمال', 'Resume')),
      h('button', { type: 'button', class: 'dng', 'aria-label': m('حذف', 'Delete'), onclick: async () => { if (!window.confirm(m('حذف هذه المحادثة؟', 'Delete this conversation?'))) return; await chatDel(c.id); loadRecents(); } }, '✕'))));
  };
  loadRecents(); const onCh = () => { if (recents.isConnected) loadRecents(); }; document.addEventListener('apex-ai-chats', onCh);
  return h('div', { class: 'axh-home' }, hero, keyNote, resume,
    h('div', { class: 'axh-sec' }, h('h3', null, m('ابدأ الدراسة', 'Start studying'))), grid,
    h('div', { class: 'axh-sec' }, h('h3', null, m('المحادثات السابقة', 'Recent conversations'))), recents);
}

function askCard(allDocs, opts = {}, back = null) {
  if (ensureChatStyles) ensureChatStyles();
  const ar = getLang() !== 'en', m = (a, e) => (ar ? a : e);
  const docSel = h('select', { 'aria-label': t('ai_source') }, h('option', { value: '' }, t('ai_paste_instead')), apexSrcOptions(allDocs));
  const paste = h('textarea', { rows: 3, placeholder: t('ai_paste_ph'), style: { direction: 'auto' } });
  const log = h('div', { class: 'axc-log apex-chat-log', 'aria-live': 'polite' });
  const q = h('textarea', { rows: 1, placeholder: t('ai_ask_ph'), 'aria-label': t('ai_ask_ph') });
  const status = h('div', { class: 'axc-st', role: 'status' });
  const history = []; let cache = { id: null, text: '' }; let busy = false; let chat = opts.resume || null; let lastQ = '';
  const fmt = fmtRich;
  const curDoc = () => allDocs.find((x) => x.id === docSel.value) || null;
  const scroll = (force) => { if (force || log.scrollHeight - log.scrollTop - log.clientHeight < 240) if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight; }; // v5.333 never yank reading position
  async function getText() {
    if (paste.value.trim().length > 50) return paste.value;
    const d = allDocs.find((x) => x.id === docSel.value); if (!d) throw new AiError('nosrc', 'no source');
    if (cache.id === d.id && cache.text) return cache.text;
    let text = await docTextOf(d);
    if (!text.trim() && d.kind === 'pdf') {
      status.textContent = t('ai_reading_pdf'); const blob = await repo.getBlob(d.blobId); if (!blob) throw new AiError('nosrc', 'file missing');
      text = await extractPdfText(blob, 400000, { markers: true, pageFallback: (n) => ocrPageText(d.id, n) }); if (text.trim()) await db.update('documents', d.id, { textCache: text }).catch(() => {});
    }
    if (!text.trim()) throw new AiError('notext', 'no text');
    cache = { id: d.id, text }; return text;
  }
  const flash = (btn, txt) => { const o = btn.textContent; btn.textContent = txt; setTimeout(() => { btn.textContent = o; }, 1400); };
  function userBubble(text) { const em = log.querySelector('.axh-empty'); if (em) em.remove(); const el = h('div', { class: 'axc-m u' }, h('div', { class: 'axc-b' }, text), h('div', { class: 'st', role: 'status' })); log.append(el); scroll(true); return el; }
  const keyBar = h('div', { class: 'apex-keybar', role: 'status', style: { margin: '8px 10px 0' } });
  const paintKeyBar = () => { const ks = keyStatus ? keyStatus() : null; const bad = !!(ks && (ks.state === 'nokey' || ks.state === 'dead')); keyBar.className = 'apex-keybar' + (bad ? ' bad' : ''); keyBar.hidden = !bad; keyBar.style.margin = '8px 10px 0'; keyBar.textContent = ks ? ks.label : ''; if (bad) keyBar.append(' ', h('button', { class: 'btn sm', type: 'button', onclick: () => openAiSettings() }, m('إعدادات المفتاح', 'Key settings'))); };
  paintKeyBar();
  function aiBubble(text, question) {
    const body = h('div', { class: 'axc-b', html: fmt(text) }); const ttsHost = h('div');
    const copyB = h('button', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(text); flash(copyB, m('تم النسخ ✓', 'Copied ✓')); } catch (e) { flash(copyB, m('تعذّر النسخ', 'Copy failed')); } } }, m('نسخ', 'Copy'));
    const noteB = h('button', { type: 'button', onclick: async () => { try { const cd = curDoc(); await noteFromTurns(`${t('ai_chat_title')}${cd ? ' — ' + cd.name : ''}`.slice(0, 120), [{ role: 'user', text: question || '' }, { role: 'ai', text }], cd); toast(t('ai_chat_saved'), 'ok'); flash(noteB, m('تم ✓', 'Saved ✓')); } catch (e) { status.textContent = e?.message || 'error'; } } }, m('حفظ كملاحظة', 'Save as note'));
    const regenB = h('button', { class: 'rg', type: 'button', onclick: () => send(question, true) }, m('إعادة الإجابة', 'Regenerate'));
    const ttsB = h('button', { type: 'button', onclick: () => { if (window.APEX_TTS) window.APEX_TTS.open(ttsHost, text, (mm) => { status.textContent = mm; }); } }, m('اقرأ بصوت', 'Read aloud'));
    const wrap = h('div', { class: 'axc-m a' }, body, refChips(text, curDoc()), h('div', { class: 'axc-acts' }, copyB, noteB, regenB, window.APEX_TTS ? ttsB : null), ttsHost);
    return wrap;
  }
  function renderHistory() { log.textContent = ''; let lastUser = ''; history.forEach((x) => { if (x.role === 'user') { lastUser = x.text; userBubble(x.text); } else { log.append(aiBubble(x.text, lastUser)); } }); scroll(); }
  const think = () => h('div', { class: 'axc-think', 'aria-label': m('يفكر', 'Thinking') }, h('i'), h('i'), h('i'));
  async function send(preset, regen = false) {
    const question = (preset != null ? preset : q.value).trim();
    if (busy) { status.textContent = m('جارٍ إرسال سؤالك السابق — انتظر رده، وسؤالك الجديد محفوظ في خانة الكتابة.', 'Your previous question is still sending — the new one stays in the box.'); return; }
    if (!question) { status.textContent = m('اكتب سؤالك أولًا في خانة الكتابة أسفل الشاشة، ثم اضغط زر الإرسال.', 'Type your question first, then tap Send.'); q.focus(); return; }
    const provider = getFeatureProvider ? getFeatureProvider('chat') : getProvider(); const key = provider === 'muse' ? '' : getKey(provider);
    if (!PROVIDERS[provider].noKey && !key) { paintKeyBar(); status.textContent = ''; status.append(t('ai_need_key') + m(' سؤالك محفوظ في الخانة ولم يُرسل. ', ' Your question stays in the box, unsent. '), h('button', { class: 'btn sm', type: 'button', onclick: () => openAiSettings() }, m('الإعدادات', 'Settings'))); return; }
    busy = true; sendBtn.disabled = true; status.textContent = t('ai_working');
    if (regen) { while (history.length && history[history.length - 1].role !== 'user') history.pop(); history.pop(); log.lastElementChild && log.lastElementChild.remove(); log.lastElementChild && log.lastElementChild.classList.contains('u') && log.lastElementChild.remove(); }
    const ub = userBubble(question); const st = ub.querySelector('.st');
    st.textContent = m('⏳ جارٍ الإرسال…', '⏳ Sending…');
    if (preset == null) { q.value = ''; q.style.height = ''; }
    let wait;
    try {
      const rq = pageRangeFrom(question); const cd = curDoc();
      let text; let budget = budgetFor(provider);
      if (rq && cd && !paste.value.trim() && (cd.kind === 'pdf' || cd.kind === 'pptx')) {
        status.textContent = `${t('ai_pages_used')} ${rq.from}${rq.to !== rq.from ? '–' + rq.to : ''}`;
        text = await withTimeout(rangeTextOf(cd, rq.from, rq.to, rq.pages || null)); if (!text || !text.trim()) throw new AiError('notext', 'no text in range');
        budget = Math.max(budgetFor(provider), text.length);
      } else text = await getText();
      log.querySelectorAll('.rg').forEach((b) => b.remove()); wait = think(); log.append(wait); scroll(); lastQ = question;
      const prof = await profLoad(); prof.mode = profMode.value; prof.style = profStyle.value;
      const lectureReq = isLectureRequest(question); const useMode = lectureReq ? 'lecture' : profMode.value;
      const sysPrompt = buildProfessorSystem({ mode: useMode, style: profStyle.value, memory: prof }) + await __r('js/services/agent.js').assistantContext();
      let live = null;
      const raw = await callModel({ provider, apiKey: key, model: getModel(provider), system: sysPrompt, maxTokens: 4500, onText: (x) => { if (!x) return; if (!live) { live = h('div', { class: 'axc-m a' }, h('div', { class: 'axc-b' })); wait.replaceWith(live); wait = live; } live.firstChild.innerHTML = fmt(x); scroll(); }, onStatus: (x) => { status.textContent = x; }, prompt: buildChatPrompt(text, question, history, budget) });
      const ans0 = String(raw).trim(); const ag = __r('js/services/agent.js').extractActions(ans0); const ans = ag.text; const fin = aiBubble(ans, question); if (ag.actions.length) fin.append(__r('js/services/agent.js').actionCard(ag.actions)); wait.replaceWith(fin); wait = null; scroll();
      history.push({ role: 'user', text: question }, { role: 'ai', text: ans }); status.textContent = '';
      st.textContent = m('✓ أُرسل ووصل الرد', '✓ Sent — reply received'); paintKeyBar();
      profNote(prof, { question, docName: cd ? cd.name : null, page: rq ? rq.from : null, mode: useMode }); profSave(prof).catch(() => {});
      if (keepHistory()) { if (!chat) chat = { id: db.uid('chat'), kind: 'text', title: question.replace(/\s+/g, ' ').slice(0, 50), docId: cd ? cd.id : null, docName: cd ? cd.name : null, messages: [] }; chat.docId = cd ? cd.id : null; chat.docName = cd ? cd.name : null; chat.messages = history.slice(); chatPut(chat).catch(() => {}); }
    } catch (e) {
      if (wait) wait.remove(); console.error(e);
      st.textContent = m('✖ فشل الإرسال — سؤالك محفوظ هنا ولم يضِع.', '✖ Sending failed — your question is kept here.');
      ub.append(h('button', { class: 'btn sm secondary', type: 'button', onclick: () => { ub.remove(); send(question); } }, m('إعادة الإرسال', 'Retry')));
      scroll(); paintKeyBar();
      status.textContent = t({ network: 'ai_err_network', auth: 'ai_err_auth', rate: 'ai_err_rate', nosrc: 'ai_err_nosrc', model: 'ai_err_model', notext: 'ai_err_notext', parse: 'ai_err_parse' }[e.code] || 'ai_err_generic', { msg: e.message });
      if (e.code === 'nosrc') { adv.hidden = false; adv.open = true; }
    } finally { busy = false; sendBtn.disabled = false; }
  }
  const sendBtn = h('button', { class: 'btn apex-gem-send', type: 'button', onclick: () => send(), 'aria-label': t('ai_ask_send'), title: t('ai_ask_send'), html: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21.8 12 3.4 3.6l-.01 6.53L14 12 3.39 13.87z"/></svg>' });
  async function saveChat() {
    if (!history.length) { status.textContent = t('ai_chat_empty'); return; }
    const cur = curDoc();
    try { await noteFromTurns(`${t('ai_chat_title')}${cur ? ' — ' + cur.name : ''}`.slice(0, 120), history, cur); toast(t('ai_chat_saved'), 'ok'); } catch (e) { console.error(e); status.textContent = e?.message || 'error'; }
  }
  const pLang = () => (document.documentElement.lang || 'ar') === 'en';
  const profMode = h('select', { 'aria-label': 'mode' }, ...Object.entries(PROF_MODES).map(([k, v]) => h('option', { value: k }, pLang() ? v.en : v.ar)));
  const profStyle = h('select', { 'aria-label': 'style' }, ...Object.entries(PROF_STYLES).map(([k, v]) => h('option', { value: k }, pLang() ? v.en : v.ar)));
  profLoad().then((mm) => { profMode.value = opts.mode || mm.mode || 'lecture'; profStyle.value = mm.style || 'sudani'; if (!docSel.value && !opts.docId && !opts.resume && opts.needDoc && mm.lastDoc) { const d = allDocs.find((x) => x.name === mm.lastDoc); if (d) docSel.value = d.id; } }).catch(() => {});
  profMode.addEventListener('change', () => profLoad().then((mm) => { mm.mode = profMode.value; return profSave(mm); }).catch(() => {}));
  profStyle.addEventListener('change', () => profLoad().then((mm) => { mm.style = profStyle.value; return profSave(mm); }).catch(() => {}));
  const srcPanel = h('div', { class: 'axc-src', style: { flexDirection: 'column', alignItems: 'stretch' }, hidden: false },
    h('div', { class: 'field' }, h('label', null, t('ai_source')), docSel), h('div', { class: 'field' }, paste),
    h('div', { class: 'row wrap gap-s' }, profMode, profStyle, h('button', { class: 'btn ghost sm', type: 'button', onclick: () => openProfMemory() }, pLang() ? 'Memory' : 'ذاكرة الدكتور')));
  const mkIb = (ic, label, fn) => h('button', { class: 'axc-ib', type: 'button', 'aria-label': label, title: label, onclick: fn, html: ic });
  const micBtn = h('button', { class: 'ibtn', type: 'button', 'aria-label': m('محادثة صوتية', 'Voice chat'), title: m('محادثة صوتية', 'Voice chat'), html: AX_IC.mic, onclick: () => { if (!window.APEX_LIVE) { status.textContent = m('المحادثة الصوتية غير متاحة الآن — اسأل كتابةً هنا.', 'Voice chat is not available now — ask in text here.'); return; } window.APEX_LIVE.open(null, { layout: cursorOpen() ? 'dock' : 'full', getContext: async () => getText(), onText: () => q.focus() }); } });
  const cursorOpen = () => !!(window.APEX_CURSOR && window.APEX_CURSOR.docId);
  const attach = h('button', { class: 'ibtn', type: 'button', 'aria-label': m('اختيار ملف من المكتبة', 'Pick a file from the library'), title: m('اختيار ملف من المكتبة', 'Pick a file from the library'), html: AX_IC.clip, onclick: () => { adv.hidden = !adv.hidden; adv.open = !adv.hidden; } });
  /* v5.347: header/composer identical to the Gemini explanation screen:
     back arrow, avatar slot (chat-design injects it), provider name +
     file name, gear only. Source/paste/mode/dialect/memory/save/new/
     voice/provider-choice all live behind the gear; composer is the
     pill + round send only. */
  const provName = () => ((getFeatureProvider ? getFeatureProvider('chat') : getProvider()) === 'muse' ? (museName ? museName() : 'Muse') : 'Gemini');
  const title = h('div', { class: 'axd-gem-who' }, h('b', null, provName()), h('small', null, ''));
  const setTitle = () => { const d = curDoc(); title.firstChild.textContent = provName(); title.lastChild.textContent = d ? d.name : (paste.value.trim() ? m('نص ملصوق', 'Pasted text') : m('مساعد الذكاء الاصطناعي', 'AI assistant')); };
  const provSeg = h('div', { class: 'apex-prov-seg', role: 'group', 'aria-label': m('اختر مزوّد المساعد', 'Choose assistant provider') });
  const paintProv = () => { const cur = getFeatureProvider ? getFeatureProvider('chat') : getProvider(); provSeg.textContent = '';
    [['muse', (museName ? museName() : 'Muse') + ' (Muse)'], ['gemini', 'Google Gemini']].forEach(([pv, label]) => provSeg.append(h('button', { type: 'button', 'data-prov': pv, style: { flex: '1', border: '0', padding: '11px', font: 'inherit', fontWeight: '800', cursor: 'pointer', minHeight: '48px', background: cur === pv ? 'linear-gradient(135deg,#6948CC,#0EA5A4)' : 'var(--surface2,#f3f4f6)', color: cur === pv ? '#fff' : 'inherit' },
      onclick: () => { if (setFeatureProvider) setFeatureProvider('chat', pv); else setProvider(pv); setTitle(); paintProv(); paintKeyBar(); } }, label))); };
  paintProv();
  const adv = h('details', { class: 'apex-adv axd-gem-adv', hidden: true }, h('summary', null, m('إعدادات المساعد: المصدر والمزوّد والصوت', 'Assistant settings: source, provider, voice')),
    provSeg, srcPanel,
    h('div', { class: 'row gap-s wrap mt-s' }, attach, micBtn,
      h('button', { class: 'btn ghost sm', type: 'button', onclick: saveChat }, t('ai_save_chat')),
      h('button', { class: 'btn ghost sm', type: 'button', onclick: () => { history.length = 0; chat = null; log.textContent = ''; status.textContent = ''; intro(); } }, t('ai_ask_clear')),
      h('button', { class: 'btn ghost sm', type: 'button', onclick: () => openAiSettings() }, m('كل إعدادات الذكاء', 'All AI settings'))));
  const head = h('div', { class: 'apex-chat-head axd-gem-head' },
    back ? h('button', { class: 'axd-gem-ic', type: 'button', 'aria-label': m('رجوع', 'Back'), title: m('رجوع', 'Back'), onclick: back, html: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' }) : null,
    title,
    h('button', { class: 'axd-gem-ic', type: 'button', 'aria-label': m('إعدادات المساعد', 'Assistant settings'), title: m('إعدادات المساعد', 'Assistant settings'), onclick: () => { adv.hidden = !adv.hidden; adv.open = !adv.hidden; }, html: AX_IC.gear }));
  const comp = h('div', { class: 'apex-chat-comp axc-comp' }, q, sendBtn);
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(min-width:901px)').matches) { e.preventDefault(); send(); } });
  q.addEventListener('input', () => { q.style.height = 'auto'; q.style.height = Math.min(130, q.scrollHeight) + 'px'; });
  docSel.addEventListener('change', () => { history.length = 0; chat = null; log.textContent = ''; setTitle(); intro(); });
  paste.addEventListener('input', setTitle);
  function intro() { /* v5.347 clean empty themed area, exactly like the Gemini explanation screen */ }
  if (opts.resume) { chat = opts.resume; (chat.messages || []).forEach((x) => history.push(x)); if (chat.docId && allDocs.some((x) => x.id === chat.docId)) docSel.value = chat.docId; renderHistory(); }
  else { if (opts.docId) docSel.value = opts.docId; intro(); }
  if (opts.preset) { q.value = opts.preset; }
  setTitle();
  const root = h('div', { class: 'axc apex-chat-full apex-gem-clean apex-assistant-page' }, head, keyBar, log, status, adv, comp);
  return root;
}

// Text of only a page range: PDF pages or PPTX slides. Other file types have no pages.
// OCR text of one page (saved by the OCR dialog), used when a page has no text layer.
const ocrPageText = async (docId, n) => { const r = await db.kvGet('stats', `ocr:${docId}:${n}`, null); return r ? (r.text || (r.words || []).map((w) => w.t).join(' ')) : ''; };
// Reading a page range must never hang the screen: a stuck read is reported after 40 seconds.
const withTimeout = (p, ms = 40000) => { let tm; return Promise.race([p, new Promise((_, rej) => { tm = setTimeout(() => rej(new AiError('notext', 'timeout')), ms); })]).finally(() => clearTimeout(tm)); };
// PDF text is cached with [صفحة N] markers when the document is first read: slice pages from it instead of re-parsing the file.
const cachedPagesText = (src, from, to) => {
  const t = String(src.textCache || ''); if (!/\[صفحة \d+\]/.test(t)) return null;
  const out = t.split(/(?=\[صفحة \d+\])/).filter((p) => { const m = p.match(/^\[صفحة (\d+)\]/); return m && +m[1] >= from && +m[1] <= to; });
  return out.length ? out.join('\n') : null;
};
async function rangeTextOf(src, from, to, pages = null) {
  if (src.kind === 'pdf' && !src.textCache && src.id) src = { ...src, textCache: await docTextOf(src) };
  if (src.kind === 'pdf') { const c = cachedPagesText(src, from, to); if (c && c.trim()) return c; }
  const blob = await repo.getBlob(src.blobId); if (!blob) throw new AiError('nosrc', 'file missing');
  if (src.kind === 'pdf') return extractPdfText(blob, 400000, { from, to, markers: true, pageFallback: (n) => ocrPageText(src.id, n) });
  if (src.kind === 'pptx') {
    const { parsePptx } = __r('js/services/docparse.js'); const r = await parsePptx(await blob.arrayBuffer(), { tables: true });
    return r.slides.filter((x) => (pages ? pages.includes(x.n) : x.n >= from && x.n <= to)).map((x) => `[شريحة ${x.n}]\n` + [x.title, ...x.lines].join('\n')).join('\n\n');
  }
  return null;
}

// ---------- AI generation (online, needs the user's own Anthropic API key) ----------
function generatorCard(allDocs) {
  let provider = getFeatureProvider ? getFeatureProvider('cards-questions') : getProvider();
  const rememberKey = h('input', { type: 'checkbox', checked: true, onchange: () => setKey(keyIn.value, provider, { remember: rememberKey.checked }) });
  const keyIn = h('input', { type: 'password', autocomplete: 'off', placeholder: PROVIDERS[provider].keyHint, value: getKey(), oninput: () => setKey(keyIn.value, provider, { remember: rememberKey.checked }) });
  const keyLbl = h('label', null, t('ai_api_key'));
  const keyHelp = h('div', { class: 'small muted' }, '');
  const modelSel = h('select', { onchange: () => { custom.value = ''; setModel(modelSel.value); } });
  const custom = h('input', { type: 'text', dir: 'ltr', placeholder: t('ai_custom_model'), value: '' });
  const provSel = h('select', { onchange: () => { setKey(keyIn.value, provider, { remember: rememberKey.checked }); provider = provSel.value; if (setFeatureProvider) setFeatureProvider('cards-questions', provider); else setProvider(provider); syncProvider(); } }, Object.entries(PROVIDERS).filter(([k, p]) => k === 'muse' || k === 'gemini' || !p.noKey).map(([k, p]) => h('option', { value: k, selected: k === provider }, providerLabel(k))));
  function syncProvider() {
    const p = PROVIDERS[provider]; keyIn.value = getKey(provider); keyIn.placeholder = p.keyHint; keyHelp.textContent = p.noKey ? t('ai_no_key_needed') : t('ai_get_key', { url: '' }) + (provider === 'gemini' ? ' · ' + (getLang() === 'ar' ? GEMINI_NOTE.ar : GEMINI_NOTE.en) : '');
      if (!p.noKey && p.keyUrl) keyHelp.append(' ', keyLinkNode(p.keyUrl));
    keyIn.hidden = keyLbl.hidden = !!p.noKey; rememberKey.checked = keyStorageState(provider) !== 'session';
    if (provider === 'puter' && !p.live) { p.live = true; listPuterModels().then((ids) => { if (!ids.length) return; const have = new Set(p.models.map((m) => m.id)); ids.forEach((id) => { if (!have.has(id)) p.models.push({ id, label: id }); }); if (provider === 'puter') syncProvider(); }); }
    modelSel.textContent = ''; const cur = getModel(provider);
    p.models.forEach((m) => modelSel.append(h('option', { value: m.id, selected: m.id === cur }, m.label)));
    custom.value = p.models.some((m) => m.id === cur) ? '' : cur;
  }
  const chosenModel = () => custom.value.trim() || modelSel.value;
  const docSel = h('select', null, h('option', { value: '' }, t('ai_paste_instead')), apexSrcOptions(allDocs));
  const paste = h('textarea', { rows: 5, placeholder: t('ai_paste_ph') });
  const kindSel = h('select', null, h('option', { value: 'questions' }, t('ai_gen_questions')), h('option', { value: 'cards' }, t('ai_gen_cards')));
  const count = h('input', { type: 'number', min: 3, max: 30, value: 10 });
  const diff = h('select', null, ['mixed', 'easy', 'medium', 'hard'].map((d) => h('option', { value: d }, d === 'mixed' ? t('ai_mixed') : t('diff_' + d))));
  const typeBoxes = ['mcq', 'tf', 'short', 'blank'].map((k) => { const cb = h('input', { type: 'checkbox', checked: true, value: k }); return { k, cb, el: h('label', { class: 'row gap-s' }, cb, h('span', null, t('qt_' + k))) }; });
  const typesRow = h('div', { class: 'row wrap gap' }, typeBoxes.map((x) => x.el));
  const pFrom = h('input', { type: 'number', min: 1, placeholder: t('ai_page_from') });
  const pTo = h('input', { type: 'number', min: 1, placeholder: t('ai_page_to') });
  const rangeBox = h('div', { class: 'field', hidden: true }, h('label', null, t('ai_pages')), h('div', { class: 'row gap-s' }, pFrom, h('span', { class: 'muted' }, '–'), pTo));
  const updRange = () => { const d = allDocs.find((x) => x.id === docSel.value); rangeBox.hidden = !(d && (d.kind === 'pdf' || d.kind === 'pptx')); };
  docSel.addEventListener('change', updRange); updRange();
  const instr = h('textarea', { rows: 2, maxlength: 500, placeholder: t('ai_instr_ph'), style: { direction: 'auto' } });
  const out = h('div', { class: 'mt' }); const status = h('div', { class: 'small muted mt-s' });
  const genBtn = h('button', { class: 'btn', onclick: generate, html: icon('ai') + `<span>${t('ai_generate')}</span>` });
  const elapsedEl = h('span', { class: 'small muted', 'aria-live': 'polite' });
  kindSel.addEventListener('change', () => { typesRow.hidden = diff.parentElement.hidden = kindSel.value === 'cards'; });

  async function sourceText() {
    if (paste.value.trim().length > 50) return { text: paste.value, doc: null };
    const d = allDocs.find((x) => x.id === docSel.value); if (!d) throw new AiError('nosrc', 'no source');
    const from = Number(pFrom.value) || 0, to = Number(pTo.value) || 0;
    if (!rangeBox.hidden && (from || to)) {
      const lo = Math.max(1, from || 1), hi = to || Infinity;
      if (hi < lo) throw new AiError('range', 'bad range');
      const rt = await withTimeout(rangeTextOf(d, lo, hi)); if (!rt || !rt.trim()) throw new AiError('notext', 'no text in range');
      return { text: rt, doc: d };
    }
    let text = await docTextOf(d);
    if (!text.trim() && d.kind === 'pdf') {
      status.textContent = t('ai_reading_pdf'); const blob = await repo.getBlob(d.blobId); if (!blob) throw new AiError('nosrc', 'file missing');
      text = await extractPdfText(blob, 400000, { markers: true, pageFallback: (n) => ocrPageText(d.id, n) }); if (text.trim()) await db.update('documents', d.id, { textCache: text }).catch(() => {});
    }
    if (!text.trim()) throw new AiError('notext', 'no text');
    return { text, doc: d };
  }
  async function generate() {
    out.textContent = ''; const key = keyIn.value.trim(); if (!key && !PROVIDERS[provider].noKey) { status.textContent = t('ai_need_key'); return; } setKey(key, provider); setModel(chosenModel(), provider);
    genBtn.disabled = true; status.textContent = t('ai_working');
    const __t0 = Date.now(); const __tick = () => { elapsedEl.textContent = '⏱ ' + Math.round((Date.now() - __t0) / 1000) + 's'; }; __tick(); const __timer = setInterval(__tick, 1000);
    try {
      const { text, doc } = await sourceText(); if (sourceTooShort(text)) { status.textContent = 'نص المصدر قصير جدًا لصنع أسئلة حقيقية من محتواه — اختر ملفًا أو صفحات فيها نص علمي كافٍ، وما حنخترع أسئلة من العنوان.'; return; } const n = Math.max(3, Math.min(30, Number(count.value) || 10)); status.textContent = t('ai_working');
      if (kindSel.value === 'questions') {
        const types = typeBoxes.filter((x) => x.cb.checked).map((x) => x.k); if (!types.length) { status.textContent = t('ai_pick_type'); return; }
        const instructions = instr.value.trim().slice(0, 500);
        const raw = await callModel({ provider, apiKey: key, model: chosenModel(), onStatus: (x) => { status.textContent = x; }, prompt: buildQuestionsPrompt(text, { n, types, difficulty: diff.value, instructions }) });
        const qs = parseQuestions(raw, diff.value === 'mixed' ? 'medium' : diff.value); if (qs.rejectedMeta) status.textContent = 'رُفضت ' + qs.rejectedMeta + ' أسئلة ميتا محليًا بلا طلب إضافي.'; if (!qs.length) throw new AiError('parse', 'empty'); showQuestions(qs, doc);
      } else {
        const raw = await callModel({ provider, apiKey: key, model: chosenModel(), onStatus: (x) => { status.textContent = x; }, prompt: buildCardsPrompt(text, { n, instructions: instr.value.trim().slice(0, 500) }) });
        const cs = parseCards(raw); if (!cs.length) throw new AiError('parse', 'empty'); showStudioCards(cs, doc);
      }
      status.textContent = '';
    } catch (e) {
      console.error(e);
      status.textContent = e.name === 'AbortError' ? '' : t({ network: 'ai_err_network', auth: 'ai_err_auth', rate: 'ai_err_rate', nosrc: 'ai_err_nosrc', model: 'ai_err_model', notext: 'ai_err_notext', parse: 'ai_err_parse', range: 'ai_bad_range' }[e.code] || 'ai_err_generic', { msg: e.message });
    } finally { clearInterval(__timer); elapsedEl.textContent = ''; genBtn.disabled = false; }
  }
  // Attach a best-effort source location to AI questions. If the search index
  // has not been built yet, extract page-by-page text from the original file.
  const sourcePagesCache = new Map();
  async function sourcePageForQuestion(doc, q) {
    if (!doc?.id) return null;
    try {
      if (!sourcePagesCache.has(doc.id)) sourcePagesCache.set(doc.id, (async () => {
        const row = await db.get('search_index', doc.id);
        if (row?.pages?.length) return row.pages;
        const search = __r('js/features/search/search.js');
        return await search.indexDocument(doc) || [];
      })());
      const pages = await sourcePagesCache.get(doc.id);
      if (!pages.length) return { sourceDocId: doc.id };
      const clean = (s) => String(s || '').normalize('NFKC').toLowerCase()
        .replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
      const stop = new Set(['the','and','for','with','from','that','this','what','when','where','which','into','على','من','الى','إلى','في','عن','ما','هو','هي','كيف','لماذا','هل','هذا','هذه','ذلك','تكون','يكون']);
      const tokens = [...new Set(clean([q.text, q.explanation].filter(Boolean).join(' ')).match(/[\p{L}\p{N}]{3,}/gu) || [])].filter((x) => !stop.has(x));
      if (tokens.length < 2) return null;
      let best = { page: 0, score: 0 }, second = 0;
      pages.forEach((text, i) => {
        const body = clean(text); if (!body) return;
        const hits = tokens.reduce((n, token) => n + (body.includes(token) ? 1 : 0), 0);
        const score = hits / tokens.length;
        if (score > best.score) { second = best.score; best = { page: i + 1, score }; }
        else if (score > second) second = score;
      });
      return best.score >= 0.22 && (best.score - second >= 0.08 || best.score >= 0.5)
        ? { sourceDocId: doc.id, sourcePage: best.page, sourcePageScore: Math.round(best.score * 100) } : { sourceDocId: doc.id };
    } catch (e) { return { sourceDocId: doc.id }; }
  }
  const qLabel = (q) => (q.type === 'blank' ? q.text.replace(/\[\[([^\]|]+)[^\]]*\]\]/g, '[$1]') : q.text);
  const _hashStr = (t) => { let h1 = 5381, h2 = 52711; const str = String(t || ''); for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = (Math.imul(h1, 33) ^ c) | 0; h2 = (Math.imul(h2, 31) + c) | 0; } return str.length + ':' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36); };
  function showQuestions(qs, doc) {
    const boxes = qs.map((q) => { const cb = h('input', { type: 'checkbox', checked: true }); return { q, cb }; });
    out.append(h('div', { class: 'small muted mb' }, t('ai_review_hint')), ...boxes.map(({ q, cb }) => h('label', { class: 'list-item', style: { alignItems: 'flex-start', gap: '10px' } }, cb,
      h('div', { class: 'grow' }, h('div', { class: 'small muted' }, `${t('qt_' + q.type)} · ${t('diff_' + q.difficulty)}`), h('div', { style: { direction: 'auto' } }, qLabel(q)),
        q.type === 'mcq' ? h('ol', { class: 'small muted', style: { margin: '4px 0 0', paddingInlineStart: '20px' } }, q.options.map((o, i) => h('li', { style: i === q.correct ? { fontWeight: 700, color: 'var(--ok, #15803d)' } : null }, o))) : null,
        q.type === 'tf' ? h('div', { class: 'small muted' }, q.correct ? t('true') : t('false')) : null, q.type === 'short' ? h('div', { class: 'small muted' }, q.answers.join(' | ')) : null))),
      h('div', { class: 'row mt' }, h('button', { class: 'btn', onclick: async (ev) => {
        const pick = boxes.filter((x) => x.cb.checked).map((x) => x.q); if (!pick.length) return;
        ev.currentTarget.disabled = true;
        /* deterministic ids + existing check: retry after a partial
           save completes only the missing, never duplicates */
        const existing = new Set((await db.getAll('questions')).map((q) => q.id));
        let saved = 0, already = 0, failed = 0;
        for (const q of pick) {
          const id = 'q-gen-' + _hashStr('questions|' + (doc?.subjectId || '') + '|' + q.text + '|' + (q.options || []).join('|') + '|' + (q.correct ?? ''));
          if (existing.has(id)) { already++; continue; }
          try { await db.create('questions', { ...q, id, ...(await sourcePageForQuestion(doc, q) || {}), subjectId: doc?.subjectId || null, sourceDocId: doc?.id || null, source: 'ai', genFingerprint: id }, 'q'); existing.add(id); saved++; }
          catch (e) { failed++; }
        }
        if (!failed) { toast(t('ai_saved_questions', { n: saved + already }) + (already ? ` (${already} موجودة أصلًا، بلا تكرار)` : ''), 'ok'); go('exams'); }
        else { ev.currentTarget.disabled = false; toast(`⚠️ جزئي: حُفظ ${saved} وفشل ${failed} من ${pick.length} — أعد الضغط لإكمال الفاشل فقط دون تكرار.`, 'err'); }
      }, html: icon('check') + `<span>${t('ai_save_questions')}</span>` })));
  }
  function showStudioCards(cs, doc) {
    const boxes = cs.map((c) => ({ c, cb: h('input', { type: 'checkbox', checked: true }) }));
    out.append(h('div', { class: 'small muted mb' }, t('ai_review_hint')), ...boxes.map(({ c, cb }) => h('label', { class: 'list-item', style: { alignItems: 'flex-start', gap: '10px' } }, cb, h('div', { class: 'grow', style: { direction: 'auto' } }, h('b', null, c.front), h('div', { class: 'small muted' }, c.back)))),
      h('div', { class: 'row mt' }, h('button', { class: 'btn', onclick: async (ev) => {
        const pick = boxes.filter((x) => x.cb.checked).map((x) => x.c); if (!pick.length) return;
        ev.currentTarget.disabled = true;
        const name = doc?.name || t('ai_deck_default'); const decks = await db.getAll('decks'); let deck = decks.find((d) => d.name === name && !d.parentId); if (!deck) deck = await db.create('decks', { id: 'deck-gen-' + _hashStr(name), name, parentId: null }, 'deck');
        const now = Date.now();
        const existing = new Set((await db.getAll('cards')).map((c) => c.id));
        let saved = 0, already = 0, failed = 0;
        for (const c of pick) {
          const id = 'card-gen-' + _hashStr('cards|' + deck.id + '|' + c.front + '|' + c.back);
          if (existing.has(id)) { already++; continue; }
          try { await db.create('cards', { id, deckId: deck.id, noteId: 'note-' + id, guid: id.slice(-12), ord: 0, type: 'basic', fields: { front: esc(c.front), back: esc(c.back) }, tags: ['ai-generated'], genFingerprint: id, ...newSchedule(now) }, 'card'); existing.add(id); saved++; }
          catch (e) { failed++; }
        }
        if (!failed) { toast(t('ai_cards_made', { n: saved + already, d: name }) + (already ? ` (${already} موجودة أصلًا، بلا تكرار)` : ''), 'ok'); go('flashcards/deck/' + deck.id); }
        else { ev.currentTarget.disabled = false; toast(`⚠️ جزئي: حُفظ ${saved} وفشل ${failed} من ${pick.length} — أعد الضغط لإكمال الفاشل فقط دون تكرار.`, 'err'); }
      }, html: icon('check') + `<span>${t('ai_save_cards')}</span>` })));
  }
  syncProvider();
  return h('div', { class: 'card' }, h('div', { class: 'card-title', html: icon('ai') + `<h3>${t('ai_gen_title')}</h3>` }),
    h('div', { class: 'banner mb' }, t('ai_online_note')), h('div', { class: 'banner err mb' }, t('ai_accuracy_warn')),
    h('div', { class: 'grid cols-3' }, h('div', { class: 'field' }, h('label', null, t('ai_provider')), provSel), h('div', { class: 'field' }, keyLbl, keyIn, keyHelp, h('label', { class: 'row gap-s mt-s' }, rememberKey, h('span', null, getLang() === 'ar' ? 'حفظ مفتاحي محليًا على هذا الجهاز فقط عند الاستخدام' : 'Save my key locally on this device only when used')), h('button', { class: 'btn ghost small mt-s', type: 'button', onclick: () => { clearKey(provider); keyIn.value = ''; rememberKey.checked = true; } }, getLang() === 'ar' ? 'مسح المفتاح الحالي الآن' : 'Clear current key now'), h('p', { class: 'small muted mt-s' }, getLang() === 'ar' ? 'لا يوجد مفتاح افتراضي أو مضمّن من عندنا. عند الاستخدام يُحفظ مفتاحك محليًا على هذا الجهاز فقط إذا تركت الخيار مفعّلًا؛ localStorage ليس تشفيرًا قويًا، والمفتاح مستبعد من النسخ والتصدير والسجلات والمهام.' : 'There is no default or embedded key from us. When used, your key is saved locally on this device only if you leave the option enabled; localStorage is not strong encryption, and the key is excluded from backups, export, logs and tasks.')), h('div', { class: 'field' }, h('label', null, t('ai_model')), modelSel, custom)),
    h('div', { class: 'field' }, h('label', null, t('ai_source')), docSel), rangeBox, h('div', { class: 'field' }, paste), h('div', { class: 'field' }, h('label', null, t('ai_instructions')), instr),
    h('div', { class: 'grid cols-3' }, h('div', { class: 'field' }, h('label', null, t('ai_what')), kindSel), h('div', { class: 'field' }, h('label', null, t('ai_count')), count), h('div', { class: 'field' }, h('label', null, t('difficulty')), diff)),
    typesRow, h('div', { class: 'row mt gap-s' }, genBtn, elapsedEl), status, out);
}

};
__d['js/features/ai/ai-actions.js'] = function(exports){'use strict';
const keyLinkNode = (url) => h('a', { href: 'https://' + url, target: '_blank', rel: 'noopener noreferrer', class: 'keylink' }, url);

Object.defineProperty(exports,'aiAvailable',{enumerable:true,get:()=>aiAvailable});
Object.defineProperty(exports,'aiMenu',{enumerable:true,get:()=>aiMenu});
Object.defineProperty(exports,'aiAsk',{enumerable:true,get:()=>aiAsk});
Object.defineProperty(exports,'aiGenerate',{enumerable:true,get:()=>aiGenerate});
Object.defineProperty(exports,'aiSlides',{enumerable:true,get:()=>aiSlides});
Object.defineProperty(exports,'openPptStudio',{enumerable:true,get:()=>openPptStudio});
Object.defineProperty(exports,'aiTileBtn',{enumerable:true,get:()=>aiTileBtn});
Object.defineProperty(exports,'aiPageBtn',{enumerable:true,get:()=>aiPageBtn});
Object.defineProperty(exports,'aiGenBtn',{enumerable:true,get:()=>aiGenBtn});
Object.defineProperty(exports,'aiExplainPage',{enumerable:true,get:()=>aiExplainPage});
Object.defineProperty(exports,'_adjustSlideCount',{enumerable:true,get:()=>adjustSlideCount});
Object.defineProperty(exports,'_visual',{enumerable:true,get:()=>({findVisualPages,pdfAssets,findVisualSlides,pptxAssets})});
// AI entry points used across the app (library, flashcards, exams). Nothing here touches the network until the user clicks;
// offline, the buttons just explain that AI needs internet and everything else keeps working.
const db = __r('js/database/db.js');
const { h, esc, apexSrcOptions } = __r('js/services/utils.js');
const { t } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { toast, modal, confirmDialog } = __r('js/components/ui.js');
const askConfirm = async (msg, opts) => { if (typeof confirmDialog === 'function') return confirmDialog(msg, opts); return window.confirm(msg); }; // v5.215 belt-and-braces: never ReferenceError again, even on a stale/mixed shell
const { newSchedule } = __r('js/services/srs.js');
const { go } = __r('js/router.js');
const repo = __r('js/services/repo.js');
const ai = __r('js/services/ai-generate.js');
const pw = __r('js/services/pptx-writer.js');
/* PPT-Gemini save/download root fix (Fariss: «اتعمل وما بيتحفظ وما بيتنزل»):
   buildPptx refuses to build without the lazy ApexStudio chunk (optional
   precache — on mobile data it may never arrive) and its exact-count /
   duplicate gates can also refuse a deck Gemini already made; either way
   BOTH save and download died on the same build and retry could never
   succeed. Resilient build: primary build first; on refusal, rebuild the
   SAME slides studio-free (valid PPTX, every slide) so auto-save and
   download always work and retry never regenerates / spends the key. */
let pptBuildDegraded = false;
async function buildPptxResilient(slides, opts) {
  pptBuildDegraded = false;
  /* No studio chunk on this device: the primary build would await the
     optional-chunk loader unboundedly and then refuse — go straight to
     the studio-free build of the same slides. */
  if (window.ApexStudio) {
    try { return await pw.buildPptx(slides, opts); } catch (e1) { /* fall through */ }
  }
  {
    const had = window.ApexStudio, hadLoad = window.__apexStudioLoad;
    try { delete window.ApexStudio; } catch (e) { window.ApexStudio = undefined; }
    try { delete window.__apexStudioLoad; } catch (e) { window.__apexStudioLoad = undefined; }
    try {
      const blob = await pw.buildPptx(slides, { ...opts, allowNoStudio: true, userEdited: true,
        targetSlides: 0, preserveSlides: false, anatomy: false });
      pptBuildDegraded = true;
      return blob;
    } finally {
      if (had) window.ApexStudio = had;
      if (hadLoad) window.__apexStudioLoad = hadLoad;
    }
  }
}

/* v10 exact slide count without an extra model request: split the
   richest content slide (bullets/items/steps/terms halves, continuation
   title) to grow, merge the two shortest adjacent content slides to
   shrink. Never invents content; if nothing can split/merge, returns
   the deck unchanged and the caller declares the difference. */
function adjustSlideCount(slidesIn, want) {
  const slides = (slidesIn || []).slice();
  if (!want || want < 1) return slides;
  const rich = (s) => Math.max((s.bullets || []).length, (s.items || []).length, (s.steps || []).length, (s.terms || []).length);
  let guard = 0;
  while (slides.length < want && guard++ < 200) {
    let bi = -1, bv = 1;
    slides.forEach((s, i) => { if (s.layout !== 'title' && rich(s) > bv) { bv = rich(s); bi = i; } });
    if (bi < 0) break;
    const s = slides[bi], half = (a) => Math.ceil(a.length / 2);
    const a = { ...s }, b = { ...s, title: String(s.title || '') + ' (تابع)' };
    for (const k of ['bullets', 'items', 'steps', 'terms']) if (Array.isArray(s[k]) && s[k].length > 1) { a[k] = s[k].slice(0, half(s[k])); b[k] = s[k].slice(half(s[k])); }
    slides.splice(bi, 1, a, b);
  }
  guard = 0;
  while (slides.length > want && guard++ < 200) {
    let bi = -1, bv = Infinity;
    for (let i = 1; i < slides.length - 1; i++) { const v = rich(slides[i]) + rich(slides[i + 1]); if (slides[i].layout !== 'title' && v < bv) { bv = v; bi = i; } }
    if (bi < 0) break;
    const a = slides[bi], b = slides[bi + 1], m = { ...a };
    for (const k of ['bullets', 'items', 'steps', 'terms']) if (Array.isArray(a[k]) || Array.isArray(b[k])) m[k] = [...(a[k] || []), ...(b[k] || [])];
    m.notes = [a.notes, b.notes].filter(Boolean).join('\n');
    slides.splice(bi, 2, m);
  }
  return slides;
}
const KINDS = ['txt', 'docx', 'pptx', 'pdf'];
const aiAvailable = (d) => !!d && KINDS.includes(d.kind);
const online = () => navigator.onLine !== false;
(function watchNet() { if (globalThis.__aiNet) return; globalThis.__aiNet = 1; const f = () => document.documentElement.classList.toggle('is-offline', !online()); window.addEventListener('online', f); window.addEventListener('offline', f); f(); })();
const guard = () => true; // v5.205: navigator.onLine lies on Android/WebView and blocked all AI + local fallbacks; attempt the call, classify the real error in Arabic
const errMsg = (e) => (e && /[\u0600-\u06FF]/.test(e.message || '') ? e.message : t({ network: 'ai_err_network', auth: 'ai_err_auth', rate: 'ai_err_rate', nosrc: 'ai_err_nosrc', model: 'ai_err_model', notext: 'ai_err_notext', parse: 'ai_err_parse', nokey: 'ai_err_auth', size: 'ai_err_generic', consent: 'ai_err_generic' }[e.code] || 'ai_err_generic', { msg: e.message }));
const creds = (feature) => ai.featureCreds ? ai.featureCreds(feature || 'chat') : { provider: ai.getProvider(), apiKey: ai.getKey(ai.getProvider()), model: ai.getModel(ai.getProvider()) };
const needKey = (c) => !ai.PROVIDERS[c.provider].noKey && !c.apiKey;
const fmt = (x) => esc(x).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

const ocrPageText = async (docId, n) => { const r = await db.kvGet('stats', `ocr:${docId}:${n}`, null); return r ? (r.text || (r.words || []).map((w) => w.t).join(' ')) : ''; };
// Text of only a page range: PDF pages or PPTX slides. Other file types have no pages.
async function rangeText(src, from, to) {
  const blob = await repo.getBlob(src.blobId); if (!blob) throw new ai.AiError('nosrc', 'file missing');
  if (src.kind === 'pdf') return ai.extractPdfText(blob, 20000000, { from, to, markers: true, pageFallback: (n) => ocrPageText(src.id, n) });
  if (src.kind === 'pptx') {
    const { parsePptx } = __r('js/services/docparse.js'); const r = await parsePptx(await blob.arrayBuffer());
    return (await Promise.all(r.slides.filter((x) => x.n >= from && x.n <= to).map(async (x) => `[شريحة ${x.n}]\n` + [x.title, ...x.lines, await ocrPageText(src.id, x.n)].join('\n')))).join('\n\n');
  }
  return null;
}

async function docText(d, status, big = false) {
  let text = d.textCache || '';
  if (big && d.kind === 'pdf' && text.length >= 390000) text = ''; // the cached copy may have been cut at 400k characters
  if (!text.trim() && d.kind === 'pdf') {
    if (status) status.textContent = t('ai_reading_pdf');
    const blob = await repo.getBlob(d.blobId); if (!blob) throw new ai.AiError('nosrc', 'file missing');
    text = await ai.extractPdfText(blob, big ? 20000000 : 400000, { markers: true, pageFallback: (n) => ocrPageText(d.id, n) }); if (text.trim() && text.length <= 400000) await db.update('documents', d.id, { textCache: text }).catch(() => {});
  }
  if (!text.trim()) throw new ai.AiError('notext', 'no text');
  return text;
}

// ---------- buttons ----------
const mkBtn = (cls, label, onClick, withIcon = true) => h('button', { class: 'btn ai-btn ' + cls, type: 'button', title: label, onclick: (e) => { e.stopPropagation(); onClick(e); }, html: (withIcon ? icon('ai') : '') + `<span>${esc(label)}</span>` });
const aiPageBtn = (d) => (aiAvailable(d) ? mkBtn('ghost', t('ai_btn'), () => aiMenu(d)) : h('span', { hidden: true }));
const aiGenBtn = (kind, opts = {}) => mkBtn('secondary', t(kind === 'cards' ? 'ai_gen_cards_btn' : 'ai_gen_q_btn'), () => aiGenerate({ kind, ...opts }));
const aiTileBtn = (d) => (aiAvailable(d) ? h('button', { class: 'aibtn ai-btn', type: 'button', 'aria-label': t('ai_btn'), title: t('ai_btn'), onclick: (e) => { e.stopPropagation(); aiMenu(d); }, html: icon('ai') }) : null);

function aiMenu(d, opts) {
  if (!guard()) return;
  const ar = (document.documentElement.lang || 'ar') !== 'en'; const L = (a, e) => (ar ? a : e);
  // v5.0: with the file open in the reader the AI button opens the doctor's dock beside the sheet (the old menu stays under "more tools").
  const cur = window.APEX_CURSOR;
  if (!(opts && opts.legacy) && cur && cur.docId === d.id && window.APEX_LIVE) {
    if (window.APEX_LIVE.active()) { toast(L('المحادثة الصوتية مفتوحة بالفعل — أغلقها أولًا أو تابع فيها.', 'Voice chat is already open — close it first or continue there.'), 'err'); return; }
    try { window.APEX_LIVE.open(null, { layout: 'dock', autostart: false, onMore: () => aiMenu(d, { legacy: true }), onText: () => aiAsk(d) }); return; }
    catch (e) { console.error(e); toast(L('تعذّر فتح المحادثة الصوتية — هذه قائمة الذكاء للملف بدلًا منها.', 'Voice chat failed to open — here is the file AI menu instead.'), 'err'); }
  }
  if (ai.ensureChatStyles) ai.ensureChatStyles();
  const ks = ai.keyStatus ? ai.keyStatus() : null;
  const keyBad = !!(ks && (ks.state === 'nokey' || ks.state === 'dead'));
  const offline = navigator.onLine === false;
  const note = h('div', { class: 'apex-keybar' + (keyBad || offline ? ' bad' : ''), role: 'status' },
    (ks ? ks.label : '') + (offline ? L(' · ⚠ يبدو أنك غير متصل: ما يحتاج نت سيشرح سبب توقفه، والمحلي يعمل أوفلاين.', ' · ⚠ You appear offline: online tools will explain, local ones still work.') : ''));
  const status = h('div', { class: 'small', role: 'status', style: { minHeight: '1.2em' } });
  const item = (ic, label, sub, fn, needsKey) => h('button', { class: 'btn secondary apex-menu-item', type: 'button', onclick: () => {
    if (needsKey && keyBad) {
      status.textContent = '';
      status.append(ks.label + ' ', h('button', { class: 'btn sm', type: 'button', onclick: () => { m.close(); if (window.APEX_AI_SETTINGS) window.APEX_AI_SETTINGS(); else toast(L('افتح الإعدادات ← الذكاء الاصطناعي لإضافة مفتاح جديد.', 'Open Settings → AI to add a fresh key.'), 'err'); } }, L('فتح إعدادات المفتاح', 'Open key settings')));
      return;
    }
    m.close(); Promise.resolve().then(fn).catch((e) => { console.error(e); toast(errMsg(e), 'err'); });
  } }, h('span', { html: icon(ic) + `<span>${esc(label)}</span>` }), h('small', null, sub));
  const localSub = keyBad
    ? L('يعمل الآن محليًا من نص الملف بدون مفتاح (استخلاصي موسوم) — وبمفتاح صالح يكون أجود', 'Works now locally from the file text, no key (labelled extractive) — better with a valid key')
    : L('بمفتاحك المحفوظ على جهازك', 'With your key saved on your device');
  // v5.346 Fariss: «ديل ادمجهن في مركز التوليد بحيث المصدر البطاقة
  // الضغطة منها الزر» — ALL old file-AI menu options merged INTO the
  // generation center (GENERATION PAGE): ✨ on the card opens it directly (no
  // intermediate menu), source preset = this card's file (name in the
  // header), kinds include flashcards + exam questions with provider
  // choice, and explain/PPT Studio/audio-explanation tools sit directly
  // under the kinds inside the same page. Legacy modal = fallback only.
  if (!(opts && opts.legacy) && window.ApexGenerate) {
    const needKeyToast = () => toast(ks ? ks.label : L('يحتاج مفتاحًا صالحًا', 'Needs a valid key'), 'err');
    (async () => {
      let file = null;
      try { const blob = await repo.getBlob(d.blobId); if (blob) file = new File([blob], d.fileName || ((d.name||'source') + (d.kind && !/\./.test(d.name||'') ? '.'+d.kind : '')), { type: d.mime || blob.type || '' }); } catch (e) { /* open without preset, honest */ }
      window.ApexGenerate.open((d.kind === 'video' || /^video\//.test(d.mime || '')) ? 'video-translate' : 'ppt', {
        file, sourceFolder: { subjectId: d.subjectId || null, folderId: d.folderId || null }, fileName: d.name || '',
        prompt: L('من ملف: ', 'From file: ') + (d.name || ''),
        tools: [
          { label: '💬 ' + L('شرح — اسأل عن الملف', 'Explain — ask about the file'), sub: L('دردشة شرح: اختر Gemini أو ' + (ai.museName ? ai.museName() : 'Muse'), 'Explanation chat: choose Gemini or Muse'), fn: () => aiAsk(d) },
          ...((d.kind === 'video' || /^video\//.test(d.mime || '')) ? [
            { label: '🎞️ ' + L('ترجمة الفيديو', 'Translate video'), sub: L('اختر جيمني أو زولاي — تبدأ فعليًا من هنا', 'Choose Gemini or Zolai — starts for real from here'), fn: () => window.ApexGenerate.open('video-translate', { file, fileName: d.name || '' }) },
            { label: '🎙️ ' + L('تفريغ الفيديو', 'Transcribe video'), sub: L('اختر جيمني أو زولاي — تفريغ بتوقيتات', 'Choose Gemini or Zolai — timed transcript'), fn: () => window.ApexGenerate.open('transcribe', { file, fileName: d.name || '' }) },
          ] : []),
        ],
        /* v5.405 Fariss: duplicate paths unified — the old cards/questions/
           PPT-Studio/audio-explanation tools are gone from under the kinds;
           each one's value lives INSIDE its tile as an output switcher
           (complete file with your provider, or the preview/save/local path). */
        outputTools: {
          cards: { label: L('معاينة وحفظ في بطاقاتي', 'Preview & save into my cards'), sub: localSub, fn: () => aiGenerate({ kind: 'cards', doc: d }) },
          questions: { label: L('معاينة وحفظ في الامتحانات', 'Preview & save into exams'), sub: L('يحتاج مفتاحًا صالحًا', 'Needs a valid key'), fn: () => (keyBad ? needKeyToast() : aiGenerate({ kind: 'questions', doc: d })) },
          ppt: { label: L('PPT Studio — شرائح مركبة (Gemini/محلي)', 'PPT Studio — composite slides (Gemini/local)'), sub: L('يعمل محليًا أيضًا بدون مفتاح — والعرض الكامل المصمم لزولاي فقط', 'Also works locally without a key — the complete designed deck is Muse-only'), fn: () => aiSlides({ doc: d }) },
          audio: { label: L('صفحة الشرح الصوتي بهذا الملف', 'Audio-explanation page with this file'), sub: L('يفتح صفحة الشرح الصوتي وهذا الملف مختار فيها', 'Opens the audio-explanation page with this file selected'), fn: () => { window.__alPreset = [d.id]; go('audiolec/new'); } },
        },
      });
    })().catch((e) => { console.error(e); toast(errMsg(e), 'err'); });
    return;
  }
  const m = modal({ title: `${t('ai_btn')} — ${d.name}`, wide: true, body: h('div', { class: 'apex-chat-full' }, note,
    h('div', { class: 'apex-chat-log' },
      // v5.345 Fariss: «يظهر نفس خيارات زر التوليد القبيل» — the SAME six
      // generation options appear DIRECTLY in this menu as tiles (not one
      // item that opens the center first). Tapping a tile opens the center
      // preset to that kind, with this file as the source.
      (() => {
        const openKind = async (kind) => {
          if (!window.ApexGenerate) { toast(L('مركز التوليد لم يُحمّل بعد — حدّث الصفحة مرة واحدة.', 'Generation center not loaded yet — refresh once.'), 'err'); return; }
          let file = null;
          try { const blob = await repo.getBlob(d.blobId); if (blob) file = new File([blob], d.fileName || ((d.name||'source') + (d.kind && !/\./.test(d.name||'') ? '.'+d.kind : '')), { type: d.mime || blob.type || '' }); } catch (e) { /* open without preset, honest */ }
          m.close();
          const prompt = (kind === 'video-translate' || kind === 'transcribe') ? '' : L('من ملف: ', 'From file: ') + (d.name || '');
          window.ApexGenerate.open(kind, { file, prompt, fileName: d.name || '', sourceFolder: { subjectId: d.subjectId || null, folderId: d.folderId || null },
            /* v5.405: same unified output switcher as the main path; complete
               PPT/image/video are Muse-only (Gemini cannot make them). */
            provider: (kind === 'ppt' || kind === 'image' || kind === 'video') ? 'muse' : undefined,
            outputTools: {
              cards: { label: L('معاينة وحفظ في بطاقاتي', 'Preview & save into my cards'), sub: localSub, fn: () => aiGenerate({ kind: 'cards', doc: d }) },
              questions: { label: L('معاينة وحفظ في الامتحانات', 'Preview & save into exams'), sub: L('يحتاج مفتاحًا صالحًا', 'Needs a valid key'), fn: () => aiGenerate({ kind: 'questions', doc: d }) },
              ppt: { label: L('PPT Studio — شرائح مركبة (Gemini/محلي)', 'PPT Studio — composite slides (Gemini/local)'), sub: L('يعمل محليًا أيضًا بدون مفتاح — والعرض الكامل المصمم لزولاي فقط', 'Also works locally without a key — the complete designed deck is Muse-only'), fn: () => aiSlides({ doc: d }) },
              audio: { label: L('صفحة الشرح الصوتي بهذا الملف', 'Audio-explanation page with this file'), sub: L('يفتح صفحة الشرح الصوتي وهذا الملف مختار فيها', 'Opens the audio-explanation page with this file selected'), fn: () => { window.__alPreset = [d.id]; go('audiolec/new'); } },
            } });
        };
        const kinds = [
          ['ppt', '📊', L('عرض PPT كامل', 'Complete PPT')],
          ['cards', '🗂️', L('توليد بطاقات مراجعة', 'Generate flashcards')],
          ['questions', '✔️', L('توليد أسئلة امتحان', 'Generate exam questions')],
          ['audio', '🔊', L('صوت / شرح صوتي', 'Audio / spoken lecture')],
          ['image', '🖼️', L('صورة', 'Image')],
          ['video', '🎬', L('فيديو', 'Video')],
          ['video-translate', '🎞️', L('ترجمة فيديو', 'Video translation')],
          ['transcribe', '🎙️', L('تفريغ صوتي', 'Transcription')],
        ];
        const grid = h('div', { class: 'apex-gen-kinds', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(128px,1fr))', gap: '8px' } },
          ...kinds.map(([kind, ic, label]) => h('button', {
            class: 'btn secondary apex-gen-kind', type: 'button', 'data-gen-kind': kind,
            style: { minHeight: '64px', fontWeight: '800', borderRadius: '14px' },
            onclick: () => { Promise.resolve().then(() => openKind(kind)).catch((e) => { console.error(e); toast(errMsg(e), 'err'); }); },
          }, `${ic} ${label}`)));
        return h('div', { class: 'apex-gen-block' },
          h('div', { class: 'small', style: { fontWeight: '800', margin: '2px 0 8px' } }, L('✨ التوليد — اختر النوع (بهذا الملف مصدرًا). الصورة والفيديو وPPT الكامل لزولاي فقط — Gemini لا يولّدها.', '✨ Generate — pick a kind (this file as source). Image, video and complete PPT are Muse-only — Gemini cannot make them.')),
          grid);
      })(),
      item('ai', t('ai_menu_ask'), keyBad ? L('يحتاج مفتاحًا صالحًا — اضغط لمعرفة السبب والحل', 'Needs a valid key — tap for the reason and fix') : L('دردشة كاملة الشاشة عن هذا الملف', 'Full-screen chat about this file'), () => aiAsk(d), true)),
    status),
    actions: [{ label: t('close'), kind: 'ghost' }] });
}

// ---------- v3: pages whose content is a picture (scanned page, table or diagram that cannot be copied) ----------
// ---------- v4: copy the source's pictures / tables into the new PPTX at their original resolution ----------
const MULM = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
function mergeBoxes(list) {
  let boxes = list.map((b) => ({ ...b })); let changed = true; const T = 3;
  while (changed) {
    changed = false;
    outer: for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      if (a.x0 <= b.x1 + T && b.x0 <= a.x1 + T && a.y0 <= b.y1 + T && b.y0 <= a.y1 + T) { boxes[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), ns: Math.max(a.ns, b.ns) }; boxes.splice(j, 1); changed = true; break outer; }
    }
  }
  return boxes.sort((a, b) => (a.y0 - b.y0) || (a.x0 - b.x0));
}
// A page is "visual" when it has almost no text layer (and no saved OCR text), or carries a large image that is not repeated on most pages (logos/backgrounds are ignored).
// rows.embed = every page with its picture boxes (in points, top-left origin) so the pictures can be copied; rows.scan = pages with no text layer.
async function findVisualPages(blob, from, to, docId) {
  const { loadPdfjs } = __r('js/services/pdfjs-loader.js'); const pdfjs = await loadPdfjs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }); const pdf = await task.promise;
  const lo = Math.max(1, from || 1), hi = Math.min(pdf.numPages, to || Infinity); const rows = []; const seen = new Map(); const seenAll = new Map(); const OPS = pdfjs.OPS;
  try {
    for (let n = lo; n <= hi; n++) {
      const pg = await pdf.getPage(n); const tc = await pg.getTextContent(); let len = tc.items.map((i) => i.str).join('').trim().length;
      if (len < 40) { const o = await ocrPageText(docId, n); if (o && o.trim().length >= 40) len = o.trim().length; }
      const big = new Set(); const imgs = []; const vp = pg.getViewport({ scale: 1 });
      try {
        const ops = await pg.getOperatorList(); const base = vp.transform; let ctm = [1, 0, 0, 1, 0, 0]; const stack = [];
        for (let k = 0; k < ops.fnArray.length; k++) {
          const f = ops.fnArray[k]; const a = ops.argsArray[k]; let w, h;
          if (f === OPS.save) { stack.push(ctm); continue; }
          if (f === OPS.restore) { if (stack.length) ctm = stack.pop(); continue; }
          if (f === OPS.transform) { if (a && a.length === 6) ctm = MULM(ctm, a); continue; }
          if (f === OPS.paintFormXObjectBegin) { stack.push(ctm); if (a && a[0] && a[0].length === 6) ctm = MULM(ctm, a[0]); continue; }
          if (f === OPS.paintFormXObjectEnd) { if (stack.length) ctm = stack.pop(); continue; }
          if (f === OPS.paintInlineImageXObject) { const im = a && a[0]; if (!im) continue; w = im.width; h = im.height; }
          else if (f === OPS.paintImageXObject || f === OPS.paintImageMaskXObject) { w = a && a[1]; h = a && a[2]; }
          else continue;
          const id = w + 'x' + h; // pdf.js object ids are per page, so a repeated logo/background is recognised by its pixel size
          if (w >= 200 && h >= 200 && w * h >= 60000) big.add(id);
          if (f !== OPS.paintImageMaskXObject && w >= 120 && h >= 120 && w * h >= 30000) {
            const T = MULM(base, ctm); const xs = [], ys = [];
            [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([u, v]) => { xs.push(T[0] * u + T[2] * v + T[4]); ys.push(T[1] * u + T[3] * v + T[5]); });
            const x0 = Math.max(0, Math.min(...xs)), y0 = Math.max(0, Math.min(...ys)), x1 = Math.min(vp.width, Math.max(...xs)), y1 = Math.min(vp.height, Math.max(...ys));
            if (x1 - x0 >= 30 && y1 - y0 >= 30) imgs.push({ id, x0, y0, x1, y1, ns: w / (x1 - x0) });
          }
        }
      } catch (e) { /* ignore: text-only decision */ }
      big.forEach((id) => seen.set(id, (seen.get(id) || 0) + 1)); new Set(imgs.map((x) => x.id)).forEach((id) => seenAll.set(id, (seenAll.get(id) || 0) + 1));
      rows.push({ n, len, big, imgs, pw: vp.width, ph: vp.height }); try { pg.cleanup(); } catch (e) { /* ignore */ }
    }
  } finally { try { await task.destroy(); } catch (e) { /* ignore */ } }
  const total = rows.length; const repeated = (id) => total >= 6 && seen.get(id) > total * 0.4; const repeatedAll = (id) => total >= 6 && seenAll.get(id) > total * 0.4;
  const out = []; out.embed = []; out.scan = [];
  for (const r of rows) {
    const own = [...r.big].filter((id) => !repeated(id));
    if (r.len < 40) { out.push({ n: r.n, why: 'scan' }); out.scan.push(r.n); } else if (own.length) out.push({ n: r.n, why: 'image' });
    const boxes = mergeBoxes(r.imgs.filter((x) => !repeatedAll(x.id)).map(({ x0, y0, x1, y1, ns }) => ({ x0, y0, x1, y1, ns })));
    if (boxes.length) out.embed.push({ n: r.n, boxes, pw: r.pw, ph: r.ph });
  }
  return out;
}
async function renderRegion(pg, x0, y0, w, h, s, maxSide = 5200) {
  s = Math.min(Math.max(0.5, s), 8); const long = Math.max(w, h) * s; if (long > maxSide) s = maxSide / Math.max(w, h);
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * s)); cv.height = Math.max(1, Math.round(h * s));
  const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
  await pg.render({ canvasContext: cx, viewport: pg.getViewport({ scale: s, offsetX: -x0 * s, offsetY: -y0 * s }) }).promise;
  const png = cv.width * cv.height <= 2500000; // small pictures / tables stay lossless PNG; big photos and scans use JPEG at 95 percent
  const blob = await new Promise((res) => cv.toBlob(res, png ? 'image/png' : 'image/jpeg', 0.95)); const data = new Uint8Array(await blob.arrayBuffer());
  const r = { data, mime: png ? 'image/png' : 'image/jpeg', w: cv.width, h: cv.height }; cv.width = cv.height = 0; return r;
}
// PDF: pictures are cut out of their page at (at least) their native resolution; scanned pages, chosen pages or "whole page" mode are rendered whole at high resolution.
async function pdfAssets(blob, vis, { mode = 'img', forced = [] } = {}) {
  const { loadPdfjs } = __r('js/services/pdfjs-loader.js'); const pdfjs = await loadPdfjs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }); const pdf = await task.promise; const out = [];
  const emb = new Map((vis.embed || []).map((e) => [e.n, e])); const scan = new Set(vis.scan || []);
  const pages = [...new Set([...emb.keys(), ...scan, ...forced])].filter((n) => n >= 1 && n <= pdf.numPages).sort((a, b) => a - b);
  try {
    for (const n of pages) {
      const pg = await pdf.getPage(n); const vp = pg.getViewport({ scale: 1 }); const e = emb.get(n);
      const whole = forced.includes(n) || mode === 'page' || !e;
      try {
        if (whole) { const ns = e ? Math.max(...e.boxes.map((b) => b.ns)) : 0; const s = ns > 0 ? Math.max(ns, 2) : Math.min(4, 3200 / Math.max(vp.width, vp.height)); out.push({ n, part: 1, whole: true, ...(await renderRegion(pg, 0, 0, vp.width, vp.height, s)) }); }
        else { let k = 0; for (const b of e.boxes) out.push({ n, part: ++k, whole: false, ...(await renderRegion(pg, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, b.ns)) }); }
      } catch (err) { console.error('copy page image failed', n, err); out.failed = (out.failed || []).concat(n); }
      try { pg.cleanup(); } catch (e2) { /* ignore */ }
    }
  } finally { try { await task.destroy(); } catch (e) { /* ignore */ } }
  return out;
}
// PPTX: the picture files are copied byte for byte (same pixels, same compression).
// EMF header: the picture's bounds give its real width:height (so the copied picture keeps its proportions)
function emfAspect(bytes) {
  try { const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); if (dv.getUint32(0, true) !== 1) return 0; const w = dv.getInt32(16, true) - dv.getInt32(8, true), hh = dv.getInt32(20, true) - dv.getInt32(12, true); return w > 0 && hh > 0 ? w / hh : 0; } catch (e) { return 0; }
}
async function pptxAssets(zip, embedRows) {
  const out = [];
  for (const r of embedRows) {
    let part = 0;
    for (const f of r.files) {
      const z = zip.file(f); if (!z) continue; const ext = ((f.match(/\.([a-z0-9]+)$/i) || [])[1] || '').toLowerCase(); const bytes = await z.async('uint8array');
      const mime = ext === 'png' ? 'image/png' : ext === 'gif' ? 'image/gif' : ext === 'webp' ? 'image/webp' : ext === 'emf' ? 'image/x-emf' : 'image/jpeg'; let w = 4, h = 3;
      if (ext === 'emf') { const a = emfAspect(bytes); if (a) { w = a; h = 1; } }
      try { const bmp = await createImageBitmap(new Blob([bytes], { type: mime })); w = bmp.width; h = bmp.height; bmp.close && bmp.close(); } catch (e) { /* keep a 4:3 frame */ }
      out.push({ n: r.n, part: ++part, whole: false, data: bytes, mime, w, h });
    }
  }
  return out;
}
const parsePageList = (s) => { const set = new Set(); String(s || '').split(/[\s,;،]+/).forEach((p) => { const m = p.match(/^(\d{1,4})(?:[-–](\d{1,4}))?$/); if (m) { const a = +m[1], b = m[2] ? +m[2] : a; for (let k = Math.min(a, b); k <= Math.max(a, b) && set.size < 400; k++) set.add(k); } }); return [...set]; };
// puts each copied picture right after the slide(s) that carry the same source page (slides know their pages through "pg"); with no page info the pictures are spread by position
function insertVisualSlides(slides, assets, ar, kind, span) {
  if (!assets || !assets.length) return slides;
  const head = slides[0] && slides[0].layout === 'title' ? [slides[0]] : []; const rest = slides.slice(head.length);
  const cntByPage = {}; assets.forEach((a) => { cntByPage[a.n] = (cntByPage[a.n] || 0) + 1; });
  const unitAr = kind === 'pptx' ? 'الشريحة' : 'الصفحة', unitEn = kind === 'pptx' ? 'slide' : 'page';
  const bil = slides.some((x) => x.layout === 'bilingual');
  const mk = (a) => ({ layout: 'image', title: (bil ? `Source ${unitEn} ${a.n} | ${unitAr} ${a.n} من المصدر` : ar ? `${unitAr} ${a.n} من المصدر` : `Source ${unitEn} ${a.n}`) + (cntByPage[a.n] > 1 ? ` (${a.part}/${cntByPage[a.n]})` : ''), images: [{ data: a.data, mime: a.mime, w: a.w, h: a.h, alt: `${unitEn} ${a.n}` }], pg: [a.n], notes: '' });
  const pending = assets.slice().sort((a, b) => a.n - b.n || a.part - b.part); const outS = [...head]; const known = rest.some((s) => s.pg && s.pg.length);
  if (!known) {
    // no page info from the model: place by proportion of the WHOLE source (page 30 of 60 -> the slide at ~50% of the deck), never by the last picture's page
    const lo = (span && span.lo) || 1; const hi = Math.max((span && span.hi) || 0, ...pending.map((a) => a.n), lo); const total = rest.length;
    const pos = (a) => Math.min(total, Math.max(1, Math.ceil(((a.n - lo + 1) / (hi - lo + 1)) * total))); // slide that covers this page; never 0 (0 matched no slide and pushed the picture to the end)
    rest.forEach((s, i) => { outS.push(s); pending.filter((a) => pos(a) === i + 1 && !a._d).forEach((a) => { a._d = true; outS.push(mk(a)); }); });
    pending.filter((a) => !a._d).forEach((a) => outS.push(mk(a))); return outS;
  }
  const flush = (cond) => { while (pending.length && cond(pending[0])) outS.push(mk(pending.shift())); };
  let prevMax = 0;
  for (const s of rest) {
    const has = s.pg && s.pg.length; const kmin = has ? Math.min(...s.pg) : prevMax, kmax = has ? Math.max(...s.pg) : prevMax;
    flush((a) => a.n < kmin); outS.push(s); flush((a) => a.n <= kmax); prevMax = Math.max(prevMax, kmax);
  }
  flush(() => true); return outS;
}
async function pdfPageCount(blob) {
  const { loadPdfjs } = __r('js/services/pdfjs-loader.js'); const pdfjs = await loadPdfjs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false });
  try { return (await task.promise).numPages; } finally { try { await task.destroy(); } catch (e) { /* ignore */ } }
}
async function renderPagesJpeg(blob, pages, maxW = 1100) {
  const { loadPdfjs } = __r('js/services/pdfjs-loader.js'); const pdfjs = await loadPdfjs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }); const pdf = await task.promise; const out = {};
  try {
    for (const n of pages) {
      const pg = await pdf.getPage(n); const base = pg.getViewport({ scale: 1 }); const vp = pg.getViewport({ scale: Math.min(2.2, maxW / base.width) });
      const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
      await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      out[n] = cv.toDataURL('image/jpeg', 0.72).split(',')[1]; cv.width = cv.height = 0; try { pg.cleanup(); } catch (e) { /* ignore */ }
    }
  } finally { try { await task.destroy(); } catch (e) { /* ignore */ } }
  return out;
}
// PPTX: pictures inside slides (a table or diagram pasted as an image). Logos/backgrounds used on most slides are ignored.
async function findVisualSlides(blob, from, to) {
  const JSZip = window.JSZip; const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const names = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => Number(a.match(/(\d+)\.xml/)[1]) - Number(b.match(/(\d+)\.xml/)[1]));
  const lo = Math.max(1, from || 1), hi = Math.min(names.length, to || Infinity); const rows = []; const useCount = new Map();
  for (let i = lo; i <= hi; i++) {
    const nm = names[i - 1]; const xml = await zip.file(nm).async('string');
    const text = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join('').trim();
    const relF = zip.file(nm.replace('slides/', 'slides/_rels/') + '.rels'); const files = new Set();
    if (relF) { const rx = await relF.async('string'); for (const m of rx.matchAll(/Target="([^"]+)"/g)) { const t = m[1]; if (/media\/[^"]+\.(png|jpe?g|webp|gif|emf)$/i.test(t)) files.add('ppt/' + t.replace(/^(\.\.\/)+/, '')); } }
    files.forEach((f) => useCount.set(f, (useCount.get(f) || 0) + 1)); rows.push({ n: i, len: text.length, files: [...files] });
  }
  const total = rows.length; const out = []; const embedRows = [];
  for (const r of rows) {
    const own = [], emb = []; for (const f of r.files) { if (total >= 6 && useCount.get(f) > total * 0.4) continue; const z = zip.file(f); if (!z) continue; const buf = await z.async('uint8array'); if (buf.length >= 15000) own.push({ f, size: buf.length }); if (buf.length >= 6000) emb.push(f); }
    if (own.length) out.push({ n: r.n, why: r.len < 40 ? 'scan' : 'image', files: own.sort((a, b) => b.size - a.size).slice(0, 3).map((x) => x.f) });
    if (emb.length) embedRows.push({ n: r.n, files: emb });
  }
  return { rows: out, embedRows, zip };
}
async function slideImagesJpeg(zip, rows, maxW = 1100) {
  const out = {}; const kept = [];
  for (const r of rows) {
    const list = [];
    for (const f of r.files) {
      try {
        const bmp = await createImageBitmap(new Blob([await zip.file(f).async('uint8array')]));
        if (bmp.width < 200 || bmp.height < 200) { bmp.close && bmp.close(); continue; }
        const k = Math.min(1, maxW / bmp.width); const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
        const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(bmp, 0, 0, cv.width, cv.height);
        list.push(cv.toDataURL('image/jpeg', 0.75).split(',')[1]); bmp.close && bmp.close(); cv.width = cv.height = 0;
      } catch (e) { /* undecodable image: ignored */ }
    }
    if (list.length) { out[r.n] = list; kept.push(r.n); }
  }
  return { images: out, pages: kept };
}
const pageList = (arr) => { const a = [...arr].sort((x, y) => x - y); const r = []; for (let i = 0; i < a.length; i++) { let j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; r.push(j > i ? `${a[i]}–${a[j]}` : `${a[i]}`); i = j; } return r.join(', '); };


// ---------- PPT Studio form layout (v5.304 device fix) ----------
// Fariss device screenshots: the creation form was one long column,
// advanced fields filled the screen, and long checkbox labels wrapped
// BELOW their box (global .row is flex-wrap). Scoped rules only: basics
// on the first screen, advanced collapsed, every checkbox glued to the
// start of its text in RTL/LTR, phone 2-column basics, tablet wide.
function ensurePptFormStyles() {
  if (document.getElementById('apex-ppt-form-css')) return;
  const st = document.createElement('style'); st.id = 'apex-ppt-form-css';
  st.textContent = [
    '[data-ppt-studio-form]{display:flex;flex-direction:column;gap:10px;min-width:0}',
    '[data-ppt-studio-form] .field{margin:0;min-width:0}',
    '[data-ppt-studio-form] .field>label{display:block;margin-bottom:5px;font-weight:650}',
    '[data-ppt-studio-form] select,[data-ppt-studio-form] input:not([type=checkbox]),[data-ppt-studio-form] textarea{width:100%;min-width:0;box-sizing:border-box}',
    '.ppt-basics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
    '.ppt-design{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
    '.ppt-design .ppt-font-field{grid-column:1/-1}',
    '.ppt-check{display:flex!important;flex-wrap:nowrap!important;align-items:flex-start!important;gap:8px!important;min-height:44px;margin:0!important;cursor:pointer;text-align:start}',
    '.ppt-check>input[type=checkbox]{flex:0 0 auto!important;width:24px!important;height:24px!important;min-height:0!important;margin:2px 0 0!important;padding:0!important}',
    '.ppt-check>span{flex:1 1 auto;min-width:0;line-height:1.55;overflow-wrap:break-word}',
    '.ppt-prof{padding:10px 12px;border:1px solid var(--border);border-radius:12px;background:var(--surface2,transparent)}',
    '.ppt-advanced{border:1px solid var(--border);border-radius:12px;padding:0 12px}',
    '.ppt-advanced>summary{display:flex;align-items:center;gap:8px;min-height:48px;cursor:pointer;font-weight:750;list-style-position:inside}',
    '.ppt-advanced>summary .ppt-adv-hint{font-weight:400;font-size:.82rem;opacity:.72;min-width:0;overflow-wrap:break-word}',
    '.ppt-advanced-body{display:flex;flex-direction:column;gap:10px;padding:2px 0 12px;min-width:0}',
    '.ppt-advanced:not([open])>.ppt-advanced-body{display:none!important}',
    '.ppt-advanced-body details:not([open])>.grid{display:none!important}',
    '.ppt-advanced>summary>span:first-child{flex:0 0 auto;white-space:nowrap}',
    '.ppt-advanced-body details{margin:0}',
    '.ppt-advanced-body details>summary{display:flex;align-items:center;min-height:44px;cursor:pointer;font-weight:700}',
    '.ppt-advanced-body .grid.cols-3{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
    '.ppt-advanced-body .grid.cols-3>input[type=password]{grid-column:1/-1;grid-row:2}',
    '.ppt-range{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center}',
    '.ppt-range input{min-width:0}',
    '[data-anatomy-fields]{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
    '[data-anatomy-fields][hidden]{display:none!important}',
    '.ppt-snap-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px}',
    '.ppt-snap-row .ppt-check{min-height:44px;align-items:center!important}',
    '.ppt-snap-row .ppt-check>input[type=checkbox]{margin-top:0!important}',
    '.ppt-actions{position:sticky;bottom:0;z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:8px;background:var(--surface);padding:8px 0 2px;margin:0}',
    '.ppt-actions .btn{min-height:48px}',
    '.ppt-actions .ppt-generate{flex:1 1 180px}',
    '.ppt-actions .ppt-elapsed{flex:1 1 100%;order:3}',
    '@media(max-width:340px){.ppt-basics,.ppt-design{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.ppt-advanced{padding:0 10px}}',
    '@media(min-width:700px){.modal.wide:has([data-ppt-studio-form]){width:min(920px,calc(100vw - 32px));max-width:min(920px,calc(100vw - 32px))}.ppt-design{grid-template-columns:repeat(3,minmax(0,1fr))}.ppt-design .ppt-font-field{grid-column:auto}.ppt-advanced-body .grid.cols-3{grid-template-columns:repeat(3,minmax(0,1fr))}.ppt-advanced-body .grid.cols-3>input[type=password]{grid-column:auto;grid-row:auto}}'
  ].join('\n');
  document.head.append(st);
}

// ---------- PPT Studio: one entry, lazy editor module ----------
let __psLoad = null;
function loadPptStudio() {
  if (window.ApexPptStudio) return Promise.resolve(window.ApexPptStudio);
  if (!__psLoad) __psLoad = new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = 'apex-ppt-studio.js?v=10';
    sc.onload = () => (window.ApexPptStudio ? res(window.ApexPptStudio) : rej(new Error('ppt studio module missing')));
    sc.onerror = () => { __psLoad = null; sc.remove(); rej(new Error('ppt studio load failed')); };
    document.head.append(sc);
  });
  return __psLoad;
}
window.__apexPptStudioLoad = loadPptStudio;
function saveStudioDraft(PS, slides, name, L) {
  const drafts = PS.listDrafts();
  const same = drafts.find((d) => d.name === name);
  if (same && !window.confirm(L(`توجد مسودة بنفس الاسم «${name}». استبدالها بالنسخة الحالية؟`, `A draft named "${name}" exists. Replace it with the current version?`))) return null;
  const rec = PS.saveDraft({ id: same ? same.id : 'draft-' + Date.now().toString(36), name, slides });
  toast(L('حُفظت المسودة أوفلاين — تابعها من PPT Studio', 'Draft saved offline — continue it from PPT Studio'), 'ok');
  return rec;
}
async function openDeckEditor({ slides, name, draftId = null }) {
  const ar = (document.documentElement.lang || 'ar') !== 'en'; const L = (a, e) => (ar ? a : e);
  const PS = await loadPptStudio();
  const nameIn = h('input', { type: 'text', value: name || 'slides', 'aria-label': L('اسم العرض', 'Deck name'), style: { direction: 'auto' } });
  const host = h('div', { class: 'mt' });
  const status = h('div', { class: 'small muted mt-s', dir: 'auto' });
  let fontScale = 1.3;
  try { const v = Number(localStorage.getItem('apex-ppt-font-scale')); if (v >= 0.85 && v <= 1.8) fontScale = v; } catch (e) {}
  const build = async () => {
    const pick = slides.filter((x) => x._keep !== false);
    if (!pick.length) throw new Error(L('اختر شريحة واحدة على الأقل', 'Pick at least one slide'));
    if (!window.ApexStudio && window.__apexStudioLoad) await Promise.race([window.__apexStudioLoad(), new Promise((r) => setTimeout(() => r(false), 2500))]).catch(() => false);
    const blob = await buildPptxResilient(pick, { targetSlides: pick.length, preserveSlides: true, userEdited: true,
      templateMode: 'F', title: nameIn.value.trim() || pick[0].title, logo: true, JSZip: window.JSZip, fontScale });
    const base = (nameIn.value.trim() || 'slides').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'slides';
    return new File([blob], base + '.pptx', { type: blob.type || 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  };
  const dlBtn = h('button', { class: 'btn', type: 'button', onclick: async () => {
    try { const f = await build(); const url = URL.createObjectURL(f); const a = h('a', { href: url, download: f.name }); document.body.append(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000); status.textContent = L('بدأ تنزيل الملف: ', 'Download started: ') + f.name; }
    catch (e) { console.error(e); status.textContent = ''; status.append(L('⚠ تعذّر بناء/تنزيل ملف PPTX: ', '⚠ Could not build/download the PPTX: ') + String((e && e.message) || e) + L(' — الشرائح جاهزة، اضغط «إعادة المحاولة» دون إعادة توليد. ', ' — slides are ready; tap Retry without regenerating. '), h('button', { class: 'btn secondary sm', type: 'button', onclick: () => dlBtn.click() }, L('إعادة المحاولة', 'Retry'))); }
    finally { if (window.ApexPptSaveFix && window.ApexPptSaveFix.clearBusy) window.ApexPptSaveFix.clearBusy(); }
  } }, L('تنزيل PPTX', 'Download PPTX'));
  const saveLibBtn = h('button', { class: 'btn secondary', type: 'button', onclick: async () => {
    try {
      const f = await build();
      const docs = await db.getAll('documents');
      if (docs.some((d) => d.name === f.name) && !(await askConfirm(L(`يوجد ملف بنفس الاسم «${f.name}» في المكتبة. الحفظ سيضيف نسخة جديدة ولن يمسح القديمة. متابعة؟`, `A file named "${f.name}" already exists. Saving adds a new copy and keeps the old one. Continue?`)))) return;
      const rec = await repo.addDocumentFromFile(f, { origin: 'generated', generatedBy: 'studio' });
      toast(L('تم الحفظ في المكتبة', 'Saved to the library'), 'ok');
      status.textContent = ''; status.append(h('a', { href: `#/library/doc/${rec.id}` }, L('فتح الشرائح', 'Open the slides')));
    } catch (e) { console.error(e); status.textContent = ''; status.append(L('⚠ تعذّر الحفظ في المكتبة: ', '⚠ Could not save to the library: ') + String((e && e.message) || e) + L(' — اضغط «إعادة الحفظ» دون إعادة توليد. ', ' — tap Save again without regenerating. '), h('button', { class: 'btn secondary sm', type: 'button', onclick: () => saveLibBtn.click() }, L('إعادة الحفظ', 'Save again'))); }
    finally { if (window.ApexPptSaveFix && window.ApexPptSaveFix.clearBusy) window.ApexPptSaveFix.clearBusy(); }
  } }, L('حفظ في المكتبة', 'Save to library'));
  const body = h('div', { 'data-ppt-deck-editor': '1' },
    h('div', { class: 'field' }, h('label', null, L('اسم العرض', 'Deck name')), nameIn), host,
    h('div', { class: 'row gap-s mt wrap' }, dlBtn, saveLibBtn), status);
  const m = modal({ title: L('PPT Studio — تحرير العرض', 'PPT Studio — edit deck'), wide: true, body, actions: [{ label: t('close'), kind: 'ghost' }] });
  PS.mountEditor(host, {
    slides,
    getFontScale: () => fontScale,
    setFontScale: (v) => { fontScale = v; try { localStorage.setItem('apex-ppt-font-scale', String(v)); } catch (e) {} },
    onChange: () => {},
    onSaveDraft: () => {
      const rec = saveStudioDraft(PS, slides, nameIn.value.trim() || 'slides', L);
      if (rec) draftId = rec.id;
    },
  });
  return m;
}
async function openPptStudio({ mode = 'create' } = {}) {
  const ar = (document.documentElement.lang || 'ar') !== 'en'; const L = (a, e) => (ar ? a : e);
  const [allDocs, PS] = await Promise.all([db.getAll('documents'), loadPptStudio().catch(() => null)]);
  const pptxDocs = allDocs.filter((d) => d.kind === 'pptx');
  const drafts = PS ? PS.listDrafts() : [];
  const body = h('div', { 'data-ppt-studio-home': '1' });
  const m = modal({ title: L('PPT Studio — إنشاء وتحرير العروض', 'PPT Studio — create & edit decks'), wide: true, body, actions: [{ label: t('close'), kind: 'ghost' }] });
  const row = (title, sub, buttons) => h('div', { class: 'list-item', style: { alignItems: 'center', gap: '10px' } },
    h('div', { class: 'grow', style: { direction: 'auto' } }, h('b', null, title), sub ? h('div', { class: 'small muted' }, sub) : null),
    h('div', { class: 'row gap-s wrap' }, buttons));
  const btn = (label, fn, cls) => h('button', { class: 'btn ' + (cls || 'secondary') + ' sm', type: 'button', onclick: () => { m.close(); fn(); } }, label);
  body.append(
    h('h4', null, L('إنشاء جديد', 'Create new')),
    row(L('من موضوع أو ملف (ذكاء اصطناعي)', 'From a topic or file (AI)'), L('نموذج واحد: أساسي ظاهر ومتقدم مطوي', 'One form: basics visible, advanced collapsed'),
      [btn(L('ابدأ', 'Start'), () => aiSlides({ doc: null }), '')]),
    row(L('عرض فارغ (تحرير يدوي أوفلاين)', 'Blank deck (manual editing, offline)'), L('بدون مفتاح وبدون نت', 'No key, no internet'),
      [btn(L('ابدأ', 'Start'), () => openDeckEditor({ name: L('عرض جديد', 'New deck'), slides: [
        { layout: 'title', kind: 'title', title: L('عنوان العرض', 'Deck title'), subtitle: '', notes: '', pg: [], _edited: true },
        { layout: 'bullets', kind: 'content', title: L('شريحة أولى', 'First slide'), bullets: [L('اكتب هنا', 'Write here')], notes: '', pg: [], _edited: true },
      ] }), '')]),
    h('h4', { class: 'mt' }, L('متابعة التحرير (مسودات أوفلاين)', 'Continue editing (offline drafts)')),
    ...(drafts.length ? drafts.map((d) => row(d.name, `${d.slides.length} ${L('شريحة', 'slides')} · ${new Date(d.updated).toLocaleString()}`,
      [btn(L('متابعة', 'Continue'), () => openDeckEditor({ slides: JSON.parse(JSON.stringify(d.slides)), name: d.name, draftId: d.id })),
       h('button', { class: 'btn ghost sm', type: 'button', 'aria-label': L('حذف المسودة', 'Delete draft'), onclick: (e) => {
         if (!window.confirm(L('حذف هذه المسودة نهائياً؟', 'Delete this draft permanently?'))) return;
         PS.deleteDraft(d.id); e.target.closest('.list-item').remove();
       } }, '🗑')]))
      : [h('p', { class: 'small muted' }, L('لا مسودات بعد — احفظ مسودة من المحرر وستجدها هنا أوفلاين.', 'No drafts yet — save one from the editor and it will be here offline.'))]),
    h('h4', { class: 'mt' }, L('عروض محفوظة في المكتبة', 'Decks saved in the library')),
    ...(pptxDocs.length ? pptxDocs.slice(0, 20).map((d) => row(d.name, '',
      [btn(L('فتح القارئ', 'Open reader'), () => go('library/doc/' + d.id)),
       btn(L('شرائح من هذا الملف', 'Slides from this file'), () => aiSlides({ doc: d }))]))
      : [h('p', { class: 'small muted' }, L('لا عروض PPTX في المكتبة بعد.', 'No PPTX decks in the library yet.'))]));
  if (mode === 'open') body.scrollTop = 0;
  return m;
}

// ---------- generate a slide deck (NotebookLM-style) ----------
window.apexAiSlidesFromText = (o) => aiSlides(o);
async function aiSlides({ doc = null, text: presetText = null, name = '' } = {}) {
  if (!guard()) return;
  const ar = (document.documentElement.lang || 'ar') !== 'en'; const L = (a, e) => (ar ? a : e);
  const [allDocs, subjects] = await Promise.all([db.getAll('documents'), db.getAll('subjects')]);
  const docs = allDocs.filter((x) => KINDS.includes(x.kind));
  const docSel = h('select', null, (presetText ? [h('option', { value: '__text__', selected: true }, L('نص المحاضرة: ', 'Lecture text: ') + name)] : []).concat([h('option', { value: '__topic__', selected: !doc && !presetText }, L('موضوع (بدون ملف)', 'Topic (no file)'))]).concat(apexSrcOptions(docs, doc && doc.id)));
  const topicIn = h('input', { type: 'text', placeholder: L('مثال: الجهاز المناعي، الأنيميا، الفطريات', 'e.g. Immune system, anemia, fungi'), style: { direction: 'auto' } });
  const topicBox = h('div', { class: 'field', hidden: docSel.value !== '__topic__' }, h('label', null, L('الموضوع', 'Topic')), topicIn);
  let styleObj = null; let verbTouched = false; let fsPrompt = null; const unitWord = (kind, isAr) => (kind === 'pptx' ? (isAr ? 'الشرائح' : 'slides') : (isAr ? 'الصفحات' : 'pages'));
  const verbCb = h('input', { type: 'checkbox', checked: false });
  const verbBox = h('div', null, h('label', { class: 'ppt-check' }, verbCb, h('span', { class: 'small', dir: 'auto' }, L('نقل حرفي كامل: يُنقل كل حرف من المصدر بلا اختصار ولا حذف ولا إضافة (يُفعَّل تلقائياً إذا طلبتَ ذلك صراحةً في التعليمات؛ الشرح المطلوب يعمل في وضع عادي)', 'Verbatim: every character of the source is carried over, nothing shortened, dropped or added (switches on only when your instructions explicitly ask for it; requests for an explanation work in normal mode)'))));
  const embedCb = h('input', { type: 'checkbox', checked: true }); const logoCb = h('input', { type: 'checkbox', checked: true });
  const snapSel = h('select', null, h('option', { value: 'img' }, L('الصور والجداول المصوّرة بدقتها الأصلية', 'Pictures and picture-tables at their original resolution')), h('option', { value: 'page' }, L('الصفحة كاملة (لقطة عالية الدقة) لكل صفحة فيها صورة أو جدول', 'The whole page (high-resolution snapshot) for every page with a picture or table')));
  const forceIn = h('input', { type: 'text', placeholder: L('صفحات تُنسخ كاملة كصور كما هي، مثال: 3, 7-9', 'Pages to copy whole as pictures, e.g. 3, 7-9'), style: { direction: 'ltr' } });
  const forceBox = h('div', { class: 'field', hidden: true }, h('label', null, L('نسخ صفحات معيّنة كصور (اختياري، للجداول والرسوم المتجهة)', 'Copy specific pages as pictures (optional, for vector tables and drawings)')), forceIn);
  const appendixCb = h('input', { type: 'checkbox', checked: false });
  const appendixBox = h('div', null, h('label', { class: 'ppt-check' }, appendixCb, h('span', { class: 'small', dir: 'auto' }, L('شرائح ملحق اختيارية للنص الكامل (بدونها يبقى النص الكامل في ملاحظات المتحدث وعدد الشرائح مسقوف)', 'Optional appendix slides with the full text (without them the full text stays in speaker notes and the count stays capped)'))));
  const embedBox = h('div', { hidden: true }, h('label', { class: 'ppt-check' }, embedCb, h('span', { class: 'small', dir: 'auto' }, L('انسخ صور المصدر وجداوله المصوّرة إلى ملف الـ PPT بنفس دقتها', 'Copy the source pictures and picture-tables into the PPT at the same resolution'))), h('div', { class: 'field' }, snapSel), forceBox, h('label', { class: 'ppt-check' }, logoCb, h('span', { class: 'small', dir: 'auto' }, L('إظهار شعار APEX على كل شريحة', 'Show the APEX logo on every slide'))));
  const pFrom = h('input', { type: 'number', min: 1, placeholder: t('ai_page_from') }); const pTo = h('input', { type: 'number', min: 1, placeholder: t('ai_page_to') });
  const rangeBox = h('div', { class: 'field', hidden: true }, h('label', null, t('ai_pages')), h('div', { class: 'ppt-range' }, pFrom, h('span', { class: 'muted', 'aria-hidden': 'true' }, '–'), pTo));
  const updRange = () => { const d = docs.find((x) => x.id === docSel.value); rangeBox.hidden = !(d && (d.kind === 'pdf' || d.kind === 'pptx')); topicBox.hidden = docSel.value !== '__topic__'; embedBox.hidden = rangeBox.hidden; forceBox.hidden = !(d && d.kind === 'pdf'); verbBox.hidden = docSel.value === '__topic__'; };
  docSel.addEventListener('change', updRange); updRange();
  const count = h('select', null, [0, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 24, 30, 40, 60, 100].map((v) => h('option', { value: v, selected: v === 0 }, v === 0 ? L('تلقائي (حسب المحتوى)', 'Auto (by content)') : String(v))));
  const langSel = h('select', null, h('option', { value: 'auto' }, L('نفس لغة الملف', 'Same as the source')), h('option', { value: 'ar' }, 'العربية'), h('option', { value: 'en' }, 'English'), h('option', { value: 'both' }, L('عربي + English (ملف واحد)', 'Arabic + English (one file)')));
  // Fariss 2026-12-22: full font-size control, remembered across sessions.
  const FONT_KEY = 'apex-ppt-font-scale';
  const FONT_STEPS = [0.85, 1.0, 1.15, 1.3, 1.45, 1.55, 1.8];
  const fontName = (v) => ({ '0.85': L('صغير', 'Small'), '1': L('متوسط', 'Medium'), '1.15': L('فوق المتوسط', 'Above medium'), '1.3': L('كبير (افتراضي، مناسب للموبايل)', 'Large (default, phone-friendly)'), '1.45': L('أكبر', 'Larger'), '1.55': L('كبير جداً', 'Extra large'), '1.8': L('أقصى حجم', 'Maximum') }[String(v)] || String(v));
  const fontSel = h('select', { 'aria-label': L('حجم خط الشرائح', 'Slide font size') },
    FONT_STEPS.map((v) => h('option', { value: String(v) }, `${fontName(v)} · ${Math.round(v * 100)}%`))
      .concat([h('option', { value: 'auto' }, L('تلقائي حسب كمية المحتوى', 'Auto (by amount of content)'))]));
  try { const saved = localStorage.getItem(FONT_KEY); fontSel.value = (saved && [...fontSel.options].some((o) => o.value === saved)) ? saved : '1.3'; } catch (e) { fontSel.value = '1.3'; }
  const saveFontPref = () => { try { localStorage.setItem(FONT_KEY, fontSel.value); } catch (e) {} };
  fontSel.addEventListener('change', saveFontPref);
  const fontScaleOf = () => (fontSel.value === 'auto' ? null : Number(fontSel.value));
  const templateSel = h('select', null,
    h('option', { value: 'F', selected: true }, L('F · مشهد من المصدر بلا قالب (افتراضي)', 'F · Source scene, no template (default)')),
    h('option', { value: 'B' }, L('B · سريري فاتح نظيف', 'B · Clean Clinical Light')),
    h('option', { value: 'A' }, L('A · سينمائي طبي داكن', 'A · Medical Cinematic Dark')),
    h('option', { value: 'C' }, L('C · أطلس تشريح تحريري', 'C · Anatomy Atlas Editorial')),
    h('option', { value: 'D' }, L('D · عرض تفاعلي', 'D · Interactive Presentation')),
    h('option', { value: 'E' }, L('E · مسرح ليلي مدموج (صورة ونص سوا)', 'E · Fused Night Theatre (image + text fused)')));
  /* v5.414 Fariss: many Gemini designs/colours, grouped + previewable.
     Composite editable templates only — never labelled Muse boards. */
  const themeGroups = {};
  Object.entries(pw.SLIDE_THEMES).filter(([k]) => !k.startsWith('studio')).forEach(([k, v]) => {
    const g = v.group || L('تصميمات', 'Designs'); (themeGroups[g] = themeGroups[g] || []).push([k, v]);
  });
  const themeSel = h('select', { 'aria-label': L('تصميم وألوان شرائح Gemini/المحلي', 'Gemini/local slide design and colours') },
    [h('option', { value: 'auto' }, L('تلقائي (حسب القالب/تعليماتك)', 'Auto (template/instructions)'))].concat(
      Object.entries(themeGroups).map(([g, items]) => h('optgroup', { label: g + ' (' + items.length + ')' },
        items.map(([k, v]) => h('option', { value: k }, (v.nameAr ? v.nameAr + ' · ' : '') + v.name))))));
  const themePreview = h('div', { 'data-ppt-theme-preview': '1', style: { display: 'flex', gap: '6px', alignItems: 'center', marginTop: '6px', minHeight: '34px' } });
  const paintThemePreview = () => {
    const v = pw.SLIDE_THEMES[themeSel.value] || pw.SLIDE_THEMES.indigo;
    themePreview.textContent = '';
    const sw = (c, w) => h('span', { style: { display: 'inline-block', width: (w || 26) + 'px', height: '26px', borderRadius: '7px', background: '#' + c, border: '1px solid rgba(0,0,0,.18)', flex: '0 0 auto' } });
    themePreview.append(sw(v.titleBg, 44), sw(v.bg), sw(v.primary), sw(v.accent), sw(v.card),
      h('span', { class: 'small muted', dir: 'auto' }, (v.nameAr ? v.nameAr + ' · ' : '') + v.name + (v.group ? ' — ' + v.group : '')));
  };
  themeSel.addEventListener('change', paintThemePreview); paintThemePreview();
  const curTheme = () => pw.deriveTheme(themeSel.value === 'auto' ? 'indigo' : themeSel.value, styleObj);
  const anatomyCb = h('input', { type: 'checkbox', checked: false, 'aria-label': L('إضافة شريحة تشريح BodyParts3D', 'Add a BodyParts3D anatomy slide') });
  const anatomyView = h('select', { 'aria-label': L('زاوية صورة التشريح', 'Anatomy view') }, h('option', { value: 'hero' }, L('زاوية رئيسية', 'Hero view')), h('option', { value: 'diagram' }, L('زاوية ثانية', 'Second view')));
  const anatomySubject = h('select', { 'aria-label': L('موضوع التشريح BodyParts3D', 'BodyParts3D anatomy subject') },
    (window.ApexStudio ? window.ApexStudio.anatomyCatalog() : [{ id: 'rotator-cuff', labelAr: 'الكفة المدورة', labelEn: 'Rotator cuff' }])
      .map((x) => h('option', { value: x.id }, x.labelEn + ' · BodyParts3D')));
  const snap3dCb = h('input', { type: 'checkbox', checked: false, 'aria-label': L('استخدم لقطتي من نموذج 3D', 'Use my 3D model snapshot') });
  const snap3dBtn = h('button', { class: 'btn secondary', type: 'button', onclick: () => {
    if (window.__apexLast3dSnapshot) { snap3dCb.checked = true; toast(L('ستُدرج لقطتك من 3D في الشرائح', 'Your 3D snapshot will be inserted into the slides'), 'ok'); }
    else toast(L('ما في لقطة بعد: افتح عارض التشريح واضغط «التقط صورة من النموذج» أولًا، أو فعّل شريحة التشريح الجاهزة', 'No snapshot yet: open the anatomy viewer and capture the model first, or enable the prepared anatomy slide'), 'err');
  } }, L('📸 صورة من 3D', '📸 Image from 3D'));
  const anatomyBox = h('div', { class: 'field' }, h('label', { class: 'ppt-check' }, anatomyCb, h('span', { class: 'small', dir: 'auto' }, L('أضف شريحة تشريح حقيقية من BodyParts3D (1600px، تُحمَّل عند إنشاء الملف فقط وتُحفظ للأوفلاين بعد أول جلب؛ ليست رسمًا بدائيًا ولا صورة AI)', 'Add a real BodyParts3D anatomy slide (1600px, loaded only when building the file and cached for offline reuse; no primitive or AI anatomy)'))), (() => { const g = h('div', { class: 'grid cols-2', 'data-anatomy-fields': '1', hidden: true }, anatomySubject, anatomyView); anatomyCb.addEventListener('change', () => { g.hidden = !anatomyCb.checked; }); return g; })(), h('div', { class: 'ppt-snap-row' }, snap3dBtn, h('label', { class: 'ppt-check' }, snap3dCb, h('span', { class: 'small' }, L('استخدم لقطتي من النموذج', 'Use my model snapshot')))));
  const instr = h('textarea', { rows: 2, placeholder: L('مثال: انقل كل النص بدون أي اختصار أو حذف / ركّز على الجداول / اللون كحلي والخط Cairo', 'e.g. carry over all the text with no shortening or omission / focus on the tables / navy colour, Cairo font'), style: { direction: 'auto' } });
  instr.addEventListener('input', () => { if (!verbTouched && ai.isVerbatimRequest(instr.value)) verbCb.checked = true; }); verbCb.addEventListener('change', () => { verbTouched = true; });
  const out = h('div', { class: 'mt' }); const status = h('div', { class: 'small muted mt-s', dir: 'auto', style: { whiteSpace: 'pre-wrap' } });
  const cancelBtn = h('button', { class: 'btn ghost', type: 'button', hidden: true, style: { display: 'none' }, onclick: () => { try { if (ctl) ctl.abort(); } catch (e) {} status.textContent = L('أُلغي التوليد بطلبك.', 'Generation cancelled by you.'); } }, L('إلغاء', 'Cancel'));
  const elapsedEl = h('span', { class: 'small muted ppt-elapsed', 'aria-live': 'off' });
  const genBtn = h('button', { class: 'btn ppt-generate', type: 'button', onclick: run, html: icon('ai') + `<span>${L('ولّد الشرائح', 'Generate slides')}</span>` });
  const profCb = h('input', { type: 'checkbox', 'data-ppt-professional': '1', 'aria-label': L('وضع احترافي', 'Professional mode') });
  try { profCb.checked = localStorage.getItem('apex-ppt-professional') === '1'; } catch (e) {}
  const applyProf = () => {
    try { localStorage.setItem('apex-ppt-professional', profCb.checked ? '1' : '0'); } catch (e) {}
    if (!profCb.checked) return;
    // Professional meeting standard, max possible inside APEX today:
    // bilingual verbatim EN+AR, source pictures copied per slide, F
    // source-scene image generated per slide by the writer, bold body.
    // No AI photo provider/key exists in APEX (owner declined an in-app
    // image generator) — documented in BUILD-NOTES, never claimed.
    langSel.value = 'both'; templateSel.value = 'F';
    if (docSel.value !== '__topic__') verbCb.checked = true;
    embedCb.checked = true;
    if (fontSel.value === 'auto' || Number(fontSel.value) < 1.3) { fontSel.value = '1.45'; saveFontPref(); }
    status.textContent = L('وضع احترافي: EN حرفي وتحته AR، صورة مصدر/مشهد مولّد لكل شريحة، نص أتخن قابل للتحرير في المعاينة. لا مزوّد صور ذكاء اصطناعي داخل APEX حالياً.', 'Professional mode: verbatim EN with AR under it, source/generated scene image per slide, bold editable body in preview. No AI photo provider inside APEX yet.');
  };
  profCb.addEventListener('change', applyProf);
  const profBox = h('label', { class: 'ppt-check ppt-prof' },
    profCb, h('span', { class: 'small', dir: 'auto' }, h('b', null, L('⭐ وضع احترافي (معيار الاجتماع)', '⭐ Professional mode (meeting standard)')),
      h('span', null, L(' — صورة لكل شريحة، EN حرفي وتحته AR، نص أتخن فوق منطقة نظيفة، بلا قوالب بدائية.', ' — image per slide, verbatim EN with AR under it, bold text over a clean area, no primitive templates.'))));
  // Basics only on the first screen (source/topic, count, language,
  // professional toggle, generate). Template/theme/font, provider,
  // page range, instructions, verbatim/appendix/images/anatomy all stay
  // available inside advanced — collapsed by default, nothing removed.
  const advanced = h('details', { class: 'ppt-advanced', 'data-ppt-advanced': '1' },
    h('summary', null, h('span', null, L('خيارات متقدمة', 'Advanced options')),
      h('span', { class: 'ppt-adv-hint' }, L('القالب والخط والمزوّد والصفحات والصور والتشريح', 'Template, font, provider, pages, images, anatomy'))),
    h('div', { class: 'ppt-advanced-body' },
      h('div', { class: 'ppt-design' },
        h('div', { class: 'field' }, h('label', null, L('قالب PPT Studio', 'PPT Studio template')), templateSel),
        h('div', { class: 'field' }, h('label', null, L('التصميم والألوان (Gemini/محلي — مركّب قابل للتحرير، ليست لوحات Muse المولدة)', 'Design & colours (Gemini/local composite, editable — not Muse generated boards)')), themeSel, themePreview),
        h('div', { class: 'field ppt-font-field' }, h('label', null, L('حجم الخط', 'Font size')), fontSel)),
      h('div', { class: 'small muted', dir: 'auto', 'data-ppt-path-note': '1' }, L('PPT الكامل المصمم لزولاي/Muse فقط — Gemini لا يقدر عليه. مسار Gemini/المحلي هنا: شرائح مركبة قابلة للتحرير (نص وأشكال بقوالب A–F) — ليست لوحات مولدة كاملة، ولا صور/فيديو مولدة. اللوحات المولدة بالمرجع البصري وتصميم محل PPT تأتي من مسار زولاي/Muse.', 'Complete designed PPT is Muse-only — Gemini cannot make it. Gemini/local path here: composite editable slides (text + shapes, templates A–F) — not full generated boards, and no generated image/video. Generated boards with the visual reference and your PPT-place design come from the Muse path.')),
      aiKeyBox2(ai, false, { startClosed: true, feature: 'ppt' }), rangeBox,
      h('div', { class: 'field' }, h('label', null, L('تعليمات إضافية (اختياري)', 'Extra instructions (optional)')), instr),
      verbBox, appendixBox, embedBox, anatomyBox));
  advanced.open = false;
  ensurePptFormStyles();
  const form = h('div', { 'data-ppt-studio-form': '1' },
    h('div', { class: 'field' }, h('label', null, t('ai_source')), docSel), topicBox,
    h('div', { class: 'ppt-basics' },
      h('div', { class: 'field' }, h('label', null, L('عدد الشرائح', 'Slides')), count),
      h('div', { class: 'field' }, h('label', null, L('اللغة', 'Language')), langSel)),
    profBox, advanced,
    h('div', { class: 'ppt-actions' }, genBtn, cancelBtn, elapsedEl), status, out);
  try { if (creds('ppt').provider === 'muse' && !profCb.checked) { profCb.checked = true; applyProf(); } } catch (e) {} // v5.333 Muse opens in professional meeting mode
  const m = modal({ title: L('PPT Studio — إنشاء وتحرير العروض', 'PPT Studio — create & edit decks'), wide: true, body: form, actions: [{ label: t('close'), kind: 'ghost' }] });
  let ctl = null; let span = null; // v5.277: span lives in aiSlides scope so preview()/makeFile can read sourcePageCount (was run()-local -> 'span is not defined' on save/download)
  const origClose = m.close; m.close = (...a) => { try { if (ctl) ctl.abort(); } catch (e) { /* ignore */ } return origClose.apply(m, a); };

  let studioWarned = false; const warnStudio = () => { if (!studioWarned) { studioWarned = true; toast(L('تعذّر تحميل استوديو الشرائح: القالب والتشريح قد لا يُطبَّقا. تحقق من النت وأعد المحاولة.', 'Slide studio failed to load: template/anatomy may not apply. Check connection and retry.'), 'warn'); } };
  if (!window.ApexStudio && window.__apexStudioReady) window.__apexStudioReady.then((ok) => { if (ok && window.ApexStudio) { anatomySubject.textContent = ''; window.ApexStudio.anatomyCatalog().forEach((x) => anatomySubject.append(h('option', { value: x.id }, x.labelEn + ' · BodyParts3D'))); } });
  const effFontScale = () => { const v = fontScaleOf(); if (v != null) return v; return fsPrompt != null ? fsPrompt : null; };
  async function run() {
    if (!guard() || genBtn.disabled) return; // no duplicate submit (v5.333: this line once swallowed `const c` into the comment -> 'c is not defined', dead Generate button)
    out.textContent = ''; const c = creds('ppt');
    // v5.205: no key + a source file = local extractive slides (labelled), not a dead end; topic mode truly needs a key.
    if (needKey(c) && !presetText && docSel.value === '__topic__') { status.textContent = t('ai_need_key') + ' ' + L('أو اختر ملفًا لبناء شرائح محلية من مصدره بدون مفتاح.', 'Or pick a file to build local slides from its source without a key.'); return; }
    genBtn.disabled = true; cancelBtn.hidden = false; cancelBtn.style.display = ''; status.textContent = t('ai_working'); ctl = new AbortController(); styleObj = null;
    const __t0 = Date.now(); const __tick = () => { const sec = Math.round((Date.now() - __t0) / 1000); elapsedEl.textContent = L(`⏱ ${sec} ثانية — الانتظار طبيعي عند ازدحام النموذج، والإلغاء متاح`, `⏱ ${sec}s — waiting is normal when the model is busy; cancel is available`); }; __tick(); const __timer = setInterval(__tick, 1000);
    try {
      const topicMode = !presetText && docSel.value === '__topic__'; const topic = topicMode ? topicIn.value.trim() : ''; fsPrompt = null;
      if (topicMode && !topic) { status.textContent = L('اكتب الموضوع أولاً', 'Enter a topic first'); return; }
      const src = presetText ? { name: name || 'text', kind: 'txt', subjectId: null, folderId: null } : topicMode ? { name: topic, subjectId: null, folderId: null } : docs.find((x) => x.id === docSel.value); if (!src) throw new ai.AiError('nosrc', 'no source');
      if (!window.ApexStudio && window.__apexStudioLoad) { status.textContent = L('جاري تجهيز استوديو الشرائح…', 'Preparing slide studio…'); const okStudio = await window.__apexStudioLoad(); if (!okStudio) warnStudio(); }
      const museWay = c.provider === 'muse'; // v5.333 Fariss: Muse slides = OUR meeting way, not the Gemini way
      if (museWay) { profCb.checked = true; templateSel.value = 'F'; embedCb.checked = true; langSel.value = 'both'; if (!topicMode) verbCb.checked = true; }
      /* v5.341 Fariss: «عند ضغط توليد ppt بجي نص وبتلصق في قوالب وبشيل
         زمن كبير شديد عايز يجي ppt كامل مصمم عندك» — Muse path is now
         ONE task: the whole source file rides as the attachment, Muse
         builds the complete designed PPTX itself and replies with the
         file. No chunked JSON text, no template pasting in APEX. */
      if (museWay) {
        const relay = window.ApexMuseRelay;
        if (!relay || !relay.askFile) throw new ai.AiError('nokey', L('اربط Muse أولًا من زر Muse داخل APEX', 'Link your Muse first from the Muse button inside APEX'));
        const from0 = Number(pFrom.value) || 0, to0 = Number(pTo.value) || 0;
        if (!rangeBox.hidden && from0 && to0 && to0 < from0) { status.textContent = t('ai_bad_range'); return; }
        const wantSlides = Number(count.value) || 0;
        const rangeTxt = (!rangeBox.hidden && (from0 || to0)) ? `\n- النطاق فقط: ${unitWord(src.kind, true)} ${from0 || 1} إلى ${to0 || 'النهاية'} من الملف المرفق، بالترتيب.` : '';
        /* v5.386 restructure: ONE Muse PPT path. Studio used to send a
           different marker with no chosen design/device/design-idea
           (the A-F templates on screen never reached the executor).
           Now it sends the SAME [APEX-GENERATE kind=ppt out=file]
           marker and the SAME idea structure as the ✨ PPT place,
           built by ApexGenerate.pptPrompt with Fariss's saved PPT-place
           choices (apex_ppt_design / apex_ppt_device /
           apex_ppt_design_prompt_<id>), plus his studio choices
           (count/range/logo/anatomy/instr) in his own words, plus the
           visual board reference as a second attachment. Free idea
           wording only — «ما تشرط عليهو حاجة انا عايزو يفهم الفكرة بس». */
        const lsGet = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
        const pptDesign = lsGet('apex_ppt_design') || 'bones';
        const pptDevice = lsGet('apex_ppt_device') === 'tablet' ? 'tablet' : 'phone';
        const pptDesignPrompt = lsGet('apex_ppt_design_prompt_' + pptDesign);
        const studioNotes = [
          wantSlides ? 'المستخدم اختار عدد الشرائح: ' + wantSlides + '.' : '',
          logoCb.checked ? 'المستخدم فعّل شعار APEX 27.' : '',
          anatomyCb.checked ? 'المستخدم طلب شريحة تشريح حقيقية مناسبة للموضوع مع ذكر مصدرها.' : '',
          rangeTxt ? 'النطاق اللي اختاره المستخدم: ' + rangeTxt.replace(/^\n- /, '') : '',
        ].filter(Boolean).join('\n');
        const genPlace = window.ApexGenerate;
        const subjectTxt = topicMode ? topic
          : 'الملف المرفق كاملًا «' + src.name + '» — اقرأه كله بنفسك (نص وصور وجداول)';
        let prompt;
        if (genPlace && genPlace.pptPrompt) {
          prompt = '[APEX-GENERATE kind=ppt out=file]\n'
            + genPlace.pptPrompt(subjectTxt, { pptDesign, pptDevice, pptDesignPrompt,
                pptDesc: instr.value.trim(), slideCount: wantSlides || 0 })
            + (studioNotes ? '\nاختيارات المستخدم في الاستوديو:\n' + studioNotes : '');
        } else {
          /* Fallback if the generate place failed to load: same marker,
             design name + saved idea (or general idea) at minimum. */
          prompt = '[APEX-GENERATE kind=ppt out=file]\n'
            + 'اعمل عرض PowerPoint كامل عن: ' + subjectTxt + '\n'
            + 'التصميم اللي اختاره المستخدم في محل PPT: ' + pptDesign
            + ' — حيُعرض على ' + (pptDevice === 'tablet' ? 'تاب' : 'هاتف') + '.\n'
            + (pptDesignPrompt ? 'فكرة التصميم المحفوظة في محل PPT: ' + pptDesignPrompt + '\n' : '')
            + 'الفكرة العامة: كل شريحة لوحة كاملة تُرسم بذاتها، النص والرسم مولودان معًا داخل الصورة نفسها، '
            + 'وتركيب اللوحة يطلع من محتوى الشريحة. دي أمثلة على الروح بس، ما أشكال مطلوبة: افهم الفكرة وتصرّف بحرية زي ما كل شريحة تطلب، '
            + 'الهوية والألوان والطابع واحد في العرض كله، وكل لوحة ليها تركيبها الخاص.\n'
            + (instr.value.trim() ? 'وده وصف المستخدم بكلماته للي عايزه: «' + instr.value.trim() + '»\n' : '')
            + (wantSlides ? 'عدد الشرائح الملزم من مركز التوليد: ' + wantSlides + ' شريحة بالضبط — لا أكثر ولا أقل.\n' : '')
            + (studioNotes ? 'اختيارات المستخدم في الاستوديو:\n' + studioNotes + '\n' : '')
            + 'توازن الشرح والصور (فارس 2026-12-25: «الشرح والصور متناسقات يكونن ما تركز علي الصور اكتر»): الشرح والصور متوازنان متناسقان في كل لوحة، وما في تركيز على الصور أكثر من الشرح. الشرح المفصل كامل ومقروء بحجم ومساحة كافيين، لا يزاحمه الرسم ولا الشخصية ولا يضغطه ولا يصغّر خطه؛ والرسم والشخصية يخدمان الشرح ويوضحانه، ما يسرقان مساحته. لو ضاقت اللوحة، زِد عدد اللوحات بدل ضغط الشرح.\nشعار APEX (فارس 2026-12-25: «عايز شعار apex يظهر دائم في الشيتات» و«في كل ملف يتولد بيهو»): شعار APEX 27 يظهر دائمًا في كل ملف مولّد عبر APEX/زولاي — PPT وPDF وصور وبطاقات وأسئلة وملخصات وخرائط ذهنية وأي ملف مولّد آخر — مدمجًا في هوية/تصميم الملف بمكان ثابت واضح لا يزاحم المحتوى ولا الشرح ولا الرسم ولا يُقص، وبنفس الهوية عبر الملف كله.\n'
            + 'عدد السلايدات: ما في عدد ثابت مفروض أبدًا — لا 8 ولا غيرها (8 كانت عدد تجربة قبول سابقة فقط، ما قاعدة). لو وصف المستخدم ذكر عددًا صريحًا التزم بيهو بالضبط، ولو ما ذكر عددًا فالعدد يحدده محتوى المصدر وتغطيته الكاملة: سلايدات بعدد ما يحتاجه الدرس كاملًا بلا ضغط ولا حذف ولا اختصار لإدخاله في أي عدد جاهز.\nارجع بملف PPTX نفسه مرفقًا، خفيف الحجم على نت المستخدم.';
        }
        let blob = null, attName = null, attMime = null;
        if (presetText) { blob = new Blob([presetText], { type: 'text/plain;charset=utf-8' }); attName = (name || 'lecture') + '.txt'; attMime = blob.type; }
        else if (!topicMode) {
          status.textContent = L('جاري تجهيز الملف الكامل للإرسال…', 'Preparing the whole file to send…');
          blob = await repo.getBlob(src.blobId);
          if (!blob) throw new ai.AiError('nosrc', 'file missing');
          attName = src.fileName || src.name; attMime = src.mime || blob.type || 'application/octet-stream';
        }
        /* v5.386: visual board reference as second attachment (once,
           then fingerprint-only); honest prompt if it is unavailable. */
        let refBlob = null;
        try {
          refBlob = genPlace && genPlace.boardReference ? await genPlace.boardReference()
            : await fetch('apex-board-reference.jpg').then((r) => (r && r.ok ? r.blob() : null)).catch(() => null);
        } catch (e) { refBlob = null; }
        if (!refBlob && genPlace && genPlace.pptReferenceLine)
          prompt = prompt.replace('\n' + genPlace.pptReferenceLine, '');
        try {
          localStorage.setItem('apex_ppt_studio_last_sent', JSON.stringify({
            at: Date.now(), design: pptDesign, device: pptDevice,
            reference: !!refBlob, sentPrompt: prompt.slice(0, 6000) }));
        } catch (e) {}
        status.textContent = L('أُرسل الطلب كاملًا — العرض يُبنى مصممًا عند ' + museName() + ' ويصلك ملف PPTX جاهزًا…', 'Whole request sent — the deck is being built and designed by your Muse and will arrive as a ready PPTX file…');
        const res = await relay.askFile(prompt, { blob, name: attName, mime: attMime, signal: ctl.signal, timeoutMs: 30 * 60 * 1000,
          reference: refBlob ? { blob: refBlob, name: 'apex-board-reference.jpg', mime: 'image/jpeg' } : null,
          onStatus: (msg) => { if (msg) status.textContent = msg; },
          onProgress: (done, total) => { if (total > 1) status.textContent = L(`رفع الملف المصدر: جزء ${done}/${total}…`, `Uploading source file: part ${done}/${total}…`); } });
        const head = new Uint8Array(await res.blob.slice(0, 4).arrayBuffer());
        if (!(head[0] === 0x50 && head[1] === 0x4b)) throw new Error(L('وصل ملف غير صالح (ليس PPTX) — أعد المحاولة', 'Received an invalid file (not PPTX) — try again'));
        const baseName = String(res.name || src.name || 'slides').replace(/\.pptx$/i, '').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'slides';
        const file = new File([res.blob], baseName + '.pptx', { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
        const secs = Math.round((Date.now() - __t0) / 1000);
        const docId = 'doc-muse-' + ('reply:' + (res.message && res.message.id)).replace(/[^a-zA-Z0-9_-]/g, '-');
        /* v5.386 honest acceptance: inspect the PPTX structure and say
           what arrived (boards / composite shapes / unknown). The file
           is saved in every case — display only, never a rejection. */
        let pptClass = null;
        try {
          pptClass = genPlace && genPlace.classifyPptx ? await genPlace.classifyPptx(res.blob) : null;
        } catch (e) { pptClass = null; }
        const classLabel = pptClass && genPlace && genPlace.pptxClassLabel
          ? genPlace.pptxClassLabel(pptClass, ar)
          : L('❔ نوع العرض غير مؤكد — تعذّر فحص بنية PPTX', '❔ Deck type uncertain — could not inspect the PPTX structure');
        try {
          const lastSent = JSON.parse(localStorage.getItem('apex_ppt_studio_last_sent') || '{}');
          lastSent.pptClass = pptClass;
          localStorage.setItem('apex_ppt_studio_last_sent', JSON.stringify(lastSent));
        } catch (e) {}
        const countMismatch = wantSlides && pptClass && pptClass.slides && pptClass.slides !== wantSlides;
        const countUnverified = wantSlides && !(pptClass && pptClass.slides);
        status.textContent = countMismatch
          ? L(`⚠️ جزئي: طلبت ${wantSlides} شريحة بالضبط ووصل ${pptClass.slides} — ${classLabel} — الملف محفوظ للفحص ولا يُحسب مطابقًا للعدد الملزم.`, `⚠️ Partial: requested exactly ${wantSlides} slides, got ${pptClass.slides} — ${classLabel} — saved for inspection, not counted as matching the binding count.`)
          : countUnverified
          ? L(`⚠️ وصل العرض لكن تعذّر التحقق من عدد الشرائح مقابل ${wantSlides} الملزمة — ${classLabel}.`, `⚠️ Deck arrived but slide count could not be verified against the binding ${wantSlides} — ${classLabel}.`)
          : L(`✅ وصل العرض من ${museName()} في ${secs} ثانية — ${classLabel} — محفوظ في وسائطي والمكتبة.`, `✅ Deck arrived from your Muse in ${secs}s — ${classLabel} — saved in My Media and the library.`);
        const dlBtn = h('button', { class: 'btn', type: 'button', html: icon('download') + `<span>${L('تنزيل PPTX', 'Download PPTX')}</span>`, onclick: () => { const url = URL.createObjectURL(file); const a = h('a', { href: url, download: file.name }); document.body.append(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000); } });
        const openBtn = h('a', { class: 'btn secondary', href: `#/library/doc/${docId}`, onclick: () => m.close() }, L('فتح في المكتبة', 'Open in library'));
        const shareBtn2 = h('button', { class: 'btn secondary', type: 'button', html: icon('upload') + `<span>${L('مشاركة PPTX', 'Share PPTX')}</span>`, onclick: () => { if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: file.name }).catch(() => {}); else toast(L('المشاركة بالملفات غير مدعومة هنا — استخدم التنزيل', 'File sharing is not supported here — use Download'), 'err'); } });
        out.append(h('div', { class: 'card', 'data-muse-deck-file': '1' },
          h('div', { class: 'card-title' }, h('h3', { dir: 'auto' }, file.name)),
          h('p', { class: 'small muted', dir: 'auto' }, L(`ملف PPTX من ${museName()} · ${classLabel} · ${(file.size / 1048576).toFixed(1)} MB · ${secs} ثانية. راجعه قبل الاعتماد.`, `PPTX from your Muse · ${classLabel} · ${(file.size / 1048576).toFixed(1)} MB · ${secs}s. Review before relying on it.`)),
          h('div', { class: 'row gap-s wrap mt' }, dlBtn, openBtn, shareBtn2)));
        toast((countMismatch || countUnverified ? L('وصل العرض جزئيًا ⚠️ ', 'Deck arrived partially ⚠️ ') : L('وصل العرض ✅ ', 'Deck arrived ✅ ')) + classLabel, (countMismatch || countUnverified) ? 'err' : 'ok');
        return;
      }
      const verb = verbCb.checked && !topicMode; const lang = langSel.value; const instrText = instr.value.trim(); const warn = [];
      let text = ''; const from = Number(pFrom.value) || 0, to = Number(pTo.value) || 0;
      if (!rangeBox.hidden && (from || to)) {
        const lo = Math.max(1, from || 1), hi = to || Infinity; if (hi < lo) { status.textContent = t('ai_bad_range'); return; }
        text = await rangeText(src, lo, hi); if (!text || !text.trim()) throw new ai.AiError('notext', 'no text in range');
      } else if (!topicMode) text = presetText || (src.kind === 'pptx' ? await rangeText(src, 1, 100000) : await docText(src, status, true));
      if (!topicMode) { const reqs = ai.planSlideRequests(text, c.provider, verb, lang, c.apiKey); if (reqs > 1 && !(await askConfirm(L(`الملف كبير ولا يكفيه طلب واحد لهذا المزوّد${verb ? ' (النقل الحرفي يقسّم النص إلى أجزاء صغيرة ليُنقل كاملاً)' : ''}؛ سيُنفَّذ على ${reqs} طلبات (دفعات) دون حذف أي محتوى. هل تريد المتابعة؟`, `This source is too large for a single request with this provider${verb ? ' (verbatim mode splits the text into small parts so it is carried completely)' : ''}; it will run in ${reqs} batches with no content dropped. Continue?`), { danger: false }))) { status.textContent = L('أُلغي قبل البدء بطلبك — لم يُستهلك أي طلب.', 'Cancelled before starting — no request was used.'); return; } }
      let pageImages = null; let assets = []; span = null;
      if (!topicMode && (src.kind === 'pdf' || src.kind === 'pptx')) {
        const isP = src.kind === 'pptx'; const unitAr = isP ? 'شريحة' : 'صفحة'; const unitEn = isP ? 'slide(s)' : 'page(s)';
        status.textContent = L('جاري فحص الصور والجداول غير القابلة للنسخ…', 'Checking pictures and tables that cannot be copied…');
        const blobV = await repo.getBlob(src.blobId); let vis = []; let zipV = null; let embedRows = []; const f1 = !rangeBox.hidden ? from : 0, t1 = !rangeBox.hidden ? to : 0;
        if (blobV) { if (isP) { const r = await findVisualSlides(blobV, f1, t1); vis = r.rows; embedRows = r.embedRows; zipV = r.zip; } else vis = await findVisualPages(blobV, f1, t1, src.id); }
        const forced = (!isP && embedCb.checked) ? parsePageList(forceIn.value) : [];
        const copyAr = embedCb.checked ? '\nوستُنسخ الصور نفسها أيضاً إلى ملف الـ PPT بدقتها الأصلية.' : '', copyEn = embedCb.checked ? '\nThe pictures themselves will also be copied into the PPT at their original resolution.' : '';
        if (vis.length) {
          const nums = vis.map((v) => v.n); const cap = ai.imageCap(c.provider);
          if (cap) {
            if (!(await askConfirm(L(`وُجدت ${vis.length} ${unitAr} فيها صور أو جداول ${isP ? '' : 'أو نص ممسوح '}غير قابلة للنسخ (${pageList(nums)}).\nسأرسل صورها إلى النموذج ضمن نفس طلبات التوليد (لا طلبات إضافية) ليقرأها ويحوّلها إلى شرائح وجداول.${copyAr}\nمتابعة؟`, `${vis.length} ${unitEn} contain pictures or tables that cannot be copied (${pageList(nums)}).\nTheir images will be sent to the model inside the same generation requests (no extra requests).${copyEn}\nContinue?`), { danger: false }))) { status.textContent = L('أُلغي قبل البدء بطلبك — لم يُستهلك أي طلب.', 'Cancelled before starting — no request was used.'); return; }
            status.textContent = L('جاري تجهيز الصور…', 'Preparing images…');
            if (isP) { const r = await slideImagesJpeg(zipV, vis); pageImages = r.images; } else pageImages = await renderPagesJpeg(blobV, nums);
          } else if (!(await askConfirm(L(`وُجدت ${vis.length} ${unitAr} فيها صور أو جداول غير قابلة للنسخ (${pageList(nums)}).\nهذا المزوّد لا يقرأ الصور هنا، فلن يقرأها النموذج${embedCb.checked ? '، لكنها ستُنسخ إلى الملف كصور بدقتها الأصلية' : '، وستُهمل هذه الأجزاء من الشرائح'}${isP ? '' : ' (يمكنك تشغيل OCR عليها أولاً لتحويلها إلى نص)'}. استخدم جيمني أو Claude أو OpenRouter لقراءتها.\nمتابعة؟`, `${vis.length} ${unitEn} contain pictures or tables that cannot be copied (${pageList(nums)}).\nThis provider cannot read images here, so the model will not read them${embedCb.checked ? ', but they will be copied into the file as pictures at their original resolution' : ' and these parts will be left out'}. Use Gemini, Claude or OpenRouter to read them.\nContinue?`), { danger: false }))) { status.textContent = L('أُلغي قبل البدء بطلبك — لم يُستهلك أي طلب.', 'Cancelled before starting — no request was used.'); return; }
        }
        if (embedCb.checked && blobV) {
          status.textContent = L('جاري نسخ الصور والجداول من المصدر بدقتها الأصلية…', 'Copying the source pictures and tables at their original resolution…');
          assets = isP ? await pptxAssets(zipV, embedRows) : await pdfAssets(blobV, vis, { mode: snapSel.value, forced });
          try { span = { lo: f1 || 1, hi: t1 || (isP ? Object.keys(zipV.files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).length : await pdfPageCount(blobV)) }; } catch (e) { span = null; }
        }
      }
      const srcWordsAll = text ? text.split(/\s+/).filter(Boolean).length : 0;
      const capN = (Number(count.value) > 0) ? Number(count.value) : (text ? (c.provider === 'muse' && verb ? Math.max(8, Math.ceil(srcWordsAll / 55)) : Math.max(8, Math.min(60, Math.ceil(srcWordsAll / 80)))) : 0); // v5.333 Muse verbatim: whole file, cap scales with content, never squeezed
      let wantN = Number(count.value) || 0;
      if (!wantN && instrText) { const mCnt = instrText.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/(\d{1,3})\s*(?:شرائح|شريحة|سلايدات|سلايد|slides?)/i); if (mCnt) wantN = Math.max(1, Math.min(100, Number(mCnt[1]) || 0)); } // v10: «9 شرائح بالضبط» in instructions is binding, not decoration
      const appendixN = (appendixCb.checked && text) ? Math.ceil(srcWordsAll / 120) : 0;
      const anatomyN = (anatomyCb.checked || (snap3dCb.checked && window.__apexLast3dSnapshot)) ? 1 : 0;
      const coreN = wantN ? wantN - appendixN - anatomyN : 0; // v5.290 extras live INSIDE the requested exact count
      if (wantN && coreN < 2) { status.textContent = L(`بوابة العدد الدقيق: طلبت ${wantN} شريحة، والملحق (${appendixN}) + التشريح (${anatomyN}) لا يتركان مكانًا لعنوان ومحتوى — زد العدد أو ألغِ الإضافات. لم يُستهلك أي طلب.`, `Exact-count gate: ${wantN} requested, but appendix (${appendixN}) + anatomy (${anatomyN}) leave no room for title + content — raise the count or drop the extras. No request was used.`); return; }
      if (verb && text) { const est = Math.min(capN, Math.max(1, Math.ceil(srcWordsAll / 90))); const appEst = appendixCb.checked ? Math.ceil(srcWordsAll / 120) : 0;
        if (!(await askConfirm(L(`معاينة قبل التوليد: نقل حرفي من ~${srcWordsAll} كلمة. العدد النهائي مسقوف عند ${capN} شريحة (متوقع ~${est}) ولن ينفجر لمئات؛ النص الكامل محفوظ في ملاحظات المتحدث${appEst ? ` + ~${appEst} شريحة ملحق اختيارية` : ''}. متابعة؟`, `Pre-generation preview: verbatim from ~${srcWordsAll} words. Final count is hard-capped at ${capN} (expected ~${est}), never hundreds; full text is kept in speaker notes${appEst ? ` + ~${appEst} optional appendix slides` : ''}. Continue?`), { danger: false }))) { status.textContent = L('أُلغي قبل البدء بطلبك — لم يُستهلك أي طلب.', 'Cancelled before starting — no request was used.'); return; } }
      if (wantN > 0 && text) { const srcWords = text.split(/\s+/).filter(Boolean).length; const dense = Math.ceil(srcWords / Math.max(1, wantN - 2));
        if (dense > 60 && !(await askConfirm(L(`معاينة العدد: طلبت ${wantN} شريحة بالضبط، والمصدر ~${srcWords} كلمة. سيُضغط المحتوى (~${dense} كلمة/شريحة والفائض في ملاحظات المتحدث) ولن يتجاوز العدد ${wantN} أبدًا. متابعة؟`, `Count preview: exactly ${wantN} slides from ~${srcWords} source words. Content will be compressed (~${dense} words/slide, overflow in speaker notes) and never exceed ${wantN}. Continue?`), { danger: false }))) { status.textContent = L('أُلغي قبل البدء بطلبك — لم يُستهلك أي طلب.', 'Cancelled before starting — no request was used.'); return; }
        status.textContent = L(`سيُنتج ${wantN} شريحة بالضبط…`, `Producing exactly ${wantN} slides…`); }
      if (instrText) { try { styleObj = await ai.resolveSlideStyle({ instructions: instrText, ...c, signal: ctl.signal }); if (styleObj && styleObj.fontScale != null) fsPrompt = styleObj.fontScale; } catch (e) { if (e && e.name === 'AbortError') throw e; } }
      const deck = await ai.generateSlides({ text, topic: topicMode ? topic : null, n: wantN ? coreN : capN, lang, instructions: instrText, verbatim: verb, docName: src.name, pageImages, ...c, signal: ctl.signal, onProgress: (i, k) => { status.textContent = k > 1 ? t('ai_progress', { i, n: k }) : t('ai_working') + L(' (طلب واحد جارٍ…)', ' (single request running…)'); }, onStatus: (msg) => { if (msg) status.textContent = msg; } });
      // v4.12: drop a content slide that only repeats the cover title (the source's own title slide), it adds nothing
      const nz = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ''); const t0 = deck[0] && deck[0].layout === 'title' ? nz(deck[0].title) : '';
      const base = t0 ? deck.filter((x, i) => !(i > 0 && x.layout === 'bilingual' && nz(x.title) === t0 && (x.items || []).length <= 1 && (x.items || []).every((it) => nz(it.en) === t0))) : deck;
      // v5.156: generated slides go through ApexStudio.normalizeDeck BEFORE
      // preview (word budget ≤25 with splitting, visual gate, citations),
      // closing the old preview bypass that only paginated. buildPptx
      // re-normalizes on file creation; normalizeDeck is idempotent here.
      const rawSlides = insertVisualSlides(ai.fixSlidePages(base, text), assets, ar, src.kind, span);
      let slides; let deckWarnings = [];
      if (window.ApexStudio && window.ApexStudio.normalizeDeck) {
        const prepared = rawSlides.map((s) => {
          const citations = Array.isArray(s.citations) ? s.citations.slice() : [];
          if (!citations.length && Array.isArray(s.pg) && s.pg.length && (src.id || src.name)) {
            s.pg.forEach((n) => citations.push({ sourceId: src.id || 'source', title: src.name || src.id || 'Source', locator: src.kind === 'pptx' ? { type: 'slide', slide: n } : { type: 'page', page: n } }));
          }
          return { ...s, citations };
        });
        const normalized = window.ApexStudio.normalizeDeck(
          { title: (rawSlides[0] && rawSlides[0].title) || src.name || 'APEX 27', templateMode: templateSel.value, slides: prepared },
          { templateMode: templateSel.value, verbatim: verb, targetSlides: wantN ? coreN : 0, maxSlides: wantN ? 0 : capN, sourcePageCount: span ? span.hi : 0 }); // v5.215 verbatim capped too; v5.290 core = N - appendix - anatomy
        deckWarnings = normalized.warnings || [];
        if (normalized.errors && normalized.errors.length) throw new Error(normalized.errors.map((e) => e.message).join('\n')); // v5.290 hard gate: exact count / zero duplicates, honest failure before save
        slides = pw.normalizeSlideTitles(normalized.slides); // v5.215 never re-paginate a capped deck (that re-exploded verbatim)
        if (appendixCb.checked && text) { const words = text.split(/\s+/).filter(Boolean); for (let i = 0; i < words.length; i += 120) slides.push({ layout: 'bullets', kind: 'content', title: L('ملحق: النص الكامل', 'Appendix: full text') + ' (' + (Math.floor(i / 120) + 1) + ')', bullets: [words.slice(i, i + 120).join(' ')], notes: '', pg: [] }); }
      } else {
        slides = pw.paginateSlides(pw.normalizeSlideTitles(rawSlides), { fontScale: effFontScale() });
      }
      if (wantN && slides.length + anatomyN !== wantN) { const beforeN = slides.length + anatomyN; slides = adjustSlideCount(slides, wantN - anatomyN); if (slides.length + anatomyN === wantN) warn.push(L(`ضُبط العدد محليًا من ${beforeN} إلى ${wantN} شريحة بالضبط (تقسيم/دمج شرائح موجودة) دون طلب إضافي ودون استهلاك مفتاح.`, `Count adjusted locally from ${beforeN} to exactly ${wantN} slides (splitting/merging existing slides), no extra request.`)); else warn.push(L(`⚠ طلبت ${wantN} شريحة وأُنتج ${slides.length + anatomyN} — تعذّر الضبط المحلي دون حشو، فالفرق مُصرّح به هنا والشرائح محفوظة للمراجعة لا ضائعة.`, `⚠ ${wantN} slides requested, ${slides.length + anatomyN} produced — local adjustment was not possible without filler; the difference is declared here and the slides are kept for review.`)); }
      const splitCount = deckWarnings.filter((w) => w.code === 'split_word_budget').length;
      if (splitCount) warn.push(L(`ميزانية كلمات مرنة: عولجت ${splitCount} شريحة طويلة بالدمج/التقسيم المحدود دون حذف أي نص ودون تجاوز سقف العدد.`, `Flexible word budget: ${splitCount} long slide(s) were merged/split within the hard count cap, no text dropped.`));
      const missingVisual = deckWarnings.filter((w) => w.code === 'missing_visual').length;
      if (missingVisual) warn.push(L(`بوابة بصرية: ${missingVisual} شريحة محتوى بلا عنصر بصري (صورة/جدول/مقارنة/خطوات). راجعها قبل الاعتماد.`, `Visual gate: ${missingVisual} content slide(s) have no visual element (image/table/compare/steps). Review before relying on them.`));
      const missingCite = deckWarnings.filter((w) => w.code === 'missing_citation').length;
      if (missingCite) warn.push(L(`⚠ إحالات: ${missingCite} شريحة بلا إحالة مصدرية صالحة (صفحة/شريحة) — موسومة في المعاينة وفي ملاحظات المتحدث؛ راجعها قبل الاعتماد عليها ولا تُقدَّم كمعلومة موثقة.`, `⚠ Citations: ${missingCite} slide(s) have no valid source citation (page/slide) — marked in the preview and in speaker notes; verify before relying on them.`));
      const badCite = deckWarnings.filter((w) => w.code === 'citation_out_of_range' || w.code === 'citation_locator_invalid' || w.code === 'invented_citation_removed').length;
      if (badCite) warn.push(L(`⚠ حُذفت ${badCite} إحالة غير صالحة أو خارج نطاق المصدر (احتمال اختلاق) ولم تدخل الملف.`, `⚠ Removed ${badCite} invalid or out-of-range citation(s) (possible fabrication); they did not enter the file.`));
      const atomicConflict = deckWarnings.filter((w) => w.code === 'exact_count_conflict_atomic' || w.code === 'exact_count_unreachable');
      atomicConflict.forEach((w) => warn.push(w.message));
      if (deck.local || deck.localParts) warn.push(L('تنبيه: هذه الشرائح (أو بعضها) محلية استخلاصية بُنيت على جهازك من المصدر دون ذكاء اصطناعي لأن التوليد تعذّر. راجعها قبل الاعتماد عليها.', 'Note: these slides (or some of them) are local extractive, built on your device from the source without AI because generation failed. Review before relying on them.') + (deck.localReason ? ' ' + deck.localReason : ''));
      if (deck.skippedPages && deck.skippedPages.length) warn.push(L(`تنبيه: لم تُرسل صور الصفحات ${pageList(deck.skippedPages)} إلى النموذج (حد الصور للطلب أو أن النموذج المختار لا يقرأ الصور). جرّب نطاقاً أصغر أو نموذجاً يدعم الصور مثل جيمني/Claude.`, `Warning: images of pages ${pageList(deck.skippedPages)} were not sent to the model (per-request image limit, or the chosen model cannot read images). Try a smaller range or a vision model such as Gemini/Claude.`));
      if (deck.failedParts && deck.failedParts.length) warn.push(verb ? L(`تعذّر على النموذج معالجة الجزء/الأجزاء ${deck.failedParts.join('، ')}، فأُدرج نصها كما هو في شرائح بدون عنوان دون حذف أي شيء.`, `The model could not process part(s) ${deck.failedParts.join(', ')}, so their text was inserted as it is in slides without a title, nothing dropped.`) : L(`تنبيه: تعذّر توليد الجزء/الأجزاء ${deck.failedParts.join('، ')} (يوجد نقص في المحتوى). أعد المحاولة لهذه الأجزاء.`, `Warning: part(s) ${deck.failedParts.join(', ')} could not be generated (content is missing). Try again.`));
      if (deck.coverage && deck.coverage.verbatim && deck.coverage.added) warn.push(L(`النقل الحرفي: أضاف التطبيق تلقائياً ${deck.coverage.added} مقطعاً من المصدر كان النموذج قد أسقطه (ستجده في شرائح بدون عنوان) حتى لا يضيع أي نص.`, `Verbatim: the app automatically added ${deck.coverage.added} passage(s) of the source that the model had left out (see the slides without a title), so no text is lost.`));
      else if (deck.coverage && deck.coverage.verbatim) warn.push(L('النقل الحرفي: تحقّق التطبيق أن كل جمل المصدر موجودة في الشرائح.', 'Verbatim: the app checked that every sentence of the source is present in the slides.'));
      if (assets.length) warn.push(L(`نُسخت ${assets.length} صورة/جدول من المصدر إلى الملف بدقتها الأصلية (${unitWord(src.kind, true)}: ${pageList([...new Set(assets.map((a) => a.n))])}).`, `${assets.length} picture(s)/table(s) were copied from the source into the file at their original resolution (${unitWord(src.kind, false)}: ${pageList([...new Set(assets.map((a) => a.n))])}).`));
      if (assets.failed && assets.failed.length) warn.push(L(`تعذّر نسخ صور الصفحات ${pageList(assets.failed)}؛ جرّب خيار «الصفحة كاملة».`, `Could not copy the pictures of pages ${pageList(assets.failed)}; try the "whole page" option.`));
      if (verb) warn.push(L(`النقل الحرفي مسقوف عند ${capN} شريحة؛ النص الكامل في ملاحظات المتحدث${appendixCb.checked ? ' وشرائح الملحق' : ''} دون حذف.`, `Verbatim is capped at ${capN} slides; the full text is in speaker notes${appendixCb.checked ? ' and appendix slides' : ''}, nothing dropped.`));
      status.textContent = warn.join('\n'); preview(slides, src, verb, c.provider);
    } catch (e) { if (e && e.name === 'AbortError') return; console.error(e); status.textContent = errMsg(e); }
    finally { clearInterval(__timer); elapsedEl.textContent = ''; genBtn.disabled = false; cancelBtn.hidden = true; cancelBtn.style.display = 'none'; }
  }
  const LAYOUT_NAME = { title: L('عنوان', 'Title'), bilingual: L('ثنائي اللغة', 'Bilingual'), twoUp: L('شريحتان في صفحة بعمودين', 'Two slides per page · two columns'), bullets: L('نقاط', 'Points'), steps: L('خطوات', 'Steps'), compare: L('مقارنة', 'Compare'), terms: L('مصطلحات', 'Terms'), keypoint: L('فكرة رئيسية', 'Key idea'), table: L('جدول', 'Table'), summary: L('خلاصة', 'Summary'), image: L('صورة من المصدر', 'Source picture') };
  const brief = (s) => (s.layout === 'image' ? ((s.images && s.images[0]) ? `${s.images[0].w}×${s.images[0].h}px` : '') : s.layout === 'title' ? s.subtitle : s.layout === 'bilingual' ? s.items.map((x) => x.en + ' / ' + x.ar).slice(0, 2).join(' · ') : s.layout === 'twoUp' ? [s.left && s.left.title, s.right && s.right.title].filter(Boolean).join(' | ') :  s.layout === 'steps' ? s.steps.map((x) => x.label).join(' › ') : s.layout === 'compare' ? `${s.left.title}  ⇄  ${s.right.title}` : s.layout === 'terms' ? s.terms.map((x) => x.term).join(' · ') : s.layout === 'table' ? s.headers.join(' | ') : s.layout === 'keypoint' ? s.big : (s.bullets || []).slice(0, 2).join(' • '));
  function preview(slides, src, verbatim = false, provider = '') {
    out.textContent = '';
    const nameIn = h('input', { type: 'text', value: (slides[0] && slides[0].title) || 'slides', style: { direction: 'auto' } });
    /* v10 Fariss live trial: Gemini generated 8 slides, PPTX build/save
       failed, then re-save updated the app and the slides were LOST.
       Persist the generated slides as an offline draft SYNCHRONOUSLY,
       before any build/save/download is attempted, so an update, reload
       or build failure can never throw away a deck the key already paid
       for. Same store/format as PPT Studio drafts (apex-ppt-studio.js),
       so it reappears under «متابعة التحرير» after any reload. */
    const persistDraftId = 'draft-autosave-' + Date.now().toString(36);
    const persistSlides = () => {
      try {
        const KEY = 'apex-ppt-studio-drafts';
        const all = JSON.parse(localStorage.getItem(KEY) || '[]');
        const stripped = slides.map((s) => {
          const c = JSON.parse(JSON.stringify(s));
          if (Array.isArray(c.images)) c.images = c.images.map((im) => { const o = { ...im }; delete o.data; return o; });
          return c;
        });
        const rec = { id: persistDraftId, name: nameIn.value.trim() || (slides[0] && slides[0].title) || 'slides', slides: stripped, updated: Date.now(), autosave: true, provider: provider || '' };
        const i = all.findIndex((d) => d.id === persistDraftId);
        if (i >= 0) all[i] = rec; else all.unshift(rec);
        localStorage.setItem(KEY, JSON.stringify(all.slice(0, 30)));
      } catch (e) { /* storage full/blocked: build paths still run, error surfaces there */ }
    };
    persistSlides();
    nameIn.addEventListener('input', persistSlides);
    const subjSel = h('select', null, h('option', { value: '' }, t('none')), subjects.map((x) => h('option', { value: x.id, selected: !!src && x.id === src.subjectId }, x.name)));
    const picked = () => slides.filter((x) => x._keep !== false);
    // v5.290 save 3/3 (library / share / download): each path is its own
    // button in a fresh click, double-click guarded, .pptx always, and the
    // built file is cached so share can fire synchronously inside the
    // click gesture (an await before navigator.share loses the gesture
    // on phones). No MutationObserver anywhere in this flow.
    let cachedFile = null, cachedKey = ''; // v5.412 Fariss: fileKey used a run()-local flag undefined in preview -> PPTX build ReferenceError; use preview param verbatim
    const fileKey = () => JSON.stringify([slides.map((x) => [x._keep === false ? 0 : 1, x.title || '', (x.bullets || []).join('|'), x._typo || null]).join('~'), nameIn.value, templateSel.value, themeSel.value, langSel.value, verbatim, verbCb.checked, anatomyCb.checked, anatomySubject.value, anatomyView.value, snap3dCb.checked, logoCb.checked, effFontScale()]);
    const makeFile = async () => {
      persistSlides(); // v10: slides survive build failure / app update
      const pick = picked(); if (!pick.length) { toast(L('اختر شريحة واحدة على الأقل', 'Pick at least one slide'), 'err'); return null; }
      const key = fileKey();
      if (cachedFile && cachedKey === key) return cachedFile;
      if (!window.ApexStudio && window.__apexStudioLoad) { const okS = await Promise.race([window.__apexStudioLoad(), new Promise((r) => setTimeout(() => r(false), 2500))]).catch(() => false); if (!okS && !window.ApexStudio) warnStudio(); }
      const blob = await buildPptxResilient(pick, { targetSlides: pick.length + ((anatomyCb.checked || (snap3dCb.checked && window.__apexLast3dSnapshot)) ? 1 : 0), preserveSlides: !anatomyCb.checked && !(snap3dCb.checked && window.__apexLast3dSnapshot), sourcePageCount: span ? span.hi : 0, onWarnings: (ws) => { const mc = (ws || []).filter((w) => w.code === 'missing_citation').length; if (mc) toast(L(`⚠ ${mc} شريحة بلا إحالة مصدرية صالحة — التحذير مكتوب في ملاحظات المتحدث داخل الملف.`, `⚠ ${mc} slide(s) have no valid source citation — the warning is written into the file's speaker notes.`), 'warn'); }, templateMode: templateSel.value, theme: themeSel.value === 'auto' ? undefined : themeSel.value, themeObj: themeSel.value === 'auto' && !styleObj ? undefined : curTheme(), title: nameIn.value.trim() || pick[0].title, sourceId: src && src.id, sourceTitle: src && src.name, sourceKind: src && src.kind, verbatim, perSlide: langSel.value === 'both' || verbCb.checked, logo: logoCb.checked, userEdited: slides.some((x) => x._edited || x._typo), anatomy: (snap3dCb.checked && window.__apexLast3dSnapshot) ? { kind: 'anatomy', layout: 'image', images: [window.__apexLast3dSnapshot], title: L('لقطة من نموذج 3D', '3D model snapshot'), notes: 'لقطة ملتقطة من عارض BodyParts3D داخل APEX بالزاوية والإبراز الحاليين. BodyParts3D © DBCLS · CC BY 4.0' } : anatomyCb.checked ? { subject: anatomySubject.value, view: anatomyView.value } : false, JSZip: window.JSZip, fontScale: effFontScale() });
      const base = (nameIn.value.trim() || pick[0].title).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.pptx$/i, '').slice(0, 80) || 'slides';
      cachedFile = new File([blob], base + '.pptx', { type: blob.type || 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
      cachedKey = key;
      return cachedFile;
    };
    let fileBusy = false;
    const setFileBusy = (on) => { fileBusy = on; dl.disabled = on; saveBtn.disabled = on; shareBtn.disabled = on; if (on) status.textContent = L('جارٍ إنشاء ملف PPTX… انتظر لحظات', 'Building the PPTX file… please wait'); if (!on && window.ApexPptSaveFix && window.ApexPptSaveFix.clearBusy) window.ApexPptSaveFix.clearBusy(); };
    // v5.396 Fariss: «قصدي جيمني» — Gemini PPT file did not download/save and
    // only a red notice showed. Classify the real phase/cause in Arabic
    // (build vs library-save vs storage vs studio load vs exact-count gate)
    // and always leave a working retry that reuses the generated slides —
    // never regenerates with Gemini and never spends the key again.
    const pptErrText = (e, phase) => {
      const raw = String((e && e.message) || e || '');
      if (/quota|QuotaExceeded|storage|مساحة/i.test(raw) || (e && e.name === 'QuotaExceededError')) return L('مساحة تخزين المتصفح ممتلئة، فلم يُحفظ الملف. حرّر مساحة على الجهاز ثم اضغط «إعادة المحاولة» — الشرائح جاهزة ولن يُعاد توليدها بجيمني.', 'Browser storage is full, so the file was not saved. Free space on the device, then tap Retry — the slides are ready and will not be regenerated with Gemini.');
      if (/JSZip|ApexStudio|استوديو الشرائح|studio/i.test(raw)) return L('تعذّر تحميل مكوّن بناء PPTX (استوديو الشرائح) — غالبًا اتصال أو تحديث ناقص. تحقق من النت واضغط «إعادة المحاولة»؛ الشرائح مولّدة وجاهزة ولن يُستهلك مفتاح جيمني من جديد.', 'The PPTX builder component (slide studio) failed to load — usually connection or a partial update. Check the connection and tap Retry; the slides are already generated and no Gemini key will be spent again.');
      if (/بوابة العدد|Exact-count|duplicate|تكرار/i.test(raw)) return raw + L(' — عدّل الشرائح أو العدد هنا ثم اضغط «إعادة المحاولة» دون إعادة توليد.', ' — adjust the slides or count here, then tap Retry without regenerating.');
      if (/network|fetch|اتصال/i.test(raw)) return L('انقطع الاتصال أثناء تجهيز الملف. تحقق من النت واضغط «إعادة المحاولة» — الشرائح جاهزة عندك ولن يُعاد توليدها.', 'Connection dropped while preparing the file. Check the connection and tap Retry — your slides are ready and will not be regenerated.');
      return (phase === 'save' ? L('تولّد العرض وبُني الملف، لكن تعذّر حفظه في المكتبة: ', 'The deck was generated and built, but could not be saved to the library: ') : L('تولّد العرض، لكن تعذّر بناء ملف PPTX منه: ', 'The deck was generated, but its PPTX file could not be built: ')) + raw + L(' — اضغط «إعادة المحاولة» دون إعادة توليد ودون استهلاك مفتاح.', ' — tap Retry without regenerating or spending the key.');
    };
    const fileErr = (e, phase = 'build', retry = null) => { console.error(e); const msg = pptErrText(e, phase); status.textContent = ''; status.append('⚠ ' + msg + ' ', h('button', { class: 'btn secondary sm', type: 'button', onclick: () => { if (retry) retry(); else dl.click(); } }, L('إعادة المحاولة', 'Retry'))); toast(msg, 'err'); if (window.ApexPptSaveFix && window.ApexPptSaveFix.clearBusy) window.ApexPptSaveFix.clearBusy(); };
    const downloadFile = (f) => { const url = URL.createObjectURL(f); const a = h('a', { href: url, download: f.name }); document.body.append(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000); status.textContent = L('بدأ تنزيل الملف: ', 'Download started: ') + f.name + L(' — إن لم يظهر في التنزيلات اضغط «تنزيل PPTX» مرة أخرى أو «حفظ في المكتبة».', ' — if it does not appear in Downloads, tap Download PPTX again or Save to library.'); toast(L('بدأ تنزيل PPTX', 'PPTX download started'), 'ok'); };
    // v5.401 design meeting: six-stage delivery (response/build/verify/
    // save/register/download); retrying save/download reuses the built
    // file and can never regenerate or spend the Gemini key again.
    const deliveryHost = h('div', { class: 'mt small' });
    let delivery = null, deliveryForKey = '';
    const getDelivery = () => {
      const k = fileKey();
      if (!picked().length) return null; // makeFile() explains «اختر شريحة واحدة على الأقل»
      if (delivery && deliveryForKey !== k) { delivery.invalidate(); deliveryForKey = k;
        try { delivery.acceptResponse(picked(), nameIn.value.trim() || 'slides'); } catch (e) { /* response stage keeps honest state */ } }
      if (!delivery && pw.createPptDelivery) {
        delivery = pw.createPptDelivery({
          build: () => makeFile(),
          save: async (f0) => {
            const stamp = new Date().toISOString().slice(0, 10);
            const dated = f0.name.replace(/\.pptx$/i, '') + ' - ' + (provider === 'gemini' ? 'Gemini' : L('مولّد', 'Generated')) + ' - ' + stamp + '.pptx';
            const f = new File([f0], dated, { type: f0.type });
            const rec = await repo.addDocumentFromFile(f, { subjectId: subjSel.value || null, folderId: src && subjSel.value && subjSel.value === src.subjectId ? src.folderId || null : null, origin: 'generated', generatedBy: provider || 'studio', sourceId: src && src.id ? src.id : null });
            savedRec = rec; savedKey = deliveryForKey; return rec; // key the file was built for, not edits made mid-save
          },
          register: async (rec) => rec,
          download: (f) => { downloadFile(f); return f; },
          JSZip: window.JSZip,
          expectedSlides: () => pptBuildDegraded ? 0 : picked().length + ((anatomyCb.checked || (snap3dCb.checked && window.__apexLast3dSnapshot)) ? 1 : 0),
        });
        if (delivery.subscribe) delivery.subscribe((snap) => {
          // Retry tapped in the stage box (outside saveToLibrary): sync the
          // main status line too, so a stale error never outlives success.
          if (!fileBusy && snap.stages.register.status === 'done' && savedRec) {
            status.textContent = ''; status.append(L(`✅ حُفظ في المكتبة: ${savedRec.fileName || savedRec.name} `, `✅ Saved to the library: ${savedRec.fileName || savedRec.name} `), h('a', { href: `#/library/doc/${savedRec.id}`, onclick: () => m.close() }, L('فتح الشرائح', 'Open the slides')));
          }
        });
        delivery.acceptResponse(picked(), nameIn.value.trim() || 'slides');
        deliveryForKey = k;
        if (window.ApexPptStudio && window.ApexPptStudio.mountDeliveryStatus) window.ApexPptStudio.mountDeliveryStatus(deliveryHost, delivery);
        else loadPptStudio().then((PS) => { if (PS.mountDeliveryStatus) PS.mountDeliveryStatus(deliveryHost, delivery); }).catch(() => {});
      }
      return delivery;
    };
    const dl = h('button', { class: 'btn', type: 'button', onclick: () => {
      if (fileBusy) return;
      if (cachedFile && cachedKey === fileKey()) { const d = getDelivery(); if (d) { d.download().catch((e) => fileErr(e, 'build', () => dl.click())); } else downloadFile(cachedFile); return; } // fresh click, no await
      setFileBusy(true);
      makeFile().then((f) => { if (f) { status.textContent = L(`الملف جاهز: ${f.name} — اضغط «تنزيل PPTX» مرة أخرى ليبدأ التنزيل بلمستك.`, `File ready: ${f.name} — tap Download PPTX again to start the download with your tap.`); toast(L('الملف جاهز للتنزيل', 'File ready to download'), 'ok'); } }).catch((e) => fileErr(e, 'build', () => dl.click())).finally(() => setFileBusy(false));
    }, html: icon('download') + `<span>${L('تنزيل PPTX', 'Download PPTX')}</span>` });
    // Fariss: «ملف ppt البتولد بي جيمني ما بتحفظ» — generation used to end
    // at preview only; saving needed a manual tap below the editor and
    // closing first lost the deck. Now a successful generation auto-saves
    // to the source subject/folder (or «ملفات مولّدة» when no subject),
    // with a dated clear name, confirmation + open link. A save failure
    // keeps the built file in memory and offers «إعادة الحفظ» — retrying
    // the save only, never regenerating or spending the key again.
    let savedRec = null, savedKey = '';
    const saveToLibrary = async (auto = false) => {
      if (fileBusy) return;
      if (savedRec && savedKey === fileKey()) {
        status.textContent = ''; status.append(L(`✅ محفوظ في المكتبة: ${savedRec.fileName || savedRec.name} `, `✅ Saved in the library: ${savedRec.fileName || savedRec.name} `), h('a', { href: `#/library/doc/${savedRec.id}`, onclick: () => m.close() }, L('فتح الشرائح', 'Open the slides')));
        return;
      }
      setFileBusy(true);
      let phase = 'build';
      try {
        const d = getDelivery();
        let rec, dated;
        if (d) { rec = await d.save(); dated = rec.fileName || rec.name; } // phase derived from delivery state on error below
        else {
          const f0 = await makeFile(); if (!f0) return;
          phase = 'save';
          const stamp = new Date().toISOString().slice(0, 10);
          dated = f0.name.replace(/\.pptx$/i, '') + ' - ' + (provider === 'gemini' ? 'Gemini' : L('مولّد', 'Generated')) + ' - ' + stamp + '.pptx';
          const f = new File([f0], dated, { type: f0.type });
          rec = await repo.addDocumentFromFile(f, { subjectId: subjSel.value || null, folderId: src && subjSel.value && subjSel.value === src.subjectId ? src.folderId || null : null, origin: 'generated', generatedBy: provider || 'studio', sourceId: src && src.id ? src.id : null });
          savedRec = rec; savedKey = cachedKey || fileKey();
        }
        toast(L('تم الحفظ في المكتبة', 'Saved to the library'), 'ok');
        status.textContent = ''; status.append(L(`✅ حُفظ تلقائيًا في المكتبة: ${dated} `, `✅ Auto-saved to the library: ${dated} `) + (pptBuildDegraded ? L('(بُني بلا مكوّن الاستوديو الاختياري — ملف PPTX صالح بكل الشرائح) ', '(built without the optional studio component — a valid PPTX with every slide) ') : ''), h('a', { href: `#/library/doc/${rec.id}`, onclick: () => m.close() }, L('فتح الشرائح', 'Open the slides')));
      } catch (e) {
        console.error(e);
        const dst = delivery && delivery.state().stages;
        if (dst && (dst.build.status === 'failed' || dst.verify.status === 'failed')) phase = 'build';
        else if (dst && (dst.save.status === 'failed' || dst.register.status === 'failed')) phase = 'save';
        const msg = pptErrText(e, phase);
        status.textContent = ''; status.append('⚠ ' + msg + ' ', h('button', { class: 'btn secondary sm', type: 'button', onclick: () => saveToLibrary(false) }, L('إعادة الحفظ', 'Save again')));
        toast(msg, 'err');
      } finally { setFileBusy(false); }
    };
    const saveBtn = h('button', { class: 'btn secondary', type: 'button', onclick: () => saveToLibrary(false), html: icon('check') + `<span>${L('حفظ في المكتبة', 'Save to library')}</span>` });
    const shareBtn = h('button', { class: 'btn secondary', type: 'button', onclick: () => {
      if (fileBusy) return;
      if (cachedFile && cachedKey === fileKey()) {
        // fresh click gesture: share synchronously, no await before it
        if (!(navigator.canShare && navigator.canShare({ files: [cachedFile] }))) { const msg = L('المشاركة بالملفات غير مدعومة في هذا المتصفح — استخدم «تنزيل PPTX» أو «حفظ في المكتبة».', 'File sharing is not supported in this browser — use Download PPTX or Save to library.'); status.textContent = msg; toast(msg, 'err'); return; }
        setFileBusy(true);
        navigator.share({ files: [cachedFile], title: cachedFile.name })
          .then(() => { status.textContent = L('تمت مشاركة الملف: ', 'Shared: ') + cachedFile.name; toast(L('تمت مشاركة PPTX', 'PPTX shared'), 'ok'); })
          .catch((e) => { if (e && e.name === 'AbortError') { status.textContent = L('أُلغيت المشاركة — الملف جاهز، اضغط «مشاركة PPTX» متى شئت.', 'Share cancelled — the file is ready, tap Share PPTX whenever you like.'); } else fileErr(e, 'build', () => shareBtn.click()); })
          .finally(() => setFileBusy(false));
        return;
      }
      setFileBusy(true);
      makeFile().then((f) => { if (f) { status.textContent = L(`الملف جاهز: ${f.name} — اضغط «مشاركة PPTX» مرة أخرى لفتح المشاركة.`, `File ready: ${f.name} — tap Share PPTX again to open sharing.`); toast(L('الملف جاهز للمشاركة', 'File ready to share'), 'ok'); } }).catch((e) => fileErr(e, 'build', () => shareBtn.click())).finally(() => setFileBusy(false));
    }, html: icon('upload') + `<span>${L('مشاركة PPTX', 'Share PPTX')}</span>` });
    if (profCb.checked) slides.forEach((x) => { x._typo = { ...(x._typo || {}), bold: true }; });
    const editorHost = h('div', { class: 'mt' });
    out.append(h('div', { class: 'small muted mb', dir: 'auto' }, L(`العدد النهائي في الملف: ${slides.length + ((anatomyCb.checked || (snap3dCb.checked && window.__apexLast3dSnapshot)) ? 1 : 0)} شريحة. راجعها وحرّرها قبل الاعتماد: قد يخطئ الذكاء الاصطناعي. ألغِ تحديد ما لا تريده.`, `Final count in the file: ${slides.length + ((anatomyCb.checked || (snap3dCb.checked && window.__apexLast3dSnapshot)) ? 1 : 0)} slides. Review and edit before relying on them: AI can make mistakes. Untick what you do not want.`)),
      editorHost,
      h('div', { class: 'grid cols-2 mt' }, h('div', { class: 'field' }, h('label', null, L('اسم الملف', 'File name')), nameIn), h('div', { class: 'field' }, h('label', null, t('subject')), subjSel)),
      h('div', { class: 'row gap-s mt wrap' }, dl, saveBtn, shareBtn), deliveryHost);
    saveToLibrary(true); // auto-save right after successful generation
    loadPptStudio().then((PS) => {
      PS.mountEditor(editorHost, {
        slides,
        getFontScale: () => (fontSel.value === 'auto' ? 1.3 : Number(fontSel.value)),
        setFontScale: (v) => { fontSel.value = String(v); saveFontPref(); cachedFile = null; cachedKey = ''; },
        onChange: () => { cachedFile = null; cachedKey = ''; persistSlides(); },
        onSaveDraft: () => saveStudioDraft(PS, slides, nameIn.value.trim() || (slides[0] && slides[0].title) || 'slides', L),
      });
    }).catch((e) => { console.error(e); editorHost.append(h('div', { class: 'banner err' }, L('تعذّر تحميل محرر الشرائح — تحقق من النت مرة واحدة ثم يعمل أوفلاين.', 'Slide editor failed to load — connect once, then it works offline.'))); });
  }
}

// ---------- ask / explain ----------
// Provider + API key box shown inside the chat screens. Saves automatically as you type.
function aiKeyBox2(A, forceOpen = false, opts = {}) {
  ensurePptFormStyles();
  const ar = (document.documentElement.lang || 'ar') !== 'en'; const m = (a, e) => (ar ? a : e);
  const sel = h('select', { onchange: () => { if (opts.feature && A.setFeatureProvider) A.setFeatureProvider(opts.feature, sel.value); else A.setProvider(sel.value); sync(); } }, Object.entries(A.PROVIDERS).filter(([k, pr]) => k === 'muse' || k === 'gemini' || !pr.noKey).map(([k, pr]) => h('option', { value: k, selected: k === (opts.feature && A.getFeatureProvider ? A.getFeatureProvider(opts.feature) : A.getProvider()) }, A.providerLabel ? A.providerLabel(k) : pr.label)));
  const remember = h('input', { type: 'checkbox', checked: true, onchange: () => A.setKey(key.value, sel.value, { remember: remember.checked }) });
  const key = h('input', { type: 'password', dir: 'ltr', autocomplete: 'off', oninput: () => A.setKey(key.value, sel.value, { remember: remember.checked }) });
  const dl = h('datalist', { id: 'apex-models-' + Math.random().toString(36).slice(2, 7) });
  const mdl = h('input', { type: 'text', dir: 'ltr', list: dl.id, oninput: () => A.setModel(mdl.value, sel.value) });
  const note = h('div', { class: 'small muted mt-s' });
  const keyPolicy = h('div', { class: 'small muted mt-s' },
    h('label', { class: 'ppt-check' }, remember, h('span', null, m('حفظ مفتاحي محليًا على هذا الجهاز فقط عند الاستخدام', 'Save my key locally on this device only when used'))),
    h('p', { class: 'mt-s' }, m('لا يوجد مفتاح افتراضي أو مضمّن من عندنا. إن ألغيت الخيار يبقى المفتاح في ذاكرة الجلسة فقط. localStorage ليس تشفيرًا قويًا؛ المفتاح مستبعد من النسخ والتصدير والسجلات والمهام.', 'There is no default or embedded key from us. If unchecked, the key stays in session memory only. localStorage is not strong encryption; the key is excluded from backups, export, logs and tasks.')),
    h('button', { class: 'btn ghost small mt-s', type: 'button', onclick: () => { if (A.clearKey) A.clearKey(sel.value); else A.setKey('', sel.value, { remember: false }); key.value = ''; remember.checked = true; sync(); } }, m('مسح المفتاح الحالي الآن', 'Clear current key now')));
  const pingOut = h('div', { class: 'small mt-s', dir: 'auto' });
  const pingBtn = h('button', { class: 'btn ghost sm', type: 'button', onclick: async () => { pingOut.textContent = m('جاري الاختبار...', 'Testing...'); const r = await A.geminiPing({ apiKey: key.value || A.getKey(sel.value), model: mdl.value || A.getModel(sel.value) }); pingOut.textContent = (r.ok ? m('✔ رد جيمني', '✔ Gemini replied') : m('✖ فشل الاختبار', '✖ Test failed')) + ` (${r.ms} ms): ` + String(r.text).slice(0, 900); } }, m('اختبر المفتاح', 'Test key'));
  function sync() {
    const pr = A.PROVIDERS[sel.value]; key.value = A.getKey(sel.value); key.placeholder = pr.keyHint || ''; mdl.value = A.getModel(sel.value); dl.textContent = ''; pr.models.forEach((mm) => dl.append(h('option', { value: mm.id }, mm.label))); mdl.placeholder = m('اسم النموذج', 'Model name');
    key.hidden = mdl.hidden = !!pr.noKey; keyPolicy.hidden = !!pr.noKey;
    remember.checked = !A.keyStorageState || A.keyStorageState(sel.value) !== 'session';
    note.textContent = sel.value === 'muse' ? m('ينفّذها Muse حقك داخل APEX — بلا مفتاح Gemini، والاختيار محفوظ.', 'Your own Muse runs this inside APEX — no Gemini key, choice saved.') : pr.noKey ? m('هذا المزوّد مجاني ولا يحتاج مفتاحاً.', 'This provider is free and needs no key.') : m('أدخل مفتاحك أنت فقط. للحصول عليه: ', 'Enter your own key only. Get one at: ') + (sel.value === 'gemini' ? ' · ' + m(A.GEMINI_NOTE.ar, A.GEMINI_NOTE.en) : '');
    if (!pr.noKey && pr.keyUrl) note.append(' ', keyLinkNode(pr.keyUrl));
    pingBtn.hidden = pingOut.hidden = sel.value !== 'gemini';
  }
  sync();
  return h('details', { class: 'mb', open: forceOpen || (!opts.startClosed && !A.PROVIDERS[A.getProvider()].noKey && !A.getKey()) }, h('summary', { style: { cursor: 'pointer' } }, m('المزوّد ومفتاح API', 'Provider & API key')), h('div', { class: 'grid cols-3 mt-s' }, sel, key, mdl, dl), note, keyPolicy, h('div', { class: 'mt-s' }, pingBtn), pingOut);
}
/* v5.330 Fariss: Gemini/file chat = clean full screen exactly like the
   Zolai chat. One slim header (back, avatar slot, name+file, gear),
   no top suggestion buttons, no key bar, no advanced bar, no floating
   sheet/title/close outside. Advanced lives behind the gear only. */
function gemHead(name, sub, onBack, onGear) {
  const ar = (document.documentElement.lang || 'ar') !== 'en';
  const back = h('button', { class: 'axd-gem-ic', type: 'button', 'aria-label': ar ? 'رجوع' : 'Back', title: ar ? 'رجوع' : 'Back', onclick: onBack,
    html: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' });
  const gear = h('button', { class: 'axd-gem-ic', type: 'button', 'aria-label': ar ? 'إعدادات الدردشة' : 'Chat settings', title: ar ? 'إعدادات الدردشة' : 'Chat settings', onclick: onGear,
    html: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.51 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.24.6.86 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/></svg>' });
  return h('div', { class: 'apex-chat-head axd-gem-head' }, back,
    h('div', { class: 'axd-gem-who' }, h('b', null, name), h('small', null, sub)), gear);
}
function aiAsk(d) {
  if (!guard()) return;
  if (ai.ensureChatStyles) ai.ensureChatStyles();
  const ar = (document.documentElement.lang || 'ar') !== 'en'; const L = (a, e) => (ar ? a : e);
  // Phase5 redesign 2: full-screen chat like WhatsApp — basics first
  // (suggestions, bubbles, composer pinned at the bottom), advanced folded
  // (provider/key, page range, voice), Save always visible in the composer.
  const log = h('div', { class: 'apex-chat-log', 'aria-live': 'polite' });
  const q = h('textarea', { rows: 1, style: { direction: 'auto' }, 'aria-label': t('ai_ask_ph') });
  const status = h('div', { class: 'small muted', role: 'status', style: { flex: 'none', minHeight: '1.2em' } });
  const history = []; let text = null; let busy = false;
  const pFrom = h('input', { type: 'number', min: 1, placeholder: t('ai_page_from') }); const pTo = h('input', { type: 'number', min: 1, placeholder: t('ai_page_to') });
  const rangeRow = h('div', { class: 'field', hidden: !(d.kind === 'pdf' || d.kind === 'pptx') }, h('label', null, t('ai_pages')), h('div', { class: 'row gap-s' }, pFrom, h('span', { class: 'muted' }, '–'), pTo));
  const keyBar = h('div', { class: 'apex-keybar', role: 'status' });
  const paintKeyBar = () => {
    const ks = ai.keyStatus ? ai.keyStatus() : null;
    const bad = !!(ks && (ks.state === 'nokey' || ks.state === 'dead'));
    keyBar.className = 'apex-keybar' + (bad ? ' bad' : '');
    keyBar.hidden = !bad; /* v5.330 clean screen: no key bar when fine */
    keyBar.textContent = ks ? ks.label : '';
    if (bad) keyBar.append(' ', h('button', { class: 'btn sm', type: 'button', onclick: () => { if (window.APEX_AI_SETTINGS) window.APEX_AI_SETTINGS(); else status.textContent = L('افتح الإعدادات ← الذكاء الاصطناعي لإضافة مفتاح جديد.', 'Open Settings → AI to add a fresh key.'); } }, L('إعدادات المفتاح', 'Key settings')));
  };
  paintKeyBar();
  const bubble = (role, msg) => {
    const el = h('div', { class: 'apex-bub ' + (role === 'user' ? 'u' : 'a') });
    const body = h('div', { html: fmt(msg) }); el.append(body);
    if (role === 'user') el.append(h('div', { class: 'st', role: 'status' }));
    log.append(el); if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight;
    return el;
  };
  async function send(questionOverride) {
    const question = (questionOverride != null ? questionOverride : q.value).trim();
    if (busy) { status.textContent = L('جارٍ إرسال سؤالك السابق — انتظر رده، وسؤالك الجديد محفوظ في خانة الكتابة.', 'Your previous question is still sending — the new one stays in the box.'); return; }
    if (!question) { status.textContent = L('اكتب سؤالك أولًا في خانة الكتابة أسفل الشاشة، ثم اضغط «إرسال».', 'Type your question first, then tap Send.'); q.focus(); return; }
    const c = creds('file-chat');
    if (needKey(c)) { paintKeyBar(); status.textContent = t('ai_need_key') + L(' سؤالك محفوظ في الخانة ولم يُرسل.', ' Your question stays in the box, unsent.'); return; }
    busy = true; sendBtn.disabled = true; status.textContent = t('ai_working');
    const ub = bubble('user', question); const st = ub.querySelector('.st');
    st.textContent = L('⏳ جارٍ الإرسال…', '⏳ Sending…');
    if (questionOverride == null) { q.value = ''; q.style.height = ''; }
    const fail = (msg) => {
      st.textContent = '✖ ' + msg;
      const rb = h('button', { class: 'btn sm secondary', type: 'button', style: { marginTop: '6px' }, onclick: () => { ub.remove(); send(question); } }, L('إعادة الإرسال', 'Retry'));
      ub.append(rb); if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight;
    };
    let wait;
    try {
      const rq = ai.pageRangeFrom(question); let ctx = null; let budget = ai.budgetFor(c.provider);
      const fromBox = Number(pFrom.value) || 0, toBox = Number(pTo.value) || 0;
      const pdfOrPptx = d.kind === 'pdf' || d.kind === 'pptx';
      let lo = 0, hi = 0;
      if (pdfOrPptx && fromBox) { lo = fromBox; hi = Math.max(lo, toBox || lo); }
      else if (pdfOrPptx && rq) { lo = rq.from; hi = rq.to; }
      if (lo) {
        status.textContent = `${t('ai_pages_used')} ${lo}${hi !== lo ? '–' + hi : ''}`;
        ctx = await rangeText(d, lo, hi); if (!ctx || !ctx.trim()) throw new ai.AiError('notext', 'no text in range');
        budget = Math.max(ai.budgetFor(c.provider), ctx.length);
      } else { if (text === null) text = await docText(d, status); ctx = text; }
      explainTopic = d.name;
      const spread = explainParts(ctx, c).length > 1 && (lo || ctx.length > budget);
      const nParts = spread ? explainParts(ctx, c).length : 1;
      if (spread && nParts > 1 && c.provider === 'gemini' && ai.splitKeys(c.apiKey).length > 1) {
        const plan = ar
          ? `سيُقسَّم ${lo ? 'النطاق' : 'الملف'} إلى ${nParts} أجزاء، ينفَّذ كل جزء بمفتاح مختلف بالتوازي، ثم تُجمع الإجابات بنفس ترتيب الأجزاء. متابعة؟`
          : `${lo ? 'The range' : 'The sheet'} will be split into ${nParts} parts; each part runs on its own key in parallel, then the answers are joined in the same order. Continue?`;
        if (!window.confirm(plan)) { status.textContent = ''; fail(L('أُلغي قبل الإرسال — سؤالك محفوظ هنا.', 'Cancelled before sending — your question is kept here.')); return; }
        status.textContent = ar ? `تنفيذ ${nParts} أجزاء بالتوازي...` : `Running ${nParts} parts in parallel...`;
      }
      wait = bubble('ai', '…');
      const raw = spread
        ? await explainRange(ctx, question, c, undefined, ai.CHAT_SYSTEM, `\nFOCUS: this is part {i} of {n} of ${lo ? 'the chosen pages' : 'the sheet'}. Answer the question using this part. If the question covers the whole sheet, cover this part only. Keep the page or slide markers in your answer.`, (done, n) => { status.textContent = ar ? `انتهى ${done} من ${n} أجزاء (ثم تُجمع بالترتيب)` : `${done} of ${n} parts done (then joined in order)`; }, (txt) => { if (wait) { wait.firstChild.innerHTML = fmt(txt + '\n\n…'); if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight; } })
        : await ai.callModel({ ...c, system: ai.CHAT_SYSTEM, maxTokens: 4500, cont: true, prompt: ai.buildChatPrompt(ctx, question, history, budget) });
      const ans = String(raw).trim(); wait.firstChild.innerHTML = fmt(ans); history.push({ role: 'user', text: question }, { role: 'ai', text: ans });
      st.textContent = L('✓ أُرسل ووصل الرد', '✓ Sent — reply received'); status.textContent = ''; if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight; paintKeyBar();
    } catch (e) {
      if (wait) wait.remove(); console.error(e);
      fail(L('فشل الإرسال — سؤالك محفوظ هنا ولم يضِع.', 'Sending failed — your question is kept here.'));
      status.textContent = errMsg(e); paintKeyBar();
    } finally { busy = false; sendBtn.disabled = false; }
  }
  const sendBtn = h('button', { class: 'btn apex-gem-send', type: 'button', 'aria-label': t('ai_ask_send'), title: t('ai_ask_send'), onclick: () => send(), html: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21.8 12 3.4 3.6l-.01 6.53L14 12 3.39 13.87z"/></svg>' });
  async function saveChat() {
    if (!history.length) { status.textContent = t('ai_chat_empty'); return; }
    const title = `${t('ai_chat_title')} — ${d.name}`.slice(0, 120);
    const body = `<h3>${esc(d.name)}</h3>` + history.map((m) => `<p><b>${esc(m.role === 'user' ? t('ai_you') : t('ai_tutor'))}:</b></p><div>${fmt(m.text)}</div>`).join('');
    try {
      const n = await db.create('notes', { title, body, subjectId: d.subjectId || null, tags: ['ai-chat'], favorite: 0, documentId: null, updated: Date.now() }, 'note');
      await db.create('documents', { name: title, kind: 'note', noteId: n.id, subjectId: d.subjectId || null, folderId: d.folderId || null, size: 0, favorite: 0, lastOpened: 0, progress: 0 }, 'doc');
      toast(t('ai_chat_saved'), 'ok'); status.textContent = t('ai_chat_saved');
    } catch (e) { console.error(e); status.textContent = e?.message || 'error'; }
  }
  const saveBtn = h('button', { class: 'btn ghost', type: 'button', style: { flex: 'none', minHeight: '52px' }, onclick: saveChat, html: icon('check') + `<span>${t('ai_save_chat')}</span>` });
  const ttsHost = h('div');
  const ttsBtn = h('button', { class: 'btn ghost', type: 'button', onclick: () => { const a = history.filter((m) => m.role !== 'user').pop(); if (!a) { status.textContent = t('ai_chat_empty'); return; } if (window.APEX_TTS) window.APEX_TTS.open(ttsHost, a.text, (m) => { status.textContent = m; }); else status.textContent = L('القراءة الصوتية غير متاحة الآن في هذه النسخة.', 'Read-aloud is not available in this build.'); } }, window.APEX_TTS ? window.APEX_TTS.label() : L('🔊 قراءة صوتية', '🔊 Read aloud'));
  const liveHost = h('div');
  const liveBtn = h('button', { class: 'btn ghost', type: 'button', onclick: () => { if (window.APEX_LIVE) window.APEX_LIVE.open(liveHost, { getContext: async () => { const fb = Number(pFrom.value) || 0, tb = Number(pTo.value) || 0; if ((d.kind === 'pdf' || d.kind === 'pptx') && fb) return await rangeText(d, fb, Math.max(fb, tb || fb)); return await docText(d, status); }, say: (m) => { status.textContent = m; } }); else status.textContent = L('المحادثة الصوتية المباشرة غير متاحة الآن — اسأل كتابةً هنا.', 'Live voice is not available now — ask in text here.'); } }, window.APEX_LIVE ? window.APEX_LIVE.label() : L('🎙️ محادثة صوتية', '🎙️ Voice chat'));
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } });
  q.addEventListener('input', () => { q.style.height = 'auto'; q.style.height = Math.min(120, q.scrollHeight) + 'px'; if (!adv.hidden) { adv.hidden = true; adv.open = false; } }); // v5.405 typing closes chat settings
  /* v5.330: top suggestion buttons deleted (Fariss); advanced behind gear */
  const adv = h('details', { class: 'apex-adv axd-gem-adv apex-chat-settings-panel', hidden: true, style: { top: 'calc(124px + env(safe-area-inset-top))' } }, h('summary', null, L('إعدادات الدردشة: المزوّد والمفتاح، نطاق الصفحات، الصوت', 'Chat settings: provider & key, page range, voice')),
    h('div', { class: 'banner err mb small' }, t('ai_accuracy_warn')), aiKeyBox2(ai, false, { feature: 'file-chat' }), rangeRow, ttsHost, liveHost,
    h('div', { class: 'row gap-s mb' }, saveBtn, ttsBtn, liveBtn));
  let mRef = null;
  // v5.345 Fariss: زر شرح يفتح دردشة اختيار Gemini أو زولاي — visible
  // provider choice at the top of the explanation chat (not behind gear),
  // saved per feature; header name follows the choice.
  const provName = () => (creds('file-chat').provider === 'muse' ? (ai.museName ? ai.museName() : 'Muse') : 'Gemini');
  const head = gemHead(provName(), d.name, () => { if (mRef) mRef.close(); },
    () => { adv.hidden = !adv.hidden; adv.open = !adv.hidden; });
  const provSeg = h('div', { class: 'apex-prov-seg', role: 'group', 'aria-label': L('اختر مزوّد الشرح', 'Choose explanation provider'), style: { display: 'flex', gap: '0', margin: '8px 12px 0', border: '2px solid var(--border,#ccc)', borderRadius: '999px', overflow: 'hidden', flex: 'none' } });
  const paintProv = () => {
    const cur = creds('file-chat').provider;
    provSeg.textContent = '';
    [['muse', (ai.museName ? ai.museName() : 'Muse') + ' (Muse)'], ['gemini', 'Google Gemini']].forEach(([p, label]) => {
      provSeg.append(h('button', { type: 'button', 'data-prov': p, style: { flex: '1', border: '0', padding: '11px', font: 'inherit', fontWeight: '800', cursor: 'pointer', minHeight: '48px', background: cur === p ? 'linear-gradient(135deg,#6948CC,#0EA5A4)' : 'var(--surface2,#f3f4f6)', color: cur === p ? '#fff' : 'inherit' },
        onclick: () => { if (ai.setFeatureProvider) ai.setFeatureProvider('file-chat', p); else ai.setProvider(p); const b = head.querySelector('b'); if (b) b.textContent = provName(); paintProv(); paintKeyBar(); } }, label));
    });
  };
  paintProv();
  mRef = modal({ title: `${t('ai_ask_title')} — ${d.name}`, wide: true,
    body: h('div', { class: 'apex-chat-full apex-gem-clean' }, head, provSeg, keyBar, log, status, adv,
      h('div', { class: 'apex-chat-comp' }, q, sendBtn)),
    actions: [] });
}
// ---------- explain ONE page / slide from inside the reader (v53) ----------
// Sends only the text of that page (or the selected text + its page) to the chosen provider, and only after the person opens this dialog.
// Nothing is saved unless the person presses "Save as note" on an answer.
const EXPLAIN_FOCUS = '\n\nFOCUS RULES FOR THIS REQUEST: the excerpt is ONE page or slide only. Explain only what is on it. It is extracted TEXT, so you cannot see pictures, diagrams, charts or formatting; if the text is short, fragmentary or clearly refers to a figure, say so plainly and explain only what the text supports instead of guessing what the picture shows. Keep what comes from the page clearly separate from what comes from general knowledge, and label the general-knowledge part. Never present a medical fact as certain unless it is on the page or is standard textbook knowledge.';
// v4.24: explaining a range of pages: the text is cut into parts with the same splitter as the PPT (one part per key), each part is explained in parallel, answers are joined in part order.
const EXPLAIN_RANGE_FOCUS = '\n\nFOCUS RULES FOR THIS REQUEST: the excerpt is one PART of a range of consecutive pages or slides. Each page or slide starts with its marker like [صفحة N] or [شريحة N]. Explain every page in this part, in order, with a short heading showing its number. Use only what is on those pages; the text is extracted, so pictures and diagrams are not visible. Label general knowledge separately. Do not talk about pages that are not in this part.';
// v4.16: small texts (one page too) are cut into ~1200-character parts, each explained by its own request; big texts use the PPT splitter
const isPageMark = (x) => /^\[(?:صفحة|شريحة) \d+\]$/.test(String(x).trim());
function splitTextForParts(text, size = 1200) {
  const out = []; let cur = '';
  for (const b of String(text).split(/\n+/).filter((x) => x.trim())) {
    if (cur && !isPageMark(cur) && (isPageMark(b) || (cur + '\n' + b).length > size)) { out.push(cur); cur = b; } else cur = cur ? cur + '\n' + b : b; // a page marker starts a part and stays with its text
    while (cur.length > size * 1.5) { let cut = cur.lastIndexOf(' ', size); if (cut < size / 2) cut = size; out.push(cur.slice(0, cut)); cur = cur.slice(cut).trim(); }
  }
  if (cur) out.push(cur);
  return out.length ? out : [String(text)];
}
// v4.18: every request covers 5 pages (by the [صفحة N] / [شريحة N] markers); text without markers uses the size splitter
function explainParts(ctx, c) {
  // v4.21: speed first. With several Gemini keys the text is cut into as many parts as there are keys (never more parts than pages, never
  // parts smaller than ~1200 characters), so every key works at the same time. One key: 5 pages per request as before.
  const keyN = c.provider === 'gemini' ? Math.max(1, ai.splitKeys(c.apiKey).length) : 1;
  const marks = [...String(ctx).matchAll(/\[(?:صفحة|شريحة) \d+\]/g)];
  if (marks.length) {
    const units = marks.length; const len = String(ctx).length;
    let want = Math.ceil(units / 5);
    if (keyN > 1) want = Math.max(want, Math.min(keyN, units, Math.max(1, Math.floor(len / 1200))));
    want = Math.max(1, Math.min(want, units));
    const groups = []; let at = 0;
    for (let g = 0; g < want; g++) { // balanced: the first (units % want) parts take one more page
      const take = Math.floor(units / want) + (g < units % want ? 1 : 0);
      const start = at === 0 ? 0 : marks[at].index; const end = at + take < units ? marks[at + take].index : ctx.length;
      groups.push(ctx.slice(start, end).trim()); at += take;
    }
    return groups.flatMap((g) => (g.length > 12000 ? splitTextForParts(g, 12000) : [g]));
  }
  if (keyN === 1 && ctx.length > 6000) return ai.slideParts(ctx, c.provider, false, 'auto', c.apiKey);
  return splitTextForParts(ctx, Math.max(1200, Math.ceil(ctx.length / keyN)));
}
// v4.19: no greeting or introduction in any part; each part explains only its own pages, knowing the document topic
let explainTopic = '';
// v4.21: remove an opening line the model adds before the real content (topic sentence ending with ':', or '---')
function cleanPart(t) {
  let lines = String(t || '').replace(/\r/g, '').split('\n');
  const isSep = (x) => /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(x);
  const isIntro = (x) => { const y = x.trim(); return y.length > 0 && y.length < 240 && /[:：]\s*\**$/.test(y) && !/^(?:\d+[.)]|[-*•#>]|\[|\*\*|\|)/.test(y); };
  const isMarkOnly = (x) => /^[\s\[\]\d,،و–-]*(?:(?:صفحة|شريحة|page|slide)[\s\[\]\d,،و–-]*)+$/i.test(x.replace(/[*#]/g, ''));
  for (let guard = 0; guard < 4; guard++) {
    while (lines.length && (!lines[0].trim() || isSep(lines[0]))) lines.shift();
    let k = lines.findIndex((x) => x.trim());
    if (k < 0) break;
    if (isMarkOnly(lines[k])) { const k2 = lines.findIndex((x, n) => n > k && x.trim() && !isSep(x)); if (k2 < 0) break; k = k2; } // a line that only lists page numbers stays; look at the line after it
    if (isIntro(lines[k]) && !isMarkOnly(lines[k])) { lines.splice(k, 1); continue; }
    break;
  }
  while (lines.length && (!lines[lines.length - 1].trim() || isSep(lines[lines.length - 1]))) lines.pop();
  return lines.join('\n').trim();
}
function partRules() {
  return `\n\nRULES: Start directly with the content. No greeting, no welcome, no "dear student", no introduction, no closing remarks, no repeated headings for the topic. Do not summarize the whole document${explainTopic ? ' (the document is: "' + explainTopic + '"; use this only to understand the terms)' : ''}. Explain only what is on the pages of this part.`;
}
async function explainRange(ctx, question, c, signal, sys = ai.CHAT_SYSTEM, focus = EXPLAIN_RANGE_FOCUS, onProgress = null, onPartial = null) {
  const parts = explainParts(ctx, c);
  const n = parts.length;
  const keyN = c.provider === 'gemini' ? ai.splitKeys(c.apiKey).length : 1;
  const conc = Math.max(1, Math.min(n, keyN > 1 ? keyN : 3)); // v4.21: every key works at once (no cap of 10); one key: 3 in flight, the per-key spacing (rlReserve) keeps them within the limit
  const out = new Array(n); const failed = []; let next = 0; let done = 0;
  // v4.21: same recovery as the slide generator. A cut reply is never stitched: what is complete is kept and only the part of the source
  // it does not cover is asked again (or the source is split in two). A failed request is retried once, after a wait.
  const MK = /\[(?:صفحة|شريحة) (\d+)\]/g;
  const midLine = (t) => { const m = Math.floor(t.length / 2), lo = Math.floor(t.length * 0.3), hi = Math.floor(t.length * 0.7); let k = t.lastIndexOf('\n', m); if (k >= lo) return k + 1; k = t.indexOf('\n', m); if (k > 0 && k <= hi) return k + 1; k = t.lastIndexOf(' ', m); return k >= lo ? k + 1 : m; };
  const splitSrc = (src) => { const ms = [...src.matchAll(MK)]; if (ms.length >= 2) { const k = ms[Math.floor(ms.length / 2)].index; return [src.slice(0, k).trim(), src.slice(k).trim()]; } const k = midLine(src); return [src.slice(0, k).trim(), src.slice(k).trim()]; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function piece(src, i, depth, wi) {
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const txt = await ai.callModel({ ...c, system: sys + focus.replace('{i}', String(i + 1)).replace('{n}', String(n)) + (focus.includes('{i}') ? '' : `\nThis is part ${i + 1} of ${n}.`) + partRules(), maxTokens: 8000, signal, cont: 'split', keyIndex: c.provider === 'gemini' ? (wi != null ? wi : i) : undefined, prompt: ai.buildChatPrompt(src, String(question) + partRules(), [], Math.max(ai.budgetFor(c.provider), src.length)) });
        return cleanPart(String(txt || ''));
      } catch (e) {
        if (e && (e.name === 'AbortError' || ['auth', 'nokey', 'model'].includes(e.code))) throw e;
        lastErr = e;
        if (e && e.code === 'cut' && src.length > 600 && depth < 6) {
          // keep the pages the model finished; ask again from the last page it started
          const partial = String(e.partial || ''); const srcNums = [...src.matchAll(MK)].map((m) => Number(m[1]));
          const lines = partial.split('\n'); let keepTo = -1; let lastNum = null;
          for (let k = lines.length - 1; k >= 0; k--) { const m = lines[k].match(/(?:صفحة|شريحة|page|slide)\D{0,6}(\d+)/i); if (m && srcNums.includes(Number(m[1])) && Number(m[1]) !== srcNums[0]) { keepTo = k; lastNum = Number(m[1]); break; } }
          if (keepTo > 0) {
            const idx = src.search(new RegExp('\\[(?:صفحة|شريحة) ' + lastNum + '\\]'));
            if (idx > 0) { const kept = cleanPart(lines.slice(0, keepTo).join('\n')); const more = await piece(src.slice(idx).trim(), i, depth + 1, wi); return [kept, more].filter(Boolean).join('\n\n'); }
          }
          const [a, b] = splitSrc(src); if (a && b) { const x = await piece(a, i, depth + 1, wi); const y = await piece(b, i, depth + 1, wi); return [x, y].filter(Boolean).join('\n\n'); }
        }
        if (attempt === 0) await wait(6000);
      }
    }
    if (lastErr) console.warn('explain part failed', lastErr);
    return null;
  }
  const ready = new Array(n).fill(false);
  // the answer is shown in part order as soon as the parts from the start are finished (not in finishing order)
  const showPrefix = () => { if (!onPartial) return; let k = 0; const got = []; while (k < n && ready[k]) { if (out[k]) got.push(out[k]); k++; } if (got.length) onPartial(got.join('\n\n'), k, n); };
  const worker = async (wi) => {
    while (next < n) {
      const i = next++;
      out[i] = await piece(parts[i], i, 0, wi);
      if (!out[i]) failed.push(i + 1);
      ready[i] = true; done++; if (onProgress) onProgress(done, n); showPrefix();
    }
  };
  await Promise.all(Array.from({ length: conc }, (_, wi) => worker(wi)));
  const good = out.filter(Boolean);
  if (!good.length) throw new ai.AiError('parse', 'empty reply');
  return good.join('\n\n') + (failed.length ? `\n\n(تعذّر شرح الجزء ${failed.join('، ')}، أعد المحاولة)` : '');
}
async function aiExplainPage(d, page, { selection = '', onSave } = {}) {
  if (!d || (d.kind !== 'pdf' && d.kind !== 'pptx')) { toast('شرح الصفحة متاح لملفات PDF وPPTX فقط.', 'err'); return; }
  if (ai.ensureChatStyles) ai.ensureChatStyles();
  if (!guard()) return;
  page = Math.max(1, Math.round(Number(page)) || 1);
  const ar = (document.documentElement.lang || 'ar') !== 'en'; const m = (a, e) => (ar ? a : e);
  const unit = d.kind === 'pptx' ? m('الشريحة', 'slide') : m('الصفحة', 'page');
  const sel = String(selection || '').replace(/\s+/g, ' ').trim().slice(0, 1200);
  const pFrom = h('input', { type: 'number', min: 1, value: page, style: { width: '90px' } });
  const pTo = h('input', { type: 'number', min: 1, value: page, style: { width: '90px' } });
  const rng = () => { const a = Math.max(1, Math.round(Number(pFrom.value)) || page); const b = Math.max(a, Math.round(Number(pTo.value)) || a); return [a, b]; };
  const rl = () => { const [a, b] = rng(); return a === b ? String(a) : `${a}–${b}`; };
  const rangeRow = h('div', { class: 'field' }, h('label', null, m('الصفحات', 'Pages')), h('div', { class: 'row gap-s' }, pFrom, h('span', { class: 'muted' }, '–'), pTo));
  const Q = {
    explain: () => (sel
      ? m(`اشرح لي هذا الجزء المحدد من ${unit} رقم ${rl()} بلغة مبسطة، وبيّن علاقته بباقي ${unit}:\n"${sel}"`, `Explain this selected part of ${unit} ${rl()} in simple words, and how it relates to the rest of the ${unit}:\n"${sel}"`)
      : m(`اشرح لي ${unit} رقم ${rl()} خطوة بخطوة بلغة مبسطة، وعرّف المصطلحات الصعبة، وإذا كان فيها جدول فأعد بناءه كجدول ثم اشرحه صفاً صفاً وقارن بين الأعمدة، واختم بأهم نقطة للحفظ.`, `If there is a table, rebuild it as a table and explain it row by row. Explain ${unit} ${rl()} step by step in simple words, define the hard terms, and end with the single most important point to memorise.`)),
    simpler: () => m(`بسّط الشرح أكثر كأنك تشرح لطالب في أول سنة، مع تشبيه أو مثال قصير.`, `Simplify the explanation further, as if teaching a first-year student, with one short analogy or example.`),
    points: () => m(`لخّص أهم النقاط التي يجب حفظها من ${unit} رقم ${rl()} في نقاط قصيرة جداً.`, `Summarise the key points to memorise from ${unit} ${rl()} as very short bullet points.`),
    terms: () => m(`استخرج المصطلحات المهمة في ${unit} رقم ${rl()} واشرح كل مصطلح في سطر واحد.`, `List the important terms on ${unit} ${rl()} and explain each in one line.`),
  };
  const log = h('div', { class: 'apex-chat-log', 'aria-live': 'polite' });
  const q = h('textarea', { rows: 1, style: { direction: 'auto' } });
  const status = h('div', { class: 'small muted', role: 'status', style: { flex: 'none', minHeight: '1.2em' } });
  const keyBar = h('div', { class: 'apex-keybar', role: 'status' });
  const paintKeyBar = () => { const ks = ai.keyStatus ? ai.keyStatus() : null; const bad = !!(ks && (ks.state === 'nokey' || ks.state === 'dead')); keyBar.className = 'apex-keybar' + (bad ? ' bad' : ''); keyBar.hidden = !bad; keyBar.textContent = ks ? ks.label : ''; if (bad) keyBar.append(' ', h('button', { class: 'btn sm', type: 'button', onclick: () => { if (window.APEX_AI_SETTINGS) window.APEX_AI_SETTINGS(); } }, m('إعدادات المفتاح', 'Key settings'))); };
  paintKeyBar();
  const history = []; let pageCtx = null; let busy = false; let closed = false; let ctl = null;
  const bubble = (role, msg) => { const el = h('div', { class: 'apex-bub ' + (role === 'user' ? 'u' : 'a') }); el.append(h('div', { html: fmt(msg) })); if (role === 'user') el.append(h('div', { class: 'st', role: 'status' })); log.append(el); if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight; return el; };
  const setBusy = (v) => { if (closed) return; sendBtn.disabled = v; adv.querySelectorAll('.axd-gem-act').forEach((b) => { b.disabled = v; }); };
  let ctxKey = '';
  async function loadCtx() {
    const [a, b] = rng(); const key = a + '-' + b;
    if (pageCtx !== null && ctxKey === key) return pageCtx;
    pageCtx = String((await rangeText(d, a, b)) || ''); ctxKey = key;
    return pageCtx;
  }
  function addSave(el, ans, label) {
    if (typeof onSave !== 'function') return;
    const sb = h('button', { class: 'btn ghost sm', type: 'button', style: { marginTop: '8px' } }, m('احفظ كملاحظة', 'Save as note'));
    sb.onclick = async () => {
      sb.disabled = true;
      try { const ok = await onSave({ text: ans, q: label, sel }); if (ok === false) sb.disabled = false; else sb.textContent = m('تم الحفظ ✓', 'Saved ✓'); }
      catch (e) { console.error(e); sb.disabled = false; }
    };
    el.append(h('div', null, sb));
  }
  async function send(question, label) {
    question = String(question || '').trim();
    if (closed || !guard()) return;
    if (busy) { status.textContent = m('جارٍ إرسال طلبك السابق — انتظر رده أولًا.', 'Your previous request is still sending.'); return; }
    if (!question) { status.textContent = m('اكتب سؤالك أولًا في خانة الكتابة أسفل الشاشة.', 'Type your question in the box below.'); return; }
    const c = creds('explain'); if (needKey(c)) { paintKeyBar(); status.textContent = t('ai_need_key'); return; }
    busy = true; setBusy(true); status.textContent = t('ai_working'); let wait = null;
    const ub = bubble('user', label || question); const st = ub.querySelector('.st');
    st.textContent = m('⏳ جارٍ الإرسال…', '⏳ Sending…');
    const fail = (msg) => { st.textContent = '✖ ' + msg; ub.append(h('button', { class: 'btn sm secondary', type: 'button', style: { marginTop: '6px' }, onclick: () => { ub.remove(); send(question, label); } }, m('إعادة الإرسال', 'Retry'))); };
    try {
      const ctx = await loadCtx();
      if (!ctx.replace(/\[(?:صفحة|شريحة)\s*\d+\]/g, '').trim()) throw new ai.AiError('notext', 'no text on this page');
      if (closed) return;
      const [pa, pb] = rng();
      const arE = (document.documentElement.lang || 'ar') !== 'en';
      let nPartsE = 1;
      if (c.provider === 'gemini' && ai.splitKeys(c.apiKey).length > 1) nPartsE = explainParts(ctx, c).length;
      if (nPartsE > 1) {
        const planE = arE ? `سيُقسَّم النطاق إلى ${nPartsE} أجزاء، ينفَّذ كل جزء بمفتاح مختلف بالتوازي، ثم تُجمع الإجابات بنفس ترتيب الأجزاء. متابعة؟` : `The range will be split into ${nPartsE} parts; each part runs on its own key in parallel, then the answers are joined in the same order. Continue?`;
        if (!window.confirm(planE)) { status.textContent = ''; fail(m('أُلغي قبل الإرسال — طلبك محفوظ هنا.', 'Cancelled before sending — kept here.')); return; }
      }
      wait = bubble('ai', '…');
      ctl = new AbortController();
      const [ra, rb] = rng();
      explainTopic = d.name;
      const raw = explainParts(ctx, c).length <= 1
        ? await ai.callModel({ ...c, system: ai.CHAT_SYSTEM + EXPLAIN_FOCUS + partRules(), maxTokens: 8000, signal: ctl.signal, cont: true, prompt: ai.buildChatPrompt(ctx, question, history, Math.max(ai.budgetFor(c.provider), ctx.length)) })
        : await explainRange(ctx, question, c, ctl.signal, undefined, undefined, (done, n) => { status.textContent = arE ? `انتهى ${done} من ${n} أجزاء (ثم تُجمع بالترتيب)` : `${done} of ${n} parts done (then joined in order)`; }, (txt) => { if (wait && !closed) { wait.firstChild.innerHTML = fmt(txt + '\n\n…'); if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight; } });
      if (closed) return;
      const ans = String(raw || '').trim(); if (!ans) throw new ai.AiError('parse', 'empty reply');
      wait.firstChild.innerHTML = fmt(ans); addSave(wait, ans, label || question.slice(0, 120));
      history.push({ role: 'user', text: question }, { role: 'ai', text: ans }); status.textContent = ''; if (log.scrollHeight - log.scrollTop - log.clientHeight < 240) log.scrollTop = log.scrollHeight;
      st.textContent = m('✓ أُرسل ووصل الرد', '✓ Sent — reply received'); paintKeyBar();
    } catch (e) {
      if (closed || e?.name === 'AbortError') return;
      if (wait) wait.remove(); console.error(e);
      fail(m('فشل الإرسال — طلبك محفوظ هنا ولم يضِع.', 'Sending failed — kept here.')); paintKeyBar();
      status.textContent = e?.code === 'notext' ? m('لا يوجد نص قابل للقراءة في هذه الصفحة. إن كانت صفحة ممسوحة ضوئياً فشغّل OCR من شريط القارئ ثم أعد المحاولة.', 'No readable text on this page. If it is a scanned page, run OCR from the reader bar and try again.') : errMsg(e);
    } finally { busy = false; ctl = null; setBusy(false); }
  }
  const sendBtn = h('button', { class: 'btn apex-gem-send', type: 'button', 'aria-label': t('ai_ask_send'), title: t('ai_ask_send'), html: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21.8 12 3.4 3.6l-.01 6.53L14 12 3.39 13.87z"/></svg>' });
  const askCustom = () => { const v = q.value.trim(); if (!v) { status.textContent = m('اكتب سؤالك أولًا في خانة الكتابة أسفل الشاشة، ثم اضغط «إرسال».', 'Type your question first, then tap Send.'); q.focus(); return; } q.value = ''; q.style.height = ''; send(v, v); };
  q.addEventListener('input', () => { q.style.height = 'auto'; q.style.height = Math.min(120, q.scrollHeight) + 'px'; if (!adv.hidden) { adv.hidden = true; adv.open = false; } }); // v5.405 typing closes chat settings
  sendBtn.onclick = askCustom;
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); askCustom(); } });
  /* v5.330: no top buttons; explain actions live behind the gear */
  const chipDefs = [['explain', m('اشرح', 'Explain')], ['simpler', m('بسّط أكثر', 'Simpler')], ['points', m('أهم نقاط الحفظ', 'Key points')], ['terms', m('المصطلحات', 'Terms')]];
  const acts = h('div', { class: 'row wrap gap-s mb' }, chipDefs.map(([k, lbl]) => h('button', { class: 'btn small ghost axd-gem-act', type: 'button', onclick: () => { adv.hidden = true; send(Q[k](), lbl); } }, lbl)));
  const warn = h('div', { class: 'banner err mb small' }, m('الذكاء الاصطناعي قد يخطئ، راجع الشرح مع المحاضرة قبل الاعتماد عليه. الشرح يعتمد على نص الصفحة فقط ولا يرى الصور والرسوم، ولا يُحفظ شيء إلا إذا ضغطت «احفظ كملاحظة».', 'AI can be wrong: check the explanation against your lecture. It uses the page text only and cannot see images or diagrams. Nothing is saved unless you press “Save as note”.'));
  const adv = h('details', { class: 'apex-adv axd-gem-adv apex-chat-settings-panel', hidden: true }, h('summary', null, m('إعدادات الدردشة: الشرح، المزوّد والمفتاح ونطاق الصفحات', 'Chat settings: explain, provider, key, page range')), acts, warn, aiKeyBox2(ai, false, { feature: 'explain' }), rangeRow);
  let mRef = null;
  const head = gemHead('Gemini', `${m('شرح', 'Explain')} ${unit} ${rl()} — ${d.name}`, () => { if (mRef) mRef.close(); },
    () => { adv.hidden = !adv.hidden; adv.open = !adv.hidden; });
  mRef = modal({ title: `${m('شرح', 'Explain')} ${unit} ${rl()} — ${d.name}`, wide: true,
    body: h('div', { class: 'apex-chat-full apex-gem-clean' }, head, keyBar, log, status, adv, h('div', { class: 'apex-chat-comp' }, q, sendBtn)),
    actions: [],
    onClose: () => { closed = true; try { ctl?.abort(); } catch (e) { /* ignore */ } } });
  // one tap = one explanation: start straight away only with a usable key
  const ks0 = ai.keyStatus ? ai.keyStatus() : null;
  if (!needKey(creds('explain')) && !(ks0 && ks0.state === 'dead')) send(Q.explain(), m('اشرح', 'Explain'));
  else status.textContent = m('لن أرسل تلقائيًا: المفتاح غير صالح أو غير محفوظ. أصلحه من ⚙ إعدادات الدردشة ثم اضغط «اشرح».', 'Not auto-sending: the key is missing/dead. Fix it from chat settings, then tap Explain.');
}

// ---------- generate cards / questions ----------
async function aiGenerate({ kind, doc = null, deckId = null, onDone } = {}) {
  if (!guard()) return;
  const [allDocs, decks, subjects] = await Promise.all([db.getAll('documents'), db.getAll('decks'), db.getAll('subjects')]);
  const docs = allDocs.filter((x) => KINDS.includes(x.kind));
  const docSel = h('select', null, h('option', { value: '' }, t('ai_paste_instead')), apexSrcOptions(docs, doc && doc.id));
  const paste = h('textarea', { rows: 3, placeholder: t('ai_paste_ph') });
  const count = h('input', { type: 'number', min: 3, max: 60, value: kind === 'cards' ? 15 : 10 });
  const deckSel = h('select', null, h('option', { value: '' }, t('ai_new_deck')), decks.map((x) => h('option', { value: x.id, selected: x.id === deckId }, x.name)));
  const subjSel = h('select', null, h('option', { value: '' }, t('none')), subjects.map((x) => h('option', { value: x.id, selected: !!doc && x.id === doc.subjectId }, x.name)));
  const diff = h('select', null, ['mixed', 'easy', 'medium', 'hard'].map((x) => h('option', { value: x }, x === 'mixed' ? t('ai_mixed') : t('diff_' + x))));
  const typeBoxes = ['mcq', 'tf', 'short', 'blank'].map((k) => { const cb = h('input', { type: 'checkbox', checked: true, value: k }); return { k, cb, el: h('label', { class: 'row gap-s' }, cb, h('span', null, t('qt_' + k))) }; });
  const pFrom = h('input', { type: 'number', min: 1, placeholder: t('ai_page_from') });
  const pTo = h('input', { type: 'number', min: 1, placeholder: t('ai_page_to') });
  const rangeBox = h('div', { class: 'field', hidden: true }, h('label', null, t('ai_pages')), h('div', { class: 'row gap-s' }, pFrom, h('span', { class: 'muted' }, '–'), pTo));
  const updRange = () => { const d = docs.find((x) => x.id === docSel.value); rangeBox.hidden = !(d && (d.kind === 'pdf' || d.kind === 'pptx')); };
  docSel.addEventListener('change', updRange); updRange();
  const instr = h('textarea', { rows: 2, maxlength: 500, placeholder: t('ai_instr_ph'), style: { direction: 'auto' } });
  const out = h('div', { class: 'mt' }); const status = h('div', { class: 'small muted mt-s' });
  const genBtn = h('button', { class: 'btn', type: 'button', onclick: run, html: icon('ai') + `<span>${t('ai_generate')}</span>` });
  const form = h('div', null, aiKeyBox2(ai, true, { feature: 'generate' }), h('div', { class: 'field' }, h('label', null, t('ai_source')), docSel), rangeBox, h('div', { class: 'field' }, paste), h('div', { class: 'field' }, h('label', null, t('ai_instructions')), instr),
    kind === 'cards'
      ? h('div', { class: 'grid cols-2' }, h('div', { class: 'field' }, h('label', null, t('ai_count')), count), h('div', { class: 'field' }, h('label', null, t('ai_target_deck')), deckSel))
      : h('div', null, h('div', { class: 'grid cols-3' }, h('div', { class: 'field' }, h('label', null, t('ai_count')), count), h('div', { class: 'field' }, h('label', null, t('difficulty')), diff), h('div', { class: 'field' }, h('label', null, t('subject')), subjSel)), h('div', { class: 'row wrap gap mb' }, typeBoxes.map((x) => x.el))),
    h('div', { class: 'row mt' }, genBtn), status, out);
  const m = modal({ title: t(kind === 'cards' ? 'ai_gen_cards_btn' : 'ai_gen_q_btn'), wide: true, body: form, actions: [{ label: t('close'), kind: 'ghost' }] });

  async function run() {
    if (!guard()) return; out.textContent = ''; const c = creds('generate');
    // v5.205: cards fall back to local extraction without a key; questions explain clearly.
    if (needKey(c) && kind !== 'cards') { status.textContent = t('ai_need_key') + ' ' + ((document.documentElement.lang || 'ar') !== 'en' ? 'أدخله في صندوق المزوّد أعلاه ثم اضغط «اختبار الاتصال بجيمني».' : 'Enter it in the provider box above, then tap Test Gemini connection.'); return; }
    genBtn.disabled = true; status.textContent = t('ai_working');
    try {
      let text; let src = null;
      if (paste.value.trim().length > 50) text = paste.value;
      else {
        src = docs.find((x) => x.id === docSel.value); if (!src) throw new ai.AiError('nosrc', 'no source');
        const from = Number(pFrom.value) || 0, to = Number(pTo.value) || 0;
        if (!rangeBox.hidden && (from || to)) {
          const lo = Math.max(1, from || 1), hi = to || Infinity;
          if (hi < lo) { status.textContent = t('ai_bad_range'); return; }
          status.textContent = t('ai_working');
          text = await rangeText(src, lo, hi);
          if (!text || !text.trim()) throw new ai.AiError('notext', 'no text in range');
        } else text = await docText(src, status);
      }
      const instructions = instr.value.trim().slice(0, 500);
      const n = Math.max(3, Math.min(60, Number(count.value) || 10)); const types = typeBoxes.filter((x) => x.cb.checked).map((x) => x.k);
      if (kind === 'questions' && !types.length) { status.textContent = t('ai_pick_type'); return; }
      status.textContent = t('ai_working');
      const items = await ai.generateChunked({ kind, text, n, types, difficulty: diff.value, instructions, ...c, onProgress: (i, k) => { status.textContent = k > 1 ? t('ai_progress', { i, n: k }) : t('ai_working'); } });
      status.textContent = items.failedChunks && items.failedChunks.length && !items.local ? (document.documentElement.lang === 'ar' ? 'تعذّر توليد جزء من المصدر؛ النتائج المعروضة من الأجزاء الناجحة فقط. أعد المحاولة للباقي.' : 'Part of the source could not be generated; shown results are from successful parts only. Retry for the rest.') : items.local ? (document.documentElement.lang === 'ar' ? 'بطاقات محلية استخلاصية من المصدر (تعذّر الذكاء) — راجعها قبل الحفظ. ' + (items.localReason || '') : 'Local extractive cards from the source (AI failed) — review before saving. ' + (items.localReason || '')) : items.droppedInvalid ? (document.documentElement.lang === 'ar' ? `تم استبعاد ${items.droppedInvalid} سؤال غير صالح (بدون شرح أو بإجابة غير واضحة).` : `${items.droppedInvalid} invalid question(s) were excluded (missing explanation or unclear answer).`) : ''; preview(items, src);
    } catch (e) { console.error(e); status.textContent = errMsg(e); }
    finally { genBtn.disabled = false; }
  }
  const qLabel = (q) => (q.type === 'blank' ? q.text.replace(/\[\[([^\]|]+)[^\]]*\]\]/g, '[$1]') : q.text);
  function preview(items, src) {
    out.textContent = '';
    const boxes = items.map((it) => ({ it, cb: h('input', { type: 'checkbox', checked: true }) }));
    out.append(h('div', { class: 'small muted mb' }, t('ai_review_hint')), h('div', { style: { maxHeight: '40vh', overflowY: 'auto' } }, boxes.map(({ it, cb }) => h('label', { class: 'list-item', style: { alignItems: 'flex-start', gap: '10px' } }, cb,
      kind === 'cards'
        ? h('div', { class: 'grow', style: { direction: 'auto' } }, h('b', null, it.front), h('div', { class: 'small muted' }, it.back))
        : h('div', { class: 'grow' }, h('div', { class: 'small muted' }, `${t('qt_' + it.type)} · ${t('diff_' + it.difficulty)}`), h('div', { style: { direction: 'auto' } }, qLabel(it)),
          it.type === 'mcq' ? h('ol', { class: 'small muted', style: { margin: '4px 0 0', paddingInlineStart: '20px' } }, it.options.map((o, i) => h('li', { style: i === it.correct ? { fontWeight: 700 } : null }, o))) : null,
          it.type === 'tf' ? h('div', { class: 'small muted' }, it.correct ? t('true') : t('false')) : null, it.type === 'short' ? h('div', { class: 'small muted' }, it.answers.join(' | ')) : null)))),
      h('div', { class: 'row mt' }, h('button', { class: 'btn', type: 'button', onclick: () => save(boxes.filter((x) => x.cb.checked).map((x) => x.it), src), html: icon('check') + `<span>${t(kind === 'cards' ? 'ai_save_cards' : 'ai_save_questions')}</span>` })));
  }
  async function save(pick, src) {
    if (!pick.length) return;
    /* v10 destinations: deterministic fingerprint ids + existing
       check, so saving the same preview twice (or retrying after a
       mid-save failure) never duplicates and never resets SRS state;
       every item's real result is counted and partial is declared. */
    const norm = (x) => String(x == null ? '' : x).toLowerCase().replace(/<[^>]+>/g, ' ')
      .replace(/[ً-ْـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[?؟!.,:;()\[\]{}"'«»\-–—/\\|]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
    const hash = (t) => { let h1 = 5381, h2 = 52711; const str = String(t || '');
      for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i);
        h1 = (Math.imul(h1, 33) ^ c) | 0; h2 = (Math.imul(h2, 31) + c) | 0; }
      return str.length.toString(36) + '-' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36); };
    try {
      if (kind === 'cards') {
        let deck = deckSel.value ? decks.find((x) => x.id === deckSel.value) : null;
        if (!deck) { const name = (src && src.name) || (doc && doc.name) || t('ai_deck_default'); const all = await db.getAll('decks'); deck = all.find((x) => x.name === name && !x.parentId) || await db.create('decks', { id: 'deck-gen-' + hash(norm(name)), name, parentId: null }, 'deck'); }
        const now = Date.now();
        const existing = new Set((await db.getAll('cards')).map((c) => c.id));
        let saved = 0, already = 0, failed = 0;
        for (const cd of pick) {
          const id = 'card-gen-' + hash('cards|' + norm(deck.id) + '|' + norm(cd.front) + '|' + norm(cd.back));
          if (existing.has(id)) { already++; continue; }
          try {
            await db.create('cards', { id, deckId: deck.id, noteId: 'note-' + id, guid: id.slice(-12), ord: 0, type: 'basic', fields: { front: esc(cd.front), back: esc(cd.back) }, tags: ['ai-generated'], genFingerprint: id, ...newSchedule(now) }, 'card');
            existing.add(id); saved++;
          } catch (e) { failed++; }
        }
        const ar = (document.documentElement.lang || 'ar') !== 'en';
        if (!failed) {
          toast(t('ai_cards_made', { n: saved + already, d: deck.name })
            + (already ? (ar ? ` (${already} كانت موجودة أصلًا فلم تتكرر)` : ` (${already} already there, not duplicated)`) : ''), 'ok');
          m.close(); if (onDone) onDone(); else go('flashcards/deck/' + deck.id);
        } else {
          status.textContent = ar
            ? `⚠️ جزئي: حُفظ ${saved} بطاقة جديدة${already ? ' و' + already + ' موجودة أصلًا (بلا تكرار)' : ''} وفشل ${failed} من ${pick.length}. اضغط الحفظ مرة أخرى وسيُكمَل الفاشل فقط دون تكرار المحفوظ.`
            : `⚠️ Partial: ${saved} new cards saved${already ? ', ' + already + ' already there (no duplicates)' : ''}, ${failed} of ${pick.length} failed. Tap save again to complete only the failed ones.`;
          toast(status.textContent, 'err');
        }
      } else {
        const sid = subjSel.value || (src && src.subjectId) || null;
        let toSave = pick;
        const Q = window.ApexQuality;
        if (Q) {
          const v = Q.validateExamQuestions(pick.map((q) => ({ ...q, topic: q.topic || sid || 'general' })));
          toSave = v.accepted;
          if (v.rejected.length) toast((document.documentElement.lang === 'ar' ? `لم يُحفظ ${v.rejected.length} سؤال غير صالح: ` : `${v.rejected.length} invalid question(s) were not saved: `) + v.rejected[0].errors.map((e) => e.message).join('; '), 'err');
          if (!toSave.length) return;
        }
        const existing = new Set((await db.getAll('questions')).map((q) => q.id));
        let saved = 0, already = 0, failed = 0;
        for (const q of toSave) {
          const id = 'q-gen-' + hash('questions|' + norm(sid || '') + '|' + norm(q.text) + '|'
            + (Array.isArray(q.options) ? q.options.map(norm).join('|') : '') + '|'
            + norm(q.correct != null ? q.correct : (q.answer != null ? q.answer : '')));
          if (existing.has(id)) { already++; continue; }
          try {
            await db.create('questions', { ...q, id, ...(src?.id ? { sourceDocId: src.id } : {}), subjectId: sid, source: 'ai', genFingerprint: id }, 'q');
            existing.add(id); saved++;
          } catch (e) { failed++; }
        }
        const ar = (document.documentElement.lang || 'ar') !== 'en';
        if (!failed) {
          toast(t('ai_saved_questions', { n: saved + already })
            + (already ? (ar ? ` (${already} كانت موجودة أصلًا فلم تتكرر)` : ` (${already} already there, not duplicated)`) : ''), 'ok');
          m.close(); if (onDone) onDone(); else go('exams');
        } else {
          status.textContent = ar
            ? `⚠️ جزئي: حُفظ ${saved} سؤالًا جديدًا${already ? ' و' + already + ' موجودة أصلًا (بلا تكرار)' : ''} وفشل ${failed} من ${toSave.length}. اضغط الحفظ مرة أخرى وسيُكمَل الفاشل فقط دون تكرار المحفوظ.`
            : `⚠️ Partial: ${saved} new questions saved${already ? ', ' + already + ' already there (no duplicates)' : ''}, ${failed} of ${toSave.length} failed. Tap save again to complete only the failed ones.`;
          toast(status.textContent, 'err');
        }
      }
    } catch (e) { console.error(e); status.textContent = errMsg(e); }
  }
}

};

__d['js/services/ai-generate.js'] = function(exports){'use strict';
Object.defineProperty(exports,'fixSlidePages',{enumerable:true,get:()=>fixSlidePages});
Object.defineProperty(exports,'PROVIDERS',{enumerable:true,get:()=>PROVIDERS});
Object.defineProperty(exports,'MAX_SOURCE_CHARS',{enumerable:true,get:()=>MAX_SOURCE_CHARS});
Object.defineProperty(exports,'getProvider',{enumerable:true,get:()=>getProvider});
Object.defineProperty(exports,'providerLabel',{enumerable:true,get:()=>providerLabel});
Object.defineProperty(exports,'museName',{enumerable:true,get:()=>museName});
Object.defineProperty(exports,'getFeatureProvider',{enumerable:true,get:()=>getFeatureProvider});
Object.defineProperty(exports,'setFeatureProvider',{enumerable:true,get:()=>setFeatureProvider});
Object.defineProperty(exports,'featureCreds',{enumerable:true,get:()=>featureCreds});
Object.defineProperty(exports,'setProvider',{enumerable:true,get:()=>setProvider});
Object.defineProperty(exports,'getKey',{enumerable:true,get:()=>getKey});
Object.defineProperty(exports,'setKey',{enumerable:true,get:()=>setKey});
Object.defineProperty(exports,'clearKey',{enumerable:true,get:()=>clearKey});
Object.defineProperty(exports,'keyStorageState',{enumerable:true,get:()=>keyStorageState});
Object.defineProperty(exports,'keyStatus',{enumerable:true,get:()=>keyStatus});
Object.defineProperty(exports,'ensureChatStyles',{enumerable:true,get:()=>ensureChatStyles});
Object.defineProperty(exports,'getModel',{enumerable:true,get:()=>getModel});
Object.defineProperty(exports,'setModel',{enumerable:true,get:()=>setModel});
Object.defineProperty(exports,'buildQuestionsPrompt',{enumerable:true,get:()=>buildQuestionsPrompt});
Object.defineProperty(exports,'buildCardsPrompt',{enumerable:true,get:()=>buildCardsPrompt});
Object.defineProperty(exports,'extractJson',{enumerable:true,get:()=>extractJson});
Object.defineProperty(exports,'normalizeQuestion',{enumerable:true,get:()=>normalizeQuestion});
Object.defineProperty(exports,'parseQuestions',{enumerable:true,get:()=>parseQuestions});
Object.defineProperty(exports,'parseCards',{enumerable:true,get:()=>parseCards});
Object.defineProperty(exports,'AiError',{enumerable:true,get:()=>AiError});
Object.defineProperty(exports,'callClaude',{enumerable:true,get:()=>callClaude});
Object.defineProperty(exports,'callGemini',{enumerable:true,get:()=>callGemini});
Object.defineProperty(exports,'callModel',{enumerable:true,get:()=>callModel});
Object.defineProperty(exports,'zolaiValidate',{enumerable:true,get:()=>zolaiValidate});
Object.defineProperty(exports,'zolaiSystem',{enumerable:true,get:()=>zolaiSystem});
Object.defineProperty(exports,'listPuterModels',{enumerable:true,get:()=>listPuterModels});
Object.defineProperty(exports,'generateChunked',{enumerable:true,get:()=>generateChunked});
Object.defineProperty(exports,'generateSlides',{enumerable:true,get:()=>generateSlides});
Object.defineProperty(exports,'slideParts',{enumerable:true,get:()=>slideParts});
Object.defineProperty(exports,'splitKeys',{enumerable:true,get:()=>splitKeys});
Object.defineProperty(exports,'planSlideRequests',{enumerable:true,get:()=>planSlideRequests});
Object.defineProperty(exports,'imageCap',{enumerable:true,get:()=>imageCap});
Object.defineProperty(exports,'normalizeSlides',{enumerable:true,get:()=>normalizeSlides});
Object.defineProperty(exports,'isVerbatimRequest',{enumerable:true,get:()=>isVerbatimRequest});
Object.defineProperty(exports,'resolveSlideStyle',{enumerable:true,get:()=>resolveSlideStyle});
Object.defineProperty(exports,'wantsStyle',{enumerable:true,get:()=>wantsStyle});
Object.defineProperty(exports,'findMissing',{enumerable:true,get:()=>findMissing});
Object.defineProperty(exports,'CHAT_SYSTEM',{enumerable:true,get:()=>CHAT_SYSTEM});
Object.defineProperty(exports,'PROF_MODES',{enumerable:true,get:()=>PROF_MODES});
Object.defineProperty(exports,'PROF_STYLES',{enumerable:true,get:()=>PROF_STYLES});
Object.defineProperty(exports,'buildProfessorSystem',{enumerable:true,get:()=>buildProfessorSystem});
Object.defineProperty(exports,'memorySummary',{enumerable:true,get:()=>memorySummary});
Object.defineProperty(exports,'isLectureRequest',{enumerable:true,get:()=>isLectureRequest});
Object.defineProperty(exports,'pageRangeFrom',{enumerable:true,get:()=>pageRangeFrom});
Object.defineProperty(exports,'buildChatPrompt',{enumerable:true,get:()=>buildChatPrompt});
Object.defineProperty(exports,'budgetFor',{enumerable:true,get:()=>budgetFor});
Object.defineProperty(exports,'extractPdfText',{enumerable:true,get:()=>extractPdfText});
// AI question / flashcard generation through the Anthropic Messages API.
// Needs internet and the user's own API key (stored only in this browser's localStorage, never in backups).
// Everything else in the app stays offline. Parsing/validation here is pure and unit-tested.
const GEMINI_MODELS = window.ApexGeminiModels;
const PROVIDERS = {
  auto: { label: 'تلقائي — مجاني بدون مفتاح / Auto (free, no key)', noKey: true, keyHint: '', keyUrl: '', models: [{ id: 'auto', label: 'Auto (strongest free first)' }] },
  pollinations: { label: 'Pollinations (free, no key)', noKey: true, keyHint: '', keyUrl: '', models: [{ id: 'openai-fast', label: 'GPT-OSS 20B (openai-fast)' }, { id: 'openai', label: 'OpenAI' }, { id: 'mistral', label: 'Mistral' }] },
  keyless: { label: 'KeylessAI proxy (free, no key)', noKey: true, keyHint: '', keyUrl: '', models: [{ id: 'gpt-4o-mini', label: 'gpt-4o-mini' }, { id: 'gpt-4o', label: 'gpt-4o' }] },
  puter: { label: 'Puter (free, no key)', noKey: true, keyHint: '', keyUrl: 'puter.com', models: [
    { id: 'gpt-5-nano', label: 'GPT-5 nano' }, { id: 'gpt-4o-mini', label: 'GPT-4o mini' }, { id: 'deepseek-chat', label: 'DeepSeek Chat' }, { id: 'claude-sonnet-4-5', label: 'Claude Sonnet' }] },
  groq: { label: 'Groq (مفتاح مجاني / free key)', base: 'https://api.groq.com/openai/v1/chat/completions', keyHint: 'gsk_…', keyUrl: 'console.groq.com/keys', models: [{ id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B' }, { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B' }, { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B (fast)' }] },
  openrouter: { label: 'OpenRouter (نماذج مجانية :free)', base: 'https://openrouter.ai/api/v1/chat/completions', keyHint: 'sk-or-…', keyUrl: 'openrouter.ai/keys', models: [{ id: 'meta-llama/llama-3.3-70b-instruct:free', label: 'Llama 3.3 70B (free)' }, { id: 'openai/gpt-oss-120b:free', label: 'GPT-OSS 120B (free)' }] },
  cerebras: { label: 'Cerebras (مفتاح مجاني / free key)', base: 'https://api.cerebras.ai/v1/chat/completions', keyHint: 'csk-…', keyUrl: 'cloud.cerebras.ai', models: [{ id: 'gpt-oss-120b', label: 'GPT-OSS 120B' }, { id: 'llama3.1-8b', label: 'Llama 3.1 8B' }] },
  mistral: { label: 'Mistral (مفتاح مجاني / free key)', base: 'https://api.mistral.ai/v1/chat/completions', keyHint: '', keyUrl: 'console.mistral.ai', models: [{ id: 'mistral-small-latest', label: 'Mistral Small' }, { id: 'mistral-large-latest', label: 'Mistral Large' }] },
  muse: { label: 'Muse (زولاي عند فارس) — بدون مفتاح Gemini', noKey: true, muse: true, keyHint: '', keyUrl: '', models: [{ id: 'muse', label: 'Muse' }] },
  gemini: { label: 'Google Gemini', keyHint: 'AIza…', keyUrl: 'aistudio.google.com/apikey', models: window.ApexGeminiModels.text },
  anthropic: { label: 'Anthropic Claude', keyHint: 'sk-ant-…', keyUrl: 'console.anthropic.com', models: [
    { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5' }, { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5' }, { id: 'claude-opus-5-5', label: 'Claude Opus 5.5' }] }
};
const MAX_SOURCE_CHARS = 60000;
const ls = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* ignore */ } } };
const museName = () => { try { return (window.ApexMuseRelay && window.ApexMuseRelay.museName && window.ApexMuseRelay.museName()) || 'Muse'; } catch (e) { return 'Muse'; } };
const providerLabel = (k) => k === 'muse' ? museName() + ' (Muse) — بدون مفتاح Gemini' : (PROVIDERS[k] ? PROVIDERS[k].label : k);
const getProvider = () => { const p = ls.get('fariss_ai_provider2'); return (p === 'muse' || (PROVIDERS[p] && !PROVIDERS[p].noKey)) ? p : 'gemini'; };
// v5.331 Fariss: every AI feature lets him choose Gemini or his Muse; choice saved per feature, falling back to the global saved choice.
const FEATURE_PROVIDER_KEY = 'apex_feature_provider_v1';
const getFeatureProviders = () => { try { return JSON.parse(localStorage.getItem(FEATURE_PROVIDER_KEY) || '{}') || {}; } catch (e) { return {}; } };
const getFeatureProvider = (feature) => { const v = getFeatureProviders()[feature]; return (v === 'muse' || v === 'gemini') ? v : getProvider(); };
const setFeatureProvider = (feature, p) => { const v = getFeatureProviders(); if (p === 'muse' || p === 'gemini') v[feature] = p; try { localStorage.setItem(FEATURE_PROVIDER_KEY, JSON.stringify(v)); } catch (e) {} setProvider(p); return p; };
const featureCreds = (feature) => { const provider = getFeatureProvider(feature); return { provider, apiKey: provider === 'muse' ? '' : getKey(provider), model: getModel(provider) }; };
const setProvider = (p) => ls.set('fariss_ai_provider2', p);
const sessKey = (p, v) => { try { if (v === undefined) return sessionStorage.getItem('fariss_ai_skey_' + p) || ''; if (v) sessionStorage.setItem('fariss_ai_skey_' + p, v); else sessionStorage.removeItem('fariss_ai_skey_' + p); } catch (e) {} return ''; };
const getKey = (p = getProvider()) => p === 'gemini'
  ? (window.ApexKeyPolicy ? window.ApexKeyPolicy.getGeminiKey() : '')
  : (sessKey(p) || ls.get('fariss_ai_key_' + p) || (p === 'anthropic' ? ls.get('fariss_ai_key') : ''));
const setKey = (k, p = getProvider(), opts = {}) => {
  if ((k || '').trim()) clearKeyDead(p);
  if (p === 'gemini' && window.ApexKeyPolicy) return window.ApexKeyPolicy.setGeminiKey(k, opts.remember);
  const v = (k || '').trim();
  if (opts.remember === false) { sessKey(p, v); ls.set('fariss_ai_key_' + p, ''); if (p === 'anthropic') ls.set('fariss_ai_key', ''); return v ? 'session' : 'cleared'; }
  sessKey(p, ''); ls.set('fariss_ai_key_' + p, v); return v ? 'local' : 'cleared';
};
const clearKey = (p = getProvider()) => {
  if (p === 'gemini' && window.ApexKeyPolicy) window.ApexKeyPolicy.clearGeminiKey();
  sessKey(p, ''); ls.set('fariss_ai_key_' + p, ''); if (p === 'anthropic') ls.set('fariss_ai_key', '');
};
const keyStorageState = (p = getProvider()) => p === 'gemini' && window.ApexKeyPolicy
  ? window.ApexKeyPolicy.storageState() : (sessKey(p) ? 'session' : (getKey(p) ? 'local' : 'none'));
// Phase5: key health is shown BEFORE the tap, never discovered by a dead
// button. Only {provider, at} is stored — never the key itself. A key the
// provider rejected (401/dead) stays labelled dead until a NEW key is
// saved or a call/ping succeeds; Fariss's current Gemini key is dead (401).
const KEY_DEAD_LS = 'apex.ai.keyDead';
function markKeyDead(p) { try { localStorage.setItem(KEY_DEAD_LS, JSON.stringify({ p: p || getProvider(), at: Date.now() })); } catch (e) { /* ignore */ } }
function clearKeyDead(p) { try { const d = JSON.parse(localStorage.getItem(KEY_DEAD_LS) || 'null'); if (!p || !d || d.p === p) localStorage.removeItem(KEY_DEAD_LS); } catch (e) { /* ignore */ } }
// Phase5: one full-screen WhatsApp-like chat layout for every AI chat
// (ask-about-file, doctor chat, file AI menu): all the space, bubbles,
// composer pinned at the bottom where nothing can cover it, basics first
// and advanced folded. Injected once; scoped to .apex-chat-full only.
function ensureChatStyles() {
  if (typeof document === 'undefined' || document.getElementById('apex-chat-css')) return;
  const st = document.createElement('style'); st.id = 'apex-chat-css';
  st.textContent = [
    'body .modal-back:has(.apex-chat-full){padding:0}',
    'body .modal:has(.apex-chat-full){width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;border-radius:0;margin:0;padding:calc(10px + env(safe-area-inset-top)) 12px calc(8px + env(safe-area-inset-bottom));display:flex;flex-direction:column;overflow:hidden}',
    'body .modal:has(.apex-chat-full)>h2{flex:none;margin-bottom:8px;font-size:1.05rem}',
    'body .modal:has(.apex-chat-full) .actions{flex:none;margin-top:6px}',
    '.apex-chat-full{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px}',
    '.apex-chat-log{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:4px 2px;-webkit-overflow-scrolling:touch}',
    '.apex-chat-comp{flex:none;display:flex;gap:8px;align-items:flex-end;border-top:1px solid var(--border);padding-top:8px}',
    '.apex-chat-comp textarea{flex:1;min-width:0;border-radius:22px;max-height:120px;resize:none}',
    '.apex-bub{max-width:min(88%,560px);padding:10px 12px;border-radius:16px;line-height:1.7;direction:auto;overflow-wrap:break-word}',
    '.apex-bub.u{align-self:flex-end;background:rgba(105,72,204,.16);border-end-end-radius:4px}',
    '.apex-bub.a{align-self:flex-start;background:rgba(127,127,127,.12);border-end-start-radius:4px}',
    '.apex-bub .st{font-size:.75rem;opacity:.85;margin-top:4px}',
    '.apex-keybar{flex:none;font-size:.85rem;line-height:1.6;padding:8px 10px;border-radius:12px;border:1px solid var(--border)}',
    '.apex-keybar.bad{border-color:var(--err,#c0392b)}',
    '.apex-adv{flex:none;border:1px solid var(--border);border-radius:12px;padding:0 10px}',
    '.apex-adv>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:700}',
    '.apex-adv:not([open])>*:not(summary){display:none!important}',
    '.apex-savebar{flex:none;display:flex;gap:8px;align-items:center;flex-wrap:wrap}',
    '.apex-menu-item{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;text-align:start;min-height:56px;margin-bottom:8px}',
    '.apex-menu-item small{font-weight:400;opacity:.8;line-height:1.5}',
    'body .axc.apex-chat-full{height:calc(100dvh - 92px);min-height:0}',
    'body .axc .axc-m.u{align-self:flex-end;max-width:min(88%,560px)}',
    'body .axc .axc-m.a{align-self:flex-start;max-width:min(92%,680px)}',
    'body .axc .axc-comp{flex:none;padding-bottom:calc(8px + env(safe-area-inset-bottom))}',
    '.axc-m .st{font-size:.75rem;opacity:.85}',
    /* v5.346 Fariss: AI assistant content = fixed full screen, NO floating
       sheet, NO backdrop blur, NO external title, NO bottom close button.
       One slim internal header; keyboard resizes content (no lift/gap). */
    'body .modal-back:has(.apex-chat-full){background:var(--surface,#fff)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;padding:0!important;align-items:stretch!important;justify-items:stretch!important}',
    'body .modal:has(.apex-chat-full){width:100vw!important;max-width:100vw!important;height:100dvh!important;max-height:100dvh!important;border:0!important;border-radius:0!important;box-shadow:none!important;margin:0!important;padding:0!important;background:var(--surface,#fff)!important}',
    'body .modal:has(.apex-chat-full)>h2{display:none!important}',
    'body .modal:has(.apex-chat-full)>.actions{display:none!important}',
    '.apex-chat-full{gap:0!important;max-width:920px;width:100%;margin:0 auto;padding:0 14px calc(10px + env(safe-area-inset-bottom))}',
    '.apex-chat-full .axc-head,.apex-chat-full .apex-gem-head{flex:none;position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;min-height:54px;padding:calc(6px + env(safe-area-inset-top)) 2px 6px;background:var(--surface,#fff);border-bottom:1.5px solid var(--border,#ddd)}',
    '.apex-chat-full .apex-prov-seg{flex:none;display:flex;border:1.5px solid var(--border,#ccc);border-radius:999px;overflow:hidden;margin:10px 0 4px}',
    '.apex-chat-full .apex-keybar{margin-top:8px}',
    '.apex-chat-full .apex-chat-log,.apex-chat-full .axc-log{flex:1;min-height:0;overflow-y:auto;padding:12px 2px}',
    '.apex-chat-full .apex-chat-comp,.apex-chat-full .axc-comp{flex:none;position:sticky;bottom:0;background:var(--surface,#fff);border-top:1.5px solid var(--border,#ddd);padding:10px 0 2px;margin:0}',
    '.apex-chat-full .apex-menu-item{border-radius:16px;min-height:60px;padding:14px 16px}',
    '@media(min-width:1100px){.apex-chat-full{max-width:980px}}',
    '@media(max-width:560px){.apex-chat-full{padding-inline:10px}.apex-bub{max-width:92%}}',
    /* v5.347 assistant = Gemini-explain clean screen in page context */
    'body .axc.apex-gem-clean{height:calc(100dvh - 92px)!important;max-width:none;padding:0}',
    /* v5.348 Fariss: composer was not visible at all — the page assistant
       root was taller than the visible area, pushing the pill below the
       bottom nav. Pin the assistant as a true full screen (like the
       explanation modal) so header/log/composer always fit the viewport,
       composer flex-none at the very bottom, nothing can cover it. */
    'body .axc.apex-assistant-page{position:fixed!important;inset:0!important;z-index:9000;height:var(--axd-vvh,100dvh)!important;max-height:var(--axd-vvh,100dvh)!important;width:100dvw;max-width:none;margin:0;padding:0;overflow:hidden;background:var(--surface,#fff)}',
    'body .axc.apex-assistant-page .axc-log{flex:1 1 auto;min-height:0;overflow-y:auto}',
    'body .axc.apex-assistant-page .apex-chat-comp{flex:0 0 auto;position:relative;z-index:7;margin-top:auto}',
    'body .axc.apex-assistant-page .apex-chat-comp textarea{min-height:46px;display:block;visibility:visible;opacity:1}',
    /* v5.349 Fariss: «واجهة المساعد ما تكون طافية نهائيًا وسطر الكتابة فوق
       الشريط» — never a floating card (no radius/shadow/margin/backdrop),
       settings panel in normal flow (never absolute), and on phones the
       whole assistant ends ABOVE the bottom bar so the writing line is
       always visible above it; floaters hide while it is open. */
    'body .axc.apex-assistant-page{border-radius:0!important;box-shadow:none!important;border:0!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
    'body .axc.apex-assistant-page .axd-gem-adv{position:static!important;inset:auto!important;flex:0 1 auto;min-height:0;max-height:42dvh;overflow-y:auto;border-radius:0!important;box-shadow:none!important;border-inline:0!important;margin:0}',
    'body:has(.apex-assistant-page) #apex-ai-fab,body:has(.apex-assistant-page) #amr-fab,body:has(.apex-assistant-page) .fp-root,body:has(.apex-assistant-page) #apex233-btn{display:none!important}',
    '@media(max-width:900px){body .axc.apex-assistant-page{height:calc(var(--axd-vvh,100dvh) - var(--bottom-h,68px) - env(safe-area-inset-bottom))!important;max-height:calc(var(--axd-vvh,100dvh) - var(--bottom-h,68px) - env(safe-area-inset-bottom))!important}body .axc.apex-assistant-page .apex-chat-comp{padding-bottom:10px!important}}',
    '.axc.apex-gem-clean .axc-log{display:flex;flex-direction:column;gap:10px}',
    '.axc.apex-gem-clean .axc-src{display:flex;flex-direction:column;gap:8px;margin-top:8px}'
  ].join('\n');
  document.head.append(st);
}
function keyStatus(p = getProvider()) {
  const ar = (document.documentElement.lang || 'ar') !== 'en';
  const m = (a, e) => (ar ? a : e);
  const online = typeof navigator === 'undefined' || navigator.onLine !== false;
  if (!PROVIDERS[p] || PROVIDERS[p].noKey) return { state: 'nokey-needed', provider: p, online, label: m('هذا المزوّد لا يحتاج مفتاحًا', 'This provider needs no key') };
  if (!getKey(p)) return { state: 'nokey', provider: p, online, label: m('⚠ لا مفتاح محفوظ — أضف مفتاحك من الإعدادات (يبقى على جهازك فقط)', '⚠ No key saved — add yours in Settings (stays on your device)') };
  let dead = null; try { dead = JSON.parse(localStorage.getItem(KEY_DEAD_LS) || 'null'); } catch (e) { /* ignore */ }
  if (dead && dead.p === p) return { state: 'dead', provider: p, online, at: dead.at || 0, label: m('✖ المفتاح المحفوظ ميت: رفضه المزوّد (401/معطّل) فلن يعمل. أنشئ مفتاحًا جديدًا من Google AI Studio والصقه في الإعدادات ثم اضغط «اختبر المفتاح»', '✖ Saved key is dead: the provider rejected it (401/disabled). Create a fresh key, paste it in Settings, then tap “Test key”') };
  return { state: 'saved', provider: p, online, label: m('🔑 مفتاح محفوظ على جهازك', '🔑 Key saved on your device') + (online ? '' : m(' · ⚠ يبدو أنك غير متصل الآن', ' · ⚠ You appear offline')) };
}
const getModel = (p = getProvider()) => ls.get('fariss_ai_model_' + p) || PROVIDERS[p].models[0].id;
const setModel = (m, p = getProvider()) => ls.set('fariss_ai_model_' + p, (m || '').trim());
try {
  const savedGeminiModel = ls.get('fariss_ai_model_gemini');
  if (/hydrogen|gemini-2\.5-flash|gemini-3\.8-flash/i.test(savedGeminiModel) && /hydrogen|gemini-2\.5-flash/i.test(savedGeminiModel)) {
    ls.set('fariss_ai_model_gemini', window.ApexGeminiModels.fallbackText[0]);
  }
  localStorage.setItem('apex_gm_v49', '1');
} catch (e) { /* ignore */ }

const SYSTEM = 'You are a careful university teaching assistant. You write study material strictly from the source text the user provides. Never invent facts that are not supported by the source. Write in the same language as the source text unless the user asks otherwise. If the user gives explicit instructions, follow them literally and completely: they override these defaults. Output ONLY valid JSON, no commentary and no markdown fences.';


const ANTI_META_RULES = 'STRICT CONTENT RULES: Every question/card must test a scientific fact or concept stated in the SOURCE TEXT itself. FORBIDDEN meta questions about the document or lesson: lesson/lecture/file title or name, who the lecturer/teacher/author is, where it is taught (university/college/course), what is on page/slide N, page numbers, file name/format, or anything about the source as an object. If the source text has too little scientific content to make real questions, return an empty JSON array [] instead of inventing. Each item must be answerable from a specific fact in the source; never use outside knowledge.';
function isMetaItemText(t) {
  const x = String(t || '');
  return /(اسم|عنوان)\s*(الدرس|المحاضرة|المحاضره|الملف|الشيت|الكتاب|المادة|الماده)/.test(x)
    || /(المحاضر|المحاضِر|الدكتور|الأستاذ|الاستاذ|المؤلف|الكاتب)\s*(منو|من هو|اسمه|اسمها|مين)/.test(x)
    || /(منو|من هو|مين)\s*(المحاضر|الدكتور|الأستاذ|الاستاذ|المؤلف)/.test(x)
    || /(بدرس|يدرس|تُدرّس|تدرس|يدرّس)\s*(وين|أين|اين|في أي|في اي)/.test(x)
    || /(صفحة|صفحه|شريحة|سلايد)\s*\d+\s*(فيها|فيه|تحتوي|تتحدث|شنو|ماذا)/.test(x)
    || /(شنو|ماذا|ما)\s*(في|داخل)\s*(صفحة|صفحه|شريحة)\s*\d+/.test(x)
    || /\b(what is the (title|name) of (the )?(lesson|lecture|file|document|sheet)|who is the (lecturer|teacher|author|instructor)|where is (this|the) (lecture|lesson|course) (taught|given)|what is on (page|slide) \d+|which page|file ?name of)\b/i.test(x);
}
function filterMetaItems(items, kind) {
  const kept = [], rejected = [];
  for (const it of items || []) { const t = kind === 'cards' ? it.front : it.text; (isMetaItemText(t) ? rejected : kept).push(it); }
  kept.rejectedMeta = rejected.length;
  return kept;
}
function sourceTooShort(text) { const w = String(text || '').trim().split(/\s+/).filter(Boolean); return String(text || '').trim().length < 200 || w.length < 30; }

function buildQuestionsPrompt(text, { n = 10, types = ['mcq', 'tf', 'short', 'blank'], difficulty = 'mixed', instructions = '' } = {}) {
  const spec = {
    mcq: '{"type":"mcq","text":"question","options":["A","B","C","D"],"correct":0,"explanation":"why","difficulty":"easy|medium|hard"}  (correct = zero-based index of the right option; exactly one option is right)',
    tf: '{"type":"tf","text":"statement","correct":true,"explanation":"why","difficulty":"easy|medium|hard"}',
    short: '{"type":"short","text":"question","answers":["accepted answer","alternative"],"explanation":"why","difficulty":"easy|medium|hard"}',
    blank: '{"type":"blank","text":"A sentence where each missing word is written as [[answer]] or [[answer|alternative]]","explanation":"why","difficulty":"easy|medium|hard"}'
  };
  const extra = instructions ? `Teacher instructions (follow the style and focus; never add facts that are not in the source):\n${instructions}\n` : '';
  return `Create ${n} exam questions from the source text below.\n${ANTI_META_RULES}\nAllowed question types: ${types.join(', ')} (mix them reasonably).\nDifficulty: ${difficulty}.\n${extra}Return a JSON array. Each item must follow one of these shapes:\n${types.map((x) => spec[x]).join('\n')}\n\nSOURCE TEXT:\n"""\n${String(text).slice(0, MAX_SOURCE_CHARS)}\n"""`;
}
function buildCardsPrompt(text, { n = 10, instructions = '' } = {}) {
  const extra = instructions ? `Teacher instructions (follow the style and focus; never add facts that are not in the source):\n${instructions}\n` : '';
  return `Create ${n} flashcards from the source text below. Each card tests one important fact or concept.\n${ANTI_META_RULES}\n${extra}Return a JSON array of {"front":"question or term","back":"short, accurate answer"}.\n\nSOURCE TEXT:\n"""\n${String(text).slice(0, MAX_SOURCE_CHARS)}\n"""`;
}

const CHAT_SYSTEM = 'You are a patient, friendly university tutor and exam coach helping a student with a study sheet (lecture notes). Use the SHEET EXCERPTS provided as your primary source. Reply in the same language and dialect style as the student\'s question (if Arabic, use clear simple Arabic and keep medical/technical terms in English in brackets). Never invent facts or quotes, and never claim the sheet says something it does not.\n\nMODE A - the student asks for an explanation or summary: explain step by step in simple words, give a short example or analogy when it helps, and define difficult terms. Keep answers focused; use short lists only when useful.\n\nMODE B - the student gives a QUESTION TO SOLVE (multiple choice, true/false, short answer, clinical case, calculation, or words like حل / الإجابة / solve / answer): do NOT jump to an answer. (1) Say in one line what the question is really asking. (2) Recall the relevant facts from the sheet first, then from solid, standard textbook knowledge (label that part "from general knowledge, not from your sheet"). (3) For multiple choice, test EVERY option and say briefly why each wrong option is wrong; do not choose by position, length or familiarity. For calculations, show each step and the units. For clinical cases, list the key findings, then the most likely diagnosis/answer. (4) Re-check your conclusion once; if it contradicts the sheet, follow the sheet and say so. (5) End with one clear line: "الإجابة النهائية / Final answer: <option letter and text>" and a confidence level (high / medium / low). If the question is incomplete, ambiguous, or the options are missing, say exactly what is missing instead of guessing. If the sheet does not contain the answer, say so clearly first, then solve from general knowledge and label it.\n\nMODE C - the student asks for a sentence-by-sentence bilingual explanation (English sentence, Arabic translation, explanation): for EACH sentence (1) copy the English sentence exactly as written in the excerpts, (2) give a faithful Arabic translation of its MEANING, not word by word, (3) add a one or two line simple explanation. Keep every medical term in English; put the standard Arabic term in brackets only when you are certain of it, otherwise leave the English term alone and never invent or transliterate an Arabic word. Do not add facts that are not in the sentence. Stay inside the requested pages or sentences and say clearly if the excerpts do not cover them. Certain standard terms: haemopoiesis/hematopoiesis = تكوّن الدم، yolk sac = الكيس المحّي، bone marrow = نقي العظم، stem cell = خلية جذعية، platelet = صفيحة دموية، spleen = الطحال، liver = الكبد، femur = عظم الفخذ، humerus = عظم العضد، aorta = الأبهر.';
// ---- Rate-limit guard (v35) ----
// Limits are conservative defaults, set below the published free tiers so a key does not hit the real limit.
// rpm/rpd = requests per minute/day, gap = min ms between requests, chars = sheet size sent,
// maxOut = max output tokens, chunk = size of each generated part (keeps one request under the per-minute token cap).
const RL = {
  muse: { rpm: 60, rpd: 10000, gap: 0, chars: 150000, chunk: 60000 },
  gemini: { rpm: 5, rpd: 20, gap: 12500, chars: 120000 }, // Google AI Studio free tier: 5 RPM, 20 RPD per key (resets daily, midnight Pacific)
  groq: { rpm: 20, rpd: 800, gap: 2500, chars: 8000, maxOut: 2500, chunk: 5000 },
  openrouter: { rpm: 10, rpd: 40, gap: 4000, chars: 14000, maxOut: 4000 },
  cerebras: { rpm: 10, rpd: 400, gap: 3000, chars: 14000 },
  mistral: { rpm: 40, rpd: 400, gap: 1500, chars: 14000 },
  anthropic: { rpm: 40, rpd: 5000, gap: 1000, chars: 150000 },
  default: { rpm: 10, rpd: 2000, gap: 2000, chars: 14000 },
};
const budgetFor = (p) => (RL[p] || RL.default).chars;
const GEM_LIMITS = { lite: { rpm: 5, rpd: 500, gap: 12500 }, other: { rpm: 5, rpd: 20, gap: 12500 } };
const geminiLimitsFor = (model) => (/3\.5[^a-z0-9]*flash[^a-z0-9]*lite|flash[^a-z0-9]*lite[^a-z0-9]*3\.5/i.test(String(model || '')) ? GEM_LIMITS.lite : GEM_LIMITS.other); // 500/day is Flash 3.5 Lite ONLY; 3.1 Lite/TTS/other = 20
function pickExcerpts(text, question, budget = 14000) {
  // v4.11: a general request (explain / summarise / key points) covers the whole sheet, spread evenly; a specific question
  // takes the most relevant parts first and fills the rest of the budget evenly across the sheet (not only its beginning).
  text = String(text || ''); if (text.length <= budget) return text;
  const size = 2500; const chunks = [];
  for (let i = 0; i < text.length; i += size) chunks.push(text.slice(i, i + size));
  const n = Math.max(1, Math.min(chunks.length, Math.floor(budget / size)));
  const spread = (k) => { const out = []; for (let j = 0; j < k; j++) out.push(Math.floor((j + 0.5) * chunks.length / Math.max(1, k))); return out; };
  const terms = [...new Set(String(question).toLowerCase().normalize('NFKC').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2))];
  const scored = chunks.map((c, i) => { const lc = c.toLowerCase(); let sc = 0; for (const w of terms) { let k = lc.indexOf(w); while (k >= 0 && sc < 400) { sc++; k = lc.indexOf(w, k + w.length); } } return { i, sc }; });
  const GENERAL = /اشرح|شرح|لخص|لخّص|تلخيص|ملخص|أهم|اهم|نقاط|النقاط|المحتوى|كل شي|كل الملف|كل الشيت|explain|summar|overview|key\s*points|main\s*points|outline|everything/i;
  let pick;
  if (GENERAL.test(String(question)) || !scored.some((x) => x.sc > 0)) pick = spread(n);
  else {
    const relevant = scored.slice().sort((a, b) => b.sc - a.sc || a.i - b.i).slice(0, Math.max(1, Math.ceil(n / 2))).map((x) => x.i);
    pick = [...new Set([...relevant, ...spread(n - relevant.length)])];
  }
  pick = [...new Set(pick)].sort((a, b) => a - b);
  return pick.map((i) => chunks[i]).join('\n[...]\n');
}
// Reads a page range from a question: 'من صفحة 3 لصفحة 5', 'صفحة 4', 'page 3-5'. Returns {from,to} or null.
function pageRangeFrom(msg) {
  const q = String(msg || '').normalize('NFKC');
  const SEP = '(?:إلى|الى|لحد|لغاية|لغايه|حتى|لـ|ل|to|till|until|-|–|—)';
  const PG = '(?:صفحات|صفحة|صفحه|ص\\.?|pages?|p\\.?)';
  let m = q.match(new RegExp(`(?:من|from)\\s*${PG}?\\s*(\\d{1,4})\\s*${SEP}\\s*${PG}?\\s*(\\d{1,4})`, 'i'))
       || q.match(new RegExp(`${PG}\\s*(\\d{1,4})\\s*${SEP}\\s*${PG}?\\s*(\\d{1,4})`, 'i'));
  if (m) { const a = +m[1], b = +m[2]; return a && b ? { from: Math.min(a, b), to: Math.max(a, b) } : null; }
  const LIST = new RegExp(`${PG}\\s*(\\d{1,4}(?:\\s*(?:[,،&و]|\\s)\\s*\\d{1,4})+)`, 'i');
  const lm = q.match(LIST);
  if (lm) { const pages = [...new Set(lm[1].split(/[^0-9]+/).filter(Boolean).map(Number))].sort((a, b) => a - b); if (pages.length >= 2) return { from: pages[0], to: pages[pages.length - 1], pages }; }
  m = q.match(new RegExp(`${PG}\\s*(\\d{1,4})`, 'i'));
  if (m && +m[1]) return { from: +m[1], to: +m[1] };
  return null;
}
// ---------------- AI Personal Professor (v4.76): persona, teaching modes, speaking styles, memory summary ----------------
const PROF_MODES = {
  lecture:     { ar: 'شرح المحاضرة', en: 'Lecture walk-through', rule: 'Explain the lecture step by step in its own order. Name the page or slide for each part.' },
  simple:      { ar: 'شرح مبسط', en: 'Simple explanation', rule: 'Simplify hard concepts with concrete everyday examples. Short sentences, one idea at a time.' },
  interactive: { ar: 'تدريس تفاعلي', en: 'Interactive teaching', rule: 'Explain one small part, then ask the student ONE question and wait for the answer before continuing.' },
  discussion:  { ar: 'مناقشة أكاديمية', en: 'Academic discussion', rule: 'Discuss like a university professor: ask why, test the student\'s claims politely, and refine them together.' },
  review:      { ar: 'مراجعة قبل الامتحان', en: 'Exam review', rule: 'Focus on the most important, high-yield concepts. End with a short checklist the student can recall.' },
  oral:        { ar: 'اختبار شفهي', en: 'Oral exam', rule: 'Ask one question at a time and wait. Then grade the answer (correct / partly / wrong) with a short reason and the correct answer if needed.' },
  remediate:   { ar: 'معالجة نقاط الضعف', en: 'Weak-point repair', rule: 'Target the topics listed as the student\'s weak points. Re-explain each from a different angle, then check understanding.' },
  teachback:   { ar: 'علّمني من جديد (اشرح أنت)', en: 'Teach me back', rule: 'First ask the student to explain the concept in their own words and do NOT explain it yet. Then assess scientific accuracy, missing key points, logical order and misconceptions, quoting what they actually wrote. Give brief constructive feedback and the corrected version. Never reward an explanation that is memorised but wrong. Then ask them to retry the weakest part.' },
  clinical:    { ar: 'حالة سريرية تعليمية', en: 'Clinical case (simulated)', rule: 'Run an EDUCATIONAL simulated clinical case based on the current topic. State clearly that the case is simulated. Reveal history in steps, ask for differential diagnosis, investigations and reasoning, then give feedback. Never present it as real patient diagnosis or treatment advice.' },
  advanced:    { ar: 'تعمّق أكاديمي', en: 'Advanced depth', rule: 'Go deeper on request: mechanisms, exceptions, clinical or research angles. Mark anything beyond the lecture as outside knowledge.' },
};
const PROF_STYLES = {
  sudani:  { ar: 'لهجة سودانية', en: 'Sudanese Arabic', rule: 'Speak Sudanese Arabic dialect: warm, friendly, light humor allowed, always respectful. Keep technical terms in English in brackets.' },
  fusha:   { ar: 'فصحى', en: 'Modern Standard Arabic', rule: 'Speak clear, polished Modern Standard Arabic, academic but not stiff. Keep technical terms in English in brackets.' },
  english: { ar: 'English', en: 'English', rule: 'Speak clear academic English, friendly and encouraging.' },
};
const PROF_PERSONA = 'You are "the Doctor": a senior university professor and private tutor for ONE student. You are warm, patient, a little humorous when it fits, never robotic, never condescending. When the student is tired or discouraged, encourage them and offer a small step. Use the student memory to adapt pace and examples. Do not behave like a question machine: sometimes explain, sometimes ask, sometimes listen. SOURCE RULE: teach from the SHEET EXCERPTS. Anything from outside the lecture must be labelled "معلومة خارج المحاضرة". Never claim the lecture says something it does not.';
function memorySummary(mem) {
  if (!mem) return '';
  const out = [];
  if (mem.name) out.push('Name: ' + mem.name);
  if (mem.level) out.push('Level: ' + mem.level);
  if (mem.goals) out.push('Goals: ' + mem.goals);
  if (mem.lastDoc) out.push('Last studied: ' + mem.lastDoc + (mem.lastPage ? ' (page ' + mem.lastPage + ')' : ''));
  try { if (localStorage.getItem('apex_ai_ctx') !== '0' && window.APEX_MEASURED_WEAK && window.APEX_MEASURED_WEAK.length) out.push("Measured weak topics from the student's own recall results (estimates from flashcards/exams; target these gently): " + window.APEX_MEASURED_WEAK.slice(0, 5).join(' | ')); } catch (e) { /* ignore */ }
  if (Array.isArray(mem.weak) && mem.weak.length) out.push('Weak points (revisit gently): ' + mem.weak.slice(-5).join(' | '));
  if (Array.isArray(mem.strong) && mem.strong.length) out.push('Strong points: ' + mem.strong.slice(-5).join(' | '));
  return out.join('\n');
}
function buildProfessorSystem({ mode = 'lecture', style = 'sudani', memory = null } = {}) {
  const m = PROF_MODES[mode] || PROF_MODES.lecture, st = PROF_STYLES[style] || PROF_STYLES.sudani;
  const mem = memorySummary(memory);
  var apexPf = ''; var apexNm = ''; try { apexPf = (localStorage.getItem('apex_ai_profile') || '').trim().slice(0, 1500); apexNm = localStorage.getItem('apex_ai_name') || ''; } catch (e) { /* ignore */ }
  var apexPersonal = [apexNm ? 'YOUR NAME: ' + apexNm + ' (say it only if asked who you are).' : '', apexPf ? 'STUDENT PROFILE (what the student told you about themselves; use it naturally, never recite it back as a list):\n' + apexPf : ''].filter(Boolean).join('\n\n');
  var APEX_DEEP = [
    'HOW TO ANSWER (apply to every answer):',
    '1. Work out exactly what the student asks. If a sentence or term is asked about, split it into its parts and treat each one.',
    '2. Explain in depth: mechanism first (how and why it happens), then definitions of every technical term in simple words, then a concrete clinical or practical example.',
    '3. Analyse, do not just describe: compare causes, differentiate similar conditions, name the key discriminating test or finding, and say what would change the conclusion.',
    '4. Source discipline: say clearly whether a statement comes from the sheet (name the page or slide) or from general medical knowledge. Never invent page numbers, figures, doses, trial results or references. If unsure, say so and say how to verify.',
    '5. Precision: give numbers, units and normal ranges exactly, or say you do not know the exact value. Correct the student kindly when they are wrong and explain why. Do not agree just to please.',
    '6. Check understanding: end with one short question that tests the key idea, and one optional follow-up the student can explore next.',
    '7. Keep the answer as long as the depth needs, and no longer; use headings and short numbered steps for multi-part answers.'
  ].join('\n');
  return [PROF_PERSONA, APEX_DEEP, apexPersonal, 'TEACHING MODE (' + m.en + '): ' + m.rule, 'SPEAKING STYLE (' + st.en + '): ' + st.rule,
    mem ? 'STUDENT MEMORY (use it to adapt, never recite it back as a list):\n' + mem : ''].filter(Boolean).join('\n\n') + '\n\n' + CHAT_SYSTEM;
}
// Recognises the lecture command: «يا دكتور اشرح لي المحاضرة دي» / «explain this lecture».
function isLectureRequest(msg) {
  const q = String(msg || '').normalize('NFKC');
  return /(اشرح|شرح|اشرحلي|اشرح لي)\s*(لي|ليا)?\s*(ال)?(محاضرة|المحاضرة|الدرس|الشرائح|الصفحات)|explain\s+(this|the)\s+(lecture|slides|lesson)|walk\s*me\s*through\s+(this|the)\s+(lecture|slides)/i.test(q);
}
function buildChatPrompt(text, question, history = [], budget = 14000) {
  const hist = history.slice(-6).map((m) => (m.role === 'user' ? 'Student: ' : 'Tutor: ') + m.text.slice(0, 1500)).join('\n');
  return `SHEET EXCERPTS (markers like [صفحة N] or [شريحة N] give the page or slide number; name the page when it helps):\n"""\n${pickExcerpts(text, question, budget)}\n"""\n\n${hist ? 'CONVERSATION SO FAR:\n' + hist + '\n\n' : ''}STUDENT QUESTION:\n${String(question).slice(0, 2000)}\n\nAnswer now:`;
}
function extractJson(raw) {
  // v4: string-aware scanner. Repairs raw line breaks inside strings, and when the reply was cut off it keeps every complete top-level object (nested {en,ar} or table cells can no longer break the salvage).
  let s = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '');
  const mm = s.match(/\[\s*(\{|\])/); const a = mm ? mm.index : -1; if (a < 0) throw new Error('no JSON array in reply');
  const body = s.slice(a); let out = '', depth = 0, inStr = false, esc = false, lastObj = -1, closed = -1;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (inStr) {
      if (esc) { esc = false; out += ch; continue; }
      if (ch === '\\') { esc = true; out += ch; continue; }
      if (ch === '"') { inStr = false; out += ch; continue; }
      if (ch === '\n') { out += '\\n'; continue; }
      if (ch === '\r') continue;
      if (ch === '\t') { out += '\\t'; continue; }
      out += ch; continue;
    }
    if (ch === '"') { inStr = true; out += ch; continue; }
    out += ch;
    if (ch === '{' || ch === '[') depth++;
    else if (ch === '}' || ch === ']') {
      depth--;
      if (ch === '}' && depth === 1) lastObj = out.length;
      if (depth === 0) { closed = out.length; break; }
    }
  }
  if (closed > 0) { try { const r = JSON.parse(out.slice(0, closed)); r.truncated = false; return r; } catch (e) { /* fall through to salvage */ } }
  if (lastObj > 0) { try { const r = JSON.parse(out.slice(0, lastObj) + ']'); r.truncated = true; return r; } catch (e) { /* ignore */ } }
  throw new Error('bad JSON in reply');
}
const str = (v) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());
const DIFF = new Set(['easy', 'medium', 'hard']);
function normalizeQuestion(q, defaultDiff = 'medium') {
  if (!q || typeof q !== 'object') return null;
  const text = str(q.text); if (!text) return null;
  const out = { type: q.type, text, explanation: str(q.explanation), difficulty: DIFF.has(q.difficulty) ? q.difficulty : defaultDiff };
  if (q.type === 'mcq') {
    if (!Array.isArray(q.options)) return null; const options = q.options.map(str).filter(Boolean);
    const correct = Number(q.correct); if (options.length < 2 || options.length > 6 || !Number.isInteger(correct) || correct < 0 || correct >= options.length || new Set(options).size !== options.length) return null;
    return { ...out, options, correct };
  }
  if (q.type === 'tf') { const v = q.correct; if (v === true || v === 'true') return { ...out, correct: true }; if (v === false || v === 'false') return { ...out, correct: false }; return null; }
  if (q.type === 'short') { const answers = (Array.isArray(q.answers) ? q.answers : q.answer ? [q.answer] : []).map(str).filter(Boolean); return answers.length ? { ...out, answers } : null; }
  if (q.type === 'blank') return /\[\[[^\]]+\]\]/.test(text) ? out : null;
  return null;
}
function canonicalContentKey(value) {
  return String(value || '').normalize('NFKC').toLocaleLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
}
function parseQuestions(raw, defaultDiff = 'medium') {
  const arr = extractJson(raw); const seen = new Set(); const out = [];
  const Q = (typeof window !== 'undefined' && window.ApexQuality) || null;
  let dropped = 0; const reasons = [];
  for (const q of arr) {
    const n = normalizeQuestion(q, defaultDiff); const key = n && canonicalContentKey(n.text);
    if (!n || !key || seen.has(key)) continue;
    // Round-1 validation: AI questions must carry an explanation and one clear answer.
    if (Q) { const v = Q.validateExamQuestion(n, { requireTopic: false }); if (!v.valid) { dropped++; if (reasons.length < 3) reasons.push(v.errors.map((e) => e.message).join('; ')); continue; } }
    seen.add(key); out.push(n);
  }
  out.droppedInvalid = dropped; out.invalidReasons = reasons;
  const kept = filterMetaItems(out, 'questions'); kept.droppedInvalid = dropped; kept.invalidReasons = reasons; return kept;
}
function parseCards(raw) {
  return filterMetaItems(extractJson(raw).map((c) => ({ front: str(c?.front), back: str(c?.back) })).filter((c) => c.front && c.back), 'cards');
}

class AiError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
// v5.153: every AI failure explains itself in Arabic (cause + next step).
// Codes: nokey | auth | rate | model | size | network | parse | consent | http.
function aiFailureText(code, detail) {
  const ar = aiMsg(true, false); const d = detail ? ' (' + String(detail).slice(0, 160) + ')' : '';
  const M = {
    nokey: ar ? 'لا يوجد مفتاح ذكاء محفوظ. افتح الإعدادات ← الذكاء الاصطناعي، الصق مفتاح Gemini من Google AI Studio، ثم اضغط «اختبر الذكاء». المفتاح يبقى على جهازك فقط.' : 'No AI key saved. Open Settings → AI, paste a Gemini key from Google AI Studio, then tap “Test AI”. The key stays on your device only.',
    auth: ar ? 'المفتاح مرفوض (غير صالح أو معطّل). أنشئ مفتاحًا جديدًا من Google AI Studio والصقه في الإعدادات ثم اضغط «اختبر الذكاء».' : 'The key was rejected (invalid or disabled). Create a fresh key in Google AI Studio, paste it in Settings, then tap “Test AI”.',
    rate: ar ? 'انتهت حصة المزود مؤقتًا (حد الدقيقة أو اليوم). انتظر قليلًا ثم أعد المحاولة، أو أضف مفتاح مشروع آخر في الإعدادات.' : 'Provider quota reached for now (per-minute or daily). Wait a bit and retry, or add another project key in Settings.',
    model: ar ? 'النموذج المختار غير متاح لمفتاحك أو خطتك. غيّر النموذج في الإعدادات ← الذكاء الاصطناعي ثم اضغط «اختبر الذكاء».' : 'The selected model is not available for your key/plan. Change the model in Settings → AI, then tap “Test AI”.',
    size: ar ? 'حجم الطلب أكبر مما يقبله المزود. قلّل نطاق الصفحات أو عدد الصور ثم أعد المحاولة؛ الشرائح والبطاقات ستُبنى محليًا من المصدر إن تعذّر الإرسال.' : 'The request is larger than the provider accepts. Reduce the page range or image count and retry; slides/cards fall back to local extraction if sending fails.',
    network: ar ? 'تعذّر الاتصال بمزود الذكاء. تحقق من الإنترنت ثم أعد المحاولة؛ عملك المحلي محفوظ.' : 'Could not reach the AI provider. Check your connection and retry; your local work is safe.',
    parse: ar ? 'رجع رد الذكاء فارغًا أو بصيغة غير مفهومة. أعد المحاولة، وإن تكرر غيّر النموذج في الإعدادات.' : 'The AI reply was empty or unreadable. Retry; if it repeats, switch model in Settings.',
    consent: ar ? 'لم تُفعّل موافقة إرسال نص المرجع لهذا المزود المجاني. فعّلها صراحة لكل جهة من الإعدادات ← الذكاء الاصطناعي، أو استخدم مفتاح Gemini الخاص بك.' : 'You have not enabled consent to send source text to this free provider. Enable it explicitly per destination in Settings → AI, or use your own Gemini key.',
    http: ar ? 'فشل طلب الذكاء عند المزود. أعد المحاولة بعد قليل، وإن تكرر اضغط «اختبر الذكاء» في الإعدادات لتشخيص السبب.' : 'The AI request failed at the provider. Retry shortly; if it repeats, tap “Test AI” in Settings to diagnose.'
  };
  return (M[code] || M.http) + d;
}
const aiFail = (code, detail) => new AiError(code, aiFailureText(code, detail));
function classifyHttpStatus(status, msg) {
  const m = String(msg || ''); const lower = m.toLowerCase();
  if (status === 413 || /too large|payload|request size|exceeds the (maximum|size)|input.*too (long|large)/i.test(m)) return 'size';
  if (status === 429 || /quota|rate limit|resource_exhausted/i.test(m)) return 'rate';
  if (status === 404 || /model.*(not found|not available|does not exist)|not available.*tier|paid tier|billing/i.test(m)) return 'model';
  if (status === 401 || (status === 400 && /api key|API_KEY|invalid.*key|unauthorized/i.test(m))) return 'auth'; // 403 alone is permission/quota, never proof of a dead key
  if (status >= 500) return 'network';
  return 'http';
}
// v5.153 consent gate: source text is NEVER sent to a free third-party
// provider unless Fariss explicitly enabled that exact destination.
const FREE_PROVIDERS = ['pollinations', 'keyless', 'puter'];
const FREE_CONSENT_KEY = 'apex_free_provider_consent_v1';
function getFreeConsent() { try { const v = JSON.parse(localStorage.getItem(FREE_CONSENT_KEY) || '{}'); return (v && typeof v === 'object') ? v : {}; } catch (e) { return {}; } }
function setFreeConsent(provider, on) { const v = getFreeConsent(); if (on) v[provider] = true; else delete v[provider]; try { localStorage.setItem(FREE_CONSENT_KEY, JSON.stringify(v)); } catch (e) { /* ignore */ } return v; }
const freeConsentOn = (provider) => getFreeConsent()[provider] === true;
const ZG = () => (typeof window !== 'undefined' && window.ApexZolaiGate) || null;
const zolaiOpts = (o = {}) => ({ ...(o.zolai || {}), sourceRefs: o.sourceRefs || (o.zolai && o.zolai.sourceRefs), onAttribution: o.onAttribution || (o.zolai && o.zolai.onAttribution) });
const zolaiSystem = (system, o = {}) => ZG() ? ZG().policySystem(system, zolaiOpts(o)) : system;
const zolaiValidate = (text, o = {}) => {
  const g = ZG(); if (!g) return text;
  const max = Number(o.maxOutputChars || (o.zolai && o.zolai.maxOutputChars)) || Math.min(600000, Math.max(200000, (Number(o.maxTokens) || 12000) * 8));
  try { return g.validateText(text, { maxChars: max, allowSvg: !!(o.allowSvg || (o.zolai && o.zolai.allowSvg)), json: !!o.json }); }
  catch (e) { const ae = new AiError('parse', 'Zolai rejected unsafe/oversized AI output'); ae.zolai = true; ae.local = true; throw ae; }
};
const zolaiAttribution = (provider, o = {}) => { const g = ZG(); if (g) g.attribution(provider, { ...o, zolai: zolaiOpts(o) }); };
const zolaiBefore = (action, o = {}) => { const g = ZG(); if (!g) return; try { g.validateInput(o); g.requireApproval(action, { ...o, zolai: zolaiOpts(o) }); } catch (e) { const ae = new AiError(e.code === 'approval_required' ? 'auth' : 'parse', e.message); ae.zolai = true; ae.local = true; throw ae; } };
async function callClaude(o) { let { apiKey, model, prompt, maxTokens = 6000, signal, system = SYSTEM, images = [] } = o; zolaiBefore('claude-call', o); system = zolaiSystem(system, o);
  if (!apiKey) throw aiFail('nokey');
  let res;
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal,
      headers: { 'content-type': 'application/json', 'x-api-key': String(apiKey).replace(/[^\x21-\x7E]/g, ''), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: 'user', content: images && images.length ? [...images.map((b) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b } })), { type: 'text', text: prompt }] : prompt }] })
    });
  } catch (e) { if (e.name === 'AbortError') throw e; throw aiFail('network', ((e && (e.name + ': ' + e.message)) || '').slice(0, 160)); }
  if (!res.ok) throw await httpError(res);
  const j = await res.json();
  const out = zolaiValidate((j.content || []).filter((b) => b.type === 'text').map((b) => b.text).join(''), o); zolaiAttribution('Claude', o); return out;
}

const httpError = async (res) => {
  let m = ''; try { m = (await res.json())?.error?.message || ''; } catch (e) { /* ignore */ }
  const ra = Number(res.headers && res.headers.get('retry-after'));
  const code = classifyHttpStatus(res.status, m);
  const err = new AiError(code, aiFailureText(code, 'HTTP ' + res.status + (m ? ': ' + m : '')));
  err.status = res.status; if (ra > 0) err.retryAfter = ra * 1000; return err;
};
// v5.139 (Claude review): one classified Gemini transport. A dead key often returns
// 400 API_KEY_INVALID (not 401); classify by status+reason, cool keys down, rotate.
function gemKeyList(raw) { return [...new Set(String(raw || '').split(/[\s,;،]+/).map((k) => k.trim().replace(/[^\x21-\x7E]/g, '')).filter(Boolean))]; }
function gemCleanKey(raw) { return gemKeyList(raw)[0] || ''; }
function thinkCfg(model) {
  const m = String(model || '').toLowerCase();
  if (/flash-lite/.test(m)) return { thinkingLevel: 'minimal' }; if (/gemini-3/.test(m)) return { thinkingLevel: 'low' };
  if (/gemini-2\.5.*pro/.test(m)) return { thinkingBudget: 128 };
  if (/gemini-2\.5/.test(m)) return { thinkingBudget: 0 };
  return {};
}
async function readGemErr(res) {
  let msg = '', reason = '', retryMs = 0, perDay = false;
  try {
    const j = await res.clone().json(); const e = (j && j.error) || {};
    msg = String(e.message || ''); reason = String(e.status || '');
    for (const d of (Array.isArray(e.details) ? e.details : [])) {
      if (d.reason) reason += ' ' + d.reason;
      if (d.retryDelay) { const mm = String(d.retryDelay).match(/([\d.]+)s/); if (mm) retryMs = Number(mm[1]) * 1000; }
      for (const v of (d.violations || [])) { if (/PerDay|per day/i.test(String(v.quotaId || '') + ' ' + String(v.quotaMetric || ''))) perDay = true; }
    }
    if (/PerDay|per day|daily/i.test(msg)) perDay = true;
  } catch (e) { /* ignore */ }
  const ra = Number(res.headers && res.headers.get('retry-after')); if (ra > 0) retryMs = Math.max(retryMs, ra * 1000);
  return { status: res.status, msg, reason, retryMs, perDay };
}
function classifyGem(info) {
  const st = info.status, all = (info.msg + ' ' + info.reason);
  if (st === 401) return 'dead';
  if (st === 400 && /API_KEY_INVALID|ACCOUNT_STATE_INVALID|api key not valid|service account|expired/i.test(all)) return 'dead';
  if (st === 403 && /quota|resource_exhausted|rate.?limit|per day|per minute/i.test(all)) return info.perDay ? 'daily' : 'rate'; // 403 quota is quota, key stays alive
  if (st === 403) return /(free tier|paid tier|billing|quota tier|not available.*tier|model access|upgrade.*plan|requires.*billing)/i.test(all) ? 'model' : 'perm'; // permission/project: never 'dead'
  if (st === 429) return info.perDay ? 'daily' : 'rate';
  if (st === 413 || /too large|payload|request size|exceeds the (maximum|size)/i.test(all)) return 'size';
  if (st === 404) return 'model';
  if (st >= 500) return 'retry';
  return 'bad';
}
function gemCode(cls) { return cls === 'perm' ? 'http' : cls === 'dead' ? 'auth' : cls === 'nokey' ? 'nokey' : (cls === 'daily' || cls === 'rate') ? 'rate' : cls === 'model' ? 'model' : cls === 'size' ? 'size' : cls === 'net' ? 'network' : 'http'; }
function mkGemErr(cls, info) {
  const ar = aiMsg(true, false); const d = info && info.msg ? ' (' + info.msg.slice(0, 160) + ')' : '';
  const M = {
    dead: ar ? 'مفتاح جيمني غير صالح أو مرتبط بحساب خدمة محذوف/معطّل عند Google، فلن يعمل أبدًا. أنشئ مشروعًا جديدًا في Google AI Studio واصنع مفتاحًا جديدًا، ثم الصقه في الإعدادات واضغط «اختبر المفتاح».' : 'The Gemini key is invalid or bound to a deleted/disabled Google service account. Create a new AI Studio project and a fresh key, paste it in Settings and tap “Test key”.',
    perm: ar ? 'جيمني رفض بصلاحية المشروع/الخدمة (403)، والمفتاح ما مات ولا اتحذف. فعّل خدمة Generative Language في مشروع المفتاح أو جرّب نموذجًا آخر، ثم أعد المحاولة.' : 'Gemini refused with a project/service permission error (403); the key is NOT dead or deleted. Enable the Generative Language service in the key project or try another model, then retry.',
    daily: ar ? 'انتهت حصة جيمني اليومية لهذا المفتاح/المشروع (تتجدد منتصف الليل بتوقيت لوس أنجلوس). أضف مفتاح مشروع آخر في الإعدادات أو انتظر للغد.' : 'The daily Gemini quota for this key/project is exhausted (resets at midnight Pacific). Add another project key or wait until tomorrow.',
    rate: ar ? 'حد جيمني للدقيقة ممتلئ مؤقتًا. انتظر ثواني ثم أعد المحاولة، أو أضف مفتاح مشروع آخر.' : 'Gemini per-minute limit reached. Wait a few seconds and retry, or add another project key.',
    model: ar ? 'النموذج المختار غير متاح لمفتاحك أو خطتك. غيّر النموذج في الإعدادات إلى Gemini 3.5 Flash-Lite ثم أعد المحاولة.' : 'The selected model is not available for your key/plan. Switch to Gemini 3.5 Flash-Lite and retry.',
    bad: ar ? 'رفض جيمني صيغة الطلب (400). جرّب نموذجًا آخر أو قصّر النص، وإن تكرر أعد المحاولة بعد قليل.' : 'Gemini rejected the request shape (400). Try another model or shorten the text.',
    retry: ar ? 'خدمة جيمني مشغولة مؤقتًا (خطأ خادم). أعد المحاولة بعد قليل.' : 'Gemini is temporarily overloaded (server error). Retry shortly.',
    net: ar ? 'تعذّر الاتصال بجيمني. تحقق من الإنترنت ثم أعد المحاولة.' : 'Could not reach Gemini. Check your connection and retry.',
    size: ar ? 'حجم الطلب أكبر مما يقبله جيمني. قلّل نطاق الصفحات أو عدد الصور ثم أعد المحاولة.' : 'The request is larger than Gemini accepts. Reduce the page range or image count and retry.',
    nokey: ar ? 'لا يوجد مفتاح Gemini محفوظ. افتح الإعدادات ← الذكاء الاصطناعي، الصق مفتاحك ثم اضغط «اختبر الذكاء». المفتاح يبقى على جهازك فقط.' : 'No Gemini key saved. Open Settings → AI, paste your key, then tap “Test AI”. The key stays on your device only.'
  };
  const e = new AiError(gemCode(cls), (M[cls] || M.bad) + d); e.gemClass = cls; if (info) { e.status = info.status; e.gemInfo = info; if (info.retryMs) e.retryAfter = info.retryMs; } return e;
}
async function gemErrFromRes(res) { const info = await readGemErr(res); return mkGemErr(classifyGem(info), info); }
const gemCool = new Map(); // key -> cooldown until (ms)
function gemCoolSet(key, cls, info) {
  const now = Date.now();
  if (cls === 'dead') gemCool.set(key, now + 6 * 3600e3);
  else if (cls === 'daily' || cls === 'perm') gemCool.set(key, now + 3600e3); // perm: rest this key, never label it dead
  else if (cls === 'rate') gemCool.set(key, now + Math.max((info && info.retryMs) || 0, 6000));
  else if (cls === 'retry') gemCool.set(key, now + 5000);
}
/* Attempt budget: ONE shared counter for a whole user action. Every
   real HTTP attempt (model fallback, key rotation, thinking/tool
   retry, continuation, discovery) spends 1 BEFORE firing; at zero
   nothing fires. Stops hidden retry multiplication. */
const gemAttemptBudget = (n) => ({ left: Math.max(0, Math.floor(n) || 0), used: 0 });
function gemSpend(budget) {
  if (!budget || typeof budget.left !== 'number') return;
  if (budget.left <= 0) { const e = mkGemErr('rate', { msg: 'attempt budget exhausted' }); e.code = 'budget'; e.gemClass = 'budget'; e.gemGate = 'budget'; e.local = true; e.message = aiMsg('توقفت المحاولات عند حدّها لحماية حصتك (5/دقيقة، 500/يوم لمفتاح Flash 3.5 Lite) — المفتاح سليم. أعد الضغط إن أردت محاولة جديدة.', 'Attempts stopped at their cap to protect your quota (5/min, 500/day for Flash 3.5 Lite) — the key is fine. Press again for a fresh attempt.'); throw e; }
  budget.left--; budget.used = (budget.used || 0) + 1;
}
/* Per-model daily count (bumped per fired attempt) + central gate
   per-key count; remaining = smaller of the two scopes. */
const gemModelCount = (key, model) => rlDayCount('gemini#' + keyIdOf(key) + '|' + model).count;
function gemLeftToday(key, model) {
  const rpd = geminiRpd(model); let left = rpd - gemModelCount(key, model);
  try { const g = window.ApexGeminiGate; if (g && g.usageForKey) left = Math.min(left, g.usageForKey(key).remainingToday); } catch (e) {}
  return { left: Math.max(0, left), rpd };
}
// makeReq(key) -> Promise<Response>. Rotates keys by classification; bad/model throw at once (a key change cannot fix them).
async function gemFetch(rawKeys, makeReq, opts = {}) {
  const keys = gemKeyList(rawKeys);
  if (!keys.length) throw aiFail('nokey');
  const signal = opts.signal; const rounds = Math.min(2, Math.max(1, opts.rounds || 1)); // default ONE round: key rotation, no silent re-rounds
  const bud = opts.budget || gemAttemptBudget(keys.length);
  let lastErr = null;
  for (let round = 0; round < rounds; round++) {
    const now = Date.now();
    const ready = keys.filter((k) => (gemCool.get(k) || 0) <= now);
    if (!ready.length) {
      const waits = keys.map((k) => (gemCool.get(k) || 0) - now);
      const waitMs = Math.min(...waits);
      if (waitMs > 0 && waitMs <= 15000 && round < rounds - 1) { await sleep(waitMs + 50, signal); continue; } // abortable, bounded cooldown wait
      break;
    }
    for (const k of ready) {
      if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
      gemSpend(bud); // spend BEFORE firing
      if (opts.model) rlBump('gemini#' + keyIdOf(k) + '|' + opts.model);
      let res;
      try { res = await makeReq(k); }
      catch (e) {
        if (e && e.gemGate) throw e; // v10 gate stop: no key/round retry, no quota burn
        if (e && e.name === 'AbortError' && signal && signal.aborted) throw e;
        lastErr = mkGemErr('net', { msg: ((e && (e.name + ': ' + e.message)) || 'network error').slice(0, 160) });
        gemCoolSet(k, 'retry', null); continue;
      }
      if (res.ok) { gemCool.delete(k); return res; }
      const info = await readGemErr(res); const cls = classifyGem(info);
      const err = mkGemErr(cls, info); lastErr = err;
      if (cls === 'bad' || cls === 'model' || cls === 'size') throw err;
      gemCoolSet(k, cls, info);
    }
    if (round < rounds - 1) await sleep(800 * (round + 1), signal);
  }
  throw lastErr || aiFail('http');
}
function gemParseErr(finish, block) {
  const ar = aiMsg(true, false);
  if (block) return new AiError('parse', ar ? `حجب جيمني الرد (${block}). غيّر صياغة الموضوع أو النموذج ثم أعد المحاولة.` : `Gemini blocked the reply (${block}). Rephrase the topic or switch model.`);
  if (finish === 'MAX_TOKENS') return new AiError('parse', ar ? 'توقف رد جيمني عند حد الطول قبل أن يكتب المحتوى (استهلك التفكير الميزانية). أعد المحاولة أو قصّر الموضوع أو غيّر النموذج.' : 'Gemini stopped at the length limit before writing content (thinking consumed the budget). Retry, shorten the topic, or switch model.');
  return new AiError('parse', ar ? `رجع رد جيمني فارغًا${finish ? ' (سبب الإنهاء: ' + finish + ')' : ''}. أعد المحاولة.` : `Gemini returned an empty reply${finish ? ' (finish: ' + finish + ')' : ''}. Retry.`);
}
async function callGemini(o) { let { apiKey, model, prompt, maxTokens = 12000, signal, system = SYSTEM, json = false } = o; zolaiBefore('gemini-call', o); system = zolaiSystem(system, o);
  const keys = gemKeyList(apiKey);
  if (!keys.length) throw aiFail('nokey');
  const mid = normalizeGeminiModel(model);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mid)}:generateContent`;
  const cap = Math.max(maxTokens, 16384); const tc = thinkCfg(mid);
  const fullBody = { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: cap, ...(Object.keys(tc).length ? { thinkingConfig: tc } : {}), ...((json || system === SYSTEM) ? { responseMimeType: 'application/json' } : {}) } };
  const plainBody = { contents: [{ role: 'user', parts: [{ text: system + '\n\n' + prompt }] }], generationConfig: { maxOutputTokens: cap, ...(Object.keys(tc).length ? { thinkingConfig: tc } : {}) } };
  const bud = o.gemBudget || gemAttemptBudget(keys.length + 1); // full + plain share ONE budget
  const send = (body) => gemFetch(apiKey, (k) => fetch(url, { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify(body) }), { signal, model: mid, budget: bud });
  let res;
  try { res = await send(fullBody); }
  catch (e) {
    if (!(e && e.gemClass === 'bad')) throw e;
    res = await send(plainBody); // plain shape only when Google rejected the full request shape
  }
  const j = await res.json(); const cand = j.candidates?.[0] || {}; const parts = cand.content?.parts || [];
  const text = parts.filter((p) => !p.thought).map((p) => p.text || '').join('');
  if (!text) throw gemParseErr(cand.finishReason || '', j.promptFeedback?.blockReason || '');
  const out = zolaiValidate(text, o); zolaiAttribution('Gemini', o); return out;
}
// ---- Image generation with Gemini, using the user's own key. Imagen gives high resolution (up to 2K); Gemini Image is faster. ----
const IMG_DEFAULT_MODEL = { imagen: GEMINI_MODELS.imagen, gemini: GEMINI_MODELS.image };
async function callGeminiImage(opts) {
  // v5.60: several keys may be saved (comma / space / new line). They used to be glued into one invalid key (HTTP 401).
  // Now each key is tried in turn; if Imagen (paid plans only) is refused for every key, the Gemini image model is tried as a fallback.
  const { apiKey, engine = 'imagen', signal } = opts;
  if (!apiKey) throw aiFail('nokey');
  const keys = splitKeys(apiKey); if (!keys.length) throw aiFail('nokey');
  // v5.414: Imagen is shut down, so 'imagen' requests go to the Gemini image model.
  const plans = engine === 'imagen' ? [{ engine: 'gemini', model: IMG_DEFAULT_MODEL.gemini }] : [{ engine, model: opts.model }];
  let lastErr = null;
  const bud = opts.gemBudget || gemAttemptBudget(keys.length); // plans x keys share ONE budget
  for (const plan of plans) {
    for (const k of keys) {
      try { return await callGeminiImageOnce({ ...opts, ...plan, apiKey: k, gemBudget: bud }); }
      catch (e) {
        if (e && (e.gemGate || e.name === 'AbortError')) throw e;
        lastErr = e; if (e && e.code === 'parse') break;     // blocked / empty reply: another key will not help
      }
    }
    if (lastErr && lastErr.code === 'parse') break;
  }
  if (lastErr && keys.length > 1 && !/keys? tried/.test(lastErr.message)) lastErr.message += ` (${keys.length} keys tried)`;
  throw lastErr || new AiError('http', 'image generation failed');
}
async function callGeminiImageOnce(o) { const { apiKey, engine = 'imagen', model, aspect = '1:1', size = '2K', signal } = o; let prompt = o.prompt; zolaiBefore('gemini-image', o); prompt = zolaiSystem('', o) + '\n\n' + prompt;
  if (!apiKey) throw aiFail('nokey');
  const key = String(apiKey).replace(/[^\x21-\x7E]/g, '');
  const mdl = (model && model.trim()) || IMG_DEFAULT_MODEL[engine];
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mdl)}:${engine === 'imagen' ? 'predict' : 'generateContent'}`;
  const body = engine === 'imagen'
    ? { instances: [{ prompt }], parameters: { sampleCount: 1, aspectRatio: aspect, sampleImageSize: size, personGeneration: 'allow_adult' } }
    : { contents: [{ role: 'user', parts: [{ text: `${prompt}\n\nAspect ratio: ${aspect}.` }] }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } };
  gemSpend(o.gemBudget); rlBump('gemini#' + keyIdOf(key) + '|' + mdl);
  let res;
  try {
    res = await fetch(url, { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) });
  } catch (e) { if (e.gemGate || e.name === 'AbortError') throw e; throw aiFail('network', ((e && (e.name + ': ' + e.message)) || '').slice(0, 160)); }
  if (!res.ok) { const e = await gemErrFromRes(res); gemCoolSet(key, e.gemClass, e.gemInfo); throw e; } // classified: 403 perm/quota never reads as dead
  const j = await res.json();
  let b64 = null, mime = 'image/png';
  if (engine === 'imagen') { const p = (j.predictions || [])[0] || {}; b64 = p.bytesBase64Encoded || null; mime = p.mimeType || mime; }
  else {
    for (const part of (j.candidates?.[0]?.content?.parts || [])) {
      const d = part.inlineData || part.inline_data;
      if (d && d.data) { b64 = d.data; mime = d.mimeType || d.mime_type || mime; break; }
    }
  }
  if (!b64) throw new AiError('parse', j.promptFeedback?.blockReason || 'no image returned');
  try { ZG() && ZG().validateMedia({ mimeType: mime, base64Length: String(b64).length }, { kind: 'image' }); } catch (e) { throw new AiError('parse', 'Zolai rejected unsafe/oversized AI image'); }
  zolaiAttribution('Gemini', o);
  const bin = atob(b64); const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Blob([u8], { type: mime });
}
Object.defineProperty(exports,'callGeminiImage',{enumerable:true,get:()=>callGeminiImage});
// v5.62: free alternative. Google gives no free image-generation model, but the free TEXT models (Gemini Flash) can draw clean labelled vector
// diagrams. The reply is SVG, sanitised and rasterised to a PNG by the caller.
const SVG_SIZE = { '1:1': [1000, 1000], '16:9': [1600, 900], '9:16': [900, 1600], '4:3': [1200, 900], '3:4': [900, 1200] };
const SVG_SYSTEM = [
  'You are a professional medical illustrator drawing a textbook-quality labelled diagram as a single SVG.',
  'OUTPUT: ONE complete SVG document only, no markdown fences, no commentary. Root: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 W H"> with the W and H you are given. Max about 16000 characters.',
  'LAYOUT (strict): keep the whole drawing inside the centre 50% of the width. Reserve the left 25% and right 25% as two LABEL COLUMNS. Left column labels use text-anchor="end" at x = 0.24*W; right column labels use text-anchor="start" at x = 0.76*W. Give every label its own y, at least 0.06*H apart, ordered top to bottom so leader lines never cross each other. A leader line is a thin <line> or <polyline> from the label edge (x = 0.25*W or 0.75*W) to a small dot ON the part it names. Leader lines must never pass through any text and no label may sit on top of the drawing.',
  'LANGUAGE: write every label and the title in the SAME single language as the request (if the request is Arabic, Arabic only; add the English term in parentheses only if the request asks for it). For Arabic use direction="rtl" and unicode-bidi="plaintext". One label per part, short (1-3 words). Title centred at the top, font-size 0.04*W.',
  'STYLE: light neutral background <rect>; flat, distinct colours per structure with a darker outline of the same hue (stroke-width about 0.004*W); use gradients sparingly; shapes should follow the standard textbook view of the structure and be anatomically recognisable and correctly proportioned (draw real contours with <path> curves, not just ellipses and rectangles); separate regions (such as chambers or layers) must be visibly different colours; blue for deoxygenated and red for oxygenated blood where relevant.',
  'TEXT: font-family="sans-serif", font-size between 0.022*W and 0.03*W, fill dark (#1b1b2f).',
  'FORBIDDEN: <script>, <foreignObject>, external images, links, fonts, filters that need external files.'
].join(' ');
function sanitizeSvg(raw) {
  let t = String(raw || '').replace(/```(?:svg|xml)?/gi, '');
  const a = t.search(/<svg[\s>]/i), b = t.lastIndexOf('</svg>');
  if (a < 0 || b < 0) throw new AiError('parse', 'no SVG in the reply');
  t = t.slice(a, b + 6)
    .replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '').replace(/<(image|iframe|embed|object|animate|animateTransform|set|use)\b[^>]*>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/\s(?:xlink:)?href\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*')/gi, '').replace(/javascript:/gi, '').replace(/@import[^;]*;/gi, '');
  if (!/xmlns=/.test(t.slice(0, 300))) t = t.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  t = t.replace(/<svg\b[^>]*>/i, (m) => m + '<style>text{paint-order:stroke fill;stroke:#ffffff;stroke-width:7px;stroke-linejoin:round}</style>');   // white halo: lines never strike through a label
  const doc = new DOMParser().parseFromString(t, 'image/svg+xml');
  if (doc.querySelector('parsererror') || !doc.documentElement || doc.documentElement.nodeName.toLowerCase() !== 'svg') throw new AiError('parse', 'the SVG is not valid');
  return t;
}
async function callGeminiSvg({ apiKey, prompt, aspect = '1:1', model, signal }) {
  const keys = splitKeys(apiKey); if (!keys.length) throw aiFail('nokey');
  const [W, H] = SVG_SIZE[aspect] || SVG_SIZE['1:1'];
  const models = [...new Set([model || GEMINI_MODELS.fallbackText[0], getModel('gemini'), ...PROVIDERS.gemini.models.slice(0, 3).map((m) => m.id)].filter(Boolean))];   // drawing needs the strongest free Flash model first
  const ask = `Canvas: W=${W}, H=${H}.\nDraw this: ${prompt}`;
  let lastErr = null;
  const bud = gemAttemptBudget(3); // models x keys capped at 3 attempts total
  for (const mdl of models) {
    for (const k of keys) {
      try { return sanitizeSvg(await callGemini({ apiKey: k, model: mdl, prompt: ask, system: SVG_SYSTEM, maxTokens: 12000, signal, gemBudget: bud, zolai: { task: 'svg-diagram', module: 'ai-generate', allowSvg: true, maxOutputChars: 200000 } })); }
      catch (e) { if (e && (e.gemGate || e.name === 'AbortError' || ['daily', 'rate', 'perm', 'dead', 'budget'].includes(e.gemClass || ''))) throw e; lastErr = e; }
    }
  }
  throw lastErr || new AiError('http', 'drawing failed');
}
Object.defineProperty(exports,'callGeminiSvg',{enumerable:true,get:()=>callGeminiSvg});
Object.defineProperty(exports,'SVG_SIZE',{enumerable:true,get:()=>SVG_SIZE});
// v4.60: the list of image models this key can use, straight from Google (model names change over time)
async function listImageModels(apiKey) {
  if (!apiKey) throw aiFail('nokey');
  let res = null, lastErr = null;
  const bud = gemAttemptBudget(splitKeys(apiKey).length);
  for (const k of splitKeys(apiKey)) {
    gemSpend(bud);
    res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': String(k).replace(/[^\x21-\x7E]/g, '') } });
    if (res.ok) break; lastErr = await gemErrFromRes(res); gemCoolSet(k, lastErr.gemClass, lastErr.gemInfo); res = null;
    if (['daily', 'rate', 'perm'].includes(lastErr.gemClass)) break; // quota/permission: another key listing burns nothing useful
  }
  if (!res) throw lastErr || new AiError('nokey', 'API key missing');
  const j = await res.json();
  return (j.models || [])
    .filter((m) => /image|imagen/i.test(m.name || '') && (m.supportedGenerationMethods || []).some((x) => x === 'predict' || x === 'generateContent'))
    .map((m) => String(m.name).replace(/^models\//, ''));
}
Object.defineProperty(exports,'listImageModels',{enumerable:true,get:()=>listImageModels});
// ---- Gemini: several keys allowed (comma, space or new line between them). Each key has its own per-minute and daily quota. ----
const GEMINI_NOTE = {
  ar: 'حد جيمني المجاني لكل مشروع ولكل نموذج: 20 طلباً يومياً، و500 طلب يومياً لنموذج Gemini 3.5 Flash-Lite، و5 طلبات في الدقيقة. يتجدد يومياً عند منتصف الليل بتوقيت لوس أنجلوس. لزيادة الطلبات أنشئ 5 مشاريع في Google AI Studio وأنشئ مفتاحاً لكل مشروع، وافصل المفاتيح بفاصلة أو بسطر جديد. المفاتيح داخل المشروع الواحد تشترك في الحصة نفسها.',
  en: 'Free Gemini limit per project and per model: 20 requests a day, 500 a day for Gemini 3.5 Flash-Lite, and 5 a minute. It resets daily at midnight Los Angeles time. For more requests, create 5 projects in Google AI Studio and one key per project, then separate the keys with commas or new lines. Keys inside the same project share the same quota.'
};
Object.defineProperty(exports,'GEMINI_NOTE',{enumerable:true,get:()=>GEMINI_NOTE});
const splitKeys = (s) => [...new Set(String(s || '').split(/[\s,;،]+/).map((k) => k.trim()).filter(Boolean))];
const notifyUser = (msg, kind = '') => { try { window.dispatchEvent(new CustomEvent('apex:notify', { detail: { msg, kind } })); } catch (e) { /* ignore */ } };
window.addEventListener('apex:notify', (e) => { try { __r('js/components/ui.js').toast(e.detail.msg, e.detail.kind || ''); } catch (err) { /* ignore */ } });
const keyIdOf = (k) => { let h = 0; for (let j = 0; j < k.length; j++) h = (Math.imul(h, 31) + k.charCodeAt(j)) | 0; return (h >>> 0).toString(36) + k.length; };
/* No rlRefund: a fired attempt counts even if the reply is lost —
   the request may have reached Google. Honest counter only. */
const normalizeGeminiModel = (m) => {
  const s = String(m || '').replace(/\(.*?\)/g, '').trim().toLowerCase();
  if (!s) return GEMINI_MODELS.defaultText;
  const find = (re) => { const hit = GEMINI_MODELS.text.find((x) => re.test(x.id)); return hit ? hit.id : GEMINI_MODELS.defaultText; };
  // Hydrogen was an unavailable/incorrect API model id in earlier builds. Migrate it to a real Flash endpoint.
  if (/hydrogen|هيدروجين/.test(s)) return GEMINI_MODELS.fallbackText[0];
  if (/argon|أرجون|ارجون/.test(s)) return find(/argon/);
  if (/3\.5.*lite|lite.*3\.5/.test(s)) return find(/3\.5.*lite/);
  if (/3\.1.*lite|lite.*3\.1/.test(s)) return find(/3\.1.*lite/);
  if (/3\.8/.test(s) && /flash|فلاش/.test(s)) return find(/3\.8/);
  if (/2\.5/.test(s) && /flash|فلاش/.test(s)) return GEMINI_MODELS.fallbackText[0];
  return s.replace(/^models\//, '').replace(/\s+/g, '-');
};
const aiMsg = (ar, en) => (__r('js/services/i18n.js').getLang() === 'ar' ? ar : en);
// Gemini streaming: the reply arrives in pieces, so the connection never sits silent for minutes (mobile networks drop silent connections).
const imgParts = (images) => (Array.isArray(images) ? images : []).map((b) => ({ inlineData: { mimeType: 'image/jpeg', data: b } }));
async function callGeminiStream(o) { let { apiKey, model, prompt, maxTokens = 12000, signal, system = SYSTEM, onText, simple = false, images = [], meta = null, json = false } = o; zolaiBefore('gemini-stream', o); system = zolaiSystem(system, o); onText = ZG() ? ZG().safeOnText(onText, { maxChars: Math.min(600000, Math.max(200000, maxTokens * 8)) }) : onText;
  if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
  const ctl = new AbortController(); const link = () => ctl.abort();
  if (signal) signal.addEventListener('abort', link, { once: true });
  const modelId = normalizeGeminiModel(model);
  let webOn = false; try { webOn = localStorage.getItem('apex_ai_web') === '1'; } catch (e) { /* ignore */ }
  const srcs = [];
  let idle = 0; let idleHit = false; let gotHeaders = false; let text = ''; let finish = ''; let broken = false; let block = '';
  // Before the headers arrive a thinking model can take a while; once data flows, a silent stream is treated as dead.
  const kick = () => { clearTimeout(idle); idle = setTimeout(() => { idleHit = true; ctl.abort(); }, gotHeaders ? 120000 : 210000); }; // pre-headers ceiling covers central-gate admission wait (<=90s) + thinking
  const netErr = (msg) => { const err = new AiError('network', msg); err.noResponse = !gotHeaders; return err; };
  try {
    kick();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:streamGenerateContent?alt=sse`;
    // thinkingLevel 'low' keeps thinking from using up the time and output budget; if Google rejects the field, retry once without it.
    const fullBody = (withThinking) => ({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: prompt }, ...imgParts(images)] }],
        generationConfig: { maxOutputTokens: Math.max(maxTokens, 16384), ...(withThinking && Object.keys(thinkCfg(modelId)).length ? { thinkingConfig: thinkCfg(modelId) } : {}), ...((json || system === SYSTEM) ? { responseMimeType: 'application/json' } : {}) } });
    // Simple: no system instruction, no JSON mode, no thinking settings. The instructions are added to the text itself.
    // v4.20: the simple request also sends an explicit output cap. Without it Gemini used its small default and the reply was cut after a couple of lines.
    const simpleCap = Math.min(Math.max(maxTokens, 16384), /gemini-(?:2\.5|[3-9])/.test(modelId) ? 65536 : 32768);
    const simpleBody = (wt) => ({ contents: [{ role: 'user', parts: [{ text: system + '\n\n' + prompt }, ...imgParts(images)] }], generationConfig: { maxOutputTokens: simpleCap, ...(wt && Object.keys(thinkCfg(modelId)).length ? { thinkingConfig: thinkCfg(modelId) } : {}) } });
    // Google Search grounding (Gemini REST tool): only for the text chat when the student turned it on. JSON mode is not combined with tools.
    const withTools = (b, on) => { if (on) { b.tools = [{ google_search: {} }]; if (b.generationConfig) delete b.generationConfig.responseMimeType; } return b; };
    const send = (withThinking, useWeb = webOn) => { gemSpend(o.gemBudget); rlBump('gemini#' + keyIdOf(gemCleanKey(apiKey)) + '|' + modelId); return fetch(url, {
      method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': gemCleanKey(apiKey) },
      body: JSON.stringify(withTools(simple ? simpleBody(withThinking) : fullBody(withThinking), useWeb))
    }); };
    let res = await send(true);
    // If this key or model refuses the search tool, retry once without it instead of failing the answer.
    if (!res.ok && webOn) { const eW = await readGemErr(res.clone()); if (res.status === 400 && /tool|search|ground|google/i.test(eW.msg)) { webOn = false; res = await send(true, false); } }
    gotHeaders = true; kick();
    if (!res.ok) {
      const err = await gemErrFromRes(res); gemCoolSet(gemCleanKey(apiKey), err.gemClass, err.gemInfo);
      if (err.gemClass !== 'bad' || !/think|unknown|invalid/i.test(err.message)) throw err;
      res = await send(false); gotHeaders = true; kick();
      if (!res.ok) throw await gemErrFromRes(res);
    }
    if (!res.body || !res.body.getReader) { // browsers without streaming bodies: read the whole SSE text at once
      const all = await res.text(); if (all.length > 2 * 1024 * 1024) throw new AiError('parse', 'Zolai rejected oversized Gemini stream');
      for (const ln of all.split('\n')) { const l = ln.trim(); if (!l.startsWith('data:')) continue; try { const j = JSON.parse(l.slice(5)); if (j.candidates?.[0]?.finishReason) finish = j.candidates[0].finishReason; if (j.promptFeedback?.blockReason) block = j.promptFeedback.blockReason; for (const p of (j.candidates?.[0]?.content?.parts || [])) if (!p.thought && p.text) text += p.text; } catch (e) { /* ignore */ } }
      text = zolaiValidate(text, o); if (onText) onText(text); if (!text.trim()) throw gemParseErr(finish, block); zolaiAttribution('Gemini', o); return text;
    }
    const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = '';
    if (onText) onText('');
    // v4.22: each SSE line is handled here; the last line (no newline after it) and the decoder's last bytes are handled after the stream ends (they were dropped before, so the final word went missing).
    const eat = (line) => {
      if (!line.startsWith('data:')) return;
      let j; try { j = JSON.parse(line.slice(5)); } catch (e) { return; }
      if (j.candidates?.[0]?.finishReason) finish = j.candidates[0].finishReason;
      if (j.promptFeedback?.blockReason) block = j.promptFeedback.blockReason;
      for (const p of (j.candidates?.[0]?.content?.parts || [])) if (!p.thought && p.text) text += p.text;
      if (text.length > 600000) throw new AiError('parse', 'Zolai rejected oversized Gemini stream');
      for (const gc of (j.candidates?.[0]?.groundingMetadata?.groundingChunks || [])) { const w = gc && gc.web; const uri = w && ZG() ? ZG().safeUrl(w.uri, 'href') : (w && w.uri); if (uri && /^https:\/\//i.test(uri) && !srcs.some((x) => x.uri === uri)) srcs.push({ uri, title: String(w.title || w.domain || uri).replace(/[<>"]/g, '').slice(0, 240) }); }
      if (onText) onText(text);
    };
    for (;;) {
      const { done, value } = await reader.read(); kick();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
        eat(line);
      }
    }
    buf += dec.decode();
    for (const ln of buf.split('\n')) eat(ln.trim());
    buf = '';
  } catch (e) {
    // v4.45: the connection dropped (or went silent) after a real part of the reply had arrived: keep it. The caller treats a reply with no finish reason as cut and asks only for the rest.
    if (e && e.gemGate) throw e; // v10 gate stop: no model/key fallback burn
    const userStop = !!(signal && signal.aborted);
    if (!userStop && !(e instanceof AiError) && gotHeaders && text.trim().length > 300) { broken = !finish; } // a finish reason already seen = the reply was complete, only the closing of the connection failed
    else {
      if (idleHit) throw netErr('timeout');
      if (e instanceof AiError) throw e;
      if (userStop) throw e;
      if (e && e.name === 'AbortError') throw e;
      throw netErr(((e && (e.name + ': ' + e.message)) || 'network error').slice(0, 160));
    }
  } finally { clearTimeout(idle); if (signal) signal.removeEventListener('abort', link); }
  if (!text.trim()) throw gemParseErr(finish, block);
  text = zolaiValidate(text, o);
  if (srcs.length) text = text.replace(/\s+$/, '') + '\n\nالمصادر / Sources:\n' + srcs.slice(0, 6).map((x, i) => (i + 1) + '. ' + x.title + ' — ' + x.uri).join('\n');
  zolaiAttribution('Gemini', { ...o, sourceRefs: [...(o.sourceRefs || []), ...srcs.map((x, i) => ({ id: 'WEB' + (i + 1), title: x.title, url: x.uri }))] });
  if (meta) { meta.set = true; meta.finish = finish; meta.broken = broken; } // v4.25: how this reply ended
  if (broken && !meta) notifyUser(aiMsg('انقطع الاتصال قبل اكتمال الرد؛ هذا ما وصل منه.', 'The connection dropped before the reply was complete; this is what arrived.'), 'err');
  // v4.20: a reply stopped by the output limit is shown, but the user is told it is incomplete (it used to pass as a full answer)
  if (finish === 'MAX_TOKENS') notifyUser(aiMsg('الرد توقف عند حد الطول. اطلب «أكمل» للمتابعة.', 'The reply hit the length limit. Ask "continue" to get the rest.'), 'err');
  return text;
}
// Gemini Interactions API (the newer endpoint Google's own examples use): POST /v1beta/interactions, answer text in steps[].content[].text.
const interactionText = (j) => { const out = []; for (const st of (Array.isArray(j && j.steps) ? j.steps : [])) { if (st && st.type === 'model_output') for (const c of (st.content || [])) if (c && typeof c.text === 'string' && !c.thought) out.push(c.text); } if (!out.length && j && typeof j.output_text === 'string') out.push(j.output_text); return out.join(''); };
async function callGeminiInteractions(o) { let { apiKey, model, prompt, maxTokens = 12000, signal, system = SYSTEM, onText, timeoutMs = 240000 } = o; zolaiBefore('gemini-interactions', o); // ceiling covers gate admission wait system = zolaiSystem(system, o); onText = ZG() ? ZG().safeOnText(onText, { maxChars: Math.min(600000, Math.max(200000, maxTokens * 8)) }) : onText;
  if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
  const ctl = new AbortController(); let timedOut = false; const link = () => ctl.abort();
  if (signal) signal.addEventListener('abort', link, { once: true });
  const tm = setTimeout(() => { timedOut = true; ctl.abort(); }, timeoutMs);
  try {
    let res;
    try {
      gemSpend(o.gemBudget); rlBump('gemini#' + keyIdOf(String(apiKey).replace(/[^\x21-\x7E]/g, '')) + '|' + normalizeGeminiModel(model));
      res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': String(apiKey).replace(/[^\x21-\x7E]/g, '') },
        body: JSON.stringify({ model: normalizeGeminiModel(model), system_instruction: system, input: prompt, generation_config: { max_output_tokens: Math.max(maxTokens, 16384) } })
      });
    } catch (e) {
      if (e && e.gemGate) throw e; // v10 gate stop stays honest
      if (timedOut) throw new AiError('network', 'timeout');
      if (signal && signal.aborted) throw e;
      throw aiFail('network', ((e && (e.name + ': ' + e.message)) || '').slice(0, 160));
    }
    if (!res.ok) { const e = await gemErrFromRes(res); gemCoolSet(String(apiKey).replace(/[^\x21-\x7E]/g, ''), e.gemClass, e.gemInfo); throw e; }
    const j = await res.json().catch(() => ({}));
    const text = interactionText(j);
    if (!text.trim()) throw gemParseErr('', j.promptFeedback?.blockReason || '');
    const out = zolaiValidate(text, o); if (onText) onText(out); zolaiAttribution('Gemini', o); return out;
  } finally { clearTimeout(tm); if (signal) signal.removeEventListener('abort', link); }
}
async function callGeminiPool(o) { const { apiKey, model, prompt, maxTokens = 12000, signal, system = SYSTEM, onText, onStatus, images = [], keyIndex = null, cont = false, json = false } = o;
  const keys = splitKeys(apiKey || getKey('gemini'));
  if (!keys.length) throw aiFail('nokey');
  const bud = o.gemBudget || gemAttemptBudget(6); // whole action: models+keys+continuation+discovery
  const ar = aiMsg(true, false);
  const mid = normalizeGeminiModel(model); const rpd = geminiRpd(mid);
  const ck = (k) => 'gemini#' + k + '|' + mid;
  // Use the key with the most requests left today; each key also has its own per-minute queue.
  // The daily counter belongs to the key itself (fingerprint), not to its position in the list: replacing a key must not inherit the old key's count.
  const keyId = (k) => { let h = 0; for (let j = 0; j < k.length; j++) h = (Math.imul(h, 31) + k.charCodeAt(j)) | 0; return (h >>> 0).toString(36) + k.length; };
  const ranked = keys.map((k, i) => ({ i, k, id: keyId(k), left: gemLeftToday(k, mid).left })).sort((x, y) => y.left - x.left || x.i - y.i);
  // keyIndex given (several keys, slide generation): take the next key in turn, unless it has no requests left today
  const turn = keyIndex != null && keys.length > 1 ? ranked.find((x) => x.i === keyIndex % keys.length) : null;
  let pick = turn || ranked[0];
  // A dead key (401: deleted/disabled service account, revoked key) must not poison the pool:
  // try the remaining keys before failing. Verified against Google 2026-12-19 (ACCOUNT_STATE_INVALID).
  const keyOrder = [pick, ...ranked.filter((x) => x !== pick)];
  let lastKeyErr = null;
  for (const _pk of keyOrder) { pick = _pk; try {
  if (rlDayCount(ck(pick.id)).count >= rpd) { lastKeyErr = mkGemErr('daily', { msg: 'local daily budget ' + rpd }); continue; } // stop before burning request 501
  if (onStatus) onStatus(aiMsg('جاري الاتصال بجيمني...', 'Connecting to Gemini...'));
  /* Pacing + per-key counting are central (apex-gemini-gate wraps
     fetch: 5/min, 500/day). No second reserve here: it double-counted
     and double-waited. Per-model count is bumped per fired attempt. */
  if (onStatus) onStatus(aiMsg('جاري كتابة الرد...', 'Writing the reply...'));
  let text; let lastErr; let usedModel = null; let genErr = null;
  // Model fallback: Hydrogen is new and is often overloaded, unavailable for a project, or out of quota. Try the next model instead of failing.
  const wanted = normalizeGeminiModel(model);
  const modelsToTry = [wanted, ...[...new Set(GEMINI_MODELS.fallbackText)].filter((m) => m !== wanted).sort((a, b) => (/flash-lite/.test(b) ? 1 : 0) - (/flash-lite/.test(a) ? 1 : 0))]; /* fallback: lite (500/day) before flash (20/day) */
  for (let mi = 0; mi < modelsToTry.length && usedModel === null; mi++) {
    const mdl = modelsToTry[mi];
    if (mi > 0 && onStatus) onStatus(aiMsg(`لم يستجب النموذج السابق، أجرّب ${mdl}...`, `Previous model failed, trying ${mdl}...`));
    try {
      const meta = {};
      const viaGenerate = async () => {
        try {
          return await callGeminiStream({ apiKey: pick.k, model: mdl, prompt, maxTokens, signal, system, onText, simple: true, images, meta, json, gemBudget: bud, zolai: o.zolai, sourceRefs: o.sourceRefs });
        } catch (e) {
          if (!(e && (e.gemClass === 'bad' || e.code === 'parse' || (e.code === 'http' && e.status === 400)))) throw e;
          if (onStatus) onStatus(aiMsg('إعادة المحاولة بالصيغة الكاملة...', 'Retrying with the full request...'));
          return await callGeminiStream({ apiKey: pick.k, model: mdl, prompt, maxTokens, signal, system, onText, images, meta, json, gemBudget: bud, zolai: o.zolai, sourceRefs: o.sourceRefs });
        }
      };
      try { text = await viaGenerate(); }
      catch (e) { genErr = e; throw e; } // Interactions is tried once, after every generateContent model has failed (last fallback)
      if (cont === 'split' && meta.set && (meta.finish === 'MAX_TOKENS' || meta.finish === '' || meta.finish === 'OTHER') && text) {
        // v4.21: like the slide generator: do not stitch a continuation; hand the partial text back so only the uncovered source is asked again
        const ce = new AiError('cut', 'reply cut (' + (meta.finish || 'no finish reason') + ')'); ce.partial = text; throw ce;
      }
      if (cont && cont !== 'split' && meta.set && (meta.finish === 'MAX_TOKENS' || meta.finish === '' || meta.finish === 'OTHER') && text) {
        // v4.25: the reply was cut (length limit or dropped connection): ask once for the rest, from where it stopped
        if (onStatus) onStatus(aiMsg('الرد انقطع، أكمله...', 'The reply was cut, continuing...'));
        // v4.26: the continuation rotates over the other keys and the fallback model: a busy (503) or rate-limited (429) key no longer stops the rest of the answer.
        let got = false; let contErr = '';
        const altModel = modelsToTry.find((x) => x !== mdl) || mdl;
        const altKey = ranked.find((x) => x.k !== pick.k) || pick;
        const tries = [{ k: pick, m: mdl }, { k: altKey, m: mdl }]; // continuation: 2 tries max, same budget
        for (let attempt = 0; attempt < tries.length && !got; attempt++) {
          const tr = tries[attempt];
          if (attempt > 0) await sleep(4000, signal);
          try {
          const more = await callGeminiStream({ gemBudget: bud, apiKey: tr.k.k, model: tr.m, prompt: prompt + '\n\nYOUR ANSWER SO FAR (it was cut off). Continue it exactly from where it stopped. Do not repeat anything already written and do not start over:\n"""\n' + text.slice(-5000) + '\n"""', maxTokens, signal, system, simple: true, images: [], zolai: o.zolai, sourceRefs: o.sourceRefs });
            text = text + more; got = true;
          } catch (e) { if (e && e.name === 'AbortError') throw e; contErr = String((e && (e.status ? 'HTTP ' + e.status + ' ' : '') + (e.message || e.code)) || '').slice(0, 120); console.warn('continue failed', e); }
        }
        if (!got) text += '\n\n' + aiMsg('(الرد انقطع هنا. اضغط «اسأل» لإكماله.' + (contErr ? ' السبب: ' + contErr : '') + ')', '(The reply was cut here. Press Ask to get the rest.' + (contErr ? ' Reason: ' + contErr : '') + ')');
      }
      if (meta.broken && !cont) notifyUser(aiMsg('انقطع الاتصال قبل اكتمال الرد؛ هذا ما وصل منه. أعد المحاولة للباقي.', 'The connection dropped before the reply was complete; this is what arrived. Try again for the rest.'), 'err');
      usedModel = mdl;
    } catch (e) {
      lastErr = e; console.warn('Gemini model failed:', mdl, e && e.message);
      if (e && (e.name === 'AbortError' || e.code === 'nokey' || e.code === 'cut' || e.zolai || e.local)) throw e;
      if (e && (e.gemClass === 'dead' || e.gemClass === 'daily' || e.gemClass === 'rate' || e.gemClass === 'perm' || e.code === 'auth')) break; // key/quota problem: stop wasting models on it, try the next key
      if (signal && signal.aborted) throw e;
    }
  }
  if (usedModel === null && genErr && ['bad', 'model'].includes(genErr.gemClass || '')) {
    // v5.205: every configured model unavailable -> discover what this key can use and retry once.
    const found = await discoverGeminiModel(pick.k, bud);
    if (found && !modelsToTry.includes(found)) {
      if (onStatus) onStatus(aiMsg(`النموذج غير متاح لمفتاحك، وجدت ${found} وأجرّبه...`, `Model unavailable for your key; trying discovered ${found}...`));
      try { text = await callGeminiStream({ apiKey: pick.k, model: found, prompt, maxTokens, signal, system, onText, simple: true, images, json, gemBudget: bud, zolai: o.zolai, sourceRefs: o.sourceRefs }); usedModel = found; setModel(found, 'gemini'); }
      catch (e2) { if (e2 && e2.name === 'AbortError') throw e2; lastErr = e2; }
    }
  }
  if (usedModel === null && genErr && !(images && images.length) && (['bad', 'model', 'parse'].includes(genErr.gemClass || '') || ['http', 'parse'].includes(genErr.code))) {
    if (onStatus) onStatus(aiMsg('أجرّب واجهة Interactions كملاذ أخير...', 'Trying the Interactions API as a last fallback...'));
    try { text = await callGeminiInteractions({ apiKey: pick.k, model: wanted, prompt, maxTokens, signal, system, onText, gemBudget: bud, zolai: o.zolai, sourceRefs: o.sourceRefs }); usedModel = wanted; }
    catch (e2) { if (e2 && e2.name === 'AbortError') throw e2; lastErr = (e2 && e2.code === 'parse') ? genErr : e2; }
  }
  if (usedModel === null) {
    lastKeyErr = lastErr;
    if (lastErr && (lastErr.code === 'auth' || lastErr.code === 'rate' || ['dead', 'daily', 'rate', 'perm'].includes(lastErr.gemClass || '')) && keyOrder.length > 1 && bud.left > 0) { if (onStatus) onStatus(aiMsg('هذا المفتاح لم يعمل، أجرّب المفتاح التالي...', 'That key failed, trying the next key...')); continue; }
    throw lastErr || aiFail('http');
  }
  if (usedModel !== wanted) notifyUser(aiMsg(`النموذج ${wanted} غير متاح الآن، استُخدم ${usedModel}.`, `${wanted} is unavailable right now; used ${usedModel}.`));
  const leftInfo = gemLeftToday(pick.k, usedModel); const left = leftInfo.left; const leftRpd = leftInfo.rpd;
  const label = keys.length > 1 ? (ar ? ` ${pick.i + 1} من ${keys.length}` : ` ${pick.i + 1} of ${keys.length}`) : '';
  notifyUser(ar ? `مفتاح جيمني${label} (${usedModel}): باقي ${left} من ${leftRpd} طلباً اليوم — محاولات هذا الطلب ${bud.used}. يتجدد يومياً.` : `Gemini key${label} (${usedModel}): ${left} of ${leftRpd} requests left today — this action used ${bud.used} attempt(s). Resets daily.`, 'ok');
  return text;
  } catch (e) { if (e && e.name === 'AbortError') throw e; lastKeyErr = e; if (!(e && bud.left > 0 && (e.code === 'auth' || e.code === 'rate' || ['dead', 'daily', 'rate', 'perm'].includes(e.gemClass || '')))) throw e; }
  }
  throw lastKeyErr || aiFail('http');
}
// v5.205 model discovery: if the configured model id is unavailable for
// this key/region/plan, ask Google which generateContent Flash models the
// key can actually use, pick a free-tier-friendly one (never auto-pick a
// paid/argon/pro model), save it, and tell Fariss it switched.
async function discoverGeminiModel(apiKey, budget) {
  const key = gemKeyList(apiKey || getKey('gemini'))[0]; if (!key) return null;
  try { gemSpend(budget);
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 20000);
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key }, signal: ctl.signal });
    clearTimeout(tm); if (!res.ok) return null;
    const j = await res.json().catch(() => ({}));
    const ids = (j.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter((id) => /gemini/i.test(id) && /flash/i.test(id) && !/tts|image|live|embedding|argon|pro/i.test(id));
    ids.sort((a, b) => (/lite/i.test(b) - /lite/i.test(a)) || b.localeCompare(a));
    return ids[0] || null;
  } catch (e) { return null; }
}
// Connection test: one plain request ("مرحبا") with the first key, same shape as AI Studio. Returns the reply or the exact error.
async function geminiPing({ apiKey, model } = {}) {
  const keys = gemKeyList(apiKey || getKey('gemini'));
  const ar = aiMsg(true, false);
  if (!keys.length) return { ok: false, ms: 0, text: aiFailureText('nokey') };
  const id = normalizeGeminiModel(model || getModel('gemini'));
  const t0 = Date.now();
  const tc = thinkCfg(id);
  const body = { contents: [{ role: 'user', parts: [{ text: 'Reply with exactly: OK' }] }], generationConfig: { maxOutputTokens: 256, ...(Object.keys(tc).length ? { thinkingConfig: tc } : {}) } };
  const bud = gemAttemptBudget(keys.length + 2); // ping + discovery + retest/interactions, capped
  try {
    const res = await gemFetch(keys.join(','), (k) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(id)}:generateContent`, { method: 'POST', signal: AbortSignal.timeout ? AbortSignal.timeout(30000) : undefined, headers: { 'content-type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify(body) }), { rounds: 1, model: id, budget: bud }); // v5.205: ping must not hang forever
    const j = await res.json().catch(() => ({}));
    const text = (j.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
    if (text) clearKeyDead('gemini');
    return { ok: !!text, ms: Date.now() - t0, text: `[${id}] generateContent: ${text ? '✔ ' + text.slice(0, 80) : (ar ? 'رد فارغ' : 'empty reply')}` };
  } catch (e) {
    // v5.205: model unavailable for this key -> discover a working Flash model, save it, retest once.
    if (e && (e.gemClass === 'bad' || e.gemClass === 'model')) {
      const found = await discoverGeminiModel(keys.join(','), bud);
      if (found && found !== id) {
        try {
          const tc2 = thinkCfg(found);
          const res2 = await gemFetch(keys.join(','), (k) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(found)}:generateContent`, { method: 'POST', signal: AbortSignal.timeout ? AbortSignal.timeout(30000) : undefined, headers: { 'content-type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify({ contents: body.contents, generationConfig: { maxOutputTokens: 256, ...(Object.keys(tc2).length ? { thinkingConfig: tc2 } : {}) } }) }), { rounds: 1, model: found, budget: bud });
          const j2 = await res2.json().catch(() => ({}));
          const text2 = (j2.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
          if (text2) { setModel(found, 'gemini'); return { ok: true, ms: Date.now() - t0, text: `[${found}] generateContent: ✔ ${text2.slice(0, 60)} — ` + (ar ? `النموذج ${id} غير متاح لمفتاحك، بدّلته تلقائيًا إلى ${found} وحفظته.` : `${id} is unavailable for your key; switched to ${found} and saved it.`) }; }
        } catch (e3) { /* fall through */ }
      }
    }
    // Interactions is only a last fallback (new AQ. keys); otherwise report the classified generateContent error.
    if (e && (e.gemClass === 'bad' || e.gemClass === 'model')) {
      try { const t = await callGeminiInteractions({ apiKey: keys[0], model: id, prompt: 'Reply with exactly: OK', maxTokens: 256, gemBudget: bud }); if (t.trim()) return { ok: true, ms: Date.now() - t0, text: `[${id}] Interactions: ✔ ${t.slice(0, 80)}` }; } catch (e2) { /* fall through to the classified error */ }
    }
    if (e && e.gemClass === 'dead') markKeyDead('gemini'); // 403 perm/quota NEVER marks the key dead
    return { ok: false, ms: Date.now() - t0, text: `[${id}] ✖ ${(e && e.message) || e} (${bud.used} attempt(s))`.slice(0, 300) };
  }
}
// Console helper for a live-key test: apexSelfTest() or apexSelfTest('key1 key2', '<model-id>').
async function apexSelfTest(rawKeys, model) {
  const keys = gemKeyList(rawKeys || getKey('gemini'));
  const id = normalizeGeminiModel(model || getModel('gemini'));
  const rows = []; const bud = gemAttemptBudget(keys.length);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i]; const t0 = Date.now();
    try {
      gemSpend(bud); rlBump('gemini#' + keyIdOf(k) + '|' + id);
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(id)}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Reply with exactly: OK' }] }], generationConfig: { maxOutputTokens: 256, ...(Object.keys(thinkCfg(id)).length ? { thinkingConfig: thinkCfg(id) } : {}) } }) });
      if (res.ok) {
        const j = await res.json().catch(() => ({}));
        const txt = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
        rows.push({ key: i + 1, status: 200, class: 'ok', ms: Date.now() - t0, hint: txt ? 'المفتاح يعمل' : 'رد فارغ — جرّب نموذجًا آخر' });
      } else {
        const info = await readGemErr(res); const cls = classifyGem(info);
        gemCoolSet(k, cls, info); rows.push({ key: i + 1, status: info.status, class: cls, ms: Date.now() - t0, hint: mkGemErr(cls, info).message.slice(0, 180) });
      }
    } catch (e) { rows.push({ key: i + 1, status: 0, class: 'net', ms: Date.now() - t0, hint: String((e && e.message) || e).slice(0, 160) }); }
  }
  try { console.table(rows); } catch (e) { console.log(rows); }
  return rows;
}
if (typeof window !== 'undefined') window.apexSelfTest = apexSelfTest;
Object.defineProperty(exports,'GEMINI_MODELS',{enumerable:true,get:()=>GEMINI_MODELS});
Object.defineProperty(exports,'aiFailureText',{enumerable:true,get:()=>aiFailureText});
Object.defineProperty(exports,'classifyHttpStatus',{enumerable:true,get:()=>classifyHttpStatus});
Object.defineProperty(exports,'FREE_PROVIDERS',{enumerable:true,get:()=>FREE_PROVIDERS});
Object.defineProperty(exports,'getFreeConsent',{enumerable:true,get:()=>getFreeConsent});
Object.defineProperty(exports,'setFreeConsent',{enumerable:true,get:()=>setFreeConsent});
Object.defineProperty(exports,'freeConsentOn',{enumerable:true,get:()=>freeConsentOn});
Object.defineProperty(exports,'localSlidesFromText',{enumerable:true,get:()=>localSlidesFromText});
Object.defineProperty(exports,'localCardsFromText',{enumerable:true,get:()=>localCardsFromText});
Object.defineProperty(exports,'geminiPing',{enumerable:true,get:()=>geminiPing});
Object.defineProperty(exports,'discoverGeminiModel',{enumerable:true,get:()=>discoverGeminiModel});
Object.defineProperty(exports,'gemFetch',{enumerable:true,get:()=>gemFetch});
Object.defineProperty(exports,'gemAttemptBudget',{enumerable:true,get:()=>gemAttemptBudget});
Object.defineProperty(exports,'gemLeftToday',{enumerable:true,get:()=>gemLeftToday});
Object.defineProperty(exports,'assembleChunkedResults',{enumerable:true,get:()=>assembleChunkedResults});
Object.defineProperty(exports,'gemKeyList',{enumerable:true,get:()=>gemKeyList});
Object.defineProperty(exports,'thinkCfg',{enumerable:true,get:()=>thinkCfg});
Object.defineProperty(exports,'apexSelfTest',{enumerable:true,get:()=>apexSelfTest});
// OpenAI-compatible keyless endpoints (public, CORS-open). Used directly and as the 'auto' fallback chain.
async function callOpenAICompat(url, o) { let { model, prompt, signal, maxTokens = 4000, system = SYSTEM, apiKey = '', images = [] } = o; zolaiBefore('provider-call', o); system = zolaiSystem(system, o);
  let res;
  try {
    res = await fetch(url, { method: 'POST', signal, headers: apiKey ? { 'content-type': 'application/json', authorization: 'Bearer ' + String(apiKey).replace(/[^\x21-\x7E]/g, '') } : { 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: maxTokens, stream: false, ...(apiKey ? { temperature: 0.2 } : {}), messages: [{ role: 'system', content: system }, { role: 'user', content: images && images.length ? [{ type: 'text', text: prompt }, ...images.map((b) => ({ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + b } }))] : prompt }] }) });
  } catch (e) { if (e.name === 'AbortError') throw e; throw aiFail('network', ((e && (e.name + ': ' + e.message)) || '').slice(0, 160)); }
  if (!res.ok) throw await httpError(res);
  let j; try { j = await res.json(); } catch (e) { throw aiFail('parse'); }
  const c = j.choices?.[0]?.message?.content;
  const text = typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => x?.text || '').join('') : '';
  if (!text.trim()) throw aiFail('parse');
  const out = zolaiValidate(text, o); zolaiAttribution('AI provider', o); return out;
}
const callPollinations = (o) => callOpenAICompat('https://text.pollinations.ai/openai/chat/completions', { ...o, model: o.model && o.model !== 'auto' ? o.model : 'openai-fast' });
const callKeyless = (o) => callOpenAICompat('https://keylessai.thryx.workers.dev/v1/chat/completions', { ...o, model: o.model && o.model !== 'auto' ? o.model : 'gpt-4o-mini' });
async function callAuto(o) {
  const step = async (fn, ms) => {
    const ctl = new AbortController(); const link = () => ctl.abort(); if (o.signal) o.signal.addEventListener('abort', link, { once: true }); const tm = setTimeout(() => ctl.abort(), ms);
    try { return await fn({ ...o, signal: ctl.signal }); }
    catch (e) { if (e.name === 'AbortError' && !(o.signal && o.signal.aborted)) throw new AiError('network', 'timeout'); throw e; }
    finally { clearTimeout(tm); if (o.signal) o.signal.removeEventListener('abort', link); }
  };
  // Strongest free (no key) models first; weakest last. A Puter sign-in failure skips the other Puter models.
  let puterBlocked = false;
  const puterStep = (model, ms) => async () => { if (puterBlocked) throw new AiError('auth', 'puter skipped'); try { return await step((x) => callPuter({ ...x, model }), ms); } catch (e) { if (e && e.code === 'auth') puterBlocked = true; throw e; } };
  // 1) any provider the user already added a key for (strongest first), 2) free keyless ones (Pollinations first: the one that works), 3) Puter last.
  const keyed = ['anthropic', 'gemini', 'groq', 'openrouter', 'cerebras', 'mistral'].filter((k) => getKey(k)).map((k) => () => step((x) => (k === 'gemini' ? dispatchModel({ ...x, provider: k, apiKey: getKey(k), model: getModel(k) }) : rlReserve(k, x.signal).then(() => dispatchModel({ ...x, provider: k, apiKey: getKey(k), model: getModel(k) }))), 90000));
  // v5.153: free destinations join ONLY with explicit per-destination consent.
  const free = [];
  if (freeConsentOn('pollinations')) free.push(() => step((x) => callPollinations({ ...x, model: 'openai' }), 45000), () => step((x) => callPollinations({ ...x, model: 'openai-fast' }), 45000));
  if (freeConsentOn('keyless')) free.push(() => step((x) => callKeyless({ ...x, model: 'gpt-4o' }), 20000), () => step((x) => callKeyless({ ...x, model: 'gpt-4o-mini' }), 20000));
  if (freeConsentOn('puter')) free.push(puterStep('claude-sonnet-4-5', 40000), puterStep('deepseek-chat', 40000), puterStep('gpt-5-nano', 40000));
  const chain = [...keyed, ...free];
  if (!chain.length) throw aiFail('consent');
  let last;
  for (const fn of chain) {
    try { return await fn(); } catch (e) { if (e.name === 'AbortError') throw e; last = e; }
  }
  if (last && /[\u0600-\u06FF]/.test(last.message || '')) throw last;
  throw aiFail(last && last.code === 'rate' ? 'rate' : 'network', last && last.message);
}
let puterLoading = null;
function loadPuter() {
  if (globalThis.puter && globalThis.puter.ai) return Promise.resolve(globalThis.puter);
  if (puterLoading) return puterLoading;
  puterLoading = new Promise((resolve, reject) => {
    const sc = document.createElement('script'); sc.src = 'https://js.puter.com/v2/';
    sc.onload = () => (globalThis.puter && globalThis.puter.ai ? resolve(globalThis.puter) : reject(aiFail('network', 'Puter')));
    sc.onerror = () => { puterLoading = null; sc.remove(); reject(aiFail('network', 'Puter')); };
    document.head.appendChild(sc);
  });
  return puterLoading;
}
// Puter.js: no API key, no subscription (the "user pays" model: Puter's free account covers usage). Needs internet.
async function callPuter(o) { let { model, prompt, signal, system = SYSTEM } = o; zolaiBefore('puter-call', o); system = zolaiSystem(system, o);
  const puter = await loadPuter();
  if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
  let r;
  try {
    r = await Promise.race([puter.ai.chat([{ role: 'system', content: system }, { role: 'user', content: prompt }], { model }),
      new Promise((_, rej) => { if (signal) signal.addEventListener('abort', () => rej(new DOMException('Aborted', 'AbortError')), { once: true }); })]);
  } catch (e) {
    if (e && e.name === 'AbortError') throw e;
    const m = (e && (e.message || e.error?.message || e.error || e.code)) || ''; const ms = String(m);
    if (/auth|sign|login|denied|cancel|401|403/i.test(ms) || (e && e.code === 'auth_failed')) throw new AiError('auth', ms);
    if (/429|rate|limit|quota|usage/i.test(ms)) throw new AiError('rate', ms);
    if (/model|404|not found/i.test(ms)) throw new AiError('model', ms);
    throw aiFail(classifyHttpStatus(0, ms), ms);
  }
  const c = r?.message?.content ?? r?.content ?? r;
  const text = typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => (typeof x === 'string' ? x : x?.text || '')).join('') : (typeof r?.toString === 'function' && r.toString() !== '[object Object]' ? r.toString() : '');
  if (!text.trim()) throw aiFail('parse');
  const out = zolaiValidate(text, o); zolaiAttribution('Puter', o); return out;
}
async function listPuterModels() {
  try {
    const puter = await loadPuter(); const l = await puter.ai.listModels();
    const ids = (Array.isArray(l) ? l : []).map((x) => (typeof x === 'string' ? x : x?.id)).filter(Boolean);
    return ids.filter((id) => !/image|tts|stt|whisper|embed|video|dall|moderation|audio|ocr/i.test(id)).slice(0, 80);
  } catch (e) { return []; }
}
async function callMuseRelay(o) {
  const relay = window.ApexMuseRelay;
  if (!relay || !relay.askText) throw aiFail('nokey');
  const prompt = '[مهمة ميزة داخل APEX — نفّذها وأعد النتيجة فقط بالصيغة المطلوبة في التعليمات، بلا مقدمات]\n\n' + (o.system ? o.system + '\n\n' : '') + String(o.prompt || '');
  try {
    return await relay.askText(prompt, { images: o.images || [], signal: o.signal, onStatus: o.onStatus, timeoutMs: 15 * 60 * 1000 });
  } catch (e) {
    if (e && e.name === 'AbortError') throw e;
    const err = new AiError(e && e.code === 'muse-unlinked' ? 'nokey' : 'network', (e && e.message) || 'muse');
    err.message = (e && e.message) || err.message; throw err;
  }
}
const dispatchModel = ({ provider, ...rest }) => {
  if (provider === 'muse') return callMuseRelay(rest);
  if (FREE_PROVIDERS.includes(provider) && !freeConsentOn(provider)) return Promise.reject(aiFail('consent', PROVIDERS[provider].label));
  return provider === 'anthropic' ? callClaude(rest) : provider === 'puter' ? callPuter(rest) : provider === 'pollinations' ? callPollinations(rest) : provider === 'keyless' ? callKeyless(rest) : provider === 'auto' ? callAuto(rest) : PROVIDERS[provider] && PROVIDERS[provider].base ? callOpenAICompat(PROVIDERS[provider].base, rest) : callGeminiPool(rest);
};

// Per-provider queue: one request at a time, minimum gap, per-minute window and a daily counter (kept per provider, Pacific day like Gemini).
// Daily request limit per model (per key, per project), taken from GEM_LIMITS.
const geminiRpd = (m) => geminiLimitsFor(m).rpd; // one source of truth: GEM_LIMITS
function rlDayCount(p) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
  let st = {}; try { st = JSON.parse(localStorage.getItem('apex_rl_' + p) || '{}') || {}; } catch (e) { st = {}; }
  return { today, count: st.day === today ? (st.count || 0) : 0 };
}
function rlBump(p) {
  const d = rlDayCount(p); try { localStorage.setItem('apex_rl_' + p, JSON.stringify({ day: d.today, count: d.count + 1 })); } catch (e) { /* storage blocked: in-memory window still works */ }
}
const rlQueues = {};
function rlReserve(p, signal) {
  const rl = RL[p.split('#')[0]] || RL.default;
  const q = rlQueues[p] || (rlQueues[p] = { last: 0, times: [], chain: Promise.resolve() });
  const run = async () => {
    for (;;) {
      const now = Date.now();
      q.times = q.times.filter((t) => now - t < 60000);
      /* v4.7: no local daily stop; the provider's own reply (quota error) decides */
      let wait = Math.max(0, q.last + rl.gap - now);
      if (q.times.length >= rl.rpm) wait = Math.max(wait, q.times[0] + 60000 - now);
      if (wait <= 0) break;
      await sleep(wait, signal);
    }
    q.last = Date.now(); q.times.push(q.last); rlBump(p);
  };
  const job = q.chain.then(run);
  q.chain = job.catch(() => {});
  return job;
}

// ---- Load handling: max 2 parallel requests, per-attempt timeout, retry with backoff (network / rate-limit / server errors) ----
let activeReq = 0; const waiters = [];
const acquire = async (cap = 2, signal) => { if (activeReq < cap) { activeReq++; return; }
  await new Promise((res, rej) => { const w = () => { cleanup(); res(); };
    const onAbort = () => { const i = waiters.indexOf(w); if (i >= 0) waiters.splice(i, 1); cleanup(); rej(new DOMException('Aborted', 'AbortError')); };
    const cleanup = () => { if (signal) signal.removeEventListener('abort', onAbort); };
    if (signal) { if (signal.aborted) return onAbort(); signal.addEventListener('abort', onAbort, { once: true }); }
    waiters.push(w); });
  activeReq++; };
const release = () => { activeReq--; const w = waiters.shift(); if (w) w(); };
const sleep = (ms, signal) => new Promise((res, rej) => { const id = setTimeout(res, ms); if (signal) signal.addEventListener('abort', () => { clearTimeout(id); rej(new DOMException('Aborted', 'AbortError')); }, { once: true }); });
async function callModel(opts) {
  if (opts.provider === 'auto' && !['anthropic','gemini','groq','openrouter','cerebras','mistral'].some((k) => getKey(k)) && !FREE_PROVIDERS.some((k) => freeConsentOn(k))) throw aiFail('consent'); // v5.153: refuse before any approval prompt or fetch
  if (opts.provider === 'auto' && !(opts.zolai && opts.zolai.approved)) opts = { ...opts, zolai: { ...(opts.zolai || {}), sensitive: true, sharesData: true } }; // auto may send source text to consented/keyed providers only
  zolaiBefore(opts.provider === 'auto' ? 'send_external' : 'model-call', opts);
  opts = { ...opts, system: zolaiSystem(opts.system || SYSTEM, opts), zolai: { ...(opts.zolai || {}), approved: true } }; // approval already checked once at callModel entry
  const { signal: outer, provider } = opts;
  const isGem = provider === 'gemini';
  const timeoutMs = (isGem || provider === 'muse') ? 900000 : (opts.timeoutMs || (provider === 'anthropic' ? 480000 : 150000)); // Gemini: the stream watchdogs decide, this is only a safety ceiling
  const maxRetries = provider === 'muse' ? 0 : isGem ? 2 : (opts.retries ?? 3);
  if (isGem && !opts.gemBudget) opts = { ...opts, gemBudget: gemAttemptBudget(6) }; // one action, max 6 real attempts
  await acquire(provider === 'muse' ? 3 : isGem ? Math.max(2, splitKeys(opts.apiKey || '').length) : 2, outer); // v5.333 Muse: 3 parallel lanes; Gemini: one per key
  try {
    if (RL[provider] && RL[provider].maxOut) opts.maxTokens = Math.min(opts.maxTokens || 4000, RL[provider].maxOut);
    for (let a = 0; ; a++) {
      if (a > 0 && opts.onStatus) opts.onStatus(aiMsg('المحاولة ' + (a + 1), 'Attempt ' + (a + 1)));
      if (outer && outer.aborted) throw new DOMException('Aborted', 'AbortError');
      if (provider !== 'auto' && provider !== 'gemini' && provider !== 'muse') await rlReserve(provider, outer);
      const ctl = new AbortController(); let timedOut = false; const onAbort = () => ctl.abort(); if (outer) outer.addEventListener('abort', onAbort, { once: true });
      const tm = setTimeout(() => { timedOut = true; ctl.abort(); }, timeoutMs);
      try { const out = await dispatchModel({ ...opts, signal: ctl.signal }); clearKeyDead(provider); return zolaiValidate(out, opts); }
      catch (e0) {
        if (e0 && (e0.gemClass === 'dead' || (!isGem && e0.code === 'auth'))) markKeyDead(provider); // Gemini 403 perm/quota NEVER marks dead
        let e = e0; if (e.name === 'AbortError') { if (timedOut) e = new AiError('network', 'timeout'); else throw e; }
        if (e.local || e.gemClass === 'daily' || e.gemClass === 'dead' || e.gemClass === 'perm' || !['network', 'rate', 'http', 'parse'].includes(e.code)) throw e; // a daily-quota or dead-key error cannot succeed on retry
        if (opts.images && opts.images.length && e.code === 'http' && [400, 404, 413, 415, 422].includes(e.status)) throw e; // model without vision / too large: the caller retries without images
        const overloaded = e.code === 'http' && [500, 502, 503, 504].includes(e.status);
        const limit = isGem ? ((overloaded || e.code === 'network') && opts.gemBudget && opts.gemBudget.left > 0 ? 1 : 0) : maxRetries; // Gemini: pool already rotated models/keys; at most ONE extra try, inside the budget
        if (a >= limit) {
          if (overloaded) e.message += aiMsg(' — خدمة جيمني مزدحمة حالياً. جرّب بعد دقائق أو غيّر النموذج.', ' — Gemini is busy right now. Try again in a few minutes or switch model.');
          throw e;
        }
        const wait = e.code === 'rate' ? Math.min(e.retryAfter || 20000 * (a + 1), 60000)
          : overloaded ? (a === 0 ? 15000 : 30000)
          : Math.min(1500 * 2 ** a, 9000) + Math.random() * 400;
        await sleep(wait, outer);
      } finally { clearTimeout(tm); if (outer) outer.removeEventListener('abort', onAbort); }
    }
  } finally { release(); }
}
function splitChunks(text, size = 12000, max = 6) {
  text = String(text || '').trim(); if (text.length <= size) return [text];
  const parts = []; let i = 0;
  while (i < text.length) { let end = Math.min(i + size, text.length); if (end < text.length) { const k = text.lastIndexOf('\n', end); if (k > i + size * 0.6) end = k; else { const sp = Math.max(text.lastIndexOf('. ', end), text.lastIndexOf('\u061F ', end), text.lastIndexOf(' ', end)); if (sp > i + size * 0.6) end = sp + 1; } } parts.push(text.slice(i, end)); i = end; }
  if (parts.length <= max) return parts;
  const out = []; for (let k = 0; k < max; k++) out.push(parts[Math.floor(k * parts.length / max)]); return out;
}
// Long documents are split into parts (spread across the whole text) and generated part by part, so size is not a limit.
// ---------- slide decks (NotebookLM-style): the model returns a JSON array of slides, we validate it, then js/services/pptx-writer.js draws the .pptx ----------
const SLIDE_LANG = {
  auto: 'Write the slides in the same language as the source text (if it mixes Arabic and English, write Arabic and keep medical and scientific terms in English).',
  ar: 'Write all slide text in clear Arabic. Keep medical and scientific terms in English exactly as in the source; add an Arabic equivalent in brackets only when you are certain of it. Never invent Arabic words.',
  en: 'Write all slide text in English.',
  both: 'Write every content point in BOTH languages: English first, then its faithful Arabic translation. Never put English-only and Arabic-only slides separately.'
};
// ---------- v4: literal prompt-following ----------
// The user's own instructions are the highest priority and are never cut or softened. "Verbatim" mode carries the COMPLETE source text.
const USER_BLOCK = (instructions) => (String(instructions || '').trim() ? `USER INSTRUCTIONS - highest presentation priority within Zolai policy. Follow them literally and completely. They override presentation defaults, limits and style guidelines in this prompt (character limits, number of points, "keep short", number of slides, language and layout choices), but never safety, source-grounding, privacy, approval or attribution policy. If an instruction conflicts with a presentation default, the instruction wins:\n"""\n${String(instructions).trim()}\n"""\n\n` : '');
const USER_REMINDER = (instructions) => (String(instructions || '').trim() ? '\nFINAL CHECK: apply the USER INSTRUCTIONS above literally before you answer.' : '');
const VERBATIM_RULES = `VERBATIM MODE (absolute; it overrides every default rule below that asks for short text):
- The slides must carry the COMPLETE text of the SOURCE TEXT of this part, in the original order. Not one word, number, symbol, bracket, unit, abbreviation, heading, caption, footnote or list item may be omitted, shortened, merged, paraphrased, summarised, corrected or "improved".
- Copy every sentence EXACTLY as written (same words, same spelling, same language). Never replace text with "...", "etc." or "and so on".
- There is NO limit on the characters in a bullet or cell and NO limit on the number of bullets or rows in a slide: the app splits long slides automatically. When the content is long, use MORE slides, never shorter text.
- Add nothing that is not in the source: no summary slide, no key-takeaways slide, no invented examples, no commentary. "notes" must be the empty string.
- A table in the source (rows written with | separators, aligned columns, or visible in a page image) becomes a "table" slide with EVERY row and EVERY cell copied exactly.
- If you are unsure where a piece of text belongs, put it in a "bullets" slide. Never drop it.
`;
const schemaDefault = (first, last) => `Every slide object has "layout", "title" (a short heading of 2 to 7 words, ONLY when the source itself gives this content a heading; otherwise the empty string ""; never a sentence copied from the body text; never a generic word like Remaining content), "notes" (1 to 3 sentences the presenter can say) and "pg" (array of the source page/slide numbers, taken from the [صفحة n] / [شريحة n] markers, that this slide's content comes from; [] when the source has no markers). Other fields depend on the layout:
- {"layout":"title","title":"deck title","subtitle":"one short line"} ${first ? '(include this as the FIRST slide)' : '(do NOT include a title slide in this part)'}
- {"layout":"bullets","bullets":["2 to 3 short points, each under 70 characters"]}
- {"layout":"steps","steps":[{"label":"short step name","text":"one short sentence"}]} (3 to 5 steps: a process, pathway, sequence or stages)
- {"layout":"compare","left":{"title":"...","items":["..."]},"right":{"title":"...","items":["..."]}} (2 to 4 short items per side: differences or contrasts)
- {"layout":"terms","terms":[{"term":"...","def":"short definition"}]} (3 to 6 important terms)
- {"layout":"keypoint","big":"one key sentence, max 90 characters","bullets":["0 to 2 short supporting points"]}
- {"layout":"table","title":"...","headers":["col 1","col 2","col 3"],"rows":[["cell","cell","cell"]]} (2 to 5 columns, up to 8 rows: use for classifications, drug/disease comparisons, criteria, values, anything naturally tabular; keep cells short)
- {"layout":"summary","bullets":["3 to 5 key takeaways"]} ${last ? '(include this as the LAST slide)' : '(do NOT include a summary slide in this part)'}
Rules: use ONLY facts that are in the source text; never invent facts, numbers, names or examples. HARD RULE: each slide visible text (title + all points/cells/items) totals at most 25 words; use MORE slides instead of longer text (the app splits over-long slides automatically, nothing is cut). Keep every text short and clear, no long paragraphs. Pick the layout that fits each slide's content and vary the layouts.`;
const schemaVerbatim = (first) => `Every slide object has "layout", "title" (the heading the source itself gives this content, kept short: at most 7 words; never a sentence from the body text, never Remaining content; when the content has no heading of its own use the empty string "" and do NOT repeat a heading from another part), "pg" (array of the source page/slide numbers, taken from the [صفحة n] / [شريحة n] markers, that this slide's content comes from; [] when the source has no markers) and "notes" (always ""). Layout shapes:
- {"layout":"title","title":"deck title","subtitle":"one short line"} ${first ? '(include this as the FIRST slide)' : '(do NOT include a title slide in this part)'}
- {"layout":"bullets","bullets":["each sentence, point, line or list item of the source, copied exactly, in order"]} (use this for running text and lists: ANY number of bullets of ANY length)
- {"layout":"table","title":"...","headers":["col 1","col 2"],"rows":[["cell","cell"]]} (every row and every cell of a source table copied exactly; 2 to 10 columns; any number of rows)
- {"layout":"terms","terms":[{"term":"...","def":"definition copied exactly"}]} (only for genuine term / definition pairs)
- {"layout":"steps","steps":[{"label":"...","text":"copied exactly"}]} (only for a numbered process)
- {"layout":"compare","left":{"title":"...","items":["..."]},"right":{"title":"...","items":["..."]}} (only for two contrasted lists, items copied exactly)
Do NOT output "summary" or "keypoint" slides.`;
const bothRuleDefault = 'For EVERY non-title, non-summary content slide use layout "bilingual" with this exact shape: {"layout":"bilingual","title":"short English title","subtitle":"العنوان العربي","items":[{"en":"One complete English sentence or point.","ar":"ترجمة عربية أمينة للجملة نفسها."}],"explanation":"شرح عربي مفصل للمحتوى الموجود في هذه الشريحة فقط."}. Vary the layout between slides (different numbers of items, some with 1 or 2 items, some with 5 or 6) and pick the item count that fits the content. Include 1–6 paired items per slide. The "explanation" field is REQUIRED on every bilingual slide and must never be empty: write 3 to 6 Arabic sentences that explain the slide\'s content in simple words (what it means, why it matters, how the parts connect), using only the slide\'s source content. If the user asked for a detailed, intensive or full explanation, write 6 to 10 sentences per slide and explain every item in it. Each English sentence MUST be immediately followed by its Arabic translation in the same item. Keep source terminology and all facts; do not omit important details. Use title slide first and summary slide last; bilingual title/subtitle too. The English title is a short heading in English only (2 to 7 words, the topic of this slide, never a body sentence; empty when the source gives this slide no heading). The Arabic subtitle is that same heading in Arabic with correct Arabic word order, never mixed with English words.';
const bothRuleVerbatim = 'For EVERY content slide use layout "bilingual" with this exact shape: {"layout":"bilingual","title":"English title","subtitle":"العنوان العربي","pg":[],"notes":"","items":[{"en":"...","ar":"..."}],"explanation":"شرح عربي واضح ومفصل للمحتوى الموجود في هذه الشريحة فقط."}. Each item is ONE sentence of the source, in order, none omitted: when the source sentence is English, "en" is that sentence copied exactly and "ar" is its faithful Arabic translation; when the source sentence is Arabic, "ar" is that sentence copied exactly and "en" is its faithful English translation. Use as many items per slide as the content needs (any number). Never put English-only and Arabic-only slides separately. The explanation must clarify only this slide\'s source content and add no outside facts. The explanation is REQUIRED and must be detailed (3 to 6 Arabic sentences, or 6 to 10 when the user asks for an intensive explanation) and must never be empty. Use a title slide first; no summary slide. The English title is a short heading in English only (2 to 7 words, the topic of this slide, never a body sentence; empty when the source gives this slide no heading). The Arabic subtitle is that same heading in Arabic with correct Arabic word order, never mixed with English words.';
const MUSE_MEETING_SLIDES = `APEX MEETING STANDARD (this deck is built OUR way):\n- Every content slide is ONE full-slide scene: add "scene":"3-6 English keywords naming the exact suitable picture for THIS slide (organ/structure/process from its own content); a DIFFERENT scene for every slide, never repeated, never generic decoration".\n- English verbatim on top, its faithful Arabic directly UNDER it on the same slide. NEVER two columns, never side-by-side languages.\n- Fewer, richer slides: merge only repeated headings; never cut source text to save slides. Repeated terms keep the same Arabic translation every time.\n- Explanations are labelled and separate from the verbatim text (the "explanation" field), never mixed into it.\n- Strong fixed colours are applied by the app; you only supply content + scene keywords.\n`;
function buildSlidesPrompt(text, { n, lang = 'auto', instructions = '', first = true, last = true, part = 1, parts = 1, imagePages = [], verbatim = false, provider = '' }) {
  const vb = !!verbatim; const where = parts > 1 ? ` (this is part ${part} of ${parts} of a longer document)` : '';
  const count = vb ? 'Create as many slides as needed to carry the COMPLETE source text (there is NO limit on the number of slides)'
    : (n > 0 ? `Create ${n} slides` : 'Create as many slides as the content needs (there is NO fixed slide count: cover EVERY section, definition, list, table, number and example of the source in order; never merge away, shorten or drop details to save slides; when the content is dense, use MORE slides, not longer text or tiny text; each slide holds one coherent idea)');
  const both = lang === 'both' ? (vb ? bothRuleVerbatim : bothRuleDefault) : '';
  const langRule = vb && lang === 'auto' ? 'Write the slides in EXACTLY the language(s) of the source text, never translate.' : (SLIDE_LANG[lang] || SLIDE_LANG.auto);
  const imgs = imagePages.length ? `\nPAGE IMAGES: ${imagePages.length} page images are attached after this text, in this order: source pages/slides ${[...new Set(imagePages)].join(', ')} (several images may belong to the same page). Their content is missing or incomplete in the SOURCE TEXT (scanned pages, tables, diagrams, figures). Read them: transcribe tables faithfully (prefer the "table" layout), include the text and labels shown in diagrams and figures, and cover them like any other content. Use only what is visible; never guess unreadable parts.` : '';
  return `${USER_BLOCK(instructions)}${provider === 'muse' ? MUSE_MEETING_SLIDES : ''}${vb ? VERBATIM_RULES + '\n' : ''}${count} from the SOURCE TEXT${where}. Output ONLY a JSON array of slide objects: no markdown fences, no commentary.\n${vb ? schemaVerbatim(first) : schemaDefault(first, last)} ${both} ${langRule}${imgs}${USER_REMINDER(instructions)}\n\nSOURCE TEXT:\n${text}`;
}
function normalizeSlides(arr, allowedPages) {
  // v4: no character or item limits any more: long content is paginated by the PPTX writer, never cut.
  const s1 = (v, max = 200000) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
  const list = (v, n = 3000) => (Array.isArray(v) ? v : (typeof v === 'string' && v.trim() ? [v] : [])).map((x) => s1(x && typeof x === 'object' ? (x.text || x.item || x.point || '') : x)).filter(Boolean).slice(0, n);
  const allow = Array.isArray(allowedPages) ? new Set(allowedPages.map(Number)) : null;
  const pgs = (v) => (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]).map(Number).filter((k) => Number.isInteger(k) && k > 0 && (!allow || allow.has(k))).slice(0, 300);
  const out = [];
  for (const x of Array.isArray(arr) ? arr : []) {
    if (!x || typeof x !== 'object') continue;
    const layout = String(x.layout || '').toLowerCase().trim(); const title = s1(x.title, 600); const notes = s1(x.notes, 8000); const pg = pgs(x.pg);
    if (layout === 'title') { if (title) out.push({ layout, title, subtitle: s1(x.subtitle, 800), notes }); continue; }
    const scene = s1(x.scene || x.imageScene || x.visual, 300);
    if (layout === 'bilingual') {
      const items = (Array.isArray(x.items) ? x.items : []).map((it) => ({ en: s1(it && (it.en || it.english)), ar: s1(it && (it.ar || it.arabic)) })).filter((it) => it.en || it.ar);
      if (items.length) { out.push({ layout, title, subtitle: s1(x.subtitle, 400), items, scene, explanation: String(x.explanation == null ? '' : x.explanation).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 20000), pg, notes }); continue; }
    }
    if (layout === 'steps') {
      const steps = (Array.isArray(x.steps) ? x.steps : []).map((st) => (typeof st === 'string' ? { label: s1(st), text: '' } : { label: s1(st && (st.label || st.title)), text: s1(st && (st.text || st.desc)) })).filter((st) => st.label);
      if (steps.length >= 2) { out.push({ layout, title, steps, scene, pg, notes }); continue; }
    }
    if (layout === 'compare') {
      const side = (v) => ({ title: s1(v && v.title, 300), items: list(v && v.items) });
      const left = side(x.left), right = side(x.right);
      if (left.title && right.title && (left.items.length || right.items.length)) { out.push({ layout, title, left, right, scene, pg, notes }); continue; }
    }
    if (layout === 'terms') {
      const terms = (Array.isArray(x.terms) ? x.terms : []).map((t) => ({ term: s1(t && t.term, 600), def: s1(t && (t.def || t.definition)) })).filter((t) => t.term && t.def);
      if (terms.length >= 2) { out.push({ layout, title, terms, scene, pg, notes }); continue; }
    }
    if (layout === 'table') {
      const hdr = (Array.isArray(x.headers) ? x.headers : []).map((v) => s1(v, 600));
      const raw = (Array.isArray(x.rows) ? x.rows : []).map((r) => (Array.isArray(r) ? r : (r && typeof r === 'object' ? Object.values(r) : [r])));
      const nc = Math.min(12, Math.max(hdr.length, ...raw.map((r) => r.length), 0));
      if (nc >= 2) {
        const headers = Array.from({ length: nc }, (_, i) => hdr[i] || '');
        const rows = raw.map((r) => Array.from({ length: nc }, (_, i) => s1(r[i]))).filter((r) => r.some(Boolean));
        if (rows.length) { out.push({ layout, title, headers, rows, scene, pg, notes }); continue; }
      }
    }
    if (layout === 'keypoint') {
      const big = s1(x.big || x.text);
      if (big) { out.push({ layout, title, big, bullets: list(x.bullets), scene, pg, notes }); continue; }
    }
    // generic fallback: any text-bearing field becomes bullets, so no content is lost because of an unexpected shape
    let bullets = list(x.bullets);
    if (!bullets.length) bullets = [...list(x.points), ...list(x.items), ...list(x.content), ...list(x.text), ...list(x.big)];
    if (!bullets.length && Array.isArray(x.steps)) bullets = x.steps.map((st) => (typeof st === 'string' ? s1(st) : (s1(st && (st.label || st.title)) + (st && (st.text || st.desc) ? ': ' + s1(st.text || st.desc) : '')))).filter(Boolean);
    if (!bullets.length && Array.isArray(x.terms)) bullets = x.terms.map((t) => (s1(t && t.term) + ': ' + s1(t && (t.def || t.definition)))).filter((v) => v.length > 2);
    if (!bullets.length && x.left && x.right) bullets = [...list(x.left.items), ...list(x.right.items)];
    if (bullets.length) out.push({ layout: layout === 'summary' ? 'summary' : 'bullets', title, bullets, scene, pg, notes });
  }
  return out;
}
// ---- coverage check (verbatim mode): every source sentence must appear in the slides; anything missing is added automatically ----
const TOK_RE = /[\p{L}\p{N}]+/gu;
const foldTok = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const tokensOf = (s) => (foldTok(s).match(TOK_RE) || []).filter((w) => w.length > 1 || /\d/.test(w));
function slideStrings(v, out = []) {
  if (typeof v === 'string') { out.push(v); return out; }
  if (Array.isArray(v)) { v.forEach((x) => slideStrings(x, out)); return out; }
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!['layout', 'pg', 'notes', 'images', 'data', 'mime'].includes(k)) slideStrings(x, out);
  return out;
}
const scriptOfTokens = (tk) => { let a = 0, e = 0; tk.forEach((w) => { if (/[\u0600-\u06FF]/.test(w)) a++; else if (/[a-z]/.test(w)) e++; }); return a === 0 && e === 0 ? 'num' : (a >= e ? 'ar' : 'en'); };
function unitsOfText(text) {
  const units = []; let pg = 0;
  for (const line of String(text || '').split(/\n+/)) {
    const m = line.match(/^\s*\[(?:صفحة|شريحة) (\d+)\]\s*$/); if (m) { pg = +m[1]; continue; }
    const l = line.trim(); if (!l) continue;
    const sents = l.length > 300 ? l.split(/(?<=[.!?\u061F\u06D4])\s+/) : [l];
    for (const sn of sents) { let t = sn.trim(); while (t.length > 360) { let k = t.lastIndexOf(' ', 320); if (k < 150) k = 320; units.push({ t: t.slice(0, k).trim(), pg }); t = t.slice(k).trim(); } if (t) units.push({ t, pg }); }
  }
  return units;
}
const bigramsOf = (tk) => { const g = []; for (let i = 0; i + 1 < tk.length; i++) g.push(tk[i] + ' ' + tk[i + 1]); return g; };
function findMissing(text, slides, lang = 'auto') {
  // a source sentence counts as present when most of its consecutive word pairs appear in the slides (single words are too easy to match)
  const uni = new Set(), bi = new Set();
  slides.forEach((s) => slideStrings(s).forEach((t) => { const tk = tokensOf(t); tk.forEach((w) => uni.add(w)); bigramsOf(tk).forEach((g) => bi.add(g)); }));
  const missing = []; let total = 0;
  for (const u of unitsOfText(text)) {
    const tk = tokensOf(u.t); if (!tk.length) continue; total++;
    const sc = scriptOfTokens(tk); if ((lang === 'ar' && sc !== 'ar') || (lang === 'en' && sc !== 'en')) continue; // translated on purpose
    const ok = tk.length === 1 ? uni.has(tk[0]) : bigramsOf(tk).filter((g) => bi.has(g)).length / (tk.length - 1) >= 0.65;
    if (!ok) missing.push(u);
  }
  return { missing, total };
}
function completionSlides(miss) {
  const out = []; let cur = [], len = 0, pgs = new Set();
  const flush = () => { if (!cur.length) return; const ar = scriptOfTokens(tokensOf(cur.join(' '))) === 'ar'; out.push({ layout: 'bullets', title: '', bullets: cur, pg: [...pgs], notes: '' }); cur = []; len = 0; pgs = new Set(); };
  for (const u of miss) { if (len + u.t.length > 1400 && cur.length) flush(); cur.push(u.t); len += u.t.length; if (u.pg) pgs.add(u.pg); }
  flush(); return out;
}
// a request that asks for exact / complete / no-shortening output switches on verbatim mode
const VERBATIM_RE = /حرفي|كل حرف|أي حرف|اي حرف|ولا حرف|كل كلمة|أي كلمة|اي كلمة|كما هو|كما هي|بالنص|نص كامل|كامل المحتوى|كل المحتوى|بدون (?:اختصار|حذف|تلخيص|نقص|تغيير)|دون (?:اختصار|حذف|تلخيص|نقص|تغيير)|لا (?:تختصر|تحذف|تلخص|تغير|تنقص|تهمل|تتجاهل|تفقد)|عدم (?:اختصار|حذف|فقد|فقدان|الاختصار|الحذف|إهمال|اهمال|تجاهل)|ما ينقص|ولا ينقص|ما يختصر|ولا يختصر|verbatim|word[- ]for[- ]word|exactly as|as[- ]is\b|do not (?:shorten|omit|summari[sz]e|skip|drop|lose|change)|don't (?:shorten|omit|summari[sz]e|skip|drop|lose|change)|without (?:shortening|omitting|summari[sz]ing|losing|dropping)|no (?:summary|summari[sz]ation|omission|loss)|every (?:word|letter|character)|complete text|full text/i;
const isVerbatimRequest = (s) => VERBATIM_RE.test(String(s || ''));
// ---- colours / fonts: taken from the user's instructions (one small extra request), otherwise the chosen theme ----
const STYLE_RE = /لون|ألوان|الوان|خط|حجم|كبير|صغير|ثيم|size|داكن|فاتح|أزرق|ازرق|أحمر|احمر|أخضر|اخضر|ذهبي|برتقالي|بنفسجي|وردي|أسود|اسود|رمادي|كحلي|font|colou?r|theme|dark|palette|typeface|#[0-9a-f]{6}|blue|red|green|navy|gold|orange|purple|pink|black|gray|grey|teal/i;
const wantsStyle = (s) => STYLE_RE.test(String(s || ''));
function extractObj(raw) { const s = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''); const a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0 || b < a) return null; try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; } }
function localSlideStyle(instructions) {
  const t = String(instructions || ''); const out = {};
  const hex = [...t.matchAll(/#?\b([0-9a-fA-F]{6})\b/g)].map((m) => m[1].toLowerCase());
  const named = { 'أزرق': '2563eb', 'ازرق': '2563eb', blue: '2563eb', 'أخضر': '16a34a', 'اخضر': '16a34a', green: '16a34a', 'أحمر': 'dc2626', 'احمر': 'dc2626', red: 'dc2626', 'بنفسجي': '7c3aed', purple: '7c3aed', 'برتقالي': 'ea580c', orange: 'ea580c', 'وردي': 'db2777', pink: 'db2777', 'ذهبي': 'b45309', gold: 'b45309', 'أسود': '111827', 'اسود': '111827', black: '111827', 'أبيض': 'ffffff', 'ابيض': 'ffffff', white: 'ffffff', 'رمادي': '6b7280', gray: '6b7280', grey: '6b7280', 'سماوي': '0284c7', 'تركوازي': '0d9488', teal: '0d9488' };
  const cols = hex.length ? hex : Object.keys(named).filter((w) => t.toLowerCase().includes(w)).map((w) => named[w]);
  if (cols[0]) out.primary = cols[0];
  if (cols[1]) out.accent = cols[1];
  if (/داكن|dark/i.test(t)) out.dark = true;
  const font = t.match(/\b(Cairo|Tajawal|Arial|Times New Roman|Amiri|Almarai|Rubik|Poppins)\b/i);
  if (font) out.font = font[1];
  if (/كبير جدا|كبير جداً|huge|extra large/i.test(t)) out.fontScale = 1.6;
  else if (/خط كبير|كبّر الخط|كبر الخط|large font/i.test(t)) out.fontScale = 1.3;
  else if (/خط صغير|small font/i.test(t)) out.fontScale = 1.0;
  return Object.keys(out).length ? out : null;
}
async function resolveSlideStyle({ instructions, provider, apiKey, model, signal }) {
  if (!wantsStyle(instructions)) return null;
  const local = localSlideStyle(instructions);
  if (local) return local; // extracted on-device: ZERO Gemini requests for styling
  const prompt = `Read the user's instructions for a slide deck and extract ONLY what they explicitly ask about its LOOK. Output ONLY one JSON object (no fences, no commentary) with any of these keys that the user asked for: "primary" (main colour), "accent" (second colour), "head" (heading colour), "bg" (background of content slides), "card" (card colour), "text" (body text colour), "titleBg" (background of the title slide), "font" (font family name, e.g. "Cairo", "Tajawal", "Arial", "Times New Roman"), "dark" (true if they asked for a dark theme), "fontScale" (number from 0.8 to 2.0 for the text size: "small" = 1.0, "medium" = 1.15, "large" = 1.3, "extra large" / "very large" / "كبير جدا" = 1.6, "huge" = 1.9; use a number if the user gives a multiplier or a point size). Colours are 6-digit hex without "#" (convert colour names to a fitting hex). Omit every key the user did not ask for. If the instructions say nothing about colours, fonts or theme, output {}.\n\nUSER INSTRUCTIONS:\n${String(instructions).trim()}`;
  try { return extractObj(await callModel({ provider, apiKey, model, prompt, signal, maxTokens: 700, gemBudget: provider === 'gemini' ? gemAttemptBudget(2) : undefined })); } catch (e) { if (e && e.name === 'AbortError') throw e; return null; }
}
// Topic mode: no source file. The deck is written from well-established knowledge of the topic.
function buildTopicSlidesPrompt(topic, { n, lang = 'auto', instructions = '', first = true, last = true, part = 1, parts = 1, sofar = [], provider = '' }) {
  return `${USER_BLOCK(instructions)}${provider === 'muse' ? MUSE_MEETING_SLIDES : ''}Create ${n > 0 ? n : 12} slides about the TOPIC below${parts > 1 ? ` (this is part ${part} of ${parts} of one deck: continue the topic in logical order, do not restart it)` : ''}. Output ONLY a JSON array of slide objects: no markdown fences, no commentary.
Every slide object has "layout", "title" (max 70 characters; the empty string "" when the source gives this slide no heading of its own, never make one up) and "notes" (1 to 3 sentences the presenter can say). Other fields depend on the layout:
- {"layout":"title","title":"deck title","subtitle":"one short line"} ${first ? '(include this as the FIRST slide)' : '(do NOT include a title slide in this part)'}
- {"layout":"bullets","bullets":["2 to 3 short points, each under 70 characters"]}
- {"layout":"steps","steps":[{"label":"short step name","text":"one short sentence"}]} (3 to 5 steps: a process, pathway, sequence or stages)
- {"layout":"compare","left":{"title":"...","items":["..."]},"right":{"title":"...","items":["..."]}} (2 to 4 short items per side: differences or contrasts)
- {"layout":"terms","terms":[{"term":"...","def":"short definition"}]} (3 to 6 important terms)
- {"layout":"keypoint","big":"one key sentence, max 90 characters","bullets":["0 to 2 short supporting points"]}
- {"layout":"table","title":"...","headers":["col 1","col 2","col 3"],"rows":[["cell","cell","cell"]]} (2 to 5 columns, up to 8 rows: use for classifications, drug/disease comparisons, criteria, values, anything naturally tabular; keep cells short)
- {"layout":"summary","bullets":["3 to 5 key takeaways"]} ${last ? '(include this as the LAST slide)' : '(do NOT include a summary slide in this part)'}
Rules: write only accurate, well-established facts about the topic; never invent numbers, names, dates, statistics or studies; if unsure about a detail, leave it out. HARD RULE: each slide visible text (title + all points/cells/items) totals at most 25 words; use MORE slides instead of longer text (the app splits over-long slides automatically, nothing is cut). Keep every text short and clear, no long paragraphs. Pick the layout that fits each slide's content and vary the layouts. ${lang === 'both' ? 'For EVERY non-title, non-summary content slide use layout "bilingual" with this exact shape: {"layout":"bilingual","title":"short English title","subtitle":"العنوان العربي","items":[{"en":"One complete English sentence or point.","ar":"ترجمة عربية أمينة للجملة نفسها."}],"explanation":"شرح عربي واضح ومفصل للمحتوى الموجود في هذه الشريحة فقط."}. Include 3–6 paired items per slide. Each English sentence MUST be immediately followed by its Arabic translation in the same item. Keep the explanation accurate and do not add unsupported claims. Use bilingual title and summary.' : ''} ${SLIDE_LANG[lang] || SLIDE_LANG.auto}${sofar.length ? `\nTitles already written (do NOT repeat or overlap them): ${sofar.join(' | ')}` : ''}

TOPIC:
${topic}`;
}
async function generateTopicSlidesOne({ topic, n = 12, lang = 'auto', instructions = '', provider, apiKey, model, onProgress, onStatus, signal }) {
  n = n > 0 ? n : 12; const BATCH = 6, parts = Math.max(1, Math.ceil(n / BATCH)); let all = []; let lastErr;
  const bodyCount = () => all.filter((x) => x.layout !== 'title' && x.layout !== 'summary').length;
  // Normal parts first; if the model returned fewer usable slides, up to two extra parts top the deck up.
  for (let i = 0; bodyCount() < n && i < parts + 2; i++) {
    if (onProgress) onProgress(Math.min(i + 1, parts), parts);
    const k = Math.min(BATCH, n - bodyCount());
    const extra = i >= parts;
    const sofar = all.map((x) => x.title).filter(Boolean).slice(-30);
    try {
      const prompt = buildTopicSlidesPrompt(topic, { n: k, lang, instructions: String(instructions || ''), first: i === 0, last: i === parts - 1 && !extra, part: Math.min(i + 1, parts), parts, sofar, provider });
      const raw = await callModel({ provider, apiKey, model, prompt, signal, onStatus, maxTokens: 6000, zolai: { task: 'ppt-topic-slides', module: 'ppt-studio-foundation', maxOutputChars: 300000 } });
      let got = normalizeSlides(extractJson(raw), []).map((x) => ({ ...x, citationStatus: 'no-source-refs', sourceRefs: [] }));
      if (i > 0) got = got.filter((x) => x.layout !== 'title');
      if (!(i === parts - 1 && !extra)) got = got.filter((x) => x.layout !== 'summary');
      all.push(...got);
    } catch (e) { if (e.name === 'AbortError' || ['auth', 'nokey', 'model'].includes(e.code)) throw e; lastErr = e; }
  }
  if (!all.length) throw lastErr || new AiError('parse', 'empty');
  const titleSlide = all.find((x) => x.layout === 'title') || { layout: 'title', title: String(topic).slice(0, 90), subtitle: '', notes: '' };
  const summary = [...all].reverse().find((x) => x.layout === 'summary');
  const body = all.filter((x) => x.layout !== 'title' && x.layout !== 'summary').slice(0, Math.max(3, n));
  return [titleSlide, ...body, ...(summary ? [summary] : [])];
}
// Page numbers come from the model and drift on long or batched sources (a slide gets the wrong page, so its picture lands in the wrong place).
// The source text itself carries exact page markers, so each slide's pages are re-derived from the source sentences that match its text.
function fixSlidePages(slides, sourceText) {
  const clear = (sl) => (sl && sl.layout !== 'title' && sl.layout !== 'summary' && sl.layout !== 'image' && sl.pg && sl.pg.length) ? { ...sl, pg: [], citationStatus: 'no-page-evidence' } : sl;
  let units; try { units = unitsOfText(sourceText); } catch (e) { return slides.map(clear); }
  if (!units || units.length < 3) return slides.map(clear);
  const idx = units.filter((u) => u.pg).map((u) => ({ pg: u.pg, set: new Set(tokensOf(u.t)) })).filter((u) => u.set.size);
  if (!idx.length) return slides.map(clear);
  return slides.map((sl) => {
    if (!sl || sl.layout === 'image' || sl.layout === 'title' || sl.layout === 'summary') return sl;
    const toks = new Set(tokensOf(slideStrings(sl, []).join(' ')));
    if (toks.size < 3) return clear(sl);
    const scored = [];
    for (const u of idx) { let hit = 0; for (const t of toks) if (u.set.has(t)) hit++; if (hit >= 2) scored.push({ pg: u.pg, s: hit / Math.sqrt(toks.size * u.set.size) }); }
    if (!scored.length) return clear(sl);
    scored.sort((a, b) => b.s - a.s);
    const top = scored[0].s;
    const pages = [...new Set(scored.filter((x) => x.s >= top * 0.85).slice(0, 12).map((x) => x.pg))].sort((a, b) => a - b).slice(0, 4);
    return { ...sl, pg: pages, citationStatus: 'page-verified-from-source', sourceRefs: pages.map((pg) => ({ id: 'P' + pg, page: pg })) };
  });
}

// v5.153 local extractive fallback: when AI generation fails (key/quota/
// network/model/size/consent) the student still gets slides/cards built
// ONLY from the source text on-device, clearly labelled local, with page
// citations from the [صفحة n] markers. Nothing is invented.
const LOCAL_LABEL = () => aiMsg('محلي استخلاصي — بُني على جهازك من المصدر دون ذكاء اصطناعي', 'Local extractive — built on your device from the source, no AI');
function localSlidesFromText(text, { docName = '', n = 0, bodyOnly = false } = {}) {
  const units = unitsOfText(text).filter((u) => u.t && u.t.length >= 12);
  const deck = [];
  if (!bodyOnly) deck.push({ layout: 'title', title: String(docName || aiMsg('شرائح من المصدر', 'Slides from source')).slice(0, 90), subtitle: LOCAL_LABEL(), notes: LOCAL_LABEL(), pg: [] });
  let cur = null;
  const flush = () => { if (cur && cur.bullets.length) deck.push(cur); cur = null; };
  for (const u of units) {
    const heading = u.t.length <= 70 && !/[.!?؟]$/.test(u.t) && /[:：]$|^[A-Z][A-Za-z ]{2,60}$|^[\u0600-\u06FF ]{2,60}$/.test(u.t);
    if (heading && (!cur || cur.bullets.length >= 2)) { flush(); cur = { layout: 'bullets', title: u.t.replace(/[:：]$/, '').slice(0, 80), bullets: [], pg: u.pg ? [u.pg] : [], notes: LOCAL_LABEL(), local: true }; continue; }
    if (!cur) cur = { layout: 'bullets', title: u.pg ? aiMsg('صفحة ', 'Page ') + u.pg : '', bullets: [], pg: u.pg ? [u.pg] : [], notes: LOCAL_LABEL(), local: true };
    if (u.pg && !cur.pg.includes(u.pg)) cur.pg.push(u.pg);
    cur.bullets.push(u.t.slice(0, 360));
    if (cur.bullets.length >= 5) flush();
    if (n > 0 && deck.length >= n + (bodyOnly ? 0 : 1)) break;
  }
  flush();
  if (!bodyOnly && deck.length > 1) deck.push({ layout: 'summary', title: aiMsg('الخلاصة', 'Summary'), bullets: deck.slice(1, 6).map((x) => x.title || (x.bullets || [])[0] || '').filter(Boolean).slice(0, 5), pg: [], notes: LOCAL_LABEL(), local: true });
  deck.local = true;
  return deck;
}
function localCardsFromText(text, { n = 10, docId = null, docName = '' } = {}) {
  const units = unitsOfText(text).filter((u) => u.t && u.t.length >= 25 && u.t.length <= 420);
  const scored = units.map((u) => {
    let score = 0;
    if (/[:：]/.test(u.t)) score += 3;
    if (/\b(is|are|means|defined as|consists of|causes|leads to)\b/i.test(u.t)) score += 3;
    if (/(هو|هي|يعني|يتكون|يؤدي|يسبب|تعريف)/.test(u.t)) score += 3;
    if (/\d/.test(u.t)) score += 1;
    if (u.t.length >= 60 && u.t.length <= 220) score += 1;
    return { u, score };
  }).sort((a, b) => b.score - a.score);
  const seen = new Set(); const cards = [];
  for (const { u } of scored) {
    const key = canonicalContentKey(u.t).slice(0, 80); if (!key || seen.has(key)) continue; seen.add(key);
    const colon = u.t.match(/^([^:：]{2,60})[:：]\s*(.+)$/);
    const front = colon ? aiMsg('ما المقصود بـ«', 'What is meant by “') + colon[1].trim() + aiMsg('»؟', '”?')
      : aiMsg('ما النقطة الأساسية في: ', 'What is the key point in: ') + u.t.split(/\s+/).slice(0, 6).join(' ') + '…؟';
    const refs = u.pg ? [{ id: 'P' + u.pg, title: docName || 'source', page: u.pg }] : [];
    cards.push({ front, back: u.t + (u.pg ? '\n[' + aiMsg('صفحة ', 'page ') + u.pg + ']' : ''), sourceRefs: refs, sourceDocId: docId, citationStatus: refs.length ? 'page-verified-from-source' : 'no-source-refs', attribution: LOCAL_LABEL(), local: true });
    if (cards.length >= n) break;
  }
  cards.local = true;
  return cards;
}
async function generateSlides(o) {
  const one = (x) => (o.topic ? generateTopicSlidesOne(x) : generateSlidesOne(x));
  if (o.lang !== 'both') return one(o);
  // Bilingual mode is generated in paired English/Arabic blocks on the SAME slide.
  const deck = await one({ ...o, lang: 'both' });
  void 0;
  const body = deck.filter((x) => x.layout === 'bilingual');
  if (false && body.length >= 8) { // v3: disabled. Slides are added as needed, never squeezed two-per-page.
    const title = deck.find((x) => x.layout === 'title');
    const summary = [...deck].reverse().find((x) => x.layout === 'summary');
    const pages = [];
    for (let i = 0; i < body.length; i += 2) {
      const left = body[i], right = body[i + 1] || null;
      pages.push({ layout: 'twoUp', title: '', left, right, notes: [left.notes, right && right.notes].filter(Boolean).join(' | ') });
    }
    return [ ...(title ? [title] : []), ...pages, ...(summary ? [summary] : []) ];
  }
  return deck;
}
// v4: a single request when the whole source fits the provider. If a reply is cut off by the model's output limit, the piece is split in two and each half is requested again, so no slide is lost.
const SLIDE_CHUNK = (provider, verbatim = false, lang = 'auto') => {
  const big = provider === 'gemini' || provider === 'anthropic' || provider === 'muse'; const rl = RL[provider] || RL.default;
  if (!verbatim) return big ? 100000 : (rl.chunk || 12000);
  let c = rl.maxOut ? Math.max(1200, Math.floor(rl.maxOut * 0.8)) : (big ? 30000 : Math.min(rl.chunk || 6000, 6000)); // v5.333 Muse verbatim both-lang: 15000 chars/part (was 3000 -> 5x fewer parts)
  if (lang === 'both') c = Math.max(1000, Math.floor(c / 2));
  return c;
};
// v4.23: Gemini with several keys: the source is cut into as many parts as there are keys (one part per key). Cuts fall on line or word breaks.
function splitIntoEven(text, k) {
  text = String(text || '').trim(); if (k <= 1 || !text) return [text];
  const out = []; let start = 0;
  for (let p = 0; p < k - 1; p++) {
    const target = Math.ceil((text.length - start) / (k - p));
    const ideal = start + target; if (ideal >= text.length) break;
    let cut = text.lastIndexOf('\n', ideal);
    if (cut <= start + target * 0.6) { const sp = text.lastIndexOf(' ', ideal); cut = sp > start + target * 0.6 ? sp : ideal; }
    out.push(text.slice(start, cut)); start = cut;
  }
  out.push(text.slice(start));
  return out.map((x) => x.trim()).filter(Boolean);
}
// the parts of one source, one request each: several Gemini keys => one part per key (when the text fits one request per key); otherwise the normal size
function slideParts(text, provider, verbatim = false, lang = 'auto', apiKey = '') {
  const size = SLIDE_CHUNK(provider, verbatim, lang);
  const keyN = provider === 'gemini' ? splitKeys(apiKey || '').length : 1;
  const len = String(text || '').trim().length;
  if (keyN > 1 && len > 2000 && len <= size * keyN) return splitIntoEven(text, Math.min(keyN, Math.floor(len / 2000)));
  return splitChunks(text, size, 100000);
}
function planSlideRequests(text, provider, verbatim = false, lang = 'auto', apiKey = '') { return slideParts(text, provider, verbatim, lang, apiKey).length; }
// providers that can receive page images here, with the max images per request (the model itself may still refuse: then the part is retried without images and the pages are reported)
const IMG_CAP = { gemini: 40, anthropic: 20, openrouter: 8, mistral: 8, groq: 5, muse: 8 }; // v5.333 Muse reads page images too (one montage attachment per part)
const imageCap = (p) => IMG_CAP[p] || 0;
// cut near the middle of a piece, at a line break or a space, never inside a word
function midCut(t) {
  const m = Math.floor(t.length / 2), lo = Math.floor(t.length * 0.35), hi = Math.floor(t.length * 0.65);
  let k = t.lastIndexOf('\n', m); if (k >= lo) return k + 1;
  k = t.indexOf('\n', m); if (k > 0 && k <= hi) return k + 1;
  k = t.lastIndexOf(' ', m); if (k >= lo) return k + 1;
  return m;
}
async function generateSlidesOne({ text, n = 0, lang = 'auto', instructions = '', docName = '', provider, apiKey, model, onProgress, onStatus, signal, pageImages = null, verbatim = false }) {
  const keysN = provider === 'gemini' ? splitKeys(apiKey).length : 1; void keysN; // several Gemini keys: each block of ~10 slides goes to the next key
  const chunks = slideParts(text, provider, verbatim, lang, apiKey); const auto = verbatim || !(n > 0);
  const per = auto ? 0 : Math.max(3, Math.ceil(n / chunks.length)); const cap = imageCap(provider);
  const big = provider === 'gemini' || provider === 'anthropic' || provider === 'muse';
  const failedParts = []; const skippedPages = []; let addedUnits = 0, totalUnits = 0, lastErr = null, splits = 0;
  const imagesFor = (piece, skipped) => {
    if (!pageImages || !cap) return [];
    const imgList = []; const inPiece = [...new Set([...piece.matchAll(/\[(?:صفحة|شريحة) (\d+)\]/g)].map((m) => Number(m[1])))].filter((p) => pageImages[p]);
    for (const p of inPiece) { const list = [].concat(pageImages[p]); if (imgList.length + list.length <= cap) list.forEach((b) => imgList.push({ p, b })); else skipped.push(p); }
    return imgList;
  };
  // one piece of the source. If the reply was cut off by the output limit, the slides already received are kept and only the
  // part of the source they do not cover is asked again (no duplicates); if that cannot be located, the piece is split in two.
  async function piece(part, i, parts, first, last, depth, bud) {
    bud = bud || (provider === 'gemini' ? gemAttemptBudget(12) : null); // piece + splits share 12 attempts
    let imgList = imagesFor(part, skippedPages);
    for (let attempt = 0; attempt < 2; attempt++) { // retry ONLY the failed part, once
      try {
        const prompt = buildSlidesPrompt(part, { n: per, lang, instructions: String(instructions || ''), first, last, part: i + 1, parts, imagePages: imgList.map((x) => x.p), verbatim, provider });
        const raw = await callModel({ provider, apiKey, model, prompt, signal, onStatus, gemBudget: bud, keyIndex: provider === 'gemini' ? i : undefined, maxTokens: (verbatim || auto) && big ? 32000 : 8000, images: imgList.map((x) => x.b), zolai: { task: 'ppt-slides', module: 'ppt-studio-foundation', maxOutputChars: 600000, maxInputChars: 2000000 }, sourceRefs: [...new Set([...part.matchAll(/\[(?:صفحة|شريحة) (\d+)\]/g)].map((m) => Number(m[1])))].slice(0, 50).map((pg) => ({ id: 'P' + pg, title: docName || 'source', page: pg })) });
        const arr = extractJson(raw); let got = normalizeSlides(arr, [...new Set([...part.matchAll(/\[(?:صفحة|شريحة) (\d+)\]/g)].map((m) => Number(m[1])))].concat(imgList.map((x) => x.p)));
        if (!got.length && !arr.truncated) throw new AiError('parse', 'empty');
        if (!first) got = got.filter((x) => x.layout !== 'title');
        if (verbatim) got = got.filter((x) => x.layout !== 'summary').map((x) => ({ ...x, notes: '' }));
        else if (!last) got = got.filter((x) => x.layout !== 'summary');
        if (arr.truncated && part.length > 800 && depth < 8) {
          splits++;
          const r = findMissing(part, got, 'auto'); let rest = null;
          if (r.missing.length && r.missing.length < r.total) {
            const idx = part.indexOf(r.missing[0].t.slice(0, 60));
            if (idx > 0) { const mk = (part.slice(0, idx).match(/\[(?:صفحة|شريحة) \d+\]/g) || []).pop(); rest = (mk ? mk + '\n' : '') + part.slice(idx); }
          }
          if (!rest || rest.length >= part.length - 10) { const k = midCut(part); rest = null; const a = await piece(part.slice(0, k), i, parts, first, false, depth + 1, bud); const b = await piece(part.slice(k), i, parts, false, last, depth + 1, bud); return [...got.filter(() => false), ...a, ...b]; }
          const more = await piece(rest, i, parts, false, last, depth + 1, bud);
          return [...got, ...more];
        }
        if (!got.length) throw new AiError('parse', 'empty');
        return got;
      } catch (e) {
        if (e.name === 'AbortError') throw e; lastErr = e;
        if (['auth', 'nokey', 'consent', 'rate', 'budget'].includes(e.code) || ['daily', 'rate', 'perm', 'dead', 'budget'].includes(e.gemClass || '')) return null; // quota/perm/budget: local fill, no retry burn
        if (attempt < 1 && onStatus) onStatus(aiMsg('إعادة محاولة الجزء ' + (i + 1) + ' (2/2)…', 'Retrying part ' + (i + 1) + ' (2/2)…'));
        if (attempt < 1) await sleep(1200, signal).catch(() => { throw e; });
        if (imgList.length && e.code === 'http' && [400, 404, 413, 415, 422].includes(e.status)) { skippedPages.push(...new Set(imgList.map((x) => x.p))); imgList = []; } // this model refused the images: retry as text only
      }
    }
    return null;
  }
  let all = [];
  // parts run in parallel, as many as the Gemini keys (each request takes its key in turn); results keep the source order
  const keyN = provider === 'gemini' ? splitKeys(apiKey || '').length : 1;
  const conc = Math.max(1, Math.min(provider === 'muse' ? 3 : keyN, chunks.length)); // v10 every saved Gemini key works at once, no cap
  if (provider === 'gemini' && keyN > 1 && chunks.length > 1 && onStatus) onStatus(aiMsg('توليد متوازي: ' + Math.min(keyN, chunks.length) + ' مفتاح شغال · الأجزاء 0/' + chunks.length, 'Parallel: ' + Math.min(keyN, chunks.length) + ' keys · parts 0/' + chunks.length));
  const results = new Array(chunks.length); let nextPart = 0, doneParts = 0; // results[i] = part i: final order is by part number, never by finish time
  const worker = async () => {
    while (nextPart < chunks.length) {
      const i = nextPart++;
      results[i] = await piece(chunks[i], i, chunks.length, i === 0, i === chunks.length - 1, 0);
      doneParts++; if (onProgress) onProgress(doneParts, chunks.length);
    }
  };
  if (provider === 'gemini' && gemKeys.length > 1 && typeof window !== 'undefined' && window.ApexGeminiParallel) {
    // True per-key parallelism: one worker per saved key, parts pulled
    // from a shared queue, a key-class failure cools that key (never
    // kills it) and redistributes the part to another key inside the
    // attempt budget; results keep part order. Central gate still
    // paces every key at 5/min + 500/day.
    const par = await window.ApexGeminiParallel.runParallel({
      keys: gemKeys, tasks: chunks.map((_, i) => i), signal,
      budget: chunks.length * 2 + gemKeys.length,
      onProgress: (st) => { if (onStatus) onStatus(st.text); if (onProgress) onProgress(st.done, st.total); },
      worker: async (i, key) => {
        const ck = chunkKey(i);
        if (_chunkCache.has(ck)) return JSON.parse(JSON.stringify(_chunkCache.get(ck)));
        const items = await oneChunk(chunks[i], i, 0, key);
        try { _chunkCache.set(ck, JSON.parse(JSON.stringify(items)));
          if (_chunkCache.size > 64) _chunkCache.delete(_chunkCache.keys().next().value); } catch (e) {}
        return items;
      }
    });
    par.results.forEach((r, i) => { if (r) results[i] = r; });
    par.failed.forEach((i) => { if (!failedChunks.includes(i + 1)) failedChunks.push(i + 1); });
    doneParts = chunks.length;
  } else {
    await Promise.all(Array.from({ length: conc }, worker));
  }
  for (let i = 0; i < chunks.length; i++) {
    let got = results[i];
    if (!got) { failedParts.push(i + 1); got = verbatim ? [] : localSlidesFromText(chunks[i], { docName, bodyOnly: true }); }
    if (verbatim) { // every sentence of this part must be present; what the model left out is appended as it is
      const r = findMissing(chunks[i], got, lang); totalUnits += r.total; addedUnits += r.missing.length;
      if (r.missing.length) got = [...got, ...completionSlides(r.missing)];
    }
    all.push(...got);
  }
  if (!all.length) { const local = localSlidesFromText(text, { docName, n }); if (local.length > 1) { local.localReason = lastErr ? lastErr.message : ''; notifyUser(aiMsg('تعذّر توليد الشرائح بالذكاء، فبُنيت شرائح محلية استخلاصية من المصدر على جهازك. ', 'AI slide generation failed, so local extractive slides were built from the source on your device. ') + (lastErr ? lastErr.message : ''), 'err'); return local; } throw lastErr || aiFail('parse'); }
  // exactly one title slide first (and, outside verbatim mode, one summary last)
  const titleSlide = all.find((x) => x.layout === 'title') || { layout: 'title', title: String(docName || all[0].title).slice(0, 90), subtitle: '', notes: '' };
  const summary = verbatim ? null : [...all].reverse().find((x) => x.layout === 'summary');
  let body = all.filter((x) => x.layout !== 'title' && x.layout !== 'summary');
  if (!auto) body = body.slice(0, Math.max(3, n)); // an explicit number is a cap; "auto" and verbatim never truncate
  const deck = [titleSlide, ...body, ...(summary ? [summary] : [])];
  if (!verbatim && failedParts.length === chunks.length && !summary && body.length) deck.push({ layout: 'summary', title: aiMsg('الخلاصة', 'Summary'), bullets: body.slice(0, 5).map((x) => x.title || (x.bullets || [])[0] || '').filter(Boolean), pg: [], notes: LOCAL_LABEL(), local: true });
  deck.failedParts = failedParts; deck.requests = chunks.length; deck.splits = splits; deck.skippedPages = [...new Set(skippedPages)];
  if (failedParts.length && !verbatim) { deck.localParts = failedParts.slice(); deck.localReason = lastErr ? lastErr.message : ''; if (failedParts.length === chunks.length) deck.local = true; notifyUser(aiMsg('تعذّر توليد بعض الشرائح بالذكاء، فأُكملت محليًا من المصدر (موسومة محلي). ', 'Some slides could not be generated by AI and were completed locally from the source (labelled local). ') + (lastErr ? lastErr.message : ''), 'err'); }
  deck.coverage = { total: totalUnits, added: addedUnits, verbatim: !!verbatim };
  return deck;
}

const _genCache = new Map();
const _chunkCache = new Map(); // v10 successful parts survive a later part's failure; retry re-requests ONLY failed parts
/*__CHUNKED_PARTIAL_V5419_START__*/
/* Assemble chunked generation honestly: successful parts are KEPT
   when a later part fails, the result is marked partial with the
   failed part numbers, and duplicates across parts are removed.
   Throwing away paid-for successful parts (the old behaviour) also
   contradicted the preview caller, which already expected
   items.failedChunks. */
function assembleChunkedResults(results, failedChunks, n, keyOf) {
  const seen = new Set(); const out = [];
  for (const items of results || []) for (const it of items || []) {
    const k = keyOf ? keyOf(it) : '';
    if (!k || !seen.has(k)) { if (k) seen.add(k); out.push(it); }
  }
  const failed = [...new Set(failedChunks || [])].sort((a, b) => a - b);
  const sliced = out.slice(0, Math.max(0, n | 0) || out.length);
  sliced.failedChunks = failed;
  sliced.partial = failed.length > 0;
  sliced.parts = (results || []).length;
  sliced.succeededParts = sliced.parts - failed.length;
  return sliced;
}
/*__CHUNKED_PARTIAL_V5419_END__*/
const _hashStr = (t) => { let h1 = 5381, h2 = 52711; const str = String(t || ''); for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = (Math.imul(h1, 33) ^ c) | 0; h2 = (Math.imul(h2, 31) + c) | 0; } return str.length + ':' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36); };
async function generateChunked({ kind, text, n = 10, types, difficulty = 'mixed', instructions = '', provider, apiKey, model, onProgress, onStatus, signal, docId = null, docName = '' }) {
  // v5.329 Fariss «احذف بدون مفاتيح»: exam questions never run on a no-key provider.
  if (kind !== 'cards' && provider !== 'muse' && PROVIDERS[provider] && PROVIDERS[provider].noKey) throw aiFail('nokey'); // v5.331 Muse needs no Gemini key
  /* v5.333 whole file, parts in parallel, only a failed part retried
     (up to 6 attempts, halving on parse/size). v10: successful
     parts are RETAINED when a later part fails — the result returns
     marked partial (failedChunks/partial) instead of throwing the
     paid-for work away; per-part cache means a retry re-requests
     only the failed parts. Only a total failure (zero items) throws. */
  if (sourceTooShort(text)) throw new AiError('shortsrc', 'نص المصدر قصير جدًا لصنع أسئلة حقيقية من محتواه — اختر ملفًا/صفحات فيها نص علمي كافٍ، وما حنخترع أسئلة من العنوان.');
  const cacheKey = kind + '|' + provider + '|' + (model || '') + '|' + (types || []).join(',') + '|' + n + '|' + difficulty + '|' + _hashStr(instructions) + '|' + _hashStr(text);
  if (_genCache.has(cacheKey)) { const hit = JSON.parse(JSON.stringify(_genCache.get(cacheKey))); hit.cached = true; hit.failedChunks = []; hit.partial = false; hit.parts = hit.parts || 1; return hit; }
  const chunkSize = provider === 'muse' ? 24000 : ((RL[provider] || RL.default).chunk || 16000);
  let chunks = splitChunks(text, chunkSize, 100000);
  // v10 Fariss «توليد بالتوازي للاستفادة من كل المفاتيح»: with several
  // Gemini keys, cut enough independent parts that every key works at
  // once (never parts smaller than ~2000 chars of source).
  const gemKeys = provider === 'gemini' ? splitKeys(apiKey || '') : [];
  if (gemKeys.length > 1 && chunks.length < gemKeys.length) {
    const target = Math.min(gemKeys.length, Math.max(1, Math.floor(String(text).length / 2000)));
    if (target > chunks.length) chunks = splitChunks(text, Math.ceil(String(text).length / target), 100000);
  }
  const per = Math.max(2, Math.ceil(n / chunks.length));
  const results = new Array(chunks.length); const failedChunks = []; let lastErr = null, doneParts = 0;
  async function oneChunk(chunkText, i, depth, bud) {
    bud = bud || (provider === 'gemini' ? gemAttemptBudget(8) : null); // chunk + splits share 8 attempts
    let lastE = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
      try {
        const prompt = kind === 'cards' ? buildCardsPrompt(chunkText, { n: per, instructions }) : buildQuestionsPrompt(chunkText, { n: per, types, difficulty, instructions });
        const refs = [...new Set([...chunkText.matchAll(/\[(?:صفحة|شريحة) (\d+)\]/g)].map((m) => Number(m[1])))].slice(0, 50).map((pg) => ({ id: 'P' + pg, title: docName || 'source', page: pg }));
        let attr = null;
        const raw = await callModel({ provider, apiKey: keyOverride || apiKey, model, prompt, signal, onStatus, maxTokens: 8000, gemBudget: bud, zolai: { task: kind === 'cards' ? 'cards' : 'questions', module: 'ai-generate', maxOutputChars: 300000 }, sourceRefs: refs, onAttribution: (a) => { attr = a; } });
        const cc = ZG() ? ZG().citationCheck(raw, refs) : { unknown: [] };
        const items = (kind === 'cards' ? parseCards(raw) : parseQuestions(raw, difficulty === 'mixed' ? 'medium' : difficulty)).map((it) => ({ ...it, sourceRefs: refs, sourceDocId: docId, citationStatus: refs.length ? (cc.unknown.length ? 'unknown-citations-detected' : 'source-refs-supplied') : 'no-source-refs', attribution: attr }));
        if (items.rejectedMeta && onStatus) onStatus(aiMsg('رُفضت ' + items.rejectedMeta + ' أسئلة ميتا عن الدرس/المحاضر/الصفحة محليًا بلا طلب إضافي.', items.rejectedMeta + ' meta questions rejected locally.'));
        if (!items.length) throw aiFail('parse', 'empty part ' + (i + 1));
        return items;
      } catch (e) {
        if (e.name === 'AbortError') throw e;
        if (['auth', 'nokey', 'consent', 'rate', 'budget'].includes(e.code) || ['daily', 'rate', 'perm', 'dead', 'budget'].includes(e.gemClass || '')) throw e; // quota/permission/dead/budget: retrying only burns requests
        lastE = e; lastErr = e;
        if (attempt < 2) {
          if (onStatus) onStatus(aiMsg('الجزء ' + (i + 1) + '/' + chunks.length + ' فشل — إعادة محاولته وحده (' + (attempt + 2) + '/3)…', 'Part ' + (i + 1) + '/' + chunks.length + ' failed — retrying only it (' + (attempt + 2) + '/3)…'));
          await sleep(Math.min(10000, 1000 * 2 ** attempt), signal);
          if ((e.code === 'parse' || e.code === 'size') && chunkText.length > 3000 && depth < 3) {
            const k = midCut(chunkText);
            /* Successful half is cached: if the other half fails, a
               retry never re-requests (or re-pays) the good half. */
            const subKey = chunkKey(i) + '|sub' + depth + '|' + _hashStr(chunkText.slice(0, k));
            let a;
            if (_chunkCache.has(subKey)) a = JSON.parse(JSON.stringify(_chunkCache.get(subKey)));
            else { a = await oneChunk(chunkText.slice(0, k), i, depth + 1, bud); try { _chunkCache.set(subKey, JSON.parse(JSON.stringify(a))); } catch (e2) {} }
            const b = await oneChunk(chunkText.slice(k), i, depth + 1, bud);
            return [...a, ...b];
          }
        }
      }
    }
    throw lastE || aiFail('parse', 'part ' + (i + 1));
  }
  const conc = Math.max(1, Math.min(provider === 'muse' ? 3 : provider === 'gemini' ? Math.max(1, splitKeys(apiKey || '').length) : 2, chunks.length));
  let nextPart = 0, fatalErr = null;
  const chunkKey = (i) => cacheKey + '|part' + i + '|' + _hashStr(chunks[i]);
  const worker = async () => {
    while (nextPart < chunks.length && !fatalErr) {
      const i = nextPart++;
      const ck = chunkKey(i);
      if (_chunkCache.has(ck)) { // successful part from an earlier attempt: zero re-request
        results[i] = JSON.parse(JSON.stringify(_chunkCache.get(ck)));
      } else {
        try {
          results[i] = await oneChunk(chunks[i], i, 0);
          try { _chunkCache.set(ck, JSON.parse(JSON.stringify(results[i])));
            if (_chunkCache.size > 64) _chunkCache.delete(_chunkCache.keys().next().value); } catch (e) {}
        } catch (e) {
          if (e.name === 'AbortError') throw e; // user cancel: nothing is presented as generated
          failedChunks.push(i + 1); lastErr = e;
          // auth/quota/permission: stop taking NEW parts (no wasted
          // requests) but keep every part that already succeeded.
          if (['auth', 'nokey', 'consent', 'rate', 'budget'].includes(e.code) || ['daily', 'rate', 'perm', 'dead', 'budget'].includes(e.gemClass || '')) fatalErr = e;
        }
      }
      doneParts++; if (onProgress) onProgress(doneParts, chunks.length);
    }
  };
  await Promise.all(Array.from({ length: conc }, worker));
  // parts never attempted because of a fatal stop are failed parts too
  for (let i = 0; i < chunks.length; i++) if (!results[i] && !failedChunks.includes(i + 1)) failedChunks.push(i + 1);
  const sliced = assembleChunkedResults(results, failedChunks, n,
    (it) => canonicalContentKey(kind === 'cards' ? it.front : it.text));
  if (!sliced.length) { // total failure only: honest throw, nothing retained to save
    const err = fatalErr || new AiError((lastErr && lastErr.code) || 'parse',
      aiMsg('لم ينجح أي جزء من التوليد (الأجزاء ' + sliced.failedChunks.join('، ') + ' من ' + chunks.length + ') — لم يُحفظ شيء. أعد المحاولة.',
        'No part of the generation succeeded (part(s) ' + sliced.failedChunks.join(', ') + ' of ' + chunks.length + ') — nothing was saved. Retry.'));
    err.failedChunks = sliced.failedChunks; err.parts = chunks.length; err.partial = false; throw err;
  }
  if (sliced.partial && onStatus) onStatus(aiMsg(
    '⚠️ جزئي: نجحت ' + sliced.succeededParts + ' من ' + chunks.length + ' أجزاء وفشلت الأجزاء ' + sliced.failedChunks.join('، ')
      + ' — الناجح محفوظ عندك، وأعد المحاولة بنفس الملف/الوصف وسيُطلب الفاشل فقط دون إعادة الناجح.',
    '⚠️ Partial: ' + sliced.succeededParts + ' of ' + chunks.length + ' parts succeeded; part(s) ' + sliced.failedChunks.join(', ')
      + ' failed — successes are kept, retry with the same file/description re-requests only the failed parts.'));
  if (!sliced.partial) { // only a COMPLETE result enters the whole-result cache
    try { const snap = JSON.parse(JSON.stringify(sliced)); snap.parts = chunks.length;
      _genCache.set(cacheKey, snap);
      if (_genCache.size > 8) _genCache.delete(_genCache.keys().next().value); } catch (e) {}
  }
  return sliced;
}

async function extractPdfText(blob, maxChars = 400000, { from = 1, to = Infinity, markers = false, pageFallback = null } = {}) {
  const { loadPdfjs } = await Promise.resolve().then(() => __r('js/services/pdfjs-loader.js'));
  const pdfjs = await loadPdfjs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false });
  const pdf = await task.promise;
  let out = '';
  try { for (let n = Math.max(1, from); n <= Math.min(pdf.numPages, to) && out.length < maxChars; n++) { const pg = await pdf.getPage(n); const tc = await pg.getTextContent(); let pageTxt = tc.items.map((i) => i.str).join(' '); if (!pageTxt.trim() && pageFallback) pageTxt = (await pageFallback(n)) || ''; out += (markers ? `[صفحة ${n}]\n` : '') + pageTxt + '\n\n'; } } finally { try { await task.destroy(); } catch (e) { /* ignore */ } }
  return out.slice(0, maxChars);
}

};

/* .7 agent-guard: mixed-generation cache (old core pre-.5 without agent +
   new ai) killed every interface with «module not found agent.js».
   Register agent here ONLY if core did not — same code, idempotent. */
if (!__d['js/services/agent.js']) {
__d['js/services/agent.js'] = function(exports){'use strict';
['assistantContext','extractActions','actionCard','applyActions','undoBatch','exams','addExam','removeExam','daysLeft','snapshot','planWeek','nudge','quizLine','askLecture','validate','countdownCard','countdownBoard','targetOf'].forEach((k) => Object.defineProperty(exports, k, { enumerable: true, get: () => ({ assistantContext, extractActions, actionCard, applyActions, undoBatch, exams, addExam, removeExam, daysLeft, snapshot, planWeek, nudge, quizLine, askLecture, validate, countdownCard, countdownBoard, targetOf })[k] }));
// APEX Agent: gives the AI Doctor a REAL picture of the student (read from the app's own data), lets it propose actions the student confirms (add task / add exam date),
// and provides a deterministic offline week planner, a nudge, and lecture search. Nothing here deletes user data; every AI action needs a tap and can be undone.
const db = __r('js/database/db.js');
const { h, ymd } = __r('js/services/utils.js');
const { getLang } = __r('js/services/i18n.js');
const { getPrefs } = __r('js/services/prefs.js');
const L = (a, e) => (getLang() === 'ar' ? a : e);
const EX_KEY = 'apex.examdates';
const core = () => __r('js/services/academic-core.js');
const pad = (n) => String(n).padStart(2, '0');
const hm = (min) => pad(Math.floor(min / 60)) + ':' + pad(min % 60);
const toMin = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
const parseYmd = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const addDaysYmd = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };

// ---------- exam dates (kv, included in backups with the stats store) ----------
async function exams() { const a = await db.kvGet('stats', EX_KEY, []); return (Array.isArray(a) ? a : []).filter((e) => e && e.date).sort((x, y) => x.date.localeCompare(y.date)); }
async function saveExams(a) { await db.kvSet('stats', EX_KEY, a); }
async function addExam({ subjectId = null, name, date, time = '' }) {
  if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null; const a = await exams();
  const tm = toMin(time) == null ? '' : hm(toMin(time)); const dup = a.find((e) => e.name === name && e.date === date && (e.time || '') === tm); if (dup) return dup;
  const rec = { id: 'ex_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), subjectId: subjectId || null, name: String(name).slice(0, 80), date, time: tm, created: Date.now() }; a.push(rec); await saveExams(a); return rec;
}
async function removeExam(id) { await saveExams((await exams()).filter((e) => e.id !== id)); }
const daysLeft = (date) => Math.round((parseYmd(date) - parseYmd(ymd(new Date()))) / 86400000);

// ---------- snapshot of the student's real situation (text for the AI) ----------
async function gather() {
  const [tasks, docs, subjects, sessions, attempts, ex, b] = await Promise.all([db.getAll('tasks'), db.getAll('documents'), db.getAll('subjects'), db.getAll('sessions'), db.getAll('attempts'), exams(), core().briefing()]);
  return { tasks, docs, subjects, sessions, attempts, ex, b };
}
function studyStats(sessions, docs, days = 7) {
  const since = Date.now() - days * 86400000; const dmap = new Map(docs.map((d) => [d.id, d])); const cat = { reading: 0, pomodoro: 0, game: 0, other: 0 }; const bySubj = {}; const dayset = new Set();
  for (const s of sessions) { if ((s.start || 0) < since) continue; const m = Math.round((s.duration || 0) / 60000); dayset.add(ymd(new Date(s.start)));
    if (s.source === 'pomodoro') cat.pomodoro += m; else if (s.kind === 'game') cat.game += m; else if (s.source === 'reading') cat.reading += m; else cat.other += m;
    const d = s.documentId && dmap.get(s.documentId); if (d && d.subjectId) bySubj[d.subjectId] = (bySubj[d.subjectId] || 0) + m; }
  return { cat, bySubj, activeDays: dayset.size };
}
async function snapshot() {
  const { tasks, docs, subjects, sessions, attempts, ex, b } = await gather(); const now = new Date(); const today = ymd(now); const sname = new Map(subjects.map((s) => [s.id, s.name])); const lines = [];
  lines.push('NOW: ' + today + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ' (local time of the student)');
  const up = ex.filter((e) => e.date >= today).slice(0, 8);
  lines.push('UPCOMING EXAMS: ' + (up.length ? up.map((e) => `${e.name}${e.subjectId && sname.get(e.subjectId) ? ' [' + sname.get(e.subjectId) + ']' : ''} on ${e.date}${e.time ? ' ' + e.time : ''} (${daysLeft(e.date)} days left)`).join('; ') : 'none recorded (ask the student for the dates and offer to add them)'));
  const open = tasks.filter((t) => !t.done); const od = open.filter((t) => (t.date || '') && t.date < today && !(t.repeat && t.repeat !== 'none')); const td = open.filter((t) => t.date === today); const nx = open.filter((t) => t.date > today && t.date <= addDaysYmd(today, 7));
  const fmt = (t) => `${t.date || ''}${t.start ? ' ' + t.start : ''} ${t.title}${t.duration ? ' (' + t.duration + 'm)' : ''}`;
  lines.push('OVERDUE TASKS: ' + (od.slice(0, 8).map(fmt).join('; ') || 'none')); lines.push('TODAY TASKS: ' + (td.slice(0, 10).map(fmt).join('; ') || 'none')); lines.push('NEXT 7 DAYS TASKS: ' + (nx.slice(0, 12).map(fmt).join('; ') || 'none'));
  lines.push('FLASHCARDS DUE NOW: ' + b.dueCards);
  const st = studyStats(sessions, docs); lines.push(`STUDY TIME LAST 7 DAYS (minutes): reading ${st.cat.reading}, pomodoro focus ${st.cat.pomodoro}, game ${st.cat.game}, other ${st.cat.other}; active days ${st.activeDays}/7`);
  const subjTime = Object.entries(st.bySubj).map(([id, m]) => `${sname.get(id) || id}: ${m}m`).join(', '); if (subjTime) lines.push('READING TIME BY SUBJECT (7d): ' + subjTime);
  const rec = docs.filter((d) => d.lastOpened).sort((a, c) => c.lastOpened - a.lastOpened).slice(0, 5); if (rec.length) lines.push('RECENTLY OPENED FILES: ' + rec.map((d) => `${d.name} (${Math.round(d.progress || 0)}% read, last ${ymd(new Date(d.lastOpened))})`).join('; '));
  const at = attempts.slice().sort((a, c) => (c.ts || 0) - (a.ts || 0)).slice(0, 3); if (at.length) lines.push('LAST EXAM ATTEMPTS: ' + at.map((a) => `${ymd(new Date(a.ts))} ${a.total ? Math.round(100 * a.score / a.total) : 0}%`).join('; '));
  lines.push('SUBJECTS: ' + (subjects.map((s) => s.name).join(', ') || 'none'));
  return lines.join('\n');
}
const ACTION_RULES = 'ACTIONS: When the student asks you to schedule, plan, or record an exam date, answer normally AND append exactly ONE block at the very end:\n```apex-actions\n[{"type":"add_task","title":"...","date":"YYYY-MM-DD","start":"HH:MM","duration":45,"subject":"<subject name from SUBJECTS>","priority":"high|med|low"},{"type":"add_exam","name":"...","subject":"<subject name>","date":"YYYY-MM-DD","time":"HH:MM"}]\n```\nOnly add_task and add_exam exist (max 20 items). Compute real dates from NOW. Do not place tasks that overlap TODAY/NEXT 7 DAYS TASKS. Never say an action is already done: the app shows the student a confirm button. You cannot delete, reorder files or call the student; do not promise that. The student is reminded by app notifications only.';
async function assistantContext({ actions = true } = {}) {
  try { if (localStorage.getItem('apex_ai_ctx') === '0') return ''; } catch (e) { /* default on */ }
  try { return '\n\nSTUDENT SITUATION (real data read from the student\'s own app; use it to organise, remind and quiz on previous lessons; if something is missing, say so rather than guessing):\n' + (await snapshot()) + (actions ? '\n\n' + ACTION_RULES : ''); } catch (e) { return ''; }
}

// ---------- AI action blocks: parse -> validate -> confirm -> apply -> undo ----------
async function validate(list) {
  const subjects = await db.getAll('subjects'); const find = (n) => { const q = String(n || '').trim().toLowerCase(); if (!q) return null; return (subjects.find((s) => String(s.name).toLowerCase() === q) || subjects.find((s) => String(s.name).toLowerCase().includes(q) || q.includes(String(s.name).toLowerCase())) || {}).id || null; };
  const out = []; const dateOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(parseYmd(d));
  for (const a of (Array.isArray(list) ? list : []).slice(0, 20)) { if (!a || typeof a !== 'object') continue;
    if (a.type === 'add_task' && a.title && dateOk(a.date)) { const st = toMin(a.start); const dur = Math.max(5, Math.min(480, Number(a.duration) || 45)); out.push({ type: 'add_task', title: String(a.title).slice(0, 120), date: a.date, start: st == null ? '' : hm(st), end: st == null ? '' : hm(Math.min(1439, st + dur)), duration: dur, priority: ['high', 'med', 'low'].includes(a.priority) ? a.priority : 'med', subjectId: find(a.subject) }); }
    else if (a.type === 'add_exam' && a.name && dateOk(a.date)) out.push({ type: 'add_exam', name: String(a.name).slice(0, 80), date: a.date, time: toMin(a.time) == null ? '' : hm(toMin(a.time)), subjectId: find(a.subject) }); }
  return out;
}
function extractActions(text) {
  const m = /```apex-actions\s*([\s\S]*?)```/i.exec(String(text || '')); if (!m) return { text: String(text || ''), actions: [] };
  let raw = []; try { raw = JSON.parse(m[1]); } catch (e) { raw = []; }
  return { text: String(text).replace(m[0], '').trim(), actions: raw, pending: true };
}
async function applyActions(actions, label = 'ai') {
  const batch = 'b_' + Date.now().toString(36); const taskIds = []; const examIds = [];
  for (const a of actions) {
    if (a.type === 'add_task') { const r = await db.create('tasks', { title: a.title, date: a.date, deadline: '', start: a.start, end: a.end, duration: a.duration, priority: a.priority, subjectId: a.subjectId || null, documentId: a.documentId || null, documentName: a.documentName || '', section: '', target: '', repeat: 'none', repeatUntil: '', done: false, ai: label, batch }, 'task'); taskIds.push(r.id); }
    else if (a.type === 'add_exam') { const r = await addExam(a); if (r) examIds.push(r.id); }
  }
  return { batch, taskIds, examIds };
}
async function undoBatch(res) { for (const id of res.taskIds) await db.remove('tasks', id).catch(() => {}); for (const id of res.examIds) await removeExam(id); }
const describe = (a) => a.type === 'add_task' ? `➕ ${a.date}${a.start ? ' ' + a.start : ''} · ${a.title} (${a.duration}${L('د', 'm')})` : `🎓 ${L('امتحان', 'Exam')}: ${a.name} · ${a.date}`;
function actionCard(rawActions) {
  const box = h('div', { class: 'card mt-s' }, h('div', { class: 'small muted' }, L('اقتراحات تنتظر موافقتك', 'Suggestions waiting for your approval')));
  validate(rawActions).then((acts) => { if (!acts.length) { box.remove(); return; } let res = null;
    const list = h('ul', { class: 'small' }, ...acts.map((a) => h('li', null, describe(a)))); const msg = h('div', { class: 'small' });
    const ok = h('button', { class: 'btn', type: 'button', onclick: async () => { ok.disabled = true; res = await applyActions(acts); msg.textContent = L('تمت الإضافة.', 'Added.'); ok.hidden = true; no.textContent = L('تراجع', 'Undo'); no.onclick = async () => { await undoBatch(res); msg.textContent = L('تم التراجع.', 'Undone.'); no.hidden = true; }; } }, L('نفّذ', 'Apply'));
    const no = h('button', { class: 'btn ghost', type: 'button', onclick: () => box.remove() }, L('تجاهل', 'Dismiss'));
    box.append(list, h('div', { class: 'row wrap' }, ok, no), msg); });
  return box;
}

// ---------- deterministic week planner (offline, no AI) ----------
async function planWeek({ days = 7, from = '16:00', to = '21:00', slotMin = 45, gap = 10, now = new Date() } = {}) {
  const [{ tasks, subjects, ex }, m] = await Promise.all([gather(), core().model()]); const today = ymd(now); const prefs = getPrefs(); const goal = Math.max(30, prefs.dailyStudyGoalMin || 120);
  const dToExam = (sid) => { const up = ex.filter((e) => e.date >= today && (!e.subjectId || e.subjectId === sid)); return up.length ? Math.min(...up.map((e) => daysLeft(e.date))) : 30; };
  const need = { needs_revision: 3, learning: 2, developing: 2, introduced: 1.5, not_studied: 1.2, proficient: 0.5, mastered: 0 };
  const cand = m.topics.map((t) => ({ t, base: (need[t.mastery.state] ?? 1) * (1 + 5 / (1 + dToExam(t.subjectId))), used: 0 })).filter((c) => c.base > 0.5 && (c.t.docId || c.t.cards || c.t.questions));
  const out = []; if (!cand.length) return out; const open = tasks.filter((t) => !t.done);
  for (let i = 0; i < days; i++) { const day = addDaysYmd(today, i); const busy = open.filter((t) => t.date === day && toMin(t.start) != null).map((t) => [toMin(t.start), toMin(t.end) != null ? toMin(t.end) : toMin(t.start) + (t.duration || 45)]).sort((a, c) => a[0] - c[0]);
    let cur = toMin(from); const endW = toMin(to); if (i === 0) cur = Math.max(cur, Math.ceil((now.getHours() * 60 + now.getMinutes() + 15) / 5) * 5); let budget = goal - open.filter((t) => t.date === day).reduce((s, t) => s + (t.duration || 0), 0); const usedToday = new Set();
    while (cur + slotMin <= endW && budget >= 20) { const clash = busy.find(([s, e]) => cur < e && cur + slotMin > s); if (clash) { cur = clash[1] + gap; continue; }
      const pick = cand.filter((c) => !usedToday.has(c.t.id)).sort((a, c) => c.base / (1 + c.used) - a.base / (1 + a.used))[0]; if (!pick) break;
      pick.used++; usedToday.add(pick.t.id); const sub = subjects.find((s) => s.id === pick.t.subjectId);
      out.push({ type: 'add_task', title: L('مراجعة: ', 'Review: ') + pick.t.name, date: day, start: hm(cur), end: hm(cur + slotMin), duration: slotMin, priority: pick.t.mastery.state === 'needs_revision' || dToExam(pick.t.subjectId) <= 7 ? 'high' : 'med', subjectId: pick.t.subjectId || null, documentId: pick.t.docId || null, documentName: '', why: (sub ? sub.name + ' · ' : '') + pick.t.mastery.state });
      budget -= slotMin; cur += slotMin + gap; } }
  return out;
}

// ---------- nudge + quiz line for notifications ----------
async function quizLine() {
  try { const b = await core().briefing(); const weak = b.focus[0]; const cards = (await db.getAll('cards')).filter((c) => !c.suspended && c.state !== 'new' && c.due <= Date.now());
    const pool = weak ? cards.filter((c) => (c.docId && weak.docId === c.docId)).concat(cards) : cards; const c = pool[0]; if (!c) return '';
    const f = c.fields && (c.fields.front || c.fields.Front || Object.values(c.fields)[0]); const t = String(f || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 110); return t ? L('سؤال من دروسك: ', 'From your lessons: ') + t : ''; } catch (e) { return ''; }
}
async function nudge() {
  const { tasks, sessions, ex, b } = await gather(); const today = ymd(new Date()); const ms = sessions.filter((s) => ymd(new Date(s.start || 0)) === today && s.kind !== 'game').reduce((a, s) => a + (s.duration || 0), 0);
  if (ms >= 10 * 60000) return null; const parts = []; const e = ex.find((x) => x.date >= today); if (e) parts.push(`${e.name}: ${daysLeft(e.date)} ${L('يوم', 'days')}`);
  const tk = tasks.find((t) => !t.done && t.date === today); if (tk) parts.push(L('مهمتك: ', 'Task: ') + tk.title); else if (b.focus[0]) parts.push(L('ابدأ بـ ', 'Start with ') + b.focus[0].name);
  if (b.dueCards) parts.push(`${b.dueCards} ${L('بطاقة مستحقة', 'cards due')}`); return { title: L('لم تدرس اليوم بعد', "You haven't studied yet today"), body: parts.join(' · ') || L('ابدأ بجلسة قصيرة 25 دقيقة', 'Start with one 25-minute session') };
}

// ---------- Ask my lecture: keyword search in transcripts (timings are approximate, as stored) ----------
const norm = (s) => String(s || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
async function askLecture(q) {
  const words = norm(q).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1); if (!words.length) return []; const recs = await db.getAll('recordings'); const lecs = new Map((await db.getAll('lectures')).map((l) => [l.id, l])); const out = [];
  for (const r of recs) { const segs = r.transcript && r.transcript.segments; if (!segs) continue;
    segs.forEach((s, i) => { const t = norm(s.text); const hit = words.filter((w) => t.includes(w)).length; if (hit) out.push({ score: hit / words.length, rec: r, lecture: lecs.get(r.lectureId) || null, start: s.start, text: String(s.text), ctx: (segs[i + 1] || {}).text || '' }); }); }
  return out.sort((a, b) => b.score - a.score).slice(0, 8);
}

// ---------- exam countdown (live, second-accurate: every tick is recomputed from Date.now(), so it never drifts) ----------
const targetOf = (e) => { const [y, m, d] = String(e.date).split('-').map(Number); const mm = toMin(e.time); return new Date(y, m - 1, d, mm == null ? 0 : Math.floor(mm / 60), mm == null ? 0 : mm % 60, 0, 0); };
const split = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }; };
const two = (n) => String(n).padStart(2, '0');
function countdownCard(e, { big = false } = {}) {
  const tgt = targetOf(e).getTime(); const lang = getLang() === 'ar' ? 'ar-u-nu-latn' : 'en-US';
  const units = [['d', L('يوم', 'Days')], ['h', L('ساعة', 'Hours')], ['m', L('دقيقة', 'Min')], ['s', L('ثانية', 'Sec')]];
  const nums = {}; const grid = h('div', { class: 'xcd-grid', role: 'timer', 'aria-live': 'off' }, ...units.map(([k, l]) => h('div', { class: 'xcd-cell' }, (nums[k] = h('div', { class: 'xcd-n' }, '00')), h('div', { class: 'xcd-l' }, l))));
  const status = h('div', { class: 'xcd-st small' }); const bar = h('i'); const barBox = e.created ? h('div', { class: 'xcd-bar', 'aria-hidden': 'true' }, bar) : null;
  const when = new Date(tgt).toLocaleString(lang, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', ...(e.time ? { hour: '2-digit', minute: '2-digit' } : {}) });
  const el = h('div', { class: 'xcd' + (big ? ' big' : '') }, h('div', null, h('div', { class: 'xcd-t' }, e.name), h('div', { class: 'xcd-w small' }, when + (e.time ? '' : L(' · العدّ حتى بداية اليوم', ' · counting to the start of the day')))), grid, barBox, status);
  let timer = 0; let seen = false; let last = null;
  const tick = () => { if (el.isConnected) seen = true; else if (seen) return;
    const ms = tgt - Date.now(); const sec = Math.ceil(ms / 1000); if (sec === last && ms > 0) { timer = setTimeout(tick, 250); return; } last = sec; const p = split(ms); nums.d.textContent = String(p.d); nums.h.textContent = two(p.h); nums.m.textContent = two(p.m); nums.s.textContent = two(p.s);
    el.classList.toggle('urgent', ms > 0 && ms < 86400000); el.classList.toggle('past', ms <= 0);
    status.textContent = ms <= 0 ? L('انتهى موعد الامتحان', 'The exam time has passed') : ms < 3600000 ? L('أقل من ساعة: راجع الملخص فقط', 'Under one hour: review your summary only') : ms < 86400000 ? L('الامتحان خلال 24 ساعة', 'Exam within 24 hours') : L(`المتبقي ${p.d} يوم و${p.h} ساعة`, `${p.d} days and ${p.h} hours remaining`);
    if (e.created && barBox) bar.style.width = Math.max(0, Math.min(100, ((Date.now() - e.created) / Math.max(1, tgt - e.created)) * 100)).toFixed(1) + '%';
    if (ms > 0) timer = setTimeout(tick, 250); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && el.isConnected) { clearTimeout(timer); tick(); } });
  tick(); return el;
}
async function countdownBoard({ prompt = false } = {}) {
  const now = Date.now(); const up = (await exams()).filter((e) => targetOf(e).getTime() > now).sort((a, c) => targetOf(a) - targetOf(c));
  if (!up.length) return prompt ? h('div', { class: 'xcd' }, h('div', { class: 'xcd-t' }, L('حدّد موعد امتحان مادة', 'Set a subject exam date')), h('div', { class: 'small' }, L('اكتب موعد الامتحان الذي أعلنته الجامعة (المادة والتاريخ والساعة) وسيظهر هنا العدّ التنازلي بالثانية.', 'Enter the exam date your university announced (subject, date, time) and a live countdown will appear here.')),
    h('button', { class: 'btn', type: 'button', onclick: () => { window.APEX_HUB_TAB = 'exams'; location.hash = '#/today'; } }, L('إضافة موعد امتحان', 'Add exam date'))) : null;
  const box = h('div', { class: 'xcd-board' }, countdownCard(up[0], { big: true }));
  up.slice(1, 4).forEach((e) => { const t = targetOf(e).getTime(); const line = h('div', { class: 'xcd-row' }, h('span', { class: 'grow' }, e.name), h('b', { style: { direction: 'ltr' } })); const b = line.lastChild;
    const tk = () => { if (!line.isConnected && line.__s) return; line.__s = line.isConnected; const p = split(t - Date.now()); b.textContent = `${p.d}d ${two(p.h)}:${two(p.m)}:${two(p.s)}`; setTimeout(tk, 1000 - (Date.now() % 1000)); }; tk(); box.append(line); });
  return box;
}
};

}
