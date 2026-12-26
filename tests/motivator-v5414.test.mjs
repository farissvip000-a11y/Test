// v5.414 motivator / controllable reminders / Gemini knowledge map /
// voice overlay fix / Claude P0 classified errors. Pure-core unit tests +
// static wiring checks. Device behaviour remains DEVICE UNVERIFIED.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert';
const root = new URL('..', import.meta.url).pathname;
const read = (f) => readFileSync(root + f, 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const Core = createRequire(import.meta.url)('../apex-motivator.js');

/* ---- motivator: original labelled, quotes sourced, goal-personal ---- */
const pool = Core.phrasePool('أبقى طبيب ناجح');
ok(pool.length >= 15, 'pool size');
for (const p of pool) {
  ok(p.source && p.source.length > 2, 'every phrase has a source label: ' + p.id);
  if (p.kind === 'apex') ok(p.source === 'من APEX', 'original labelled من APEX: ' + p.id);
  else ok(p.source !== 'من APEX', 'quote/proverb names its source: ' + p.id);
  ok(!p.text.includes('{goal}'), 'goal substituted: ' + p.id);
}
ok(pool.some((p) => p.text.includes('طبيب ناجح')), 'goal text inside personal phrases');
ok(pool.some((p) => p.id.startsWith('a-med')), 'medicine phrases for a medicine goal');
ok(!Core.phrasePool('أتعلم الإنجليزية').some((p) => p.id.startsWith('a-med')), 'no medicine phrases for other goals');
const d1 = Core.dailyPhrase('هدفي', new Date(2026, 11, 26));
const d2 = Core.dailyPhrase('هدفي', new Date(2026, 11, 26));
ok(d1.id === d2.id, 'daily phrase stable within the day');
ok(Core.pickPhrase('هدفي', d1.id, 42).id !== d1.id, 'replace excludes current');
const mot = read('apex-motivator.js');
ok(!/transformers|onnx|webllm/i.test(mot),
  'no local model anywhere in motivator');
for (const s of ['شنو هدفك أو حلمك', 'عبارة أخرى', 'احفظها', 'عدّل هدفي', 'إخفاء', 'إظهار المحفز في الرئيسية', 'عبارات محفوظة'])
  ok(mot.includes(s), 'motivator UI: ' + s);

/* ---- reminders policy ---- */
const base = { enabled: true, types: { task: true, review: true, nudge: true },
  dailyCap: 3, quietStart: '22:00', quietEnd: '07:00', snoozedUntil: {}, sentToday: 0 };
const noon = new Date(2026, 11, 26, 12, 0), night = new Date(2026, 11, 26, 23, 30), early = new Date(2026, 11, 26, 5, 0);
ok(Core.reminderDecision(base, 'task', noon).fire, 'fires at noon');
ok(Core.reminderDecision({ ...base, enabled: false }, 'task', noon).reason === 'off', 'full off');
ok(Core.reminderDecision({ ...base, types: { task: false } }, 'task', noon).reason === 'type-off', 'type off');
ok(Core.reminderDecision(base, 'review', night).reason === 'quiet', 'quiet night');
ok(Core.reminderDecision(base, 'review', early).reason === 'quiet', 'quiet early (wrap)');
ok(Core.reminderDecision({ ...base, sentToday: 3 }, 'task', noon).reason === 'cap', 'low daily cap 3');
ok(Core.reminderDecision({ ...base, sentToday: 99 }, 'test', night).fire, 'test bypasses cap+quiet');
ok(Core.reminderDecision({ ...base, snoozedUntil: { task: noon.getTime() + 60000 } }, 'task', noon).reason === 'snoozed', 'snooze');
ok(Core.inQuietHours(new Date(2026, 0, 1, 13, 0), '12:00', '14:00'), 'same-day quiet window');
ok(!Core.inQuietHours(noon, '', ''), 'no quiet window when unset');
ok(Core.repeatAllows('daily', noon) && Core.repeatAllows('weekdays', new Date(2026, 11, 27)) /* Sun */,
  'repeat daily/weekdays');
const core = read('apex-core.js');
for (const s of ['dailyCap: 3', "quietStart: '22:00'", 'snoozeMin: 15', 'reminderAllowed', 'notifMarkSent',
  "'تأجيل'", 'snooze=', 'types: { task: true, review: true, nudge: true }'])
  ok(core.includes(s), 'notify wiring: ' + s);
ok(core.includes('!t.done && taskTime(t)'), 'completed tasks never scheduled');
ok(core.includes("if (store === 'tasks') db.getAll('tasks').then(syncTaskReminders)"),
  'task completion resyncs (cancels pending reminder)');
for (const s of ['الإذن يُطلب فقط', 'ما في خادم Push', 'أثناء فتح APEX', 'إيقاف كل التذكيرات',
  'السقف اليومي (منخفض افتراضيًا: 3)', 'ساعات الهدوء', 'تأجيل الكل ساعة', 'إكمال مهمة يلغي تذكيرها'])
  ok(mot.includes(s), 'reminder UI honesty/control: ' + s);

/* ---- knowledge map validation ---- */
const map = Core.cleanMap({
  title: 'اختبار',
  nodes: [
    { id: 'n1', label: 'العضلة ذات الرأسين', note: 'x', sourceRef: { page: 12, quote: 'Biceps brachii' } },
    { id: 'n2', label: 'العصب العضلي الجلدي' },
    { id: 'n3', label: 'بلا إحالة كاملة', sourceRef: { page: 3 } }
  ],
  edges: [
    { from: 'n2', to: 'n1', label: 'يغذّي', sourceRef: { slide: 5, quote: 'musculocutaneous' } },
    { from: 'n1', to: 'n3', label: 'يرتبط' },
    { from: 'n1', to: 'missing', label: 'مكسورة' }
  ]
}, { topic: 't', docId: 'doc1', docName: 'ملف.pdf' });
ok(map.nodes.length === 3 && map.edges.length === 2, 'broken edge dropped');
ok(map.nodes[0].verified === true, 'quote+page = verified');
ok(map.nodes[1].verified === false && map.nodes[2].verified === false, 'unsupported = unverified');
ok(map.edges[0].verified === true && map.edges[0].sourceRef.unit === 'slide', 'slide ref kept');
ok(map.edges[1].verified === false, 'unsupported relation unverified');
ok(map.reviewState === 'unreviewed' && map.medicalApproved === false, 'map unreviewed label');
ok(map.nodes.every((x) => x.reviewState === 'unreviewed' && x.medicalApproved === false), 'nodes unreviewed');
ok(map.disclaimer.includes('غير مراجع طبيًا') && map.disclaimer.includes('مقترحة/غير متحققة'), 'disclaimer');
ok(Core.searchMap(map, 'ذات').nodes.length === 1, 'search nodes');
ok(Core.searchMap(map, 'يغذ').edges.length === 1, 'search relations');
assert.throws(() => Core.cleanMap('not json', {}), /JSON/); n++;
assert.throws(() => Core.cleanMap({ nodes: [] }, {}), /بلا عقد/); n++;
for (const s of ['مستقلة عن Mind Studio', 'مقترحة/غير متحققة', 'إعادة الحفظ من الناتج',
  'لن يُستدعى جيمني من جديد', 'AbortController', '90000', 'حرّر العقدة/الإحالة',
  'افتح المصدر في المكتبة', 'خرائطي المعرفية المحفوظة'])
  ok(mot.includes(s), 'knowledge UI: ' + s);
ok(!mot.includes('apex-mind-studio'), 'knowledge map does not touch Mind Studio storage');

/* ---- classified Arabic errors ---- */
const cases = [[400, '', 'bad-request'], [400, 'API_KEY_INVALID', 'auth'], [401, '', 'auth'],
  [403, 'Permission denied', 'auth'], [403, 'billing required', 'model'], [404, '', 'model'],
  [413, '', 'size'], [429, '', 'rate'], [429, 'quota PerDay', 'daily'], [500, '', 'server'], [503, '', 'server']];
for (const [st, det, cls] of cases) {
  ok(Core.classifyHttp(st, det) === cls, `classify ${st} -> ${cls}`);
  ok(/[\u0600-\u06FF]/.test(Core.httpErrorText(st, det).message), `arabic message ${st}`);
}
const gen = read('apex-generate.js');
ok(!gen.replace('raw "Gemini HTTP nnn"', '').includes("'Gemini HTTP '"), 'no raw Gemini HTTP errors left');
ok(gen.includes('gemHttpError') && gen.includes('httpErrorText'), 'generate uses classified errors');
ok(gen.includes("'unreviewed'") && gen.includes('medicalApproved:false'), 'generated cards/questions unreviewed');

/* ---- voice overlay ---- */
const idx = read('index.html'), voice = read('apex-voice.js');
ok(idx.includes('.axv{position:fixed;z-index:10060;'), 'voice above modal/fab layers');
ok(idx.includes('var(--axv-nav') && idx.includes('var(--axv-kb') && idx.includes('var(--axv-vvh'),
  'voice leaves nav+keyboard space in every layout');
ok(idx.includes('background:rgba(255,255,255,.18)') && idx.includes('opacity:.95'),
  'voice buttons/state text not dimmed');
for (const s of ['visualViewport', 'fitViewport', "setSnap('mini')", 'data-state-label'])
  ok(voice.includes(s), 'voice wiring: ' + s);

/* ---- mounts + SW untouched ---- */
ok(idx.includes('apex-motivator.js?v=5.414'), 'module loaded');
ok(core.includes('mountHome(motHost)') && core.includes('mountKnowledge(kHost)'), 'home+brain mounts');
ok(read('apex-study.js').includes('mountSettings(mvHost)'), 'settings mount');
ok(read('service-worker.js').includes("const SW_VERSION = '5.414';"), 'SW version 5.414');
ok(mot.includes('apex-motivator-knowledge') && mot.includes('صدّر JSON') && mot.includes('استورد/استرجع JSON'),
  'export/import/restore present');

console.log(`motivator-v5414: ${n} checks PASS`);
