

window.apexAdultBlocked = (function () {
  // Sexual-content guard for every image search and AI image prompt (Arabic + English, with obfuscation tricks).
  var EN = ['porn','porno','pornhub','pronhub','pornography','xxx','nude','nudes','nudity','naked','sex','sexual','sexy','sexting','erotic','erotica','fuck','fucking','fucked','dick','dildo','cock','penis','vagina','pussy','boobs','boob','tits','titties','nipple','nipples','nsfw','hentai','fetish','bdsm','orgy','blowjob','handjob','anal','horny','topless','stripper','escort','hooker','prostitute','prostitution','masturbation','masturbate','onlyfans','milf','incest','rape','bukkake','cumshot','gangbang','threesome','lesbian','genitals','genitalia','bondage','camgirl','cum','shemale','tranny','bareback','creampie','deepthroat','fisting','rimming','scat','watersport','voyeur','exhibitionist','pedophile','childporn','lolita','jailbait','barelylegal','adultfilm','sexvideo','sexchat','camsex','phonesex','eroticmassage','sensual','seductive','lingerie','bikini','swimsuit','underwear','panties','bra','cleavage','butt','ass','booty','thong','miniskirt','hotgirl','sexygirl','nakedgirl','nudegirl','pornstar','adultstar','xxxvideo','freeporn','pornsite','sexsite','adultsite','eroticphoto','nudephoto','nakedphoto'];
  var AR = ['سكس','سكسي','ناك','نيك','نيكه','منيوك','مص','لحس','كس','زب','قضيب','مهبل','شرج','طيز','بزاز','نهود','خول','شرموطه','عاهره','متناك','اغتصاب','اعراء','اباحي','اباحيه','بورن','بورنو','جنسي','جنسيه','جنسى','اغراء','فاضح','خلاعي','زنا','لواط','لوطي','ممحونه','قحبه','قحبة','ديوث','كسمك','كسختك','ممحون','شرموطة','عاهرة','اباحية','جنسية','مثير','مثيرة','اغرائي','فاحش','فحش','دعارة','بغاء','خلع','تعري','عاري','عارية','عريان','مؤخرة','ثدي','ثديين','حلمة','فرج','خصية','خصيتين','مبيض','رحم','بظر','مني','قذف','انتصاب','شهوة','شهواني','غريزة','جماع','مضاجعة','مداعبة','مغرية','بنفسجية'];
  var PIECE = /(.)\1+/g;
  var norm = function (x) {
    return String(x || '').normalize('NFKC').toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640\u200B-\u200F\u202A-\u202E\u2060-\u206F\u00AD]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/@/g, 'a').replace(/\$/g, 's').replace(/[!|]/g, 'i').replace(/0/g, 'o').replace(/1/g, 'i')
      .replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/8/g, 'b').replace(/9/g, 'q')
      .replace(/[^a-z\u0621-\u064a]+/g, ' ');
  };
  var collapse = function (t) { return t.replace(PIECE, '$1'); };
  var key = function (t) { return Array.from(t).sort().join(''); };
  var INNO = { pear: 1, pare: 1, reap: 1, spear: 1, dune: 1, dunes: 1, lana: 1, nala: 1 }; // harmless words that are anagrams of a blocked word
  var TERMS = Array.from(new Set(EN.concat(AR).map(function (t) { return collapse(norm(t)); })));
  // v5.392 Fariss: scientific anatomy/disease terms stay searchable in a
  // clear medical context; explicit sexual terms are always blocked.
  var SCI = { penis:1, vagina:1, genitals:1, genitalia:1, sexual:1, nipple:1, nipples:1, anal:1, 'قضيب':1, 'مهبل':1, 'شرج':1, 'جنسي':1, 'جنسيه':1, 'جنسى':1, 'فرج':1, 'خصيه':1, 'مبيض':1, 'رحم':1, 'بظر':1, 'ثدي':1, 'حلمه':1 };
  var MEDCTX = /(anatom|histolog|patholog|physiolog|disease|syndrome|disorder|diagnos|surg|clinic|medic|diagram|atlas|textbook|lecture|exam|تشريح|مخطط|مرض|امراض|علاج|جراحه|طبي|طبيه|محاضره|امتحان|كتاب|علم)/;
  return function (text, opts) {
    var deep = !(opts && opts.deep === false);
    var toks = norm(text).split(' ').filter(Boolean).map(collapse);
    var C = toks.join(''); var RC = Array.from(C).reverse().join('');
    if (!C) return false;
    var medOk = !!(opts && opts.medical) && MEDCTX.test(norm(text));
    for (var i = 0; i < TERMS.length; i++) {
      var t = TERMS[i], L = t.length, long = L >= 5;
      if (medOk && SCI[t]) continue;
      if (C === t || RC === t) return true;
      for (var j = 0; j < toks.length; j++) {
        var k = toks[j];
        if (k === t || Array.from(k).reverse().join('') === t) return true;
        if ((long || L === 4) && Math.abs(k.length - L) <= (long ? 1 : 0) && !INNO[k] && key(k) === key(t)) return true; // letters swapped
      }
      if (long && (C.indexOf(t) >= 0 || RC.indexOf(t) >= 0)) return true;        // inside a longer word or split by symbols
      if (long && deep) {                                                       // letters split by spaces/symbols and swapped (only runs of 1-2 letter pieces)
        var kt = key(t);
        for (var a = 0; a < toks.length; a++) {
          var run = ''; for (var b = a; b < toks.length && toks[b].length <= 2; b++) run += toks[b];
          for (var w = 0; w + L <= run.length; w++) if (key(run.substr(w, L)) === kt) return true;
        }
      }
    }
    return false;
  };
})();
window.apexSplitAdts = (function () {
// Split an AAC/ADTS byte stream into pieces of about segSec seconds, on frame boundaries (no decoding).
return function splitAdts(bytes, segSec) {
  const RATES = [96000,88200,64000,48000,44100,32000,24000,22050,16000,12000,11025,8000,7350];
  const frames = []; let p = 0, t = 0;
  while (p + 7 <= bytes.length) {
    if (bytes[p] !== 0xff || (bytes[p + 1] & 0xf0) !== 0xf0) { p++; continue; }   // resync on sync word
    const rate = RATES[(bytes[p + 2] >> 2) & 0x0f] || 44100;
    const len = ((bytes[p + 3] & 0x03) << 11) | (bytes[p + 4] << 3) | (bytes[p + 5] >> 5);
    if (len < 7 || p + len > bytes.length) break;
    frames.push({ start: p, len, t }); t += 1024 / rate; p += len;
  }
  const out = []; let cur = null;
  for (const f of frames) {
    if (!cur || f.t - cur.t0 >= segSec) { if (cur) out.push(cur); cur = { t0: f.t, from: f.start, to: f.start + f.len }; }
    else cur.to = f.start + f.len;
  }
  if (cur) out.push(cur);
  return out.map((c) => ({ offset: c.t0, bytes: bytes.subarray(c.from, c.to) }));
};
})();
(function(){var A={"assets/illustrations/welcome.svg": "assets/illustrations/welcome.svg", "assets/illustrations/empty-library.svg": "assets/illustrations/empty-library.svg", "assets/illustrations/empty-generic.svg": "assets/illustrations/empty-generic.svg", "assets/illustrations/pomodoro.svg": "assets/illustrations/pomodoro.svg", "assets/illustrations/achievement.svg": "assets/illustrations/achievement.svg", "assets/illustrations/empty-flashcards.svg": "assets/illustrations/empty-flashcards.svg", "assets/illustrations/empty-planner.svg": "assets/illustrations/empty-planner.svg", "assets/misc/inline-1.svg": "assets/misc/inline-1.svg", "assets/icons/icon-maskable.svg": "assets/icons/icon-maskable.svg", "assets/icons/logo.svg": "assets/icons/logo.svg", "assets/icons/icon.svg": "assets/icons/icon.svg"};var m=function(v){return (typeof v==='string'&&A[v])||v;};var d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{get:d.get,set:function(v){d.set.call(this,m(v));},configurable:true});var sa=Element.prototype.setAttribute;Element.prototype.setAttribute=function(k,v){return sa.call(this,k,(k==='src'&&this instanceof HTMLImageElement)?m(v):v);};})();
var __d={},__c={};function __r(k){if(__c[k])return __c[k];if(!__d[k])throw new Error('module not found '+k);var e=__c[k]={};__d[k](e);return e;}
window.__r=__r;window.apexSelfTest=function(){return __r('js/services/ai-generate.js').apexSelfTest.apply(null,arguments);};
__d['js/services/study-tracker.js'] = function(exports){'use strict';
// Reading & study time: counts time spent in documents, notes, exams, flashcards and the AI page.
// Stops after 5 minutes without interaction, or when the tab is hidden. Writes ordinary `sessions` (source 'reading'),
// so statistics use one ledger; overlaps with the pomodoro are counted once (see unionMs in stats-calc).
const db = __r('js/database/db.js');
const { unionMs } = __r('js/services/stats-calc.js');
const IDLE_MS = 5 * 60 * 1000, TICK_MS = 5000, FLUSH_MS = 15000, MIN_MS = 3000;
let lastAct = Date.now(), seg = null, timer = 0, busy = Promise.resolve();
const live = () => !document.hidden && Date.now() - lastAct < IDLE_MS;
const same = (a, b) => !!a && !!b && a.kind === b.kind && a.refId === b.refId;
function ctxOf(hash) {
  const parts = (hash || location.hash || '').replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
  const [r, a] = parts, last = parts.length > 1 ? parts[parts.length - 1] : null;
  if (r === 'library' && a === 'doc' && parts[2]) return { kind: 'doc', refId: parts[2] };
  if (r === 'notes') return { kind: 'note', refId: a || 'all' };
  if (r === 'exams') return { kind: 'exam', refId: last || 'all' };
  if (r === 'flashcards') return { kind: 'deck', refId: parts[2] || 'all' };
  if (r === 'ai') return { kind: 'ai', refId: 'ai' };
  return null;
}
const run = (fn) => { busy = busy.then(fn, fn).catch(() => {}); return busy; };
async function writeSeg(s) {
  const dur = s.last - s.start; if (dur < MIN_MS) return;
  const rec = { start: s.start, end: s.last, duration: dur, source: 'reading', kind: s.ctx.kind, refId: s.ctx.refId, subjectId: null, taskId: null, documentId: s.ctx.kind === 'doc' ? s.ctx.refId : null };
  if (s.id) await db.put('sessions', { ...rec, id: s.id });
  else { const id = 'ses_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); await db.create('sessions', { ...rec, id }, 'ses'); s.id = id; }
  window.dispatchEvent(new Event('study-saved'));
}
function startTimer() { if (!timer) timer = setInterval(tick, TICK_MS); }
function stopTimer() { clearInterval(timer); timer = 0; }
function tick() {
  if (!seg) return stopTimer();
  if (!live()) return closeSeg();
  const now = Date.now();
  // Time counts up to the last interaction (plus one tick), never through the idle stretch.
  seg.last = Math.max(seg.last, Math.min(now, lastAct + TICK_MS));
  if (now - (seg.flushed || seg.start) >= FLUSH_MS) { seg.flushed = now; const s = seg; run(() => writeSeg(s)); }
}
function openSeg(c) { const now = Date.now(); seg = { ctx: c, start: now, last: now, id: null, flushed: now }; startTimer(); }
function closeSeg() { const s = seg; seg = null; stopTimer(); if (s) run(() => writeSeg(s)); }
function onRoute() {
  const c = ctxOf();
  if (seg && same(seg.ctx, c) && live()) return;
  closeSeg();
  if (c && live()) openSeg(c);
}
const act = () => { lastAct = Date.now(); if (!seg && !document.hidden) { const c = ctxOf(); if (c) openSeg(c); } };
['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'touchmove', 'scroll'].forEach((e) => document.addEventListener(e, act, { capture: true, passive: true }));
window.addEventListener('hashchange', onRoute);
document.addEventListener('visibilitychange', () => { if (document.hidden) closeSeg(); else { lastAct = Date.now(); onRoute(); } });
window.addEventListener('pagehide', closeSeg);
// Total reading time of one item (used by the viewers' label). Overlaps counted once.
async function total(kind, refId) {
  const all = await db.getAll('sessions');
  return unionMs(all.filter((x) => x.source === 'reading' && x.kind === kind && x.refId === refId));
}
window.apexStudy = { total, touch: () => act() };
onRoute();
};

__d['js/app.js'] = function(exports){'use strict';
  const L = (a, e) => (document.documentElement.lang === 'ar' ? a : e);
__r('js/services/study-tracker.js');

const { openDB } = __r('js/database/db.js');
const db = __r('js/database/db.js');
const { loadPrefs, getPrefs, setPref, onPrefs } = __r('js/services/prefs.js');
const { setLang, t, getLang } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { h } = __r('js/services/utils.js');
const { startRouter, setNavListener, go, refresh, loadQuality } = __r('js/router.js');
const { modal, formDialog, toast } = __r('js/components/ui.js');
const { syncTaskReminders, syncReviewReminder } = __r('js/services/notify.js');
try { __r('js/services/academic-core.js').init(); } catch (e) { console.warn('academic-core init failed', e); }

const MAIN = [
  ['home', 'home', 'nav_home'], ['library', 'library', 'nav_library'], ['flashcards', 'cards', 'nav_flashcards'], ['mindstudio', 'map', 'nav_mindstudio']
];
const MORE_GROUPS = [
  ['تعلّم', 'Learn', [['anatomy', 'user', 'nav_anatomy'], ['lectures', 'mic', 'nav_lectures'], ['audiolec', 'audiolec', 'nav_audiolec'], ['exams', 'exam', 'nav_exams'], ['ai', 'ai', 'nav_ai']]],
  ['تنظيم', 'Organize', [['today', 'target', 'nav_today'], ['planner', 'planner', 'nav_planner'], ['notes', 'note', 'nav_notes'], ['pomodoro', 'timer', 'nav_pomodoro'], ['stats', 'stats', 'nav_stats'], ['search', 'search', 'nav_search']]],
  ['مجتمع', 'Community', [['social', 'target', 'nav_social']]],
  ['حساب', 'Account', [['profile', 'user', 'nav_profile'], ['settings', 'settings', 'nav_settings'], ['help', 'info', 'nav_help'], ['backup', 'backup', 'nav_backup']]]
];
const MORE = MORE_GROUPS.flatMap((g) => g[2]);

const UI_THEMES = ['apex-light','apex-dark','indigo','teal','dark','forest','burgundy','slate','sand','ocean','rose','atlas-light','atlas-dark','graphite-light','graphite-dark','serenity-light','serenity-dark','parchment-light','parchment-dark','tide-light','tide-dark','lilac-light','lilac-dark','olive-stone-light','olive-stone-dark','rosewood-light','rosewood-dark']; // v5.410: +8 paired themes (light+dark), old 11 ids untouched
const UI_THEME_META = { 'apex-light':'#172554', 'apex-dark':'#0E1424', indigo:'#1E1B4B', teal:'#134E4A', dark:'#0B1120', forest:'#14532D', burgundy:'#4C0519', slate:'#0F172A', sand:'#78350F', ocean:'#0C4A6E', rose:'#500724', 'atlas-light':'#243E58', 'atlas-dark':'#0B141F', 'graphite-light':'#2B2F34', 'graphite-dark':'#0E1012', 'serenity-light':'#1E4A43', 'serenity-dark':'#0A1412', 'parchment-light':'#46351F', 'parchment-dark':'#140F0A', 'tide-light':'#21485C', 'tide-dark':'#09141A', 'lilac-light':'#3D2C5C', 'lilac-dark':'#100B1A', 'olive-stone-light':'#3F4438', 'olive-stone-dark':'#101208', 'rosewood-light':'#4E2A28', 'rosewood-dark':'#150C0D' };
function applyTheme() {
  const p = getPrefs();
  const ui = UI_THEMES.includes(p.uiTheme) ? p.uiTheme : (p.theme === 'dark' ? 'apex-dark' : 'apex-light');
  const theme = (ui === 'apex-dark' || ui === 'dark' || ui.endsWith('-dark')) ? 'dark' : 'light'; // v5.410 paired themes
  document.documentElement.classList.add('theme-switching');
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.uiTheme = ui;
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.remove('theme-switching')));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', UI_THEME_META[ui] || '#172554');
}

function paintOfflineIndicator(online = navigator.onLine) {
  const el = document.getElementById('offline-indicator'); if (!el) return;
  const ar = getLang() === 'ar';
  el.hidden = !!online;
  document.documentElement.classList.toggle('is-offline', !online);
  // onLine can be false at boot while connected; verify before keeping banner
  if (!online && typeof __apexProbeOnline === 'function') __apexProbeOnline();
  const title = el.querySelector('.ds-state__title'); const body = el.querySelector('.ds-state__body');
  if (title) title.textContent = ar ? 'أنت غير متصل بالإنترنت' : 'You are offline';
  if (body) body.textContent = ar ? 'المكتبة والبطاقات والبحث المحلي تعمل؛ مزايا Gemini والإرسال تنتظر عودة الاتصال.' : 'Library, cards and local search still work; Gemini and sending wait for connection.';
}
window.__apexPaintOffline = paintOfflineIndicator;
// v5.231: navigator.onLine lies on Android (false while connected). Verify
// with a tiny same-origin probe before showing the offline banner.
let __apexProbeAt = 0;
async function __apexProbeOnline() { const now = Date.now(); if (now - __apexProbeAt < 8000) return; __apexProbeAt = now;
  try { const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 3500);
    const r = await fetch('manifest.json?probe=' + now, { cache: 'no-store', signal: ctl.signal }); clearTimeout(to);
    if (r.ok) paintOfflineIndicator(true); } catch (e) { /* truly offline: banner stays */ } }
window.addEventListener('online', () => paintOfflineIndicator(true));
window.addEventListener('offline', () => { paintOfflineIndicator(false); __apexProbeOnline(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !navigator.onLine) __apexProbeOnline(); });
// v5.231 visible autosave: every local write/model/sheet save shows proof.
window.__apexAutosave = (kind) => { try { localStorage.setItem('apex.autosave.at', String(Date.now())); } catch (e) {}
  let pill = document.getElementById('apex-autosave-pill');
  if (!pill) { pill = document.createElement('div'); pill.id = 'apex-autosave-pill'; pill.setAttribute('role', 'status');
    pill.style.cssText = 'position:fixed;inset-inline-start:10px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:60;background:var(--surface,#fff);color:var(--text,#111);border:1px solid var(--border,#ddd);border-radius:999px;padding:4px 10px;font-size:.72rem;box-shadow:0 2px 10px rgba(0,0,0,.15);pointer-events:none';
    document.body.append(pill); }
  const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  pill.textContent = (getLang() === 'ar' ? '✓ حُفظ تلقائيًا على جهازك ' : '✓ Autosaved on your device ') + t;
  const nowMs = Date.now(); if (nowMs - (pill.__shownAt || 0) < 30000) return; pill.__shownAt = nowMs;
  pill.hidden = false; clearTimeout(pill.__h); pill.__h = setTimeout(() => { pill.hidden = true; }, 2500); }; // v5.416 weak-phone: proof at most once/30s, never permanent

function buildNav(active) {
  const side = document.getElementById('sidebar'); side.textContent = '';
  side.append(
    h('div', { class: 'brand' }, h('img', { src: 'assets/icons/icon.svg', alt: '' }), h('div', null, h('b', null, 'APEX 27'), h('small', null, t('tagline')))),
    ...MAIN.map(([r, ic, k]) => navItem(r, ic, k, active)),
    h('div', { class: 'nav-sep' }),
    ...MORE.map(([r, ic, k]) => navItem(r, ic, k, active))
  );
  const bottom = document.getElementById('bottomnav'); bottom.textContent = '';
  const SHORT = { home: ['الرئيسية', 'Home'], library: ['المكتبة', 'Library'], flashcards: ['المراجعة', 'Review'], mindstudio: ['Mind Studio', 'Mind Studio'] };
  MAIN.forEach(([r, ic, k]) => bottom.append(h('button', { class: r === active ? 'active' : '', 'aria-current': r === active ? 'page' : null, 'aria-label': t(k), onclick: () => go(r), html: icon(ic) + `<span>${L(SHORT[r][0], SHORT[r][1])}</span>` })));
  const moreActive = MORE.some(([r]) => r === active);
  /* v5.350 Fariss: «الغي خريطة ابيكس» — APEX map cancelled entirely;
     the More button is back and opens the sections sheet. */
  bottom.append(h('button', { class: moreActive ? 'active' : '', 'aria-haspopup': 'dialog', 'aria-label': t('nav_more'), onclick: () => openMore(), html: icon('more') + `<span>${L('المزيد', 'More')}</span>` }));
}
const navItem = (r, ic, k, active) => h('button', { class: 'nav-item' + (r === active ? ' active' : ''), 'aria-current': r === active ? 'page' : null, onclick: () => go(r), html: icon(ic) + `<span>${t(k)}</span>` });

function openMore() {
  const m = modal({
    title: t('nav_more'),
    // v5.339 (Fariss 2026-12-24 «امسح زر ميزات»): no features button anywhere —
    // not floating, not in More. The features themselves stay in their places.
    body: h('div', { class: 'more-groups' }, MORE_GROUPS.map(([ar, en, items]) => h('section', { class: 'more-group', 'aria-label': L(ar, en) }, h('h3', { class: 'more-group-title' }, L(ar, en)), items.map(([r, ic, k]) => h('button', { class: 'more-row', type: 'button', onclick: () => { m.close(); go(r); }, html: icon(ic) + `<span>${t(k)}</span>` }))))),
    actions: [{ label: t('close'), kind: 'ghost' }]
  });
}

let lastActive = 'home';
setNavListener((name) => { lastActive = name; buildNav(name); });

async function askDevice() {
  const ar = getLang() === 'ar';
  const r = await formDialog({
    title: ar ? 'أي جهاز تستخدم؟' : 'Which device do you use?',
    fields: [{ name: 'device', label: ar ? 'اختر نوع الجهاز لتجربة مناسبة' : 'Pick your device type for the best experience', type: 'select', value: 'phone',
      options: [{ value: 'phone', label: ar ? 'هاتف' : 'Phone' }, { value: 'tablet', label: ar ? 'تابلت' : 'Tablet' }] }],
    submitLabel: ar ? 'متابعة' : 'Continue'
  });
  await setPref('deviceType', r && r.device === 'tablet' ? 'tablet' : (r ? 'phone' : 'tablet'));
  document.body.dataset.device = getPrefs().deviceType;
}

async function onboarding() {
  await askDevice();
  const r = await formDialog({
    title: t('welcome_title'),
    fields: [
      { name: 'userName', label: t('your_name'), type: 'text', value: '' },
      { name: 'lang', label: t('language'), type: 'select', value: getLang(), options: [{ value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }] }
    ],
    submitLabel: t('get_started'),
    extra: h('img', { src: 'assets/illustrations/welcome.svg', alt: '', style: { width: '100%', borderRadius: '16px' } })
  });
  await setPref('onboarded', true);
  if (r) { await setPref('userName', r.userName || ''); if (r.lang !== getLang()) await setPref('lang', r.lang); }
}

async function registerSW() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  // v5.205: SW registration + update check run in idle time after first
  // paint, never competing with boot on a weak network; the old code also
  // called reg.update() immediately on top of register()'s own check.
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
  idle(async () => {
    try {
      const reg = (await navigator.serviceWorker.getRegistration()) || await navigator.serviceWorker.register('service-worker.js', { updateViaCache: 'none' }) /* v10 old-browser conflict: head script already registered; reuse it, one registration owner */ /* v10 delivery fix (Fariss «ما وصلني» 2026-12-29): GitHub Pages serves service-worker.js with HTTP cache, so the default updateViaCache hid same-day publishes for minutes; 'none' makes every check ask the network (SW ~26KB gz, throttled below). */;
      // v5.364 data fix (Fariss): reg.update() with updateViaCache:'none'
      // re-downloads service-worker.js (~45KB) on EVERY app return/reconnect.
      // Throttle to once per hour (v5.391 data-quiet); a fresh publish is still found on
      // the next open after the window, and the banner path is unchanged.
      const check = () => { try { const last = +localStorage.getItem('apex-sw-check-at') || 0;
        if (Date.now() - last < 60000) return; /* v10 delivery fix: 5min throttle + HTTP-cached SW script kept Fariss on the old shell after publishes («ما وصلني»); 60s + updateViaCache:'none' */ localStorage.setItem('apex-sw-check-at', String(Date.now())); } catch (e) {}
        reg.update().catch(() => {}); };
      check(); // v5.215: Fariss stayed on a stale shell; check now, on reconnect, and on return to the app
      window.addEventListener('online', check);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
      // v10 delivery fix 3: while the app stays open (PWA resume never
      // re-navigates), probe a ~40-byte build.json every 3 minutes and
      // only pay the ~26KB SW-script check when the build actually
      // changed. Cache-busting query defeats the Pages edge cache; the
      // SW fetch handler lets probe= requests straight to network.
      const myBuild = (document.querySelector('meta[name="apex-build"]') || {}).content || '';
      const probe = async () => { if (document.hidden) return; /* v10 delivery fix 4: navigator.onLine is false on Fariss Android while online (proven v5.416) — gating the probe on it silently disabled update discovery on his phone */
        try { const r = await fetch('build.json?probe=' + Date.now(), { cache: 'no-store' });
          if (!r.ok) return; const j = await r.json();
          if (j && j.build && myBuild && j.build !== myBuild) { try { localStorage.removeItem('apex-sw-check-at'); } catch (e) {} check(); }
        } catch (e) {} };
      /* .43 Fariss «.42 ما وصلني»: probe every minute (40 bytes) and on
         every return path — focus/pageshow/online — so a publish lands
         in one update without closing the app or waiting 3 minutes. */
      probe(); setInterval(probe, 60000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) probe(); });
      window.addEventListener('focus', probe);
      window.addEventListener('pageshow', probe);
      window.addEventListener('online', probe);
      const conn = navigator.connection || {};
      const autoLargeAllowed = !conn.saveData && (conn.type === 'wifi' || conn.type === 'ethernet') && !/(^|-)(slow-2g|2g|3g)$/.test(conn.effectiveType || '');
      window.__apexAutoLargeAllowed = autoLargeAllowed;
      // v5.235 Fariss condition: after the first download everything
      // autosaves with NO extra steps. On first install the controller is
      // still null in this idle tick, so also fire on controllerchange and
      // via the active worker — otherwise optional packs/lower-limb would wait
      // for a manual reload. v5.391: heavy packs auto-download ONLY on known
      // Wi-Fi/ethernet; on cellular/unknown the passes verify only (no bytes).
      const sendCacheMsgs = () => {
        const w = navigator.serviceWorker.controller || reg.active;
        if (!w) return;
        w.postMessage({ type: 'apex-cache-optional', verifyOnly: !autoLargeAllowed });
        w.postMessage({ type: 'apex-cache-anatomy', verifyOnly: !autoLargeAllowed });
        w.postMessage({ type: 'apex-cache-movement' }); /* .44: movement core resumable background, never blocks update */
        w.postMessage({ type: 'apex-cache-critical' }); /* .45: all critical resumable background; shell-only activation */
      };
      /* .46 ROOT: background cache downloads fired on every open and saturated Fariss's 2-3KB/s Zain link, starving the update install (.39 stuck through .45). Update check/probe run FIRST; background starts after 90s. */
      setTimeout(sendCacheMsgs, 90000);
      navigator.serviceWorker.addEventListener('controllerchange', () => setTimeout(sendCacheMsgs, 90000), { once: true });
      // v5.256: handshake update. The new worker announces
      // 'apex-update-ready'; this page holds it ('apex-update-hold') and
      // shows the banner with the exact version. Pages without this
      // handshake (v5.254 and older) never hold, so the worker activates
      // itself and they reload on controllerchange — no waiting deadlock.
      const hadController = !!navigator.serviceWorker.controller;
      let apexUpdateAccepted = false;
      // v5.415: never reload during an exam (any same-origin frame) or a recording.
      const examIn = (w) => { try { return /exams\/take\//.test(w.location.hash); } catch (e) { return false; } };
      const apexBusy = () => examIn(window) || [...document.querySelectorAll('iframe')].some((f) => examIn(f.contentWindow)) || !!(window.__apexRec && window.__apexRec.state !== 'inactive');
      let reloadTimer = 0;
      const safeReload = () => { if (!apexBusy()) { location.reload(); return; } if (!reloadTimer) reloadTimer = setInterval(() => { if (!apexBusy()) { clearInterval(reloadTimer); location.reload(); } }, 3000); };
      const showUpdateBanner = (worker, ver) => {
        if (!worker || document.getElementById('apex-update-banner')) return;
        const ar = getLang() === 'ar';
        const vtxt = ver ? (' v' + ver) : '';
        /* v5.309: compact dismissible pill (design.css positions it);
           handshake/accept/later/auto-accept behaviour unchanged. */
        const later = () => { bar.remove(); setTimeout(() => showUpdateBanner(worker, ver), 600000); };
        const bar = h('div', { id: 'apex-update-banner', role: 'status' },
          h('span', null, ar ? ('وصل تحديث APEX' + vtxt + ' — بياناتك محفوظة.') : ('APEX update' + vtxt + ' ready — data untouched.')),
          h('button', { class: 'btn', type: 'button', onclick: () => { apexUpdateAccepted = true; worker.postMessage({ type: 'apex-skip-waiting' }); } }, ar ? 'حدّث الآن' : 'Update now'),
          h('button', { class: 'btn secondary', type: 'button', onclick: later }, ar ? 'لاحقًا' : 'Later'),
          h('button', { class: 'apex-update-x', type: 'button', 'aria-label': ar ? 'إخفاء تنبيه التحديث' : 'Dismiss update notice', onclick: later }, '✕'));
        document.body.append(bar);
      };
      navigator.serviceWorker.addEventListener('message', (e) => {
        if (e.data && e.data.type === 'apex-update-ready' && e.source) {
          // v10 delivery fix 3: never hold the new worker for a banner
          // tap (Fariss «ما وصلني لسه»); accept immediately, reload is
          // deferred only while an exam/recording is busy.
          apexUpdateAccepted = true;
          try { e.source.postMessage({ type: 'apex-skip-waiting' }); } catch (err) {}
        }
      });
      if (reg.waiting && navigator.serviceWorker.controller) { apexUpdateAccepted = true; try { reg.waiting.postMessage({ type: 'apex-skip-waiting' }); } catch (e) {} }
      reg.addEventListener('updatefound', () => {
        const w = reg.installing; if (!w) return;
        w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { apexUpdateAccepted = true; try { w.postMessage({ type: 'apex-skip-waiting' }); } catch (e) {} } });
      });
      /* v10 old-browser conflict: reload on controllerchange is owned
         solely by the index head script (exam/recording deferral there);
         apex-core no longer competes with its own reload handler. */
      // Post-update notice with exact version (identity proof after reopen).
      try {
        const ctrl = navigator.serviceWorker.controller;
        if (ctrl) {
          const ch = new MessageChannel();
          ch.port1.onmessage = (e) => {
            const ver = e.data && e.data.version; if (!ver) return;
            /* .35 actual-build self-display + visible install failure:
               About reads this; a failed update is never silent again. */
            window.__apexBuildActual = { shell: myBuild, sw: ver,
              complete: !!(e.data && e.data.complete),
              installError: (e.data && e.data.installError) || null };
            const ie = e.data && e.data.installError;
            if (ie && ie.version && ie.version !== ver && !document.getElementById('apex-install-error')) {
              const ar0 = getLang() === 'ar';
              const bar0 = h('div', { id: 'apex-install-error', role: 'alert' },
                h('span', null, ar0 ? ('فشل تثبيت تحديث ' + ie.version + ' — لسه على ' + ver + '. السبب: ' + String(ie.error || '').slice(0, 120)) : ('Update ' + ie.version + ' failed to install — still on ' + ver + '.')),
                h('button', { class: 'btn', type: 'button', onclick: () => { bar0.remove(); check(); } }, ar0 ? 'إعادة محاولة التحديث' : 'Retry update'),
                h('button', { class: 'apex-update-x', type: 'button', 'aria-label': ar0 ? 'إغلاق' : 'Close', onclick: () => bar0.remove() }, '✕'));
              document.body.append(bar0);
            }
            const seen = localStorage.getItem('apex-sw-seen-version');
            localStorage.setItem('apex-sw-seen-version', ver);
            // Migration from a pre-handshake page never stored `seen`;
            // reused>0 in the install stats proves an update over an
            // existing install (fresh installs download everything).
            const isUpdate = (seen && seen !== ver) || (!seen && e.data && e.data.reused > 0);
            if (isUpdate && !document.getElementById('apex-updated-note')) {
              const ar = getLang() === 'ar';
              const note = h('div', { id: 'apex-updated-note', role: 'status' },
                h('span', null, ar ? ('تم التحديث إلى APEX v' + ver + ' — بياناتك سليمة.') : ('Updated to APEX v' + ver + ' — your data is intact.')),
                h('button', { class: 'apex-update-x', type: 'button', 'aria-label': ar ? 'إغلاق' : 'Close', onclick: () => note.remove() }, '✕'));
              document.body.append(note);
              setTimeout(() => { try { note.remove(); } catch (e) {} }, 12000);
            }
          };
          ctrl.postMessage({ type: 'apex-get-status' }, [ch.port2]);
        }
      } catch (e) {}
    } catch (e) { console.warn('SW registration failed', e); }
  }, { timeout: 1000 });
}

// v5.399 Fariss: «امسح الخرائط المعمولات كلهن» — one-time removal of every
// already-made/generated mind map on this device: Mind Studio + legacy
// map databases (incl. node-image blobs), generated/imported map JSON
// files in the library (document + blob + task/session references),
// mindmap generation jobs, and open/last references. The empty Mind
// Studio editor and future generation stay; no seed maps are recreated.
// Anatomy and every other APEX store are untouched. The flag is
// written only after all deletions succeed, so a blocked database is
// retried on the next boot instead of being falsely marked done.
async function clearMadeMindMapsOnce() {
  const FLAG = 'apex.mindmaps.cleared.v5399';
  try { if (localStorage.getItem(FLAG) === '1') return true; } catch (e) { return false; }
  const deleteDb = (name) => new Promise((resolve) => {
    let req;
    try { req = indexedDB.deleteDatabase(name); } catch (e) { resolve(false); return; }
    req.onsuccess = () => resolve(true);
    req.onerror = () => resolve(false);
    req.onblocked = () => resolve(false);
  });
  const isMapDoc = async (doc) => {
    const name = String(doc.fileName || doc.name || '');
    if (/^APEX-mindmap-.*\.json$/i.test(name) || /\.mind\.json$/i.test(name)) return true;
    if (!/\.json$/i.test(name) || !doc.blobId) return false;
    try {
      const rec = await db.get('blobs', doc.blobId);
      const blob = rec && rec.blob;
      if (!blob || typeof blob.text !== 'function' || blob.size > 8 * 1024 * 1024) return false;
      const data = JSON.parse(await blob.text());
      return data && (data.app === 'APEX Mind Studio' || data.kind === 'apex-mindmap' ||
        (data.map && data.map.nodes && data.map.roots) ||
        (data.root && Array.isArray(data.root.children)) ||
        (data.title && data.root && typeof data.root === 'object'));
    } catch (e) { return false; }
  };
  try {
    const docs = await db.getAll('documents');
    const mapDocs = [];
    for (const doc of docs) if (await isMapDoc(doc)) mapDocs.push(doc);
    const docIds = new Set(mapDocs.map((d) => d.id));
    const entries = [];
    for (const doc of mapDocs) {
      entries.push({ store: 'documents', deleteKey: doc.id });
      if (doc.blobId) entries.push({ store: 'blobs', deleteKey: doc.blobId });
    }
    for (const store of ['tasks', 'sessions']) {
      for (const row of await db.getAll(store)) {
        if (row.documentId && docIds.has(row.documentId)) entries.push({ store, deleteKey: row.id });
      }
    }
    if (entries.length) await db.writeManyAtomic(entries);
    const deleted = await Promise.all([deleteDb('apex-mind-studio'), deleteDb('apex-mindmaps')]);
    if (!deleted.every(Boolean)) return false;
    try {
      ['apex.mindmap.openId', 'apex.mindmap.last'].forEach((k) => localStorage.removeItem(k));
      localStorage.setItem('apex.mindstudio.seeded', '1');
      const jobs = JSON.parse(localStorage.getItem('apex_generate_jobs_v1') || '[]');
      if (Array.isArray(jobs)) localStorage.setItem('apex_generate_jobs_v1',
        JSON.stringify(jobs.filter((j) => !j || j.kind !== 'mindmap')));
      localStorage.setItem(FLAG, '1');
    } catch (e) { return false; }
    return true;
  } catch (e) { return false; }
}

async function boot() {
  const msg = document.getElementById('boot-msg');
  /* .13 BOOT-STUCK (Fariss 2027-01-01): every stage is named for the
     watchdog, DB open is time-boxed (a blocked IndexedDB hung the
     splash forever with no error), and the one-time mind-map cleanup
     no longer blocks first render — it scanned every document/blob
     before the router ever painted. */
  const stage = (x) => { try { window.__apexBootStage = x; } catch (e) {} };
  const timeBox = (p, ms, label) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(label)), ms))]);
  try {
    stage('db');
    await timeBox(openDB(), 10000, 'فتح قاعدة البيانات المحلية أخذ وقتًا طويلًا');
    const cleanupLater = () => { clearMadeMindMapsOnce().catch(() => {}); };
    // v5.257: smart whiteboard removed (owner decision 2026-12-21) — one-time cleanup of its local leftovers.
    try { ['apex.wb.lecture.v1', 'apex_wb_gemini_tts', 'apex_wb_langmode', 'apex_wb_last'].forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
    try { indexedDB.deleteDatabase('apex-wb-cache'); } catch (e) { /* ignore */ }
    stage('prefs');
    await timeBox(loadPrefs(), 10000, 'قراءة الإعدادات المحلية أخذت وقتًا طويلًا');
    setLang(getPrefs().lang); applyTheme(); paintOfflineIndicator(); if (!navigator.onLine) __apexProbeOnline();
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
    document.body.dataset.ready = '1';
    stage('router');
    /* Router time-boxed too: if first render hangs (module/network),
       splash still lifts and the router finishes in background instead
       of Fariss sitting on the icon screen. */
    await timeBox(startRouter(), 12000, 'router-slow').catch((e) => { if (!/router-slow/.test(String(e && e.message))) throw e; console.warn('first render slow, splash lifted', e); });
    document.getElementById('boot')?.remove(); // v5.205: splash ends at first render, before secondary inits
    stage('done');
    try { sessionStorage.removeItem('apex-boot-reloaded'); } catch (e) {}
    cleanupLater();
    window.__apexBootMs = Date.now() - (window.__apexBootStart || Date.now()); // v5.205 boot timing evidence
    // v5.414 Fariss: floating pomodoro cancelled for good — no init, no bubble.
    try { __r('js/features/lectures/lectures.js').init(); } catch (e) { console.warn('lectures', e); }
    registerSW();
    /* v10 data rule (Fariss: download on press only): apex-quality.js
       (182KB) is NOT idle-preloaded; flashcards/planner/exams/ai routes
       load it on demand via loadQuality(), other uses are guarded. */
    if (!getPrefs().onboarded) { await onboarding(); } else if (!getPrefs().deviceType) { await askDevice(); }
    document.body.dataset.device = getPrefs().deviceType || '';
    window.__apexPrefs = { getPrefs, setPref }; window.__apexNotify = { syncTasks: () => db.getAll('tasks').then(syncTaskReminders).catch(() => {}), syncReviewReminder };
    db.getAll('tasks').then(syncTaskReminders).catch(() => {});
    syncReviewReminder().catch(() => {});
    db.onChange(({ store, silent }) => { if (!silent && window.__apexAutosave) window.__apexAutosave(store); if (store === 'tasks') db.getAll('tasks').then(syncTaskReminders).catch(() => {}); }); // v5.231 visible autosave on every committed write
  } catch (e) {
    console.error(e);
    msg.style.color = '#fecaca'; msg.style.cssText += ';opacity:1;max-width:480px;line-height:1.8;padding:0 16px';
    if (/IDBFactory|IndexedDB|denied|SecurityError/i.test(String(e && (e.message || e)))) {
      msg.innerHTML = '<b style="color:#fbbf24">المتصفح يمنع حفظ البيانات في هذا السياق</b><br>افتح الملف في <b>Chrome</b> بكتابة المسار في شريط العنوان، مثلاً: <b dir="ltr">file:///sdcard/Download/APEX_27.html</b><br>ولا تفتحه من مدير الملفات أو من معاينة داخل تطبيق آخر.<br><br><span dir="ltr">Storage is blocked here. Open the file in Chrome using its file:/// address.</span>';
    } else msg.textContent = 'حدث خطأ عند بدء APEX. أعد التحميل؛ بياناتك المحلية محفوظة. (' + e.message + ')'; var rb=document.createElement('button'); rb.textContent='إعادة المحاولة'; rb.onclick=function(){location.reload();}; msg.append(document.createElement('br'),rb);
  }
}

onPrefs((k) => {
  if (k === 'lang') { setLang(getPrefs().lang); paintOfflineIndicator(); buildNav(lastActive); refresh(); }
  if (k === 'theme' || k === 'uiTheme') applyTheme();
});

window.addEventListener('error', (e) => console.error('Unhandled error', e.message));
boot();

};
__d['js/features/float/float-pomo.js'] = function(exports){'use strict';
// v5.414 Fariss: «إلغاء البودومورو الطائف نهائيًا» — the floating bubble is
// deleted (no DOM, no drag, no panel). This module now only carries the
// pomodoro PAGE sounds: end bell, clock tick, focus noise.
const db = __r('js/database/db.js');
const { getPrefs } = __r('js/services/prefs.js');
const NOISE = ['off', 'white', 'pink', 'brown'];
const NOISE_LABEL = { off: ['إيقاف', 'Off'], white: ['ضوضاء بيضاء', 'White noise'], pink: ['ضوضاء وردية', 'Pink noise'], brown: ['ضوضاء بنية', 'Brown noise'] };
const cfg = () => getPrefs().pomo;
let actx = null, nSrc = null, nGain = null, nKind = null;
const noiseBufs = {};
function ensureCtx() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function playBell() {
  const ctx = ensureCtx(); if (!ctx || cfg().sound === false) return;
  const now = ctx.currentTime;
  [[523.25, 1, 2.6], [1046.5, 0.35, 1.9], [1568, 0.18, 1.4], [2093, 0.08, 0.9]].forEach(([f, a, dec]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.5 * a, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dec);
    o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + dec + 0.05);
  });
}
let lastTickSec = -1;
function tickSound(st) {
  const c = cfg();
  if (!st || st.status !== 'running' || c.tick !== true) { lastTickSec = -1; return; }
  const sec = Math.ceil(Math.max(0, st.endsAt - Date.now()) / 1000);
  if (sec === lastTickSec || sec <= 0) return;
  lastTickSec = sec;
  const ctx = ensureCtx(); if (!ctx) return;
  const now = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.value = sec % 2 === 0 ? 1250 : 1900;
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.32, now + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.09);
}
function noiseBuffer(kind) {
  if (noiseBufs[kind]) return noiseBufs[kind];
  const len = actx.sampleRate * 4, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'white') d[i] = w * 0.5;
    else if (kind === 'pink') {
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    } else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
  }
  return (noiseBufs[kind] = buf);
}
function noiseOff() { if (nSrc) { try { nSrc.stop(); } catch (e) {} nSrc.disconnect(); nSrc = null; } nKind = null; }
function unlockNoise() { ensureCtx(); }
async function syncNoise() {
  const c = cfg(); const kind = NOISE.includes(c.noise) ? c.noise : 'off';
  let st = null;
  try { st = await db.kvGet('stats', 'pomo-state', null); } catch (e) { /* ignore */ }
  const want = kind !== 'off' && st && st.status === 'running' && st.phase === 'focus';
  if (!want) return noiseOff();
  const ctx = ensureCtx(); if (!ctx) return;
  const vol = Math.min(1, Math.max(0, Number(c.noiseVol ?? 0.35)));
  if (nKind !== kind || !nSrc) {
    noiseOff();
    nSrc = ctx.createBufferSource(); nSrc.buffer = noiseBuffer(kind); nSrc.loop = true;
    nGain = ctx.createGain(); nGain.gain.value = vol;
    nSrc.connect(nGain); nGain.connect(ctx.destination); nSrc.start(); nKind = kind;
  } else nGain.gain.value = vol;
}
exports.init = () => { document.querySelectorAll('.fp-root').forEach((el) => el.remove()); };
exports.isOn = () => false;
exports.setOn = () => {};
exports.unlockNoise = unlockNoise;
exports.playBell = playBell;
exports.tickSound = tickSound;
exports.syncNoise = syncNoise;
exports.NOISE = NOISE;
exports.NOISE_LABEL = NOISE_LABEL;
};
__d['js/components/charts.js'] = function(exports){'use strict';
Object.defineProperty(exports,'barChart',{enumerable:true,get:()=>barChart});
Object.defineProperty(exports,'lineChart',{enumerable:true,get:()=>lineChart});
Object.defineProperty(exports,'donut',{enumerable:true,get:()=>donut});
Object.defineProperty(exports,'heatmap',{enumerable:true,get:()=>heatmap});
// Custom SVG charts (no libraries). All inputs come from real data.
const NS = 'http://www.w3.org/2000/svg';
const W = 640, H = 240, PAD = { l: 38, r: 12, t: 14, b: 30 };

function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }

function frame(max, ticks = 4) {
  let s = '';
  for (let i = 0; i <= ticks; i++) {
    const y = PAD.t + (H - PAD.t - PAD.b) * (1 - i / ticks);
    const val = (max * i / ticks); const lab = Number.isInteger(val) ? val : val.toFixed(1);
    s += `<line class="grid" x1="${PAD.l}" x2="${W - PAD.r}" y1="${y}" y2="${y}"/><text x="${PAD.l - 6}" y="${y + 4}" text-anchor="end">${lab}</text>`;
  }
  return s;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function wrap(inner, label) {
  const d = document.createElement('div');
  d.innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label || 'chart')}">${inner}</svg>`;
  return d.firstElementChild;
}

// data: [{label, value}]
function barChart(data, { label = '', unit = '', color } = {}) {
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b; const bw = iw / data.length;
  let s = frame(max);
  data.forEach((d, i) => {
    const bh = ih * (d.value / max); const x = PAD.l + i * bw + bw * 0.18; const y = PAD.t + ih - bh;
    s += `<rect class="bar" x="${x}" y="${y}" width="${bw * 0.64}" height="${Math.max(bh, d.value > 0 ? 2 : 0)}" rx="5" ${color ? `style="fill:${esc(color)}"` : ''}><title>${esc(d.label)}: ${d.value}${unit}</title></rect>`;
    if (data.length <= 16 || i % Math.ceil(data.length / 12) === 0) s += `<text x="${x + bw * 0.32}" y="${H - 10}" text-anchor="middle">${esc(d.label)}</text>`;
  });
  return wrap(s, label);
}

function lineChart(data, { label = '', unit = '', max: fixedMax } = {}) {
  const max = fixedMax || niceMax(Math.max(0, ...data.map((d) => d.value)));
  const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b; const step = data.length > 1 ? iw / (data.length - 1) : 0;
  const pts = data.map((d, i) => [PAD.l + (data.length > 1 ? i * step : iw / 2), PAD.t + ih * (1 - d.value / max)]);
  let s = frame(max);
  if (pts.length) {
    s += `<path class="area" d="M${pts[0][0]} ${PAD.t + ih} L${pts.map((p) => p.join(' ')).join(' L')} L${pts[pts.length - 1][0]} ${PAD.t + ih}z"/>`;
    s += `<path class="line" d="M${pts.map((p) => p.join(' ')).join(' L')}"/>`;
    pts.forEach((p, i) => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--accent)"><title>${esc(data[i].label)}: ${data[i].value}${unit}</title></circle>`; });
    data.forEach((d, i) => { if (data.length <= 14 || i % Math.ceil(data.length / 10) === 0) s += `<text x="${pts[i][0]}" y="${H - 10}" text-anchor="middle">${esc(d.label)}</text>`; });
  }
  return wrap(s, label);
}

// segments: [{label, value, color}]
function donut(segments, { size = 160, center = '' } = {}) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  const r = 60, c = 2 * Math.PI * r; let off = 0; let arcs = '';
  if (total === 0) arcs = `<circle cx="80" cy="80" r="${r}" fill="none" stroke="var(--surface2)" stroke-width="22"/>`;
  else segments.forEach((s) => {
    const len = c * s.value / total;
    arcs += `<circle cx="80" cy="80" r="${r}" fill="none" stroke="${esc(s.color)}" stroke-width="22" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 80 80)"><title>${esc(s.label)}: ${s.value}</title></circle>`;
    off += len;
  });
  const d = document.createElement('div');
  d.innerHTML = `<svg viewBox="0 0 160 160" width="${size}" height="${size}" role="img">${arcs}<text x="80" y="86" text-anchor="middle" style="font-size:1.25rem;font-weight:800;fill:var(--text)">${esc(center)}</text></svg>`;
  return d.firstElementChild;
}

// Calendar heat map: days = [{date, value}] ordered ascending; thresholds from max
function heatmap(days) {
  const max = Math.max(1, ...days.map((d) => d.value));
  const wrap = document.createElement('div'); wrap.className = 'heat';
  const first = new Date(days[0]?.date + 'T00:00:00').getDay();
  for (let i = 0; i < first; i++) { const pad = document.createElement('i'); pad.style.visibility = 'hidden'; wrap.append(pad); } // append() returns undefined — never chain .style off it (v5.279 stats fix)
  days.forEach((d) => {
    const i = document.createElement('i'); const r = d.value / max;
    i.className = d.value === 0 ? '' : r > 0.66 ? 'l3' : r > 0.33 ? 'l2' : 'l1'; i.title = `${d.date}: ${d.value}`; wrap.append(i);
  });
  return wrap;
}

};
__d['js/components/ui.js'] = function(exports){'use strict';
Object.defineProperty(exports,'toast',{enumerable:true,get:()=>toast});
Object.defineProperty(exports,'modal',{enumerable:true,get:()=>modal});
Object.defineProperty(exports,'confirmDialog',{enumerable:true,get:()=>confirmDialog});
Object.defineProperty(exports,'formDialog',{enumerable:true,get:()=>formDialog});
Object.defineProperty(exports,'emptyState',{enumerable:true,get:()=>emptyState});
Object.defineProperty(exports,'iconBtn',{enumerable:true,get:()=>iconBtn});
Object.defineProperty(exports,'btn',{enumerable:true,get:()=>btn});
Object.defineProperty(exports,'pageHead',{enumerable:true,get:()=>pageHead});
Object.defineProperty(exports,'progressBar',{enumerable:true,get:()=>progressBar});
Object.defineProperty(exports,'tabs',{enumerable:true,get:()=>tabs});
Object.defineProperty(exports,'overflowMenu',{enumerable:true,get:()=>overflowMenu});
Object.defineProperty(exports,'bottomSheet',{enumerable:true,get:()=>bottomSheet});
Object.defineProperty(exports,'segmented',{enumerable:true,get:()=>segmented});
Object.defineProperty(exports,'sectionHeader',{enumerable:true,get:()=>sectionHeader});
Object.defineProperty(exports,'searchField',{enumerable:true,get:()=>searchField});
Object.defineProperty(exports,'skeleton',{enumerable:true,get:()=>skeleton});
Object.defineProperty(exports,'errorState',{enumerable:true,get:()=>errorState});
Object.defineProperty(exports,'guardAsync',{enumerable:true,get:()=>guardAsync});
// Shared UI building blocks: modal, toast, confirm, empty state, form helpers.
const { h } = __r('js/services/utils.js');
const { t } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');

async function apexSocialAccount() {
  const ar = (document.documentElement.lang || 'ar') !== 'en';
  const load = (src) => new Promise((res, rej) => { const el = document.createElement('script'); el.src = src; el.onload = () => res(); el.onerror = () => rej(new Error('load_failed')); document.head.appendChild(el); });
  try {
    if (!window.ApexSocial) { if (!window.APEX_SOCIAL_CONFIG) await load('social-config.js'); await load('social.js'); }
    window.ApexSocial.openPanel();
  } catch { toast(ar ? 'تعذّر تحميل ربط الحساب. تأكد من وجود social.js بجانب index.html.' : 'Could not load account linking.', 'err'); }
}
window.apexSocialAccount = apexSocialAccount;
function toast(msg, kind = '') {
  let box = document.getElementById('toasts');
  if (!box) { box = h('div', { id: 'toasts', 'aria-live': 'polite' }); document.body.append(box); }
  const safeMsg = (window.ApexQuality && typeof msg === 'string') ? window.ApexQuality.redactSecrets(msg) : msg;
  const el = h('div', { class: 'toast ' + kind }, safeMsg);
  box.append(el);
  setTimeout(() => el.remove(), 3200);
}

const _modalStack = [];
function _closeAllModals() { while (_modalStack.length) _modalStack[_modalStack.length - 1].close(); }
addEventListener('hashchange', () => { if (_modalStack.length) _closeAllModals(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && _modalStack.length) { e.stopPropagation(); _modalStack[_modalStack.length - 1].close(); } }, true);
function modal({ title, body, actions = [], wide = false, onClose }) {
  // v5.280: never stack two dialogs with the same title (duplicate 'new deck' DOM);
  // Escape closes the topmost, any hash navigation closes all — no blocking layer survives.
  if (title) { const dup = _modalStack.find((m) => m.title === title); if (dup) dup.close(); }
  const back = h('div', { class: 'modal-back' });
  const entry = { title, close: null };
  const close = () => { const i = _modalStack.indexOf(entry); if (i >= 0) _modalStack.splice(i, 1); back.remove(); onClose && onClose(); };
  entry.close = close; _modalStack.push(entry);
  /* v5.309: .form-actions = sticky save/cancel bar (bottom sheet on
     phones, sticky footer on desktop) — long forms never bury Save. */
  const bar = h('div', { class: 'actions form-actions' }, actions.map((a) => h('button', {
    class: 'btn ' + (a.kind || ''), type: 'button',
    onclick: async (ev) => { const b = ev.currentTarget; if (b.disabled) return; b.disabled = true; b.classList.add('is-loading'); try { if (a.onClick) { const r = await a.onClick(close); if (r === false) return; } if (!a.keepOpen) close(); } finally { b.disabled = false; b.classList.remove('is-loading'); } }
  }, a.label)));
  const box = h('div', { class: 'modal' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title || undefined }, title ? h('h2', null, title) : null, body, bar);
  back.append(box);
  back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
  document.body.append(back);
  const first = box.querySelector('input,textarea,select'); if (first) setTimeout(() => first.focus(), 30);
  return { close, box };
}

function confirmDialog(message, { danger = true, title } = {}) {
  return new Promise((resolve) => {
    let done = false; const fin = (v) => { if (!done) { done = true; resolve(v); } };
    modal({
      title: title || t('confirm'), body: h('p', null, message), onClose: () => fin(false),
      actions: [
        { label: t('cancel'), kind: 'ghost', onClick: () => fin(false) },
        { label: t('confirm'), kind: danger ? 'danger' : 'btn-primary', onClick: () => fin(true) },
      ]
    });
  });
}

// Prompt dialog with simple fields: [{name,label,type,value,options,required,placeholder}]
function formDialog({ title, fields, submitLabel, extra }) {
  return new Promise((resolve) => {
    let done = false; const fin = (v) => { if (!done) { done = true; resolve(v); } };
    const inputs = {};
    const body = h('div', null, fields.map((f) => {
      let el;
      if (f.type === 'select') el = h('select', { id: 'f_' + f.name }, f.options.map((o) => h('option', { value: o.value, selected: String(o.value) === String(f.value ?? '') }, o.label)));
      else if (f.type === 'textarea') el = h('textarea', { id: 'f_' + f.name, placeholder: f.placeholder || '' }, f.value ?? '');
      else if (f.type === 'checkbox') el = h('input', { id: 'f_' + f.name, type: 'checkbox', checked: !!f.value });
      else el = h('input', { id: 'f_' + f.name, type: f.type || 'text', value: f.value ?? '', placeholder: f.placeholder || '', min: f.min, max: f.max, step: f.step });
      inputs[f.name] = el;
      return h('div', { class: 'field' }, f.type === 'checkbox' ? h('label', { class: 'row' }, el, f.label) : [h('label', { for: 'f_' + f.name }, f.label), el]);
    }), extra || null);
    modal({
      title, body, onClose: () => fin(null),
      actions: [
        { label: t('cancel'), kind: 'ghost', onClick: () => fin(null) },
        { label: submitLabel || t('save'), onClick: () => {
          const out = {};
          for (const f of fields) {
            const el = inputs[f.name];
            let v = f.type === 'checkbox' ? el.checked : el.value;
            if (f.type === 'number') v = v === '' ? null : Number(v);
            if (f.required && (v === '' || v === null)) { el.focus(); toast(t('field_required', { f: f.label }), 'err'); return false; }
            out[f.name] = typeof v === 'string' ? v.trim() : v;
          }
          fin(out);
        } }
      ]
    });
  });
}

function emptyState(msg, img = 'empty-generic', action) {
  if (!['empty-generic', 'empty-library', 'empty-flashcards', 'empty-planner', 'welcome', 'achievement', 'pomodoro'].includes(img)) img = 'empty-generic';
  return h('div', { class: 'empty ds-state ds-state--empty', role: 'status' },
    h('img', { src: `assets/illustrations/${img}.svg`, alt: '' }),
    h('p', null, msg),
    action ? h('div', { class: 'mt' }, action) : null);
}

const iconBtn = (name, label, onclick, cls = '') =>
  h('button', { class: 'btn icon ' + cls, title: label, 'aria-label': label, onclick, html: icon(name) });

const guardAsync = (fn) => async (ev) => {
  const b = ev && ev.currentTarget;
  if (b && b.disabled) return;
  const r = fn(ev);
  if (r && typeof r.then === 'function' && b) { b.disabled = true; b.classList.add('is-loading'); try { await r; } finally { b.disabled = false; b.classList.remove('is-loading'); } }
  return r;
};

const btn = (label, onclick, { kind = '', ic } = {}) =>
  h('button', { class: 'btn ' + kind, type: 'button', onclick: guardAsync(onclick), html: (ic ? icon(ic) : '') + `<span>${label.replace(/[&<>]/g, '')}</span>` });

const pageHead = (title, sub, ...actions) =>
  h('div', { class: 'page-head' }, h('div', { class: 'grow' }, h('h1', null, title), sub ? h('div', { class: 'sub' }, sub) : null), ...actions);

const progressBar = (pct, cls = '') => h('div', { class: 'progress ' + cls }, h('i', { style: { width: `${Math.max(0, Math.min(100, pct))}%` } }));

function tabs(items, active, onSelect) {
  return h('div', { class: 'tabs' }, items.map((it) => h('button', { class: 'tab' + (it.id === active ? ' active' : ''), onclick: () => onSelect(it.id) }, it.label)));
}

// ---------- design-system components (round 1) ----------
// Overflow (three-dot) menu: rare actions live here, never as prominent buttons.
function overflowMenu(items, { label } = {}) {
  const ar = (document.documentElement.lang || 'ar') !== 'en';
  const open = () => {
    const m = modal({ title: label || (ar ? 'المزيد' : 'More'), body: h('div', null, items.filter(Boolean).map((it) => h('button', {
      class: 'ds-menu-item' + (it.danger ? ' danger' : ''), type: 'button',
      onclick: async () => { m.close(); if (it.run) await it.run(); },
      html: (it.icon ? icon(it.icon) : '') + `<span>${String(it.label).replace(/[&<>]/g, '')}</span>`
    }))), actions: [{ label: t('close'), kind: 'ghost' }] });
  };
  return h('button', { class: 'ds-overflow-btn', type: 'button', 'aria-label': label || t('more'), 'aria-haspopup': 'dialog', onclick: open, html: icon('more') });
}

// Bottom sheet (modal that docks to the bottom on phones via apex-design.css).
function bottomSheet({ title, body, actions = [] }) { return modal({ title, body, actions }); }

function segmented(items, active, onSelect) {
  return h('div', { class: 'ds-segmented', role: 'tablist' }, items.map((it) => h('button', {
    class: 'ds-seg-item', type: 'button', role: 'tab', 'aria-selected': String(it.id === active),
    onclick: () => onSelect(it.id)
  }, it.label)));
}

function sectionHeader(title, action) {
  return h('div', { class: 'ds-section-head' }, h('h2', { class: 'grow' }, title), action || null);
}

function searchField({ value = '', placeholder = '', onInput, label } = {}) {
  const ar = (document.documentElement.lang || 'ar') !== 'en';
  return h('input', { type: 'search', class: 'ds-search', value, placeholder, 'aria-label': label || placeholder || (ar ? 'بحث' : 'Search'), oninput: onInput });
}

function skeleton(n = 3) { return h('div', { class: 'ds-skeleton', 'aria-hidden': 'true', 'aria-busy': 'true' }, Array.from({ length: n }, () => h('div', { class: 'ds-skel' }))); }

function errorState(msg, onRetry) {
  const ar = (document.documentElement.lang || 'ar') !== 'en';
  return h('div', { class: 'ds-error ds-state ds-state--error card', role: 'alert' }, h('p', { class: 'ds-state__body' }, msg), onRetry ? h('div', { class: 'mt' }, h('button', { class: 'btn secondary', type: 'button', onclick: onRetry }, ar ? 'إعادة المحاولة' : 'Retry')) : null);
}

};
__d['js/database/db.js'] = function(exports){'use strict';
Object.defineProperty(exports,'onChange',{enumerable:true,get:()=>onChange});
Object.defineProperty(exports,'uid',{enumerable:true,get:()=>uid});
Object.defineProperty(exports,'openDB',{enumerable:true,get:()=>openDB});
Object.defineProperty(exports,'closeDB',{enumerable:true,get:()=>closeDB});
Object.defineProperty(exports,'get',{enumerable:true,get:()=>get});
Object.defineProperty(exports,'getAll',{enumerable:true,get:()=>getAll});
Object.defineProperty(exports,'getAllLight',{enumerable:true,get:()=>getAllLight});
Object.defineProperty(exports,'count',{enumerable:true,get:()=>count});
Object.defineProperty(exports,'byIndex',{enumerable:true,get:()=>byIndex});
Object.defineProperty(exports,'rangeIndex',{enumerable:true,get:()=>rangeIndex});
Object.defineProperty(exports,'put',{enumerable:true,get:()=>put});
Object.defineProperty(exports,'create',{enumerable:true,get:()=>create});
Object.defineProperty(exports,'update',{enumerable:true,get:()=>update});
Object.defineProperty(exports,'putMany',{enumerable:true,get:()=>putMany});
Object.defineProperty(exports,'writeManyAtomic',{enumerable:true,get:()=>writeManyAtomic});
Object.defineProperty(exports,'remove',{enumerable:true,get:()=>remove});
Object.defineProperty(exports,'removeMany',{enumerable:true,get:()=>removeMany});
Object.defineProperty(exports,'clearStore',{enumerable:true,get:()=>clearStore});
Object.defineProperty(exports,'kvGet',{enumerable:true,get:()=>kvGet});
Object.defineProperty(exports,'kvSet',{enumerable:true,get:()=>kvSet});
// IndexedDB wrapper: promises, validation, migrations, change events.
const { DB_NAME, DB_VERSION, STORES, MIGRATIONS, validateRecord } = __r('js/database/schema.js');

let _db = null; let _dbOpening = null;
const bus = new EventTarget();
const onChange = (fn) => bus.addEventListener('change', (e) => fn(e.detail));
const emit = (store, op, silent) => bus.dispatchEvent(new CustomEvent('change', { detail: { store, op, silent: !!silent } })); // v5.416 silent=position/progress writes, no pill

function uid(prefix = 'id') {
  const r = (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
    : Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  return `${prefix}_${r}`;
}

function openDB() {
  if (_db) return Promise.resolve(_db);
  if (_dbOpening) return _dbOpening; // v10 one opening at a time: parallel opens raced versionchange-close -> 'IDBDatabase closing' on library open
  const upgrade = (req) => (ev) => {
    const db = req.result; const tx = req.transaction; const old = ev.oldVersion;
    for (const [name, def] of Object.entries(STORES)) {
      let os;
      if (!db.objectStoreNames.contains(name)) os = db.createObjectStore(name, { keyPath: def.keyPath });
      else os = tx.objectStore(name);
      for (const [iname, path, opts] of def.indexes) {
        if (!os.indexNames.contains(iname)) os.createIndex(iname, path, opts || {});
      }
    }
    for (const v of Object.keys(MIGRATIONS).map(Number).sort((a, b) => a - b)) {
      if (v > old) MIGRATIONS[v](db, tx, old);
    }
  };
  const attempt = (version) => new Promise((resolve, reject) => {
    const req = version ? indexedDB.open(DB_NAME, version) : indexedDB.open(DB_NAME);
    if (version) req.onupgradeneeded = upgrade(req);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Database upgrade blocked by another tab'));
  });
  // v4.69: a database that is already at a NEWER version (e.g. opened by another build on the same origin) must never block startup.
  const complete = (db) => Object.entries(STORES).every(([n, d]) => { if (!db.objectStoreNames.contains(n)) return false; const os = db.transaction(n, 'readonly').objectStore(n); return d.indexes.every(([i]) => os.indexNames.contains(i)); });
  _dbOpening = (async () => {
    let db;
    try { db = await attempt(DB_VERSION); }
    catch (e) {
      if (!e || e.name !== 'VersionError') throw e;
      db = await attempt(0);
      if (!complete(db)) { const v = db.version + 1; db.close(); db = await attempt(v); }
    }
    _db = db;
    _db.onversionchange = () => { try { db.close(); } catch (e) {} if (_db === db) _db = null; };
    _db.onclose = () => { if (_db === db) _db = null; };
    return _db;
  })().finally(() => { _dbOpening = null; });
  return _dbOpening;
}
// v10: a connection closed under us (versionchange from another tab /
// app update) must reopen and retry once instead of surfacing
// InvalidStateError 'The database connection is closing' to the user.
async function txRetry(names, mode) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const db = await openDB();
    try { return db.transaction(names, mode); }
    catch (e) {
      if (attempt === 0 && e && (e.name === 'InvalidStateError' || /closing|closed/i.test(String(e.message || '')))) { if (_db === db) _db = null; continue; }
      throw e;
    }
  }
}

function closeDB() { if (_db) { try { _db.close(); } catch (e) {} _db = null; } }

const wrap = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

async function store(name, mode = 'readonly') {
  return (await txRetry(name, mode)).objectStore(name);
}

async function get(name, key) { return wrap((await store(name)).get(key)); }
async function getAll(name) { return wrap((await store(name)).getAll()); }
// v5.416 weak-phone: cursor read stripping heavy textCache (up to 400k chars/doc)
async function getAllLight(name) { const os = await store(name); return new Promise((res, rej) => { const out = []; const rq = os.openCursor();
  rq.onsuccess = () => { const cur = rq.result; if (!cur) { res(out); return; } const v = { ...cur.value }; delete v.textCache; out.push(v); cur.continue(); };
  rq.onerror = () => rej(rq.error); }); }
async function count(name) { return wrap((await store(name)).count()); }
async function byIndex(name, index, value) {
  const os = await store(name);
  return wrap(os.index(index).getAll(IDBKeyRange.only(value)));
}
async function rangeIndex(name, index, lower, upper) {
  const os = await store(name);
  const range = lower !== undefined && upper !== undefined ? IDBKeyRange.bound(lower, upper)
    : lower !== undefined ? IDBKeyRange.lowerBound(lower) : IDBKeyRange.upperBound(upper);
  return wrap(os.index(index).getAll(range));
}

// Resolves only once the transaction has committed. A quota or abort at commit time rejects,
// so callers never show "saved" for data that was not written.
async function writeOp(name, fn) {
  const tx = await txRetry(name, 'readwrite');
  return new Promise((resolve, reject) => {
    let req;
    try { req = fn(tx.objectStore(name)); } catch (e) { try { tx.abort(); } catch (_) { /* already finished */ } reject(e); return; }
    tx.oncomplete = () => resolve(req && req.result);
    tx.onerror = () => reject(tx.error || req?.error || new Error('write failed'));
    tx.onabort = () => reject(tx.error || new Error('write aborted (storage may be full)'));
  });
}

async function put(name, rec, { validate = true, silent = false } = {}) {
  if (validate) { const err = validateRecord(name, rec); if (err) throw new Error(err); }
  await writeOp(name, (os) => os.put(rec));
  emit(name, 'put', silent);
  return rec;
}

async function create(name, data, prefix) {
  const keyPath = STORES[name].keyPath;
  const now = Date.now();
  const rec = { created: now, updated: now, ...data };
  if (!rec[keyPath]) rec[keyPath] = uid(prefix || name.slice(0, 3));
  return put(name, rec);
}

async function update(name, id, patch, opts) {
  const cur = await get(name, id);
  if (!cur) throw new Error(`${name}/${id} not found`);
  return put(name, { ...cur, ...patch, updated: Date.now() }, opts);
}

async function putMany(name, recs, { validate = true } = {}) {
  if (!recs.length) return;
  if (validate) for (const r of recs) { const e = validateRecord(name, r); if (e) throw new Error(e); }
  const tx = await txRetry(name, 'readwrite');
  await new Promise((res, rej) => {
    const os = tx.objectStore(name);
    recs.forEach((r) => os.put(r));
    tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
  });
  emit(name, 'putMany');
}

// Atomic multi-store write for approval flows. Entries are
// {store, record} puts or {store, deleteKey} deletes. Validation happens
// before the transaction opens; change events fire only after commit, so a
// proposal and its created card/question/link can never half-apply.
async function writeManyAtomic(entries) {
  const list = (entries || []).filter(Boolean);
  if (!list.length) return [];
  for (const e of list) {
    if (!STORES[e.store]) throw new Error('unknown store: ' + e.store);
    if (e.record) { const err = validateRecord(e.store, e.record); if (err) throw new Error(err); }
    else if (!e.clearStore && e.deleteKey == null) throw new Error('atomic entry needs record, deleteKey or clearStore');
  }
  const stores = [...new Set(list.map((e) => e.store))];
  const tx = await txRetry(stores, 'readwrite');
  await new Promise((res, rej) => {
    for (const e of list) {
      const os = tx.objectStore(e.store);
      if (e.clearStore) os.clear(); else if (e.record) os.put(e.record); else os.delete(e.deleteKey);
    }
    tx.oncomplete = res;
    tx.onerror = () => rej(tx.error || new Error('atomic write failed'));
    tx.onabort = () => rej(tx.error || new Error('atomic write aborted'));
  });
  stores.forEach((store) => emit(store, 'atomic'));
  return list;
}

// Deletion is always an explicit user action; callers confirm first.
async function remove(name, key) {
  await writeOp(name, (os) => os.delete(key));
  emit(name, 'delete');
}
async function removeMany(name, keys) {
  if (!keys.length) return;
  const tx = await txRetry(name, 'readwrite');
  await new Promise((res, rej) => {
    const os = tx.objectStore(name);
    keys.forEach((k) => os.delete(k));
    tx.oncomplete = res; tx.onerror = () => rej(tx.error);
  });
  emit(name, 'delete');
}
async function clearStore(name) { await wrap((await store(name, 'readwrite')).clear()); emit(name, 'clear'); }

// Key/value helpers for prefs & stats stores
async function kvGet(name, key, fallback = undefined) {
  const r = await get(name, key); return r ? r.value : fallback;
}
async function kvSet(name, key, value) { return put(name, { key, value, updated: Date.now() }); }

};
__d['js/database/schema.js'] = function(exports){'use strict';
Object.defineProperty(exports,'DB_NAME',{enumerable:true,get:()=>DB_NAME});
Object.defineProperty(exports,'DB_VERSION',{enumerable:true,get:()=>DB_VERSION});
Object.defineProperty(exports,'STORES',{enumerable:true,get:()=>STORES});
Object.defineProperty(exports,'MIGRATIONS',{enumerable:true,get:()=>MIGRATIONS});
Object.defineProperty(exports,'DATA_STORES',{enumerable:true,get:()=>DATA_STORES});
Object.defineProperty(exports,'VALIDATION',{enumerable:true,get:()=>VALIDATION});
Object.defineProperty(exports,'validateRecord',{enumerable:true,get:()=>validateRecord});
// APEX 27 database schema. Bump DB_VERSION and add a migration to MIGRATIONS for any change.
const DB_NAME = 'fariss-uni';
const DB_VERSION = 6; // v6 (v5.257): whiteboard removed by owner decision 2026-12-21 — migration deletes whiteboards/wbdocs; v5 (v5.128): + whiteboards, wbdocs; v3 (v4.67): + lectures, recordings; v4 (v5.80): + topics, evidence (additive)

// store name -> { keyPath, indexes: [[indexName, keyPath, options]] }
const STORES = {
  subjects:   { keyPath: 'id', indexes: [['semesterId', 'semesterId'], ['name', 'name']] },
  semesters:  { keyPath: 'id', indexes: [['name', 'name']] },
  folders:    { keyPath: 'id', indexes: [['subjectId', 'subjectId'], ['parentId', 'parentId']] },
  documents:  { keyPath: 'id', indexes: [['subjectId', 'subjectId'], ['folderId', 'folderId'], ['favorite', 'favorite'], ['lastOpened', 'lastOpened'], ['kind', 'kind']] },
  blobs:      { keyPath: 'id', indexes: [] },
  tasks:      { keyPath: 'id', indexes: [['date', 'date'], ['subjectId', 'subjectId'], ['documentId', 'documentId'], ['done', 'done']] },
  sessions:   { keyPath: 'id', indexes: [['subjectId', 'subjectId'], ['taskId', 'taskId'], ['documentId', 'documentId'], ['start', 'start']] },
  pomodoros:  { keyPath: 'id', indexes: [['subjectId', 'subjectId'], ['start', 'start'], ['taskId', 'taskId']] },
  decks:      { keyPath: 'id', indexes: [['parentId', 'parentId'], ['name', 'name']] },
  cards:      { keyPath: 'id', indexes: [['deckId', 'deckId'], ['due', 'due'], ['noteId', 'noteId'], ['state', 'state']] },
  reviews:    { keyPath: 'id', indexes: [['cardId', 'cardId'], ['ts', 'ts']] },
  exams:      { keyPath: 'id', indexes: [['subjectId', 'subjectId']] },
  questions:  { keyPath: 'id', indexes: [['subjectId', 'subjectId'], ['examId', 'examId'], ['difficulty', 'difficulty']] },
  attempts:   { keyPath: 'id', indexes: [['examId', 'examId'], ['ts', 'ts']] },
  notes:      { keyPath: 'id', indexes: [['subjectId', 'subjectId'], ['documentId', 'documentId'], ['favorite', 'favorite'], ['updated', 'updated']] },
  prefs:      { keyPath: 'key', indexes: [] },
  stats:      { keyPath: 'key', indexes: [] },
  search_index: { keyPath: 'id', indexes: [] },
  lectures:   { keyPath: 'id', indexes: [['updated', 'updated']] },
  recordings: { keyPath: 'id', indexes: [['lectureId', 'lectureId'], ['created', 'created']] },
  topics:     { keyPath: 'id', indexes: [['subjectId', 'subjectId']] },
  evidence:   { keyPath: 'id', indexes: [['topicId', 'topicId'], ['ts', 'ts']] }
};

// Migrations run in order inside the versionchange transaction. Never drop stores/data here,
// except a feature the owner explicitly removed (v6 whiteboard stores, decision 2026-12-21).
// Each: (db, tx, oldVersion) => void. Version 1 = initial creation (handled generically).
const MIGRATIONS = {
  6: (db) => { for (const s of ['whiteboards', 'wbdocs']) if (db.objectStoreNames.contains(s)) db.deleteObjectStore(s); }
};

const DATA_STORES = Object.keys(STORES).filter((s) => s !== 'blobs');

// Required fields per store for validation (type: string|number|boolean|array|object)
const VALIDATION = {
  subjects:  { id: 'string', name: 'string' },
  semesters: { id: 'string', name: 'string' },
  folders:   { id: 'string', name: 'string', subjectId: 'string' },
  documents: { id: 'string', name: 'string', kind: 'string' },
  tasks:     { id: 'string', title: 'string', date: 'string' },
  sessions:  { id: 'string', start: 'number' },
  pomodoros: { id: 'string', start: 'number' },
  decks:     { id: 'string', name: 'string' },
  cards:     { id: 'string', deckId: 'string', type: 'string' },
  reviews:   { id: 'string', cardId: 'string', ts: 'number' },
  exams:     { id: 'string', title: 'string' },
  questions: { id: 'string', type: 'string' },
  attempts:  { id: 'string', examId: 'string', ts: 'number' },
  notes:     { id: 'string', title: 'string' },
  lectures:  { id: 'string', name: 'string' },
  recordings: { id: 'string' },
  topics:    { id: 'string', name: 'string' },
  evidence:  { id: 'string', topicId: 'string', ts: 'number' },
  prefs:     { key: 'string' },
  stats:     { key: 'string' }
};

function validateRecord(store, rec) {
  const rules = VALIDATION[store];
  if (!rec || typeof rec !== 'object') return `${store}: record is not an object`;
  if (!rules) return null;
  for (const [f, t] of Object.entries(rules)) {
    const v = rec[f];
    if (v === undefined || v === null) return `${store}.${f} is required`;
    const ok = t === 'array' ? Array.isArray(v) : typeof v === t;
    if (!ok) return `${store}.${f} must be ${t}`;
  }
  return null;
}

};
__d['js/features/dashboard/dashboard.js'] = function(exports){'use strict';
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
const db = __r('js/database/db.js');
const { h, ymd, fmtDate, addDays, minutesToHM, esc, startOfDay } = __r('js/services/utils.js');
const { t, getLang } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { getPrefs } = __r('js/services/prefs.js');
const { totalStudyMs, msByDate, subjectProgress, ymdOf, weeklySeries } = __r('js/services/stats-calc.js');
const { tasksOnDate, toggleDone } = __r('js/services/planner-logic.js');
const { buildQueue } = __r('js/services/srs.js');
const { progressBar, emptyState, toast } = __r('js/components/ui.js');
const { go } = __r('js/router.js');
const { coverUri } = __r('js/services/covers.js');

const ring = (pct, label) => h('div', { class: 'ring', style: { '--p': Math.min(100, pct) } }, h('div', null, label));
const cardLink = (route, cls, ...kids) => h('a', { class: 'card ' + cls, href: '#/' + route }, ...kids);
const title = (ic, text) => h('div', { class: 'card-title', html: icon(ic) + `<h3>${esc(text)}</h3>` });

async function render(root) {
  const prefs = getPrefs(); const lang = getLang(); const now = new Date(); const today = ymd(now);
  const [sessions, tasks, cards, subjects, reviews, attempts, pomos, docs] = await Promise.all(
    ['sessions', 'tasks', 'cards', 'subjects', 'reviews', 'attempts', 'pomodoros'].map((s) => db.getAll(s)).concat([db.getAllLight('documents')]));

  const byDate = msByDate(sessions);
  const todayMs = byDate[today] || 0;
  const wk = weeklySeries(sessions, 1, today)[0].ms;
  const totalMs = totalStudyMs(sessions);
  const todayPct = Math.round(100 * todayMs / 60000 / Math.max(1, prefs.dailyStudyGoalMin));
  const weekPct = Math.round(100 * wk / 60000 / Math.max(1, prefs.weeklyStudyGoalMin));
  const hr = now.getHours(); const greet = hr < 12 ? t('good_morning') : hr < 18 ? t('good_afternoon') : t('good_evening');
  const todayTasks = tasksOnDate(tasks, today);
  const upcoming = tasks.filter((k) => !k.done && !(k.repeat && k.repeat !== 'none') && (k.deadline || k.date) >= today && (k.deadline || k.date) <= ymd(addDays(now, 14)))
    .sort((a, b) => (a.deadline || a.date).localeCompare(b.deadline || b.date)).slice(0, 5);
  const newToday = reviews.filter((r) => ymdOf(r.ts) === today && r.prevState === 'new').length;
  const q = buildQueue(cards, Date.now(), { newLimit: prefs.newPerDay, newDoneToday: newToday });
  const reviewsToday = reviews.filter((r) => ymdOf(r.ts) === today).length;
  const recentSubjects = [...subjects].filter((s) => s.lastOpened).sort((a, b) => b.lastOpened - a.lastOpened).slice(0, 4);
  const cont = docs.filter((d) => d.lastOpened && (d.progress || 0) < 100 && d.kind !== 'note').sort((a, b) => b.lastOpened - a.lastOpened)[0];
  const focusToday = pomos.filter((p) => p.kind === 'focus' && p.completed && ymdOf(p.start) === today).length;
  const doneTasksToday = tasks.some((k) => k.completedAt && ymdOf(k.completedAt) === today) || todayTasks.some((k) => k.done);

  const ach = [
    { id: 'focus', ok: focusToday > 0, label: t('ach_focus') },
    { id: 'goal', ok: todayMs / 60000 >= prefs.dailyStudyGoalMin, label: t('ach_goal', { m: prefs.dailyStudyGoalMin }) },
    { id: 'cards', ok: reviewsToday >= 20, label: t('ach_cards') },
    { id: 'task', ok: doneTasksToday, label: t('ach_task') },
  ];

  const dueN = q.new.length + q.learning.length + q.review.length;
  const heroPrimary = cont
    ? h('button', { class: 'btn btn-primary', 'data-primary': '1', onclick: () => go(`library/doc/${cont.id}`), html: icon('play') + `<span>${lang === 'ar' ? 'تابع الدراسة' : 'Continue studying'}</span>` })
    : dueN
      ? h('button', { class: 'btn btn-primary', 'data-primary': '1', onclick: () => go('flashcards/review/all'), html: icon('cards') + `<span>${lang === 'ar' ? 'ابدأ المراجعة' : 'Start review'}</span>` })
      : h('button', { class: 'btn btn-primary', 'data-primary': '1', onclick: () => go('pomodoro'), html: icon('play') + `<span>${t('start_focus')}</span>` });
  root.append(
    h('div', { class: 'hero' },
      h('div', { class: 'grow' }, h('p', null, fmtDate(now, lang)), h('h1', null, `${greet}${prefs.userName ? '، ' + prefs.userName : ''}`.replace('،', lang === 'ar' ? '،' : ',')), h('p', { class: 'mt-s' }, cont ? cont.name : dueN ? (lang === 'ar' ? `عندك ${dueN} بطاقة مستحقة اليوم` : `${dueN} cards due today`) : t('hero_sub')),
        h('div', { class: 'row wrap mt' }, heroPrimary,
          cont || dueN ? h('button', { class: 'btn ghost', type: 'button', 'data-home-action': 'review-cards', 'aria-label': t('review_cards'), onclick: () => go('flashcards'), html: icon('cards') + `<span>${t('review_cards')}</span>` }) : null,
          h('button', { class: 'btn ghost', type: 'button', 'data-home-action': 'view-plan', 'aria-label': lang === 'ar' ? 'عرض الخطة' : 'View plan', onclick: () => go('planner'), html: icon('planner') + `<span>${lang === 'ar' ? 'عرض الخطة' : 'View plan'}</span>` }))),
      h('img', { src: 'assets/illustrations/welcome.svg', alt: '' })));

  const dash = h('div', { class: 'dash' });
  const brief = h('a', { class: 'card', href: '#/brain', style: { gridColumn: '1 / -1' } }, h('div', { class: 'small muted' }, '…'));
  const xc = h('div', { style: { margin: '14px 0' } }); root.append(xc); dash.append(brief); __r('js/services/agent.js').countdownBoard({ prompt: true }).then((el) => { if (el) xc.append(el); }).catch(() => {});
  (async () => { try { const core = __r('js/services/academic-core.js'); const [b, r] = await Promise.all([core.briefing(), core.readiness()]); const ar = lang !== 'en';
    const chip = (txt) => h('span', { class: 'chip' }, txt); brief.textContent = '';
    brief.append(h('div', { class: 'card-title', html: icon('target') + `<h3>${ar ? 'موجز اليوم' : "Today's briefing"}</h3>` }),
      h('div', { class: 'row wrap' }, chip((ar ? 'بطاقات مستحقة: ' : 'Cards due: ') + b.dueCards), chip((ar ? 'مهام متأخرة: ' : 'Overdue tasks: ') + b.overdueTasks), chip((ar ? 'مواضيع تحتاج مراجعة: ' : 'Topics to revise: ') + b.focus.length)),
      b.focus.length ? h('div', { class: 'small mt-s' }, (ar ? 'ابدأ بـ: ' : 'Start with: ') + b.focus.slice(0, 3).map((x) => x.name).join(' · ')) : h('div', { class: 'small muted mt-s' }, ar ? 'لا توجد مواضيع تحتاج مراجعة حسب الأدلة الحالية.' : 'No topics need revision on current evidence.'),
      h('div', { class: 'small mt-s' }, r.score == null ? (ar ? 'جاهزية الامتحان: أدلة غير كافية بعد (ابدأ بمراجعة بطاقات أو حل أسئلة).' : 'Exam readiness: not enough evidence yet.')
        : (ar ? `جاهزية تقديرية: ${r.score}% (المدى المحتمل ${r.lo}–${r.hi}%) · تغطية ${r.coverage}% · ${r.evidenceN} دليل` : `Estimated readiness: ${r.score}% (likely ${r.lo}–${r.hi}%) · coverage ${r.coverage}% · ${r.evidenceN} items`)),
      h('div', { class: 'small muted' }, ar ? 'تقدير من أدلة الاسترجاع وليس ضماناً لنتيجة الامتحان.' : 'An estimate from retrieval evidence, not a guarantee of your exam result.')); } catch (e) { brief.remove(); } })();
  dash.append(
    cardLink('stats', 's4', title('target', t('daily_progress')), h('div', { class: 'row' }, ring(todayPct, `${Math.min(todayPct, 999)}%`), h('div', null, h('div', { class: 'stat' }, h('b', null, minutesToHM(todayMs / 60000)), h('span', null, t('of_goal', { m: prefs.dailyStudyGoalMin })))))),
    cardLink('stats', 's4', title('stats', t('weekly_progress')), h('div', { class: 'row' }, ring(weekPct, `${Math.min(weekPct, 999)}%`), h('div', { class: 'stat' }, h('b', null, minutesToHM(wk / 60000)), h('span', null, t('of_goal', { m: prefs.weeklyStudyGoalMin }))))),
    cardLink('stats', 's4', title('clock', t('total_hours')), h('div', { class: 'stat' }, h('b', null, (totalMs / 3600000).toFixed(1)), h('span', null, t('hours_studied'))), h('div', { class: 'small muted mt-s' }, t('sessions_n', { n: sessions.length }))));

  // Today's tasks (checkable; card itself is a div so checkbox clicks work, with a link in the header)
  const tl = h('div');
  const drawTasks = (list) => { tl.textContent = ''; if (!list.length) tl.append(h('p', { class: 'muted' }, t('no_tasks_today'))); list.slice(0, 6).forEach((k) => tl.append(h('label', { class: 'list-item' },
    h('label', { class: 'ds-check' }, h('input', { type: 'checkbox', checked: k.done, 'aria-label': k.title, onchange: async (e) => { const full = tasks.find((x) => x.id === k.id); const nt = toggleDone(full, today); await db.put('tasks', nt); k.done = !k.done; toast(t('saved'), 'ok'); drawTasks(list); } })),
    h('span', { class: 'grow' + (k.done ? ' muted' : ''), style: k.done ? { textDecoration: 'line-through' } : null }, k.title), k.start ? h('span', { class: 'chip' }, k.start) : null))); };
  drawTasks(todayTasks);
  dash.append(h('div', { class: 'card s6' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, title('planner', t('todays_tasks'))), h('a', { href: '#/planner', class: 'small' }, t('view_all'))), tl));

  dash.append(cardLink('planner', 's6', title('flame', t('upcoming_deadlines')), upcoming.length ? upcoming.map((k) => { const dd = k.deadline || k.date; const days = Math.round((new Date(dd + 'T00:00:00') - startOfDay()) / 86400000);
    return h('div', { class: 'list-item' }, h('div', { class: 'ico', html: icon('clock') }), h('div', { class: 'grow' }, h('b', null, k.title), h('div', { class: 'small muted' }, dd)), h('span', { class: 'chip ' + (days <= 1 ? 'err' : days <= 3 ? 'warn' : '') }, days === 0 ? t('today') : t('in_days', { n: days }))); }) : h('p', { class: 'muted' }, t('no_deadlines'))));

  dash.append(cardLink('flashcards', 's4', title('cards', t('cards_due_today')), h('div', { class: 'row' }, h('div', { class: 'stat' }, h('b', { style: { color: '#3B82F6' } }, q.new.length), h('span', null, t('new'))), h('div', { class: 'stat' }, h('b', { style: { color: 'var(--err)' } }, q.learning.length), h('span', null, t('learning'))), h('div', { class: 'stat' }, h('b', { style: { color: 'var(--ok)' } }, q.review.length), h('span', null, t('due')))),
    h('div', { class: 'mt-s' }, progressBar(100 * reviewsToday / Math.max(1, prefs.dailyReviewGoal))), h('div', { class: 'small muted' }, t('reviews_goal', { n: reviewsToday, g: prefs.dailyReviewGoal }))));

  dash.append(h('div', { class: 'card s4' }, title('timer', t('quick_pomodoro')), h('div', { class: 'ds-segmented', role: 'group', 'aria-label': t('quick_pomodoro') },
    [[prefs.pomo.focus, 'focus'], [15, 'f15'], [50, 'f50']].map(([m]) => h('button', { class: 'ds-seg-item', type: 'button', onclick: () => go(`pomodoro?min=${m}&auto=1`), html: icon('play') + `<span>${m} ${t('min')}</span>` }))),
    h('p', { class: 'small muted mt-s' }, t('focus_today_n', { n: focusToday }))));

  dash.append(h('div', { class: 'card s4' }, title('book', t('continue_studying')), cont ? h('div', null, h('b', null, cont.name), h('div', { class: 'small muted mb' }, `${cont.progress || 0}%`), progressBar(cont.progress || 0), h('div', { class: 'row mt' }, h('button', { class: 'btn secondary', onclick: () => go(`library/doc/${cont.id}`), html: icon('eye') + `<span>${t('open')}</span>` }), h('button', { class: 'btn tertiary', onclick: () => go(`pomodoro?doc=${cont.id}`), html: icon('play') + `<span>${t('start_session')}</span>` }))) : h('p', { class: 'muted' }, t('nothing_to_continue'))));

  const rs = h('div', { class: 'grid cols-2' });
  recentSubjects.forEach((s) => rs.append(h('a', { class: 'card', style: { padding: 0, overflow: 'hidden' }, href: `#/library/s/${s.id}` }, h('div', { style: { height: '54px', backgroundImage: coverUri(s.name), backgroundSize: 'cover' } }), h('div', { style: { padding: '8px 12px' }, class: 'ellipsis bold' }, s.name))));
  dash.append(h('div', { class: 'card s4' }, title('library', t('recent_subjects')), recentSubjects.length ? rs : h('p', { class: 'muted' }, t('no_recent'))));

  dash.append(h('div', { class: 'card s6' }, title('trophy', t('daily_achievements')), ach.map((a) => h('div', { class: 'ach' + (a.ok ? '' : ' locked') }, h('img', { src: 'assets/illustrations/achievement.svg', alt: '' }), h('span', { class: 'grow' }, a.label), a.ok ? h('span', { class: 'chip ok', html: icon('check') }) : null))));

  const sp = subjects.map((s) => ({ s, p: subjectProgress(s.id, docs, tasks) })).sort((a, b) => b.p - a.p).slice(0, 6);
  dash.append(cardLink('library', 's6', title('target', t('subject_progress')), sp.length ? sp.map(({ s, p }) => h('div', { class: 'mb' }, h('div', { class: 'row small' }, h('b', { class: 'grow' }, s.name), h('span', { class: 'muted' }, `${p}%`)), progressBar(p))) : emptyState(t('no_subjects'), 'empty-library')));
  // Layout: four labelled groups, every row fills all 12 columns with equal-height cards (start now / your progress / plan / achievements).
  {
    const c = [...dash.children]; const ar = lang === 'ar';
    const sec = (txt) => h('div', { class: 'dash-sec' }, txt);
    const w = (el, from, to) => { el.classList.remove(from); el.classList.add(to); return el; };
    dash.textContent = '';
    dash.append(
      sec(ar ? 'ابدأ الآن' : 'Start now'), c[5], c[6], c[7],
      sec(ar ? 'تقدمك' : 'Your progress'), c[0], c[1], c[2],
      sec(ar ? 'خطتك' : 'Your plan'), w(c[3], 's6', 's4'), w(c[4], 's6', 's4'), c[8],
      sec(ar ? 'إنجازاتك' : 'Achievements'), c[9], c[10]);
  }
  root.append(dash);
}

};
__d['js/router.js'] = function(exports){'use strict';
Object.defineProperty(exports,'routeNames',{enumerable:true,get:()=>routeNames});
Object.defineProperty(exports,'setNavListener',{enumerable:true,get:()=>setNavListener});
Object.defineProperty(exports,'parseHash',{enumerable:true,get:()=>parseHash});
Object.defineProperty(exports,'go',{enumerable:true,get:()=>go});
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
Object.defineProperty(exports,'startRouter',{enumerable:true,get:()=>startRouter});
Object.defineProperty(exports,'currentRoute',{enumerable:true,get:()=>currentRoute});
Object.defineProperty(exports,'refresh',{enumerable:true,get:()=>refresh});
Object.defineProperty(exports,'loadQuality',{enumerable:true,get:()=>loadQuality});
const { getLang } = __r('js/services/i18n.js'); // v5.411: split button (v5.410) used getLang/toast in router without importing them -> home died with "getLang is not defined"
const { toast } = __r('js/components/ui.js');
// Hash router with lazy-loaded feature modules (keeps memory low on a 4GB device).
let _alLoad = null;
function loadAudiolec() {
  if (_alLoad) return _alLoad;
  if (__d['js/features/audiolec/audiolec.js']) return (_alLoad = Promise.resolve());
  _alLoad = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'audio-lecture.js?v=10'; s.onload = () => res(); s.onerror = () => { _alLoad = null; rej(new Error('audio-lecture.js failed to load')); }; document.head.appendChild(s); });
  return _alLoad;
}
let _vtLoad = null;
function loadVideotr() {
  if (_vtLoad) return _vtLoad;
  // External file is the maintained v5.150 module; the embedded copy is only an offline fallback.
  _vtLoad = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'video-translator.js?v=10'; s.onload = () => res(); s.onerror = () => { _vtLoad = null; rej(new Error('video-translator.js failed to load')); }; document.head.appendChild(s); });
  return _vtLoad;
}
window.loadVideotr = loadVideotr; // v5.208 chair
let _anLoad = null;
function loadAnatomy() {
  if (__d['js/features/anatomy/anatomy.js']) return Promise.resolve();
  if (_anLoad) return _anLoad;
  const once = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = () => res(); s.onerror = () => { s.remove(); rej(new Error(src + ' failed to load')); }; document.head.append(s); });
  _anLoad = once('apex-vt.js?v=10').catch(() => once('apex-vt.js?v=10&retry=' + Date.now()))
    .then(() => { if (!__d['js/features/anatomy/anatomy.js']) throw new Error('anatomy module missing after apex-vt.js load'); })
    .catch((e) => { _anLoad = null; throw e; });
  return _anLoad;
}
let _qLoad = null;
function loadQuality() {
  if (_qLoad) return _qLoad;
  if (window.ApexQuality) return (_qLoad = Promise.resolve(window.ApexQuality));
  _qLoad = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'apex-quality.js?v=10'; s.onload = () => res(window.ApexQuality); s.onerror = () => { _qLoad = null; rej(new Error('apex-quality.js failed to load')); }; document.head.appendChild(s); });
  return _qLoad;
}
// Mind Studio is the single mind-map entry (Fariss 2026-12-23: old «خريطة»
// button and UI deleted everywhere; its data is converted inside the studio,
// original DB untouched). Lazy iframe page, zero boot cost. Floating buttons
// (excellence/AI/Zolai/timer/features) are hidden while the studio is open.
const FLOATER_SEL = '#apex-ai-fab,#apex233-btn';
const mindStudioModule = { render(view) {
  const ar = document.documentElement.lang !== 'en';
  /* v5.350 Fariss: auto full screen with cancel + back, fix phone freeze.
     No MutationObserver (it re-ran on every DOM change and froze phones);
     floaters hide by CSS class only. Iframe loads after first paint. */
  const wrap = document.createElement('div');
  wrap.className = 'apex-mindstudio-full';
  const bar = document.createElement('div');
  bar.className = 'apex-mindstudio-bar';
  const back = document.createElement('button');
  back.type = 'button'; back.className = 'btn secondary';
  back.textContent = ar ? '→ رجوع' : 'Back';
  back.onclick = () => { exitFs(); go('home'); };
  const cancel = document.createElement('button');
  cancel.type = 'button'; cancel.className = 'btn ghost';
  cancel.textContent = ar ? 'إلغاء ملء الشاشة' : 'Exit full screen';
  let full = true;
  const exitFs = () => { try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} };
  cancel.onclick = () => {
    full = !full;
    wrap.classList.toggle('embedded', !full);
    cancel.textContent = full ? (ar ? 'إلغاء ملء الشاشة' : 'Exit full screen') : (ar ? 'ملء الشاشة' : 'Full screen');
    if (full) enterFs(); else exitFs();
  };
  const ttl = document.createElement('b'); ttl.textContent = 'Mind Studio';
  bar.append(back, ttl, cancel);
  const fr = document.createElement('iframe');
  fr.title = 'Mind Studio';
  fr.className = 'apex-mindstudio-frame';
  wrap.append(bar, fr);
  view.append(wrap);
  document.body.classList.add('apex-mindstudio-open');
  const enterFs = () => { try { const r = wrap.requestFullscreen && wrap.requestFullscreen(); if (r && r.catch) r.catch(() => {}); } catch (e) {} };
  const raf = requestAnimationFrame(() => { fr.src = 'mind-studio.html?v=10'; enterFs(); });
  return () => {
    cancelAnimationFrame(raf); exitFs();
    fr.src = 'about:blank';
    document.body.classList.remove('apex-mindstudio-open');
  };
} };
const ROUTES = {
  home:      () => Promise.resolve().then(() => __r('js/features/dashboard/dashboard.js')),
  library:   () => Promise.resolve().then(() => __r('js/features/library/library.js')),
  flashcards:() => loadQuality().then(() => __r('js/features/flashcards/flashcards.js')),
  planner:   () => loadQuality().then(() => __r('js/features/planner/planner.js')),
  stats:     () => Promise.resolve().then(() => __r('js/features/statistics/statistics.js')),
  pomodoro:  () => Promise.resolve().then(() => __r('js/features/pomodoro/pomodoro.js')),
  exams:     () => loadQuality().then(() => __r('js/features/exams/exams.js')),
  notes:     () => Promise.resolve().then(() => __r('js/features/notes/notes.js')),
  ai:        () => loadQuality().then(() => __r('js/features/ai/assistant.js')),
  settings:  () => Promise.resolve().then(() => __r('js/features/settings/settings.js')),
  help:      () => Promise.resolve().then(() => __r('js/features/help/help.js')),
  backup:    () => loadQuality().then(() => __r('js/features/backup/backup.js')),
  lectures:  () => Promise.resolve().then(() => __r('js/features/lectures/lectures.js')),
  search:    () => Promise.resolve().then(() => __r('js/features/search/search.js')),
  brain:     () => Promise.resolve().then(() => __r('js/features/brain/brain.js')),
  today:     () => Promise.resolve().then(() => __r('js/features/today/today.js')),
  anatomy:   () => loadAnatomy().then(() => __r('js/features/anatomy/anatomy.js')),
  profile:   () => Promise.resolve().then(() => __r('js/features/profile/profile.js')),
  social:    () => Promise.resolve().then(() => __r('js/features/social/social.js')),
  videotr:   () => loadVideotr().then(() => __r('js/features/videotr/videotr.js')),
  audiolec:  () => loadAudiolec().then(() => __r('js/features/audiolec/audiolec.js')),
  mindstudio:() => Promise.resolve(mindStudioModule)
};
const routeNames = Object.keys(ROUTES);
// v5.410 Fariss: «زر تقسيم ظاهر في كل قسم رئيسي يفتح التقسيم الموجود»;
// v5.414: best place per section without covering anything — page head,
// Mind Studio bar, home hero, anatomy nav bar, chat head — else a small
// pill at the top corner (never over the composer/bottom controls).
// Opening delegates to apex-split.js (openSection), which wraps the
// section as first pane, confines its fixed chrome to the pane, and
// restores split after navigation. Never in the second-pane iframe.
function openSectionSplit() {
  if (window.top !== window.self) return;
  const run = () => {
    if (!window.ApexSplit) { toast(getLang() === 'ar' ? 'التقسيم غير متاح الآن' : 'Split is not available right now', 'err'); return; }
    if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) {} }
    if (window.ApexSplit.openSection) window.ApexSplit.openSection();
    else { const ex = document.querySelector('.doc-split'); if (ex) window.ApexSplit.open(ex); }
  };
  if (window.ApexSplit) run();
  else { // apex-split.js is deferred; load once on first tap if not ready
    const s = document.createElement('script'); s.src = 'apex-split.js?v=10';
    s.onload = run; s.onerror = run; document.head.appendChild(s);
  }
}
let __splitBtnMo = null;
function ensureSplitButton(view) {
  if (window.top !== window.self || !view) return;
  // sections that redraw themselves (draw()) can drop the button with the
  // old head: watch #view's direct children only (never subtree — the
  // v5.364 freeze lesson) and re-add.
  if (__splitBtnMo) __splitBtnMo.disconnect();
  let queued = false;
  __splitBtnMo = new MutationObserver((muts) => {
    /* perf (Fariss lag): ignore churn inside the anatomy stage/canvas
       and label layer — the split button never lives there, and scanning
       #view on every frame mutation hung the main viewer buttons. */
    /* perf root (Fariss buttons hang .28): only structural arrivals that
       can drop/move the split button matter; drawer/label/card churn
       must never scan #view or force layout (getBoundingClientRect). */
    let relevant = false;
    for (const m of muts) {
      for (const n of [...m.addedNodes, ...m.removedNodes]) {
        if (n.nodeType !== 1) continue;
        if (n.matches('.apex-split-open,.an-top,.page-head,.an-root,#view') ||
            n.querySelector('.apex-split-open,.an-top,.page-head')) { relevant = true; break; }
      }
      if (relevant) break;
    }
    if (!relevant || queued) return;
    const cur = document.getElementById('view') || view;
    const curBtn = cur.querySelector('.apex-split-open');
    if (cur.querySelector('.doc-split')) return;
    if (curBtn && curBtn.isConnected && !curBtn.closest('[hidden]')) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; ensureSplitButton(document.getElementById('view') || view); });
  });
  // observe #main, not just #view: anatomy studio replaces the #view
  // node itself, which orphaned a view-only observer (button vanished)
  __splitBtnMo.observe(document.getElementById('main') || view, { childList: true, subtree: true });
  const existingSplit = view.querySelector('.apex-split-open');
  if (existingSplit) { // move button to visible studio top bar
    const top = view.querySelector('.an-top');
    if (top && !top.contains(existingSplit) && existingSplit.closest('[hidden]')) top.appendChild(existingSplit); /* perf: no layout read */
    return;
  }
  if (view.querySelector('.doc-split')) return; // reader/player has its own
  const ar = getLang() === 'ar';
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn ghost sm apex-split-open';
  b.textContent = '⿻ ' + (ar ? 'تقسيم' : 'Split');
  b.title = ar ? 'شاشة مقسومة: هذا القسم مع أي قسم آخر، صفر فراغات'
               : 'Split screen: this section plus any other section, zero gaps';
  b.setAttribute('aria-label', b.title);
  b.onclick = openSectionSplit;
  const slot = view.querySelector('.page-head') ||
               view.querySelector('.apex-mindstudio-bar') ||
               view.querySelector('.hero .row') || view.querySelector('.an-top') ||
               
               view.querySelector('.apex-chat-head') || view.querySelector('.axc-head') ||
               view.querySelector('.vt-head') || view.querySelector('.anm-head') ||
               view.querySelector('.crumbs');
  if (slot) slot.appendChild(b);
  else { const bar=document.createElement('div'); bar.className='apex-section-bar'; bar.appendChild(b); view.insertBefore(bar, view.firstChild); } /* Fariss 2026-12-29: only Zolai floats — split lives in a static bar */
}


let current = null; let cleanup = null; let onNav = () => {};
const setNavListener = (fn) => { onNav = fn; };

function parseHash(hash = location.hash) {
  const raw = hash.replace(/^#\/?/, '');
  const [path, query = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  const name = (parts[0] === 'mindmap' ? 'mindstudio' : parts[0]) || 'home'; // legacy link -> Mind Studio
  const params = Object.fromEntries(new URLSearchParams(query));
  return { name: ROUTES[name] ? name : 'home', requested: name, unknown: !ROUTES[name], args: parts.slice(1), params };
}

function go(path) { const target = '#/' + path.replace(/^#?\/?/, ''); if (location.hash === target) render(); else location.hash = target; }

function routeState(kind, title, bodyText, requested) {
  const ar = document.documentElement.lang === 'ar';
  const box = document.createElement('div');
  box.className = 'ds-state ds-state--' + kind; box.setAttribute('role', 'alert');
  const icon = document.createElement('span'); icon.className = 'ds-state__icon'; icon.setAttribute('aria-hidden', 'true'); icon.textContent = '!';
  const h = document.createElement('h2'); h.className = 'ds-state__title'; h.textContent = title;
  const p = document.createElement('p'); p.className = 'ds-state__body'; p.dir = 'auto'; p.textContent = bodyText;
  const actions = document.createElement('div'); actions.className = 'ds-state__actions';
  const home = document.createElement('button'); home.className = 'btn primary'; home.type = 'button'; home.textContent = ar ? 'العودة لليوم' : 'Back to Today'; home.onclick = () => go('home');
  const back = document.createElement('button'); back.className = 'btn ghost'; back.type = 'button'; back.textContent = ar ? 'رجوع' : 'Go back'; back.onclick = () => history.back();
  const retry = document.createElement('button'); retry.className = 'btn ghost'; retry.type = 'button'; retry.textContent = ar ? 'إعادة المحاولة' : 'Retry'; retry.onclick = () => render();
  actions.append(home, back, retry);
  box.append(icon, h, p);
  if (requested) { const code = document.createElement('p'); code.className = 'small muted'; code.dir = 'ltr'; code.textContent = '#/' + requested; box.append(code); }
  box.append(actions);
  return box;
}
// A route may style #view itself (anatomy adds .an-root + inline height);
// cloneNode(false) would carry that into every later screen. Start clean.
function freshView(view) { const f = view.cloneNode(false); f.removeAttribute('class'); f.removeAttribute('style'); view.replaceWith(f); return f; }
async function render() {
  const { name, requested, unknown, args, params } = parseHash();
  const view = document.getElementById('view');
  if (window.__apexPaintOffline) window.__apexPaintOffline();
  if (cleanup) { try { cleanup(); } catch (e) { console.warn(e); } cleanup = null; }
  if (unknown) {
    current = 'unknown'; onNav('');
    const fresh = freshView(view);
    const ar = document.documentElement.lang === 'ar';
    fresh.append(routeState('error', ar ? 'هذا القسم غير موجود' : 'This section does not exist', ar ? 'الرابط المطلوب غير معروف، ولم ننقلك لقسم آخر دون علمك. اختر العودة أو جرّب رابطًا آخر.' : 'The requested link is unknown; we did not silently move you elsewhere. Go back or choose another section.', requested));
    document.getElementById('main').scrollTop = 0;
    return;
  }
  current = name; onNav(name);
  if (name === 'anatomy') { /* Fariss video: never a blank screen while apex-vt.js loads */
    const ar = document.documentElement.lang === 'ar';
    const f0 = freshView(document.getElementById('view'));
    const box = document.createElement('div'); box.className = 'card an-loading'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
    box.innerHTML = '<p>' + (ar ? 'جارٍ تحميل التشريح…' : 'Loading anatomy…') + '</p><div class="an-prog"><i style="width:35%"></i></div>';
    f0.append(box);
  }
  try {
    const mod = await ROUTES[name]();
    if (current !== name) return;
    const fresh = freshView(document.getElementById('view')); /* loading paint may have replaced #view */
    const res = await mod.render(fresh, { args, params });
    if (typeof res === 'function') cleanup = res;
    try { ensureSplitButton(fresh); } catch (e) { console.warn(e); } // v5.410 split button; v5.411: a split-button fault must never kill the section (home getLang crash)
    document.getElementById('main').scrollTop = 0;
  } catch (e) {
    console.error(e);
    const fresh = freshView(document.getElementById('view'));
    const ar = document.documentElement.lang === 'ar';
    fresh.append(routeState('error', ar ? 'تعذّر فتح هذا القسم' : 'This section could not open', (ar ? 'حدث خطأ أثناء التحميل. بياناتك المحلية لم تُحذف. ' : 'A loading error occurred. Your local data was not deleted. ') + String(e && e.message || e), requested));
  }
}

function startRouter() { window.addEventListener('hashchange', render); return render(); }
const currentRoute = () => current;
const refresh = () => render();

};
__d['js/services/i18n.js'] = function(exports){'use strict';
Object.defineProperty(exports,'getLang',{enumerable:true,get:()=>getLang});
Object.defineProperty(exports,'isRTL',{enumerable:true,get:()=>isRTL});
Object.defineProperty(exports,'setLang',{enumerable:true,get:()=>setLang});
Object.defineProperty(exports,'t',{enumerable:true,get:()=>t});
Object.defineProperty(exports,'dictionaries',{enumerable:true,get:()=>dictionaries});
// Arabic (RTL) / English (LTR) engine. Strings live in strings-en.js / strings-ar.js.
const { EN } = __r('js/services/strings-en.js');
const { AR } = __r('js/services/strings-ar.js');

let lang = 'ar';
const getLang = () => lang;
const isRTL = () => lang === 'ar';

function setLang(l) {
  lang = l === 'en' ? 'en' : 'ar';
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
}

function t(key, vars) {
  let s = (lang === 'ar' ? AR[key] : EN[key]) ?? EN[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}
const dictionaries = { EN, AR };

};
__d['js/services/icons.js'] = function(exports){'use strict';
Object.defineProperty(exports,'icon',{enumerable:true,get:()=>icon});
Object.defineProperty(exports,'iconNames',{enumerable:true,get:()=>iconNames});
// Consistent local SVG icon set (24x24 stroke icons). No external resources.
const P = {
  audiolec: 'M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H4zM17 15h3v5h-3z',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM19 11a7 7 0 0 1-14 0M12 18v3',
  videotr: 'M3 6h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H3zM17 10l4-2v8l-4-2M7 10h6M7 14h4',
  home: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  library: 'M4 4h4v16H4zM10 4h4v16h-4zM16.5 5l3.5-.8 3 15.2-3.5.8z',
  cards: 'M7 7h12a2 2 0 012 2v9a2 2 0 01-2 2H7a2 2 0 01-2-2V9a2 2 0 012-2zM3 15V6a2 2 0 012-2h11',
  planner: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2',
  stats: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  timer: 'M12 8v5l3 2M9 2h6M12 4a8 8 0 100 16 8 8 0 000-16z',
  exam: 'M9 3h6l1 2h3v16H5V5h3zM9 12l2 2 4-4M9 18h6',
  note: 'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h6',
  ai: 'M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  settings: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3h0a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5h0a1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8v0a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  backup: 'M12 3v12M7 10l5 5 5-5M4 19h16',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  folder: 'M3 6a2 2 0 012-2h4l2 3h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z',
  file: 'M6 3h8l5 5v13H6zM14 3v5h5',
  image: 'M4 5h16v14H4zM8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM4 17l5-5 4 4 3-3 4 4',
  star: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.3l1.1-6.2L3 9.7l6.2-.9z',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5',
  check: 'M5 12l5 5 9-10',
  x: 'M6 6l12 12M18 6L6 18',
  play: 'M7 4l13 8-13 8z',
  pause: 'M7 4h3v16H7zM14 4h3v16h-3z',
  skip: 'M5 4l10 8-10 8zM19 4v16',
  reset: 'M4 12a8 8 0 108-8M4 4v5h5',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  moon: 'M20 14A8 8 0 019.5 4 8 8 0 1020 14z',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5',
  globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  bell: 'M6 16V11a6 6 0 1112 0v5l2 2H4zM10 20a2 2 0 004 0',
  clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
  flame: 'M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z',
  trophy: 'M7 4h10v5a5 5 0 01-10 0zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M12 14v4M8 20h8',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  chevL: 'M15 5l-7 7 7 7', chevR: 'M9 5l7 7-7 7', chevD: 'M5 9l7 7 7-7', up: 'M5 15l7-7 7 7',
  move: 'M12 3v18M3 12h18M8 7l4-4 4 4M8 17l4 4 4-4M7 8l-4 4 4 4M17 8l4 4-4 4',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  download: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  merge: 'M6 4v6a4 4 0 004 4h4a4 4 0 014 4v2M6 4L3 7M6 4l3 3M18 20l3-3M18 20l-3-3',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01',
  repeat: 'M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3',
  target: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7a5 5 0 100 10 5 5 0 000-10zM12 11a1 1 0 100 2 1 1 0 000-2z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
  focus: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.5h.01',
  warn: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  book: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 21V5M8 7h7',
  bold: 'M7 4h6a3.5 3.5 0 010 7H7zM7 11h7a3.5 3.5 0 010 7H7z',
  italic: 'M10 4h8M6 20h8M15 4L9 20',
  underline: 'M7 4v7a5 5 0 0010 0V4M5 21h14',
  ul: 'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01',
  heading: 'M5 4v16M19 4v16M5 12h14',
  menu: 'M4 6h16M4 12h16M4 18h16',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14'
};

function icon(name, cls = '') {
  const d = P[name] || P.file;
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
}
const iconNames = Object.keys(P);

};
__d['js/services/notify.js'] = function(exports){'use strict';
Object.defineProperty(exports,'isNative',{enumerable:true,get:()=>isNative});
Object.defineProperty(exports,'requestPermission',{enumerable:true,get:()=>requestPermission});
Object.defineProperty(exports,'hasPermission',{enumerable:true,get:()=>hasPermission});
Object.defineProperty(exports,'taskTime',{enumerable:true,get:()=>taskTime});
Object.defineProperty(exports,'showNow',{enumerable:true,get:()=>showNow});
Object.defineProperty(exports,'syncTaskReminders',{enumerable:true,get:()=>syncTaskReminders});
Object.defineProperty(exports,'syncReviewReminder',{enumerable:true,get:()=>syncReviewReminder});
// Local notifications. Native: Capacitor LocalNotifications plugin. Web fallback: Notification API while app is open.
const { parseYmd, timeToMin } = __r('js/services/utils.js');
const { getPrefs } = __r('js/services/prefs.js');

const cap = () => (typeof window !== 'undefined' ? window.Capacitor : undefined);
const isNative = () => !!(cap() && cap().isNativePlatform && cap().isNativePlatform());
const plugin = () => cap()?.Plugins?.LocalNotifications;
let timers = [];

async function requestPermission() {
  try {
    if (isNative() && plugin()) { const r = await plugin().requestPermissions(); return r.display === 'granted'; }
    if ('Notification' in window) { const r = await Notification.requestPermission(); return r === 'granted'; }
  } catch (e) { console.warn(e); }
  return false;
}

async function hasPermission() {
  try {
    if (isNative() && plugin()) { const r = await plugin().checkPermissions(); return r.display === 'granted'; }
    if ('Notification' in window) return Notification.permission === 'granted';
  } catch { /* ignore */ }
  return false;
}

const numId = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h) % 2147483000 + 1; };
// v5.414 controllable reminders: type switches, low adjustable daily cap,
// quiet hours, snooze. Policy mirrors ApexMotivatorCore.reminderDecision.
const NOTIF_SENT_KEY = 'apex.notif.sent.v1'; const NOTIF_SNOOZE_KEY = 'apex.notif.snooze.v1';
const notifDay = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function notifSentToday() { try { const v = JSON.parse(localStorage.getItem(NOTIF_SENT_KEY) || '{}'); return v.day === notifDay() ? (v.count || 0) : 0; } catch (e) { return 0; } }
function notifMarkSent() { try { localStorage.setItem(NOTIF_SENT_KEY, JSON.stringify({ day: notifDay(), count: notifSentToday() + 1 })); } catch (e) { /* ignore */ } }
function notifSnoozedUntil(type) { try { return (JSON.parse(localStorage.getItem(NOTIF_SNOOZE_KEY) || '{}'))[type] || 0; } catch (e) { return 0; } }
function reminderAllowed(type, at = new Date()) {
  const n = getPrefs().notif || {};
  if (!n.enabled) return { fire: false, reason: 'off' };
  if (type !== 'test' && n.types && n.types[type] === false) return { fire: false, reason: 'type-off' };
  const sn = notifSnoozedUntil(type); if (sn > at.getTime()) return { fire: false, reason: 'snoozed', until: sn };
  const core = (typeof window !== 'undefined' && window.ApexMotivatorCore) || null;
  if (type !== 'test' && core && core.inQuietHours(at, n.quietStart, n.quietEnd)) return { fire: false, reason: 'quiet' };
  const cap = Math.max(1, Math.min(20, Number(n.dailyCap) || 3));
  if (type !== 'test' && notifSentToday() >= cap) return { fire: false, reason: 'cap' };
  return { fire: true, reason: 'ok' };
}
function repeatAllowsToday() { const n = getPrefs().notif || {}; const core = (typeof window !== 'undefined' && window.ApexMotivatorCore) || null; return core ? core.repeatAllows(n.repeat || 'daily', new Date()) : true; }

function taskTime(task) {
  if (!task.date || !task.start) return null;
  const d = parseYmd(task.date); const m = timeToMin(task.start);
  d.setHours(Math.floor(m / 60), m % 60, 0, 0); return d.getTime();
}

async function showNow(title, body, type = 'task') {
  if (!reminderAllowed(type).fire) return false; // v5.414 off/type/quiet/cap/snooze gate (test bypasses cap+quiet only)
  try {
    if (isNative() && plugin()) {
      await plugin().schedule({ notifications: [{ id: numId(title + Date.now()), title, body, schedule: { at: new Date(Date.now() + 400) } }] });
    } else if ('Notification' in window && Notification.permission === 'granted') {
      /* v5.355 Fariss: notifications stopped — on Android Chrome the
         Notification constructor throws (SW registration must show it),
         and the throw was swallowed, so NOTHING ever appeared. */
      const opts = { body, icon: 'icon-192.png', badge: 'icon-192.png', dir: 'rtl', lang: 'ar', tag: 'apex27-' + type + '-' + title, renotify: true, data: { url: './#/settings?snooze=' + type, type }, actions: type === 'test' ? [] : [{ action: 'snooze', title: 'تأجيل' }, { action: 'open', title: 'فتح APEX' }] };
      let shown = false;
      try {
        const reg = navigator.serviceWorker && await navigator.serviceWorker.ready;
        if (reg && reg.showNotification) { await reg.showNotification(title, opts); shown = true; }
      } catch (e) { /* fall through to constructor (desktop) */ }
      if (!shown) new Notification(title, opts);
    } else return false;
    notifMarkSent(); return true;
  } catch (e) { console.warn(e); return false; }
}

// Re-schedule reminders for all upcoming, not-done tasks.
async function syncTaskReminders(tasks) {
  const { notif } = getPrefs();
  timers.forEach(clearTimeout); timers = [];
  if (!notif.enabled || (notif.types && notif.types.task === false)) { timers.forEach(clearTimeout); timers = []; await cancelAll(); return 0; } // v5.414 full-off/type-off cancels everything, incl. completed-task timers via resync on db change
  const now = Date.now(); const lead = (notif.leadMin || 0) * 60000;
  const core = (typeof window !== 'undefined' && window.ApexMotivatorCore) || null;
  const cap = Math.max(1, Math.min(20, Number(notif.dailyCap) || 3));
  const perDay = {};
  const upcoming = tasks.filter((t) => !t.done && taskTime(t) && taskTime(t) - lead > now) // completed tasks never scheduled; resync on completion cancels pending
    .sort((a, b) => taskTime(a) - taskTime(b))
    .filter((t) => { const fireAt = new Date(taskTime(t) - lead);
      if (core && core.inQuietHours(fireAt, notif.quietStart, notif.quietEnd)) return false;
      const k = notifDay(fireAt); perDay[k] = (perDay[k] || 0) + 1;
      const already = k === notifDay() ? notifSentToday() : 0;
      return already + perDay[k] <= cap; })
    .slice(0, 60);
  if (isNative() && plugin()) {
    try {
      const pending = await plugin().getPending();
      if (pending.notifications.length) await plugin().cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
      if (upcoming.length) await plugin().schedule({ notifications: upcoming.map((t) => ({ id: numId(t.id), title: t.title, body: t.target || t.start, schedule: { at: new Date(taskTime(t) - lead), allowWhileIdle: true } })) });
    } catch (e) { console.warn('notif schedule failed', e); }
  } else {
    upcoming.filter((t) => taskTime(t) - lead - now < 86400000).forEach((t) => {
      timers.push(setTimeout(() => showNow(t.title, t.target || t.start, 'task'), taskTime(t) - lead - now));
    });
  }
  return upcoming.length;
}

async function cancelAll() {
  if (isNative() && plugin()) { try { const p = await plugin().getPending(); if (p.notifications.length) await plugin().cancel({ notifications: p.notifications.map((n) => ({ id: n.id })) }); } catch { /* ignore */ } }
}

// ---- daily review reminder (flashcards due). Fires at the chosen time while the app is open,
// and once on the next open if that time already passed today. Background push needs a server (not in this offline app).
const db = __r('js/database/db.js');
const { t } = __r('js/services/i18n.js');
const REVIEW_DAY_KEY = 'apex27.reviewNotifiedOn';
let reviewTimer = 0;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
async function dueReviewCount() {
  const now = Date.now(); const cards = await db.getAll('cards');
  return cards.filter((c) => c.state !== 'new' && c.state !== 'suspended' && c.due <= now).length;
}
async function fireReview() {
  try {
    const n = await dueReviewCount(); let w = 0, top = '';
    try { if ((getPrefs().notif || {}).topics !== false) { const f = ((await __r('js/services/academic-core.js').briefing()).focus || []).filter((x) => x.mastery && x.mastery.state === 'needs_revision'); w = f.length; top = f[0] ? f[0].name : ''; } } catch (e) { /* core unavailable: keep the old behaviour */ }
    if (!n && !w) return;
    if (!isNative() && (!('Notification' in window) || Notification.permission !== 'granted')) return; // nothing would be shown: do not mark as sent
    const shown = await showNow(t('review_due_title'), [n ? t('review_due_body', { n }) : '', w ? t('notif_weak_body', { w, top }) : '', await __r('js/services/agent.js').quizLine()].filter(Boolean).join(' · '), 'review'); if (!shown) return; // quiet/cap/type-off: do not mark as sent
    try { localStorage.setItem(REVIEW_DAY_KEY, dayKey()); } catch (e) { /* storage blocked: may repeat, harmless */ }
  } catch (e) { console.warn('review reminder', e); }
}
let nudgeTimer = 0;
async function syncNudge() {
  clearTimeout(nudgeTimer); nudgeTimer = 0; const n = getPrefs().notif || {}; const at = n.nudgeAt || ''; if (!n.enabled || !/^\d{2}:\d{2}$/.test(at)) return;
  const [hh, mm] = at.split(':').map(Number); const nx = new Date(); nx.setHours(hh, mm, 0, 0); if (nx <= new Date()) nx.setDate(nx.getDate() + 1);
  nudgeTimer = setTimeout(async () => { try { if (repeatAllowsToday()) { const m = await __r('js/services/agent.js').nudge(); if (m) await showNow(m.title, m.body, 'nudge'); } } catch (e) { /* optional */ } syncNudge(); }, Math.min(nx - Date.now(), 2147483000));
}
async function syncReviewReminder() {
  clearTimeout(reviewTimer); reviewTimer = 0; syncNudge();
  const notif = getPrefs().notif || {}; const at = notif.reviewAt || '';
  if (!notif.enabled || (notif.types && notif.types.review === false) || !repeatAllowsToday() || !/^\d{2}:\d{2}$/.test(at)) return false;
  const [hh, mm] = at.split(':').map(Number);
  const todayAt = new Date(); todayAt.setHours(hh, mm, 0, 0);
  let sentToday = false; try { sentToday = localStorage.getItem(REVIEW_DAY_KEY) === dayKey(); } catch (e) { /* ignore */ }
  if (!sentToday && todayAt <= new Date()) await fireReview();
  const next = new Date(); next.setHours(hh, mm, 0, 0); if (next <= new Date()) next.setDate(next.getDate() + 1);
  reviewTimer = setTimeout(async () => { await fireReview(); syncReviewReminder(); }, Math.min(next - Date.now(), 2147483000));
  return true;
}

};
__d['js/services/prefs.js'] = function(exports){'use strict';
Object.defineProperty(exports,'DEFAULTS',{enumerable:true,get:()=>DEFAULTS});
Object.defineProperty(exports,'onPrefs',{enumerable:true,get:()=>onPrefs});
Object.defineProperty(exports,'bootFlags',{enumerable:true,get:()=>bootFlags});
Object.defineProperty(exports,'loadPrefs',{enumerable:true,get:()=>loadPrefs});
Object.defineProperty(exports,'getPrefs',{enumerable:true,get:()=>getPrefs});
Object.defineProperty(exports,'pref',{enumerable:true,get:()=>pref});
Object.defineProperty(exports,'setPref',{enumerable:true,get:()=>setPref});
Object.defineProperty(exports,'setPrefsBulk',{enumerable:true,get:()=>setPrefsBulk});
// User preferences: IndexedDB is the source of truth; localStorage mirrors only tiny boot flags (lang/theme).
const db = __r('js/database/db.js');

const DEFAULTS = {
  lang: 'ar', theme: 'light', uiTheme: '', userName: '', deviceType: '',
  dailyStudyGoalMin: 120, weeklyStudyGoalMin: 600,
  dailyReviewGoal: 50, newPerDay: 20,
  pomo: { focus: 25, short: 5, long: 15, every: 4, autoStart: false, sound: true },
  notif: { enabled: false, leadMin: 10, reviewAt: '', nudgeAt: '', topics: true, types: { task: true, review: true, nudge: true }, dailyCap: 3, quietStart: '22:00', quietEnd: '07:00', snoozeMin: 15, repeat: 'daily' }, // v5.414 controllable reminders: types/low cap/quiet/snooze/repeat
  weekStart: 6, libraryView: 'grid', onboarded: false
};

let cache = { ...DEFAULTS, pomo: { ...DEFAULTS.pomo }, notif: { ...DEFAULTS.notif } };
const listeners = new Set();
const onPrefs = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

function bootFlags() {
  try { return { lang: localStorage.getItem('fu.lang'), theme: localStorage.getItem('fu.theme'), uiTheme: localStorage.getItem('fu.uiTheme') }; } catch { return {}; }
}

async function loadPrefs() {
  try {
    const rows = await db.getAll('prefs');
    _keys = new Set(rows.map((r) => r.key));
    for (const r of rows) {
      if (r.key in DEFAULTS) {
        cache[r.key] = (typeof DEFAULTS[r.key] === 'object' && r.value && typeof r.value === 'object') ? { ...DEFAULTS[r.key], ...r.value, ...(r.key === 'notif' ? { types: { ...DEFAULTS.notif.types, ...(r.value.types || {}) } } : {}) } : r.value;
      }
    }
  } catch (e) { console.warn('prefs load failed, using defaults', e); }
  const f = bootFlags();
  if (f.lang && !_keys.has('lang')) cache.lang = f.lang;
  if (f.theme && !_keys.has('theme')) cache.theme = f.theme;
  if (f.uiTheme && !_keys.has('uiTheme')) cache.uiTheme = f.uiTheme;
  return cache;
}
let _keys = new Set();

const getPrefs = () => cache;
const pref = (k) => cache[k];

async function setPref(key, value) {
  cache = { ...cache, [key]: value };
  _keys.add(key);
  try { if (key === 'lang' || key === 'theme' || key === 'uiTheme') localStorage.setItem('fu.' + key, value); } catch { /* ignore */ }
  await db.kvSet('prefs', key, value);
  listeners.forEach((fn) => fn(key, value));
}

async function setPrefsBulk(obj) { for (const [k, v] of Object.entries(obj)) if (k in DEFAULTS) await setPref(k, v); }

};
__d['js/services/strings-ar.js'] = function(exports){'use strict';
Object.defineProperty(exports,'AR',{enumerable:true,get:()=>AR});
// Arabic strings (RTL). Keys must match strings-en.js (checked by tests/test-i18n.mjs).
const AR = {
tagline: 'تطبيق تنظيم الدراسة الجامعية', nav_home: 'الرئيسية', nav_social: 'APEX SOCIAL', nav_videotr: 'مشغل الفيديو', nav_audiolec: 'الشرح الصوتي', nav_library: 'مكتبة الملفات', nav_flashcards: 'بطاقات المراجعة', nav_planner: 'خطة الدراسة والمهام', nav_stats: 'الإحصائيات',
nav_pomodoro: 'مؤقت التركيز', nav_exams: 'الامتحانات', nav_notes: 'الملاحظات', nav_lectures: 'تسجيل المحاضرات', nav_ai: 'مساعد الذكاء الاصطناعي', nav_settings: 'الإعدادات', nav_help: 'مساعدة', nav_backup: 'النسخ الاحتياطي', nav_more: 'باقي الأقسام',
close: 'إغلاق', cancel: 'إلغاء', save: 'حفظ', save_and_new: 'حفظ وإضافة أخرى', delete: 'حذف', edit: 'تعديل', rename: 'إعادة تسمية', move: 'نقل', open: 'فتح', back: 'رجوع', next: 'التالي', previous: 'السابق', confirm: 'تأكيد', none: 'بدون', saved: 'تم الحفظ', deleted: 'تم الحذف', export: 'تصدير', more: 'المزيد', today: 'اليوم', min: 'د', true: 'صح', false: 'خطأ', correct: 'صحيح', wrong: 'خطأ', partial: 'جزئي', name: 'الاسم', title: 'العنوان', date: 'التاريخ', type: 'النوع', size: 'الحجم', subject: 'المادة', subjects: 'المواد', folder: 'المجلد', deck: 'المجموعة', decks: 'المجموعات', tags: 'الوسوم', tags_ph: 'وسوم مفصولة بمسافة', untitled: 'بدون عنوان', favorite: 'مفضلة', unfavorite: 'إزالة من المفضلة', favorites: 'المفضلة', recent: 'الأخيرة', field_required: '{f} مطلوب', invalid_value: 'قيمة غير صالحة', please_wait: 'يرجى الانتظار…', not_found: 'غير موجود', total: 'الإجمالي', overdue: 'متأخر', completed: 'مكتمل', planned: 'المخطط', priority: 'الأولوية', duration_min: 'المدة (دقيقة)', start_time: 'وقت البدء', end_time: 'وقت الانتهاء', end_after_start: 'يجب أن يكون وقت الانتهاء بعد وقت البدء', progress_note: 'ملاحظة',
welcome_title: 'أهلاً بك في APEX 27', your_name: 'اسمك', language: 'اللغة', get_started: 'ابدأ', theme: 'المظهر', light: 'فاتح', dark: 'داكن', week_starts: 'يبدأ الأسبوع يوم', day_sat: 'السبت', day_sun: 'الأحد', day_mon: 'الاثنين', works_offline: 'يعمل بدون إنترنت', version: 'الإصدار', db_version: 'إصدار قاعدة البيانات', platform: 'المنصة', about: 'حول التطبيق', settings_sub: 'التفضيلات والأهداف والإشعارات والبيانات',
good_morning: 'صباح الخير', good_afternoon: 'مساء الخير', good_evening: 'مساء النور', hero_sub: 'إليك ملخص دراستك لليوم.', start_focus: 'ابدأ التركيز', review_cards: 'راجع البطاقات', daily_progress: 'التقدم اليومي', weekly_progress: 'التقدم الأسبوعي', total_hours: 'إجمالي ساعات الدراسة', hours_studied: 'ساعة دراسة', sessions_n: '{n} جلسة مسجلة', of_goal: 'من هدف {m} د', of_n: 'من {n}', todays_tasks: 'مهام اليوم', no_tasks_today: 'لا توجد مهام لليوم.', view_all: 'عرض الكل', upcoming_deadlines: 'المواعيد النهائية القادمة', no_deadlines: 'لا توجد مواعيد خلال 14 يومًا.', in_days: 'بعد {n} أيام', cards_due_today: 'بطاقات مستحقة اليوم', reviews_goal: '{n} / {g} مراجعة اليوم', quick_pomodoro: 'مؤقت تركيز سريع', focus_today_n: 'جلسات التركيز اليوم: {n}', continue_studying: 'واصل الدراسة', nothing_to_continue: 'افتح مستندًا من المكتبة ليظهر هنا.', recent_subjects: 'المواد المفتوحة مؤخرًا', daily_achievements: 'إنجازات اليوم', ach_focus: 'أكمل جلسة تركيز', ach_goal: 'حقق {m} دقيقة دراسة', ach_cards: 'راجع 20 بطاقة', ach_task: 'أنجز مهمة', ach_exam: 'أدِّ امتحانًا', subject_progress: 'تقدم المواد', learned_pct: '{p}% متعلم',
ai_pages: 'الصفحات (من – إلى)', ai_page_from: 'من صفحة', ai_page_to: 'إلى صفحة', ai_bad_range: 'رقم الصفحة الأخيرة أصغر من الأولى', ai_instructions: 'كيف تريد صياغة الأسئلة؟ (اختياري)', ai_instr_ph: 'مثال: أسئلة تطبيقية على الأعراض والعلاج، وركّز على الجدول الثاني، واكتب الأسئلة قصيرة', ai_save_chat: 'حفظ المحادثة كملاحظة', ai_chat_empty: 'ابدأ محادثة أولاً ثم احفظها', ai_chat_saved: 'تم حفظ المحادثة في المكتبة (يمكنك قراءتها دون اتصال)', ai_chat_title: 'شرح', ai_you: 'أنت', ai_tutor: 'المدرس',
ocr_btn: 'استخراج النص (OCR)', ocr_page: 'صفحة', ocr_all: 'كل الصفحات', ocr_lang: 'اللغة', ocr_scope: 'الصفحات', ocr_start: 'ابدأ', ocr_copy: 'نسخ', ocr_copied: 'تم النسخ', ocr_save: 'حفظ كملاحظة', ocr_saved: 'تم حفظ النص كملاحظة', ocr_running: 'جاري التعرف على النص...', ocr_done: 'تم التعرف على النص', ocr_empty: 'لم يُعثر على أي نص', ocr_err: 'فشل التعرف على النص:', ocr_need_net: 'يلزم الاتصال بالإنترنت في أول مرة لتحميل ملفات اللغة', ocr_first: 'حزمة OCR تُحمّل مرة واحدة بضغطة زر (12MB)، ثم القراءة أوفلاين بالكامل بدون نت', ocr_note_title: 'نص مستخرج', ocr_result_ph: 'سيظهر النص هنا',
ocr_save_doc: 'حفظ في الملف (يظهر فوق الصفحة)', ocr_saved_doc: 'تم الحفظ: النص ظاهر فوق الصفحة، والذكاء الاصطناعي يقدر يقراه', ocr_nothing: 'شغّل التعرف على النص أولاً', ai_pages_used: 'قرأت الصفحات',
sheet_btn: 'ورقة ملاحظات', sheet_title: 'ورقة ملاحظات', sheet_after: 'بعد صفحة', sheet_ph: 'اكتب هنا…', sheet_new: '+ ورقة', sheet_del: 'حذف الورقة', sheet_confirm: 'هل تريد حذف هذه الورقة وكل ما فيها؟', ink_btn: 'رسم بالقلم', ink_undo: 'تراجع', ink_clear: 'مسح الصفحة', ink_confirm: 'هل تريد مسح كل الرسم في هذه الصفحة؟', ink_pen: 'قلم حبر', ink_hl: 'قلم تظليل', ink_pencil: 'قلم رصاص', ink_eraser: 'ممحاة', ink_size: 'المقاس',
read_label: 'وقت القراءة', read_page: 'هذه الصفحة',
prof_mem_title: 'ذاكرة الدكتور', prof_mem_empty: 'لا توجد ذاكرة بعد. تبدأ تتكوّن من أول سؤال تسأله.', prof_mem_note: 'الذاكرة محفوظة على جهازك فقط. تقدر تحذفها في أي وقت.', prof_mem_delete: 'حذف الذاكرة', prof_mem_confirm: 'تحذف كل ذاكرة الدكتور؟', prof_mem_deleted: 'تم حذف الذاكرة',
pdf_outline: 'الفهرس', pdf_no_outline: 'لا يوجد فهرس لهذا الملف', pdf_no_text: 'هذا الملف لا يحتوي على نص قابل للبحث (ربما صفحات ممسوحة ضوئياً)',
library_sub: 'مستنداتك وملاحظاتك ومواردك بدون إنترنت', add_semester: 'إضافة فصل', add_subject: 'إضافة مادة', add_folder: 'إضافة مجلد', add_note: 'ملاحظة جديدة', add_files: 'إضافة ملفات', add_study_task: 'تخطيط دراسة', all_semesters: 'كل الفصول', all_subjects: 'كل المواد', view_toggle: 'تبديل الشبكة / القائمة', search_library: 'ابحث في المستندات والنصوص…', search_in_subject: 'ابحث في هذه المادة…', search_results: '{n} نتيجة', no_results: 'لا توجد نتائج', no_favorites: 'لا توجد مفضلة بعد. اضغط النجمة على مستند.', no_recent: 'لم تفتح شيئًا بعد.', no_subjects: 'لا توجد مواد بعد. أنشئ أول مادة.', n_documents: '{n} مستند', n_items: '{n} عنصر', folder_empty: 'المجلد فارغ. أضف ملفات أو ملاحظات.', semester: 'الفصل', semester_name: 'اسم الفصل', semester_ph: 'مثال: خريف 2026', default_cover: 'الغلاف الافتراضي', custom_cover: 'غلاف مخصص', choose_image: 'اختر صورة', folder_name: 'اسم المجلد', move_to: 'نقل إلى…', destination: 'الوجهة', imported_n: 'تم استيراد {n} ملف', metadata: 'التفاصيل', study_progress: 'تقدم الدراسة', start_session: 'ابدأ جلسة دراسة', linked_tasks: 'مهام الدراسة المرتبطة', no_linked_tasks: 'لا توجد مهام دراسة مرتبطة بهذا المستند.', file_missing: 'الملف غير موجود في التخزين.', parse_failed: 'تعذّر قراءة هذا الملف: {msg}', save_copy: 'حفظ نسخة', pdf_stored_only: 'ملفات PDF تُحفظ وتُنظّم هنا. فتحها وتعليقها خارج نطاق التطبيق — استخدم «حفظ نسخة» لفتحها في تطبيق آخر.', no_preview: 'لا توجد معاينة لهذا النوع من الملفات.', empty_document: 'هذا المستند فارغ.', slide_n: 'الشريحة {n}', pptx_note: 'يُعرض نص كل شريحة؛ الصور والتخطيطات لا تُعرض.', confirm_delete_subject: 'حذف «{name}»؟ سيتم حذف {docs} مستندات و{folders} مجلدات وملفاتها. تبقى المهام ({tasks}) والملاحظات ({notes}) محفوظة دون ربط بهذه المادة.', confirm_delete_folder: 'حذف «{name}» مع {folders} مجلدات فرعية و{docs} مستندات؟ سيتم حذف الملفات.', confirm_delete_doc: 'حذف «{name}»؟ سيُحذف ملفه. تبقى المهام المرتبطة.', linked_task: 'مهمة مرتبطة',
browse: 'استعراض', import: 'استيراد', new_deck: 'مجموعة جديدة', deck_name: 'اسم المجموعة', parent_deck: 'المجموعة الأم', study: 'دراسة', study_all: 'ادرس كل المستحق', n_cards: '{n} بطاقة', learning: 'قيد التعلم', due: 'مستحقة', new: 'جديدة', mature: 'ناضجة', young: 'حديثة', retention: 'الاحتفاظ', retention_30d: 'الاحتفاظ (30 يومًا)', daily_review_goal: 'هدف المراجعة اليومي', no_decks: 'لا توجد مجموعات بعد. أنشئ مجموعة أو استورد حزمة Anki.', flashcards_sub: 'تكرار متباعد بأسلوب Anki، بدون إنترنت', manage: 'إدارة', add_subdeck: 'إضافة مجموعة فرعية', merge_into: 'دمج في…', move_deck: 'نقل المجموعة إلى…', export_apkg: 'تصدير .apkg (Anki)', export_json: 'تصدير المجموعة (.json)', export_tsv: 'تصدير كنص (.txt)', confirm_merge: 'دمج «{a}» ومجموعاتها الفرعية في المجموعة المختارة؟ ستُنقل البطاقات وتُحذف المجموعة الأصلية.', merged: 'تم الدمج', no_other_decks: 'لا توجد مجموعة أخرى للاختيار.', confirm_delete_deck: 'حذف «{name}» مع {n} بطاقة و{s} مجموعات فرعية؟ يُحذف سجل المراجعة أيضًا.', deck_empty: 'لا توجد بطاقات في هذه المجموعة بعد.', add_card: 'إضافة بطاقة', edit_card: 'تعديل البطاقة', card_added: 'تمت إضافة البطاقة', card_type: 'نوع البطاقة', type_basic: 'أساسية (سؤال وجواب)', type_reversed: 'أساسية (وعكسية)', type_cloze: 'ملء الفراغ', type_image: 'بطاقة صورة', front: 'الوجه الأمامي', card_back: 'الوجه الخلفي', extra: 'لماذا؟ (اختياري — يظهر بعد الإجابة)', front_required: 'الوجه الأمامي مطلوب', back_required: 'الوجه الخلفي مطلوب', cloze_text: 'النص مع الفراغات', cloze_hint: 'حدّد نصًا ثم اضغط «إنشاء فراغ».', make_cloze: 'إنشاء فراغ', select_text_first: 'حدّد نصًا أولًا', cloze_required: 'أضف فراغًا واحدًا على الأقل، مثل {{c1::الإجابة}}', confirm_cloze_orphans: 'حذف أرقام الفراغات سيحذف {n} بطاقة وسجلها. هل تريد المتابعة؟', add_field: 'إضافة حقل', create_deck_first: 'أنشئ مجموعة أولًا', suspended: 'موقوفة', relearning: 'إعادة تعلم', review: 'مراجعة', state: 'الحالة', question: 'السؤال', showing_first: 'عرض أول {n} من {t}', n_selected: 'تم تحديد {n}', add_tag: 'إضافة وسم', suspend_toggle: 'إيقاف / استئناف', confirm_delete_cards: 'حذف {n} بطاقة وسجلها؟', all_states: 'كل الحالات', all_decks: 'كل المجموعات', search_cards: 'ابحث في البطاقات…', reviews_14d: 'المراجعات، آخر 14 يومًا', forecast_14d: 'توقع الاستحقاق، 14 يومًا القادمة', browse_cards: 'استعراض البطاقات', check_again: 'تحقق مرة أخرى', wait_learning: 'بطاقات التعلم ليست مستحقة بعد', next_card_in: 'البطاقة التالية بعد نحو {m} دقيقة', nothing_due: 'لا يوجد ما هو مستحق الآن', nothing_due_sub: 'عُد لاحقًا، أو أضف بطاقات جديدة.', finish: 'إنهاء', session_done: 'اكتملت الجلسة!', session_summary: 'راجعت {n} بطاقة في نحو {m} دقيقة.', show_answer: 'إظهار الإجابة', rate_again: 'مجددًا', rate_hard: 'صعب', rate_good: 'جيد', rate_easy: 'سهل',
import_done: 'اكتمل الاستيراد', import_failed: 'فشل الاستيراد', import_summary: 'تم استيراد {c} بطاقة إلى {d} مجموعة.', import_skipped: 'تم تخطي {n} بطاقة مكررة.', importing: 'جارٍ الاستيراد…', exporting: 'جارٍ التصدير…', export_done: 'تم تصدير {n} عنصر.', no_rows_found: 'لم يُعثر على بطاقات في الملف. الصيغة: الوجه الأمامي TAB الوجه الخلفي TAB الوسوم.',
mode_merge: 'دمج (إضافة إلى البيانات الحالية)', mode_merge_desc: 'يحتفظ ببياناتك الحالية ويضيف عناصر النسخة. العناصر ذات المعرّف نفسه تُحدَّث.', mode_replace: 'استبدال كل شيء', mode_replace_desc: 'يمسح البيانات الحالية ويحمّل النسخة. يتم تنزيل نسخة أمان من بياناتك الحالية أولًا.', partial_merge_only: 'هذه نسخة جزئية، لذلك الدمج فقط متاح.', mode_random: 'اختيار عشوائي', mode_manual: 'اختيار الأسئلة', exams: 'الامتحانات', exams_sub: 'أنشئ امتحانات وبنوك أسئلة وتابع أداءك — بدون إنترنت', create_exam: 'إنشاء امتحان', edit_exam: 'تعديل الامتحان', start_exam: 'ابدأ الامتحان', add_question: 'إضافة سؤال', edit_question: 'تعديل السؤال', question_bank: 'بنك الأسئلة', exam_history: 'السجل', no_exams: 'لا توجد امتحانات بعد.', no_questions: 'لا توجد أسئلة بعد.', no_attempts: 'لا توجد محاولات بعد.', question_count: 'عدد الأسئلة', question_text: 'نص السؤال', explanation: 'الشرح (يظهر بعد التصحيح)', option: 'خيار', add_option: 'إضافة خيار', blank_hint: 'اكتب نص السؤال وضع كل فراغ بين قوسين مزدوجين، مثل: يضخ [[القلب]] الدم. استخدم [[إجابة|بديل]] لقبول إجابتين.', blank_required: 'أضف فراغًا واحدًا على الأقل بين [[قوسين مزدوجين]]', mcq_invalid: 'أضف خيارين على الأقل وحدّد الصحيح', answer_required: 'أدخل إجابة مقبولة واحدة على الأقل', accepted_answers: 'الإجابات المقبولة (افصل بـ |)', answers_ph: 'مثال: المخيخ | مخيخ', selection: 'طريقة الاختيار', time_limit_min: 'المدة الزمنية (دقيقة)', no_limit: 'بدون حد', random_n: '{n} أسئلة عشوائية', attempts_n: '{n} محاولة', best_score: 'الأفضل: {p}%', pick_questions: 'اختر سؤالًا واحدًا على الأقل', difficulty: 'الصعوبة', submit_exam: 'تسليم', confirm_submit: 'هناك {n} سؤال بلا إجابة. هل تسلّم على أي حال؟', time_up: 'انتهى الوقت — تم تسليم الامتحان.', auto_submitted: 'سُلّم تلقائيًا (انتهى الوقت)', your_answer: 'إجابتك', no_answer: '—', correct_answer: 'الإجابة الصحيحة', confirm_delete_exam: 'حذف «{name}»؟ تبقى المحاولات السابقة في السجل.', confirm_delete_question: 'حذف هذا السؤال؟ سيُزال من الامتحانات التي تستخدمه.', performance: 'الأداء', avg_exam_score: 'متوسط الدرجات', time_taken: 'الوقت المستغرق', only_incorrect: 'عرض الإجابات الخاطئة فقط', all_correct: 'لا يوجد ما يُعرض — كل الإجابات صحيحة.',
notes_sub: 'ملاحظات بلا تشتيت، مرتبطة بالمواد والمستندات', new_note: 'ملاحظة جديدة', search_notes: 'ابحث في الملاحظات…', favorites_only: 'المفضلة فقط', export_notes: 'تصدير الكل (.md)', focus_mode: 'وضع التركيز', attach_to_document: 'المستند المرفق', confirm_delete_note: 'حذف «{name}»؟ ستُحذف أيضًا من المكتبة.',
pomodoro_sub: 'مؤقت تركيز يستمر حتى بعد إغلاق التطبيق', focus_min: 'التركيز (دقيقة)', short_min: 'استراحة قصيرة (دقيقة)', long_min: 'استراحة طويلة (دقيقة)', long_every: 'استراحة طويلة كل N جلسات', customize: 'تخصيص', pomo_settings: 'إعدادات مؤقت التركيز', start: 'ابدأ', pause: 'إيقاف مؤقت', resume: 'متابعة', reset: 'إعادة ضبط', skip: 'تخطٍّ', no_subject: 'بدون مادة', no_task: 'بدون مهمة', focus_today: 'التركيز اليوم', focus_week: 'التركيز هذا الأسبوع', sessions_completed: 'الجلسات المكتملة', stopped_early: 'أُوقف مبكرًا', session_history: 'سجل الجلسات', no_sessions_yet: 'لا توجد جلسات بعد.', auto_start_next: 'ابدأ المرحلة التالية تلقائيًا', focus_done_title: 'اكتملت جلسة التركيز', focus_done_body: 'حان وقت الاستراحة.', break_over_title: 'انتهت الاستراحة', break_over_body: 'هل أنت جاهز لجلسة التركيز التالية؟', total_focus_time: 'إجمالي وقت التركيز', phase_focus: 'تركيز', phase_short: 'استراحة قصيرة', phase_long: 'استراحة طويلة',
planner_sub: 'خطط مهامك، واربطها بمستندات المكتبة، وتابع الإنجاز', add_task: 'إضافة مهمة', edit_task: 'تعديل المهمة', daily: 'يومي', weekly: 'أسبوعي', monthly: 'شهري', no_tasks_day: 'لا توجد مهام مخططة لهذا اليوم.', n_tasks: '{n} مهام', prio_high: 'عالية', prio_med: 'متوسطة', prio_low: 'منخفضة', due_on: 'موعد {d}', confirm_delete_task: 'حذف «{name}»؟', mark_done: 'تحديد كمنجز', task_completed: 'تم إنجاز المهمة', library_document: 'مستند من المكتبة', study_section: 'القسم', section_ph: 'مثال: الفصل 2', target: 'الهدف', target_ph: 'مثال: إكمال المادة المحددة', repeat: 'التكرار', repeat_until: 'التكرار حتى', rep_none: 'بدون تكرار', rep_daily: 'يومي', rep_weekly: 'أسبوعي', rep_monthly: 'شهري', deadline: 'الموعد النهائي', logged_minutes: 'تم تسجيل {m} د', record_work: 'تسجيل العمل', minutes_done: 'دقائق الدراسة', doc_progress_pct: 'تقدم المستند (%)', enable_task_reminders: 'ذكّرني قبل المهام', remind_before_min: 'دقائق قبل المهمة',
stats_sub: 'كل الأرقام هنا محسوبة من سجلاتك أنت', this_week: 'هذا الأسبوع', this_month: 'هذا الشهر', completed_tasks: 'المهام المنجزة', cards_reviewed: 'البطاقات المراجَعة', no_retention_yet: 'لا توجد بيانات احتفاظ بعد', study_streak: 'سلسلة الدراسة', best_streak: 'الأفضل: {n} أيام', stats_empty: 'لا توجد بيانات بعد. ادرس أو راجع البطاقات أو أدِّ امتحانًا لتظهر الإحصائيات.', daily_hours: 'الدراسة اليومية (آخر 14 يومًا)', weekly_hours: 'الدراسة الأسبوعية (آخر 8 أسابيع)', monthly_hours: 'الدراسة الشهرية (آخر 6 أشهر)', time_by_subject: 'الوقت حسب المادة', exam_scores: 'درجات الامتحانات', flashcards_reviewed: 'البطاقات المراجَعة (14 يومًا)', no_reviews_yet: 'لا توجد مراجعات بعد.', activity: 'النشاط (آخر 120 يومًا)', activity_note: 'كلما كان اللون أغمق زادت الدقائق المدروسة أو البطاقات المراجَعة.', export_stats_csv: 'تصدير CSV', backup_sub: 'صدّر بياناتك إلى ملف تملكه، واستعدها لاحقًا', backup_warning: 'النسخ الاحتياطية تحتوي على بياناتك الدراسية الشخصية؛ احفظها بأمان. صدّر نسخة بانتظام — الاستعادة قد تستبدل بياناتك الحالية.', bk_all: 'نسخة كاملة', bk_all_desc: 'كل شيء: المواد والمستندات والملفات والمهام والبطاقات والمراجعات والامتحانات والملاحظات والتسجيلات ورسائل زولاي ومشاريع الشرح الصوتي وترجمة الفيديو والإحصائيات والإعدادات. الأسرار والمفاتيح لا تُضمَّن أبداً.', bk_notes: 'الملاحظات', bk_notes_desc: 'كل الملاحظات فقط.', bk_stats: 'الإحصائيات', bk_stats_desc: 'جلسات الدراسة ومؤقت التركيز والمراجعات ومحاولات الامتحانات والمهام.', bk_settings: 'الإعدادات', bk_settings_desc: 'التفضيلات والأهداف فقط.', restore: 'استعادة', restore_desc: 'اختر ملف .fubackup. يُفحص بالكامل قبل أي تغيير؛ الملف التالف يُرفض وتبقى بياناتك كما هي.', choose_backup: 'اختر ملف النسخة', validating: 'جارٍ فحص النسخة…', restore_failed: 'تعذّرت الاستعادة', nothing_changed: 'لم يتغير شيء.', restore_confirm_title: 'استعادة هذه النسخة؟', backup_from: 'أُنشئت في {d} بالإصدار {v}', restore_done: 'اكتملت الاستعادة. جارٍ إعادة التحميل…', restoring: 'جارٍ الاستعادة…', restore_partial_hint: 'إذا حدث خطأ، استعد نسخة الأمان التي نُزّلت قبل الاستبدال.', backup_progress: 'جارٍ تجهيز النسخة', backup_saved: 'تم حفظ النسخة ({s})', erase_all: 'مسح كل البيانات', erase_warning: 'سيتم حذف كل بيانات APEX 27 على هذا الجهاز نهائيًا (الإعدادات تبقى). صدّر نسخة أولًا إن احتجتها. هل تريد المتابعة؟', erase_type: 'اكتب {w} للتأكيد.', erase_mismatch: 'نص التأكيد غير مطابق.', erased: 'تم مسح كل البيانات.', data_management: 'إدارة البيانات', no_data_yet: 'لا توجد بيانات مخزنة بعد', storage_used: 'المساحة المستخدمة: {u} من {q} المتاحة',
notifications: 'الإشعارات', notif_on: 'التذكيرات مفعّلة.', notif_off: 'التذكيرات متوقفة.', notif_perm_missing: 'التذكيرات مفعّلة، لكن إذن الإشعارات غير ممنوح.', notif_denied: 'تم رفض إذن الإشعارات.', notif_test_body: 'الإشعارات تعمل.', notif_web_note: 'في النسخة الإلكترونية تظهر التذكيرات أثناء فتح التطبيق فقط. تطبيق أندرويد يرسلها في الخلفية.', send_test: 'إرسال إشعار تجريبي', daily_goal_min: 'هدف الدراسة اليومي (دقيقة)', weekly_goal_min: 'هدف الدراسة الأسبوعي (دقيقة)', study_goals: 'أهداف الدراسة', flashcard_goals: 'أهداف البطاقات', new_per_day: 'بطاقات جديدة يوميًا',
ai_title: 'مساعد الذكاء الاصطناعي', ai_sub: 'يعمل على جهازك. يعمل بدون أي نموذج مثبّت.', ai_no_model: 'لا يوجد نموذج ذكاء اصطناعي محلي مثبّت. الميزات الأساسية تعمل بشكل طبيعي دونه. دعم النماذج (llama.cpp / GGUF) مُهيّأ في البنية وسيُفعَّل في تحديث لاحق.', ai_offline_tools: 'أدوات دراسة بدون نموذج', ai_keywords: 'المصطلحات الأساسية من مستند', ai_keywords_desc: 'يعرض أكثر الكلمات تكرارًا ذات المعنى في نص المستند.', ai_pick_doc: 'اختر مستندًا', ai_run: 'تحليل', ai_no_text: 'لا يحتوي هذا المستند على نص قابل للاستخراج (الصور وPDF لا تُحلَّل).', ai_make_cards: 'إنشاء بطاقات من المصطلحات', ai_cards_made: 'تم إنشاء {n} بطاقة في المجموعة «{d}». عدّلها لكتابة تعريفات حقيقية.', ai_cards_hint: 'كل بطاقة مؤقتة (المصطلح ← «عرّفه»). استبدل الإجابات بكلماتك.', ai_model_status: 'حالة النموذج', ai_model_none: 'لا يوجد نموذج مثبّت',
subject_name: 'اسم المادة',
added: 'تاريخ الإضافة',
no_notes: 'لا توجد ملاحظات بعد.',
n_questions: '{n} سؤال',
total_reviews: 'إجمالي المراجعات',
field: 'حقل',
field_name: 'اسم الحقل',
field_value: 'القيمة',
pomodoro: 'مؤقت التركيز',
diff_easy: 'سهل',
diff_medium: 'متوسط',
diff_hard: 'صعب',
diff_any: 'أي مستوى',
qt_mcq: 'اختيار من متعدد',
qt_tf: 'صح / خطأ',
qt_short: 'إجابة قصيرة',
qt_blank: 'ملء الفراغات',
store_subjects: 'المواد',
store_semesters: 'الفصول',
store_folders: 'المجلدات',
store_documents: 'المستندات',
store_blobs: 'الملفات',
store_tasks: 'المهام',
store_sessions: 'جلسات الدراسة',
store_pomodoros: 'جلسات مؤقت التركيز',
store_decks: 'المجموعات',
store_cards: 'البطاقات',
store_reviews: 'المراجعات',
store_exams: 'الامتحانات',
store_questions: 'الأسئلة',
store_attempts: 'محاولات الامتحانات',
store_notes: 'الملاحظات', store_lectures: 'مساحات المحاضرات', store_recordings: 'تسجيلات المحاضرات', store_extras: 'زولاي/صوت/فيديو/إعدادات الجهاز',
store_prefs: 'الإعدادات',
store_stats: 'الإحصائيات', notif_nudge_at: 'تذكير إن لم أدرس اليوم (الساعة)', notif_topics: 'ضمّن المواضيع التي تحتاج مراجعة في التذكير اليومي', notif_weak_body: 'مواضيع تحتاج مراجعة: {w} (أولها: {top})', store_topics: 'المواضيع', store_evidence: 'أدلة التعلم', nav_brain: 'الخريطة المعرفية', nav_today: 'اليوم', nav_anatomy: 'التشريح ثلاثي الأبعاد', nav_mindstudio: 'Mind Studio',
pdf_page: 'صفحة', pdf_prev: 'الصفحة السابقة', pdf_next: 'الصفحة التالية', pdf_zoom_in: 'تكبير', pdf_zoom_out: 'تصغير', pdf_fit: 'ملاءمة العرض', pdf_search: 'بحث في PDF', pdf_searching: 'جارٍ البحث…', pdf_results: '{n} صفحة مطابقة', pdf_no_results: 'لا توجد نتائج', pdf_fullscreen: 'ملء الشاشة', pdf_highlight: 'تظليل', pdf_copy: 'نسخ', pdf_remove_hl: 'إزالة التظليل',
convert_to: 'تحويل إلى', hl_front_ph: 'السؤال (الوجه الأمامي)', hl_new_deck: 'سيُنشأ مجموعة باسم "{n}" عند الحفظ', hl_source: 'المصدر', make_blank: 'تحويل التحديد إلى فراغ', nav_search: 'بحث', nav_profile: 'الملف الشخصي', pdf_hl_basic: 'بطاقة سؤال وجواب', pdf_hl_cloze: 'بطاقة فراغ (Cloze)', pdf_hl_copy_all: 'نسخ الكل', pdf_hl_empty: 'لا توجد تظليلات بعد. حدّد نصاً في الملف ثم اختر لوناً.', pdf_hl_list: 'التظليلات', pdf_hl_question: 'سؤال امتحان', pdf_hl_to_card: 'تحويل التظليل', review_due_body: '{n} بطاقة جاهزة للمراجعة الآن', review_due_title: 'وقت المراجعة', review_reminder_at: 'وقت تذكير المراجعة اليومي', srch_cards: 'البطاقات', srch_content: 'داخل الملفات', srch_docs: 'الملفات والمواد', srch_hint: 'اكتب كلمة للبحث في الملفات والتظليلات والملاحظات والبطاقات والأسئلة والمهام.', srch_hl: 'التظليلات', srch_indexed: 'تمت فهرسة {n} ملف', srch_indexing: 'جارٍ فهرسة الملفات… {i} من {n}', srch_more: 'و{n} نتيجة أخرى، ضيّق البحث', srch_none: 'لا توجد نتائج.', srch_notes: 'الملاحظات', srch_ph: 'ابحث في كل شيء…', srch_questions: 'أسئلة الامتحانات', srch_slide: 'شريحة', srch_sub: 'يبحث في محتوى الملفات والتظليلات والملاحظات والبطاقات والأسئلة والمهام، ويعمل دون إنترنت.', srch_subject: 'مادة', srch_tasks: 'المهام', store_search_index: 'فهرس البحث', srch_all: 'الكل', srch_pagenotes: 'ملاحظات الصفحات', srch_sheets: 'الأوراق', srch_mind: 'عقد الخرائط',  pdf_password: 'ملف PDF هذا محمي بكلمة مرور. أدخل كلمة المرور:', pdf_wrong_password: 'كلمة المرور خاطئة. حاول مرة أخرى:',
ai_gen_title: "توليد أسئلة وبطاقات بالذكاء الاصطناعي", ai_btn: "ذكاء اصطناعي",
ai_offline: "الذكاء الاصطناعي يحتاج إنترنت. باقي التطبيق يعمل بدون إنترنت كالمعتاد.",
ai_menu_ask: "اسأل عن الملف واطلب الشرح",
ai_menu_cards: "توليد بطاقات مراجعة",
ai_menu_questions: "توليد أسئلة امتحان",
ai_gen_cards_btn: "توليد بطاقات بالذكاء الاصطناعي",
ai_gen_q_btn: "توليد أسئلة بالذكاء الاصطناعي",
ai_target_deck: "حفظ البطاقات في",
ai_new_deck: "— مجموعة جديدة باسم المستند —",
ai_progress: "جارٍ المعالجة: الجزء {i} من {n}…",
ai_sugg_sum: "لخّص هذا الملف",
ai_sugg_key: "اشرح لي أهم النقاط",
ai_sugg_terms: "ما أهم المصطلحات وما معناها؟",
ai_sugg_quiz: "اسألني 3 أسئلة لاختبار فهمي",
ai_ask_title: "اسأل عن الملف واطلب الشرح",
ai_ask_desc: "اختر المستند (أو الصق نصاً) ثم اسأل عن أي نقطة فيه، وسيشرحها لك خطوة بخطوة اعتماداً على نص الملف. اضغط Ctrl+Enter للإرسال.",
ai_ask_ph: "مثال: اشرح لي ما معنى هذه الفقرة؟ أو: ما الفرق بين ... و ...؟",
ai_ask_send: "اسأل",
ai_ask_clear: "مسح المحادثة",
ai_no_key_needed: "لا يحتاج مفتاح API ولا اشتراك. يجرّب التطبيق مزوّدين مجانيين تلقائياً (Pollinations ثم KeylessAI ثم Puter) ويحتاج إنترنت فقط.",
ai_accuracy_warn: "تنبيه مهم: الذكاء الاصطناعي قد يشرح بشكل غير دقيق، وقد تكون الأسئلة والإجابات الناتجة منه خاطئة. راجع كل شرح وكل سؤال من المستند قبل الاعتماد عليه في المذاكرة أو الامتحان.", ai_online_note: "هذه الميزة الوحيدة التي تحتاج إنترنت. يُرسل نص المستند الذي تختاره إلى المزوّد الذي تختاره (Puter المجاني بلا مفتاح، أو Google Gemini، أو Anthropic) لتوليد الأسئلة، ومفتاحك (إن استخدمت واحداً) يُحفظ في هذا الجهاز فقط ولا يدخل النسخ الاحتياطي.", ai_api_key: "مفتاح API", ai_model: "النموذج", ai_source: "المصدر", ai_paste_instead: "— أو الصق نصاً أدناه —", ai_paste_ph: "الصق هنا النص الذي تريد توليد الأسئلة منه (اختياري إن اخترت مستنداً)", ai_what: "ماذا تريد؟", ai_gen_questions: "أسئلة امتحان", ai_gen_cards: "بطاقات مراجعة", ai_count: "العدد", ai_mixed: "متنوع", ai_generate: "ولّد", ai_working: "جارٍ التوليد… قد يستغرق دقيقة", ai_reading_pdf: "جارٍ قراءة نص ملف PDF…", ai_need_key: "أدخل مفتاح API أولاً.", ai_pick_type: "اختر نوع سؤال واحداً على الأقل.", ai_review_hint: "راجع النتائج وألغِ تحديد ما لا تريده قبل الحفظ.", ai_save_questions: "حفظ في بنك الأسئلة", ai_save_cards: "حفظ كبطاقات", ai_saved_questions: "تم حفظ {n} سؤالاً في بنك الأسئلة", ai_deck_default: "بطاقات الذكاء الاصطناعي", ai_err_network: "تعذّر الاتصال. تحتاج إنترنت لهذه الميزة. ({msg})", ai_err_auth: "مفتاح API غير صالح أو غير مصرّح له.", ai_err_rate: "تجاوزت الحد المسموح مؤقتاً. حاول بعد قليل.", ai_err_nosrc: "اختر مستنداً أو الصق نصاً.", ai_err_notext: "لا يوجد نص قابل للقراءة في هذا المستند (قد يكون PDF ممسوحاً ضوئياً).", ai_err_parse: "لم يرجع النموذج أسئلة صالحة. جرّب مرة أخرى أو قلّل العدد.", ai_err_generic: "حدث خطأ: {msg}", 
ai_provider: "المزوّد", ai_custom_model: "أو اكتب اسم نموذج آخر (اختياري)", ai_get_key: "احصل على المفتاح من {url}", ai_err_model: "اسم النموذج غير صحيح أو غير متاح لحسابك. جرّب نموذجاً آخر.",
weak_title: 'نقاط تحتاج مراجعة', weak_none: 'لا نقاط ضعف حاليًا — أحسنت!', weak_due_n: '{n} بطاقة مستحقة في مواضيع ضعيفة', weak_review_now: 'راجع الآن', weak_remind_btn: 'ذكّرني', weak_remind_on: 'تم تفعيل التذكير', weak_remind_denied: 'التذكير غير مسموح في المتصفح',
xp_title: 'نقاط الخبرة', xp_today: 'اليوم', xp_week: 'هذا الأسبوع', xp_prev_week: 'الأسبوع الماضي', xp_streak: 'أيام متتالية', xp_how: 'تكسب النقاط من المراجعة والامتحانات وإكمال المهام',
exam_plan: 'خطة الامتحان', exam_add: 'إضافة امتحان', exam_title: 'اسم الامتحان', exam_date: 'تاريخ الامتحان', exam_today_word: 'اليوم', exam_soon: 'قريب', exam_days_left: 'متبقي {n} يوم', exam_delete_confirm: 'حذف هذا الامتحان؟', exam_none: 'لا امتحانات قادمة',
plan_for: 'خطة لـ', plan_due_cards: 'بطاقات مستحقة', plan_new_cards: 'بطاقات جديدة', plan_weak_topic: 'موضوع ضعيف', plan_weak_task: 'مراجعة موضوع ضعيف', plan_review_task: 'مراجعة البطاقات المستحقة', plan_minutes: 'دقيقة', plan_rest: 'راحة', plan_make_tasks: 'إنشاء المهام', plan_tasks_made: 'تم إنشاء {n} مهمة',

};

};
__d['js/services/strings-en.js'] = function(exports){'use strict';
Object.defineProperty(exports,'EN',{enumerable:true,get:()=>EN});
// English strings. Keep keys in sync with strings-ar.js (checked by tests/test-i18n.mjs).
const EN = {
tagline: 'University Study Organizer', nav_home: 'Home', nav_social: 'APEX SOCIAL', nav_videotr: 'Video Player', nav_audiolec: 'Audio Lectures', nav_library: 'Library', nav_flashcards: 'Flashcards', nav_planner: 'Study Plan & Tasks', nav_stats: 'Statistics',
nav_pomodoro: 'Focus Timer', nav_exams: 'Exams', nav_notes: 'Notes', nav_lectures: 'Lecture Recorder', nav_ai: 'AI Assistant', nav_settings: 'Settings', nav_help: 'Help', nav_backup: 'Backup & Restore', nav_more: 'More sections',
close: 'Close', cancel: 'Cancel', save: 'Save', save_and_new: 'Save & add another', delete: 'Delete', edit: 'Edit', rename: 'Rename', move: 'Move', open: 'Open', back: 'Back', next: 'Next', previous: 'Previous', confirm: 'Confirm', none: 'None', saved: 'Saved', deleted: 'Deleted', export: 'Export', more: 'More', today: 'Today', min: 'min', true: 'True', false: 'False', correct: 'Correct', wrong: 'Wrong', partial: 'Partial', name: 'Name', title: 'Title', date: 'Date', type: 'Type', size: 'Size', subject: 'Subject', subjects: 'Subjects', folder: 'Folder', deck: 'Deck', decks: 'Decks', tags: 'Tags', tags_ph: 'Space-separated tags', untitled: 'Untitled', favorite: 'Favorite', unfavorite: 'Remove favorite', favorites: 'Favorites', recent: 'Recent', field: 'Field', field_name: 'Field name', field_value: 'Value', field_required: '{f} is required', invalid_value: 'Invalid value', please_wait: 'Please wait…', not_found: 'Not found', total: 'Total', overdue: 'Overdue', completed: 'Completed', planned: 'Planned', priority: 'Priority', duration_min: 'Duration (min)', start_time: 'Start time', end_time: 'End time', end_after_start: 'End time must be after start time', progress_note: 'Note', 
welcome_title: 'Welcome to APEX 27', your_name: 'Your name', language: 'Language', get_started: 'Get started', theme: 'Theme', light: 'Light', dark: 'Dark', week_starts: 'Week starts on', day_sat: 'Saturday', day_sun: 'Sunday', day_mon: 'Monday', works_offline: 'Works offline', version: 'Version', db_version: 'Database version', platform: 'Platform', about: 'About', settings_sub: 'Preferences, goals, notifications and data', 
good_morning: 'Good morning', good_afternoon: 'Good afternoon', good_evening: 'Good evening', hero_sub: 'Here is your study overview for today.', start_focus: 'Start focus', review_cards: 'Review cards', daily_progress: 'Daily progress', weekly_progress: 'Weekly progress', total_hours: 'Total study hours', hours_studied: 'hours studied', sessions_n: '{n} sessions recorded', of_goal: 'of {m} min goal', of_n: 'of {n}', todays_tasks: "Today's tasks", no_tasks_today: 'No tasks for today.', view_all: 'View all', upcoming_deadlines: 'Upcoming deadlines', no_deadlines: 'No deadlines in the next 14 days.', in_days: 'in {n} days', cards_due_today: 'Flashcards due today', reviews_goal: '{n} / {g} reviews today', quick_pomodoro: 'Quick Focus Timer', focus_today_n: 'Focus sessions today: {n}', continue_studying: 'Continue studying', nothing_to_continue: 'Open a document in the library to continue here.', recent_subjects: 'Recently opened subjects', daily_achievements: 'Daily achievements', ach_focus: 'Complete a focus session', ach_goal: 'Reach {m} minutes of study', ach_cards: 'Review 20 flashcards', ach_task: 'Complete a task', ach_exam: 'Take an exam', subject_progress: 'Subject progress', learned_pct: '{p}% learned', 
ai_pages: 'Pages (from – to)', ai_page_from: 'From page', ai_page_to: 'To page', ai_bad_range: 'The last page is before the first one', ai_instructions: 'How should the questions be? (optional)', ai_instr_ph: 'e.g. clinical application questions on symptoms and treatment, focus on table 2, keep questions short', ai_save_chat: 'Save chat as note', ai_chat_empty: 'Start a conversation first, then save it', ai_chat_saved: 'Chat saved to your library (readable offline)', ai_chat_title: 'Explanation', ai_you: 'You', ai_tutor: 'Tutor',
ocr_btn: 'Extract text (OCR)', ocr_page: 'Page', ocr_all: 'All pages', ocr_lang: 'Language', ocr_scope: 'Pages', ocr_start: 'Start', ocr_copy: 'Copy', ocr_copied: 'Copied', ocr_save: 'Save as note', ocr_saved: 'Text saved as a note', ocr_running: 'Recognizing text...', ocr_done: 'Text recognized', ocr_empty: 'No text recognized', ocr_err: 'OCR failed:', ocr_need_net: 'Needs internet the first time to download language files', ocr_first: 'Download the OCR pack once (12 MB), then recognition is fully offline', ocr_note_title: 'Extracted text', ocr_result_ph: 'Text will appear here',
ocr_save_doc: 'Save to file (shows over the page)', ocr_saved_doc: 'Saved: text shows over the page and AI can read it', ocr_nothing: 'Run text recognition first', ai_pages_used: 'Reading pages',
sheet_btn: 'Notes sheet', sheet_title: 'Notes sheet', sheet_after: 'after page', sheet_ph: 'Write here…', sheet_new: '+ Sheet', sheet_del: 'Delete sheet', sheet_confirm: 'Delete this sheet and its content?', ink_btn: 'Draw', ink_undo: 'Undo', ink_clear: 'Clear page', ink_confirm: 'Clear all drawing on this page?', ink_pen: 'Pen', ink_hl: 'Highlight', ink_pencil: 'Pencil', ink_eraser: 'Eraser', ink_size: 'Size',
read_label: 'Reading time', read_page: 'this page',
pdf_outline: 'Outline', pdf_no_outline: 'This file has no outline', pdf_no_text: 'This file has no searchable text (it may be scanned images)',
library_sub: 'Your offline documents, notes and subjects', add_semester: 'Add semester', add_subject: 'Add subject', add_folder: 'Add folder', add_note: 'New note', add_files: 'Add files', add_study_task: 'Plan study', all_semesters: 'All semesters', all_subjects: 'All subjects', view_toggle: 'Switch grid / list', search_library: 'Search documents and text…', search_in_subject: 'Search in this subject…', search_results: '{n} results', no_results: 'No results', no_favorites: 'No favorites yet. Tap the star on a document.', no_recent: 'Nothing opened yet.', no_subjects: 'No subjects yet. Create your first subject.', n_documents: '{n} documents', n_items: '{n} items', folder_empty: 'This folder is empty. Add files or notes.', semester: 'Semester', semester_name: 'Semester name', semester_ph: 'e.g. Fall 2026', default_cover: 'Default cover', custom_cover: 'Custom cover', choose_image: 'Choose image', folder_name: 'Folder name', move_to: 'Move to…', destination: 'Destination', imported_n: '{n} file(s) imported', metadata: 'Details', study_progress: 'Study progress', start_session: 'Start study session', linked_tasks: 'Linked study tasks', no_linked_tasks: 'No study tasks linked to this document yet.', file_missing: 'The file is missing from storage.', parse_failed: 'Could not read this file: {msg}', save_copy: 'Save a copy', pdf_stored_only: 'PDF files are stored and organized here. Opening and annotating PDFs is outside this app’s scope — use “Save a copy” to open it in another app.', no_preview: 'No preview available for this file type.', empty_document: 'This document is empty.', slide_n: 'Slide {n}', pptx_note: 'Text is shown from each slide; images and layouts are not rendered.', confirm_delete_subject: 'Delete “{name}”? This removes its {docs} documents, {folders} folders and their files. Tasks ({tasks}) and notes ({notes}) are kept but unlinked from this subject.', confirm_delete_folder: 'Delete “{name}” with its {folders} sub-folders and {docs} documents? Files will be removed.', confirm_delete_doc: 'Delete “{name}”? Its file will be removed. Linked tasks are kept.', linked_task: 'Linked task', 
browse: 'Browse', import: 'Import', new_deck: 'New deck', deck_name: 'Deck name', parent_deck: 'Parent deck', study: 'Study', study_all: 'Study all due', n_cards: '{n} cards', learning: 'Learning', due: 'Due', new: 'New', mature: 'Mature', young: 'Young', retention: 'Retention', retention_30d: 'Retention (30 days)', daily_review_goal: 'Daily review goal', no_decks: 'No decks yet. Create a deck or import an Anki package.', flashcards_sub: 'Anki-style spaced repetition, fully offline', manage: 'Manage', add_subdeck: 'Add subdeck', merge_into: 'Merge into…', move_deck: 'Move deck under…', export_apkg: 'Export as .apkg (Anki)', export_json: 'Export deck (.json)', export_tsv: 'Export as text (.txt)', confirm_merge: 'Merge “{a}” and its subdecks into the chosen deck? The deck and its subdecks will be deleted, their cards moved.', merged: 'Merged', no_other_decks: 'There is no other deck to choose.', confirm_delete_deck: 'Delete “{name}” with {n} cards and {s} subdecks? Review history is deleted too.', deck_empty: 'This deck has no cards yet.', add_card: 'Add card', edit_card: 'Edit card', card_added: 'Card added', card_type: 'Card type', type_basic: 'Basic (question & answer)', type_reversed: 'Basic (and reversed)', type_cloze: 'Cloze deletion', type_image: 'Image card', front: 'Front', card_back: 'Back', extra: 'Why? (optional — shown after the answer)', front_required: 'The front of the card is required', back_required: 'The back of the card is required', cloze_text: 'Text with cloze deletions', cloze_hint: 'Select text, then “Make cloze”.', make_cloze: 'Make cloze', select_text_first: 'Select some text first', cloze_required: 'Add at least one cloze, e.g. {{c1::answer}}', confirm_cloze_orphans: 'Removing cloze numbers will delete {n} card(s) and their history. Continue?', add_field: 'Add field', create_deck_first: 'Create a deck first', 
phase_focus: 'Focus', phase_short: 'Short break', phase_long: 'Long break', diff_easy: 'Easy', diff_medium: 'Medium', diff_hard: 'Hard', diff_any: 'Any', qt_mcq: 'Multiple choice', qt_tf: 'True / False', qt_short: 'Short answer', qt_blank: 'Fill in the blanks',
rate_again: 'Again', rate_hard: 'Hard', rate_good: 'Good', rate_easy: 'Easy', show_answer: 'Show answer', session_done: 'Session complete!', session_summary: 'You reviewed {n} cards in about {m} min.', finish: 'Finish', nothing_due: 'Nothing due right now', nothing_due_sub: 'Come back later, or add new cards.', wait_learning: 'Learning cards are not due yet', next_card_in: 'Next learning card in about {m} min', check_again: 'Check again', reviews_14d: 'Reviews, last 14 days', forecast_14d: 'Due forecast, next 14 days', browse_cards: 'Browse cards', search_cards: 'Search cards…', all_decks: 'All decks', all_states: 'All states', suspended: 'Suspended', relearning: 'Relearning', review: 'Review', state: 'State', question: 'Question', showing_first: 'Showing first {n} of {t}', n_selected: '{n} selected', add_tag: 'Add tag', suspend_toggle: 'Suspend / resume', confirm_delete_cards: 'Delete {n} card(s) and their history?', 
import_done: 'Import complete', import_failed: 'Import failed', import_summary: 'Imported {c} cards into {d} deck(s).', import_skipped: '{n} duplicate cards were skipped.', importing: 'Importing…', exporting: 'Exporting…', export_done: 'Exported {n} item(s).', no_rows_found: 'No cards found in this file. Use: front TAB back TAB tags.', 
mode_merge: 'Merge (add to existing data)', mode_merge_desc: 'Keeps your current data; adds items from the backup. Existing items with the same id are updated.', mode_replace: 'Replace everything', mode_replace_desc: 'Erases current data and loads the backup. A safety backup of your current data is downloaded first.', partial_merge_only: 'This is a partial backup, so only merge is available.', mode_random: 'Random selection', mode_manual: 'Choose questions', 
exams: 'Exams', exams_sub: 'Create exams, question banks and track your performance — offline', create_exam: 'Create exam', edit_exam: 'Edit exam', start_exam: 'Start exam', add_question: 'Add question', edit_question: 'Edit question', question_bank: 'Question bank', exam_history: 'History', no_exams: 'No exams yet.', no_questions: 'No questions yet.', no_attempts: 'No attempts yet.', question_count: 'Number of questions', question_text: 'Question', explanation: 'Explanation (shown after grading)', option: 'Option', add_option: 'Add option', blank_hint: 'Write the question text and wrap each blank in double brackets, e.g. The [[heart]] pumps [[blood]]. Use [[answer|alternative]] to accept two answers.', blank_required: 'Add at least one blank in [[double brackets]]', mcq_invalid: 'Add at least two options and mark the correct one', answer_required: 'Enter at least one accepted answer', accepted_answers: 'Accepted answers (separate with |)', answers_ph: 'e.g. Cerebellum | cerebellum', selection: 'Selection', time_limit_min: 'Time limit (min)', no_limit: 'No limit', random_n: '{n} random questions', attempts_n: '{n} attempts', best_score: 'Best: {p}%', pick_questions: 'Pick at least one question', difficulty: 'Difficulty', submit_exam: 'Submit', confirm_submit: '{n} question(s) are unanswered. Submit anyway?', time_up: 'Time is up — your exam was submitted.', auto_submitted: 'Auto-submitted (time up)', your_answer: 'Your answer', no_answer: '—', correct_answer: 'Correct answer', confirm_delete_exam: 'Delete “{name}”? Past attempts stay in history.', confirm_delete_question: 'Delete this question? It is removed from exams that use it.', performance: 'Performance', avg_exam_score: 'Average score', time_taken: 'Time taken', only_incorrect: 'Only show incorrect answers', all_correct: 'Nothing to show — every answer was correct.', 
notes_sub: 'Distraction-free notes, linked to subjects and documents', new_note: 'New note', search_notes: 'Search notes…', favorites_only: 'Favorites only', export_notes: 'Export all (.md)', focus_mode: 'Focus mode', attach_to_document: 'Attached document', confirm_delete_note: 'Delete “{name}”? Its library entry is removed too.', 
pomodoro_sub: 'Focus timer that survives closing the app', focus_min: 'Focus (min)', short_min: 'Short break (min)', long_min: 'Long break (min)', long_every: 'Long break every N sessions', customize: 'Customize', pomo_settings: 'Focus timer settings', start: 'Start', pause: 'Pause', resume: 'Resume', reset: 'Reset', skip: 'Skip', no_subject: 'No subject', no_task: 'No task', focus_today: 'Focus today', focus_week: 'Focus this week', sessions_completed: 'Completed sessions', stopped_early: 'Stopped early', session_history: 'Session history', no_sessions_yet: 'No sessions yet.', auto_start_next: 'Start the next phase automatically', focus_done_title: 'Focus session complete', focus_done_body: 'Time for a break.', break_over_title: 'Break is over', break_over_body: 'Ready for the next focus session?', total_focus_time: 'Total focus time', 
planner_sub: 'Plan tasks, link them to library documents and track completion', add_task: 'Add task', edit_task: 'Edit task', daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', no_tasks_day: 'No tasks planned for this day.', n_tasks: '{n} tasks', prio_high: 'High', prio_med: 'Medium', prio_low: 'Low', due_on: 'Due {d}', confirm_delete_task: 'Delete “{name}”?', mark_done: 'Mark done', task_completed: 'Task completed', library_document: 'Library document', study_section: 'Section', section_ph: 'e.g. Chapter 2', target: 'Target', target_ph: 'e.g. Complete the selected study material', repeat: 'Repeat', repeat_until: 'Repeat until', rep_none: 'Does not repeat', rep_daily: 'Daily', rep_weekly: 'Weekly', rep_monthly: 'Monthly', deadline: 'Deadline', logged_minutes: '{m} min logged', record_work: 'Record work', minutes_done: 'Minutes studied', doc_progress_pct: 'Document progress (%)', enable_task_reminders: 'Remind me before tasks', remind_before_min: 'Minutes before the task', 
stats_sub: 'Everything here is calculated from your own records', this_week: 'This week', this_month: 'This month', completed_tasks: 'Completed tasks', cards_reviewed: 'Cards reviewed', no_retention_yet: 'No retention data yet', study_streak: 'Study streak', best_streak: 'Best: {n} days', stats_empty: 'No data yet. Study, review cards or take an exam to see statistics.', daily_hours: 'Daily study (last 14 days)', weekly_hours: 'Weekly study (last 8 weeks)', monthly_hours: 'Monthly study (last 6 months)', time_by_subject: 'Time by subject', exam_scores: 'Exam scores', flashcards_reviewed: 'Flashcards reviewed (14 days)', no_reviews_yet: 'No reviews yet.', activity: 'Activity (last 120 days)', activity_note: 'Darker = more minutes studied or cards reviewed.', pomodoro: 'Focus Timer', export_stats_csv: 'Export CSV', 
backup_sub: 'Export your data to a file you own, and restore it later', backup_warning: 'Backups contain your personal study data. Store them safely. Export regularly — restoring from a backup can replace your current data.', bk_all: 'Full backup', bk_all_desc: 'Everything: subjects, documents and files, tasks, flashcards, reviews, exams, notes, recordings, Zolai messages, audio-lecture and video-translator projects, statistics and settings. Secrets and keys are never included.', bk_notes: 'Notes', bk_notes_desc: 'All notes only.', bk_stats: 'Statistics', bk_stats_desc: 'Study sessions, focus timer sessions, reviews, exam attempts and tasks.', bk_settings: 'Settings', bk_settings_desc: 'Preferences and goals only.', restore: 'Restore', restore_desc: 'Choose a .fubackup file. It is fully checked before anything changes; a corrupted file is rejected and your data stays untouched.', choose_backup: 'Choose backup file', validating: 'Checking backup…', restore_failed: 'Restore not possible', nothing_changed: 'Nothing was changed.', restore_confirm_title: 'Restore this backup?', backup_from: 'Created {d} with version {v}', restore_done: 'Restore complete. Reloading…', restoring: 'Restoring…', restore_partial_hint: 'If something went wrong, restore the safety backup downloaded before replacing.', backup_progress: 'Preparing backup', backup_saved: 'Backup saved ({s})', erase_all: 'Erase all data', erase_warning: 'This permanently deletes all APEX 27 data on this device (settings are kept). Export a backup first if you might need it. Continue?', erase_type: 'Type {w} to confirm.', erase_mismatch: 'Confirmation text does not match.', erased: 'All data erased.', data_management: 'Data management', no_data_yet: 'No data stored yet', storage_used: 'Storage used: {u} of {q} available', 
notifications: 'Notifications', notif_on: 'Reminders are on.', notif_off: 'Reminders are off.', notif_perm_missing: 'Reminders are on, but notification permission is not granted.', notif_denied: 'Notification permission was denied.', notif_test_body: 'Notifications are working.', notif_web_note: 'In the web version, reminders show only while the app is open. The Android app delivers them in the background.', send_test: 'Send test notification', daily_goal_min: 'Daily study goal (min)', weekly_goal_min: 'Weekly study goal (min)', study_goals: 'Study goals', flashcard_goals: 'Flashcard goals', new_per_day: 'New cards per day', 
ai_title: 'AI Assistant', ai_sub: 'Runs on your device. Works without any model installed.', ai_no_model: 'No local AI model is installed. Core features work normally without one. Model support (llama.cpp / GGUF) is prepared in the architecture and will be enabled in a future update.', ai_offline_tools: 'Offline study tools (no model needed)', ai_keywords: 'Key terms from a document', ai_keywords_desc: 'Lists the most frequent meaningful words in a document’s text.', ai_pick_doc: 'Choose a document', ai_run: 'Analyze', ai_no_text: 'This document has no extractable text (images and PDFs are not analyzed).', ai_make_cards: 'Create flashcards from key terms', ai_cards_made: '{n} flashcards created in deck “{d}”. Edit them to write real definitions.', ai_cards_hint: 'Each card is a placeholder (term → “define this”). Replace the answers with your own words.', ai_model_status: 'Model status', ai_model_none: 'None installed', 

subject_name: 'Subject name',
added: 'Added',
no_notes: 'No notes yet.',
n_questions: '{n} questions',
total_reviews: 'Total reviews',
store_subjects: 'subjects',
store_semesters: 'semesters',
store_folders: 'folders',
store_documents: 'documents',
store_blobs: 'files',
store_tasks: 'tasks',
store_sessions: 'study sessions',
store_pomodoros: 'focus timer sessions',
store_decks: 'decks',
store_cards: 'cards',
store_reviews: 'reviews',
store_exams: 'exams',
store_questions: 'questions',
store_attempts: 'exam attempts',
store_notes: 'notes', store_lectures: 'lecture workspaces', store_recordings: 'lecture recordings', store_extras: 'Zolai/audio/video/device settings',
store_prefs: 'settings',
store_stats: 'statistics', notif_nudge_at: 'Nudge if I have not studied today (time)', notif_topics: 'Include topics that need revision in the daily reminder', notif_weak_body: 'Topics needing revision: {w} (first: {top})', store_topics: 'Topics', store_evidence: 'Learning evidence', nav_brain: 'Knowledge Map', nav_today: 'Today', nav_anatomy: '3D Anatomy', nav_mindstudio: 'Mind Studio',
pdf_page: 'Page', pdf_prev: 'Previous page', pdf_next: 'Next page', pdf_zoom_in: 'Zoom in', pdf_zoom_out: 'Zoom out', pdf_fit: 'Fit width', pdf_search: 'Search in PDF', pdf_searching: 'Searching…', pdf_results: '{n} page(s) match', pdf_no_results: 'No results', pdf_fullscreen: 'Full screen', pdf_highlight: 'Highlight', pdf_copy: 'Copy', pdf_remove_hl: 'Remove highlight',
convert_to: 'Convert to', hl_front_ph: 'Question (front)', hl_new_deck: 'A deck named "{n}" will be created on save', hl_source: 'Source', make_blank: 'Turn selection into a blank', nav_search: 'Search', nav_profile: 'My profile', pdf_hl_basic: 'Question & answer card', pdf_hl_cloze: 'Cloze card', pdf_hl_copy_all: 'Copy all', pdf_hl_empty: 'No highlights yet. Select text in the file, then pick a colour.', pdf_hl_list: 'Highlights', pdf_hl_question: 'Exam question', pdf_hl_to_card: 'Convert highlight', review_due_body: '{n} cards are due for review now', review_due_title: 'Review time', review_reminder_at: 'Daily review reminder time', srch_cards: 'Cards', srch_content: 'Inside files', srch_docs: 'Files & subjects', srch_hint: 'Type a word to search files, highlights, notes, cards, questions and tasks.', srch_hl: 'Highlights', srch_indexed: '{n} files indexed', srch_indexing: 'Indexing files… {i} of {n}', srch_more: '{n} more results, narrow your search', srch_none: 'No results.', srch_notes: 'Notes', srch_ph: 'Search everything…', srch_questions: 'Exam questions', srch_slide: 'Slide', srch_sub: 'Searches file contents, highlights, notes, cards, questions and tasks. Works offline.', srch_subject: 'Subject', srch_tasks: 'Tasks', store_search_index: 'Search index', srch_all: 'All', srch_pagenotes: 'Page notes', srch_sheets: 'Sheets', srch_mind: 'Mind-map nodes',  pdf_password: 'This PDF is password protected. Enter the password:', pdf_wrong_password: 'Wrong password. Try again:',
ai_gen_title: "Generate questions & flashcards with AI", ai_btn: "AI",
ai_offline: "AI needs internet. The rest of the app works offline as usual.",
ai_menu_ask: "Ask about this sheet & get explanations",
ai_menu_cards: "Generate flashcards",
ai_menu_questions: "Generate exam questions",
ai_gen_cards_btn: "Generate cards with AI",
ai_gen_q_btn: "Generate questions with AI",
ai_target_deck: "Save cards to",
ai_new_deck: "— New deck named after the document —",
ai_progress: "Processing part {i} of {n}…",
ai_sugg_sum: "Summarize this sheet for me",
ai_sugg_key: "Explain the key points",
ai_sugg_terms: "What are the key terms and what do they mean?",
ai_sugg_quiz: "Ask me 3 questions to test my understanding",
ai_ask_title: "Ask your sheet & get explanations",
ai_ask_desc: "Pick a document (or paste text), then ask about any point and get a step-by-step explanation based on the sheet. Press Ctrl+Enter to send.",
ai_ask_ph: "e.g. Explain this paragraph in simple words, or: what is the difference between ... and ...?",
ai_ask_send: "Ask",
ai_ask_clear: "Clear chat",
ai_no_key_needed: "No API key and no subscription needed. The app tries free providers automatically (Pollinations, then KeylessAI, then Puter); internet required.",
ai_accuracy_warn: "Important: AI can explain things inaccurately, and the questions and answers it produces may be wrong. Check every explanation and question against your document before relying on it for study or exams.", ai_online_note: "This is the only feature that needs internet. The text of the document you pick is sent to the AI provider you choose (free keyless Puter, Google Gemini or Anthropic); your key stays on this device only and is never part of backups.", ai_api_key: "API key", ai_model: "Model", ai_source: "Source", ai_paste_instead: "— or paste text below —", ai_paste_ph: "Paste the text to generate from (optional if you pick a document)", ai_what: "What to create", ai_gen_questions: "Exam questions", ai_gen_cards: "Flashcards", ai_count: "Count", ai_mixed: "Mixed", ai_generate: "Generate", ai_working: "Generating… this can take a minute", ai_reading_pdf: "Reading PDF text…", ai_need_key: "Enter your API key first.", ai_pick_type: "Pick at least one question type.", ai_review_hint: "Review the results and untick anything you do not want before saving.", ai_save_questions: "Save to question bank", ai_save_cards: "Save as flashcards", ai_saved_questions: "Saved {n} questions to the question bank", ai_deck_default: "AI cards", ai_err_network: "Could not connect. This feature needs internet. ({msg})", ai_err_auth: "The API key is invalid or not authorized.", ai_err_rate: "Rate limit reached for now. Try again shortly.", ai_err_nosrc: "Pick a document or paste text.", ai_err_notext: "No readable text in this document (it may be a scanned PDF).", ai_err_parse: "The model did not return valid questions. Try again or lower the count.", ai_err_generic: "Something went wrong: {msg}", 
ai_provider: "Provider", ai_custom_model: "or type another model ID (optional)", ai_get_key: "Get a key at {url}", ai_err_model: "Model name not found or not available to your account. Try another model.",
weak_title: 'Needs review', weak_none: 'No weak spots right now — well done!', weak_due_n: '{n} due cards in weak topics', weak_review_now: 'Review now', weak_remind_btn: 'Remind me', weak_remind_on: 'Reminder on', weak_remind_denied: 'Notifications are blocked in the browser',
xp_title: 'Experience points', xp_today: 'Today', xp_week: 'This week', xp_prev_week: 'Last week', xp_streak: 'Day streak', xp_how: 'Earn points from reviews, exams and finished tasks',
exam_plan: 'Exam plan', exam_add: 'Add exam', exam_title: 'Exam name', exam_date: 'Exam date', exam_today_word: 'Today', exam_soon: 'Soon', exam_days_left: '{n} days left', exam_delete_confirm: 'Delete this exam?', exam_none: 'No upcoming exams',
plan_for: 'Plan for', plan_due_cards: 'Due cards', plan_new_cards: 'New cards', plan_weak_topic: 'Weak topic', plan_weak_task: 'Review a weak topic', plan_review_task: 'Review due cards', plan_minutes: 'minutes', plan_rest: 'Rest', plan_make_tasks: 'Create tasks', plan_tasks_made: '{n} tasks created',

};

};
__d['js/services/utils.js'] = function(exports){'use strict';
Object.defineProperty(exports,'h',{enumerable:true,get:()=>h});
Object.defineProperty(exports,'apexSrcOptions',{enumerable:true,get:()=>apexSrcOptions});
Object.defineProperty(exports,'apexSrcLabel',{enumerable:true,get:()=>apexSrcLabel});
Object.defineProperty(exports,'esc',{enumerable:true,get:()=>esc});
Object.defineProperty(exports,'pad',{enumerable:true,get:()=>pad});
Object.defineProperty(exports,'ymd',{enumerable:true,get:()=>ymd});
Object.defineProperty(exports,'parseYmd',{enumerable:true,get:()=>parseYmd});
Object.defineProperty(exports,'startOfDay',{enumerable:true,get:()=>startOfDay});
Object.defineProperty(exports,'endOfDay',{enumerable:true,get:()=>endOfDay});
Object.defineProperty(exports,'addDays',{enumerable:true,get:()=>addDays});
Object.defineProperty(exports,'startOfWeek',{enumerable:true,get:()=>startOfWeek});
Object.defineProperty(exports,'minutesToHM',{enumerable:true,get:()=>minutesToHM});
Object.defineProperty(exports,'hoursFmt',{enumerable:true,get:()=>hoursFmt});
Object.defineProperty(exports,'hhmm',{enumerable:true,get:()=>hhmm});
Object.defineProperty(exports,'timeToMin',{enumerable:true,get:()=>timeToMin});
Object.defineProperty(exports,'minToTime',{enumerable:true,get:()=>minToTime});
Object.defineProperty(exports,'clamp',{enumerable:true,get:()=>clamp});
Object.defineProperty(exports,'sum',{enumerable:true,get:()=>sum});
Object.defineProperty(exports,'uniq',{enumerable:true,get:()=>uniq});
Object.defineProperty(exports,'shuffle',{enumerable:true,get:()=>shuffle});
Object.defineProperty(exports,'fmtBytes',{enumerable:true,get:()=>fmtBytes});
Object.defineProperty(exports,'debounce',{enumerable:true,get:()=>debounce});
Object.defineProperty(exports,'fmtDate',{enumerable:true,get:()=>fmtDate});
Object.defineProperty(exports,'download',{enumerable:true,get:()=>download});
Object.defineProperty(exports,'readFileAsText',{enumerable:true,get:()=>readFileAsText});
Object.defineProperty(exports,'readFileAsBuffer',{enumerable:true,get:()=>readFileAsBuffer});
Object.defineProperty(exports,'pickFiles',{enumerable:true,get:()=>pickFiles});
Object.defineProperty(exports,'stripHtml',{enumerable:true,get:()=>stripHtml});
Object.defineProperty(exports,'safeFileName',{enumerable:true,get:()=>safeFileName});
Object.defineProperty(exports,'sanitizeHtml',{enumerable:true,get:()=>sanitizeHtml});
// Small DOM + date helpers shared by all features. Pure functions are node-testable.
function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  const gate = (typeof window !== 'undefined' && window.ApexZolaiGate) || null;
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      const lk = String(k).toLowerCase();
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = sanitizeHtml(v); // never raw: rich text goes through allowlist sanitizer
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (/^on/.test(lk) || lk === 'srcdoc' || lk === 'innerhtml' || lk === 'outerhtml') { /* drop inline handlers / srcdoc */ }
      else if (k === 'value') el.value = v;
      else if (k === 'checked' || k === 'selected' || k === 'disabled') el[k] = !!v;
      else if (lk === 'srcset' && typeof v === 'string') {
        const safe = gate ? gate.safeSrcset(v) : '';
        if (safe) el.setAttribute('srcset', safe); else el.setAttribute('data-blocked-link', '1');
      }
      else if (['href', 'src', 'poster', 'cite', 'action', 'formaction', 'background', 'longdesc', 'xlink:href'].includes(lk) && typeof v === 'string') {
        const attr = (lk === 'action' || lk === 'formaction' || lk === 'cite' || lk === 'longdesc' || lk === 'xlink:href') ? 'href' : lk;
        const safe = gate ? gate.safeUrl(v, attr) : '';
        if (safe) el.setAttribute(lk, safe);
        else { if (lk === 'href' || lk === 'src') el.setAttribute(lk, '#blocked'); el.setAttribute('data-blocked-link', '1'); }
      }
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    if (!c.nodeType && typeof c === 'string' && c.trimStart().startsWith('<svg')) {
      // Only inert icon SVG: no script/foreignObject/image/link/handlers/external refs.
      if (/<\s*(script|foreignObject|image|a|iframe|object|embed|use)\b|\son\w+\s*=|(?:xlink:)?href\s*=\s*["'](?!#)/i.test(c)) { el.append(document.createTextNode(c)); continue; }
      const tpl = document.createElement('template'); tpl.innerHTML = sanitizeHtml(c); el.append(tpl.content);
      continue;
    }
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

// v5.205: shared source dropdown (was defined inside assistant.js only,
// so ai-actions/exams died with ReferenceError on every generation menu).
function apexSrcLabel(d) {
  const clean = String(d.name || '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
  return clean + ' (' + String(d.kind || '').toUpperCase() + ')';
}
function apexSrcOptions(docs, selectedId) {
  return [...docs].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''))).map((d) =>
    h('option', { value: d.id, selected: !!selectedId && d.id === selectedId }, apexSrcLabel(d)));
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Dates are handled in local time. "ymd" = YYYY-MM-DD.
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const endOfDay = (d = new Date()) => startOfDay(d) + 86400000 - 1;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const startOfWeek = (d = new Date(), weekStart = 6) => { // default Saturday (Sudan/Arab world); prefs can change
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = (x.getDay() - weekStart + 7) % 7; x.setDate(x.getDate() - diff); return x;
};
const minutesToHM = (m) => { m = Math.round(m); const hh = Math.floor(m / 60), mm = m % 60; return hh ? `${hh}h ${mm}m` : `${mm}m`; };
const hoursFmt = (ms) => (ms / 3600000).toFixed(1);
const hhmm = (s) => s; // stored as "HH:MM" strings
const timeToMin = (s) => { if (!s) return null; const [a, b] = s.split(':').map(Number); return a * 60 + b; };
const minToTime = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sum = (a) => a.reduce((x, y) => x + y, 0);
const uniq = (a) => [...new Set(a)];
const shuffle = (arr, rnd = Math.random) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmtBytes = (n) => n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`;
const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

function fmtDate(d, lang = 'en', opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) {
  // Use Gregorian calendar with Latin digits for predictable layout in both languages.
  const loc = lang === 'ar' ? 'ar-u-nu-latn-ca-gregory' : 'en-US';
  try { return new Intl.DateTimeFormat(loc, opts).format(d); } catch { return d.toDateString(); }
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.append(a); a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 2000);
}

const readFileAsText = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsText(f); });
const readFileAsBuffer = (f) => f.arrayBuffer();

function pickFiles({ accept = '*/*', multiple = false } = {}) {
  return new Promise((resolve) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multiple; i.style.display = 'none';
    i.onchange = () => { resolve([...i.files]); i.remove(); };
    i.oncancel = () => { resolve([]); i.remove(); };
    document.body.append(i); i.click();
  });
}

const stripHtml = (html) => { const tpl = document.createElement('template'); tpl.innerHTML = String(html ?? ''); return tpl.content.textContent || ''; };
const safeFileName = (s) => String(s || 'file').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80);

// Whitelist sanitizer for user rich text (notes, flashcards). Browser only.
const OK_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'BR', 'P', 'DIV', 'SPAN', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'CODE', 'PRE', 'IMG', 'SUB', 'SUP', 'HR', 'SVG', 'PATH', 'CIRCLE', 'RECT', 'LINE', 'POLYLINE', 'POLYGON', 'ELLIPSE', 'TEXT', 'G', 'DEFS', 'LINEARGRADIENT', 'RADIALGRADIENT', 'STOP', 'TITLE', 'DESC']);
function sanitizeHtml(html) {
  const tpl = document.createElement('template'); tpl.innerHTML = String(html ?? '');
  const walk = (node) => {
    for (const el of [...node.childNodes]) {
      if (el.nodeType !== 1) { if (el.nodeType !== 3) el.remove(); continue; } // drop comments etc.; keep text
      walk(el); // sanitise children first, so nothing hides inside an element that gets unwrapped
      if (!OK_TAGS.has(String(el.tagName).toUpperCase())) { el.replaceWith(...el.childNodes); continue; }
      for (const a of [...el.attributes]) {
        const n = a.name.toLowerCase();
        const svgAttr = ['viewbox','xmlns','d','cx','cy','r','x','y','x1','y1','x2','y2','rx','ry','width','height','points','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','opacity','transform','text-anchor','font-size','font-family','offset','stop-color','stop-opacity','id','class','aria-hidden','role'].includes(n) && !/url\s*\(|javascript:|expression\s*\(/i.test(a.value);
        const keep = (el.tagName === 'IMG' && (n === 'src' || n === 'alt') && (n !== 'src' || /^(data:image\/(jpeg|png|webp|gif);base64,|blob:https?:\/\/|assets\/)/i.test(a.value))) || n === 'dir' || n === 'class' || svgAttr;
        if (!keep) el.removeAttribute(a.name);
      }
    }
  };
  walk(tpl.content);
  // Replace any IMG whose src was stripped
  tpl.content.querySelectorAll('img:not([src])').forEach((i) => i.remove());
  return tpl.innerHTML;
}

};
__d['js/services/stats-calc.js'] = function(exports){'use strict';
Object.defineProperty(exports,'ymdOf',{enumerable:true,get:()=>ymdOf});
Object.defineProperty(exports,'totalStudyMs',{enumerable:true,get:()=>totalStudyMs});
Object.defineProperty(exports,'unionMs',{enumerable:true,get:()=>unionMs});
Object.defineProperty(exports,'msByDate',{enumerable:true,get:()=>msByDate});
Object.defineProperty(exports,'lastNDays',{enumerable:true,get:()=>lastNDays});
Object.defineProperty(exports,'dailySeries',{enumerable:true,get:()=>dailySeries});
Object.defineProperty(exports,'weeklySeries',{enumerable:true,get:()=>weeklySeries});
Object.defineProperty(exports,'activeDates',{enumerable:true,get:()=>activeDates});
Object.defineProperty(exports,'streaks',{enumerable:true,get:()=>streaks});
Object.defineProperty(exports,'subjectStudyMs',{enumerable:true,get:()=>subjectStudyMs});
Object.defineProperty(exports,'subjectProgress',{enumerable:true,get:()=>subjectProgress});
Object.defineProperty(exports,'examSeries',{enumerable:true,get:()=>examSeries});
Object.defineProperty(exports,'avg',{enumerable:true,get:()=>avg});
Object.defineProperty(exports,'reviewsByDate',{enumerable:true,get:()=>reviewsByDate});
// Statistics derived ONLY from stored records. Pure functions (node-testable).
// Ledger rule: study time = sum of `sessions` (each completed focus pomodoro writes exactly one session; manual logs write one too).
const pad = (n) => String(n).padStart(2, '0');
const ymdOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const addDaysYmd = (s, n) => { const [y, m, d] = s.split('-').map(Number); return ymdOf(new Date(y, m - 1, d + n).getTime()); };

// Union of time intervals: overlapping sessions (a pomodoro and a reading session at the same time) are counted once.
function unionMs(list) {
  const iv = list.filter((s) => (s.duration || 0) > 0).map((s) => [s.start || 0, (s.end != null ? s.end : (s.start || 0) + s.duration)]).sort((a, b) => a[0] - b[0]);
  let tot = 0, cs = null, ce = null;
  for (const [a, b] of iv) { if (cs === null) { cs = a; ce = b; } else if (a <= ce) { if (b > ce) ce = b; } else { tot += ce - cs; cs = a; ce = b; } }
  if (cs !== null) tot += ce - cs;
  return tot;
}
const totalStudyMs = (sessions) => unionMs(sessions);

function msByDate(sessions) {
  const map = {};
  const groups = {}; for (const s of sessions) { const k = ymdOf(s.start); (groups[k] || (groups[k] = [])).push(s); }
  for (const k in groups) map[k] = unionMs(groups[k]);
  return map;
}

function lastNDays(n, today = ymdOf(Date.now())) {
  const out = []; for (let i = n - 1; i >= 0; i--) out.push(addDaysYmd(today, -i)); return out;
}

function dailySeries(sessions, n, today) {
  const map = msByDate(sessions); return lastNDays(n, today).map((d) => ({ date: d, ms: map[d] || 0 }));
}

function weeklySeries(sessions, weeks = 8, today = ymdOf(Date.now())) {
  const map = msByDate(sessions); const out = [];
  for (let w = weeks - 1; w >= 0; w--) {
    let ms = 0; const end = addDaysYmd(today, -7 * w);
    for (let i = 0; i < 7; i++) ms += map[addDaysYmd(end, -i)] || 0;
    out.push({ end, ms });
  }
  return out;
}

function activeDates(sessions, reviews = [], attempts = []) {
  const set = new Set();
  sessions.forEach((s) => { if ((s.duration || 0) >= 60000) set.add(ymdOf(s.start)); });
  reviews.forEach((r) => set.add(ymdOf(r.ts)));
  attempts.forEach((a) => set.add(ymdOf(a.ts)));
  return set;
}

// Current streak counts today if active, otherwise continues from yesterday (grace until end of today).
function streaks(dates, today = ymdOf(Date.now())) {
  let cur = 0; let d = dates.has(today) ? today : addDaysYmd(today, -1);
  while (dates.has(d)) { cur++; d = addDaysYmd(d, -1); }
  const sorted = [...dates].sort(); let best = 0, run = 0, prev = null;
  for (const x of sorted) { run = prev && addDaysYmd(prev, 1) === x ? run + 1 : 1; best = Math.max(best, run); prev = x; }
  return { current: cur, best };
}

function subjectStudyMs(sessions) {
  const groups = {}; for (const s of sessions) { const k = s.subjectId || '_none'; (groups[k] || (groups[k] = [])).push(s); }
  const map = {}; for (const k in groups) map[k] = unionMs(groups[k]); return map;
}

// Subject progress: mean document progress; falls back to task completion ratio when no documents.
function subjectProgress(subjectId, docs, tasks) {
  const d = docs.filter((x) => x.subjectId === subjectId && x.kind !== 'cover');
  if (d.length) return Math.round(d.reduce((a, x) => a + (x.progress || 0), 0) / d.length);
  const t = tasks.filter((x) => x.subjectId === subjectId); if (!t.length) return 0;
  return Math.round(100 * t.filter((x) => x.done).length / t.length);
}

function examSeries(attempts) {
  return [...attempts].sort((a, b) => a.ts - b.ts).map((a) => ({ ts: a.ts, pct: a.total ? Math.round(100 * a.score / a.total) : 0, examId: a.examId }));
}
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

function reviewsByDate(reviews) { const m = {}; reviews.forEach((r) => { const k = ymdOf(r.ts); m[k] = (m[k] || 0) + 1; }); return m; }

};
__d['js/services/srs.js'] = function(exports){'use strict';
Object.defineProperty(exports,'RATING',{enumerable:true,get:()=>RATING});
Object.defineProperty(exports,'DEFAULT_CFG',{enumerable:true,get:()=>DEFAULT_CFG});
Object.defineProperty(exports,'dayStartAfter',{enumerable:true,get:()=>dayStartAfter});
Object.defineProperty(exports,'newSchedule',{enumerable:true,get:()=>newSchedule});
Object.defineProperty(exports,'answer',{enumerable:true,get:()=>answer});
Object.defineProperty(exports,'isDue',{enumerable:true,get:()=>isDue});
Object.defineProperty(exports,'intervalLabel',{enumerable:true,get:()=>intervalLabel});
Object.defineProperty(exports,'isMature',{enumerable:true,get:()=>isMature});
Object.defineProperty(exports,'buildQueue',{enumerable:true,get:()=>buildQueue});
Object.defineProperty(exports,'deckCounts',{enumerable:true,get:()=>deckCounts});
Object.defineProperty(exports,'retention',{enumerable:true,get:()=>retention});
// Anki-inspired spaced repetition (SM-2 family with learning steps). Pure functions, no DOM.
const RATING = { AGAIN: 1, HARD: 2, GOOD: 3, EASY: 4 };
const DEFAULT_CFG = {
  learningSteps: [1, 10], relearnSteps: [10], graduatingInterval: 1, easyInterval: 4,
  startEase: 2500, minEase: 1300, easyBonus: 1.3, hardFactor: 1.2, intervalModifier: 1.0, maxInterval: 36500, matureDays: 21
};
const MIN = 60000, DAY = 86400000;
const sod = (ms) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const eod = (ms) => sod(ms) + DAY - 1;
const dayStartAfter = (ms, days) => { const d = new Date(sod(ms)); d.setDate(d.getDate() + days); return d.getTime(); };

function newSchedule(now = Date.now(), cfg = DEFAULT_CFG) {
  return { state: 'new', step: 0, due: now, interval: 0, ease: cfg.startEase, reps: 0, lapses: 0 };
}

// Exact time: a card due in N days comes back exactly N x 24h after the answer (not at midnight).
const graduate = (c, ivl, now, cfg) => ({ ...c, state: 'review', step: 0, interval: Math.min(ivl, cfg.maxInterval), due: now + ivl * DAY });

function answer(card, rating, now = Date.now(), cfg = DEFAULT_CFG) {
  const c = { ...card, reps: (card.reps || 0) + 1 };
  const isRelearn = c.state === 'relearning';
  if (c.state === 'new' || c.state === 'learning' || isRelearn) {
    const steps = isRelearn ? cfg.relearnSteps : cfg.learningSteps;
    const step = c.state === 'new' ? 0 : (c.step || 0);
    const inLearn = (s, due) => ({ ...c, state: isRelearn ? 'relearning' : 'learning', step: s, due: now + due * MIN });
    if (rating === RATING.AGAIN) return inLearn(0, steps[0]);
    if (rating === RATING.HARD) {
      const d = (step === 0 && steps.length > 1) ? (steps[0] + steps[1]) / 2 : steps[Math.min(step, steps.length - 1)];
      return inLearn(step, d);
    }
    if (rating === RATING.GOOD) {
      if (step + 1 < steps.length) return inLearn(step + 1, steps[step + 1]);
      return graduate(c, isRelearn ? Math.max(1, c.interval) : cfg.graduatingInterval, now, cfg);
    }
    return graduate(c, isRelearn ? Math.max(1, c.interval) + 1 : cfg.easyInterval, now, cfg); // EASY
  }
  // review card
  const ivl = Math.max(1, c.interval || 1); let ease = c.ease || cfg.startEase;
  const m = cfg.intervalModifier;
  if (rating === RATING.AGAIN) {
    ease = Math.max(cfg.minEase, ease - 200);
    return { ...c, state: 'relearning', step: 0, lapses: (c.lapses || 0) + 1, ease, interval: 1, due: now + cfg.relearnSteps[0] * MIN };
  }
  const hard = Math.max(ivl + 1, Math.round(ivl * cfg.hardFactor * m));
  const good = Math.max(hard + 1, Math.round(ivl * (ease / 1000) * m));
  const easy = Math.max(good + 1, Math.round(ivl * (ease / 1000) * cfg.easyBonus * m));
  if (rating === RATING.HARD) { ease = Math.max(cfg.minEase, ease - 150); return graduate({ ...c, ease }, hard, now, cfg); }
  if (rating === RATING.GOOD) return graduate({ ...c, ease }, good, now, cfg);
  ease += 150; return graduate({ ...c, ease }, easy, now, cfg);
}

function isDue(card, now = Date.now()) {
  if (card.state === 'new') return false;
  if (card.state === 'review') return card.due <= eod(now);
  return card.due <= now; // learning / relearning
}

function intervalLabel(card, rating, now = Date.now(), cfg = DEFAULT_CFG, lang = 'en') {
  const n = answer(card, rating, now, cfg);
  const diff = n.due - now;
  const u = lang === 'ar' ? { m: 'د', h: 'س', d: 'ي', mo: 'ش', y: 'سنة' } : { m: 'm', h: 'h', d: 'd', mo: 'mo', y: 'y' };
  const mins = Math.max(1, Math.round(diff / MIN));
  if (mins < 60) return `${mins}${u.m}`;
  const hrs = diff / (60 * MIN);
  if (hrs < 24) return `${Math.round(hrs)}${u.h}`;
  const days = Math.round(diff / DAY);
  return days < 30 ? `${days}${u.d}` : days < 365 ? `${(days / 30).toFixed(1).replace('.0', '')}${u.mo}` : `${(days / 365).toFixed(1).replace('.0', '')}${u.y}`;
}

const isMature = (c, cfg = DEFAULT_CFG) => c.state === 'review' && c.interval >= cfg.matureDays;

// Build today's study queue for a set of cards.
function buildQueue(cards, now = Date.now(), { newLimit = 20, newDoneToday = 0 } = {}) {
  // Session queue = everything due by the end of today. Whether a card is shown right now is decided by its exact due time (see reviewView).
  const learning = cards.filter((c) => (c.state === 'learning' || c.state === 'relearning') && c.due <= eod(now)).sort((a, b) => a.due - b.due);
  const review = cards.filter((c) => c.state === 'review' && c.due <= eod(now)).sort((a, b) => a.due - b.due);
  const news = cards.filter((c) => c.state === 'new').sort((a, b) => (a.created || 0) - (b.created || 0)).slice(0, Math.max(0, newLimit - newDoneToday));
  return { learning, review, new: news, all: [...learning, ...review, ...news] };
}

function deckCounts(cards, now = Date.now(), opts) {
  const q = buildQueue(cards, now, opts);
  return { new: q.new.length, learning: q.learning.length, due: q.review.length, total: cards.length, mature: cards.filter((c) => isMature(c)).length, young: cards.filter((c) => c.state === 'review' && !isMature(c)).length };
}

// Retention = share of review-state answers that were not "Again".
function retention(reviews) {
  const rv = reviews.filter((r) => r.prevState === 'review');
  if (!rv.length) return null;
  return rv.filter((r) => r.rating > 1).length / rv.length;
}

};
__d['js/services/cloze.js'] = function(exports){'use strict';
Object.defineProperty(exports,'escHtml',{enumerable:true,get:()=>escHtml});
Object.defineProperty(exports,'clozeNumbers',{enumerable:true,get:()=>clozeNumbers});
Object.defineProperty(exports,'renderCloze',{enumerable:true,get:()=>renderCloze});
Object.defineProperty(exports,'expandNote',{enumerable:true,get:()=>expandNote});
Object.defineProperty(exports,'renderCard',{enumerable:true,get:()=>renderCard});
// Cloze deletion parsing/rendering (Anki syntax: {{c1::answer::hint}}) and note -> cards expansion. Pure.
const escHtml = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RE = /\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g;

function clozeNumbers(text) {
  const set = new Set(); let m; const re = new RegExp(RE.source, 'g');
  while ((m = re.exec(text || ''))) set.add(Number(m[1]));
  return [...set].sort((a, b) => a - b);
}

// Returns {question, answer} HTML for the active cloze number. Text is escaped but allows previously sanitized rich HTML if `allowHtml`.
function renderCloze(text, active, allowHtml = false) {
  const clean = (s) => (allowHtml ? s : escHtml(s));
  let q = '', a = '', last = 0, m; const re = new RegExp(RE.source, 'g'); const src = text || '';
  while ((m = re.exec(src))) {
    const pre = clean(src.slice(last, m.index)); q += pre; a += pre;
    const n = Number(m[1]); const ans = clean(m[2]); const hint = m[3] ? clean(m[3]) : '';
    if (n === active) { q += `<span class="cloze-gap">[${hint || '...'}]</span>`; a += `<span class="cloze-gap">${ans}</span>`; }
    else { q += ans; a += ans; }
    last = m.index + m[0].length;
  }
  const tail = clean(src.slice(last)); q += tail; a += tail;
  return { question: q, answer: a };
}

// Expand a note definition into its card templates.
// note: {type: 'basic'|'reversed'|'cloze'|'image', fields:{front,back,extra,cloze}, imageId?}
function expandNote(note) {
  const f = note.fields || {};
  switch (note.type) {
    case 'reversed': return [{ ord: 0 }, { ord: 1 }];
    case 'cloze': { const ns = clozeNumbers(f.cloze || f.front || ''); return (ns.length ? ns : [1]).map((n) => ({ ord: n })); }
    case 'occlusion': { const rs = (f.occlusion && f.occlusion.rects) || []; return (rs.length ? rs : [{}]).map((r, i) => ({ ord: i })); }
    default: return [{ ord: 0 }];
  }
}

// Produce question/answer HTML for a stored card.
function renderCard(card, { allowHtml = true } = {}) {
  const f = card.fields || {}; const c = (s) => (allowHtml ? (s ?? '') : escHtml(s));
  const more = (f.more || []).map((m) => `<div class="muted small mt-s"><b>${escHtml(m.name)}:</b> ${c(m.value)}</div>`).join('');
  const extra = (f.extra ? `<div class="muted small mt-s"><b>لماذا؟</b> ${c(f.extra)}</div>` : '') + more;
  if (card.type === 'occlusion') { const O = (typeof window !== 'undefined' && window.ApexOcclusion) || (typeof globalThis !== 'undefined' && globalThis.ApexOcclusion);
    if (O && O.renderHtml) { const r = O.renderHtml(card, false); const a = O.renderHtml(card, true); return { question: r.question, answer: a.answer + extra }; }
    return { question: c(f.front) || '🖼', answer: c(f.back) + extra }; }
  if (card.type === 'cloze') { const r = renderCloze(f.cloze || f.front || '', card.ord || 1, allowHtml); return { question: r.question, answer: r.answer + extra }; }
  if (card.type === 'reversed' && card.ord === 1) return { question: c(f.back), answer: c(f.front) + extra };
  return { question: c(f.front), answer: c(f.back) + extra };
}

};
__d['js/services/covers.js'] = function(exports){'use strict';
Object.defineProperty(exports,'coverSvg',{enumerable:true,get:()=>coverSvg});
Object.defineProperty(exports,'coverUri',{enumerable:true,get:()=>coverUri});
Object.defineProperty(exports,'PALETTE_COUNT',{enumerable:true,get:()=>PALETTE_COUNT});
Object.defineProperty(exports,'subjectColor',{enumerable:true,get:()=>subjectColor});
// Generates default subject / book covers as local SVG data URIs. No remote images.
const PALETTES = [
  ['#172554', '#7656D6'], ['#243B64', '#22A06B'], ['#7656D6', '#E9A23B'], ['#172554', '#DC5555'],
  ['#243B64', '#7656D6'], ['#0F766E', '#172554'], ['#9333EA', '#172554'], ['#B45309', '#243B64']
];
const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };

function coverSvg(seed = '', kind = 'subject', letter = '') {
  const [a, b] = PALETTES[hash(seed) % PALETTES.length];
  const v = hash(seed + 'v') % 3;
  const ch = (letter || seed.trim()[0] || 'F').toUpperCase().replace(/[<>&"']/g, '');
  const deco = v === 0 ? `<circle cx="300" cy="30" r="90" fill="#fff" opacity=".10"/><circle cx="40" cy="170" r="70" fill="#fff" opacity=".08"/>`
    : v === 1 ? `<path d="M0 140 Q100 90 200 130 T400 100 V200 H0z" fill="#fff" opacity=".10"/>`
    : `<g fill="#fff" opacity=".10"><rect x="250" y="20" width="22" height="70" rx="4"/><rect x="278" y="36" width="22" height="54" rx="4"/><rect x="306" y="10" width="22" height="80" rx="4"/></g>`;
  const book = kind === 'book' ? `<rect x="0" y="0" width="18" height="200" fill="#000" opacity=".18"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="200" fill="url(#g)"/>${deco}${book}<text x="200" y="128" text-anchor="middle" font-family="system-ui,sans-serif" font-size="96" font-weight="800" fill="#fff" opacity=".92">${ch}</text></svg>`;
}
const coverUri = (seed, kind, letter) => `url("data:image/svg+xml,${encodeURIComponent(coverSvg(seed, kind, letter))}")`;
const PALETTE_COUNT = PALETTES.length;
const subjectColor = (seed) => PALETTES[hash(seed || '') % PALETTES.length][1];

};
__d['js/services/academic-core.js'] = function(exports){'use strict';
// APEX Academic Core (batch 1): one event bus + topics + evidence-based mastery. Additive: it only READS existing stores and WRITES the two new ones (topics, evidence).
Object.defineProperty(exports,'emit',{enumerable:true,get:()=>emit});
Object.defineProperty(exports,'on',{enumerable:true,get:()=>on});
Object.defineProperty(exports,'init',{enumerable:true,get:()=>init});
Object.defineProperty(exports,'model',{enumerable:true,get:()=>model});
Object.defineProperty(exports,'briefing',{enumerable:true,get:()=>briefing});
Object.defineProperty(exports,'readiness',{enumerable:true,get:()=>readiness});
Object.defineProperty(exports,'masteryOf',{enumerable:true,get:()=>masteryOf});
Object.defineProperty(exports,'STATES',{enumerable:true,get:()=>STATES});
const db = __r('js/database/db.js');

// ---------- event bus: serialized, de-duplicated by eventId, depth-guarded, handler errors never reach the caller ----------
const handlers = {}; const seen = new Map(); let chain = Promise.resolve();
const on = (type, fn) => { (handlers[type] = handlers[type] || []).push(fn); };
function run(type, payload, depth) {
  if (depth > 3) return Promise.resolve(false);
  const key = payload && payload.eventId ? type + ':' + payload.eventId : null;
  if (key) { if (seen.has(key)) return Promise.resolve(false); seen.set(key, 1); if (seen.size > 3000) seen.delete(seen.keys().next().value); }
  const api = { emit: (t, p) => run(t, p || {}, depth + 1) };
  return (async () => { for (const fn of handlers[type] || []) { try { await fn(payload || {}, api); } catch (e) { console.warn('[core]', type, e && e.message); } } return true; })();
}
function emit(type, payload) { const p = chain.then(() => run(type, payload || {}, 0)); chain = p.catch(() => {}); return p; }

// ---------- topics: deterministic ids, derived from real records (document / deck), never guessed ----------
const slug = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/\s+/g, ' ').trim().slice(0, 80);
const topicId = (subjectId, name) => 't:' + (subjectId || '-') + ':' + slug(name);
const TXT = 'عام';
async function load() {
  const [docs, decks, subjects] = await Promise.all([db.getAll('documents'), db.getAll('decks'), db.getAll('subjects')]);
  return { docs: new Map(docs.map((d) => [d.id, d])), decks: new Map(decks.map((d) => [d.id, d])), subjects: new Map(subjects.map((s) => [s.id, s])) };
}
const READABLE = new Set(['pdf', 'pptx', 'docx', 'txt']);
function ofDoc(d) { return { subjectId: d.subjectId || null, name: d.name || 'document', docId: d.id }; }
function ofCard(c, x) { const d = c.docId && x.docs.get(c.docId); if (d) return ofDoc(d); const k = x.decks.get(c.deckId); return { subjectId: (k && k.subjectId) || null, name: (k && k.name) || TXT }; }
function ofQuestion(q, x) { const d = q.sourceDocId && x.docs.get(q.sourceDocId); if (d) return ofDoc(d); return { subjectId: q.subjectId || null, name: 'أسئلة عامة' }; }
async function ensureTopic(info) {
  const id = topicId(info.subjectId, info.name); const have = await db.get('topics', id);
  if (!have) await db.put('topics', { id, subjectId: info.subjectId, name: info.name, docId: info.docId || null, created: Date.now(), updated: Date.now() });
  return id;
}
async function addEvidence(info, kind, ok, ref, ts) {
  const tid = await ensureTopic(info);
  await db.put('evidence', { id: `ev:${kind}:${ref.type}:${ref.id}:${ts}`, topicId: tid, kind, ok, ts, ref });
  return tid;
}

// ---------- handlers ----------
on('CARD_REVIEWED', async (p, api) => {
  const c = p.card; if (!c) return; const x = await load();
  const tid = await addEvidence(ofCard(c, x), 'recall', Number(p.rating) >= 3, { type: 'card', id: c.id, page: c.page || null }, p.ts || Date.now());
  await api.emit('TOPIC_UPDATED', { topicId: tid });
  if (Number(p.rating) === 1 && tid) { try { const tp = await db.get('topics', tid); const ar = (document.documentElement.lang || 'ar') !== 'en';
    __r('js/components/ui.js').toast((ar ? 'أخطأت في «' : 'Missed in "') + (tp ? tp.name : '') + (ar ? '»' : '"') + (c.page ? (ar ? ' — راجع المصدر ص' : ' — see source p.') + c.page : '') + (ar ? ' · سيعاد جدولتها' : ' · rescheduled')); } catch (e) { /* toast is optional */ } }
});
on('EXAM_COMPLETED', async (p, api) => {
  const snap = new Map((p.snapshot || []).map((q) => [q.id, q]));
  for (const d of p.detail || []) { const q = snap.get(d.qid); if (q) await api.emit('QUESTION_ANSWERED', { question: q, correct: !!d.correct, ts: p.ts, attemptId: p.attemptId, eventId: `${p.attemptId}:${q.id}` }); }
});
on('QUESTION_ANSWERED', async (p, api) => {
  const q = p.question; if (!q) return; const x = await load();
  const tid = await addEvidence(ofQuestion(q, x), 'question', !!p.correct, { type: 'question', id: q.id, page: q.sourcePage || null, attemptId: p.attemptId || null }, p.ts || Date.now());
  await api.emit('TOPIC_UPDATED', { topicId: tid });
});
// Anatomy quiz answers are real retrieval evidence for the topic "تشريح — <section>" (linked to a subject whose name mentions anatomy, if the student has one).
on('ANATOMY_ANSWERED', async (p, api) => {
  if (!p || !p.part) return; const x = await load(); let subjectId = null;
  for (const s of x.subjects.values()) if (/تشريح|anatomy/i.test(s.name || '')) { subjectId = s.id; break; }
  const tid = await addEvidence({ subjectId, name: 'تشريح — ' + (p.section || 'عام') }, 'recall', !!p.correct, { type: 'anatomy', id: p.part }, p.ts || Date.now());
  await api.emit('TOPIC_UPDATED', { topicId: tid });
});
on('DOCUMENT_PAGE_VIEWED', async (p) => {
  const x = await load(); const d = x.docs.get(p.docId); if (!d) return;
  const day = new Date(p.ts || Date.now()).toISOString().slice(0, 10); const id = `ev:read:doc:${p.docId}:${p.page}:${day}`;
  if (await db.get('evidence', id)) return;
  const tid = await ensureTopic(ofDoc(d));
  await db.put('evidence', { id, topicId: tid, kind: 'read', ok: null, ts: p.ts || Date.now(), ref: { type: 'doc', id: p.docId, page: p.page } });
});

let inited = false; const timers = {};
function init() {
  if (inited) return; inited = true;
  // reading only counts after 5 s on a page (page flipping is not studying); the event id makes it idempotent per doc/page/day
  window.addEventListener('apex:nav', (e) => {
    const d = e && e.detail; if (!d || !d.docId || !d.page) return;
    clearTimeout(timers[d.docId]);
    timers[d.docId] = setTimeout(() => emit('DOCUMENT_PAGE_VIEWED', { docId: d.docId, page: d.page, ts: Date.now(), eventId: `${d.docId}:${d.page}:${new Date().toISOString().slice(0, 10)}` }), 5000);
  });
  window.APEX_CORE = exports;
  setTimeout(refreshMeasured, 3000);
}

// ---------- mastery: from retrieval evidence only (reading alone never exceeds "introduced") ----------
const STATES = ['not_studied', 'introduced', 'learning', 'developing', 'proficient', 'mastered', 'needs_revision'];
function masteryOf(evs, now) {
  now = now || Date.now();
  const rec = evs.filter((e) => e.kind !== 'read').sort((a, b) => a.ts - b.ts); const reads = evs.length - rec.length;
  if (!rec.length) return { state: reads ? 'introduced' : 'not_studied', n: 0, reads, acc: null, retention: null, confidence: 'low', predicted: false };
  const last = rec.slice(-10); let ws = 0, s = 0; last.forEach((e, i) => { const w = 1 + i * 0.15; ws += w; s += w * (e.ok ? 1 : 0); });
  const acc = s / ws; const n = rec.length; const days = new Set(rec.map((e) => new Date(e.ts).toDateString())).size;
  let streak = 0; for (let i = n - 1; i >= 0 && rec[i].ok; i--) streak++;
  const half = Math.min(180, Math.pow(2, Math.min(streak, 8))); // estimated half-life in days: a PREDICTION, not a measurement
  const retention = Math.pow(0.5, (now - rec[n - 1].ts) / 86400000 / half);
  let state = n < 3 ? 'learning' : acc >= 0.9 && n >= 10 && days >= 3 ? 'mastered' : acc >= 0.8 && n >= 5 ? 'proficient' : acc >= 0.6 ? 'developing' : 'learning';
  const lastThreeWrong = n >= 3 && rec.slice(-3).every((e) => !e.ok);
  if (lastThreeWrong || (n >= 3 && ['developing', 'proficient', 'mastered'].includes(state) && retention < 0.6)) state = 'needs_revision';
  return { state, n, reads, acc, retention, confidence: n >= 10 ? 'high' : n >= 4 ? 'mid' : 'low', predicted: true, lastTs: rec[n - 1].ts, mistakes: rec.filter((e) => !e.ok).length };
}

// ---------- model: live join of existing records (single source of truth) + evidence ----------
async function model() {
  const [x, cards, questions, notes, evidence, topics] = await Promise.all([load(), db.getAll('cards'), db.getAll('questions'), db.getAll('notes'), db.getAll('evidence'), db.getAll('topics')]);
  const map = new Map(); const get = (info) => { const id = topicId(info.subjectId, info.name); let t = map.get(id); if (!t) { t = { id, subjectId: info.subjectId, name: info.name, docId: info.docId || null, cards: 0, questions: 0, notes: 0, docs: new Set(), evidence: [] }; map.set(id, t); } if (info.docId) { t.docId = t.docId || info.docId; t.docs.add(info.docId); } return t; };
  for (const d of x.docs.values()) if (READABLE.has(d.kind)) get(ofDoc(d));
  for (const c of cards) get(ofCard(c, x)).cards++;
  for (const q of questions) get(ofQuestion(q, x)).questions++;
  for (const n of notes) { const d = n.documentId && x.docs.get(n.documentId); if (d) get(ofDoc(d)).notes++; }
  for (const t of topics) if (!map.has(t.id)) get({ subjectId: t.subjectId, name: t.name, docId: t.docId });
  for (const e of evidence) { const t = map.get(e.topicId); if (t) t.evidence.push(e); }
  const now = Date.now(); const list = [...map.values()].map((t) => ({ ...t, docs: [...t.docs], subjectName: (x.subjects.get(t.subjectId) || {}).name || null, mastery: masteryOf(t.evidence, now) }));
  return { topics: list, subjects: [...x.subjects.values()] };
}
async function briefing() {
  const [cards, tasks, m] = await Promise.all([db.getAll('cards'), db.getAll('tasks'), model()]); const now = Date.now(); const dn = new Date(); const today = `${dn.getFullYear()}-${String(dn.getMonth() + 1).padStart(2, '0')}-${String(dn.getDate()).padStart(2, '0')}`;
  const needs = m.topics.filter((t) => t.mastery.state === 'needs_revision' || (t.mastery.n >= 3 && t.mastery.acc < 0.6)).sort((a, b) => (a.mastery.retention || 0) - (b.mastery.retention || 0)).slice(0, 5);
  return { dueCards: cards.filter((c) => !c.suspended && c.state !== 'new' && c.due <= now).length, overdueTasks: tasks.filter((t) => !t.done && t.date < today).length, focus: needs };
}

// Exam readiness: an ESTIMATE from retrieval evidence only. Topics with no retrieval evidence count as 0 (coverage matters). Reports a range, never a guarantee.
async function readiness(subjectId) {
  const m = await model(); let ts = m.topics.filter((t) => !subjectId || t.subjectId === subjectId);
  const N = ts.reduce((a, t) => a + (t.mastery.n || 0), 0);
  if (!ts.length || N < 10) return { score: null, reason: 'insufficient', evidenceN: N, topics: ts.length };
  const per = ts.map((t) => (t.mastery.n ? Math.max(0, Math.min(1, (t.mastery.acc || 0) * (t.mastery.retention == null ? 1 : t.mastery.retention))) : 0));
  const p = per.reduce((a, b) => a + b, 0) / per.length; const covered = ts.filter((t) => t.mastery.n >= 3).length / ts.length;
  const margin = Math.min(0.5, 1.96 * Math.sqrt(Math.max(0.01, p * (1 - p)) / Math.max(1, N)) + 0.15 * (1 - covered));
  return { score: Math.round(p * 100), lo: Math.max(0, Math.round((p - margin) * 100)), hi: Math.min(100, Math.round((p + margin) * 100)), coverage: Math.round(covered * 100), evidenceN: N, topics: ts.length };
}

// Measured (not self-reported) weak topics, exposed read-only for the AI Doctor prompt. Only names + recall accuracy; the user can switch it off (localStorage apex_ai_ctx = '0').
let rmT = 0;
async function refreshMeasured() { try { const b = await briefing(); window.APEX_MEASURED_WEAK = b.focus.map((f) => f.name + ' (recall accuracy ' + Math.round((f.mastery.acc || 0) * 100) + '% over ' + f.mastery.n + ' items)'); } catch (e) { /* optional */ } }
on('TOPIC_UPDATED', async () => { clearTimeout(rmT); rmT = setTimeout(refreshMeasured, 1500); });
};

__d['js/services/background.js'] = function(exports){'use strict';
Object.defineProperty(exports,'recordingSession',{enumerable:true,get:()=>recordingSession});
Object.defineProperty(exports,'playbackSession',{enumerable:true,get:()=>playbackSession});
Object.defineProperty(exports,'refresh',{enumerable:true,get:()=>refresh});
// Keeps recording and listening alive when the app is minimised or the screen is locked (v4.70).
// A web app cannot run after Android/iOS fully kills it; what it can do is (1) hold a silent media session so Chrome keeps the page alive,
// (2) show lock-screen / notification controls through the Media Session API.
const { getLang } = __r('js/services/i18n.js');
const L = (a, e) => (getLang() === 'ar' ? a : e);
const ms = () => ('mediaSession' in navigator ? navigator.mediaSession : null);
const setH = (name, fn) => { try { const s = ms(); if (s) s.setActionHandler(name, fn); } catch (e) { /* action not supported on this browser */ } };
const ART = [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }];
const setMeta = (title, artist) => { try { const s = ms(); if (s && window.MediaMetadata) s.metadata = new MediaMetadata({ title: title || 'APEX 27', artist: artist || 'APEX 27', album: 'APEX 27', artwork: ART }); } catch (e) { /* ignore */ } };
const setState = (st) => { try { const s = ms(); if (s) s.playbackState = st; } catch (e) { /* ignore */ } };

let silentUrlCache = null, silent = null, holds = 0;
function silentUrl() {
  if (silentUrlCache) return silentUrlCache;
  const rate = 8000, n = rate * 6; const buf = new ArrayBuffer(44 + n); const dv = new DataView(buf);
  const w = (o, str) => { for (let i = 0; i < str.length; i++) dv.setUint8(o + i, str.charCodeAt(i)); };
  w(0, 'RIFF'); dv.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true); dv.setUint32(28, rate, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true); w(36, 'data'); dv.setUint32(40, n, true);
  new Uint8Array(buf, 44).fill(128);
  silentUrlCache = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })); return silentUrlCache;
}
function hold() {
  holds++;
  try {
    if (!silent) { silent = new Audio(); silent.src = silentUrl(); silent.loop = true; silent.volume = 0.02; }
    const p = silent.play(); if (p && p.catch) p.catch(() => {});
  } catch (e) { /* optional */ }
  let done = false;
  return () => { if (done) return; done = true; holds = Math.max(0, holds - 1); if (!holds && silent) { try { silent.pause(); } catch (e) { /* ignore */ } } };
}
function refresh() { try { if (holds && silent && silent.paused) { const p = silent.play(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* ignore */ } }

// Recording: silent session + notification controls (pause / resume / stop / add mark).
function recordingSession({ title, onPause, onResume, onStop, onMark } = {}) {
  const release = hold(); let ended = false;
  setMeta(L('جارٍ تسجيل المحاضرة', 'Recording lecture'), title || 'APEX 27'); setState('playing');
  setH('pause', () => { if (onPause) onPause(); });
  setH('play', () => { if (onResume) onResume(); });
  setH('stop', () => { if (onStop) onStop(); });
  setH('nexttrack', onMark ? () => onMark() : null);
  return {
    setPaused(p) { if (ended) return; setState(p ? 'paused' : 'playing'); setMeta(p ? L('التسجيل متوقف مؤقتاً', 'Recording paused') : L('جارٍ تسجيل المحاضرة', 'Recording lecture'), title || 'APEX 27'); },
    refresh() { if (!ended) refresh(); },
    end() { if (ended) return; ended = true; release(); ['pause', 'play', 'stop', 'nexttrack'].forEach((n) => setH(n, null)); try { const s = ms(); if (s) { s.metadata = null; s.playbackState = 'none'; } } catch (e) { /* ignore */ } },
  };
}

// Listening: lock-screen controls for an <audio>/<video> element (play, pause, ±10 s, seek). follow() lets a second element take over (video -> audio-only in the background).
function playbackSession(el, { title = '', artist = 'APEX 27' } = {}) {
  const s = ms(); let active = el, own = false, tickAt = 0; const els = new Set();
  const pos = () => { try { if (s && s.setPositionState && isFinite(active.duration) && active.duration > 0) s.setPositionState({ duration: active.duration, playbackRate: active.playbackRate || 1, position: Math.min(Math.max(active.currentTime || 0, 0), active.duration) }); } catch (e) { /* ignore */ } };
  const claim = () => {
    own = true; setMeta(title, artist);
    setH('play', () => { const p = active.play(); if (p && p.catch) p.catch(() => {}); });
    setH('pause', () => active.pause()); setH('stop', () => active.pause());
    setH('seekbackward', (d) => { active.currentTime = Math.max(0, (active.currentTime || 0) - ((d && d.seekOffset) || 10)); pos(); });
    setH('seekforward', (d) => { active.currentTime = Math.min(active.duration || 1e9, (active.currentTime || 0) + ((d && d.seekOffset) || 10)); pos(); });
    setH('seekto', (d) => { if (d && d.seekTime != null) active.currentTime = d.seekTime; pos(); });
  };
  const onPlay = (e) => { active = e.target; claim(); setState('playing'); pos(); };
  const onPause = (e) => { if (e.target === active) setState('paused'); };
  const onTime = () => { const n = Date.now(); if (n - tickAt > 1000) { tickAt = n; pos(); } };
  const follow = (x) => { if (!x || els.has(x)) return; els.add(x); x.addEventListener('play', onPlay); x.addEventListener('pause', onPause); x.addEventListener('timeupdate', onTime); x.addEventListener('ratechange', pos); };
  const unfollow = (x) => { els.delete(x); x.removeEventListener('play', onPlay); x.removeEventListener('pause', onPause); x.removeEventListener('timeupdate', onTime); x.removeEventListener('ratechange', pos); };
  follow(el);
  return {
    follow, unfollow,
    end() { [...els].forEach(unfollow); if (own) { ['play', 'pause', 'stop', 'seekbackward', 'seekforward', 'seekto'].forEach((n) => setH(n, null)); try { if (s) { s.metadata = null; s.playbackState = 'none'; } } catch (e) { /* ignore */ } } },
  };
}

};
__d['js/services/repo.js'] = function(exports){'use strict';
Object.defineProperty(exports,'listSubjects',{enumerable:true,get:()=>listSubjects});
Object.defineProperty(exports,'listSemesters',{enumerable:true,get:()=>listSemesters});
Object.defineProperty(exports,'saveBlob',{enumerable:true,get:()=>saveBlob});
Object.defineProperty(exports,'getBlob',{enumerable:true,get:()=>getBlob});
Object.defineProperty(exports,'blobUrl',{enumerable:true,get:()=>blobUrl});
Object.defineProperty(exports,'addSemester',{enumerable:true,get:()=>addSemester});
Object.defineProperty(exports,'addSubject',{enumerable:true,get:()=>addSubject});
Object.defineProperty(exports,'folderPath',{enumerable:true,get:()=>folderPath});
Object.defineProperty(exports,'descendantFolderIds',{enumerable:true,get:()=>descendantFolderIds});
Object.defineProperty(exports,'addDocumentFromFile',{enumerable:true,get:()=>addDocumentFromFile});
Object.defineProperty(exports,'deleteDocument',{enumerable:true,get:()=>deleteDocument});
Object.defineProperty(exports,'deleteFolder',{enumerable:true,get:()=>deleteFolder});
Object.defineProperty(exports,'deleteSubject',{enumerable:true,get:()=>deleteSubject});
Object.defineProperty(exports,'subjectCounts',{enumerable:true,get:()=>subjectCounts});
Object.defineProperty(exports,'moveDocument',{enumerable:true,get:()=>moveDocument});
Object.defineProperty(exports,'moveFolder',{enumerable:true,get:()=>moveFolder});
Object.defineProperty(exports,'touchDoc',{enumerable:true,get:()=>touchDoc});
Object.defineProperty(exports,'touchSubject',{enumerable:true,get:()=>touchSubject});
Object.defineProperty(exports,'setDocProgress',{enumerable:true,get:()=>setDocProgress});
// Shared data operations for subjects / folders / documents with safe, explicit cascades.
const db = __r('js/database/db.js');
const { kindFromFile, parseDocx, parsePptx } = __r('js/services/docparse.js');
const { readFileAsText } = __r('js/services/utils.js');

const listSubjects = async () => (await db.getAll('subjects')).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
const listSemesters = async () => (await db.getAll('semesters')).sort((a, b) => (a.order || 0) - (b.order || 0));

async function saveBlob(blob, opts) { const rec = await db.put('blobs', { id: db.uid('blob'), blob, size: blob.size, type: blob.type, ...(opts?.private ? { private: true } : {}) }, { validate: false }); return rec.id; }
async function getBlob(id) { if (!id) return null; const r = await db.get('blobs', id); return r ? r.blob : null; }
async function blobUrl(id) { const b = await getBlob(id); return b ? URL.createObjectURL(b) : null; }

async function addSemester(name) { const all = await db.getAll('semesters'); return db.create('semesters', { name, order: all.length }, 'sem'); }
async function addSubject({ name, semesterId = null, coverFile = null }) {
  let coverBlobId = null; if (coverFile) coverBlobId = await saveBlob(coverFile);
  return db.create('subjects', { name, semesterId, coverBlobId, lastOpened: 0 }, 'sub');
}

async function folderPath(folderId) {
  const out = []; let id = folderId;
  while (id) { const f = await db.get('folders', id); if (!f) break; out.unshift(f); id = f.parentId; }
  return out;
}

async function descendantFolderIds(folderId) {
  const all = await db.getAll('folders'); const ids = new Set([folderId]); let grew = true;
  while (grew) { grew = false; for (const f of all) if (f.parentId && ids.has(f.parentId) && !ids.has(f.id)) { ids.add(f.id); grew = true; } }
  return ids;
}

async function addDocumentFromFile(file, { subjectId, folderId = null, origin = null, generatedBy = null, sourceId = null }) {
  let kind = kindFromFile(file.name, file.type);
  // The extension can lie (a PowerPoint file saved as .ppt, or a file without extension): look inside the ZIP package.
  const LARGE_FILE_BYTES = 25 * 1024 * 1024;
  const isLarge = file.size > LARGE_FILE_BYTES;
  if (kind === 'other' || /\.(ppt|doc|pps|ppsx|potx)$/i.test(file.name)) {
    // v5.150: never load a huge file whole just to sniff its type; head slice only.
    const bytes = new Uint8Array(await file.slice(0, isLarge ? 65536 : file.size).arrayBuffer());
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
      const txt = new TextDecoder('latin1').decode(bytes);
      if (txt.includes('ppt/presentation.xml')) kind = 'pptx';
      else if (txt.includes('word/document.xml')) kind = 'docx';
    }
  }
  let textCache = ''; let textStatus = 'ok'; let textChars = 0;
  try {
    if (isLarge && kind !== 'txt') { textStatus = 'deferred-large'; } // extract pages on demand in the reader; do not load 100MB into memory at import
    else if (kind === 'txt') { const raw = await readFileAsText(isLarge ? file.slice(0, 1200000) : file); textChars = raw.length; textCache = raw.slice(0, 400000); if (isLarge || raw.length > 400000) textStatus = 'truncated'; }
    else if (kind === 'docx') { const raw = (await parseDocx(await file.arrayBuffer())).text; textChars = raw.length; textCache = raw.slice(0, 400000); if (raw.length > 400000) textStatus = 'truncated'; }
    else if (kind === 'pptx') { const raw = (await parsePptx(await file.arrayBuffer())).text; textChars = raw.length; textCache = raw.slice(0, 400000); if (raw.length > 400000) textStatus = 'truncated'; }
  } catch (e) { textStatus = 'failed'; console.warn('text extraction failed for', file.name, e); }
  const blobId = await saveBlob(file);
  return db.create('documents', {
    name: file.name.replace(/\.[^.]+$/, '') || file.name, fileName: file.name, kind, mime: file.type || '', size: file.size,
    subjectId: subjectId || null, folderId: folderId || null, blobId, favorite: 0, lastOpened: 0, progress: 0, textCache, textStatus, textChars,
    ...(origin ? { origin, generatedBy: generatedBy || null, sourceId: sourceId || null } : {})
  }, 'doc');
}

async function deleteDocument(id) {
  const d = await db.get('documents', id); if (!d) return;
  if (d.blobId) await db.remove('blobs', d.blobId);
  if (d.coverBlobId) await db.remove('blobs', d.coverBlobId);
  for (const t of await db.byIndex('tasks', 'documentId', id)) await db.put('tasks', { ...t, documentId: null, documentName: d.name });
  for (const n of await db.byIndex('notes', 'documentId', id)) await db.put('notes', { ...n, documentId: null });
  await db.remove('documents', id);
}

async function deleteFolder(id) {
  const ids = await descendantFolderIds(id); const docs = (await db.getAll('documents')).filter((d) => ids.has(d.folderId));
  for (const d of docs) await deleteDocument(d.id);
  await db.removeMany('folders', [...ids]);
}

async function deleteSubject(id) {
  const docs = await db.byIndex('documents', 'subjectId', id); for (const d of docs) await deleteDocument(d.id);
  await db.removeMany('folders', (await db.byIndex('folders', 'subjectId', id)).map((f) => f.id));
  // Records with history value are kept but detached from the deleted subject.
  for (const store of ['tasks', 'sessions', 'pomodoros', 'notes', 'questions', 'exams']) {
    for (const r of await db.byIndex(store, 'subjectId', id)) await db.put(store, { ...r, subjectId: null }, { validate: false });
  }
  const s = await db.get('subjects', id); if (s?.coverBlobId) await db.remove('blobs', s.coverBlobId);
  await db.remove('subjects', id);
}

async function subjectCounts(id) {
  const [docs, folders, tasks, notes] = await Promise.all(['documents', 'folders', 'tasks', 'notes'].map((s) => db.byIndex(s, 'subjectId', id)));
  return { docs: docs.length, folders: folders.length, tasks: tasks.length, notes: notes.length };
}

async function moveDocument(id, { subjectId, folderId }) { return db.update('documents', id, { subjectId, folderId: folderId || null }); }
async function moveFolder(id, { subjectId, parentId }) {
  if (parentId) { const ids = await descendantFolderIds(id); if (ids.has(parentId)) throw new Error('Cannot move a folder into itself'); }
  const ids = await descendantFolderIds(id);
  await db.update('folders', id, { subjectId, parentId: parentId || null });
  if (subjectId) {
    for (const fid of ids) if (fid !== id) await db.update('folders', fid, { subjectId });
    for (const d of (await db.getAll('documents')).filter((d) => ids.has(d.folderId))) await db.update('documents', d.id, { subjectId });
  }
}

async function touchDoc(id) {
  const d = await db.get('documents', id); if (!d) return;
  if (Date.now() - (d.lastOpened || 0) > 60000) await db.put('documents', { ...d, lastOpened: Date.now() }, { silent: true });
  if (d.subjectId) { const s = await db.get('subjects', d.subjectId); if (s && Date.now() - (s.lastOpened || 0) > 60000) await db.put('subjects', { ...s, lastOpened: Date.now() }, { silent: true }); }
}
async function touchSubject(id) { const s = await db.get('subjects', id); if (s) await db.put('subjects', { ...s, lastOpened: Date.now() }); }

async function setDocProgress(id, pct) { const v = Math.max(0, Math.min(100, Math.round(pct))); const d = await db.get('documents', id); if (d && d.progress !== v) await db.put('documents', { ...d, progress: v }, { silent: true }); } // v5.390: reading progress must not bump library order

};
__d['js/services/planner-logic.js'] = function(exports){'use strict';
Object.defineProperty(exports,'REPEATS',{enumerable:true,get:()=>REPEATS});
Object.defineProperty(exports,'occursOn',{enumerable:true,get:()=>occursOn});
Object.defineProperty(exports,'tasksOnDate',{enumerable:true,get:()=>tasksOnDate});
Object.defineProperty(exports,'toggleDone',{enumerable:true,get:()=>toggleDone});
Object.defineProperty(exports,'monthGrid',{enumerable:true,get:()=>monthGrid});
Object.defineProperty(exports,'durationFrom',{enumerable:true,get:()=>durationFrom});
Object.defineProperty(exports,'endFrom',{enumerable:true,get:()=>endFrom});
Object.defineProperty(exports,'isOverdue',{enumerable:true,get:()=>isOverdue});
// Task recurrence + helpers. Pure.
const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const REPEATS = ['none', 'daily', 'weekly', 'monthly'];

// Does recurring task `t` occur on date string `date`?
function occursOn(t, date) {
  if (t.date === date) return true;
  if (!t.repeat || t.repeat === 'none') return false;
  if (date < t.date) return false;
  if (t.repeatUntil && date > t.repeatUntil) return false;
  const a = parse(t.date), b = parse(date);
  if (t.repeat === 'daily') return true;
  if (t.repeat === 'weekly') return Math.round((b - a) / 86400000) % 7 === 0;
  if (t.repeat === 'monthly') return a.getDate() === b.getDate();
  return false;
}

function tasksOnDate(tasks, date) {
  return tasks.filter((t) => occursOn(t, date)).map((t) => ({
    ...t, occDate: date,
    done: t.repeat && t.repeat !== 'none' ? (t.doneDates || []).includes(date) : !!t.done
  })).sort((a, b) => (a.start || '99:99').localeCompare(b.start || '99:99'));
}

function toggleDone(t, date) {
  if (t.repeat && t.repeat !== 'none') {
    const s = new Set(t.doneDates || []); s.has(date) ? s.delete(date) : s.add(date);
    return { ...t, doneDates: [...s] };
  }
  return { ...t, done: !t.done, completedAt: !t.done ? Date.now() : null };
}

function monthGrid(year, month, weekStart = 6) {
  const first = new Date(year, month, 1); const lead = (first.getDay() - weekStart + 7) % 7;
  const start = new Date(year, month, 1 - lead); const cells = [];
  for (let i = 0; i < 42; i++) { const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i); cells.push({ date: fmt(d), day: d.getDate(), inMonth: d.getMonth() === month }); }
  return cells;
}

function durationFrom(start, end) {
  if (!start || !end) return null; const [a, b] = start.split(':').map(Number), [c, d] = end.split(':').map(Number);
  const m = (c * 60 + d) - (a * 60 + b); return m > 0 ? m : null;
}
function endFrom(start, minutes) {
  if (!start || !minutes) return ''; const [a, b] = start.split(':').map(Number); const t = a * 60 + b + Number(minutes);
  return `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`;
}
const isOverdue = (t, today) => !t.done && !(t.repeat && t.repeat !== 'none') && (t.deadline || t.date) < today;

};
__d['js/services/exam-logic.js'] = function(exports){'use strict';
// STAGING replacement for js/services/exam-logic.js in apex-bundle.js (v5.254 L14116-14168).
// Exams team, PART 7. Fixes: G1 (null MCQ scored correct), G2 (tf junk=0 scored
// correct), G3/G3b/G4 (norm divergence vs apex-quality: Arabic-Indic digits,
// hamza seats, definite article), plus session persistence helpers for R1/R2
// (resume after close, deadline timer, double-submit guard) and documented()
// for R4 (source-or-documentation gate). Pure; no DOM, no storage access here —
// takeExam owns localStorage and passes plain data.
Object.defineProperty(exports,'QTYPES',{enumerable:true,get:()=>QTYPES});
Object.defineProperty(exports,'DIFFS',{enumerable:true,get:()=>DIFFS});
Object.defineProperty(exports,'norm',{enumerable:true,get:()=>norm});
Object.defineProperty(exports,'answerMatch',{enumerable:true,get:()=>answerMatch});
Object.defineProperty(exports,'blanksOf',{enumerable:true,get:()=>blanksOf});
Object.defineProperty(exports,'blankPrompt',{enumerable:true,get:()=>blankPrompt});
Object.defineProperty(exports,'grade',{enumerable:true,get:()=>grade});
Object.defineProperty(exports,'pickQuestions',{enumerable:true,get:()=>pickQuestions});
Object.defineProperty(exports,'scoreAttempt',{enumerable:true,get:()=>scoreAttempt});
Object.defineProperty(exports,'documented',{enumerable:true,get:()=>documented});
Object.defineProperty(exports,'createSession',{enumerable:true,get:()=>createSession});
Object.defineProperty(exports,'serializeSession',{enumerable:true,get:()=>serializeSession});
Object.defineProperty(exports,'restoreSession',{enumerable:true,get:()=>restoreSession});
Object.defineProperty(exports,'sessionLeftMs',{enumerable:true,get:()=>sessionLeftMs});
Object.defineProperty(exports,'beginSubmit',{enumerable:true,get:()=>beginSubmit});
Object.defineProperty(exports,'cancelSubmit',{enumerable:true,get:()=>cancelSubmit});
Object.defineProperty(exports,'completeSubmit',{enumerable:true,get:()=>completeSubmit});
// Exam grading + selection. Pure.
const QTYPES = ['mcq', 'tf', 'short', 'blank'];
const DIFFS = ['easy', 'medium', 'hard'];

// Normalize free text for forgiving comparison. Aligned with apex-quality
// normText/answerNorm (v5.255): case, Arabic diacritics, alef/ya/ta-marbuta,
// hamza seats, Arabic-Indic/Persian digits + Arabic decimal separator,
// decimal-point protection, definite-article folding (القلب ~ قلب).
function norm(s) {
  let out = String(s ?? '').normalize('NFKC').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/\u066B/g, '.').replace(/(\d)\u066C(?=\d)/g, '$1').replace(/\u066A/g, '%')
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d)\.(?=\d)/g, '$1\u0001')
    .replace(/[.,;:!?؟،؛"'()\[\]{}]/g, ' ').replace(/\u0001/g, '.')
    .replace(/\s+/g, ' ').trim();
  // Definite-article folding per token (length-guarded; الله/الذي stay).
  const KEEP = { 'الله': 1, 'الذي': 1, 'التي': 1, 'الان': 1, 'اللذان': 1, 'اللتان': 1, 'الذين': 1 };
  out = out.split(' ').map((t) => {
    if (KEEP[t]) return t;
    if (t.startsWith('وال') && t.length >= 6) return t.slice(3);
    if (t.startsWith('ال') && t.length >= 5) return t.slice(2);
    return t;
  }).join(' ');
  return out;
}

// Hamza-seat variants (مسؤول/مسئول) match via a seat-unified form (ؤ/ئ -> ء);
// مؤمن/مومن still matches via the primary form. Mirrors apex-quality.
function answerVariants(v) {
  const raw = String(v ?? '');
  const a = norm(raw);
  const b = norm(raw.replace(/ؤ/g, 'ء').replace(/ئ/g, 'ء'));
  return a === b ? [a] : [a, b];
}
function answerMatch(given, accepted) {
  const gv = answerVariants(given);
  if (!gv[0] && !gv[1]) return false;
  return (accepted || []).some((acc) => {
    const av = answerVariants(acc);
    return gv.some((g) => g && av.includes(g));
  });
}

// Blank syntax in question text: "The [[heart]] pumps [[blood]]" -> answers ["heart","blood"] (alternatives: [[a|b]])
function blanksOf(text) { const out = []; const re = /\[\[([\s\S]*?)\]\]/g; let m; while ((m = re.exec(text || ''))) out.push(m[1].split('|').map((x) => x.trim())); return out; }
const blankPrompt = (text) => String(text || '').replace(/\[\[[\s\S]*?\]\]/g, '_____');

// Only a real true/false counts, on either side (mirrors apex-quality tfValue).
function tfValue(v) {
  if (v === true || v === false) return v;
  if (typeof v === 'string') {
    const t = norm(v);
    if (['true', 'صح', 'صحيح', 'صواب', 'نعم', 'yes'].includes(t)) return true;
    if (['false', 'خطا', 'خاطي', 'غلط', 'لا', 'no'].includes(t)) return false;
  }
  return null;
}

// Returns { correct:boolean|null, points, max } ; for multiple blanks gives partial credit.
function grade(q, answer) {
  if (q.type === 'mcq') {
    // v5.255: Number(null)===0 made an unanswered MCQ score correct when
    // correct===0. Only an integer index inside the options range counts.
    const nOpts = Array.isArray(q.options) ? q.options.length : 0;
    const given = typeof answer === 'number' && Number.isInteger(answer) ? answer
      : typeof answer === 'string' && /^-?\d+$/.test(answer.trim()) ? parseInt(answer, 10) : null;
    const want = typeof q.correct === 'number' && Number.isInteger(q.correct) ? q.correct : null;
    const ok = given != null && want != null && given === want && want >= 0 && (nOpts === 0 || want < nOpts) && given >= 0 && (nOpts === 0 || given < nOpts);
    return { correct: ok, points: ok ? 1 : 0, max: 1 };
  }
  if (q.type === 'tf') {
    // v5.255: junk answers (0, 'banana') previously counted as "false".
    const want = tfValue(q.correct != null ? q.correct : q.answer);
    const got = tfValue(answer);
    const ok = want != null && got != null && got === want;
    return { correct: ok, points: ok ? 1 : 0, max: 1 };
  }
  if (q.type === 'short') {
    const accepted = (q.answers || [q.answer]).filter(Boolean);
    const ok = answerMatch(answer, accepted);
    return { correct: ok, points: ok ? 1 : 0, max: 1 };
  }
  if (q.type === 'blank') {
    const bl = blanksOf(q.text); const given = Array.isArray(answer) ? answer : [answer];
    let pts = 0; bl.forEach((alts, i) => { if (answerMatch(given[i], alts)) pts++; });
    return { correct: bl.length > 0 && pts === bl.length, points: bl.length ? pts / bl.length : 0, max: 1 };
  }
  return { correct: null, points: 0, max: 1 };
}

function pickQuestions(bank, { count, difficulty, subjectId, rnd = Math.random } = {}) {
  let pool = bank.filter((q) => (!subjectId || q.subjectId === subjectId) && (!difficulty || difficulty === 'any' || q.difficulty === difficulty));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return count ? pool.slice(0, count) : pool;
}

function scoreAttempt(questions, answers) {
  let score = 0; const detail = questions.map((q) => { const g = grade(q, answers[q.id]); score += g.points; return { qid: q.id, answer: answers[q.id] ?? null, ...g }; });
  return { score: Math.round(score * 100) / 100, total: questions.length, detail };
}

// PART 7 acceptance: a question enters an exam only with a source or
// documentation (explanation, source document, or explicit source field).
function documented(q) {
  if (!q) return false;
  if (String(q.explanation || '').trim()) return true;
  if (q.sourceDocId) return true;
  if (q.source && (q.source.lesson || q.source.pages || q.source.docId)) return true;
  if (String(q.explainAr || '').trim() || String(q.explainEn || '').trim()) return true;
  return false;
}

// ---- In-progress exam session (resume after close; deadline-based timer) ----
// State is plain JSON. takeExam persists serializeSession() output on every
// answer/flag/navigation change and restores it on entry. The deadline is an
// absolute timestamp, so time spent with the app closed still counts, and a
// session restored after its deadline is reported expired (caller auto-submits
// the saved answers instead of discarding them).
function createSession({ examId, qs, minutes, now }) {
  const startedAt = now;
  return {
    v: 1, examId,
    qids: qs.map((q) => q.id),
    orders: qs.map((q) => (Array.isArray(q._order) ? q._order.slice() : null)),
    answers: {}, flags: [], idx: 0,
    startedAt, endAt: minutes > 0 ? startedAt + minutes * 60000 : null,
    submitting: false, done: false,
  };
}
function serializeSession(s) { return JSON.stringify(s); }
function restoreSession(json, now) {
  let s = null;
  try { s = JSON.parse(json); } catch (e) { return { state: null, expired: false }; }
  if (!s || s.v !== 1 || !Array.isArray(s.qids) || s.done) return { state: null, expired: false };
  s.submitting = false; // a submit interrupted by close must be retryable
  return { state: s, expired: s.endAt != null && now >= s.endAt };
}
function sessionLeftMs(s, now) { return s && s.endAt != null ? Math.max(0, s.endAt - now) : null; }
// Double-submit guard: beginSubmit succeeds exactly once until cancelled;
// completeSubmit seals the session so no second attempt can be created.
function beginSubmit(s) { if (!s || s.done || s.submitting) return false; s.submitting = true; return true; }
function cancelSubmit(s) { if (s && !s.done) s.submitting = false; }
function completeSubmit(s) { if (s) { s.done = true; s.submitting = false; } }
};
__d['js/features/today/today.js'] = function(exports){'use strict';
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
// Study hub: ONE entry in the menu with four tabs (Today / Plan / Exams / Ask my lecture) instead of scattered screens. Also the target of the app-icon shortcuts.
const core = __r('js/services/academic-core.js');
const agent = __r('js/services/agent.js');
const db = __r('js/database/db.js');
const { h, ymd } = __r('js/services/utils.js');
const { getLang } = __r('js/services/i18n.js');
const { pageHead, toast } = __r('js/components/ui.js');
const { tasksOnDate, toggleDone } = __r('js/services/planner-logic.js');
const { go } = __r('js/router.js');
const L = (a, e) => (getLang() === 'ar' ? a : e);
const btn = (txt, fn, cls) => h('button', { class: 'btn' + (cls ? ' ' + cls : ''), type: 'button', onclick: fn }, txt);
const fmtT = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
let TAB = 'today';

async function render(root) {
  root.textContent = ''; const body = h('div', null); if (window.APEX_HUB_TAB) { TAB = window.APEX_HUB_TAB; window.APEX_HUB_TAB = null; }
  const TABS = [['today', L('اليوم', 'Today')], ['plan', L('الخطة', 'Plan')], ['exams', L('الامتحانات', 'Exams')], ['lecture', L('اسأل محاضرتي', 'Ask my lecture')]];
  const bar = h('div', { class: 'row wrap mb', role: 'tablist' });
  const draw = async () => { bar.textContent = ''; TABS.forEach(([k, l]) => bar.append(h('button', { class: 'btn' + (TAB === k ? '' : ' ghost'), type: 'button', role: 'tab', 'aria-selected': String(TAB === k), onclick: () => { TAB = k; draw(); } }, l)));
    bar.append(h('button', { class: 'btn ghost', type: 'button', onclick: () => go('brain') }, L('الخريطة المعرفية', 'Knowledge map')));
    body.textContent = ''; try { await ({ today: tToday, plan: tPlan, exams: tExams, lecture: tLecture })[TAB](body); } catch (e) { console.error(e); body.append(h('p', { class: 'muted' }, L('تعذّر تحميل هذا القسم.', 'Could not load this section.'))); } };
  root.append(pageHead(L('مركز الدراسة', 'Study hub'), L('مهامك وخطتك وامتحاناتك ومحاضراتك في مكان واحد', 'Tasks, plan, exams and lectures in one place')), bar, body); draw();
}

async function tToday(root) {
  const today = ymd(new Date()); const [tasksAll, b, r, board] = await Promise.all([db.getAll('tasks'), core.briefing(), core.readiness(), agent.countdownBoard({ prompt: true })]);
  const tasks = tasksOnDate(tasksAll, today).sort((a, c) => (a.start || '99').localeCompare(c.start || '99')); const list = h('div', null);
  const drawTasks = () => { list.textContent = ''; if (!tasks.length) list.append(h('p', { class: 'muted' }, L('لا مهام لليوم.', 'No tasks today.')));
    tasks.forEach((t) => list.append(h('label', { class: 'row field' }, h('input', { type: 'checkbox', checked: !!t.done, onchange: async (e) => { const orig = tasksAll.find((x) => x.id === t.id); if (!orig) return; const nt = toggleDone(orig, today); await db.put('tasks', nt); t.done = e.target.checked; Object.assign(orig, nt); } }), h('span', null, (t.start ? t.start + '  ' : '') + (t.title || ''))))); };
  drawTasks();
  const consent = (() => { let on = true; try { on = localStorage.getItem('apex_ai_ctx') !== '0'; } catch (e) { /* default on */ }
    return h('label', { class: 'row small' }, h('input', { type: 'checkbox', checked: on, onchange: (e) => { try { localStorage.setItem('apex_ai_ctx', e.target.checked ? '1' : '0'); } catch (x) { /* ignore */ } toast(L('تم الحفظ', 'Saved'), 'ok'); } }),
      L('اسمح للدكتور الذكي بمعرفة وضعي الدراسي (مواعيد الامتحانات، المهام، وقت الدراسة، نقاط الضعف) ليخطط ويذكّرني. تُرسل هذه الملخصات لمزوّد الذكاء الاصطناعي مع أسئلتي.', 'Let the AI Doctor see my study situation (exam dates, tasks, study time, weak topics) so it can plan and remind me. These summaries are sent to the AI provider with my questions.')); })();
  const decisiveToday = h('div', { id: 'decisive-today' }); if (window.ApexDecisive) window.ApexDecisive.mount('today', decisiveToday);
  root.append(decisiveToday,
    board ? h('div', { class: 'mb' }, board) : '',
    h('div', { class: 'card mb' }, h('h3', null, L('البطاقات', 'Cards')), h('p', null, L('مستحقة الآن: ', 'Due now: ') + b.dueCards), h('div', { class: 'row wrap' }, btn(L('ابدأ المراجعة', 'Start review'), () => go('flashcards/review/all')))),
    h('div', { class: 'card mb' }, h('h3', null, L('مهام اليوم', "Today's tasks")), list, b.overdueTasks ? h('p', { class: 'small' }, L('مهام متأخرة: ', 'Overdue: ') + b.overdueTasks) : ''),
    h('div', { class: 'card mb' }, h('h3', null, L('نقاط تحتاج مراجعة', 'Needs revision')), b.focus.length ? h('ul', null, ...b.focus.map((x) => h('li', null, h('a', { href: '#/brain' }, x.name)))) : h('p', { class: 'muted' }, L('لا شيء حسب الأدلة الحالية.', 'Nothing on current evidence.')),
      h('p', { class: 'small muted' }, r.score == null ? L('الجاهزية: أدلة غير كافية بعد.', 'Readiness: not enough evidence yet.') : L(`جاهزية تقديرية ${r.score}% (المدى ${r.lo}–${r.hi}%). تقدير وليس ضماناً.`, `Estimated readiness ${r.score}% (range ${r.lo}–${r.hi}%). An estimate, not a guarantee.`))),
    h('div', { class: 'card' }, consent));
}

async function tPlan(root) {
  let win = { from: '16:00', to: '21:00' }; try { win = Object.assign(win, JSON.parse(localStorage.getItem('apex_plan_win') || '{}')); } catch (e) { /* defaults */ }
  const from = h('input', { type: 'time', value: win.from }); const to = h('input', { type: 'time', value: win.to }); const out = h('div', null); let applied = null;
  root.append(h('div', { class: 'card' }, h('p', { class: 'small muted' }, L('يبني جدولاً للأسبوع من نقاط ضعفك المقاسة ومواعيد امتحاناتك وبدون تعارض مع مهامك. لا يحذف شيئاً، وتراجع بنقرة.', 'Builds a week plan from your measured weak topics and exam dates, avoiding clashes with your tasks. It never deletes anything; undo in one tap.')),
    h('div', { class: 'row wrap' }, h('label', null, L('من ', 'From '), from), h('label', null, L('إلى ', 'To '), to), btn(L('ولّد خطة الأسبوع', 'Generate week plan'), async () => {
      try { localStorage.setItem('apex_plan_win', JSON.stringify({ from: from.value, to: to.value })); } catch (e) { /* ignore */ } out.textContent = ''; applied = null;
      const plan = await agent.planWeek({ from: from.value || '16:00', to: to.value || '21:00' });
      if (!plan.length) { out.append(h('p', { class: 'muted' }, L('لا توجد مواضيع كافية للتخطيط بعد: أضف ملفات أو راجع بطاقات أو سجّل مواعيد الامتحانات.', 'Not enough topics to plan yet: add files, review cards, or record exam dates.'))); return; }
      const by = {}; plan.forEach((p) => { (by[p.date] = by[p.date] || []).push(p); }); const msg = h('div', { class: 'small' });
      const ok = btn(L('اعتمد الخطة', 'Apply plan'), async () => { ok.disabled = true; applied = await agent.applyActions(plan, 'plan'); msg.textContent = L(`أُضيفت ${applied.taskIds.length} مهمة إلى المخطط.`, `${applied.taskIds.length} tasks added to the planner.`); ok.hidden = true; undo.hidden = false; });
      const undo = btn(L('تراجع عن الخطة', 'Undo plan'), async () => { if (applied) await agent.undoBatch(applied); msg.textContent = L('تم التراجع.', 'Undone.'); undo.hidden = true; }, 'ghost'); undo.hidden = true;
      out.append(...Object.keys(by).map((d) => h('div', { class: 'card mt-s' }, h('b', null, d), h('ul', { class: 'small' }, ...by[d].map((p) => h('li', null, `${p.start}–${p.end} · ${p.title}  (${p.why})`))))), h('div', { class: 'row wrap mt-s' }, ok, undo), msg); }))), out);
}

async function tExams(root) {
  const subjects = await db.getAll('subjects'); const list = h('div', null); const boardBox = h('div', { class: 'mb' });
  const drawList = async () => { list.textContent = ''; const a = await agent.exams(); if (!a.length) list.append(h('p', { class: 'muted' }, L('لا مواعيد امتحانات مسجّلة.', 'No exam dates recorded.')));
    a.forEach((e) => { const d = agent.daysLeft(e.date); list.append(h('div', { class: 'row field' }, h('span', { class: 'grow' }, `${e.name} · ${e.date}${e.time ? ' ' + e.time : ''} · ` + (d < 0 ? L('انتهى', 'past') : `${d} ${L('يوم', 'days')}`)), btn(L('حذف', 'Delete'), async () => { await agent.removeExam(e.id); drawList(); }, 'ghost'))); });
    boardBox.textContent = ''; const bd = await agent.countdownBoard(); if (bd) boardBox.append(bd); };
  const name = h('input', { type: 'text', placeholder: L('اسم الامتحان (اختياري)', 'Exam name (optional)') }); const date = h('input', { type: 'date' }); const time = h('input', { type: 'time', value: '08:00', 'aria-label': L('وقت الامتحان', 'Exam time') });
  const sub = h('select', null, h('option', { value: '' }, L('اختر المادة…', 'Choose subject…')), ...subjects.map((s) => h('option', { value: s.id }, s.name)));
  root.append(boardBox, h('div', { class: 'card mb' }, h('div', { class: 'row wrap' }, name, sub, date, time, btn(L('إضافة', 'Add'), async () => { const sname = (subjects.find((x) => x.id === sub.value) || {}).name || ''; const nm = name.value.trim() || (sname ? L('امتحان ', 'Exam: ') + sname : ''); if (!nm || !date.value) { toast(L('اختر المادة (أو اكتب اسماً) وحدّد التاريخ', 'Choose a subject (or type a name) and a date'), 'err'); return; } await agent.addExam({ name: nm, date: date.value, time: time.value, subjectId: sub.value || null }); name.value = ''; drawList(); }))), h('div', { class: 'card' }, list)); drawList();
}

async function tLecture(root) {
  const q = h('input', { type: 'text', placeholder: L('ماذا قال المحاضر عن …؟', 'What did the lecturer say about …?'), style: { flex: '1' } }); const out = h('div', null);
  const run = async () => { out.textContent = ''; const res = await agent.askLecture(q.value); if (!res.length) { out.append(h('p', { class: 'muted' }, L('لا نتائج في النصوص المفرّغة. فرّغ التسجيلات أولاً من شاشة المحاضرة.', 'No matches in transcribed lectures. Transcribe recordings first in the lecture screen.'))); return; }
    out.append(h('p', { class: 'small muted' }, L('التوقيتات تقريبية كما خُزّنت عند التفريغ.', 'Timestamps are approximate, as stored at transcription.')), ...res.map((x) => h('div', { class: 'card mt-s' }, h('div', { class: 'small muted' }, `${(x.lecture && x.lecture.name) || x.rec.name} · ≈ ${fmtT(x.start)}`), h('div', null, x.text), x.ctx ? h('div', { class: 'small muted' }, '… ' + x.ctx) : '', x.rec.lectureId ? btn(L('فتح المحاضرة', 'Open lecture'), () => go(`lectures/${x.rec.lectureId}`), 'ghost') : ''))); };
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
  root.append(h('div', { class: 'card mb' }, h('div', { class: 'row wrap' }, q, btn(L('ابحث', 'Search'), run))), out);
}
};

__d['js/features/brain/brain.js'] = function(exports){'use strict';
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
const core = __r('js/services/academic-core.js');
const db = __r('js/database/db.js');
const { h } = __r('js/services/utils.js');
const { getLang } = __r('js/services/i18n.js');
const { pageHead, emptyState, modal, toast } = __r('js/components/ui.js');
const L = (a, e) => (getLang() === 'ar' ? a : e);
const NAME = { not_studied: ['لم يُدرس', 'Not studied'], introduced: ['تعريف', 'Introduced'], learning: ['قيد التعلم', 'Learning'], developing: ['يتطور', 'Developing'], proficient: ['متمكّن', 'Proficient'], mastered: ['متقن', 'Mastered'], needs_revision: ['يحتاج مراجعة', 'Needs revision'] };
const CHIP = { not_studied: '', introduced: '', learning: 'warn', developing: 'warn', proficient: 'ok', mastered: 'ok', needs_revision: 'err' };
const CONF = { low: ['ثقة منخفضة (أدلة قليلة)', 'Low confidence (little evidence)'], mid: ['ثقة متوسطة', 'Medium confidence'], high: ['ثقة جيدة', 'Good confidence'] };

async function render(root) {
  const body = h('div'); let q = '', fs = '', fst = '';
  const kHost = h('div', { id: 'apex-knowledge-map' }); root.append(pageHead(L('الخريطة المعرفية', 'Knowledge Map'), L('كل موضوع مرتبط بمصادره وأدلة إتقانه الفعلية (بطاقات وأسئلة)، لا بوقت القراءة', 'Every topic linked to its sources and real mastery evidence, not reading time')), kHost, body); try { window.ApexMotivator && window.ApexMotivator.mountKnowledge(kHost); } catch (e) { console.warn('knowledge map', e); } // v5.414 Gemini knowledge map, independent of Mind Studio
  const [m, br, cards, questions, stats, tasks] = await Promise.all([core.model(), core.briefing(), db.getAll('cards'), db.getAll('questions'), db.getAll('stats'), db.getAll('tasks')]);
  const proposals = stats.filter((r) => String(r.key).startsWith('source-link-proposal:')).map((r) => r.value).filter(Boolean);
  const analytics = window.ApexStudio?.analyzeLearning({ topics: m.topics, cards, questions, proposals, tasks, dailyMinutes: 90 });
  let savedPlanIds = [];
  const state = (s) => L(NAME[s][0], NAME[s][1]);
  function draw() {
    body.textContent = '';
    const counts = {}; m.topics.forEach((t) => { counts[t.mastery.state] = (counts[t.mastery.state] || 0) + 1; });
    body.append(h('div', { class: 'card mb', id: 'brain-brief' },
      h('div', { class: 'card-title' }, L('موجز اليوم', "Today's briefing")),
      h('div', { class: 'row wrap', style: { gap: '10px' } },
        h('span', { class: 'chip' + (br.dueCards ? ' warn' : '') }, L(`بطاقات مستحقة: ${br.dueCards}`, `Cards due: ${br.dueCards}`)),
        h('span', { class: 'chip' + (br.overdueTasks ? ' err' : '') }, L(`مهام متأخرة: ${br.overdueTasks}`, `Overdue tasks: ${br.overdueTasks}`)),
        ...core.STATES.filter((s) => counts[s]).map((s) => h('span', { class: 'chip ' + CHIP[s] }, `${state(s)}: ${counts[s]}`))),
      br.focus.length ? h('div', { class: 'mt-s' }, h('b', null, L('ركّز اليوم على:', 'Focus today on:')), h('ol', { style: { margin: '6px 0 0', paddingInlineStart: '20px' } }, ...br.focus.map((t) => h('li', null, t.name, ' ', h('span', { class: 'small muted' }, L(`(دقة حديثة ${Math.round(t.mastery.acc * 100)}%)`, `(recent accuracy ${Math.round(t.mastery.acc * 100)}%)`)))))) : h('p', { class: 'small muted' }, L('لا توجد مواضيع تحتاج مراجعة حسب الأدلة الحالية.', 'No topic needs revision according to current evidence.'))));
    const inp = h('input', { type: 'search', placeholder: L('ابحث في المواضيع…', 'Search topics…'), value: q, 'aria-label': L('بحث', 'Search'), oninput: (e) => { q = e.target.value; list(); } });
    const sSel = h('select', { 'aria-label': L('المادة', 'Subject'), onchange: (e) => { fs = e.target.value; list(); } }, h('option', { value: '' }, L('كل المواد', 'All subjects')), ...m.subjects.map((s) => h('option', { value: s.id }, s.name)));
    const stSel = h('select', { 'aria-label': L('الحالة', 'State'), onchange: (e) => { fst = e.target.value; list(); } }, h('option', { value: '' }, L('كل الحالات', 'All states')), ...core.STATES.map((s) => h('option', { value: s }, state(s))));
    if (analytics) {
      const planRows = analytics.weeklyPlan.map((day) => h('div', { class: 'small', dir: 'auto' },
        h('b', null, day.date + ' · ' + day.minutes + L('د', 'm') + ': '),
        day.sessions.length ? day.sessions.map((x) => x.title + ' (' + x.minutes + L('د', 'm') + ')').join(' · ') : L('لا جلسات', 'No sessions')));
      const causeLabel = (c) => c === 'forgetting' ? L('نسيان', 'forgetting') : c === 'comprehension' ? L('عدم فهم', 'comprehension') : c === 'mixed' ? L('مختلط', 'mixed') : L('غير محسوم', 'unknown');
      const weakRows = analytics.weakTopics.slice(0, 5).map((t) => { const lp = t.learningLoop; return h('span', { class: 'chip err' },
        t.name + ' · ' + causeLabel(lp.diagnosis.cause) + ' · ' + L('محاولات', 'attempts') + ' ' + lp.evidence.attempts + ' · ' + L('أيام', 'days') + ' ' + lp.evidence.days + ' · ' + L('ثقة', 'confidence') + ' ' + lp.evidence.confidence + ' · ' + (lp.sourceId || L('بلا مصدر', 'no source'))); });
      const loopRows = analytics.learningLoops.filter((lp) => lp.evidence.attempts || lp.diagnosis.isWeak).slice(0, 5).map((lp) => h('div', { class: 'small muted', dir: 'auto' },
        lp.learningId + ' · ' + lp.objective + ' · ' + lp.stage + ' · ' + L('قبل/بعد', 'before/after') + ': ' + (lp.beforeAfter.delta == null ? lp.beforeAfter.verdict : Math.round(lp.beforeAfter.before.accuracy * 100) + '% ← ' + Math.round(lp.beforeAfter.after.accuracy * 100) + '% (' + lp.beforeAfter.verdict + ')') + (lp.retest ? ' · ' + L('إعادة اختبار بعد', 'retest in') + ' ' + lp.retest.dueInDays + L(' يوم (بموافقة)', 'd (approval)') : '')));
      const linkRows = analytics.sourceLinks.slice(0, 8).map((l) => h('div', { class: 'small muted', dir: 'auto' },
        L('رابط', 'Link') + ': ' + l.kind + ' · ' + (l.citation?.label || l.structureId || l.sourceId || l.recordId)));
      const saveBtn = h('button', { class: 'btn sm', type: 'button', onclick: async () => {
        const sessions = analytics.weeklyPlan.flatMap((d) => d.sessions);
        if (!sessions.length) { toast(L('لا توجد جلسات مقترحة حاليًا.', 'No sessions are currently proposed.'), 'err'); return; }
        modal({ title: L('معاينة الخطة الأسبوعية المحلية', 'Preview local weekly plan'),
          body: h('div', null, h('p', { class: 'small muted' }, L('لن تُضاف مهام إلا بعد موافقتك. المعرفات ثابتة لمنع التكرار، ويمكن التراجع بعد الحفظ.', 'No tasks will be added before your approval. Deterministic ids prevent duplicates, and you can undo after saving.')), ...planRows),
          actions: [{ label: L('إلغاء', 'Cancel'), kind: 'ghost' }, { label: L('موافقة وإضافة المهام', 'Approve and add tasks'), kind: 'primary', onClick: async (btn) => {
            btn.disabled = true;
            try {
              if (window.ApexZolaiGate) window.ApexZolaiGate.requireApproval('save weekly analytics plan', { approved: true, sensitive: true });
              const existing = new Set((await db.getAll('tasks')).map((t) => t.id)); const now = Date.now(); const entries = [];
              sessions.forEach((x) => { const id = 'task_' + x.id; if (!existing.has(id)) entries.push({ store: 'tasks', record: { id, title: L('مراجعة: ', 'Review: ') + x.title, date: x.date, deadline: '', start: '', end: '', duration: x.minutes, priority: x.priority, subjectId: x.subjectId || null, documentId: x.documentId || null, documentName: '', section: '', target: x.action, learningId: x.learningId || null, topicId: x.topicId, loopStage: x.loopStage, retest: x.retest || null, repeat: 'none', repeatUntil: '', done: false, ai: 'local-analytics', created: now, updated: now } }); });
              if (entries.length) await db.writeManyAtomic(entries);
              savedPlanIds = entries.map((e) => e.record.id);
              toast(entries.length ? L(`أُضيفت ${entries.length} مهمة بعد موافقتك.`, `${entries.length} tasks added after your approval.`) : L('الخطة موجودة مسبقًا؛ لا تكرار.', 'Plan already exists; no duplicates.'), 'ok');
              draw();
            } catch (e) { toast(e.message, 'err'); btn.disabled = false; return false; }
          } }] });
      } }, L('معاينة وموافقة على الخطة الأسبوعية', 'Preview and approve weekly plan'));
      const undoBtn = savedPlanIds.length ? h('button', { class: 'btn sm danger', type: 'button', onclick: async () => {
        await db.writeManyAtomic(savedPlanIds.map((id) => ({ store: 'tasks', deleteKey: id })));
        savedPlanIds = []; toast(L('تم التراجع عن مهام الخطة.', 'Weekly plan tasks undone.'), 'ok'); draw();
      } }, L('تراجع عن الخطة', 'Undo plan')) : null;
      body.append(h('div', { class: 'card mb', id: 'learning-analytics' },
        h('div', { class: 'card-title' }, L('تحليلات تعلم محلية', 'Local learning analytics')),
        h('p', { class: 'small muted' }, L('محسوبة على الجهاز فقط من أدلة الاسترجاع والبطاقات والأسئلة وروابط المصدر؛ لا تتبع خارجي، والإتقان تقدير لا ضمان.', 'Computed on-device only from retrieval evidence, cards, questions and source links; no external tracking, and mastery is an estimate, not a guarantee.')),
        h('div', { class: 'row wrap', style: { gap: '10px' } },
          h('span', { class: 'chip' }, L('إتقان تقديري', 'Estimated mastery') + ': ' + analytics.totals.masteryPercent + '%'),
          h('span', { class: 'chip' }, L('تغطية الأدلة', 'Evidence coverage') + ': ' + analytics.totals.coveragePercent + '%'),
          h('span', { class: 'chip' }, L('روابط مصدر', 'Source links') + ': ' + analytics.totals.links),
          h('span', { class: 'chip' }, L('بطاقات/أسئلة/تشريح', 'Cards/questions/anatomy') + ': ' + analytics.linkCounts.cards + '/' + analytics.linkCounts.questions + '/' + analytics.linkCounts.anatomy)),
        weakRows.length ? h('div', { class: 'mt-s' }, h('b', null, L('نقاط الضعف المثبتة (حد أدلة: 5 محاولات/يومان/3 عناصر): ', 'Evidence-backed weak points (threshold: 5 attempts/2 days/3 items): ')), h('div', { class: 'row wrap gap-s' }, ...weakRows)) : h('p', { class: 'small muted mt-s' }, L('لا نقاط ضعف مثبتة؛ لا وصف ضعف قبل حد الأدلة.', 'No proven weak points; no weakness label before the evidence threshold.')), loopRows.length ? h('div', { class: 'mt-s' }, h('b', null, L('حلقة التعلم الموحدة', 'Unified learning loop')), ...loopRows) : null,
        h('div', { class: 'mt-s' }, h('b', null, L('خطة أسبوعية مقترحة', 'Proposed weekly plan')), ...planRows),
        linkRows.length ? h('div', { class: 'mt-s' }, h('b', null, L('روابط مصدر ببطاقة/سؤال/تشريح', 'Source links to card/question/anatomy')), ...linkRows) : null,
        h('div', { class: 'row wrap gap-s mt-s' }, saveBtn, undoBtn)));
    }
    const decisiveBrain = h('div', { id: 'decisive-brain' }); body.append(decisiveBrain); if (window.ApexDecisive) window.ApexDecisive.mount('brain', decisiveBrain);
    body.append(h('div', { class: 'toolbar mb' }, inp, sSel, stSel)); const out = h('div', { id: 'brain-list' }); body.append(out);
    function list() {
      out.textContent = ''; const k = q.trim().toLowerCase();
      const rows = m.topics.filter((t) => (!fs || t.subjectId === fs) && (!fst || t.mastery.state === fst) && (!k || t.name.toLowerCase().includes(k)));
      if (!rows.length) return out.append(emptyState(L('لا توجد مواضيع مطابقة. أضف مستندات أو بطاقات وستظهر هنا.', 'No matching topics. Add documents or cards and they appear here.'), 'empty-generic'));
      const by = new Map(); rows.forEach((t) => { const key = t.subjectId || ''; if (!by.has(key)) by.set(key, []); by.get(key).push(t); });
      for (const [sid, ts] of by) {
        const sname = (m.subjects.find((s) => s.id === sid) || {}).name || L('بدون مادة', 'No subject');
        out.append(h('h3', { class: 'mt' }, sname));
        ts.sort((a, b) => core.STATES.indexOf(b.mastery.state === 'needs_revision' ? 'needs_revision' : 'x') - core.STATES.indexOf(a.mastery.state === 'needs_revision' ? 'needs_revision' : 'x') || a.name.localeCompare(b.name)).forEach((t) => {
          const ms = t.mastery;
          const det = h('div', { class: 'small muted', style: { display: 'none', paddingTop: '8px' } },
            ms.n ? h('div', null, L(`أدلة استرجاع: ${ms.n} · أخطاء: ${ms.mistakes} · دقة حديثة: ${Math.round(ms.acc * 100)}% · `, `Retrieval evidence: ${ms.n} · mistakes: ${ms.mistakes} · recent accuracy: ${Math.round(ms.acc * 100)}% · `), L(CONF[ms.confidence][0], CONF[ms.confidence][1])) : h('div', null, L('لا أدلة استرجاع بعد: الإتقان لا يُحسب من القراءة وحدها.', 'No retrieval evidence yet: mastery is never computed from reading alone.')),
            ms.predicted ? h('div', null, L(`تقدير (وليس قياساً): احتمال التذكر الآن ≈ ${Math.round(ms.retention * 100)}%`, `Estimate (not a measurement): chance of recall now ≈ ${Math.round(ms.retention * 100)}%`)) : null,
            h('div', null, L(`قراءات مسجلة: ${ms.reads}`, `Reading events: ${ms.reads}`)),
            ...t.docs.map((id) => h('div', null, h('a', { href: `#/library/doc/${encodeURIComponent(id)}` }, L('فتح المصدر الأصلي', 'Open original source')))));
          out.append(h('div', { class: 'card mb', style: { padding: '12px 16px' } },
            h('div', { class: 'row wrap', style: { gap: '8px', cursor: 'pointer' }, role: 'button', tabindex: '0', onclick: () => { det.style.display = det.style.display === 'none' ? 'block' : 'none'; }, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } } },
              h('b', { class: 'grow' }, t.name), h('span', { class: 'chip ' + CHIP[ms.state], 'data-state': ms.state }, state(ms.state)),
              h('span', { class: 'chip' }, L(`بطاقات ${t.cards}`, `${t.cards} cards`)), h('span', { class: 'chip' }, L(`أسئلة ${t.questions}`, `${t.questions} questions`)), t.notes ? h('span', { class: 'chip' }, L(`ملاحظات ${t.notes}`, `${t.notes} notes`)) : null), det));
        });
      }
    }
    list();
  }
  draw();
}
};
// v10 agent-in-core fix (Fariss screenshot 2026-12-31: home «module not found js/services/agent.js» on build .3):
// agent lived only in apex-ai.js, loaded after core; when that bundle was missing/stale in cache the home
// section died. Its deps (db/utils/i18n/prefs/academic-core) are all core modules, so it belongs in core.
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
