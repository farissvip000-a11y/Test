import fs from 'node:fs'; import assert from 'node:assert';
const ai=fs.readFileSync('apex-ai.js','utf8'), ov=fs.readFileSync('apex-anatomy-overlay.js','utf8'), lib=fs.readFileSync('apex-library.js','utf8'), idx=fs.readFileSync('index.html','utf8');
assert(ai.includes("opts.remember === false")&&ai.includes('fariss_ai_skey_'),'session keys all providers');
assert(ov.includes('S._lastSig')&&ov.includes('devicePixelRatio || 1, 2)'),'overlay dirty render + DPR2');
assert(lib.includes('PAGE_CACHE_BYTES = 96'),'pdf cache byte budget');
assert(!idx.includes("frame-src 'self' https:\"")&&idx.includes('youtube-nocookie'),'frame-src tightened');
console.log('p1-fixes PASS 4/4');
