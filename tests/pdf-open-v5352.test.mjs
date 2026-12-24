// v5.352: Fariss «ال pdf وقف في ابيكس» — mountPdfViewer used pl2 in the
// searchInput placeholder before its const declaration (TDZ), so every PDF
// open threw "Cannot access 'pl2' before initialization" and showed the
// parse-failed banner instead of the viewer.
import { readFileSync } from 'node:fs';
const lib = readFileSync(new URL('../apex-library.js', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };
const mount = lib.slice(lib.indexOf('async function mountPdfViewer'));
const defAt = mount.indexOf('const pl2 =');
const useAt = mount.indexOf("placeholder: pl2(");
t('pl2 defined in mountPdfViewer', defAt > -1);
t('pl2 defined before first use (no TDZ)', defAt > -1 && useAt > defAt);
t('pl2 declared exactly once in mountPdfViewer', mount.split('const pl2 =').length === 2);
t('search placeholder still bilingual', mount.includes("pl2('اكتب كلمة للبحث…', 'Type a word to search…')"));
t('index loads apex-library v5.352', idx.includes('apex-library.js?v=5.352'));
t('SW 5.352', sw.includes("SW_VERSION = '5.352'"));
console.log(`pdf-open-v5352 ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
