// v5.303 Anatomy Studio: tray/drawers/coloring/customize, no function loss.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const studio = readFileSync(new URL('../apex-anatomy-studio.js', import.meta.url), 'utf8');
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(idx.includes('apex-anatomy-studio.js?v=5.303'), 'studio script loaded');
ok(sw.includes("SW_VERSION = '5.303'"), 'SW 5.303');
ok(sw.includes('./apex-anatomy-studio.js'), 'studio precached (offline)');
ok(vt.includes('setColorMode'), 'viewer color hook');
for (const t of ['الأنظمة', 'المناطق', 'الطبقات', 'أدوات', 'المزيد']) ok(studio.includes(t), 'tray ' + t);
for (const m of ['تعليمي ملون', 'واقعي', 'أحادي']) ok(studio.includes(m), 'mode ' + m);
ok(studio.includes('an-legend'), 'legend');
ok(studio.includes('تخصيص أزرار الصينية') && studio.includes('استعادة الافتراضي'), 'customize+reset');
ok(studio.includes('focus'), 'focus mode');
ok(studio.includes('appendChild(toolBar)') && studio.includes('appendChild(subBar)'), 'original controls moved, not removed');
ok(!studio.includes('female-hra') || studio.includes("c !== 'female-hra'"), 'female excluded from legend');

// Coloring coverage against the embedded R0 map, evaluated headlessly.
const sandbox = { window: {}, localStorage: { getItem: () => null, setItem: () => {} }, document: { getElementById: () => ({}), querySelectorAll: () => [], querySelector: () => null }, setInterval: () => 0 };
new Function('window', 'localStorage', 'document', 'setInterval', studio)(sandbox.window, sandbox.localStorage, sandbox.document, sandbox.setInterval);
ok(sandbox.window.ApexAnatomyStudio.classTotal >= 1100, 'R0 map embedded: ' + sandbox.window.ApexAnatomyStudio.classTotal);
const color = sandbox.window.ApexStudioColor;
const femur = color({ en: 'femur', layer: 'skeleton' }, 'edu');
ok(Array.isArray(femur) && femur.every((v) => v >= 0 && v <= 1), 'femur colored');
ok(color({ en: 'unknown structure xyz', layer: 'muscles' }, 'edu'), 'fallback: no part uncolored');
ok(color({ en: 'femur', _origColor: [0.1, 0.2, 0.3] }, 'real').join() === '0.1,0.2,0.3', 'realistic restores GLB color');
ok(color({ en: 'femur' }, 'mono').join() === '0.62,0.64,0.68', 'mono mode');
console.log('anatomy-studio-v5303: ' + n + '/' + n + ' PASS');
