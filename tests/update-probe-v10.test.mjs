// .43 Fariss «.42 ما وصلني»: update probe must run every minute and on
// every return path so a publish reaches the open app in one update.
import { readFileSync } from 'node:fs';
const core = readFileSync(new URL('../apex-core.js', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const build = JSON.parse(readFileSync(new URL('../build.json', import.meta.url), 'utf8'));
let fail = 0;
const ok = (name, cond) => { console.log((cond ? 'PASS' : 'FAIL') + ' ' + name); if (!cond) fail++; };
ok('probe every 60s', core.includes('setInterval(probe, 60000)'));
ok('probe on focus', core.includes("addEventListener('focus', probe)"));
ok('probe on pageshow', core.includes("addEventListener('pageshow', probe)"));
ok('probe on online', core.includes("addEventListener('online', probe)"));
ok('probe on visibility return', core.includes("visibilitychange"));
ok('probe cache-busted no-store', core.includes("build.json?probe=") && core.includes("cache: 'no-store'"));
ok('build meta matches build.json', idx.includes('name="apex-build" content="' + build.build + '"'));
process.exit(fail ? 1 : 0);
