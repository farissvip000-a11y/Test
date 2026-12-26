import fs from 'node:fs';
import assert from 'node:assert';
const core = fs.readFileSync(new URL('../apex-core.js', import.meta.url), 'utf8');
const lib = fs.readFileSync(new URL('../apex-library.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const idx = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
// router module must import getLang + toast (v5.410 split button used both unimported -> home crash)
const router = core.slice(core.indexOf("__d['js/router.js']"), core.indexOf("__d['js/services/i18n.js']"));
assert.match(router, /const \{ getLang \} = __r\('js\/services\/i18n\.js'\)/, 'router imports getLang');
assert.match(router, /const \{ toast \} = __r\('js\/components\/ui\.js'\)/, 'router imports toast');
assert.match(router, /try \{ ensureSplitButton\(fresh\); \} catch/, 'split-button fault cannot kill section');
// pdf-viewer getLang import
const pdf = lib.slice(lib.indexOf("__d['js/features/library/pdf-viewer.js']"), lib.indexOf("__d['js/features/lectures/lectures.js']"));
assert.match(pdf, /const \{ t, getLang \} = __r\('js\/services\/i18n\.js'\)/, 'pdf-viewer imports getLang');
assert.ok(sw.includes("SW_VERSION = '5.411'"), 'SW 5.411');
assert.ok(idx.includes('apex-core.js?v=5.411') && idx.includes('apex-library.js?v=5.411'), 'index queries bumped');
console.log('getlang-home-v5411 PASS');
