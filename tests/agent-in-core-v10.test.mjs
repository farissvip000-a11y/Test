// Regression: Fariss screenshot 2026-12-31 (build 10.20261231.3) — home died
// with «module not found js/services/agent.js». Root cause: agent was defined
// only in apex-ai.js (loaded after apex-core.js); a missing/stale ai bundle in
// cache killed the home section. Agent's deps are all core modules, so the
// definition must live in apex-core.js and never only in apex-ai.js.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

const core = readFileSync(new URL('../apex-core.js', import.meta.url), 'utf8');
const ai = readFileSync(new URL('../apex-ai.js', import.meta.url), 'utf8');
const defined = (src) => new Set([...src.matchAll(/__d\['([^']+)'\]/g)].map((m) => m[1]));
const coreDefs = defined(core);

assert.ok(coreDefs.has('js/services/agent.js'), 'agent.js must be defined in apex-core.js');
assert.ok(ai.includes('agent-guard') && ai.includes("if (!__d['js/services/agent.js'])"), '.7 mixed-cache guard copy must exist in apex-ai.js');

// Every module agent.js requires at factory time must be a core module,
// so home renders even if apex-ai.js never arrives.
const agentSrc = core.slice(core.indexOf("__d['js/services/agent.js']"));
const agentRefs = [...agentSrc.matchAll(/__r\('([^']+)'\)/g)].map((m) => m[1]);
for (const ref of new Set(agentRefs)) {
  assert.ok(coreDefs.has(ref), `agent dep ${ref} must be defined in apex-core.js`);
}

// The home/today module's service deps must all resolve from core alone.
const todaySrc = core.slice(core.indexOf("__d['js/features/today/today.js']"), core.indexOf("__d['js/features/brain/brain.js']"));
for (const ref of new Set([...todaySrc.matchAll(/__r\('([^']+)'\)/g)].map((m) => m[1]))) {
  assert.ok(coreDefs.has(ref), `today dep ${ref} must be defined in apex-core.js`);
}
console.log('agent-in-core-v10 PASS');
