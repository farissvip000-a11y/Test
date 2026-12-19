import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const bridge=fs.readFileSync(new URL('../apex-bridge.js',import.meta.url),'utf8');
const video=fs.readFileSync(new URL('../video-translator.js',import.meta.url),'utf8');
const audio=fs.readFileSync(new URL('../audio-lecture.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../apex-design.css',import.meta.url),'utf8');
test('mailbox (Issues) send stays inside APEX, no wa number UI',()=>{
  assert.match(bridge,/createGitHubIssuesAdapter/); assert.match(bridge,/mailboxSend/); assert.doesNotMatch(bridge,/contents\//);
  assert.doesNotMatch(bridge,/رقم واتساب زولاي \(دولي\)/);
  assert.match(bridge,/https:\/\/wa\.me\/hatch\/link/);
  assert.match(bridge,/awaiting/); assert.match(bridge,/مسح التوكن/);
  assert.doesNotMatch(bridge,/github_pat_[A-Za-z0-9_]{20,}|ghp_[A-Za-z0-9]{20,}/); // secret-scan regex literals are not secrets
});
test('media QA pure functions wired',()=>{
  assert.match(video,/function cueQuality/); assert.match(video,/جودة التوقيت/);
  assert.match(audio,/function transcriptQuality/);
});
test('design tour existing surfaces',()=>{
  assert.match(css,/v5\.145 comprehensive design tour/);
  assert.match(css,/prefers-reduced-motion/);
});
test('PDF reader phone + mini timer',()=>{
  const index=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(index,/pdf-more-tools/); assert.match(index,/pdf-doc-title/);
  assert.match(css,/max-width:600px[\s\S]*pdf-bar\{flex-wrap:nowrap/);
  assert.match(index,/apex_float_mini/); assert.match(index,/fp-root\.mini/);
});
