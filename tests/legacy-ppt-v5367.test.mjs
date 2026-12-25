// v5.367 Fariss: old PPT types said unsupported. Functional: build a real
// OLE .ppt (CFB + PowerPoint records + Pictures blip), parse + convert.
import { readFileSync } from 'node:fs';
globalThis.window = globalThis;
eval(readFileSync(new URL('../apex-vendor.js', import.meta.url), 'utf8'));
const lib = readFileSync(new URL('../apex-library.js', import.meta.url), 'utf8');
const start = lib.indexOf("__d['js/services/docparse.js']");
const end = lib.indexOf("\n__d['", start) - 2;
const registry = {};
const __d = registry; const __r = () => ({});
eval(lib.slice(start, end + 3).replace("__d['js/services/docparse.js'] = function(exports)", "registry.docparse = function(exports)"));
const exportsObj = {}; registry.docparse(exportsObj);
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };

// --- build PowerPoint Document stream: 2 slides, UTF16 + bytes text ---
const rec = (ver, type, body) => { const h = Buffer.alloc(8); h.writeUInt16LE(ver, 0); h.writeUInt16LE(type, 2); h.writeUInt32LE(body.length, 4); return Buffer.concat([h, body]); };
const textChars = (s) => rec(0, 4000, Buffer.from(s, 'utf16le'));
const textBytes = (s) => rec(0, 4008, Buffer.from(s, 'latin1'));
const slide = (...parts) => rec(0x0f, 1006, Buffer.concat(parts));
const docStream = Buffer.concat([
  slide(textChars('Clavicle\rBone of shoulder'), textBytes('Medial end')),
  slide(textChars('Scapula'), textChars('Lateral angle')),
]);
// Pictures stream: JPEG blip (uid 16 + tag 1 + jpeg bytes)
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);
const picsStream = rec(0x5 << 4, 0xf01d, Buffer.concat([Buffer.alloc(17), jpeg]));

// --- wrap streams in a CFB (512-byte sectors, regular FAT) ---
function cfb(streams) {
  const SEC = 512;
  const pad = (b) => Buffer.concat([b, Buffer.alloc((SEC - b.length % SEC) % SEC)]);
  const parts = []; const entries = [];
  let sector = 0;
  const alloc = (b) => { const p = pad(b); const start = sector; sector += p.length / SEC; parts.push(p); return start; };
  // reserve: streams first (sizes > cutoff via padding handled by real size field; force regular by cutoff 0)
  const starts = streams.map(([name, data]) => [name, data, alloc(data)]);
  const dirStart = sector; sector += 1;
  const fatStart = sector; sector += 1;
  const dir = Buffer.alloc(SEC);
  const writeEntry = (i, name, type, start, size) => { const o = i * 128;
    dir.write(name, o, 'utf16le'); dir.writeUInt16LE((name.length + 1) * 2, o + 64);
    dir[o + 66] = type; dir.writeUInt32LE(start, o + 116); dir.writeBigUInt64LE(BigInt(size), o + 120); };
  writeEntry(0, 'Root Entry', 5, 0xfffffffe, 0);
  starts.forEach(([name, data, start], i) => writeEntry(i + 1, name, 2, start, data.length));
  parts.push(dir);
  const fat = Buffer.alloc(SEC, 0xff);
  let s = 0;
  for (const [, data] of streams) { const n = Math.ceil(data.length / SEC);
    for (let i = 0; i < n; i++) fat.writeUInt32LE(i === n - 1 ? 0xfffffffe : s + i + 1, (s + i) * 4); s += n; }
  fat.writeUInt32LE(0xfffffffe, dirStart * 4);
  fat.writeUInt32LE(0xfffffffd, fatStart * 4);
  parts.push(fat);
  const head = Buffer.alloc(512);
  Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]).copy(head);
  head.writeUInt16LE(9, 30); head.writeUInt16LE(6, 32);
  head.writeUInt32LE(1, 44); head.writeUInt32LE(dirStart, 48);
  head.writeUInt32LE(0, 56); // mini cutoff 0 -> all regular
  head.writeUInt32LE(0xfffffffe, 60); head.writeUInt32LE(0, 64);
  head.writeUInt32LE(0xfffffffe, 68); head.writeUInt32LE(0, 72);
  for (let i = 0; i < 109; i++) head.writeUInt32LE(i === 0 ? fatStart : 0xffffffff, 76 + i * 4);
  return Buffer.concat([head, ...parts]);
}
const ppt = cfb([['PowerPoint Document', docStream], ['Pictures', picsStream]]);
const buf = ppt.buffer.slice(ppt.byteOffset, ppt.byteOffset + ppt.length);

t('kind .ppt', exportsObj.kindFromFile('a.ppt') === 'pptx');
t('kind .pps/.pot/.pptm/.ppsm/.potm/.odp', ['pps', 'pot', 'pptm', 'ppsm', 'potm', 'odp'].every((e) => exportsObj.kindFromFile('a.' + e) === 'pptx'));
const parsed = await exportsObj.parsePptx(buf);
t('legacy slides parsed', parsed.slides.length === 2 && parsed.slides[0].title === 'Clavicle' && parsed.text.includes('Scapula') && parsed.text.includes('Medial end'));
const converted = await exportsObj.legacyPptToPptx(buf);
const zip = await globalThis.JSZip.loadAsync(converted);
const names = Object.keys(zip.files);
t('converted pptx has exactly 2 slides (full fidelity, no extra picture slide)', names.filter((n) => /ppt\/slides\/slide\d+\.xml$/.test(n)).length === 2);
t('unreferenced picture not dumped into extra slide', !names.some((n) => /ppt\/slides\/slide3\.xml$/.test(n)));
const slide1 = await zip.file('ppt/slides/slide1.xml').async('string');
t('converted slide text present', slide1.includes('Clavicle') && slide1.includes('Medial end'));
t('no old-unsupported banner', !lib.includes('يفتح ملفات .pptx فقط'));
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
t('SW 5.372', sw.includes("SW_VERSION = '5.372'"));
console.log(`legacy-ppt-v5367: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
