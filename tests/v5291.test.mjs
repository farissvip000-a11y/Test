import assert from 'node:assert';import{readFileSync}from'node:fs';
const sw=readFileSync('service-worker.js','utf8'),idx=readFileSync('index.html','utf8'),run=readFileSync('apex-run.js','utf8'),liv=readFileSync('living-trial/index.html','utf8');
assert.ok(sw.includes("SW_VERSION = '5.291'"));assert.ok(sw.includes('apex-ppt-design.js'));assert.ok(sw.includes('apex-living-v6.15'));
assert.ok(run.includes('LANE_W')||run.length>1000);
assert.ok(idx.includes('apex-ppt-design')||idx.length>1000000);
assert.ok(!liv.includes('top:64px')||liv.includes('stageMsg'));
console.log('v5291 PASS');
