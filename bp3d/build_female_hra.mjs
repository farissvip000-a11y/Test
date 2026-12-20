// Build the small lazy female pack from the Human Reference Atlas (HuBMAP)
// 3D Reference Organ Set for Female v1.5 (CC BY 4.0, DOI 10.48539/HBM352.BTSQ.586).
// Source GLB (202 MB, NOT committed): https://cdn.humanatlas.io/digital-objects/
//   ref-organ/united-female/v1.5/assets/3d-vh-f-united.glb
// Usage: npm i meshoptimizer && node bp3d/build_female_hra.mjs <source.glb> [outDir]
// Only female-specific structures are extracted (reproductive tract + ligaments,
// uterine vessels, mammary gland, female pelvis bones). Geometry is simplified
// (meshoptimizer) and quantized; no anatomical reshaping. Declared scope: this
// is NOT a complete female body (no open complete female body exists).
import fs from 'node:fs';
import path from 'node:path';
const { MeshoptEncoder, MeshoptSimplifier } = await import(process.env.MESHOPTIMIZER || 'meshoptimizer');
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;

const src = process.argv[2]; const outDir = process.argv[3] || 'anatomy';
if (!src) { console.error('usage: node build_female_hra.mjs <3d-vh-f-united.glb> [outDir]'); process.exit(1); }
const buf = fs.readFileSync(src);
const jlen = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.subarray(20, 20 + jlen).toString('utf8'));
let bin = null; { let off = 12; while (off + 8 <= buf.length) { const len = buf.readUInt32LE(off), type = buf.readUInt32LE(off + 4); if (type === 0x004e4942) bin = buf.subarray(off + 8, off + 8 + len); off += 8 + len; } }
const CT = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array };
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function acc(i) { const a = gltf.accessors[i], bv = gltf.bufferViews[a.bufferView], T = CT[a.componentType], n = NC[a.type];
  const base = (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || n * T.BYTES_PER_ELEMENT;
  const out = new T(a.count * n), dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const rd = { 5126: 'getFloat32', 5125: 'getUint32', 5123: 'getUint16', 5121: 'getUint8' }[a.componentType];
  for (let v = 0; v < a.count; v++) for (let k = 0; k < n; k++) out[v * n + k] = dv[rd](base + v * stride + k * T.BYTES_PER_ELEMENT, true);
  return out; }

const INCLUDE = /uter|ovar|vagin|cervix|mammary|nipple|areola|lactiferous|suspensory_ligaments_[LR]$|sacrum|coccyx|pubis|ilium|ischium/i;
const EXCLUDE = /kidney|renal|liver/i;
const colorOf = (name) => /artery/.test(name) ? [0.85, 0.16, 0.16] : /vein/.test(name) ? [0.16, 0.3, 0.85]
  : /sacrum|coccyx|pubis|ilium|ischium/.test(name) ? [0.92, 0.88, 0.76]
  : /ligament|mesovarium|pouch/.test(name) ? [0.95, 0.85, 0.6]
  : /mammary|lactiferous|nipple|areola/.test(name) ? [0.98, 0.76, 0.62]
  : /ovar/.test(name) ? [0.98, 0.62, 0.55] : [0.9, 0.45, 0.5];

const picked = [];
for (const node of gltf.nodes) {
  if (node.mesh == null || !INCLUDE.test(node.name || '') || EXCLUDE.test(node.name)) continue;
  for (const pr of gltf.meshes[node.mesh].primitives) {
    if (pr.attributes.POSITION == null) continue;
    let pos = acc(pr.attributes.POSITION);
    let idx = pr.indices != null ? Uint32Array.from(acc(pr.indices)) : Uint32Array.from({ length: pos.length / 3 }, (_, i) => i);
    // weld duplicate positions so simplification is manifold-aware
    const remap = MeshoptSimplifier.generatePositionRemap(pos, 3);
    const uniq = new Map(); const npos = [];
    const remapped = new Uint32Array(pos.length / 3);
    for (let v = 0; v < pos.length / 3; v++) { const r = remap[v]; if (!uniq.has(r)) { uniq.set(r, npos.length / 3); npos.push(pos[r * 3], pos[r * 3 + 1], pos[r * 3 + 2]); } remapped[v] = uniq.get(r); }
    pos = Float32Array.from(npos); idx = Uint32Array.from(idx, (i) => remapped[i]);
    picked.push({ name: node.name, pos, idx, color: colorOf(node.name) });
  }
}
console.log('picked parts', picked.length, 'raw tris', picked.reduce((s, p) => s + p.idx.length / 3, 0));

function simplify(p, ratio, err) {
  const target = Math.max(60, Math.floor(p.idx.length * ratio / 3) * 3);
  if (p.idx.length <= target) return p;
  const [idx] = MeshoptSimplifier.simplify(p.idx, p.pos, 3, target, err);
  const remap = new Map(); const npos = []; const nidx = new Uint32Array(idx.length);
  for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (!remap.has(v)) { remap.set(v, npos.length / 3); npos.push(p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2]); } nidx[i] = remap.get(v); }
  return { ...p, pos: Float32Array.from(npos), idx: nidx };
}
function normals(pos, idx) { const n = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const q of [a, b, c]) { n[q] += nx; n[q + 1] += ny; n[q + 2] += nz; } }
  for (let v = 0; v < n.length; v += 3) { const l = Math.hypot(n[v], n[v + 1], n[v + 2]) || 1; n[v] /= l; n[v + 1] /= l; n[v + 2] /= l; }
  return n; }

async function build(file, ratio, err) {
  const parts = picked.map((p) => simplify(p, ratio, err));
  const views = [], accessors = [], meshes = [], nodes = [], chunks = [];
  let decodedOff = 0;
  const addView = async (bytes, stride, count, mode, target) => {
    if (mode==='TRIANGLES' && count%3) console.error('bad idx count',count,stride,bytes.length);
    const enc = MeshoptEncoder.encodeGltfBuffer(new Uint8Array(bytes), count, stride, mode);
    const view = { buffer: 1, byteOffset: decodedOff, byteLength: bytes.length, target,
      extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: chunks.reduce((s, c) => s + c.length, 0), byteLength: enc.length, mode, byteStride: stride, count } } };
    if (mode === 'ATTRIBUTES') view.byteStride = stride;
    chunks.push(Buffer.from(enc)); decodedOff += bytes.length;
    if (decodedOff % 4) decodedOff += 4 - (decodedOff % 4);
    views.push(view); return views.length - 1; };
  for (const p of parts) {
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let v = 0; v < p.pos.length; v += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p.pos[v + k]); mx[k] = Math.max(mx[k], p.pos[v + k]); }
    const c = mn.map((v, k) => (v + mx[k]) / 2), half = Math.max(...mx.map((v, k) => (v - mn[k]) / 2), 1e-6);
    const nv = p.pos.length / 3;
    const qpos = new Int16Array(nv * 4); // stride 8 (meshopt requires multiple of 4)
    for (let v = 0; v < nv; v++) for (let k = 0; k < 3; k++) qpos[v * 4 + k] = Math.round(Math.max(-1, Math.min(1, (p.pos[v * 3 + k] - c[k]) / half)) * 32767);
    const nrm = normals(p.pos, p.idx); const qn = new Int8Array(nv * 4);
    for (let v = 0; v < nrm.length; v++) qn[Math.floor(v / 3) * 4 + (v % 3)] = Math.round(Math.max(-1, Math.min(1, nrm[v])) * 127);
    const col = new Uint8Array(nv * 4);
    for (let v = 0; v < nv; v++) col.set([...p.color.map((x) => Math.round(x * 255)), 255], v * 4);
    const idxArr = nv < 65536 ? Uint16Array.from(p.idx) : p.idx;
    const pv = await addView(Buffer.from(qpos.buffer), 8, nv, 'ATTRIBUTES', 34962);
    const nvView = await addView(Buffer.from(qn.buffer), 4, nv, 'ATTRIBUTES', 34962);
    const cv = await addView(Buffer.from(col.buffer), 4, nv, 'ATTRIBUTES', 34962);
    const iv = await addView(Buffer.from(idxArr.buffer, idxArr.byteOffset, idxArr.byteLength), idxArr.BYTES_PER_ELEMENT, p.idx.length, 'TRIANGLES', 34963);
    const pa = accessors.length; accessors.push(
      { bufferView: pv, componentType: 5122, count: nv, type: 'VEC3', normalized: true, min: [-1, -1, -1], max: [1, 1, 1] },
      { bufferView: nvView, componentType: 5120, count: nv, type: 'VEC3', normalized: true },
      { bufferView: cv, componentType: 5121, count: nv, type: 'VEC4', normalized: true },
      { bufferView: iv, componentType: nv < 65536 ? 5123 : 5125, count: p.idx.length, type: 'SCALAR' });
    meshes.push({ name: p.name, primitives: [{ attributes: { POSITION: pa, NORMAL: pa + 1, COLOR_0: pa + 2 }, indices: pa + 3, mode: 4 }] });
    nodes.push({ name: p.name, mesh: meshes.length - 1, translation: c, scale: [half, half, half] });
  }
  const binOut = Buffer.concat(chunks);
  const json = { asset: { version: '2.0', generator: 'APEX27 build_female_hra.mjs',
      extras: { source: 'Human Reference Atlas / HuBMAP, 3D Reference Organ Set for Female v1.5, CC BY 4.0, DOI 10.48539/HBM352.BTSQ.586',
        scope: 'Female-specific subset only (reproductive tract, mammary gland, pelvis bones); simplified+quantized; not a complete female body.' } },
    extensionsUsed: ['EXT_meshopt_compression', 'KHR_mesh_quantization'], extensionsRequired: ['EXT_meshopt_compression'],
    scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, accessors, bufferViews: views,
    buffers: [{ byteLength: binOut.length }, { byteLength: decodedOff, extensions: { EXT_meshopt_compression: { fallback: true } } }] };
  let jb = Buffer.from(JSON.stringify(json)); while (jb.length % 4) jb = Buffer.concat([jb, Buffer.from(' ')]);
  let bb = binOut; while (bb.length % 4) bb = Buffer.concat([bb, Buffer.alloc(1)]);
  const head = Buffer.alloc(12); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + jb.length + 8 + bb.length, 8);
  const ch = (type, data) => { const h = Buffer.alloc(8); h.writeUInt32LE(data.length, 0); h.write(type, 4); return Buffer.concat([h, data]); };
  const out = Buffer.concat([head, ch('JSON', jb), ch('BIN\0', bb)]);
  fs.mkdirSync(outDir, { recursive: true }); fs.writeFileSync(path.join(outDir, file), out);
  console.log(file, 'bytes', out.length, 'parts', parts.length, 'tris', parts.reduce((s, p) => s + p.idx.length / 3, 0));
  return { file, bytes: out.length, parts: parts.length, tris: parts.reduce((s, p) => s + p.idx.length / 3, 0), names: parts.map((p) => p.name) };
}
const full = await build('female-hra.glb', 0.15, 0.01);
const lod1 = await build('female-hra-lod1.glb', 0.05, 0.02);
fs.writeFileSync(path.join(outDir, 'female-hra-audit.json'), JSON.stringify({
  source: 'Human Reference Atlas / HuBMAP — 3D Reference Organ Set for Female v1.5 (VH_F United)',
  creators: 'Kristen Browne and Heidi Schlehlein (HRA/HuBMAP); Visible Human Female (NLM)',
  license: 'CC BY 4.0 https://creativecommons.org/licenses/by/4.0/', doi: '10.48539/HBM352.BTSQ.586',
  sourceUrl: 'https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/assets/3d-vh-f-united.glb',
  scopeAr: 'أجزاء أنثوية حقيقية فقط: الجهاز التناسلي وأربطته وأوعية الرحم والغدة الثديية وعظام الحوض الأنثوي. ليست جسم أنثى كاملًا — لا يوجد جسم أنثى كامل مفتوح الترخيص.',
  scopeEn: 'Real female-specific parts only: reproductive tract + ligaments, uterine vessels, mammary gland, female pelvis bones. Not a complete female body — no openly licensed complete female body exists.',
  modifications: 'Subset extraction, meshoptimizer simplification (full ~15%, lod1 ~5% of source triangles), quantization, per-category vertex colours, meshopt compression. No anatomical reshaping.',
  lazy: 'Not in the service-worker core cache; downloaded only when the female system is opened, then autosaved on device.',
  packs: [full, lod1] }, null, 1));
console.log('audit written');
