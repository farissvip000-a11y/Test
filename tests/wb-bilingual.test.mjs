// Bilingual whiteboard (repointed from absent publish-v5139 staging to current root in v5.145 P2): normalize/validate keep English narration, reference lessons are bilingual.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

globalThis.window = globalThis;
const require = createRequire(import.meta.url);
require('../wb-anatomy.js');
const A = globalThis.ApexAnatomy;

test('normalize preserves narrationEn and aligned sentenceStepsEn', () => {
  const n = A.normalizeLessonV2({
    schemaVersion: 2, title: 't',
    scenes: [{
      title: 's', templateId: 'heart', visibleParts: ['ra', 'rv'], labels: ['ra'],
      narration: 'جملة أولى. جملة ثانية.', narrationEn: 'First sentence. Second sentence.',
      sentenceSteps: [{ text: 'جملة أولى.', parts: ['ra'], flows: [] }, { text: 'جملة ثانية.', parts: ['rv'], flows: [] }],
      sentenceStepsEn: [{ text: 'First sentence.', parts: ['ra'], flows: [] }, { text: 'Second sentence.', parts: ['rv'], flows: [] }]
    }],
    quiz: []
  });
  assert.equal(n.scenes[0].narrationEn, 'First sentence. Second sentence.');
  assert.equal(n.scenes[0].sentenceStepsEn.length, 2);
  assert.deepEqual(n.scenes[0].sentenceStepsEn[1].parts, ['rv']);
  assert.deepEqual(A.validateLessonV2(n).errors || [], []);
});

test('normalize derives sentenceStepsEn from narrationEn when steps are missing', () => {
  const n = A.normalizeLessonV2({
    schemaVersion: 2, title: 't',
    scenes: [{
      title: 's', templateId: 'heart', visibleParts: ['ra'], labels: ['ra'],
      narration: 'جملة عربية.', narrationEn: 'One English sentence. Another one.',
      sentenceSteps: [{ text: 'جملة عربية.', parts: ['ra'], flows: [] }]
    }],
    quiz: []
  });
  assert.equal(n.scenes[0].sentenceStepsEn.length, 2);
  assert.deepEqual(n.scenes[0].sentenceStepsEn[0].parts, ['ra']);
});

test('legacy Arabic-only lessons still normalize and validate', () => {
  const n = A.normalizeLessonV2({
    schemaVersion: 2, title: 't',
    scenes: [{
      title: 's', templateId: 'heart', visibleParts: ['ra'], labels: ['ra'],
      narration: 'عربي فقط.', sentenceSteps: [{ text: 'عربي فقط.', parts: ['ra'], flows: [] }]
    }],
    quiz: []
  });
  assert.equal(n.scenes[0].narrationEn, '');
  assert.deepEqual(A.validateLessonV2(n).errors || [], []);
});

test('all 9 reference lessons carry aligned English narration', () => {
  assert.equal(A.REFERENCE_LESSONS.length, 9);
  for (const l of A.REFERENCE_LESSONS) {
    for (const sc of l.scenes) {
      assert.ok(sc.narrationEn && sc.narrationEn.trim(), `${l.id} scene missing narrationEn`);
      assert.equal((sc.sentenceStepsEn || []).length, sc.sentenceSteps.length, `${l.id} EN/AR step alignment`);
      sc.sentenceStepsEn.forEach((st, i) => assert.deepEqual(st.parts, sc.sentenceSteps[i].parts));
    }
    assert.deepEqual(A.validateLessonV2(l).errors || [], [], `${l.id} validates`);
  }
});
