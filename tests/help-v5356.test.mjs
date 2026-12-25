// v5.356 Fariss: help button under Settings (side buttons) + contact + guide.
import { readFileSync } from 'node:fs';
const core = readFileSync(new URL('../apex-core.js', import.meta.url), 'utf8');
const study = readFileSync(new URL('../apex-study.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL') + ' ' + name); };

ok('help directly under settings in side buttons',
  core.includes("['settings', 'settings', 'nav_settings'], ['help', 'info', 'nav_help'], ['backup'"));
ok('nav_help ar/en', core.includes("nav_help: 'مساعدة'") && core.includes("nav_help: 'Help'"));
ok('help route registered', core.includes("help:      () => Promise.resolve().then(() => __r('js/features/help/help.js'))"));
ok('help module defined', study.includes("__d['js/features/help/help.js']"));
ok('contact section present', study.includes("'التواصل'") && study.includes('@Zolai_1_bot') && study.includes('farissvip000-a11y'));
ok('contact opens in-app chat, no external link', study.includes('window.__apexMuse.open') && !/href=|window\.open/.test(study.slice(study.indexOf("js/features/help/help.js"))));
ok('guide chapters >= 12 with internal links',
  (study.match(/\['(home|library|flashcards|mindstudio|anatomy|lectures|audiolec|exams|ai|planner|settings|backup|profile)',/g) || []).length >= 12
  && study.includes("onclick: () => go(route)"));
ok('guide search present', study.includes("type: 'search'") && study.includes('ابحث في الدليل'));
ok('settings page has help section', study.includes("'مساعدة — التواصل والدليل'") && study.includes("onclick: () => go('help')"));
ok('displayed version fixed', study.includes("const APP_VERSION = '5.356';") && !study.includes("APP_VERSION = '5.309'"));
ok('SW 5.356', sw.includes("SW_VERSION = '5.356'"));
ok('index cache-bust 5.356', index.includes('apex-core.js?v=5.356') && index.includes('apex-study.js?v=5.356'));
ok('v5.355 notifications carried', sw.includes('v5.355 Fariss: notifications fixed') && core.includes('v5.355') || study.includes('v5.355'));
console.log(`help-v5356: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
