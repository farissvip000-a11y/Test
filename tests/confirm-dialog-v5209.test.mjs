// v5.210: live phone error "confirmDialog is not defined" in slide generation.
// ai-actions used confirmDialog 4x but never imported it. Audit EVERY module:
// any ui export called must be imported or locally defined in that module.
import fs from 'node:fs'; import assert from 'node:assert';
const html = fs.readFileSync('index.html', 'utf8');
const sw = fs.readFileSync('service-worker.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// all inline scripts parse
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((x) => x.trim());
scripts.forEach((code, i) => { try { new Function(code); } catch (e) { throw new Error('script ' + i + ': ' + e.message); } });
ok(scripts.length >= 10, 'scripts parse');

// split bundle into modules
const re = /__d\['([^']+)'\] = function\(exports\)\{/g; let m; const mods = [];
while ((m = re.exec(html))) mods.push({ name: m[1], start: m.index });
mods.forEach((mod, i) => { mod.body = html.slice(mod.start, mods[i + 1] ? mods[i + 1].start : html.length); });
ok(mods.length >= 40, 'modules found: ' + mods.length);

// ui exports
const ui = mods.find((x) => x.name === 'js/components/ui.js');
const uiExports = [...ui.body.matchAll(/Object\.defineProperty\(exports,'(\w+)'/g)].map((x) => x[1]);
ok(uiExports.includes('confirmDialog'), 'ui exports confirmDialog');

// every confirmDialog user imports it (or defines it)
let confirmUsers = 0;
for (const mod of mods) {
  const uses = (mod.body.match(/\bconfirmDialog\s*\(/g) || []).length;
  if (!uses) continue;
  confirmUsers++;
  const imported = /const \{[^}]*\bconfirmDialog\b[^}]*\} = __r\('js\/components\/ui\.js'\)/.test(mod.body);
  const defined = /function confirmDialog\s*\(/.test(mod.body);
  ok(imported || defined, mod.name + ' uses confirmDialog x' + uses + ' without import');
}
ok(confirmUsers >= 11, 'confirmDialog modules audited: ' + confirmUsers); // v5.256: wblesson module removed (was 12)

// general: no ui export called unimported (excluding __r('...ui.js').name() form)
for (const mod of mods) {
  if (mod.name === 'js/components/ui.js') continue;
  for (const name of uiExports) {
    const body = mod.body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
      .replace(new RegExp("__r\\('js/components/ui\\.js'\\)\\." + name + "\\s*\\(", 'g'), '');
    if (!new RegExp('\\b' + name + '\\s*\\(').test(body)) continue;
    const imported = new RegExp('const \\{[^}]*\\b' + name + '\\b[^}]*\\} = __r\\(').test(mod.body);
    const defined = new RegExp('(function ' + name + '\\s*\\(|const ' + name + '\\s*=|let ' + name + '\\s*=)').test(mod.body);
    ok(imported || defined, mod.name + ' calls ' + name + '() unimported');
  }
}
ok(true, 'all ui exports audited across modules');

// the exact broken module + its 4 slide-generation prompts
const aiActions = mods.find((x) => x.name === 'js/features/ai/ai-actions.js');
ok(/const \{ toast, modal, confirmDialog \} = __r\('js\/components\/ui\.js'\)/.test(aiActions.body), 'ai-actions imports confirmDialog');
const seg = html.slice(html.indexOf('async function aiSlides'), html.indexOf('const LAYOUT_NAME'));
ok((seg.match(/askConfirm\(/g) || []).length === 4, '4 slide prompts via askConfirm (v5.210)');
ok((seg.match(/\{ danger: false \}/g) || []).length === 4, 'continue prompts are not danger-red');
ok(html.includes('const askConfirm') && html.includes('window.confirm(msg)'), 'askConfirm native fallback only');

// external lazy file that uses it imports it too
// v5.256: whiteboard.js removed entirely (owner decision 2026-12-21) — its confirmDialog import assertion is retired.
ok(!fs.existsSync('whiteboard.js'), 'whiteboard.js removed in v5.256');

// version + cache bust
ok(html.includes("APP_VERSION = '5.210'") && sw.includes('apex-27-v5.210'), 'version 5.210');
ok(!html.includes('?v=5.208'), 'no stale 5.208 asset queries');
console.log(n + '/' + n + ' confirm-dialog v5.210');
