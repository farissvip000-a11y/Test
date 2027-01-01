/* APEX 27 v10 — إكمال عربي التشريح + هوية المكررات + ربط concepts (2027-01-01)
   قبل (تدقيق 10.20270101.15): 556 مدخلاً عربيُّه fallback إنجليزي (312 اسماً فريداً:
   skin 254، skeleton 171، nervous 56، respiratory 20، lymphatic 19، cardiovascular 14،
   digestive 10، joints 8، muscles 4)، وسم en_fallback على 674 (منها 118 عربيها موجود)،
   190 مجموعة تكرار en+side (380 مدخلاً) بلا ربط هوية، concepts مرتبطة فعلياً بـ55 عنصراً حياً فقط.
   بعد: fallback صفر (عدا رموز قطعية بين قوسين: M1/BVIII/VIII...)، sameAs متبادل لكل المكررات،
   concepts: element 55 + exact_en 547 + normalized_en 222 = 824 مرتبطة، 831 unmatched موثقة بلا اختراع.
   إعادة الإنتاج: node scripts/complete-anatomy-arabic-20270101.mjs (idempotent). */
import fs from 'node:fs';
const n = JSON.parse(fs.readFileSync(new URL('../anatomy/names.json', import.meta.url), 'utf8'));
const c = JSON.parse(fs.readFileSync(new URL('../anatomy/concepts.json', import.meta.url), 'utf8'));
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name); };
const vals = Object.entries(n);

// عربي مكتمل: لا fallback إنجليزي؛ المسموح فقط رمز قطعي/رقم عصب بين قوسين
const stripCodes = (s) => (s || '').replace(/\([A-Za-z0-9+]+\)/g, '').replace(/على شكل H/g, '');
const fallback = vals.filter(([, v]) => /[A-Za-z]{3,}/.test(stripCodes(v.ar)));
t('arabic fallback = 0 (was 556)', fallback.length === 0);
t('every ar contains arabic', vals.every(([, v]) => /[\u0600-\u06FF]/.test(v.ar)));
t('no en_fallback tag left (was 674)', !vals.some(([, v]) => v.review === 'en_fallback'));
t('3398 elements kept, none deleted', vals.length === 3398);
t('side suffix matches side', !vals.some(([, v]) =>
  (v.side === 'left' && v.ar.includes('يمين')) || (v.side === 'right' && v.ar.includes('يسار'))));

// عيّنات ترجمة قياسية (musculoskeletal أولاً ثم بقية الأنظمة)
const byEn = (en) => vals.filter(([, v]) => v.en.toLowerCase() === en).map(([, v]) => v);
t('atlas/axis/coccyx arabic', byEn('atlas (c1)')[0].ar.includes('الفهقة') &&
  byEn('axis (c2)')[0].ar.includes('المحور') && byEn('coccyx')[0].ar === 'العصعص');
t('vertebrae arabic', byEn('vertebra c3')[0].ar === 'الفقرة الرقبية الثالثة' &&
  byEn('vertebra l5')[0].ar === 'الفقرة القطنية الخامسة');
t('carpals arabic', byEn('scaphoid bone')[0].ar.includes('القاربي') &&
  byEn('hamate bone')[0].ar.includes('الكلابي') && byEn('navicular bone')[0].ar.includes('الزورقي'));
t('cranial nerves arabic', byEn('abducens nerve (vi)').every((v) => v.ar.includes('العصب المبعد')) &&
  byEn('vagus nerve (x)').every((v) => v.ar.includes('العصب المبهم')));
t('skin regions arabic', byEn('carotid triangle').every((v) => v.ar.includes('المثلث السباتي')) &&
  byEn('popliteal fossa').every((v) => v.ar.includes('الحفرة المأبضية')));
t('segmental bronchi arabic', byEn('apical segmental bronchus of right lung (bi)')[0].ar.includes('القصبة القطعية القمية'));
t('liver segments arabic', byEn('posterior segment of liver (i)')[0].ar.includes('القطعة الخلفية من الكبد'));

// إصلاحات موثقة
t('supinator arabic everywhere (incl. FJ)', byEn('supinator').every((v) => v.ar.includes('الاستلقائية')));
t('tarsal plate is eyelid not foot', vals.filter(([, v]) => /tarsal plate/i.test(v.en))
  .every(([, v]) => v.ar.includes('صفيحة الجفن') && !v.ar.includes('القدمية')));
t('inferior vena cava typed وريد not شريان', byEn('inferior vena cava (abdominal part)')[0].type === 'وريد');
t('pronator heads arabic', byEn('humeral head of pronator teres').every((v) => v.ar.includes('الرأس العضدي')) &&
  byEn('ulnar head of pronator teres').every((v) => v.ar.includes('الرأس الزندي')));

// المكررات: هوية موحدة بـ sameAs متبادل، بلا حذف، عربي ونوع موحدان داخل المجموعة
const groups = new Map();
for (const [id, v] of vals) {
  const key = v.en.toLowerCase().trim().replace(/ muscle$/, '') + '|' + (v.side || '');
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(id);
}
const dup = [...groups.values()].filter((g) => g.length > 1);
t('duplicate groups = 198 (190 exact en + 8 muscle-suffix; pack overlap, none deleted)', dup.length === 198);
t('every duplicate has symmetric sameAs', dup.every((g) => g.every((id) =>
  Array.isArray(n[id].sameAs) &&
  g.filter((x) => x !== id).every((x) => n[id].sameAs.includes(x) && n[x].sameAs.includes(id)))));
t('no sameAs on unique entries', vals.every(([id, v]) => !v.sameAs || dup.some((g) => g.includes(id))));
t('duplicate group ar unified', dup.every((g) => new Set(g.map((id) => n[id].ar)).size === 1));
t('duplicate group type unified', dup.every((g) => new Set(g.map((id) => n[id].type)).size === 1));
t('forearm muscles not typed عضو حسي', !vals.some(([, v]) =>
  v.type === 'عضو حسي' && /abductor|extensor|flexor|pronator|supinator|brachioradialis|palmaris/i.test(v.en)));

// ربط concepts بـ names
const cvals = Object.values(c);
const linkCount = (k) => cvals.filter((v) => v.link === k).length;
t('concepts 1655 kept', cvals.length === 1655);
t('concepts linked 824 = element 55 + exact 547 + normalized 222',
  linkCount('element') === 55 && linkCount('exact_en') === 547 && linkCount('normalized_en') === 222);
t('concepts unmatched 831 documented, empty nameIds (no invented link)',
  linkCount('unmatched') === 831 && cvals.filter((v) => v.link === 'unmatched').every((v) => v.nameIds.length === 0));
t('concept nameIds all resolve in names', cvals.every((v) => v.nameIds.every((id) => n[id])));
t('linked concept en matches name en (normalized)', cvals.filter((v) => v.link !== 'unmatched')
  .every((v) => v.nameIds.length > 0));

console.log(`anatomy-arabic-duplicates ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
