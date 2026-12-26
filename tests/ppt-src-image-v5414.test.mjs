// v5.414 Fariss: 8 slides generated, PPTX build died with
// "Can't read the data of 'ppt/media/src-3-1.jpeg'. Is it in a supported
// JavaScript type (String, Blob, ArrayBuffer, etc)?"
// Root cause: ApexStudio clone() was JSON-only -> Uint8Array image data
// became a plain {0:..} object in normalizeDeck -> JSZip rejects it.
// This test builds a REAL 8-slide PPTX with source images in every shape
// they can arrive in, through normalizeDeck + buildPptx, and verifies the
// zip package. No Gemini key, no regeneration.
import fs from 'node:fs';
import assert from 'node:assert';

const root = new URL('../', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, root), 'utf8');

// Load bundled JSZip (apex-vendor.js), ApexStudio, pptx-writer in one realm.
// Same realm as the browser (cross-realm ArrayBuffer instanceof would lie).
globalThis.window = globalThis; globalThis.self = globalThis;
(0, eval)(read('apex-vendor.js'));
assert.ok(globalThis.JSZip, 'bundled JSZip loaded');
(0, eval)(read('apex-studio.js'));
assert.ok(globalThis.ApexStudio, 'ApexStudio loaded');
globalThis.__d = {};
(0, eval)(read('apex-pptx.js'));
const sandbox = globalThis;
const pw = {};
sandbox.__d['js/services/pptx-writer.js'](pw);
assert.ok(pw.buildPptx, 'buildPptx exported');

// A real 1x1 JPEG (SOI..EOI) and PNG, as source pictures would arrive.
const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==', 'base64');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');
const u8 = (b) => new Uint8Array(b);

// The exact corruption shape: JSON-cloned Uint8Array.
const jsonCloned = JSON.parse(JSON.stringify(u8(jpeg)));
assert.ok(!(jsonCloned instanceof Uint8Array) && jsonCloned[0] === 255, 'fixture reproduces JSON-clone corruption');

const slides = [
  { layout: 'title', kind: 'title', title: 'Musculoskeletal System', subtitle: 'APEX 27', pg: [1] },
  { layout: 'bullets', title: 'Bones overview', bullets: ['206 bones in the adult skeleton', 'Axial and appendicular divisions'], pg: [2],
    images: [{ data: u8(jpeg), mime: 'image/jpeg', w: 1, h: 1, alt: 'slide 2' }] },
  { layout: 'image', title: 'Source slide 3', pg: [3],
    images: [{ data: jsonCloned, mime: 'image/jpeg', w: 1, h: 1, alt: 'slide 3' }] }, // Fariss src-3-1.jpeg
  { layout: 'bullets', title: 'Joints', bullets: ['Synovial joints are freely movable', 'Cartilage reduces friction'], pg: [4],
    images: [{ data: u8(png).buffer, mime: 'image/png', w: 1, h: 1 }] },
  { layout: 'bullets', title: 'Muscles', bullets: ['Skeletal muscle is striated', 'Cardiac muscle is involuntary'], pg: [5],
    images: [{ data: new Blob([u8(jpeg)], { type: 'image/jpeg' }), mime: 'image/jpeg', w: 1, h: 1 }] },
  { layout: 'bullets', title: 'Ligaments', bullets: ['Ligaments connect bone to bone', 'Tendons connect muscle to bone'], pg: [6],
    images: [{ data: 'data:image/jpeg;base64,' + jpeg.toString('base64'), mime: 'image/jpeg', w: 1, h: 1 }] },
  { layout: 'bullets', title: 'Draft image missing', bullets: ['Offline draft stripped the picture bytes', 'Deck must still build'], pg: [7],
    images: [{ mime: 'image/jpeg', w: 1, h: 1 }] },
  { layout: 'bullets', title: 'Summary', bullets: ['Bones, joints and muscles work together', 'Review the source pictures'], pg: [8] },
];
assert.strictEqual(slides.length, 8, '8 slides like Fariss deck');

let warnings = [];
const blob = await pw.buildPptx(slides, {
  JSZip: sandbox.JSZip, title: 'Musculoskeletal System', templateMode: 'B',
  theme: 'clinicSky', preserveSlides: true, userEdited: true, targetSlides: 8,
  sourceTitle: 'Source', sourceId: 'source',
  onWarnings: (ws) => { warnings = warnings.concat(ws || []); },
});
assert.ok(blob && blob.size > 1000, 'PPTX blob built, size=' + (blob && blob.size));

// Verify the package: real zip, 8 slides, source media present + readable.
const zip = await sandbox.JSZip.loadAsync(await blob.arrayBuffer());
const names = Object.keys(zip.files);
assert.ok(zip.file('[Content_Types].xml'), 'content types present');
assert.ok(zip.file('ppt/presentation.xml'), 'presentation present');
const slideCount = names.filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length;
assert.strictEqual(slideCount, 8, '8 slide parts');
const media = names.filter((n) => /^ppt\/media\/src-\d+-\d+\./.test(n)).sort();
assert.ok(media.includes('ppt/media/src-3-1.jpeg'), 'Fariss src-3-1.jpeg now inside package: ' + media.join(','));
assert.strictEqual(media.length, 5, '5 usable source images kept, 1 missing-data image dropped: ' + media.join(','));
for (const m of media) {
  const bytes = await zip.file(m).async('uint8array');
  assert.ok(bytes.length > 20, m + ' non-empty (' + bytes.length + 'B)');
  assert.ok((bytes[0] === 0xff && bytes[1] === 0xd8) || (bytes[0] === 0x89 && bytes[1] === 0x50), m + ' real image signature');
}
// No dangling rels to the dropped image.
for (let i = 1; i <= 8; i++) {
  const rels = await zip.file(`ppt/slides/_rels/slide${i}.xml.rels`).async('string');
  for (const m of rels.matchAll(/Target="\.\.\/media\/([^"]+)"/g)) {
    assert.ok(zip.file('ppt/media/' + m[1]), `slide${i} rel target exists: ${m[1]}`);
  }
}
assert.ok(warnings.some((w) => w.code === 'image_data_missing'), 'dropped image reported honestly');
const verified = await pw.verifyPptxBlob(blob, { JSZip: sandbox.JSZip, expectedSlides: 8 });
assert.ok(verified.ok && verified.slides === 8, 'verifyPptxBlob ok');

// Retry/rebuild from the SAME slides (save/download/share path) — no regen.
const blob2 = await pw.buildPptx(slides, { JSZip: sandbox.JSZip, title: 'Musculoskeletal System', templateMode: 'B', theme: 'nileBlue', preserveSlides: true, userEdited: true, targetSlides: 8 });
assert.ok(blob2.size > 1000, 'rebuild for retry/download ok');

// normalizeDeck itself must no longer corrupt binary data.
const norm = sandbox.ApexStudio.normalizeDeck(
  { title: 'T', templateMode: 'B', slides: [{ layout: 'image', title: 'Pic', pg: [1], images: [{ data: u8(jpeg), mime: 'image/jpeg', w: 1, h: 1 }] }] },
  { templateMode: 'B', preserveCount: true, userEdited: true });
const kept = norm.slides.flatMap((s) => s.images || [])[0];
assert.ok(kept && kept.data instanceof Uint8Array && kept.data[0] === 255, 'normalizeDeck preserves Uint8Array image data');

// Gemini/local designs: grouped, many, selectable themes exist.
const themes = Object.entries(pw.SLIDE_THEMES).filter(([k]) => !k.startsWith('studio'));
assert.ok(themes.length >= 70, 'at least 70 selectable Gemini/local designs, got ' + themes.length);
const groups = new Set(themes.map(([, v]) => v.group));
assert.ok(groups.size >= 8, 'at least 8 design groups, got ' + groups.size);
assert.ok(themes.every(([, v]) => v.name && v.nameAr && v.group && v.bg && v.primary && v.accent && v.text), 'every design named (AR+EN), grouped, coloured');
fs.writeFileSync('/tmp/apex-v5414-src-image-test.pptx', Buffer.from(await blob.arrayBuffer()));
console.log('ppt-src-image-v5414 PASS slides=8 media=' + media.join(',') + ' designs=' + themes.length + ' groups=' + groups.size + ' pptxBytes=' + blob.size);
