// Logic audit v5.419: quota, key-not-killed, offline lens, audio restore.
// Static + pure checks, no Gemini requests.
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name); } };

const ai = read('apex-ai.js'), vt = read('apex-vt-max.js'), lens = read('apex-term-lens.js'),
  audio = read('audio-lecture.js'), gen = read('scripts/gen-precache.mjs');

ok('lite limit is Fariss 5/min 500/day', /lite: \{ rpm: 5, rpd: 500, gap: 12500 \}/.test(ai));
ok('403 quota classified rate/daily not dead', /st === 403 && \/quota/.test(ai) && ai.includes("return info.perDay ? 'daily' : 'rate'"));
ok('403 permission is perm never dead', ai.includes("? 'model' : 'perm'"));
ok('perm message says key not dead', ai.includes('المفتاح ما مات ولا اتحذف'));
ok('perm not retried in callModel', ai.includes("e.gemClass === 'perm' ||"));
ok('daily stop before request 501', ai.includes('rlDayCount(ck(pick.id)).count >= rpd'));
ok('chunked retry excludes quota/perm', ai.includes("['daily', 'rate', 'perm', 'dead', 'budget'].includes(e.gemClass"));
ok('chunk cache key includes model+types', ai.includes("(types || []).join(',')"));
ok('vt 403 permission is perm', vt.includes("return 'perm'; // permission/project: key not dead"));
ok('vt quota day is Pacific', vt.includes("timeZone: 'America/Los_Angeles'"));
ok('lens no network on pointerdown', !/pointerdown[\s\S]{0,300}ensureData\(\)/.test(lens.split('pointerup')[0].split('pointerdown')[1] || ''));
ok('lens chunk failure honest + retry', lens.includes('dataComplete = failed === 0') && lens.includes('if (!dataComplete) dataP = null'));
ok('genScript assigns paid text', audio.includes('c.script = body; c.parts = chunkText(body, PART)'));
ok('ttsRun/gKeys/poolStat defined', /async function ttsRun/.test(audio) && /function gKeys/.test(audio) && /function poolStat/.test(audio));
ok('tts 403 is perm not invalid', audio.includes("slot.dead = 'perm'"));
ok('tts pacing 5/min per key via central gate', read('apex-gemini-gate.js').includes('rpm: 5, rpd: 500') && read('index.html').indexOf('apex-gemini-gate.js') < read('index.html').indexOf('apex-ai.js'));
ok('precache lists lens+chunks+new modules', ['apex-term-lens.js','apex-terms-anatomy.js','apex-terms-misc.js','apex-vt-max.js','apex-notes-max.js'].every((f) => gen.includes(f)));

console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
