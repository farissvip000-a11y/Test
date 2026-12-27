import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../apex-generate.js', import.meta.url), 'utf8');
const code = src.slice(src.indexOf('  function gmFetch('), src.indexOf('  function gmErr('));
const run = async (statuses) => {
  const used = [];
  const fetch = async (u, o) => { const k = o.headers['x-goog-api-key']; used.push(k); const s = statuses[k]; return { ok: s === 200, status: s, clone: () => ({ text: async () => '' }) }; };
  const gmFetch = new Function('fetch', code + 'return gmFetch;')(fetch);
  const res = await gmFetch(Object.keys(statuses).join(','), 'u', { headers: {} });
  return { used, status: res.status };
};
test('429 rotates to the next key', async () => assert.deepEqual(await run({ a: 429, b: 200 }), { used: ['a', 'b'], status: 200 }));
test('bad request does not burn other keys', async () => assert.deepEqual(await run({ a: 400, b: 200 }), { used: ['a'], status: 400 }));
test('backup never collects the Muse link', () => assert.match(readFileSync(new URL('../apex-study.js', import.meta.url), 'utf8'), /!lsPrivate\(k, v\) && v\.length/));
