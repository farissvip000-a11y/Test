import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import S from '../apex-studio.js';

test('template E fused night theatre exists beside A-D', () => {
  assert.deepEqual(Object.keys(S.TEMPLATE_MODES), ['A', 'B', 'C', 'D', 'E']);
  assert.equal(S.normalizeTemplateMode('e'), 'E');
  assert.equal(S.TEMPLATE_MODES.E.fused, true);
  assert.equal(S.TEMPLATE_MODES.E.maxBullets, 3);
  assert.equal(S.DEFAULT_TEMPLATE_MODE, 'B');
});

test('fused scene svg is deterministic, full-bleed, shaded text zone', () => {
  const a = S.fusedSceneSvg('الدورة القلبية', 2);
  const b = S.fusedSceneSvg('الدورة القلبية', 2);
  const c = S.fusedSceneSvg('الدورة القلبية', 3);
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.match(a, /width="1600" height="900"/);
  assert.match(a, /id="scrim"/);
  assert.doesNotMatch(a, /https?:\/\/(?!www\.w3\.org)/); // no external service
});

test('anatomy asset for E reuses real BodyParts3D render', () => {
  const asset = S.anatomyAsset('E', 'hero', 'rotator-cuff');
  assert.equal(asset.path, 'anatomy/ppt-assets/A-hero-bodyparts3d.png');
  assert.equal(S.validateAnatomyImage(asset).valid, true);
});

test('3D snapshot image passes anatomy gate and survives deck normalisation', () => {
  const snap = {
    kind: 'anatomy', provider: 'BodyParts3D',
    attribution: 'BodyParts3D © DBCLS · CC BY 4.0',
    data: new ArrayBuffer(8), mime: 'image/png',
    width: 1600, height: 964, cropPct: 100, alt: 'BodyParts3D 3D snapshot',
  };
  assert.equal(S.validateAnatomyImage(snap).valid, true);
  const deck = S.normalizeDeck({
    title: 'لقطة', templateMode: 'E',
    slides: [{ kind: 'anatomy', layout: 'image', title: 'لقطة من نموذج 3D', images: [snap], notes: 'x' }],
  }, { templateMode: 'E' });
  assert.equal(deck.templateMode, 'E');
  assert.equal(deck.slides[0].images.length, 1);
  assert.ok(deck.slides[0].images[0].data);
  assert.match(deck.slides[0].notes, /BodyParts3D/);
});

test('index wires fused template, snapshot button and PPT 3D button', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /studioE/);
  assert.match(html, /مسرح ليلي مدموج/);
  assert.match(html, /fusedSceneSvg/);
  assert.match(html, /التقط صورة من النموذج/);
  assert.match(html, /preserveDrawingBuffer: true/);
  assert.match(html, /صورة من 3D/);
  assert.match(html, /__apexLast3dSnapshot/);
  assert.match(html, /APP_VERSION = '5\.152'/);
});

test('Zolai FAB is compact, draggable, scroll-shrinking, reader-hidden', () => {
  const bridge = readFileSync(new URL('../apex-bridge.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../apex-design.css', import.meta.url), 'utf8');
  assert.match(bridge, /width:54px;height:54px/);
  assert.match(bridge, /zb-mini/);
  assert.match(bridge, /zb-hidden/);
  assert.match(bridge, /apex\.zbFabPos/);
  assert.ok(bridge.includes('library'));
  assert.match(bridge, /fab\.onclick/);
  assert.match(css, /padding-bottom:calc\(var\(--ds-fab-clear\)/);
});
