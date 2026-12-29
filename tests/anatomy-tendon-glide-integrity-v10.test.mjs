import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const rig = read('anatomy/msk/human-muscle-rig.json');
const paths = read('anatomy/msk/tendon-glide-paths.json');
const limits = read('anatomy/msk/elongation-limits.json');
const map = read('anatomy/msk/muscle-bone-node-map.json');
const joints = new Map(rig.joints.map(j=>[j.name,j]));
const limitById = new Map(limits.limits.map(x=>[x.id,x]));
test('tendon/elongation IDs match one-to-one with muscle map',()=>{
  assert.equal(paths.paths.length,212); assert.equal(limits.limits.length,212);
  assert.equal(new Set(paths.paths.map(x=>x.id)).size,212);
  assert.equal(new Set(limits.limits.map(x=>x.id)).size,212);
  const mapIds=new Set(map.muscles.map(x=>x.id));
  for(const p of paths.paths){assert.ok(mapIds.has(p.id));assert.ok(limitById.has(p.id));}
});
test('all anchor, via and excursion joint/dof references resolve',()=>{
  for(const p of paths.paths){
    const refs=[p.originAnchorJoint,p.insertionAnchorJoint,...(p.crossedJoints||[]),...(p.viaPoints||[]).map(x=>x.joint)];
    for(const j of refs) assert.ok(joints.has(j),`${p.id}: ${j}`);
    for(const e of p.excursions||[]) {
      assert.ok(joints.has(e.joint),`${p.id}: ${e.joint}`);
      assert.ok(joints.get(e.joint).dof[e.dof],`${p.id}: ${e.joint}.${e.dof}`);
    }
  }
});
test('units, axes, points, lengths and geometric clamps are valid',()=>{
  assert.equal(paths.units,'metres'); assert.match(paths.coordinateFrame,/\+Y up.*\+Z front.*\+X left/);
  for(const p of paths.paths){
    const pts=p.polyline.map(x=>x.pointM);
    assert.ok(pts.length>=2);
    for(const v of pts) assert.equal(v.length,3);
    const len=pts.slice(1).reduce((s,v,i)=>s+Math.hypot(v[0]-pts[i][0],v[1]-pts[i][1],v[2]-pts[i][2]),0);
    assert.ok(Math.abs(len-p.pathLengthM)<=2e-5,p.id);
    const l=limitById.get(p.id);
    assert.ok(l.clamp.minLengthM>0 && l.clamp.maxLengthM>=l.clamp.minLengthM,p.id);
    assert.ok(l.restPathLengthM>0,p.id);
  }
});
test('engine fetches and evaluates tendon paths and geometric elongation',()=>{
  const js=fs.readFileSync(path.join(root,'apex-msk-rig.js'),'utf8');
  assert.match(js,/tendon-glide-paths\.json/);
  assert.match(js,/elongation-limits\.json/);
  assert.match(js,/evaluateTendonLengths\(poseAngles\)/);
  assert.match(js,/Geometric excursion estimate/);
});
