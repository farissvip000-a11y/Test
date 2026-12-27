import { readFileSync } from 'node:fs';
const idx=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const lib=readFileSync(new URL('../apex-library.js',import.meta.url),'utf8');
const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
const checks=[
 ['lite detection',idx.includes('window.APEX_LITE')&&idx.includes("classList.add('apex-lite')")],
 ['lite css kills backdrop',idx.includes('html.apex-lite')&&idx.includes('backdrop-filter:none!important')],
 ['lite video filter off',lib.includes('if (window.APEX_LITE) { enh = false; sharp = false; }')],
 ['lite pdf budget',lib.includes('6000000')&&lib.includes('Math.min(window.devicePixelRatio || 1, 1.5)')],
 ['lite ppt margin+motion',lib.includes("window.APEX_LITE ? '50% 0px'")&&lib.includes('if (window.APEX_LITE) return false')],
 ['lecture save throttled',lib.includes('if(n-_ls>10000)')],
 ['sw 5.416',sw.includes("SW_VERSION = '5.416'")],
];
let fail=0; for(const [n,ok] of checks){console.log((ok?'PASS':'FAIL'),n); if(!ok)fail++;}
if(fail)process.exit(1); console.log('players-lite-v5416: PASS');
