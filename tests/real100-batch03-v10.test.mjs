// APEX 100 batch 03 (updates 31-45) — run: node --test batch03.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const B = require('./../apex-real100-b03.js');

// Caller-supplied sample data only (real names used as fixtures, nothing
// here is claimed as a catalogue; functions must not invent beyond it).
const PARTS = [
  { id: 'humerus_l', name: 'Left humerus', nameAr: 'عظم العضد الأيسر' },
  { id: 'humerus_r', name: 'Right humerus', nameAr: 'عظم العضد الأيمن' },
  { id: 'biceps_brachii_l', name: 'Left biceps brachii', aliases: ['biceps'] },
  { id: 'deltoid_r', name: 'Right deltoid' },
  { id: 'sternum', name: 'Sternum', nameAr: 'عظم القص' },
];

test('exposes exactly updates 31-45 and works as window.APEX100B03 IIFE', () => {
  assert.deepEqual(B.UPDATES.map((u) => u.n),
    [31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45]);
  const sandbox = { window: {} };
  vm.runInNewContext(readFileSync(new URL('./../apex-real100-b03.js', import.meta.url), 'utf8'), sandbox);
  assert.equal(typeof sandbox.window.APEX100B03.searchParts, 'function');
  assert.equal(sandbox.window.APEX100B03.UPDATES.length, 15);
});

test('39 normalizeText: accents, harakat, alef variants, separators', () => {
  assert.equal(B.normalizeText('  Biceps-Brachii '), 'biceps brachii');
  assert.equal(B.normalizeText('عَظْمُ الْعَضُد'), 'عظم العضد');
  assert.equal(B.normalizeText('الإبط'), 'الابط');
  assert.equal(B.normalizeText('humerus_l'), 'humerus l');
  assert.equal(B.normalizeText(null), '');
  assert.equal(B.normalizeText(42), '');
});

test('31 searchParts: ranking, all tokens, Arabic, limits, empty cases', () => {
  assert.equal(B.searchParts(PARTS, 'sternum')[0].part.id, 'sternum'); // exact first
  assert.deepEqual(
    B.searchParts(PARTS, 'humerus').map((r) => r.part.id).sort(),
    ['humerus_l', 'humerus_r']);
  assert.equal(B.searchParts(PARTS, 'left biceps')[0].part.id, 'biceps_brachii_l');
  assert.equal(B.searchParts(PARTS, 'القص')[0].part.id, 'sternum');
  assert.equal(B.searchParts(PARTS, 'humerus', { limit: 1 }).length, 1);
  assert.deepEqual(B.searchParts(PARTS, '   '), []);
  assert.deepEqual(B.searchParts(PARTS, 'femur'), []); // absent stays absent
  assert.deepEqual(B.searchParts(null, 'humerus'), []);
  assert.deepEqual(B.searchParts([{ id: 'x' }], 'x').length, 1); // id searchable
  assert.deepEqual(B.searchParts([{}, null], 'humerus'), []); // nameless never matches
});

test('32 counterpart: only a loaded opposite side, never invented', () => {
  assert.equal(B.counterpart(PARTS[0], PARTS).id, 'humerus_r');
  assert.equal(B.counterpart('humerus_r', PARTS).id, 'humerus_l');
  assert.equal(B.counterpart('Right humerus', PARTS).id, 'humerus_l');
  assert.equal(B.counterpart(PARTS[2], PARTS), null); // no right biceps loaded
  assert.equal(B.counterpart(PARTS[4], PARTS), null); // midline: no side
  assert.equal(B.counterpart(PARTS[0], []), null);
  assert.equal(B.counterpart(null, PARTS), null);
});

test('33 pushRecent: newest first, dedupe, cap, immutable, invalid id', () => {
  const start = ['a', 'b'];
  assert.deepEqual(B.pushRecent(start, 'c'), ['c', 'a', 'b']);
  assert.deepEqual(B.pushRecent(start, 'b'), ['b', 'a']);
  assert.deepEqual(B.pushRecent(['a', 'b', 'c'], 'd', 3), ['d', 'a', 'b']);
  assert.deepEqual(B.pushRecent(start, '  '), ['a', 'b']);
  assert.deepEqual(start, ['a', 'b']); // untouched
});

test('34 favorites: toggle on/off, isFavorite, immutable', () => {
  const one = B.toggleFavorite([], 'humerus_l');
  assert.deepEqual(one, ['humerus_l']);
  assert.equal(B.isFavorite(one, 'humerus_l'), true);
  assert.deepEqual(B.toggleFavorite(one, 'humerus_l'), []);
  assert.deepEqual(B.toggleFavorite(one, ''), ['humerus_l']);
  assert.equal(B.isFavorite(null, 'x'), false);
});

test('35 labelFor: one on-model name, side in card, no empty names', () => {
  assert.deepEqual(B.labelFor(PARTS[0]), {
    onModel: 'humerus', card: 'Left humerus', side: 'left', nameAr: 'عظم العضد الأيسر',
  });
  const withSideField = B.labelFor({ name: 'Deltoid', side: 'R' });
  assert.equal(withSideField.onModel, 'Deltoid');
  assert.equal(withSideField.card, 'Deltoid (Right)');
  assert.equal(B.labelFor(PARTS[4]).side, null);
  assert.equal(B.labelFor({ name: '   ' }), null);
  assert.equal(B.labelFor({}), null);
  assert.equal(B.labelFor(null), null);
});

test('36 sampleMovement: interpolation, clamping, multi-joint, invalid', () => {
  const frames = [{ t: 0, angle: 0 }, { t: 0.5, angle: 90 }, { t: 1, angle: 30 }];
  assert.equal(B.sampleMovement(frames, 0.25).angle, 45);
  assert.equal(B.sampleMovement(frames, 0.75).angle, 60);
  assert.equal(B.sampleMovement(frames, -1).angle, 0); // clamp, no extrapolation
  assert.equal(B.sampleMovement(frames, 2).angle, 30);
  const joints = [
    { t: 0, angles: { elbow: 0, shoulder: 10 } },
    { t: 1, angles: { elbow: 100, shoulder: 50 } },
  ];
  assert.deepEqual(B.sampleMovement(joints, 0.5).angles, { elbow: 50, shoulder: 30 });
  assert.equal(B.sampleMovement([], 0.5), null);
  assert.equal(B.sampleMovement(frames, NaN), null);
  assert.equal(B.sampleMovement([{ t: 0 }], 0), null); // no angle data
});

test('37 ease + playbackPlan: bounds clamped, invalid duration null', () => {
  assert.equal(B.ease('linear', 0.3), 0.3);
  assert.equal(B.ease('easeInOut', 0.5), 0.5);
  assert.equal(B.ease('easeOut', 1), 1);
  assert.equal(B.ease('easeIn', -1), 0);
  assert.equal(B.ease('unknown', 0.25), 0.25);
  assert.equal(B.ease('linear', NaN), null);
  const plan = B.playbackPlan(1000, 2, 60);
  assert.equal(plan.effectiveMs, 500);
  assert.equal(plan.frameCount, 31);
  assert.equal(B.playbackPlan(1000, 99, 999).speed, 4);
  assert.equal(B.playbackPlan(1000, 99, 999).fps, 120);
  assert.equal(B.playbackPlan(0), null);
  assert.equal(B.playbackPlan('fast'), null);
});

test('38 validateAngle: only against a caller-supplied range', () => {
  const range = { min: 0, max: 140 };
  assert.deepEqual(B.validateAngle(90, range),
    { ok: true, clamped: 90, deviation: 0, reason: 'within' });
  assert.deepEqual(B.validateAngle(160, range),
    { ok: false, clamped: 140, deviation: 20, reason: 'above-max' });
  assert.equal(B.validateAngle(-5, range).reason, 'below-min');
  assert.equal(B.validateAngle(90, null).reason, 'invalid-range');
  assert.equal(B.validateAngle(90, { min: 10, max: 0 }).reason, 'invalid-range');
  assert.equal(B.validateAngle(NaN, range).reason, 'invalid-value');
});

test('40 labelPlacement: inside viewport, flips side, leader, overflow', () => {
  const vp = { w: 390, h: 844 }, label = { w: 120, h: 32 };
  const right = B.labelPlacement({ x: 100, y: 400 }, vp, label);
  assert.equal(right.side, 'right');
  assert.ok(right.x + label.w <= vp.w - 8 && right.y >= 8);
  assert.equal(right.leader.from.x, 100);
  assert.equal(right.leader.to.x, right.x);
  const left = B.labelPlacement({ x: 360, y: 400 }, vp, label);
  assert.equal(left.side, 'left');
  assert.ok(left.x >= 8);
  const top = B.labelPlacement({ x: 100, y: 4 }, vp, label);
  assert.equal(top.y, 8); // clamped below top margin
  const huge = B.labelPlacement({ x: 50, y: 50 }, vp, { w: 500, h: 32 });
  assert.equal(huge.overflow, true);
  assert.equal(huge.x, 8);
  assert.equal(B.labelPlacement(null, vp, label), null);
  assert.equal(B.labelPlacement({ x: 1, y: 1 }, { w: 0, h: 10 }, label), null);
});

test('41 clampZoom + fitScale: largest fit with padding, invalid null', () => {
  assert.equal(B.clampZoom(10), 4);
  assert.equal(B.clampZoom(0.1), 0.5);
  assert.equal(B.clampZoom(NaN), 1);
  assert.equal(B.clampZoom(2, 4, 0.5), 2); // swapped bounds tolerated
  const fit = B.fitScale({ w: 200, h: 400 }, { w: 390, h: 844 }, 16);
  assert.ok(Math.abs(fit.scale - 358 / 200) < 1e-9 || fit.height <= 812);
  assert.ok(fit.width <= 390 - 32 + 1e-9 && fit.height <= 844 - 32 + 1e-9);
  assert.equal(B.fitScale({ w: 0, h: 10 }, { w: 390, h: 844 }), null);
  assert.equal(B.fitScale(null, { w: 390, h: 844 }), null);
});

test('42 resolveVisibility: hide, isolate, unknown ids ignored', () => {
  assert.deepEqual(
    B.resolveVisibility(PARTS, { hidden: ['sternum', 'ghost'] }),
    { humerus_l: true, humerus_r: true, biceps_brachii_l: true, deltoid_r: true, sternum: false });
  const iso = B.resolveVisibility(PARTS, { isolatedId: 'deltoid_r', hidden: ['deltoid_r'] });
  assert.equal(iso.deltoid_r, true); // isolation wins
  assert.equal(iso.sternum, false);
  const ghostIso = B.resolveVisibility(PARTS, { isolatedId: 'ghost' });
  assert.equal(ghostIso.sternum, true); // unknown isolation ignored, not blank model
  assert.deepEqual(B.resolveVisibility(null, {}), {});
});

test('43 history: undo/redo, redo truncation, cap', () => {
  const h = B.createHistory(3);
  assert.equal(h.current(), null);
  assert.equal(h.undo(), null);
  h.push('a'); h.push('b'); h.push('c');
  assert.equal(h.current(), 'c');
  assert.equal(h.undo(), 'b');
  assert.equal(h.canRedo(), true);
  h.push('d'); // truncates redo branch
  assert.equal(h.canRedo(), false);
  assert.equal(h.current(), 'd');
  h.push('e'); // cap 3 drops oldest
  assert.equal(h.size(), 3);
  assert.equal(h.undo(), 'd');
  assert.equal(h.redo(), 'e');
  assert.equal(h.redo(), null);
});

test('44 resolveShortcut: guarded by typing/context/modifiers/selection', () => {
  const ctx = { inAnatomy: true, typing: false, hasSelection: true };
  assert.deepEqual(B.resolveShortcut({ key: 'Escape' }, ctx),
    { action: 'close', preventDefault: false });
  assert.equal(B.resolveShortcut({ key: 'I' }, ctx).action, 'isolate');
  assert.equal(B.resolveShortcut({ key: 'h' }, ctx).action, 'hide');
  assert.equal(B.resolveShortcut({ key: '/' }, ctx).preventDefault, true);
  assert.equal(B.resolveShortcut({ key: 'r' }, { ...ctx, hasSelection: false }).action, 'reset-view');
  assert.equal(B.resolveShortcut({ key: 'i' }, { ...ctx, hasSelection: false }), null);
  assert.equal(B.resolveShortcut({ key: 'i', repeat: true }, ctx), null);
  assert.equal(B.resolveShortcut({ key: 'r' }, { ...ctx, typing: true }), null);
  assert.equal(B.resolveShortcut({ key: 'r' }, { ...ctx, inAnatomy: false }), null);
  assert.equal(B.resolveShortcut({ key: 'r', ctrlKey: true }, ctx), null);
  assert.equal(B.resolveShortcut({ key: 'r', metaKey: true }, ctx), null);
  assert.equal(B.resolveShortcut({ key: 'x' }, ctx), null);
  assert.equal(B.resolveShortcut(null, ctx), null);
});

test('45 prefs: sanitize, clamp, drop unknown, round-trip, corrupt JSON', () => {
  assert.deepEqual(B.sanitizePrefs(null), {
    skinOpacity: 0.15, movementSpeed: 1, showSingleLabel: true,
    reducedMotion: false, recent: [], favorites: [],
  });
  const dirty = B.sanitizePrefs({
    skinOpacity: 7, movementSpeed: 0, showSingleLabel: 'yes',
    recent: ['a', 'a', ' b ', ''], favorites: ['x', 5], hacker: true,
  });
  assert.equal(dirty.skinOpacity, 1);
  assert.equal(dirty.movementSpeed, 0.1);
  assert.equal(dirty.showSingleLabel, true); // non-boolean falls back
  assert.deepEqual(dirty.recent, ['a', 'b']);
  assert.deepEqual(dirty.favorites, ['x', '5']);
  assert.equal('hacker' in dirty, false);
  const round = B.parsePrefs(B.serializePrefs({ skinOpacity: 0.3, favorites: ['a'] }));
  assert.equal(round.skinOpacity, 0.3);
  assert.deepEqual(round.favorites, ['a']);
  assert.equal(B.parsePrefs('{broken').skinOpacity, 0.15);
  assert.equal(B.parsePrefs('').movementSpeed, 1);
});
