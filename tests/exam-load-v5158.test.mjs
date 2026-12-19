// v5.158: exam-load simulator + backlog relief (pure logic + wiring).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const D = createRequire(import.meta.url)('../apex-decisive.js');
const DAY = 86400000, NOW = Date.UTC(2026, 11, 19, 12);
const card = (id, over = {}) => ({ id, state: 'review', due: NOW, interval: 7, lapses: 0, ...over });

test('simulator projects due load to exam and flags overload', () => {
  const cards = Array.from({ length: 400 }, (_, i) => card('c' + i, { due: NOW - 3 * DAY }));
  const r = D.examLoadSimulator({ cards, now: NOW, examDate: '2027-01-18', dailyMinutes: 60, newPerDay: 0 });
  assert.equal(r.valid, true); assert.equal(r.backlog, 400);
  assert.equal(r.days[0].reviews, 400); assert.ok(r.days[0].minutes > 60);
  assert.ok(r.overloadDays >= 1); assert.match(r.verdict, /خفّف|زد/);
  assert.match(r.assumptions.model, /لا تنبؤ بدرجة/);
});
test('scenarios: pausing new never increases peak; recommendation fits budget', () => {
  const cards = [...Array.from({ length: 100 }, (_, i) => card('r' + i)),
    ...Array.from({ length: 600 }, (_, i) => card('n' + i, { state: 'new', interval: 0 }))];
  const r = D.examLoadSimulator({ cards, now: NOW, examDate: '2027-02-17', dailyMinutes: 90, newPerDay: 30 });
  const [pause, , current] = r.scenarios;
  assert.ok(pause.peakMinutes <= current.peakMinutes);
  assert.ok(r.recommendedNewPerDay >= 0 && r.recommendedNewPerDay <= 500);
  const check = D.examLoadSimulator({ cards, now: NOW, examDate: '2027-02-17', dailyMinutes: 90, newPerDay: r.recommendedNewPerDay });
  assert.ok(check.peakMinutes <= 90 || r.recommendedNewPerDay === 0);
});
test('simulator rejects past exam, ignores suspended/buried, caps horizon', () => {
  assert.equal(D.examLoadSimulator({ cards: [], now: NOW, examDate: '2026-12-01' }).valid, false);
  const cards = [card('s', { suspended: 1, due: NOW - DAY }), card('b', { buriedUntil: NOW + DAY, due: NOW - DAY })];
  const r = D.examLoadSimulator({ cards, now: NOW, examAt: NOW + 400 * DAY, newPerDay: 0 });
  assert.equal(r.backlog, 0); assert.equal(r.horizonDays, 365);
});
test('relief spreads overdue under cap, riskiest stay today, undo restores', () => {
  const cards = Array.from({ length: 250 }, (_, i) =>
    card('c' + i, { due: NOW - (i + 2) * DAY, lapses: i === 249 ? 9 : 0 }));
  cards.push(card('new1', { state: 'new', due: NOW - 9 * DAY }), card('sus', { suspended: 1, due: NOW - 9 * DAY }));
  const plan = D.backlogReliefPlan({ cards, now: NOW, dailyCap: 60 });
  assert.equal(plan.totalOverdue, 250); assert.equal(plan.staysToday, 60);
  assert.equal(plan.moved, 190); assert.deepEqual(plan.perDay, [60, 60, 60, 60, 10]);
  assert.ok(!plan.updates.some((u) => u.id === 'c249'), 'highest lapses stays today');
  assert.ok(!plan.updates.some((u) => u.id === 'new1' || u.id === 'sus'));
  const moved = D.applyReliefToCards(cards, plan);
  assert.ok(moved.every((c) => c.id === 'new1' || c.id === 'sus' || c.due >= NOW - 3600000 || plan.updates.every((u) => u.id !== c.id)));
  const back = D.undoRelief(moved, plan);
  assert.deepEqual(back.map((c) => c.due), cards.map((c) => c.due));
  assert.equal(cards[0].due, NOW - 2 * DAY, 'input untouched');
});
test('wiring: version, UI mount inside today, no AI/network in new code', () => {
  assert.equal(D.VERSION, '5.160');
  const src = readFileSync(new URL('../apex-decisive.js', import.meta.url), 'utf8');
  assert.match(src, /mountExamLoad\(host, data, state, save\)/);
  assert.match(src, /محاكي عبء الامتحان وتخفيف المتأخرات/);
  const slice = src.slice(src.indexOf('examLoadSimulator'), src.indexOf('trustAudit'));
  assert.doesNotMatch(slice, /fetch\(|XMLHttpRequest|gemini/i);
  const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(idx, /apex-decisive\.js\?v=5\.160/);
  assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /apex-27-v5\.160/);
});
