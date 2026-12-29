// P0 canonical registry gate (ChatGPT master directive, Fariss «ابدا التنفيذ»
// 2026-12-29): one coordinate frame + one canonical ID space across atlas,
// rig and binding files. Machine-verified only; DEVICE UNVERIFIED.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const reg = read('anatomy/msk/canonical-registry.json');
const names = read('anatomy/names.json');
const rig = read('anatomy/msk/human-muscle-rig.json');
const byKind = (k) => reg.entities.filter((e) => e.kind === k);

test('one canonical frame, metres, +Y up +Z front +X left', () => {
  assert.equal(reg.frame.units, 'metres');
  assert.deepEqual(reg.frame.axes, { up: '+Y', front: '+Z', left: '+X' });
  assert.match(reg.frame.transforms['z-anatomy-atlas'], /\(-x, y, z\)/);
  for (const f of ['vessel-bindings', 'nerve-bindings', 'organ-bindings',
    'attachment-constraints', 'tendon-glide-paths', 'elongation-limits']) {
    const d = read(`anatomy/msk/${f}.json`);
    assert.equal(d.units, 'metres', f);
    assert.match(d.coordinateFrame, /\+Y up, \+Z front, \+X left/, f);
  }
});

test('canonical IDs unique; counts match sources', () => {
  const ids = reg.entities.map((e) => e.canonicalId);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(reg.counts.atlasStructures, Object.keys(names).length);
  assert.equal(reg.counts.atlasStructures, 3398);
  assert.equal(byKind('joint').length, 118);
  assert.equal(byKind('vessel').length, 818);
  assert.equal(byKind('nerve').length, 582);
  assert.equal(byKind('organ').length, 136);
  assert.equal(byKind('muscle').length, 212 + 46);
});

test('every vessel/nerve/organ entity is a real atlas structure', () => {
  for (const e of [...byKind('vessel'), ...byKind('nerve'), ...byKind('organ')]) {
    assert.ok(names[e.atlasId], e.canonicalId);
    assert.equal(names[e.atlasId].system, e.system, e.canonicalId);
  }
});

test('muscle atlas matches resolve; unmatched are explicit aggregates', () => {
  const muscles = byKind('muscle').filter((e) => e.match !== 'no-geometry-in-glb');
  assert.equal(muscles.length, 212);
  const matched = muscles.filter((e) => e.atlasIds.length);
  assert.equal(matched.length, reg.counts.musclesMatchedToAtlas);
  assert.ok(matched.length >= 188, `matched ${matched.length}`);
  for (const e of matched) for (const id of e.atlasIds) {
    assert.ok(names[id], `${e.canonicalId} -> ${id}`);
    assert.equal(names[id].system, 'muscles', `${e.canonicalId} -> ${id}`);
    assert.equal(names[id].side, e.side, `${e.canonicalId} -> ${id}`);
  }
  assert.equal(reg.unmatchedMuscles.length, 212 - matched.length);
  for (const u of reg.unmatchedMuscles) assert.ok(u.reason, u.rigId);
});

test('all joint references resolve to rig joints; skin weights sum ~1', () => {
  const jointIds = new Set(byKind('joint').map((e) => e.canonicalId));
  assert.equal(jointIds.size, rig.joints.length);
  for (const e of reg.entities) {
    for (const ref of [e.parent, e.originAnchorJoint, e.insertionAnchorJoint,
      ...(e.crossedJoints || []),
      ...(e.nearestJoints || []).map((n) => n.joint),
      ...(e.skinNodes || []).map((n) => n.joint)]) {
      if (ref) assert.ok(jointIds.has(ref), `${e.canonicalId} -> ${ref}`);
    }
    if (e.skinNodes && e.skinNodes.length) {
      const sum = e.skinNodes.reduce((s, n) => s + n.weightShare, 0);
      assert.ok(sum > 0.97 && sum <= 1.0001, `${e.canonicalId} weights ${sum}`);
    }
    if (e.derivedSkinWeights) {
      const sum = e.derivedSkinWeights.reduce((s, n) => s + (n.weight ?? n.weightShare ?? 0), 0);
      assert.ok(Math.abs(sum - 1) < 0.01, `${e.canonicalId} derived weights ${sum}`);
    }
  }
});

test('engine loads registry+bindings on press, failure degrades diagnostics only', () => {
  const js = fs.readFileSync(path.join(root, 'apex-msk-rig.js'), 'utf8');
  assert.match(js, /canonical-registry\.json/);
  assert.match(js, /bindingMissing/);
  assert.match(js, /evaluateTendonLengths\(poseAngles\)/);
  assert.match(js, /Geometric excursion estimate; not measured physiological strain/);
});
