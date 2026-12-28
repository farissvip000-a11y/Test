// v5.419 Gemini-logic regression. NO key, NO network: pure functions
// extracted from source + source assertions on the wiring.
import fs from 'node:fs';
import assert from 'node:assert';
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ai = read('apex-ai.js'), ph = read('apex-phase3.js'), au = read('audio-lecture.js'),
  vt = read('apex-vt.js'), vm = read('apex-vt-max.js'), gen = read('apex-generate.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const fnSrc = (src, name) => { // extract one function by brace matching
  const i = src.indexOf('function ' + name); assert.ok(i >= 0, name + ' exists');
  let d = 0; for (let j = src.indexOf('{', i); j < src.length; j++) {
    if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) return src.slice(i, j + 1);
  } throw new Error('unbalanced ' + name);
};

// 1) 500/day is Flash 3.5 Lite ONLY (Fariss); 3.1 Lite / TTS / other = 20
{
  const lim = ai.match(/const GEM_LIMITS = \{[^}]+\}[^;]*;/)[0];
  const forFn = ai.match(/const geminiLimitsFor = [^;]+;/)[0];
  const geminiLimitsFor = eval(lim + forFn + '; geminiLimitsFor');
  ok(geminiLimitsFor('gemini-3.5-flash-lite').rpd === 500, '3.5 lite 500/day');
  ok(geminiLimitsFor('gemini-3.5-flash-lite').rpm === 5, '3.5 lite 5/min');
  ok(geminiLimitsFor('gemini-3.1-flash-lite').rpd === 20, '3.1 lite is NOT 500');
  ok(geminiLimitsFor('gemini-3.8-flash-lite-tts').rpd === 20, 'tts lite is NOT 500');
  ok(geminiLimitsFor('gemini-3.8-flash').rpd === 20, '3.8 flash 20/day');
}

// 2) attempt budget: spend-before-fire, hard stop at zero, honest count
{
  const mkGemErr = (cls, info) => { const e = new Error(cls); e.gemClass = cls; return e; };
  const aiMsg = (ar) => ar;
  const src = ai.slice(ai.indexOf('const gemAttemptBudget'), ai.indexOf('/* Per-model daily count'));
  const { gemAttemptBudget, gemSpend } = eval(src + '; ({ gemAttemptBudget, gemSpend })');
  const b = gemAttemptBudget(2);
  gemSpend(b); gemSpend(b);
  ok(b.used === 2 && b.left === 0, 'budget counts fired attempts');
  let threw = null; try { gemSpend(b); } catch (e) { threw = e; }
  ok(threw && threw.code === 'budget' && threw.local === true, 'zero budget fires nothing');
  ok(/المفتاح سليم/.test(threw.message), 'budget stop says key is fine');
  gemSpend(null); gemSpend(undefined); n++; // no budget object = no crash (gate still caps)
}

// 3) 403 quota/permission NEVER dead (phase3 classifier, real function)
{
  const KEY_STEPS = 'steps';
  const classifyGeminiError = eval(fnSrc(ph, 'classifyGeminiError') + '; classifyGeminiError');
  ok(classifyGeminiError({ status: 403, message: 'PERMISSION_DENIED' }).kind === 'perm', '403 perm not dead');
  ok(classifyGeminiError({ gemClass: 'daily', status: 403 }).kind === 'quota-daily', '403 daily not dead');
  ok(classifyGeminiError({ gemClass: 'perm', code: 'auth' }).kind === 'perm', 'perm beats auth code');
  ok(classifyGeminiError({ status: 401, message: 'x' }).kind === 'dead', '401 dead');
  ok(classifyGeminiError({ status: 403, message: 'API_KEY_INVALID' }).kind !== 'perm', 'invalid-key signal not perm');
  ok(/ما مات/.test(classifyGeminiError({ status: 403, message: 'PERMISSION_DENIED' }).ar), 'perm message: key not dead');
}

// 4) plan: exactly one paid attempt, impossible/past/duplicate dates rejected
{
  ok(ph.includes('gemBudget: { left: 1, used: 0 }'), 'plan request budget = 1 attempt');
  const freeMinutesByWeekday = eval(fnSrc(ph, 'freeMinutesByWeekday') + '; freeMinutesByWeekday');
  const isRealDate = eval(fnSrc(ph, 'isRealDate') + '; isRealDate');
  const validatePlan = eval(fnSrc(ph, 'validatePlan') + '; validatePlan');
  const rec = { start: '2027-01-04', weeks: 2, freeHours: [4, 4, 4, 4, 4, 4, 4],
    subjects: [{ name: 'Anatomy', exam: '2027-01-15' }] };
  const sess = [{ subject: 'Anatomy', task: 'bones', minutes: 60 }];
  ok(validatePlan({ days: [{ date: '2027-02-30', sessions: sess }] }, rec, { today: '2027-01-04' }).ok === false, 'impossible date rejected');
  ok(validatePlan({ days: [{ date: '2027-01-03', sessions: sess }] }, rec, { today: '2027-01-04' }).ok === false, 'past date rejected');
  const dup = validatePlan({ days: [{ date: '2027-01-05', sessions: sess }, { date: '2027-01-05', sessions: sess }] }, rec, { today: '2027-01-04' });
  ok(dup.violations.some((v) => /مكرر/.test(v)), 'duplicate day flagged');
  ok(isRealDate('2027-02-29') === false && isRealDate('2028-02-29') === true, 'leap-year reality');
}

// 5) generateChunked keeps successes, declares partial, dedupes
{
  const assembleChunkedResults = eval(fnSrc(ai, 'assembleChunkedResults') + '; assembleChunkedResults');
  const r = assembleChunkedResults([[{ front: 'a' }, { front: 'b' }], null, [{ front: 'a' }, { front: 'c' }]], [2], 10, (it) => it.front);
  ok(r.length === 3 && r.partial === true && r.failedChunks[0] === 2, 'partial kept + declared');
  ok(r.succeededParts === 2 && r.parts === 3, 'part counts honest');
  ok(ai.includes("gemAttemptBudget(8)") && ai.includes('attempt < 3'), 'chunk budget 8, attempts 3');
  ok(ai.includes("|sub' + depth"), 'successful split-half cached');
}

// 6) wiring: one budget per action everywhere, no double counting
ok(ai.includes('gemAttemptBudget(6)') && ai.includes('opts.gemBudget.left > 0 ? 1 : 0'), 'callModel budget 6, max 1 extra retry');
ok(!ai.includes('rlRefund(') && !ai.includes('Object.assign(RL.gemini'), 'no refund, no global RL mutation');
ok(!/await rlReserve\(ck\(pick/.test(ai), 'pool does not double-reserve (gate paces)');
ok(ai.includes("['dead', 'daily', 'rate', 'perm']") && ai.includes('bud.left > 0'), 'perm rotates key inside budget');
ok(ai.includes("e0.gemClass === 'dead' || (!isGem"), 'markKeyDead only on real dead');
ok(gen.includes('a.gemFetch(raw') && gen.includes('jobBud') && gen.includes('gemAttemptBudget(6)'), 'generate delegates to central gemFetch with job budget');
ok(gen.includes("e.gemClass === 'retry' || e.status >= 500"), 'TTS model fallback only on server-busy');
ok(au.includes('HELD_AUDIO') && au.includes('held.push') && au.includes('queue.push(job)'), 'audio held + requeue to another key');
ok(!au.includes('bumpUsage') && au.includes('usageForKey'), 'audio counter = central gate, no UTC double count');
ok(vt.includes('slot.rest = true') && vt.includes("kind === 'perm'"), 'vt perm/daily rest, not dead');
ok(vt.includes('e.gemClass || e.code'), 'vt preserves gemClass');
ok(vm.includes("code === 'perm'") && vm.includes('DEPRECATED for live paths'), 'vt-max perm class + pace deprecated');
ok(ai.includes('localSlideStyle') && ai.includes('ZERO Gemini requests for styling'), 'slide style local first');
ok(ai.includes("'card-gen-' + _hashStr") && ai.includes('⚠️ جزئي: حُفظ'), 'studio save dedupe + partial declared');

console.log('gemini-logic-v5419: ALL PASS (' + n + ' assertions)');
