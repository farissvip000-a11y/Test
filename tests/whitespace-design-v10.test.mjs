// whitespace-design-v10 — Fariss 2027-01-01: apply Instagram reel
// DhnRKwntURs «مش كل مساحة لازم نعبيها» accurately on Test.
// Guards: spacing scale present, card/grid/toolbar breathing room,
// quiet secondary elements, NO hiding/removing controls, anatomy
// stage excluded (model keeps maximal area), touch never shrinks.
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../apex-ui-v5419.css', import.meta.url), 'utf8');
const sec = css.slice(css.indexOf('26) whitespace-first'), css.indexOf('27) Magic UI'));
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name); };
t('section present', sec.length > 500);
t('8pt spacing scale', /--ws-1:8px;--ws-2:16px;--ws-3:24px;--ws-4:32px/.test(sec));
t('page gutter 28 / section 28', /--ws-gutter:28px;--ws-section:28px/.test(sec));
t('card padding 24', /\.card\{padding:var\(--ws-3\)\}/.test(sec));
t('grid gap 20', /\.grid\{gap:20px\}/.test(sec));
t('toolbar breathing', /\.toolbar\{gap:12px;margin-bottom:20px\}/.test(sec));
t('list-item roomier', /\.list-item\{min-height:60px;padding:16px;gap:14px\}/.test(sec));
t('text breathes 1.65', /p\{line-height:1\.65/.test(sec));
t('quiet chips/badges (no shadow)', /\.chip[^{]*\{box-shadow:none\}/.test(sec));
t('quiet secondary buttons', /\.btn\.secondary[^{]*\{box-shadow:none\}/.test(sec));
t('anatomy excluded', (sec.match(/body:not\(\.anatomy-route\)/g) || []).length >= 10);
t('nothing hidden', !/display\s*:\s*none/.test(sec));
t('nothing removed (no visibility/opacity hide)', !/visibility\s*:\s*hidden|opacity\s*:\s*0[;}]/.test(sec));
t('touch not shrunk (no min-height <48 set)', ![...sec.matchAll(/min-height:(\d+)px/g)].some(m => +m[1] < 48));
t('phone gutter 16', /@media\(max-width:430px\)[\s\S]*--ws-gutter:16px/.test(sec));
console.log(`whitespace-design ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
