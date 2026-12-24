import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../mind-studio.html',import.meta.url),'utf8');
const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
let pass=0,fail=0;const t=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL')+' '+n)};
t('hero header',html.includes('ms-hero')&&html.includes('خرائطي الذهنية'));
t('stats',html.includes('statMaps')&&html.includes('statNodes'));
t('maps before templates',html.indexOf('id="mapList"')<html.indexOf('id="tplGrid"'));
t('no guide banner/badge',!html.includes('guide-card')&&!html.includes('جرّب الرحلات الخمس</b>'));
t('guide still reachable',html.includes('data-act="guide"'));
t('map thumbs+actions',html.includes('map-thumb')&&html.includes('map-actions')&&html.includes('data-act="openMap"')&&html.includes('data-act="dupMap"')&&html.includes('data-act="delMap"'));
t('new map+search kept',html.includes('data-act="newMap"')&&html.includes('id="mapSearch"'));
t('templates kept',html.includes('data-act="template"'));
t('sw 5.340',sw.includes("SW_VERSION = '5.340'"));
console.log(pass+'/'+(pass+fail));process.exit(fail?1:0);
// appended checks run via second file below
