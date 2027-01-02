__d['js/features/exams/exams.js'] = function(exports){'use strict';
  const L = (a, e) => (document.documentElement.lang === 'ar' ? a : e);   // bilingual label helper (was missing here: caused 'L is not defined' on Create exam)
const { aiAvailable, aiMenu, aiTileBtn, aiPageBtn, aiGenBtn, aiGenerate } = __r('js/features/ai/ai-actions.js');
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
const db = __r('js/database/db.js');
const { h, esc, minutesToHM, shuffle, sanitizeHtml, download, apexSrcOptions } = __r('js/services/utils.js');
const { t, getLang } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { grade, pickQuestions, scoreAttempt, blanksOf, blankPrompt, DIFFS, documented, createSession, serializeSession, restoreSession, sessionLeftMs, beginSubmit, cancelSubmit, completeSubmit } = __r('js/services/exam-logic.js');
const { listSubjects } = __r('js/services/repo.js');
const { toast, modal, confirmDialog, emptyState, pageHead, tabs, progressBar, overflowMenu, bottomSheet } = __r('js/components/ui.js');
const { lineChart } = __r('js/components/charts.js');
const { go } = __r('js/router.js');

async function render(root, { args }) {
  const [mode, id] = args;
  if (mode === 'take') return takeExam(root, id);
  if (mode === 'result') return resultView(root, id);
  return home(root);
}

const typeLabel = (x) => t('qt_' + x);

// ============ HOME: exams, question bank, history ============
async function home(root) {
  let tab = 'exams'; const body = h('div');
  const createSheet = () => {
    const m = bottomSheet({ title: t('create_exam'), body: h('div', null, [
      { icon: 'exam', label: t('create_exam'), run: () => examEditor(null) },
      { icon: 'plus', label: t('add_question'), run: () => questionEditor(null) },
      { icon: 'upload', label: getLang() === 'ar' ? 'استيراد TXT' : 'Import TXT', run: () => importQuestionsTxt(draw) },
      { icon: 'ai', label: t('ai_gen_q_btn'), run: () => aiGenerate({ kind: 'questions', onDone: () => draw() }) }
    ].map((it) => h('button', { class: 'ds-menu-item', type: 'button', onclick: () => { m.close(); it.run(); }, html: icon(it.icon) + `<span>${it.label.replace(/[&<>]/g, '')}</span>` }))), actions: [{ label: t('close'), kind: 'ghost' }] });
  };
  root.append(pageHead(t('nav_exams'), t('exams_sub'), h('button', { class: 'btn btn-primary', 'data-primary': '1', onclick: createSheet, html: icon('plus') + `<span>${t('create_exam')}</span>` })), body);

  async function draw() {
    const [exams, questions, attempts, subjects] = await Promise.all([db.getAll('exams'), db.getAll('questions'), db.getAll('attempts'), listSubjects()]);
    const sname = (id) => subjects.find((s) => s.id === id)?.name || '—'; body.textContent = '';
    body.append(h('div', { class: 'toolbar' }, tabs([{ id: 'exams', label: t('exams') }, { id: 'bank', label: t('question_bank') + ` (${questions.length})` }, { id: 'history', label: t('exam_history') }], tab, (x) => { tab = x; draw(); })));
    if (tab === 'exams') {
      if (!exams.length) return body.append(emptyState(t('no_exams'), 'empty-generic', h('button', { class: 'btn', onclick: () => examEditor(null), html: icon('plus') + `<span>${t('create_exam')}</span>` })));
      const grid = h('div', { class: 'grid auto' });
      exams.sort((a, b) => b.created - a.created).forEach((e) => {
        const at = attempts.filter((a) => a.examId === e.id); const best = at.length ? Math.max(...at.map((a) => (a.total ? Math.round(100 * a.score / a.total) : 0))) : null; const poolN = e.mode === 'random' ? pickQuestions(e.documentId ? questions.filter((q) => q.sourceDocId === e.documentId) : questions, { subjectId: e.subjectId, difficulty: e.difficulty }).length : (e.questionIds || []).filter((q) => questions.some((x) => x.id === q)).length;
        grid.append(h('div', { class: 'card' }, h('div', { class: 'row' }, h('b', { class: 'grow' }, e.title), overflowMenu([
            { icon: 'edit', label: t('edit'), run: () => examEditor(e) },
            { icon: 'trash', label: t('delete'), danger: true, run: () => delExam(e) }
          ], { label: e.title })),
          h('div', { class: 'small muted mb' }, `${sname(e.subjectId)} · ${e.mode === 'random' ? t('random_n', { n: e.count || poolN }) : t('n_questions', { n: poolN })}${e.minutes ? ' · ' + e.minutes + ' ' + t('min') : ''}`), h('div', { class: 'row wrap' }, h('span', { class: 'chip' }, t('diff_' + (e.difficulty || 'any'))), best !== null ? h('span', { class: 'chip ok' }, t('best_score', { p: best })) : null, h('span', { class: 'chip' }, t('attempts_n', { n: at.length }))),
          h('button', { class: 'btn btn-primary btn-card mt', 'data-primary': '1', disabled: !poolN, onclick: () => go(`exams/take/${e.id}`), html: icon('play') + `<span>${t('start_exam')}</span>` })));
      }); body.append(grid);
    } else if (tab === 'bank') {
      if (!questions.length) return body.append(emptyState(t('no_questions'), 'empty-generic', h('button', { class: 'btn', onclick: () => questionEditor(null), html: icon('plus') + `<span>${t('add_question')}</span>` })));
      const tbl = h('table', { class: 't' }, h('thead', null, h('tr', null, h('th', null, t('question')), h('th', null, t('type')), h('th', null, t('subject')), h('th', null, t('difficulty')), h('th'))));
      const tb = h('tbody'); questions.sort((a, b) => b.created - a.created).forEach((q) => tb.append(h('tr', null, h('td', { style: { maxWidth: '380px' } }, h('div', { class: 'ellipsis' }, q.type === 'blank' ? blankPrompt(q.text) : q.text)), h('td', null, typeLabel(q.type)), h('td', null, sname(q.subjectId)), h('td', null, t('diff_' + q.difficulty)),
        h('td', null, overflowMenu([
          { icon: 'edit', label: t('edit'), run: () => questionEditor(q) },
          { icon: 'trash', label: t('delete'), danger: true, run: () => delQuestion(q) }
        ]))))); tbl.append(tb); body.append(h('div', { class: 'card', style: { overflowX: 'auto' } }, tbl));
    } else {
      if (!attempts.length) return body.append(emptyState(t('no_attempts'), 'empty-generic'));
      const ordered = [...attempts].sort((a, b) => a.ts - b.ts);
      body.append(h('div', { class: 'card mb' }, h('h3', { class: 'mb' }, t('performance')), lineChart(ordered.map((a, i) => ({ label: String(i + 1), value: a.total ? Math.round(100 * a.score / a.total) : 0 })), { label: t('performance'), unit: '%', max: 100 })));
      const card = h('div', { class: 'card' }); [...attempts].sort((a, b) => b.ts - a.ts).forEach((a) => { const p = a.total ? Math.round(100 * a.score / a.total) : 0; const e = exams.find((x) => x.id === a.examId);
        card.append(h('a', { class: 'list-item', href: `#/exams/result/${a.id}`, style: { color: 'inherit' } }, h('div', { class: 'ico', html: icon('exam') }), h('div', { class: 'grow' }, h('b', null, e?.title || a.title || '—'), h('div', { class: 'small muted' }, new Date(a.ts).toLocaleString(getLang() === 'ar' ? 'ar-u-nu-latn' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }) + ` · ${minutesToHM(a.durationMs / 60000)}`)), h('span', { class: 'chip ' + (p >= 60 ? 'ok' : 'err') }, `${a.score}/${a.total} (${p}%)`))); }); body.append(card);
    }
  }

  async function delExam(e) { if (await confirmDialog(t('confirm_delete_exam', { name: e.title }))) { await db.remove('exams', e.id); toast(t('deleted')); draw(); } }
  async function delQuestion(q) { if (await confirmDialog(t('confirm_delete_question'))) { for (const e of await db.getAll('exams')) if ((e.questionIds || []).includes(q.id)) await db.put('exams', { ...e, questionIds: e.questionIds.filter((x) => x !== q.id) }); await db.remove('questions', q.id); toast(t('deleted')); draw(); } }

  async function questionEditor(q) {
    const subjects = await listSubjects(); const v = { type: 'mcq', text: '', options: ['', '', '', ''], correct: 0, answers: [], explanation: '', difficulty: 'medium', subjectId: '', ...(q || {}) };
    let type = v.type; const area = h('div'); const text = h('textarea', { value: v.text, placeholder: '' }); text.value = v.text || '';
    const diff = h('select', null, DIFFS.map((d) => h('option', { value: d, selected: d === v.difficulty }, t('diff_' + d)))); const subj = h('select', null, h('option', { value: '' }, t('none')), subjects.map((s) => h('option', { value: s.id, selected: s.id === v.subjectId }, s.name)));
    const expl = h('textarea', { style: { minHeight: '60px' } }); expl.value = v.explanation || '';
    let opts = [...v.options]; let correct = Number(v.correct) || 0; let tf = v.type === 'tf' ? !!v.correct : true; const ans = h('input', { value: (v.answers || []).join(' | '), placeholder: t('answers_ph') });
    const typeSel = h('select', { onchange: (e) => { type = e.target.value; drawType(); } }, ['mcq', 'tf', 'short', 'blank'].map((x) => h('option', { value: x, selected: x === type }, typeLabel(x))));
    function drawType() { area.textContent = '';
      if (type === 'mcq') { opts.forEach((o, i) => area.append(h('div', { class: 'row field' }, h('input', { type: 'radio', name: 'cor', checked: i === correct, onchange: () => { correct = i; }, 'aria-label': t('correct') }), h('input', { value: o, placeholder: `${t('option')} ${i + 1}`, oninput: (e) => { opts[i] = e.target.value; } }), opts.length > 2 ? h('button', { class: 'btn ghost small icon', onclick: () => { opts.splice(i, 1); if (correct >= opts.length) correct = 0; drawType(); }, html: icon('x') }) : null))); if (opts.length < 8) area.append(h('button', { class: 'btn ghost small', onclick: () => { opts.push(''); drawType(); }, html: icon('plus') + `<span>${t('add_option')}</span>` })); }
      else if (type === 'tf') area.append(h('div', { class: 'seg' }, [[true, t('true')], [false, t('false')]].map(([val, l]) => h('label', { class: 'row' }, h('input', { type: 'radio', name: 'tf', checked: tf === val, onchange: () => { tf = val; } }), l))));
      else if (type === 'short') area.append(h('div', { class: 'field' }, h('label', null, t('accepted_answers')), ans));
      else area.append(h('p', { class: 'small muted' }, t('blank_hint'))); }
    drawType();
    modal({ title: q ? t('edit_question') : t('add_question'), wide: true, body: h('div', null, h('div', { class: 'grid cols-3' }, h('div', { class: 'field' }, h('label', null, t('type')), typeSel), h('div', { class: 'field' }, h('label', null, t('difficulty')), diff), h('div', { class: 'field' }, h('label', null, t('subject')), subj)), h('div', { class: 'field' }, h('label', null, t('question_text')), text), area, h('div', { class: 'field mt' }, h('label', null, t('explanation')), expl)),
      actions: [{ label: t('cancel'), kind: 'ghost' }, { label: t('save'), onClick: async () => {
        const rec = { ...(q || {}), type, text: text.value.trim(), difficulty: diff.value, subjectId: subj.value || null, explanation: expl.value.trim() };
        if (!rec.text) { toast(t('field_required', { f: t('question_text') }), 'err'); return false; }
        if (type === 'mcq') { const o = opts.map((x) => x.trim()); if (o.filter(Boolean).length < 2 || !o[correct]) { toast(t('mcq_invalid'), 'err'); return false; } rec.options = o; rec.correct = correct; }
        else if (type === 'tf') rec.correct = tf;
        else if (type === 'short') { rec.answers = ans.value.split('|').map((x) => x.trim()).filter(Boolean); if (!rec.answers.length) { toast(t('answer_required'), 'err'); return false; } }
        else if (!blanksOf(rec.text).length) { toast(t('blank_required'), 'err'); return false; }
        const Q = window.ApexQuality; if (Q) { const v = Q.validateExamQuestion({ ...rec, topic: rec.subjectId || 'general' }, { requireExplanation: false }); if (!v.valid) { toast(v.errors.map((e) => e.message).join(' · '), 'err'); return false; } }
        if (q) await db.put('questions', { ...rec, updated: Date.now() }); else await db.create('questions', rec, 'q'); toast(t('saved'), 'ok'); draw(); } }] });
  }

// ============ TXT bulk import (one question per line, columns separated by |) ============
const IMPORT_TYPE = { mcq: 'mcq', 'اختيار': 'mcq', tf: 'tf', 'صح': 'tf', short: 'short', 'قصير': 'short', blank: 'blank', 'فراغ': 'blank' };
const IMPORT_DIFF = { easy: 'easy', medium: 'medium', hard: 'hard', 'سهل': 'easy', 'متوسط': 'medium', 'صعب': 'hard' };
const TRUE_WORDS = ['صح', 'ص', 'true', 'yes', '1', 'نعم', '✓'];
const FALSE_WORDS = ['خطأ', 'خ', 'false', 'no', '0', 'لا', '✗'];
const QUESTIONS_TEMPLATE = [
  '# قالب استيراد الأسئلة - APEX 27',
  '# افصل الأعمدة بالرمز |   ، سطر لكل سؤال ، والأسطر التي تبدأ بـ # تُتجاهل',
  '#',
  '# اختيار من متعدد:  mcq|السؤال|خيار1|خيار2|خيار3|خيار4|رقم الإجابة الصحيحة 1-4|الشرح|الصعوبة',
  'mcq|ما وحدة قياس كمية المادة في النظام الدولي؟|غرام|مول|لتر|ملليمتر|2|المول وحدة كمية المادة|easy',
  '#',
  '# صح أو خطأ:  tf|العبارة|صح أو خطأ|الشرح|الصعوبة',
  'tf|الماء يغلي عند 100 درجة مئوية تحت الضغط الجوي المعتاد|صح|الغليان عند 100 درجة في الضغط الجوي|easy',
  '#',
  '# إجابة قصيرة:  short|السؤال|إجابة مقبولة;بديلة|الشرح|الصعوبة   (افصل البدائل بـ ;)',
  'short|ما اسم أكبر عضو في جسم الإنسان؟|الجلد;الجلدة|الجلد هو أكبر عضو في الجسم|medium',
  '#',
  '# ملء الفراغ:  blank|الجملة مع الكلمة المخفية بين [[ ]]|الشرح|الصعوبة',
  'blank|يتكون الدم من [[البلازما]] وخلايا الدم.|البلازما هي الجزء السائل من الدم|medium',
  ''
].join('\n');
const QUESTIONS_FORMAT_HELP = [
  'كل سطر = سؤال واحد. الأعمدة مفصولة بالرمز |',
  '',
  'mcq|السؤال|خيار1|خيار2|خيار3|خيار4|رقم الصحيح 1-4|الشرح|الصعوبة',
  'tf|العبارة|صح أو خطأ|الشرح|الصعوبة',
  'short|السؤال|إجابة;بديلة|الشرح|الصعوبة',
  'blank|جملة فيها [[الكلمة]] المخفية|الشرح|الصعوبة',
  '',
  'الشرح والصعوبة اختياريان (easy / medium / hard أو سهل / متوسط / صعب).',
  'الأسطر التي تبدأ بـ # تُتجاهل.'
].join('\n');

function parseQuestionsTxt(raw) {
  const items = [], errors = [];
  String(raw || '').replace(/^\uFEFF/, '').split(/\r?\n/).forEach((line, i) => {
    const ln = i + 1, s = line.trim();
    if (!s || s.startsWith('#')) return;
    const fail = (msg) => errors.push({ ln, msg });
    const f = (s.includes('|') ? s.split('|') : s.split('\t')).map((x) => x.trim());
    const type = IMPORT_TYPE[(f[0] || '').toLowerCase()];
    if (!type) return fail(`نوع السؤال غير معروف "${f[0]}"`);
    const text = f[1] || '';
    if (!text) return fail('نص السؤال فارغ');
    const diff = IMPORT_DIFF[(f[type === 'mcq' ? 8 : type === 'tf' || type === 'short' ? 4 : 3] || '').toLowerCase()] || 'medium';
    if (type === 'mcq') {
      const opts = f.slice(2, 6);
      const pairs = opts.map((o, k) => ({ o, k })).filter((x) => x.o);
      const no = Number(f[6]);
      if (pairs.length < 2) return fail('يلزم خياران على الأقل');
      if (!Number.isInteger(no) || no < 1 || no > 4 || !opts[no - 1]) return fail('رقم الإجابة الصحيحة (1-4) يجب أن يشير إلى خيار غير فارغ');
      items.push({ type, text, options: pairs.map((x) => x.o), correct: pairs.findIndex((x) => x.k === no - 1), explanation: f[7] || '', difficulty: diff });
    } else if (type === 'tf') {
      const v = (f[2] || '').toLowerCase();
      if (TRUE_WORDS.includes(v)) items.push({ type, text, correct: true, explanation: f[3] || '', difficulty: diff });
      else if (FALSE_WORDS.includes(v)) items.push({ type, text, correct: false, explanation: f[3] || '', difficulty: diff });
      else fail('قيمة صح/خطأ غير مفهومة');
    } else if (type === 'short') {
      const answers = (f[2] || '').split(';').map((x) => x.trim()).filter(Boolean);
      if (!answers.length) return fail('يلزم إجابة مقبولة واحدة على الأقل');
      items.push({ type, text, answers, explanation: f[3] || '', difficulty: diff });
    } else {
      if (!/\[\[[^\]]+\]\]/.test(text)) return fail('نص الفراغ يجب أن يحتوي على [[الكلمة]]');
      items.push({ type, text, explanation: f[2] || '', difficulty: diff });
    }
  });
  return { items, errors };
}

async function importQuestionsTxt(onDone) {
  const ar = getLang() === 'ar'; const L = (a, e) => (ar ? a : e);
  const subjects = await listSubjects();
  let parsed = { items: [], errors: [] };
  const ta = h('textarea', { rows: 8, placeholder: L('الصق الأسئلة هنا، سطر لكل سؤال', 'Paste questions here, one per line'), style: { direction: 'ltr', textAlign: 'left', fontFamily: 'monospace', fontSize: '.85rem', width: '100%' } });
  const pv = h('div', { class: 'small', style: { maxHeight: '170px', overflowY: 'auto', marginTop: '8px' } });
  const subj = h('select', null, h('option', { value: '' }, t('none')), subjects.map((s) => h('option', { value: s.id }, s.name)));
  const preview = () => {
    parsed = parseQuestionsTxt(ta.value);
    const Q = window.ApexQuality; if (Q && parsed.items.length) { const v = Q.validateExamQuestions(parsed.items, { requireExplanation: false, requireTopic: false }); v.rejected.forEach((r) => parsed.errors.push({ ln: '?', msg: r.errors.map((e) => e.message).join('; ') })); parsed.items = v.accepted; }
    pv.textContent = '';
    pv.append(h('div', { class: 'row wrap' },
      h('b', { style: { color: '#16a34a' } }, L(`صالح: ${parsed.items.length}`, `Valid: ${parsed.items.length}`)),
      h('span', { class: 'muted' }, L(`أخطاء: ${parsed.errors.length}`, `Errors: ${parsed.errors.length}`))));
    parsed.errors.slice(0, 12).forEach((e) => pv.append(h('div', { style: { color: '#dc2626' } }, L(`سطر ${e.ln}: ${e.msg}`, `Line ${e.ln}: ${e.msg}`))));
    if (parsed.errors.length > 12) pv.append(h('div', { class: 'muted' }, '…'));
  };
  ta.addEventListener('input', preview);
  const file = h('input', { type: 'file', accept: '.txt,text/plain', onchange: async (e) => { const f = e.target.files?.[0]; if (f) { ta.value = await f.text(); preview(); } } });
  const template = h('button', { class: 'btn ghost small', type: 'button', onclick: () => download(new Blob([QUESTIONS_TEMPLATE], { type: 'text/plain;charset=utf-8' }), 'apex27-questions-template.txt'), html: icon('download') + `<span>${L('تنزيل القالب', 'Download template')}</span>` });
  const docsT = (await db.getAll('documents')).filter((d) => d.kind !== 'note'); const docSelT = h('select', null, h('option', { value: '' }, L('كل المصادر', 'All sources')), apexSrcOptions(docsT));
  modal({
    title: L('استيراد أسئلة من ملف TXT', 'Import questions from TXT'),
    wide: true,
    body: h('div', null,
      h('details', { class: 'mb' }, h('summary', null, L('طريقة الكتابة (اضغط للعرض)', 'Format (tap to show)')),
        h('pre', { style: { whiteSpace: 'pre-wrap', fontSize: '.8rem', direction: 'ltr', textAlign: 'left' } }, QUESTIONS_FORMAT_HELP)),
      h('div', { class: 'row wrap mb' }, template, file),
      h('div', { class: 'field' }, h('label', null, t('subject')), subj),
      h('div', { class: 'field' }, h('label', null, L('المصدر (الشيت)', 'Source (sheet)')), docSelT),
      h('div', { class: 'field' }, h('label', null, L('الأسئلة', 'Questions')), ta),
      pv),
    actions: [
      { label: t('cancel'), kind: 'ghost' },
      { label: L('استيراد', 'Import'), onClick: async () => {
        preview();
        if (!parsed.items.length) { toast(L('لا توجد أسئلة صالحة للاستيراد', 'No valid questions to import'), 'err'); return false; }
        for (const q of parsed.items) await db.create('questions', { ...q, subjectId: subj.value || null, sourceDocId: docSelT.value || null, source: 'txt' }, 'q');
        toast(L(`تم استيراد ${parsed.items.length} سؤال`, `Imported ${parsed.items.length} questions`), 'ok');
        if (onDone) onDone();
      } }
    ]
  });
}

  async function examEditor(e) {
    const [subjects, questions] = await Promise.all([listSubjects(), db.getAll('questions')]); const v = { title: '', subjectId: '', mode: 'random', count: 10, difficulty: 'any', minutes: 20, questionIds: [], shuffleOptions: true, ...(e || {}) }; const picked = new Set(v.questionIds);
    const docsAll = await db.getAll('documents');
    const f = {}; const mk = (k, el) => (f[k] = el);
    const list = h('div', { style: { maxHeight: '260px', overflowY: 'auto' } });
    const drawList = () => { list.textContent = ''; const sid = f.subjectId.value; const did = f.documentId ? f.documentId.value : ''; const qs = questions.filter((q) => (!sid || q.subjectId === sid) && (!did || q.sourceDocId === did)); if (!qs.length) list.append(h('p', { class: 'muted' }, t('no_questions'))); qs.forEach((q) => list.append(h('label', { class: 'list-item' }, h('input', { type: 'checkbox', checked: picked.has(q.id), onchange: (ev) => (ev.target.checked ? picked.add(q.id) : picked.delete(q.id)) }), h('span', { class: 'grow ellipsis' }, q.type === 'blank' ? blankPrompt(q.text) : q.text), h('span', { class: 'chip' }, typeLabel(q.type))))); };
    const manual = h('div'); const rnd = h('div'); const upd = () => { manual.classList.toggle('hidden', f.mode.value !== 'manual'); rnd.classList.toggle('hidden', f.mode.value !== 'random'); if (f.mode.value === 'manual') drawList(); };
    rnd.append(h('div', { class: 'grid cols-2' }, h('div', { class: 'field' }, h('label', null, t('question_count')), mk('count', h('input', { type: 'number', min: 1, max: 200, value: v.count }))), h('div', { class: 'field' }, h('label', null, t('difficulty')), mk('difficulty', h('select', null, ['any', ...DIFFS].map((d) => h('option', { value: d, selected: d === v.difficulty }, t('diff_' + d)))))))); manual.append(list);
    const body = h('div', null, h('div', { class: 'field' }, h('label', null, t('title')), mk('title', h('input', { value: v.title }))), h('div', { class: 'grid cols-3' }, h('div', { class: 'field' }, h('label', null, t('subject')), mk('subjectId', h('select', { onchange: () => { picked.clear(); upd(); } }, h('option', { value: '' }, t('all_subjects')), subjects.map((s) => h('option', { value: s.id, selected: s.id === v.subjectId }, s.name))))), h('div', { class: 'field' }, h('label', null, L('المصدر (الشيت)', 'Source (sheet)')), mk('documentId', h('select', null, h('option', { value: '' }, L('كل المصادر', 'All sources')), docsAll.filter((d) => d.kind !== 'note').map((d) => h('option', { value: d.id, selected: d.id === v.documentId }, d.name))))), h('div', { class: 'field' }, h('label', null, t('selection')), mk('mode', h('select', { onchange: upd }, [['random', t('mode_random')], ['manual', t('mode_manual')]].map(([a, b]) => h('option', { value: a, selected: a === v.mode }, b))))), h('div', { class: 'field' }, h('label', null, t('time_limit_min')), mk('minutes', h('input', { type: 'number', min: 0, value: v.minutes, placeholder: t('no_limit') })))), rnd, manual);
    modal({ title: e ? t('edit_exam') : t('create_exam'), wide: true, body, actions: [{ label: t('cancel'), kind: 'ghost' }, { label: t('save'), onClick: async () => {
      const title = f.title.value.trim(); if (!title) { toast(t('field_required', { f: t('title') }), 'err'); return false; }
      const rec = { ...(e || {}), title, subjectId: f.subjectId.value || null, documentId: f.documentId.value || null, mode: f.mode.value, count: Math.max(1, Number(f.count.value) || 10), difficulty: f.difficulty.value, minutes: Math.max(0, Number(f.minutes.value) || 0), questionIds: f.mode.value === 'manual' ? [...picked] : [] };
      if (rec.mode === 'manual' && !rec.questionIds.length) { toast(t('pick_questions'), 'err'); return false; }
      if (e) await db.put('exams', { ...rec, updated: Date.now() }); else await db.create('exams', rec, 'exam'); toast(t('saved'), 'ok'); draw(); } }] }); upd();
  }
  await draw();
}

// ============ TAKE ============
async function takeExam(root, id) {
  const exam = await db.get('exams', id); if (!exam) { root.append(emptyState(t('not_found'), 'empty-generic')); return; }
  const bank = await db.getAll('questions');
  const SKEY = 'apex.exam.session.v1:' + exam.id;
  const saveSession = () => { try { localStorage.setItem(SKEY, serializeSession(session)); } catch (e) { /* storage full: exam continues in memory */ } };
  const clearSession = () => { try { localStorage.removeItem(SKEY); } catch (e) {} };

  // Restore a previous in-progress session for this exam, if any.
  let restored = null, restoredExpired = false;
  try { const r = restoreSession(localStorage.getItem(SKEY), Date.now()); restored = r.state; restoredExpired = r.expired; } catch (e) {}
  if (!restored) {
    try {
      const dk = 'apex-exam-draft:' + exam.id;
      const draft = JSON.parse(localStorage.getItem(dk) || 'null');
      if (draft && Array.isArray(draft.qs) && draft.qs.length && Date.now() - (draft.savedAt || 0) < 7 * 86400000) {
        const startedAt = draft.startedAt || Date.now();
        restored = { v: 1, examId: exam.id, qids: draft.qs.map((q) => q.id), orders: draft.qs.map((q) => (Array.isArray(q._order) ? q._order : null)), answers: draft.answers || {}, flags: draft.flagged || [], idx: draft.idx || 0, startedAt, endAt: (exam.minutes || 0) > 0 ? startedAt + exam.minutes * 60000 : null, submitting: false, done: false };
        restoredExpired = restored.endAt != null && Date.now() >= restored.endAt;
        localStorage.removeItem(dk);
      }
    } catch (e) { /* draft unreadable: fresh session */ }
  }

  let qs;
  if (restored) {
    const byId = new Map(bank.map((q) => [q.id, q]));
    qs = restored.qids.map((qid, i) => { const q = byId.get(qid); return q ? (restored.orders[i] ? { ...q, _order: restored.orders[i] } : q) : null; }).filter(Boolean);
    if (!qs.length) { restored = null; clearSession(); }
  }
  if (!restored) {
    qs = exam.mode === 'manual' ? exam.questionIds.map((qid) => bank.find((q) => q.id === qid)).filter(Boolean) : pickQuestions(exam.documentId ? bank.filter((q) => q.sourceDocId === exam.documentId) : bank, { count: exam.count, difficulty: exam.difficulty, subjectId: exam.subjectId });
    const Q = window.ApexQuality;
    if (Q && qs.length) { const v = Q.validateExamQuestions(qs, { requireExplanation: false, requireTopic: false }); if (v.rejected.length) toast(getLang() === 'ar' ? `تم استبعاد ${v.rejected.length} سؤال غير صالح من هذا الامتحان` : `${v.rejected.length} invalid question(s) were excluded from this exam`, 'err'); qs = v.accepted; }
    // R4: source-or-documentation gate (PART 7 acceptance).
    const undoc = qs.filter((q) => !documented(q));
    if (undoc.length) { toast(getLang() === 'ar' ? `تم استبعاد ${undoc.length} سؤال بلا مصدر أو شرح موثق` : `${undoc.length} question(s) without a source or explanation were excluded`, 'err'); qs = qs.filter((q) => documented(q)); }
    qs = qs.map((q) => (q.type === 'mcq' ? { ...q, _order: shuffle(q.options.map((_, i) => i)) } : q)); // shuffle display order only; stored index stays valid
  }
  if (!qs.length) { root.append(emptyState(t('no_questions'), 'empty-generic', h('button', { class: 'btn', onclick: () => go('exams') }, t('back')))); return; }

  const session = restored || createSession({ examId: exam.id, qs, minutes: exam.minutes || 0, now: Date.now() });
  const answers = session.answers; const flagged = new Set(session.flags); let idx = Math.min(session.idx || 0, qs.length - 1);
  const t0 = session.startedAt; let timerId = null;
  const sync = () => { session.answers = answers; session.flags = [...flagged]; session.idx = idx; saveSession(); };
  if (restored && !restoredExpired) toast(getLang() === 'ar' ? `استُؤنف امتحانك المحفوظ: ${Object.keys(answers).length} إجابة محفوظة` : `Resumed your saved exam: ${Object.keys(answers).length} answer(s) kept`, 'ok');

  const stage = h('div'); const timerEl = h('span', { class: 'timer' }); const nav = h('div', { class: 'qnum', role: 'navigation', 'aria-label': getLang() === 'ar' ? 'التنقل بين الأسئلة' : 'Question navigation' });
  const progFill = h('i', { style: { width: '0%' } }); const progLbl = h('span', { class: 'small muted' });
  root.append(h('div', { class: 'ds-exam-bar' }, h('div', { class: 'row wrap' }, h('div', { class: 'grow' }, h('h2', null, exam.title), progLbl), session.endAt ? h('div', { class: 'row', html: icon('clock') + ' ' }, timerEl) : null), h('div', { class: 'progress mt-s', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(qs.length) }, progFill)), stage);
  const answered = (q) => { const a = answers[q.id]; return Array.isArray(a) ? a.some((x) => x && String(x).trim()) : a !== undefined && a !== null && String(a).trim() !== ''; };
  function draw() { const q = qs[idx]; stage.textContent = ''; nav.textContent = ''; const doneN = qs.filter((x) => answered(x)).length; progFill.style.width = `${Math.round(100 * doneN / qs.length)}%`; progLbl.textContent = (getLang() === 'ar' ? `أجبت عن ${doneN} من ${qs.length}` : `Answered ${doneN} of ${qs.length}`) + (flagged.size ? (getLang() === 'ar' ? ` · معلّمة للمراجعة: ${flagged.size}` : ` · marked: ${flagged.size}`) : ''); qs.forEach((x, i) => nav.append(h('button', { class: (i === idx ? 'cur ' : '') + (answered(x) ? 'ans ' : '') + (flagged.has(x.id) ? 'flagged' : ''), 'aria-label': (getLang() === 'ar' ? 'السؤال ' : 'Question ') + (i + 1) + (answered(x) ? (getLang() === 'ar' ? ' — تمت الإجابة' : ' — answered') : '') + (flagged.has(x.id) ? (getLang() === 'ar' ? ' — معلّم للمراجعة' : ' — marked for review') : ''), 'aria-current': i === idx ? 'true' : null, title: flagged.has(x.id) ? (getLang() === 'ar' ? 'معلّم للمراجعة' : 'Marked for review') : '', onclick: () => { idx = i; sync(); draw(); } }, i + 1)));
    const card = h('div', { class: 'card' }, h('div', { class: 'row mb' }, h('span', { class: 'chip' }, `${idx + 1}/${qs.length}`), h('span', { class: 'chip' }, typeLabel(q.type)), h('span', { class: 'chip' }, t('diff_' + q.difficulty))));
    if (q.type === 'blank') {
      const parts = q.text.split(/\[\[[\s\S]*?\]\]/); const n = blanksOf(q.text).length; const line = h('div', { class: 'selectable', style: { fontSize: '1.25rem', lineHeight: '2.4' }, dir: 'auto' }); answers[q.id] = Array.isArray(answers[q.id]) ? answers[q.id] : Array(n).fill('');
      parts.forEach((p, i) => { line.append(p); if (i < n) line.append(h('input', { style: { width: '150px', display: 'inline-block', margin: '0 6px' }, value: answers[q.id][i] || '', oninput: (e) => { answers[q.id][i] = e.target.value; sync(); } })); }); card.append(line);
    } else {
      card.append(h('p', { class: 'selectable', style: { fontSize: '1.25rem', marginBottom: '16px' }, dir: 'auto' }, q.text));
      if (q.type === 'mcq') q._order.forEach((oi) => card.append(h('button', { class: 'q-opt' + (answers[q.id] === oi ? ' sel' : ''), onclick: () => { answers[q.id] = oi; sync(); draw(); } }, h('span', null, q.options[oi]))));
      else if (q.type === 'tf') [[true, t('true')], [false, t('false')]].forEach(([v, l]) => card.append(h('button', { class: 'q-opt' + (answers[q.id] === v ? ' sel' : ''), onclick: () => { answers[q.id] = v; sync(); draw(); } }, l)));
      else card.append(h('input', { value: answers[q.id] || '', placeholder: t('your_answer'), oninput: (e) => { answers[q.id] = e.target.value; sync(); } }));
    }
    stage.append(card, h('div', { class: 'ds-exam-nav' }, h('button', { class: 'btn secondary', disabled: idx === 0, onclick: () => { idx--; sync(); draw(); } }, t('previous')), h('button', { class: 'btn secondary', disabled: idx === qs.length - 1, onclick: () => { idx++; sync(); draw(); } }, t('next')), h('button', { class: flagged.has(q.id) ? 'btn secondary' : 'btn tertiary', 'aria-pressed': String(flagged.has(q.id)), onclick: () => { flagged.has(q.id) ? flagged.delete(q.id) : flagged.add(q.id); sync(); draw(); }, html: icon('star') + `<span>${flagged.has(q.id) ? (getLang() === 'ar' ? 'إزالة العلامة' : 'Unmark') : (getLang() === 'ar' ? 'علّم للمراجعة' : 'Mark for review')}</span>` }), h('span', { class: 'grow' }), h('button', { class: 'btn ok', 'data-primary': '1', onclick: () => submit(false), html: icon('check') + `<span>${t('submit_exam')}</span>` })), h('div', { class: 'mt' }, nav)); }
  async function submit(auto) {
    if (!beginSubmit(session)) return; // R2: guard before any await
    const un = qs.filter((q) => !answered(q)).length;
    if (!auto && !(await confirmDialog(un ? t('confirm_submit', { n: un }) : (getLang() === 'ar' ? 'أجبت عن كل الأسئلة. هل تريد تسليم الامتحان الآن؟' : 'You answered every question. Submit the exam now?'), { danger: false }))) { cancelSubmit(session); return; }
    clearInterval(timerId);
    const r = scoreAttempt(qs, answers);
    let rec;
    try {
      rec = await db.create('attempts', { examId: exam.id, title: exam.title, subjectId: exam.subjectId || null, ts: Date.now(), durationMs: Date.now() - t0, score: r.score, total: r.total, detail: r.detail, snapshot: qs.map((q) => { const { _order, ...rest } = q; return rest; }), autoSubmitted: !!auto, flaggedQuestionIds: [...flagged] }, 'att');
    } catch (e) {
      // R3: keep the session and answers; the student can retry the submit.
      cancelSubmit(session); saveSession();
      toast(getLang() === 'ar' ? 'تعذّر حفظ النتيجة — إجاباتك محفوظة، حاول التسليم مجددًا' : 'Could not save the result — your answers are kept, please submit again', 'err');
      return;
    }
    completeSubmit(session); clearSession();
    try { __r('js/services/academic-core.js').emit('EXAM_COMPLETED', { attemptId: rec.id, detail: r.detail, snapshot: rec.snapshot, ts: rec.ts }); } catch (e) { /* never block submitting */ } go(`exams/result/${rec.id}`);
  }
  if (session.endAt) { const tick = () => { const left = sessionLeftMs(session, Date.now()); timerEl.textContent = `${String(Math.floor(left / 60000)).padStart(2, '0')}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`; timerEl.style.color = left < 60000 ? 'var(--err)' : ''; if (left <= 0) { toast(t('time_up'), 'err'); submit(true); } }; tick(); timerId = setInterval(tick, 500); }
  sync(); draw();
  if (restoredExpired) { toast(getLang() === 'ar' ? 'انتهى وقت الامتحان أثناء إغلاق التطبيق — سُلّمت إجاباتك المحفوظة' : 'Exam time ended while the app was closed — your saved answers were submitted', 'err'); submit(true); }
  return () => clearInterval(timerId);
}

function analysisSnippetPatch(an, a, ar) {
  const mine = new Set(a.snapshot.map((q) => String(q.id)));
  const hard = an.hardest.filter((x) => mine.has(String(x.qid)) && x.pValue != null).slice(0, 5);
  const weak = an.weakTopics.filter((x) => x.sufficient && x.accuracy < 0.7).slice(0, 3);
  return { hard, weak };
}

async function resultView(root, id) {
  const a = await db.get('attempts', id); if (!a) { root.append(emptyState(t('not_found'), 'empty-generic')); return; }
  const pct = a.total ? Math.round(100 * a.score / a.total) : 0; let only = false; const list = h('div');
  const show = () => { list.textContent = ''; a.snapshot.forEach((q, i) => { const d = a.detail.find((x) => x.qid === q.id); const ok = d?.correct; if (only && ok) return;
    const card = h('div', { class: 'card mb' }, h('div', { class: 'row mb' }, h('span', { class: 'chip' }, `#${i + 1}`), h('span', { class: 'chip ' + (ok ? 'ok' : d?.points > 0 ? 'warn' : 'err') }, ok ? t('correct') : d?.points > 0 ? t('partial') : t('wrong'))), h('p', { class: 'bold mb', dir: 'auto' }, q.type === 'blank' ? blankPrompt(q.text) : q.text));
    const you = d?.answer; const fmt = (x) => (Array.isArray(x) ? x.join(' | ') : x === null || x === undefined || x === '' ? t('no_answer') : x);
    if (q.type === 'mcq') q.options.forEach((o, oi) => card.append(h('div', { class: 'q-opt ' + (oi === q.correct ? 'right' : oi === you ? 'wrong' : '') }, o, oi === you ? h('span', { class: 'chip', style: { marginInlineStart: 'auto' } }, t('your_answer')) : null)));
    else if (q.type === 'tf') card.append(h('p', null, `${t('your_answer')}: `, h('b', null, you === null || you === undefined ? t('no_answer') : you ? t('true') : t('false'))), h('p', null, `${t('correct_answer')}: `, h('b', null, q.correct ? t('true') : t('false'))));
    else if (q.type === 'short') card.append(h('p', null, `${t('your_answer')}: `, h('b', null, fmt(you))), h('p', null, `${t('correct_answer')}: `, h('b', null, (q.answers || []).join(' | '))));
    else card.append(h('p', null, `${t('your_answer')}: `, h('b', null, fmt(you))), h('p', null, `${t('correct_answer')}: `, h('b', null, blanksOf(q.text).map((x) => x[0]).join(' | '))));
    if (q.explanation) card.append(h('div', { class: 'banner mt-s' }, q.explanation));
    if (!ok && q.sourceDocId) card.append(h('button', { class: 'btn secondary sm mt-s', type: 'button', onclick: () => go(`library/doc/${encodeURIComponent(q.sourceDocId)}${q.sourcePage ? `?page=${q.sourcePage}` : ''}`), html: icon('book-open') + `<span>${q.sourcePage ? (getLang() === 'ar' ? `افتح صفحة المصدر ${q.sourcePage}` : `Open source page ${q.sourcePage}`) : (getLang() === 'ar' ? 'افتح المستند الأصلي' : 'Open source document')}</span>` }));
    list.append(card); }); if (!list.children.length) list.append(emptyState(t('all_correct'), 'empty-generic')); };
  let analysisCard = null;
  try {
    const Q = window.ApexQuality;
    if (Q) {
      const ar = getLang() === 'ar';
      const allAttempts = await db.getAll('attempts');
      const an = Q.itemAnalysis(allAttempts.length ? allAttempts : [a]);
      const { hard, weak } = analysisSnippetPatch(an, a, ar);
      if (hard.length || weak.length) {
        analysisCard = h('div', { class: 'card mb' }, h('h3', { class: 'mb' }, ar ? 'تحليل الأسئلة' : 'Item analysis'),
          weak.length ? h('div', { class: 'mb' }, h('b', null, ar ? 'مواضيع تحتاج مراجعة: ' : 'Topics to review: '), weak.map((w) => h('span', { class: 'chip err', style: { marginInlineEnd: '6px' } }, `${w.topic} · ${Math.round(w.accuracy * 100)}%`))) : null,
          hard.length ? h('div', null, h('b', null, ar ? 'أصعب الأسئلة (حسب محاولاتك):' : 'Hardest questions (from your attempts):'), hard.map((x) => { const q = a.snapshot.find((s) => String(s.id) === String(x.qid)); return h('div', { class: 'small mt-s', dir: 'auto' }, `${q ? (q.type === 'blank' ? blankPrompt(q.text) : q.text).slice(0, 90) : x.qid} — ${ar ? 'نسبة الصواب' : 'correct'} ${Math.round(x.pValue * 100)}% · n=${x.n}${x.discrimination != null ? ` · ${ar ? 'التمييز' : 'discrimination'} ${x.discrimination}` : (ar ? ' · التمييز يحتاج محاولات أكثر' : ' · discrimination needs more attempts')}`); })) : null,
          h('p', { class: 'small muted mt-s' }, ar ? `مبني على ${an.nAttempts} محاولة. نسبة الصواب المنخفضة تعني سؤالاً أصعب.` : `Based on ${an.nAttempts} attempt(s). A lower correct-rate means a harder question.`));
      }
    }
  } catch (e) { /* item analysis is advisory; never block the result view */ }
  root.append(h('div', { class: 'crumbs' }, h('button', { onclick: () => go('exams') }, t('nav_exams'))), pageHead(a.title || t('nav_exams'), new Date(a.ts).toLocaleString(getLang() === 'ar' ? 'ar-u-nu-latn' : 'en-US')),
    h('div', { class: 'card mb row wrap' }, h('div', { class: 'ring', style: { '--p': pct } }, h('div', null, `${pct}%`)), h('div', { class: 'stat grow' }, h('b', null, `${a.score} / ${a.total}`), h('span', null, `${t('time_taken')}: ${minutesToHM(a.durationMs / 60000)}`), a.autoSubmitted ? h('span', { class: 'chip warn' }, t('auto_submitted')) : null, a.flaggedQuestionIds?.length ? h('span', { class: 'chip warn' }, getLang() === 'ar' ? `معلّم للمراجعة: ${a.flaggedQuestionIds.length}` : `Marked: ${a.flaggedQuestionIds.length}`) : null),
      h('label', { class: 'row' }, h('input', { type: 'checkbox', onchange: (e) => { only = e.target.checked; show(); } }), t('only_incorrect')), h('button', { class: 'btn', onclick: () => go('exams'), html: icon('exam') + `<span>${t('back')}</span>` })), analysisCard, list); show();
}

};
__d['js/features/flashcards/card-editor.js'] = function(exports){'use strict';
Object.defineProperty(exports,'imageToDataUri',{enumerable:true,get:()=>imageToDataUri});
Object.defineProperty(exports,'openCardEditor',{enumerable:true,get:()=>openCardEditor});
Object.defineProperty(exports,'deckLabel',{enumerable:true,get:()=>deckLabel});
// Card editor modal: basic / reversed / cloze / image cards, tags, extra fields, rich text.
const db = __r('js/database/db.js');
const { h, sanitizeHtml, pickFiles, uniq } = __r('js/services/utils.js');
const { t } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { modal, toast, confirmDialog } = __r('js/components/ui.js');
const { clozeNumbers, expandNote } = __r('js/services/cloze.js');
const { newSchedule } = __r('js/services/srs.js');

async function imageToDataUri(file, max = 1280) {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); }); }
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height)); const c = document.createElement('canvas'); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); return c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.85);
}

function richField(label, html = '', { rtl = true } = {}) {
  const ed = h('div', { class: 'rich selectable', contenteditable: 'true', dir: 'auto', html: sanitizeHtml(html) });
  const cmd = (c, ic) => h('button', { type: 'button', class: 'btn small icon ghost', onmousedown: (e) => e.preventDefault(), onclick: () => { ed.focus(); document.execCommand(c); }, html: icon(ic) });
  ed.addEventListener('paste', (e) => { e.preventDefault(); const txt = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, txt); });
  const wrap = h('div', { class: 'field' }, h('label', null, label), h('div', { class: 'rtl-toolbar' }, cmd('bold', 'bold'), cmd('italic', 'italic'), cmd('underline', 'underline'), cmd('insertUnorderedList', 'ul')), ed);
  return { wrap, ed, get: () => sanitizeHtml(ed.innerHTML).replace(/^(<br>|\s)+$/, '') };
}

// existing: a card (edit mode: edits the whole note) or null; opts: {deckId}
async function openCardEditor({ card = null, deckId = null, onDone = () => {} } = {}) {
  // v5.305: occlusion notes edit in their studio (basic editor would drop masks)
  if (card && card.type === 'occlusion') {
    if (window.ApexParity) return window.ApexParity.openOcclusionStudio({ editCard: card, onDone });
    toast('Image Occlusion editor is not loaded', 'err'); return;
  }
  const decks = (await db.getAll('decks')).sort((a, b) => a.name.localeCompare(b.name));
  if (!decks.length) { toast(t('create_deck_first'), 'err'); return; }
  const noteCards = card ? (await db.byIndex('cards', 'noteId', card.noteId)) : [];
  const base = card || { type: 'basic', fields: {}, tags: [], deckId: deckId || decks[0].id };
  let type = base.type; const f = base.fields || {};
  const typeSel = h('select', { disabled: !!card, onchange: (e) => { type = e.target.value; redraw(); } }, ['basic', 'reversed', 'cloze', 'image'].map((x) => h('option', { value: x, selected: x === type }, t('type_' + x))));
  const deckSel = h('select', null, decks.map((d) => h('option', { value: d.id, selected: d.id === base.deckId }, deckLabel(d, decks))));
  const tags = h('input', { value: (base.tags || []).join(' '), placeholder: t('tags_ph') });
  const fields = h('div'); let rf = {}; let imgUri = null; let more = [...(f.more || [])];
  const imgPreview = h('div');
  function redraw() {
    fields.textContent = ''; rf = {};
    if (type === 'cloze') {
      rf.cloze = richField(t('cloze_text'), f.cloze || f.front || '');
      const mk = h('button', { type: 'button', class: 'btn small secondary', onmousedown: (e) => e.preventDefault(), onclick: () => {
        const sel = window.getSelection(); if (!sel.rangeCount || sel.isCollapsed || !rf.cloze.ed.contains(sel.anchorNode)) { toast(t('select_text_first'), 'err'); return; }
        const n = Math.max(0, ...clozeNumbers(rf.cloze.ed.textContent)) + 1; document.execCommand('insertText', false, `{{c${n}::${sel.toString()}}}`);
      }, html: icon('plus') + `<span>${t('make_cloze')}</span>` });
      fields.append(rf.cloze.wrap, h('div', { class: 'mb' }, mk, h('span', { class: 'small muted' }, ' ' + t('cloze_hint'))));
      rf.extra = richField(t('extra'), f.extra || ''); fields.append(rf.extra.wrap);
    } else {
      rf.front = richField(t('front'), f.front || ''); rf.back = richField(t('card_back'), f.back || ''); rf.extra = richField(t('extra'), f.extra || '');
      fields.append(rf.front.wrap);
      if (type === 'image') {
        const pick = h('button', { type: 'button', class: 'btn secondary small', onclick: async () => { const [file] = await pickFiles({ accept: 'image/*' }); if (!file) return; try { imgUri = await imageToDataUri(file); imgPreview.textContent = ''; imgPreview.append(h('img', { src: imgUri, style: { maxWidth: '240px', borderRadius: '12px' }, alt: '' })); } catch (e) { toast(e.message, 'err'); } }, html: icon('image') + `<span>${t('choose_image')}</span>` });
        const existing = (f.front || '').match(/<img[^>]+src="(data:[^"]+)"/i); if (existing) { imgPreview.textContent = ''; imgPreview.append(h('img', { src: existing[1], style: { maxWidth: '240px', borderRadius: '12px' }, alt: '' })); }
        fields.append(h('div', { class: 'field' }, pick, imgPreview));
      }
      fields.append(rf.back.wrap, rf.extra.wrap);
    }
    const moreBox = h('div'); const drawMore = () => { moreBox.textContent = ''; more.forEach((m, i) => moreBox.append(h('div', { class: 'row field' }, h('input', { value: m.name, placeholder: t('field_name'), style: { maxWidth: '35%' }, oninput: (e) => { m.name = e.target.value; } }), h('input', { value: m.value, placeholder: t('field_value'), oninput: (e) => { m.value = e.target.value; } }), h('button', { type: 'button', class: 'btn ghost small icon', onclick: () => { more.splice(i, 1); drawMore(); }, html: icon('x') })))); };
    drawMore(); if (type !== 'cloze') fields.append(moreBox, h('button', { type: 'button', class: 'btn ghost small', onclick: () => { more.push({ name: '', value: '' }); drawMore(); }, html: icon('plus') + `<span>${t('add_field')}</span>` }));
  }
  redraw();

  const typeInBox = h('input', { type: 'checkbox', checked: !!(f.typeIn) });
  const body = h('div', null, h('div', { class: 'grid cols-2' }, h('div', { class: 'field' }, h('label', null, t('card_type')), typeSel), h('div', { class: 'field' }, h('label', null, t('deck')), deckSel)), fields, h('div', { class: 'field mt' }, h('label', null, t('tags')), tags),
    h('label', { class: 'row mt-s' }, typeInBox, document.documentElement.lang === 'ar' ? 'كتابة الإجابة قبل الكشف (تعادل Anki)' : 'Type the answer before reveal (Anki parity)'));

  const save = async (close, again) => {
    const get = (k) => (rf[k] ? rf[k].get() : '');
    const nf = type === 'cloze' ? { cloze: get('cloze'), extra: get('extra') } : { front: get('front'), back: get('back'), extra: get('extra') };
    if (typeInBox.checked) nf.typeIn = 1;
    if (type === 'image' && imgUri && !/<img/i.test(nf.front)) nf.front = `<img src="${imgUri}">` + (nf.front || '');
    else if (type === 'image' && imgUri) nf.front = nf.front.replace(/<img[^>]*>/i, `<img src="${imgUri}">`);
    if (type !== 'cloze') { const mm = more.filter((m) => m.name.trim() || m.value.trim()).map((m) => ({ name: m.name.trim() || t('field'), value: sanitizeHtml(m.value) })); if (mm.length) nf.more = mm; }
    const textOnly = (s) => String(s || '').replace(/<[^>]*>/g, '').trim();
    if (type === 'cloze') { if (!clozeNumbers(nf.cloze).length) { toast(t('cloze_required'), 'err'); return false; } }
    else if (!textOnly(nf.front) && !/<img/i.test(nf.front || '')) { toast(t('front_required'), 'err'); return false; }
    else if (type !== 'image' && !textOnly(nf.back) && !/<img/i.test(nf.back || '')) { toast(t('back_required'), 'err'); return false; }
    const tagList = uniq(tags.value.split(/[\s,،]+/).filter(Boolean)); const dId = deckSel.value; const now = Date.now();
    if (card) {
      // edit whole note
      const wantOrds = expandNote({ type, fields: nf }).map((x) => x.ord); const have = new Map(noteCards.map((c) => [c.ord, c]));
      const orphans = noteCards.filter((c) => !wantOrds.includes(c.ord));
      if (orphans.length && !(await confirmDialog(t('confirm_cloze_orphans', { n: orphans.length })))) return false;
      for (const c of noteCards) { if (orphans.includes(c)) await db.remove('cards', c.id); else await db.put('cards', { ...c, fields: nf, tags: tagList, deckId: dId, updated: now }); }
      for (const ord of wantOrds) if (!have.has(ord)) await db.create('cards', { deckId: dId, noteId: card.noteId, guid: card.guid, ord, type, fields: nf, tags: tagList, ...newSchedule(now) }, 'card');
      toast(t('saved'), 'ok');
    } else {
      const noteId = db.uid('note'); const guid = db.uid('g').slice(2);
      for (const { ord } of expandNote({ type, fields: nf })) await db.create('cards', { deckId: dId, noteId, guid, ord, type: type === 'image' ? 'basic' : type, imageCard: type === 'image' ? 1 : 0, fields: nf, tags: tagList, ...newSchedule(now) }, 'card');
      toast(t('card_added'), 'ok');
    }
    onDone(); if (again) { Object.keys(rf).forEach((k) => { rf[k].ed.innerHTML = ''; }); imgUri = null; imgPreview.textContent = ''; more = []; redraw(); return false; }
  };
  const actions = [{ label: t('cancel'), kind: 'ghost' }];
  if (!card) actions.push({ label: t('save_and_new'), kind: 'secondary', keepOpen: true, onClick: (close) => save(close, true) });
  actions.push({ label: t('save'), onClick: (close) => save(close, false) });
  modal({ title: card ? t('edit_card') : t('add_card'), body, actions, wide: true });
}

const deckLabel = (d, all) => { const parts = []; let x = d; let g = 0; while (x && g++ < 10) { parts.unshift(x.name); x = x.parentId ? all.find((y) => y.id === x.parentId) : null; } return parts.join(' › '); };

};
__d['js/features/flashcards/flashcards.js'] = function(exports){'use strict';
const { aiAvailable, aiMenu, aiTileBtn, aiPageBtn, aiGenBtn, aiGenerate } = __r('js/features/ai/ai-actions.js');
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
const db = __r('js/database/db.js');
const { h, download, pickFiles, debounce, sanitizeHtml, readFileAsText, safeFileName, ymd, esc } = __r('js/services/utils.js');
const { t, getLang } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { getPrefs } = __r('js/services/prefs.js');
const { answer, buildQueue, deckCounts, intervalLabel, isMature, RATING, retention, DEFAULT_CFG } = __r('js/services/srs.js');
const { renderCard } = __r('js/services/cloze.js');
const { importApkg, exportApkg } = __r('js/services/apkg.js');
const { exportDeckJson, validateDeckJson, remapDeckJson, cardsToTsv, parseTsv, isClozeText } = __r('js/services/deck-io.js');
const { ymdOf } = __r('js/services/stats-calc.js');
const { toast, modal, confirmDialog, formDialog, emptyState, pageHead, progressBar, tabs, overflowMenu } = __r('js/components/ui.js');
const { openCardEditor, deckLabel } = __r('js/features/flashcards/card-editor.js');
const L = (a, e) => (getLang() === 'ar' ? a : e); // v5.208 chair: Anki import confirm used undefined L
const { newSchedule } = __r('js/services/srs.js');
const { go } = __r('js/router.js');
const { barChart } = __r('js/components/charts.js');

async function render(root, { args, params }) {
  const [mode, id] = args;
  if (mode === 'review') return reviewView(root, id || 'all');
  if (mode === 'browse') return browseView(root, params);
  if (mode === 'deck') return deckView(root, id);
  return decksView(root);
}

const descendants = (decks, id) => { const out = new Set([id]); let g = true; while (g) { g = false; decks.forEach((d) => { if (d.parentId && out.has(d.parentId) && !out.has(d.id)) { out.add(d.id); g = true; } }); } return out; };

// ================= DECK LIST =================
async function decksView(root) {
  const prefs = getPrefs(); const body = h('div');
  const primaryBtn = h('button', { class: 'btn btn-primary', 'data-primary': '1', id: 'fc-primary', onclick: () => newDeck(null), html: icon('plus') + `<span>${t('new_deck')}</span>` });
  root.append(pageHead(t('nav_flashcards'), t('flashcards_sub'), primaryBtn),
    h('div', { class: 'apex-action-row', role: 'toolbar', 'aria-label': L('إجراءات البطاقات', 'Card actions') },
      h('button', { class: 'btn secondary', type: 'button', onclick: () => aiGenerate({ kind: 'cards', onDone: () => draw() }), html: icon('ai') + `<span>${t('ai_gen_cards_btn')}</span>` }),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => newDeck(null), html: icon('plus') + `<span>${t('new_deck')}</span>` }),
      h('button', { class: 'btn ghost', type: 'button', onclick: importFlow, html: icon('upload') + `<span>${t('import')}</span>` }),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => go('flashcards/browse'), html: icon('search') + `<span>${t('browse')}</span>` }),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => window.ApexParity && window.ApexParity.openOcclusionStudio({ onDone: draw }), html: icon('image') + `<span>${L('إخفاء صورة', 'Image Occlusion')}</span>` })),
    body);

  async function draw() {
    const [decks, cards, reviews] = await Promise.all([db.getAll('decks'), db.getAll('cards'), db.getAll('reviews')]);
    const today = ymd(); const newDone = reviews.filter((r) => r.prevState === 'new' && ymdOf(r.ts) === today && !r.imported).length;
    const opts = { newLimit: prefs.newPerDay, newDoneToday: newDone }; const now = Date.now(); body.textContent = '';
    const active = cards.filter((c) => !c.suspended); const all = deckCounts(active, now, opts);
    const reviewedToday = reviews.filter((r) => ymdOf(r.ts) === today).length; const ret = retention(reviews.filter((r) => Date.now() - r.ts < 30 * 86400000));
    body.append(h('div', { class: 'grid cols-4 mb' },
      stat(t('new'), all.new, '#3B82F6'), stat(t('learning'), all.learning, 'var(--err)'), stat(t('due'), all.due, 'var(--ok)'), stat(t('mature'), all.mature, 'var(--accent)')),
      h('div', { class: 'card mb' }, h('div', { class: 'row wrap' }, h('div', { class: 'grow' }, h('b', null, t('daily_review_goal')), h('div', { class: 'small muted' }, t('reviews_goal', { n: reviewedToday, g: prefs.dailyReviewGoal })), h('div', { class: 'mt-s' }, progressBar(100 * reviewedToday / Math.max(1, prefs.dailyReviewGoal)))),
        h('div', { class: 'stat' }, h('b', null, ret === null ? '—' : `${Math.round(ret * 100)}%`), h('span', null, t('retention_30d'))),
        h('button', { class: 'btn secondary', disabled: !(all.new + all.learning + all.due), onclick: () => go('flashcards/review/all'), html: icon('play') + `<span>${t('study_all')}</span>` }))));
    const dueTotal = all.new + all.learning + all.due;
    primaryBtn.innerHTML = dueTotal ? icon('play') + `<span>${t('study_all')}</span>` : icon('plus') + `<span>${t('new_deck')}</span>`;
    primaryBtn.onclick = dueTotal ? () => go('flashcards/review/all') : () => newDeck(null);
    if (!decks.length) { body.append(emptyState(t('no_decks'), 'empty-flashcards', h('button', { class: 'btn', onclick: () => newDeck(null), html: icon('plus') + `<span>${t('new_deck')}</span>` }))); return; }
    const kids = (pid) => decks.filter((d) => (d.parentId || null) === pid).sort((a, b) => a.name.localeCompare(b.name));
    const list = h('div', { class: 'card' });
    const row = (d, depth) => {
      const ids = descendants(decks, d.id); const dc = deckCounts(active.filter((c) => ids.has(c.deckId)), now, opts);
      const pct = dc.total ? Math.round(100 * (dc.mature + dc.young) / dc.total) : 0;
      list.append(h('div', { class: 'deck-row', style: { paddingInlineStart: `${14 + depth * 26}px` } },
        h('div', { class: 'ico list-item', style: { padding: 0 }, html: icon(depth ? 'folder' : 'cards') }),
        h('a', { class: 'grow', href: `#/flashcards/deck/${d.id}`, style: { color: 'inherit' } }, h('b', null, d.name), h('div', { class: 'small muted' }, `${t('n_cards', { n: dc.total })} · ${t('learned_pct', { p: pct })}`), h('div', { style: { maxWidth: '240px' } }, progressBar(pct, 'ok'))),
        h('div', { class: 'counts' }, h('span', { class: 'n', title: t('new') }, dc.new), h('span', { class: 'l', title: t('learning') }, dc.learning), h('span', { class: 'd', title: t('due') }, dc.due)),
        h('button', { class: 'btn small secondary', disabled: !(dc.new + dc.learning + dc.due), onclick: () => go(`flashcards/review/${d.id}`), html: icon('play') + `<span>${t('study')}</span>` })));
      kids(d.id).forEach((k) => row(k, depth + 1));
    };
    kids(null).forEach((d) => row(d, 0)); body.append(list);
  }
  const stat = (l, v, c) => h('div', { class: 'card stat' }, h('b', { style: { color: c } }, v), h('span', null, l));
  await draw();

  async function newDeck(parentId) {
    const decks = await db.getAll('decks');
    const r = await formDialog({ title: t('new_deck'), fields: [{ name: 'name', label: t('deck_name'), required: true }, { name: 'parentId', label: t('parent_deck'), type: 'select', value: parentId || '', options: [{ value: '', label: t('none') }, ...decks.map((d) => ({ value: d.id, label: deckLabel(d, decks) }))] }] });
    if (r) { await db.create('decks', { name: r.name, parentId: r.parentId || null }, 'deck'); draw(); }
  }

  async function importFlow() {
    const [file] = await pickFiles({ accept: '.apkg,.json,.txt,.tsv,.csv,application/zip,application/json,text/plain' }); if (!file) return;
    const name = file.name.toLowerCase(); const prog = h('div'); const bar = progressBar(0); prog.append(h('p', null, file.name), bar);
    const m = modal({ title: t('importing'), body: prog, actions: [] });
    const setP = (p) => bar.firstChild.style.width = `${Math.round(p * 100)}%`;
    try {
      let result;
      if (name.endsWith('.apkg')) {
        const r = await importApkg(await file.arrayBuffer(), { onProgress: setP }); const existing = await existingGuids();
        const dedup = r.cards.filter((c) => !(c.guid && existing.has(c.guid + '|' + c.ord))); const skipped = r.cards.length - dedup.length;
        const keepDecks = new Set(dedup.map((c) => c.deckId)); const decks = r.decks.filter((d) => keepDecks.has(d.id) || r.decks.some((x) => x.parentId === d.id && keepDecks.has(x.id)));
        // v5.162: preview + explicit confirmation before any write.
        const okImport = await confirmDialog(L(`استيراد ${dedup.length} بطاقة في ${decks.length} مجموعة؟` + (skipped ? ` سيُتخطى ${skipped} مكررة.` : '') + (r.warnings.length ? ` تحذيرات: ${r.warnings.slice(0, 3).join('؛ ')}` : ''), `Import ${dedup.length} cards into ${decks.length} decks?`));
        if (!okImport) { m.close(); return; }
        await db.putMany('decks', decks); await db.putMany('cards', dedup.map((c) => ({ ...c })), { validate: false });
        const kept = new Set(dedup.map((c) => c.id)); await db.putMany('reviews', r.reviews.filter((x) => kept.has(x.cardId)), { validate: false });
        result = { cards: dedup.length, decks: decks.length, skipped, warnings: r.warnings };
      } else if (name.endsWith('.json')) {
        const o = JSON.parse(await readFileAsText(file)); const err = validateDeckJson(o); if (err) throw new Error(err);
        const r = remapDeckJson(o, await existingGuids()); await db.putMany('decks', r.decks); await db.putMany('cards', r.cards, { validate: false }); await db.putMany('reviews', r.reviews, { validate: false });
        result = { cards: r.cards.length, decks: r.decks.length, skipped: r.skipped, warnings: [] };
      } else {
        const rows = parseTsv(await readFileAsText(file)); if (!rows.length) throw new Error(t('no_rows_found'));
        const deck = await db.create('decks', { name: file.name.replace(/\.[^.]+$/, ''), parentId: null }, 'deck'); const now = Date.now();
        const cards = rows.map((r) => { const cl = isClozeText(r.front); return { id: db.uid('card'), deckId: deck.id, noteId: db.uid('note'), ord: cl ? 1 : 0, type: cl ? 'cloze' : 'basic', fields: cl ? { cloze: sanitizeHtml(r.front), extra: sanitizeHtml(r.back) } : { front: sanitizeHtml(r.front), back: sanitizeHtml(r.back) }, tags: r.tags, created: now, updated: now, ...newSchedule(now) }; });
        await db.putMany('cards', cards, { validate: false }); result = { cards: cards.length, decks: 1, skipped: 0, warnings: [] };
      }
      m.close(); setSummary(t('import_done'), [t('import_summary', { c: result.cards, d: result.decks }), result.skipped ? t('import_skipped', { n: result.skipped }) : '', ...result.warnings.map((w) => '⚠ ' + w)].filter(Boolean)); draw();
    } catch (e) { m.close(); console.error(e); setSummary(t('import_failed'), [e.message], true); }
  }
  const existingGuids = async () => new Set((await db.getAll('cards')).filter((c) => c.guid).map((c) => c.guid + '|' + c.ord));
  const setSummary = (title, lines, err) => modal({ title, body: h('div', null, lines.map((l) => h('p', { class: err ? 'banner err mb' : 'mb' }, l))), actions: [{ label: t('close') }] });
}

// ================= DECK DETAIL =================
async function deckView(root, id) {
  const deck = await db.get('decks', id); if (!deck) { root.append(emptyState(t('not_found'), 'empty-flashcards')); return; }
  const body = h('div'); const prefs = getPrefs();
  root.append(h('div', { class: 'crumbs' }, h('button', { onclick: () => go('flashcards') }, t('nav_flashcards')), ' / ', h('b', null, deck.name)),
    pageHead(deck.name, null,
      h('button', { class: 'btn secondary', onclick: () => openCardEditor({ deckId: id, onDone: draw }), html: icon('plus') + `<span>${t('add_card')}</span>` }),
      h('button', { class: 'btn btn-primary', 'data-primary': '1', id: 'study-btn', onclick: () => go(`flashcards/review/${id}`), html: icon('play') + `<span>${t('study')}</span>` })),
    h('div', { class: 'apex-action-row', role: 'toolbar', 'aria-label': L('إجراءات المجموعة', 'Deck actions') },
      h('button', { class: 'btn secondary', type: 'button', onclick: () => aiGenerate({ kind: 'cards', deckId: id, onDone: () => draw() }), html: icon('ai') + `<span>${t('ai_gen_cards_btn')}</span>` }),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => go(`flashcards/browse?deck=${id}`), html: icon('list') + `<span>${t('browse')}</span>` }),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => window.ApexParity && window.ApexParity.openOcclusionStudio({ deckId: id, onDone: draw }), html: icon('image') + `<span>${L('إخفاء صورة', 'Image Occlusion')}</span>` }),
      h('button', { class: 'btn ghost', type: 'button', onclick: menu, html: icon('edit') + `<span>${t('manage')}</span>` })),
    body);
  async function draw() {
    const [decks, cards, reviews] = await Promise.all([db.getAll('decks'), db.getAll('cards'), db.getAll('reviews')]);
    const ids = descendants(decks, id); const mine = cards.filter((c) => ids.has(c.deckId)); const myIds = new Set(mine.map((c) => c.id)); const rev = reviews.filter((r) => myIds.has(r.cardId));
    const today = ymd(); const newDone = reviews.filter((r) => r.prevState === 'new' && ymdOf(r.ts) === today && !r.imported && myIds.has(r.cardId)).length;
    const dc = deckCounts(mine.filter((c) => !c.suspended), Date.now(), { newLimit: prefs.newPerDay, newDoneToday: newDone }); const ret = retention(rev);
    body.textContent = '';
    document.getElementById('study-btn').disabled = !(dc.new + dc.learning + dc.due);
    body.append(h('div', { class: 'grid cols-4 mb' }, [[t('new'), dc.new, '#3B82F6'], [t('learning'), dc.learning, 'var(--err)'], [t('due'), dc.due, 'var(--ok)'], [t('total'), dc.total, 'var(--text)']].map(([l, v, c]) => h('div', { class: 'card stat' }, h('b', { style: { color: c } }, v), h('span', null, l)))));
    const days = []; for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(ymd(d)); }
    const counts = {}; rev.forEach((r) => { const k = ymdOf(r.ts); counts[k] = (counts[k] || 0) + 1; });
    const dueFwd = []; for (let i = 0; i < 14; i++) { const d = new Date(); d.setDate(d.getDate() + i); const k = ymd(d); dueFwd.push({ label: String(d.getDate()), value: mine.filter((c) => c.state === 'review' && !c.suspended && (i === 0 ? ymdOf(c.due) <= k : ymdOf(c.due) === k)).length }); }
    body.append(h('div', { class: 'grid cols-2' }, h('div', { class: 'card' }, h('h3', { class: 'mb' }, t('reviews_14d')), barChart(days.map((d) => ({ label: d.slice(8), value: counts[d] || 0 })), { label: t('reviews_14d') })),
      h('div', { class: 'card' }, h('h3', { class: 'mb' }, t('forecast_14d')), barChart(dueFwd, { label: t('forecast_14d') }))),
      h('div', { class: 'card mt' }, h('div', { class: 'row wrap' }, h('div', { class: 'stat' }, h('b', null, dc.mature), h('span', null, t('mature'))), h('div', { class: 'stat' }, h('b', null, dc.young), h('span', null, t('young'))), h('div', { class: 'stat' }, h('b', null, ret === null ? '—' : `${Math.round(ret * 100)}%`), h('span', null, t('retention'))), h('div', { class: 'stat' }, h('b', null, rev.length), h('span', null, t('total_reviews'))))));
    if (window.ApexParity) { const pc = window.ApexParity.statsCard(h, mine, rev, { newPerDay: prefs.newPerDay }); if (pc) body.append(pc); }
    if (!mine.length) body.append(emptyState(t('deck_empty'), 'empty-flashcards'));
  }
  async function menu() {
    const m = modal({ title: deck.name, body: h('div', null, [
      ['edit', t('rename'), async () => { const r = await formDialog({ title: t('rename'), fields: [{ name: 'name', label: t('deck_name'), value: deck.name, required: true }] }); if (r) { await db.update('decks', id, { name: r.name }); go('flashcards/deck/' + id); } }],
      ['plus', t('add_subdeck'), async () => { const r = await formDialog({ title: t('add_subdeck'), fields: [{ name: 'name', label: t('deck_name'), required: true }] }); if (r) { await db.create('decks', { name: r.name, parentId: id }, 'deck'); toast(t('saved'), 'ok'); } }],
      ['merge', t('merge_into'), mergeFlow], ['move', t('move_deck'), moveDeckFlow],
      ['download', t('export_apkg'), () => exportFlow('apkg')], ['download', t('export_json'), () => exportFlow('json')], ['download', t('export_tsv'), () => exportFlow('tsv')],
      ['trash', t('delete'), deleteFlow]
    ].map(([ic, label, fn]) => h('button', { class: 'list-item', style: { width: '100%', textAlign: 'start', color: ic === 'trash' ? 'var(--err)' : '' }, onclick: () => { m.close(); fn(); }, html: icon(ic) + `<b>${esc(label)}</b>` }))), actions: [{ label: t('close'), kind: 'ghost' }] });
  }
  async function pickOtherDeck(title, excludeSub = true) {
    const decks = await db.getAll('decks'); const ex = descendants(decks, id);
    const opts = decks.filter((d) => !ex.has(d.id)).map((d) => ({ value: d.id, label: deckLabel(d, decks) })); if (excludeSub === 'root') opts.unshift({ value: '', label: t('none') });
    if (!opts.length) { toast(t('no_other_decks'), 'err'); return undefined; } const r = await formDialog({ title, fields: [{ name: 'to', label: t('destination'), type: 'select', options: opts }] }); return r ? r.to : undefined;
  }
  async function mergeFlow() {
    const to = await pickOtherDeck(t('merge_into')); if (!to) return;
    if (!(await confirmDialog(t('confirm_merge', { a: deck.name }), { danger: false }))) return;
    const decks = await db.getAll('decks'); const ids = descendants(decks, id);
    for (const c of (await db.getAll('cards')).filter((c) => ids.has(c.deckId))) await db.put('cards', { ...c, deckId: to, updated: Date.now() });
    await db.removeMany('decks', [...ids]); toast(t('merged'), 'ok'); go('flashcards');
  }
  async function moveDeckFlow() { const to = await pickOtherDeck(t('move_deck'), 'root'); if (to === undefined) return; await db.update('decks', id, { parentId: to || null }); toast(t('saved'), 'ok'); go('flashcards'); }
  async function deleteFlow() {
    const decks = await db.getAll('decks'); const ids = descendants(decks, id); const n = (await db.getAll('cards')).filter((c) => ids.has(c.deckId)).length;
    if (!(await confirmDialog(t('confirm_delete_deck', { name: deck.name, n, s: ids.size - 1 })))) return;
    const cards = (await db.getAll('cards')).filter((c) => ids.has(c.deckId)); const cids = new Set(cards.map((c) => c.id));
    await db.removeMany('reviews', (await db.getAll('reviews')).filter((r) => cids.has(r.cardId)).map((r) => r.id)); await db.removeMany('cards', cards.map((c) => c.id)); await db.removeMany('decks', [...ids]); toast(t('deleted')); go('flashcards');
  }
  async function exportFlow(kind) {
    try {
      const decks = await db.getAll('decks'); const ids = descendants(decks, id); const cards = (await db.getAll('cards')).filter((c) => ids.has(c.deckId)); const cset = new Set(cards.map((c) => c.id));
      const reviews = (await db.getAll('reviews')).filter((r) => cset.has(r.cardId)); const dd = decks.filter((d) => ids.has(d.id)).map((d) => (d.id === id ? { ...d, parentId: null } : d)); const base = safeFileName(deck.name);
      if (kind === 'apkg') { const m = modal({ title: t('exporting'), body: progressBar(0), actions: [] }); try { const r = await exportApkg({ decks: dd, cards, reviews }, { onProgress: (p) => { m.box.querySelector('.progress i').style.width = `${p * 100}%`; } }); download(new Blob([r.bytes], { type: 'application/octet-stream' }), `${base}.apkg`); toast(t('export_done', { n: r.summary.cards }), 'ok'); } finally { m.close(); } }
      else if (kind === 'json') { download(new Blob([JSON.stringify(exportDeckJson({ decks: dd, cards, reviews }), null, 1)], { type: 'application/json' }), `${base}.fariss-deck.json`); toast(t('export_done', { n: cards.length }), 'ok'); }
      else { download(new Blob([cardsToTsv(cards)], { type: 'text/plain;charset=utf-8' }), `${base}.txt`); toast(t('export_done', { n: cards.length }), 'ok'); }
    } catch (e) { console.error(e); toast(e.message, 'err'); }
  }
  await draw();
}

// ================= BROWSER =================
async function browseView(root, params) {
  let q = params.q || ''; let deckFilter = params.deck || ''; let sel = new Set(); let stateF = '';
  const body = h('div'); root.append(h('div', { class: 'crumbs' }, h('button', { onclick: () => go('flashcards') }, t('nav_flashcards')), ' / ', h('b', null, t('browse'))), pageHead(t('browse_cards'), null, h('button', { class: 'btn', onclick: () => openCardEditor({ deckId: deckFilter || null, onDone: draw }), html: icon('plus') + `<span>${t('add_card')}</span>` })), body);
  async function draw() {
    const [decks, cards] = await Promise.all([db.getAll('decks'), db.getAll('cards')]); const ids = deckFilter ? descendants(decks, deckFilter) : null; const ql = q.toLowerCase();
    const strip = (s) => String(s || '').replace(/<[^>]*>/g, ' ');
    let list = cards.filter((c) => (!ids || ids.has(c.deckId)) && (!stateF || (stateF === 'suspended' ? c.suspended : c.state === stateF)));
    let searchErrors = [];
    if (ql && window.ApexAnkiParity && /(^|\s)-?(tag|deck|is|prop):/.test(q)) {
      // v5.305 Anki parity: tag:x is:due is:leech prop:ivl>=21 -term "phrase"
      const deckNames = {}; decks.forEach((d) => { deckNames[d.id] = deckLabel(d, decks); });
      const r = window.ApexAnkiParity.searchCards(list, q, { deckNames });
      list = r.list; searchErrors = r.errors;
    } else if (ql) { // v5.162 hybrid search over card fields+tags, relevance-ranked
      const Q = window.ApexQuality;
      list = Q && Q.hybridSearch
        ? Q.hybridSearch(list, q, { limit: 500, title: (c) => strip((c.fields && (c.fields.front || c.fields.text)) || ''), body: (c) => strip(Object.values(c.fields || {}).filter((v) => typeof v === 'string').join(' ')) }).map((r) => r.item)
        : list.filter((c) => strip(Object.values(c.fields || {}).filter((v) => typeof v === 'string').join(' ')).toLowerCase().includes(ql));
    } else list.sort((a, b) => (b.updated || 0) - (a.updated || 0));
    const total = list.length; list = list.slice(0, 200);
    body.textContent = '';
    const search = h('input', { type: 'search', value: q, placeholder: t('search_cards') + ' · tag:anatomy is:due', 'aria-label': t('search_cards'), dir: 'auto', oninput: debounce((e) => { q = e.target.value.trim(); draw(); }, 250) });
    body.append(h('div', { class: 'toolbar' }, search,
      h('select', { style: { maxWidth: '240px' }, onchange: (e) => { deckFilter = e.target.value; draw(); } }, h('option', { value: '' }, t('all_decks')), decks.sort((a, b) => a.name.localeCompare(b.name)).map((d) => h('option', { value: d.id, selected: d.id === deckFilter }, deckLabel(d, decks)))),
      h('select', { style: { maxWidth: '180px' }, onchange: (e) => { stateF = e.target.value; draw(); } }, [['', t('all_states')], ['new', t('new')], ['learning', t('learning')], ['review', t('review')], ['relearning', t('relearning')], ['suspended', t('suspended')]].map(([v, l]) => h('option', { value: v, selected: v === stateF }, l)))));
    if (sel.size) body.append(h('div', { class: 'banner row wrap mb' }, h('b', { class: 'grow' }, t('n_selected', { n: sel.size })),
      h('button', { class: 'btn small secondary', onclick: moveSel, html: icon('move') + `<span>${t('move')}</span>` }), h('button', { class: 'btn small secondary', onclick: tagSel, html: icon('tag') + `<span>${t('add_tag')}</span>` }),
      h('button', { class: 'btn small secondary', onclick: suspendSel, html: icon('pause') + `<span>${t('suspend_toggle')}</span>` }), h('button', { class: 'btn small danger', onclick: delSel, html: icon('trash') + `<span>${t('delete')}</span>` })));
    const tbl = h('table', { class: 't' }, h('thead', null, h('tr', null, h('th', null, h('input', { type: 'checkbox', checked: list.length && list.every((c) => sel.has(c.id)), onchange: (e) => { list.forEach((c) => (e.target.checked ? sel.add(c.id) : sel.delete(c.id))); draw(); } })), h('th', null, t('question')), h('th', null, t('deck')), h('th', null, t('state')), h('th', null, t('due')), h('th', null))));
    const tb = h('tbody');
    list.forEach((c) => { const r = renderCard(c); const dk = decks.find((d) => d.id === c.deckId);
      tb.append(h('tr', null, h('td', null, h('input', { type: 'checkbox', checked: sel.has(c.id), onchange: (e) => { e.target.checked ? sel.add(c.id) : sel.delete(c.id); draw(); } })), h('td', { style: { maxWidth: '360px' } }, h('div', { class: 'ellipsis' }, strip(r.question).slice(0, 120) || '🖼'), (c.tags || []).map((x) => h('span', { class: 'chip', style: { marginInlineEnd: '4px' } }, x))), h('td', { class: 'small' }, dk?.name || ''),
        h('td', null, h('span', { class: 'chip ' + (c.suspended ? 'warn' : '') }, c.suspended ? t('suspended') : t(c.state))), h('td', { class: 'small' }, c.state === 'new' ? '—' : new Date(c.due).toLocaleDateString(getLang() === 'ar' ? 'ar-u-nu-latn' : 'en-US')),
        h('td', null, h('button', { class: 'btn small icon ghost', 'aria-label': t('edit'), onclick: () => openCardEditor({ card: c, onDone: draw }), html: icon('edit') }))));
    });
    tbl.append(tb); body.append(h('div', { class: 'card', style: { overflowX: 'auto' } }, list.length ? tbl : emptyState(t('no_results'), 'empty-flashcards')), total > 200 ? h('p', { class: 'muted small mt-s' }, t('showing_first', { n: 200, t: total })) : null,
      searchErrors.length ? h('p', { class: 'banner warn mt-s' }, L('عوامل بحث غير معروفة: ', 'Unknown search operators: ') + searchErrors.join('، ')) : null,
      h('p', { class: 'muted small mt-s' }, L('بحث Anki: tag:وسم · is:due/new/learning/review/leech/suspended/buried · deck:اسم · prop:ivl>=21 · -استبعاد · "عبارة"', 'Anki search: tag:x · is:due/new/learning/review/leech/suspended/buried · deck:name · prop:ivl>=21 · -exclude · "phrase"')));
  }
  async function moveSel() { const decks = await db.getAll('decks'); const r = await formDialog({ title: t('move'), fields: [{ name: 'to', label: t('destination'), type: 'select', options: decks.map((d) => ({ value: d.id, label: deckLabel(d, decks) })) }] }); if (!r) return; for (const id of sel) { const c = await db.get('cards', id); if (c) await db.put('cards', { ...c, deckId: r.to, updated: Date.now() }); } sel.clear(); draw(); }
  async function tagSel() { const r = await formDialog({ title: t('add_tag'), fields: [{ name: 'tag', label: t('tags'), required: true }] }); if (!r) return; for (const id of sel) { const c = await db.get('cards', id); if (c) await db.put('cards', { ...c, tags: [...new Set([...(c.tags || []), ...r.tag.split(/\s+/).filter(Boolean)])], updated: Date.now() }); } draw(); }
  async function suspendSel() { for (const id of sel) { const c = await db.get('cards', id); if (c) await db.put('cards', { ...c, suspended: c.suspended ? 0 : 1, updated: Date.now() }); } draw(); }
  async function delSel() { if (!(await confirmDialog(t('confirm_delete_cards', { n: sel.size })))) return; const ids = [...sel]; const s = new Set(ids); await db.removeMany('reviews', (await db.getAll('reviews')).filter((r) => s.has(r.cardId)).map((r) => r.id)); await db.removeMany('cards', ids); sel.clear(); toast(t('deleted')); draw(); }
  await draw();
}

// ================= REVIEW =================
async function reviewView(root, deckId) {
  const prefs = getPrefs(); const [decks, cards, reviews, docs] = await Promise.all([db.getAll('decks'), db.getAll('cards'), db.getAll('reviews'), db.getAll('documents')]);
  const docsById = new Map(docs.map((d) => [d.id, d]));
  // v5.156: source reference for highlight-born cards, shown only AFTER the
  // answer is revealed. Links back to the exact highlight when it still
  // exists; when the highlight (or the whole document) was deleted it says
  // so honestly instead of pretending the link still lands on it.
  const hlRefChip = (c) => {
    if (!c || !c.docId) return null;
    const ar = getLang() === 'ar';
    const wrap = (label, cls, fn) => h('div', { style: { maxWidth: '760px', margin: '12px auto 0', textAlign: 'center' } },
      fn ? h('button', { class: 'btn tertiary small', type: 'button', onclick: fn }, label)
         : h('span', { class: 'chip ' + (cls || '') }, label));
    const doc = docsById.get(c.docId);
    if (!doc) return wrap(ar ? 'المصدر الأصلي حُذف — البطاقة باقية كما هي' : 'Original source was deleted — the card itself is unchanged', 'warn', null);
    const page = c.page || null;
    const hls = doc.highlights || [];
    const found = c.hlId ? (hls.find((x) => x.id === c.hlId) || (c.hlGroup ? hls.find((x) => x.group === c.hlGroup) : null)) : null;
    const open = (withHl) => () => {
      const q = new URLSearchParams();
      if (page) q.set('page', page);
      if (withHl && found) q.set('hl', found.id);
      go(`library/doc/${encodeURIComponent(c.docId)}${q.toString() ? '?' + q.toString() : ''}`);
    };
    if (c.hlId && !found) {
      return wrap(ar
        ? `حُذف التظليل الأصلي من «${doc.name || ''}»${page ? ` (صفحة ${page})` : ''} — افتح الصفحة`
        : `Original highlight was deleted from “${doc.name || ''}”${page ? ` (page ${page})` : ''} — open the page`, 'warn', open(false));
    }
    return wrap(ar
      ? `المصدر: «${doc.name || ''}»${page ? ` — صفحة ${page}` : ''}${found ? ' · ارجع للتظليل' : ''}`
      : `Source: “${doc.name || ''}”${page ? ` — page ${page}` : ''}${found ? ' · back to highlight' : ''}`, '', open(true));
  };
  const ids = deckId === 'all' ? null : descendants(decks, deckId); const deck = decks.find((d) => d.id === deckId);
  const pool = cards.filter((c) => !c.suspended && !(c.buriedUntil && c.buriedUntil > Date.now()) && (!ids || ids.has(c.deckId))); const poolIds = new Set(pool.map((c) => c.id));
  const today = ymd(); const newDone = reviews.filter((r) => r.prevState === 'new' && ymdOf(r.ts) === today && !r.imported && poolIds.has(r.cardId)).length;
  let queue = buildQueue(pool, Date.now(), { newLimit: prefs.newPerDay, newDoneToday: newDone }).all; const total0 = queue.length; let done = 0; let showing = false; let current = null; const sessionStart = Date.now(); const stats = { again: 0, good: 0 };
  root.append(h('div', { class: 'crumbs' }, h('button', { onclick: () => go(deck ? `flashcards/deck/${deckId}` : 'flashcards') }, t('back')), ' / ', h('b', null, deck?.name || t('all_decks'))));
  const stage = h('div'); root.append(stage);
  const keyHandler = (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return; if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); if (!showing) reveal(); else rate(RATING.GOOD); } else if (showing && '1234'.includes(e.key)) rate(Number(e.key)); };
  document.addEventListener('keydown', keyHandler);
  // A card is shown only when its exact due time has passed. Due cards first (oldest first), then new cards.
  let waitTimer = null; const clearWait = () => { if (waitTimer) { clearTimeout(waitTimer); waitTimer = null; } };
  const onVis = () => { if (!document.hidden && !showing) next(); };
  document.addEventListener('visibilitychange', onVis);
  // Every 5 s: if a card became due while another one is on screen (and its answer is not being revealed), switch to the due card.
  const dueTick = setInterval(() => { if (showing || !queue.length) return; const now = Date.now(); const dl = queue.filter((c) => c.state !== 'new' && c.due <= now).sort((a, b) => a.due - b.due); if (dl.length && dl[0] !== current) next(); }, 15000); /* batt: due-card check */
  const cleanup = () => { clearWait(); clearInterval(dueTick); document.removeEventListener('visibilitychange', onVis); document.removeEventListener('keydown', keyHandler); };
  window.addEventListener('hashchange', cleanup, { once: true });
  const next = () => {
    clearWait(); const now = Date.now();
    const dueNow = queue.filter((c) => c.state !== 'new' && c.due <= now).sort((a, b) => a.due - b.due);
    const news = queue.filter((c) => c.state === 'new');
    current = dueNow[0] || news[0] || null; showing = false; draw();
  };
  const postpone = async (mins) => {
    if (!current) return; const c = current; const now = Date.now();
    const upd = c.state === 'new' ? { ...c, state: 'learning', step: 0, due: now + mins * 60000, updated: now } : { ...c, due: now + mins * 60000, updated: now };
    await db.put('cards', upd); queue = queue.filter((x) => x.id !== c.id); queue.push(upd); next();
  };
  const finish = () => { stage.textContent = ''; stage.append(h('div', { class: 'card empty' }, h('img', { src: 'assets/illustrations/achievement.svg', alt: '' }), h('h2', null, t('session_done')), h('p', { class: 'muted' }, t('session_summary', { n: done, m: Math.max(1, Math.round((Date.now() - sessionStart) / 60000)) })), h('div', { class: 'row mt', style: { justifyContent: 'center' } }, h('button', { class: 'btn', onclick: () => go(deck ? `flashcards/deck/${deckId}` : 'flashcards') }, t('finish')), h('button', { class: 'btn ghost', onclick: () => go('stats') }, t('nav_stats'))))); };
  const reveal = () => { showing = true; draw(); };
  let ratingBusy = false; let lastUndo = null;
  async function undoLast() { if (!lastUndo || ratingBusy) return; ratingBusy = true; const u = lastUndo; lastUndo = null; try { await db.put('cards', u.card); if (db.remove) await db.remove('reviews', u.revId); if (u.buried && window.ApexParity) await window.ApexParity.unbury(u.buried); queue = queue.filter((x) => x.id !== u.card.id); queue.unshift(u.card); done = Math.max(0, done - 1); } finally { ratingBusy = false; next(); } }
  async function rate(rating) {
    if (!showing || !current || ratingBusy) return; ratingBusy = true; const c = current; const nowTs = Date.now(); const Q = window.ApexQuality; const upd = Q ? { ...Q.fsrsSchedule(c, rating, nowTs, { desiredRetention: Number(localStorage.getItem('apex_desired_retention')) || 0.9 }), updated: nowTs } : { ...answer(c, rating, nowTs, DEFAULT_CFG), updated: nowTs };
    const revId = db.uid('rev'); lastUndo = { card: c, revId, rating }; try { await db.writeManyAtomic([{ store: 'cards', record: upd }, { store: 'reviews', record: { id: revId, cardId: c.id, ts: nowTs, rating, prevState: c.state, prevInterval: c.interval || 0, interval: upd.interval, ease: upd.ease, ...(upd.fsrs ? { stability: upd.fsrs.stability, difficulty: upd.fsrs.difficulty } : {}), subjectId: null, duration: 0 } }]); }
    catch (e) { ratingBusy = false; throw e; }
    try { __r('js/services/academic-core.js').emit('CARD_REVIEWED', { card: c, rating, ts: nowTs, eventId: c.id + ':' + nowTs }); } catch (e) { /* never block a review */ }
    try { window.ApexCardsBridge && ApexCardsBridge.onReviewed(c, rating, nowTs); } catch (e) { /* never block a review */ }
    queue = queue.filter((x) => x.id !== c.id); if (upd.state === 'learning' || upd.state === 'relearning') queue.push(upd);
    // v5.305 Anki parity: bury same-note siblings until tomorrow (no answer leak)
    try {
      if (window.ApexParity && c.noteId) {
        const buried = await window.ApexParity.burySiblings(cards, c);
        if (buried.length) { const bids = new Set(buried.map((b) => b.id)); queue = queue.filter((x) => !bids.has(x.id)); if (lastUndo) lastUndo.buried = buried; }
      }
    } catch (e) { /* burying never blocks a review */ }
    done++; stats[rating === 1 ? 'again' : 'good']++; ratingBusy = false; next();
  }
  function draw() {
    stage.textContent = ''; if (!current) { const waiting = queue.length; if (!waiting) return finish(); const soon = Math.min(...queue.map((c) => c.due)); clearWait(); waitTimer = setTimeout(next, Math.min(Math.max(1000, soon - Date.now()), 2147483000)); stage.append(h('div', { class: 'card empty' }, h('h2', null, t('wait_learning')), h('p', { class: 'muted' }, t('next_card_in', { m: Math.max(1, Math.ceil((soon - Date.now()) / 60000)) })), h('div', { class: 'row mt', style: { justifyContent: 'center' } }, h('button', { class: 'btn', onclick: next }, t('check_again')), h('button', { class: 'btn ghost', onclick: () => go('flashcards') }, t('finish'))))); return; }
    const r = renderCard(getLang() === 'en' && current.frontEn ? { ...current, fields: { ...current.fields, front: current.frontEn, back: current.backEn || current.fields.back } } : current); const pct = Math.round(100 * done / Math.max(1, done + queue.length));
    stage.append(h('div', { class: 'row mb', style: { maxWidth: '760px', margin: '0 auto 14px' } }, h('div', { class: 'grow' }, progressBar(pct)), h('span', { class: 'chip' }, `${done}/${done + queue.length}`), h('span', { class: 'chip ' + (current.state === 'new' ? '' : current.state === 'review' ? 'ok' : 'err') }, t(current.state)),
      overflowMenu([{ icon: 'edit', label: t('edit'), run: () => openCardEditor({ card: current, onDone: async () => { const fresh = await db.get('cards', current.id); if (fresh) { queue = queue.map((x) => (x.id === fresh.id ? fresh : x)); current = fresh; draw(); } } }) }])));
    const card = h('div', { class: 'fc-card selectable' + (showing ? ' flip-in' : ''), dir: 'auto' }); card.innerHTML = sanitizeHtml(r.question);
    if (showing && current.type === 'occlusion') card.innerHTML = sanitizeHtml(r.answer);
    else if (showing) card.append(h('div', { class: 'ans', html: sanitizeHtml(r.answer) }));
    stage.append(h('div', { class: 'fc-stage' }, card));
    // v5.305 type-in-the-answer (fields.typeIn): grade before reveal, verdict after
    const typeInWanted = !!(current.fields && current.fields.typeIn) && window.ApexAnkiParity && window.ApexOcclusion;
    if (typeInWanted && !showing) {
      const inp = h('input', { type: 'text', dir: 'auto', autocomplete: 'off', 'aria-label': L('اكتب إجابتك', 'Type your answer'),
        placeholder: L('اكتب إجابتك ثم اكشف', 'Type your answer, then reveal'),
        value: current._typed || '', oninput: (e) => { current._typed = e.target.value; },
        onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); reveal(); } } });
      stage.append(h('div', { class: 'apex-typein' }, inp));
      setTimeout(() => { try { inp.focus(); } catch (e) { /* ignore */ } }, 60);
    }
    if (typeInWanted && showing) {
      const expected = window.ApexOcclusion.expectedAnswer(current);
      const g = window.ApexAnkiParity.gradeTyped(current._typed || '', expected);
      const label = g.verdict === 'correct' ? L('✓ إجابتك صحيحة', '✓ Correct')
        : g.verdict === 'close' ? L('قريبة جدًا — راجع الإملاء', 'Very close — check spelling')
        : g.verdict === 'empty' ? L('لم تكتب إجابة', 'No typed answer')
        : L('✗ إجابتك مختلفة', '✗ Different answer');
      stage.append(h('div', { class: 'apex-typein' },
        h('span', { class: 'chip ' + (g.verdict === 'correct' ? 'ok' : g.verdict === 'close' ? 'warn' : 'err') },
          label + (current._typed ? ' · «' + current._typed + '»' : '') + (expected ? ' ← ' + expected : ''))));
    }
    if (!showing) stage.append(h('div', { style: { maxWidth: '760px', margin: '18px auto 0' } }, h('button', { class: 'btn btn-primary', 'data-primary': '1', style: { width: '100%', minHeight: '56px', fontSize: '1.1rem' }, onclick: reveal }, t('show_answer'))));
    else {
      const refChip = hlRefChip(current); if (refChip) stage.append(refChip);
      // v5.305 occlusion source link (document/page/structure), after reveal only
      const occSrc = current.type === 'occlusion' && current.fields && current.fields.occlusion && current.fields.occlusion.source;
      if (occSrc && (occSrc.docId || occSrc.label)) {
        const doc = occSrc.docId ? docsById.get(occSrc.docId) : null;
        const label = L('المصدر: ', 'Source: ') + [doc ? doc.name : '', occSrc.page ? L('صفحة ', 'page ') + occSrc.page : '', occSrc.label || ''].filter(Boolean).join(' · ');
        stage.append(h('div', { style: { maxWidth: '760px', margin: '12px auto 0', textAlign: 'center' } },
          doc ? h('button', { class: 'btn tertiary small', type: 'button', onclick: () => go(`library/doc/${encodeURIComponent(occSrc.docId)}${occSrc.page ? '?page=' + occSrc.page : ''}`) }, label)
              : h('span', { class: 'chip warn' }, label + L(' (المستند غير موجود على الجهاز)', ' (document not on device)'))));
      }
      const samehChip = window.ApexCardsBridge && ApexCardsBridge.sourceChip(current, h, getLang()); if (samehChip) stage.append(samehChip);
      const postponeRow = h('div', { class: 'row mt hidden', style: { maxWidth: '760px', margin: '12px auto 0', justifyContent: 'center', flexWrap: 'wrap' } },
        h('span', { class: 'small muted' }, getLang() === 'ar' ? 'أعِد عرضها بعد:' : 'Show again after:'),
        [[1, 'د 1', '1 min'], [5, 'د 5', '5 min'], [10, 'د 10', '10 min'], [30, 'د 30', '30 min'], [60, 'ساعة', '1 hour'], [1440, 'يوم', '1 day']].map(([m, ar, en]) => h('button', { class: 'btn ghost small', onclick: () => postpone(m) }, getLang() === 'ar' ? ar : en)));
      stage.append(h('div', { class: 'rate', role: 'group', 'aria-label': getLang() === 'ar' ? 'قيّم تذكّرك' : 'Rate your recall' }, [[1, 'again', 'rate_again'], [2, 'hard', 'rate_hard'], [3, 'good', 'rate_good'], [4, 'easy', 'rate_easy']].map(([n, cls, k]) => h('button', { class: cls, onclick: () => rate(n) }, h('span', null, t(k)), h('small', null, window.ApexQuality ? window.ApexQuality.fsrsIntervalLabel(current, n, Date.now(), getLang(), { desiredRetention: Number(localStorage.getItem('apex_desired_retention')) || 0.9 }) : intervalLabel(current, n, Date.now(), DEFAULT_CFG, getLang()))))),
        h('div', { class: 'row mt', style: { maxWidth: '760px', margin: '12px auto 0', justifyContent: 'center', flexWrap: 'wrap', gap: '8px' } }, lastUndo ? h('button', { class: 'btn tertiary', onclick: undoLast }, getLang() === 'ar' ? '↩ تراجع عن آخر تقييم' : '↩ Undo last rating') : null, h('button', { class: 'btn tertiary', onclick: async () => { const c2 = current; const until = window.ApexQuality ? window.ApexQuality.buryUntilTomorrow(Date.now()) : Date.now() + 86400000; await db.put('cards', { ...c2, buriedUntil: until, updated: Date.now() }); queue = queue.filter((x) => x.id !== c2.id); next(); } }, getLang() === 'ar' ? 'ادفن لليوم' : 'Bury today'), (window.ApexQuality && window.ApexQuality.isLeech(current)) ? h('span', { class: 'chip err' }, getLang() === 'ar' ? 'بطاقة عنيدة (leech): فكّر في إعادة صياغتها أو إيقافها' : 'Leech: consider rewriting or suspending') : null, h('button', { class: 'btn tertiary', 'aria-expanded': 'false', onclick: (e) => { const open = postponeRow.classList.toggle('hidden') === false; e.currentTarget.setAttribute('aria-expanded', String(open)); } }, getLang() === 'ar' ? 'تأجيل هذه البطاقة' : 'Postpone this card')),
        postponeRow);
    }
  }
  if (!total0) { stage.append(h('div', { class: 'card empty' }, h('img', { src: 'assets/illustrations/empty-flashcards.svg', alt: '' }), h('h2', null, t('nothing_due')), h('p', { class: 'muted' }, t('nothing_due_sub')), h('div', { class: 'mt' }, h('button', { class: 'btn', onclick: () => go('flashcards') }, t('back'))))); } else next();
  return () => document.removeEventListener('keydown', keyHandler);
}

};
__d['js/features/planner/planner.js'] = function(exports){'use strict';
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
const db = __r('js/database/db.js');
const { h, ymd, parseYmd, addDays, startOfWeek, fmtDate, esc, minutesToHM } = __r('js/services/utils.js');
const { t, getLang } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { getPrefs } = __r('js/services/prefs.js');
const { tasksOnDate, toggleDone, monthGrid, durationFrom, endFrom, isOverdue } = __r('js/services/planner-logic.js');
const { subjectColor } = __r('js/services/covers.js');
const { listSubjects } = __r('js/services/repo.js');
const { modal, toast, confirmDialog, emptyState, pageHead, tabs, segmented, overflowMenu } = __r('js/components/ui.js');
const { go } = __r('js/router.js');

async function render(root, { params }) {
  const prefs = getPrefs(); const lang = getLang();
  let view = params.view || 'day'; let date = params.date || ymd();
  const body = h('div'); const head = h('div'); root.append(head, body);
  if (params.newdoc || params.new) setTimeout(() => editTask(null, { documentId: params.newdoc || null }), 50);

  async function draw() {
    const [tasks, subjects, examList] = await Promise.all([db.getAll('tasks'), listSubjects(), loadExams()]);
    const subj = (id) => subjects.find((s) => s.id === id); const cur = parseYmd(date);
    const shift = (n) => { date = ymd(view === 'month' ? new Date(cur.getFullYear(), cur.getMonth() + n, 1) : addDays(cur, view === 'week' ? 7 * n : n)); draw(); };
    const label = view === 'exams' ? t('exam_plan') : view === 'month' ? fmtDate(cur, lang, { month: 'long', year: 'numeric' }) : view === 'week' ? `${fmtDate(startOfWeek(cur, prefs.weekStart), lang, { month: 'short', day: 'numeric' })} – ${fmtDate(addDays(startOfWeek(cur, prefs.weekStart), 6), lang, { month: 'short', day: 'numeric' })}` : fmtDate(cur, lang);
    head.textContent = '';
    head.append(pageHead(t('nav_planner'), t('planner_sub'), h('button', { class: 'btn btn-primary', 'data-primary': '1', onclick: () => editTask(null), html: icon('plus') + `<span>${t('add_task')}</span>` })),
      h('div', { class: 'toolbar' }, segmented([{ id: 'day', label: t('daily') }, { id: 'week', label: t('weekly') }, { id: 'month', label: t('monthly') }, { id: 'exams', label: t('exam_plan') }], view, (v) => { view = v; draw(); }),
        h('button', { class: 'btn ghost icon', 'aria-label': t('previous'), onclick: () => shift(-1), html: icon(lang === 'ar' ? 'chevR' : 'chevL') }), h('b', { style: { minWidth: '180px', textAlign: 'center' } }, label),
        h('button', { class: 'btn ghost icon', 'aria-label': t('next'), onclick: () => shift(1), html: icon(lang === 'ar' ? 'chevL' : 'chevR') }), h('button', { class: 'btn ghost small', onclick: () => { date = ymd(); draw(); } }, t('today'))));
    body.textContent = '';
    if (view === 'exams') { await drawExams(); return; }

    const taskEl = (k, d) => {
      const s = subj(k.subjectId); const mins = k.duration || durationFrom(k.start, k.end);
      return h('div', { class: `task p-${k.priority || 'med'}${k.done ? ' done' : ''}`, style: s ? { borderInlineStartColor: subjectColor(s.name) } : null },
        h('label', { class: 'ds-check' }, h('input', { type: 'checkbox', checked: k.done, 'aria-label': t('mark_done'), onchange: async () => { const full = tasks.find((x) => x.id === k.id); await db.put('tasks', toggleDone(full, d)); if (!k.done) toast(t('task_completed'), 'ok'); draw(); } })),
        h('div', { class: 'grow' }, h('div', { class: 't-title bold' }, k.title),
          h('div', { class: 'small muted row wrap gap-s' }, k.start ? h('span', null, `${k.start}${k.end ? '–' + k.end : ''}`) : null, mins ? h('span', null, minutesToHM(mins)) : null, s ? h('span', { class: 'chip' }, s.name) : null,
            k.repeat && k.repeat !== 'none' ? h('span', { html: icon('repeat') }) : null, k.deadline ? h('span', { class: 'chip warn' }, t('due_on', { d: k.deadline })) : null, k.priority === 'high' ? h('span', { class: 'chip err' }, t('prio_high')) : null,
            isOverdue(k, ymd()) ? h('span', { class: 'chip err' }, t('overdue')) : null),
          k.documentId || k.documentName ? h('a', { class: 'small', href: k.documentId ? `#/library/doc/${k.documentId}` : null, html: icon('link') + ' ' + esc(k.documentName || '') }) : null,
          k.section || k.target ? h('div', { class: 'small' }, [k.section ? `${t('study_section')}: ${k.section}` : '', k.target ? `${t('target')}: ${k.target}` : ''].filter(Boolean).join(' · ')) : null,
          k.workLog?.length ? h('div', { class: 'small muted' }, t('logged_minutes', { m: k.workLog.reduce((a, w) => a + w.minutes, 0) }) + (k.workLog.at(-1).note ? ` — ${k.workLog.at(-1).note}` : '')) : null),
        h('div', { class: 'row gap-s' }, h('button', { class: 'btn icon secondary', title: t('start_session'), 'aria-label': t('start_session'), onclick: () => go(`pomodoro?task=${k.id}`), html: icon('play') }),
          overflowMenu([
            { icon: 'check', label: t('record_work'), run: () => logWork(k) },
            { icon: 'edit', label: t('edit'), run: () => editTask(k) },
            { icon: 'trash', label: t('delete'), danger: true, run: () => delTask(k) }
          ], { label: k.title })));
    };

    if (view === 'day') {
      const list = tasksOnDate(tasks, date);
      const Q = window.ApexQuality;
      if (Q) {
        const conflicts = Q.plannerConflicts(list);
        if (conflicts.length) body.append(h('div', { class: 'banner err mb' }, h('b', null, lang === 'ar' ? 'تعارض في المواعيد' : 'Schedule conflicts'), conflicts.map((c) => h('div', { class: 'small' }, `${c.aTitle} × ${c.bTitle} · ${c.overlapStart}–${c.overlapEnd} (${c.overlapMinutes} ${lang === 'ar' ? 'دقيقة' : 'min'})`))));
        if (date === ymd()) {
          const carry = Q.carryOverTasks(tasks, ymd());
          if (carry.length) body.append(h('div', { class: 'banner warn row wrap mb' }, h('span', { class: 'grow' }, lang === 'ar' ? `عندك ${carry.length} مهمة متأخرة من أيام سابقة` : `${carry.length} overdue task(s) from earlier days`), h('button', { class: 'btn small secondary', onclick: async (ev) => { ev.target.disabled = true; for (const ct of carry) await db.put('tasks', { ...ct, updated: Date.now() }); toast(lang === 'ar' ? 'تم ترحيل المهام إلى اليوم' : 'Tasks carried to today', 'ok'); draw(); } }, lang === 'ar' ? 'رحّلها إلى اليوم' : 'Carry to today')));
        }
      }
      const soonExam = examList.filter((e) => e.date >= ymd()).sort((a, b) => a.date.localeCompare(b.date))[0];
      if (soonExam && daysUntil(soonExam.date) <= 7) body.append(h('div', { class: 'banner warn row wrap' }, h('span', { class: 'grow' }, t('exam_soon', { name: soonExam.title, when: daysUntil(soonExam.date) === 0 ? t('exam_today_word') : t('exam_days_left', { n: daysUntil(soonExam.date) }) })), h('button', { class: 'btn small secondary', onclick: () => { view = 'exams'; draw(); } }, t('exam_plan')))); const total = list.reduce((a, k) => a + (k.duration || durationFrom(k.start, k.end) || 0), 0);
      body.append(list.length ? h('div', null, h('p', { class: 'muted mb' }, `${t('n_tasks', { n: list.length })} · ${t('planned')}: ${minutesToHM(total)} · ${t('completed')}: ${list.filter((k) => k.done).length}`), list.map((k) => taskEl(k, date)))
        : emptyState(t('no_tasks_day'), 'empty-planner'));
    } else if (view === 'week') {
      const start = startOfWeek(cur, prefs.weekStart); const wk = h('div', { class: 'week' });
      for (let i = 0; i < 7; i++) { const d = addDays(start, i); const k = ymd(d); const list = tasksOnDate(tasks, k);
        wk.append(h('div', { class: 'col' + (k === ymd() ? ' today' : '') }, h('div', { class: 'row mb' }, h('b', { class: 'grow' }, fmtDate(d, lang, { weekday: 'short', day: 'numeric' })), h('button', { class: 'btn icon ghost', 'aria-label': t('add_task'), title: t('add_task'), onclick: () => editTask(null, { date: k }), html: icon('plus') })), list.map((x) => taskEl(x, k)), !list.length ? h('span', { class: 'small muted' }, '—') : null)); }
      body.append(wk);
    } else {
      const cells = monthGrid(cur.getFullYear(), cur.getMonth(), prefs.weekStart); const cal = h('div', { class: 'cal' });
      for (let i = 0; i < 7; i++) cal.append(h('div', { class: 'dow' }, fmtDate(addDays(cells.length ? parseYmd(cells[0].date) : cur, i), lang, { weekday: 'short' })));
      cells.forEach((c) => { const list = tasksOnDate(tasks, c.date);
        cal.append(h('div', { class: 'day' + (c.inMonth ? '' : ' other') + (c.date === ymd() ? ' today' : ''), onclick: () => { date = c.date; view = 'day'; draw(); } }, h('div', { class: 'n' }, c.day), list.slice(0, 3).map((k) => h('span', { class: 'pill' + (k.done ? ' done' : '') }, k.title)), list.length > 3 ? h('span', { class: 'small muted' }, `+${list.length - 3}`) : (list.length ? h('span', { class: 'small muted', style: { display: 'none' } }, '') : null))); });
      body.append(cal);
    }
  }

  const SC = __r('js/services/stats-calc.js');
  const { barChart } = __r('js/components/charts.js');
  const { showNow, requestPermission } = __r('js/services/notify.js');
  const xpByDate = (sessions, reviews, attempts, wb) => {
    const m = {}; const add = (d, v) => { m[d] = (m[d] || 0) + v; };
    Object.entries(SC.msByDate(sessions)).forEach(([d, ms]) => add(d, Math.round(ms / 60000)));
    reviews.forEach((r) => add(SC.ymdOf(r.ts), 3));
    attempts.forEach((a) => add(SC.ymdOf(a.ts), (a.score || 0) * 2));
    (wb || []).forEach((w) => add(SC.ymdOf(w.ts), (w.score || 0) * 2));
    return m;
  };
  const loadExams = () => db.kvGet('stats', 'exam-plan', []).then((x) => Array.isArray(x) ? x : []);
  const daysUntil = (dateStr) => Math.round((parseYmd(dateStr) - parseYmd(ymd())) / 86400000);
  const upcoming0 = (exams, today) => exams.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));

  async function editExam(exam, subjects) {
    const titleIn = h('input', { type: 'text', value: exam ? exam.title : '' });
    const dateIn = h('input', { type: 'date', value: exam ? exam.date : ymd(addDays(parseYmd(ymd()), 7)) });
    const subjSel = h('select', null, h('option', { value: '' }, t('none')), subjects.map((s) => h('option', { value: s.id, selected: !!exam && exam.subjectId === s.id }, s.name)));
    modal({ title: exam ? t('edit') : t('exam_add'), body: h('div', null,
      h('div', { class: 'field' }, h('label', null, t('exam_title')), titleIn),
      h('div', { class: 'grid cols-2' }, h('div', { class: 'field' }, h('label', null, t('exam_date')), dateIn), h('div', { class: 'field' }, h('label', null, t('subject')), subjSel))),
      actions: [{ label: t('cancel'), kind: 'ghost' }, { label: t('save'), onClick: async () => {
        const title = titleIn.value.trim(); if (!title) { toast(t('field_required', { f: t('exam_title') }), 'err'); return false; }
        if (!dateIn.value) { toast(t('field_required', { f: t('exam_date') }), 'err'); return false; }
        const list = await loadExams();
        const rec = { id: exam ? exam.id : db.uid('exam'), title, date: dateIn.value, subjectId: subjSel.value || null, created: exam ? exam.created : Date.now() };
        await db.kvSet('stats', 'exam-plan', exam ? list.map((x) => x.id === exam.id ? rec : x) : [...list, rec]);
        toast(t('saved'), 'ok'); draw();
      } }] });
  }

  async function drawExams() {
    const [cards, sessions, reviews, attempts, wbResults, exams, subjects] = await Promise.all([
      db.getAll('cards'), db.getAll('sessions'), db.getAll('reviews'), db.getAll('attempts'),
      db.kvGet('stats', 'wb-results', []).then((x) => Array.isArray(x) ? x : []), loadExams(), listSubjects()]);
    let focus = [];
    try { focus = ((await __r('js/services/academic-core.js').briefing()).focus || []); } catch (e) { /* academic core optional */ }
    const today = ymd(); const subjName = (id) => (subjects.find((s) => s.id === id) || {}).name || '';
    // weak points + reminders (in-app banner; Notification API when permitted)
    const dueNow = cards.filter((c) => c.state !== 'new' && !c.suspended && c.due <= Date.now()).length;
    const weakBox = h('div', { class: 'card' }, h('h3', null, t('weak_title')));
    if (!focus.length && !dueNow) weakBox.append(h('p', { class: 'small muted' }, t('weak_none')));
    else {
      if (dueNow) weakBox.append(h('p', null, t('weak_due_n', { n: dueNow })));
      if (focus.length) weakBox.append(h('div', { class: 'row wrap gap-s' }, focus.map((f) => h('span', { class: 'chip err' }, `${f.name} · ${Math.round((f.mastery.acc || 0) * 100)}%`))));
      weakBox.append(h('div', { class: 'row wrap mt' },
        h('button', { class: 'btn small', onclick: () => go('flashcards/review/all') }, t('weak_review_now')),
        h('button', { class: 'btn ghost small', onclick: async () => {
          const ok = await requestPermission();
          if (!ok) { toast(t('weak_remind_denied'), 'err'); return; }
          const parts = [dueNow ? t('weak_due_n', { n: dueNow }) : '', focus.length ? focus.map((f) => f.name).join('، ') : ''].filter(Boolean);
          await showNow(t('weak_title'), parts.join(' · ')); toast(t('weak_remind_on'), 'ok');
        } }, t('weak_remind_btn'))));
    }
    // Phase3: Gemini study plan from Fariss's full record (no local fallback plan).
    if (window.ApexPhase3) { const planHost = h('div', null); body.append(planHost);
      window.ApexPhase3.mountPlanCard(planHost, { db, subjects, exams: upcoming0(exams, today), toast, today }).catch((e) => { planHost.textContent = 'تعذّر فتح بطاقة خطة Gemini: ' + (e.message || e); }); }
    body.append(weakBox);
    // weekly XP (derived from local history: study minutes + reviews + correct answers)
    const xpMap = xpByDate(sessions, reviews, attempts, wbResults);
    const d7 = SC.lastNDays(7); const prev7 = SC.lastNDays(14).slice(0, 7);
    const sum = (ds) => ds.reduce((a, d) => a + (xpMap[d] || 0), 0);
    const st = SC.streaks(SC.activeDates(sessions, reviews, attempts));
    body.append(h('div', { class: 'card' }, h('h3', null, t('xp_title')),
      barChart(d7.map((d) => ({ label: fmtDate(parseYmd(d), lang, { weekday: 'short' }), value: xpMap[d] || 0 })), { label: t('xp_title'), unit: ' XP' }),
      h('div', { class: 'row wrap gap-s mt' },
        h('span', { class: 'chip' }, t('xp_today', { n: xpMap[today] || 0 })),
        h('span', { class: 'chip' }, t('xp_week', { n: sum(d7) })),
        h('span', { class: 'chip' }, t('xp_prev_week', { n: sum(prev7) })),
        h('span', { class: 'chip' }, t('xp_streak', { n: st.current }))),
      h('p', { class: 'small muted mt' }, t('xp_how'))));
    // exams + auto daily plan
    const upcoming = exams.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
    body.append(h('div', { class: 'row' }, h('h3', { class: 'grow' }, t('exam_plan')),
      h('button', { class: 'btn small', onclick: () => editExam(null, subjects), html: icon('plus') + `<span>${t('exam_add')}</span>` })));
    if (!upcoming.length) { body.append(emptyState(t('exam_none'), 'exam')); return; }
    upcoming.forEach((e) => {
      const d = daysUntil(e.date);
      body.append(h('div', { class: 'card exam-row' },
        h('b', { class: 'grow' }, e.title + (e.subjectId ? ` · ${subjName(e.subjectId)}` : '')),
        h('span', { class: 'chip' }, fmtDate(parseYmd(e.date), lang)),
        h('span', { class: 'chip ' + (d <= 3 ? 'err' : d <= 7 ? 'warn' : '') }, d === 0 ? t('exam_today_word') : t('exam_days_left', { n: d })),
        overflowMenu([
          { icon: 'edit', label: t('edit'), run: () => editExam(e, subjects) },
          { icon: 'trash', label: t('delete'), danger: true, run: async () => { if (await confirmDialog(t('exam_delete_confirm', { name: e.title }))) { await db.kvSet('stats', 'exam-plan', (await loadExams()).filter((x) => x.id !== e.id)); toast(t('deleted')); draw(); } } }
        ], { label: e.title })));
    });
    const exam = upcoming[0]; const days = Math.max(0, daysUntil(exam.date));
    const dueByDay = {}; let overdue = 0;
    cards.filter((c) => c.state !== 'new' && !c.suspended).forEach((c) => { const d = SC.ymdOf(c.due); if (d <= today) overdue++; else dueByDay[d] = (dueByDay[d] || 0) + 1; });
    const newCount = cards.filter((c) => c.state === 'new').length;
    const newPerDay = Math.ceil(newCount / Math.max(1, days));
    const planBox = h('div', { class: 'card' }, h('h3', null, t('plan_for', { name: exam.title })));
    const rows = [];
    for (let i = 0; i <= Math.min(days, 13); i++) {
      const dStr = ymd(addDays(parseYmd(today), i));
      const due = (i === 0 ? overdue : 0) + (dueByDay[dStr] || 0);
      const weak = focus.length ? focus[i % focus.length].name : '';
      const mins = Math.min(240, Math.round(due * 0.5 + newPerDay + (weak ? 25 : 0))) || 25;
      rows.push({ dStr, due, weak, mins });
      planBox.append(h('div', { class: 'plan-row' },
        h('b', null, fmtDate(parseYmd(dStr), lang, { weekday: 'short', day: 'numeric', month: 'short' })),
        h('div', { class: 'row wrap gap-s' },
          due ? h('span', { class: 'chip' }, t('plan_due_cards', { n: due })) : null,
          newPerDay ? h('span', { class: 'chip' }, t('plan_new_cards', { n: newPerDay })) : null,
          weak ? h('span', { class: 'chip warn' }, t('plan_weak_topic', { name: weak })) : null,
          h('span', { class: 'chip' }, t('plan_minutes', { n: mins })),
          !due && !newPerDay && !weak ? h('span', { class: 'small muted' }, t('plan_rest')) : null)));
    }
    planBox.append(h('button', { class: 'btn mt', onclick: async () => {
      const r0 = rows[0]; const mk = (title, duration) => db.create('tasks', { title, date: today, deadline: '', start: '', end: '', duration, priority: 'high', subjectId: exam.subjectId || null, documentId: null, documentName: '', section: '', target: '', repeat: 'none', repeatUntil: '', done: false }, 'task');
      if (r0.due || newPerDay) await mk(t('plan_review_task', { n: r0.due + newPerDay }), Math.max(15, Math.round(r0.mins * 0.6)));
      if (r0.weak) await mk(t('plan_weak_task', { name: r0.weak }), 25);
      toast(t('plan_tasks_made'), 'ok'); view = 'day'; date = today; draw();
    } }, t('plan_make_tasks')));
    body.append(planBox);
  }

  async function logWork(k) {
    const m = modal({ title: t('record_work'), body: h('div', null, h('div', { class: 'field' }, h('label', null, t('minutes_done')), h('input', { id: 'lw_m', type: 'number', min: 1, value: k.duration || 25 })), h('div', { class: 'field' }, h('label', null, t('progress_note')), h('input', { id: 'lw_n' })),
      k.documentId ? h('div', { class: 'field' }, h('label', null, t('doc_progress_pct')), h('input', { id: 'lw_p', type: 'number', min: 0, max: 100, placeholder: '0-100' })) : null),
      actions: [{ label: t('cancel'), kind: 'ghost' }, { label: t('save'), onClick: async () => {
        const mins = Number(m.box.querySelector('#lw_m').value); if (!(mins > 0)) { toast(t('invalid_value'), 'err'); return false; } const note = m.box.querySelector('#lw_n').value.trim(); const now = Date.now();
        await db.create('sessions', { start: now - mins * 60000, end: now, duration: mins * 60000, subjectId: k.subjectId || null, taskId: k.id, documentId: k.documentId || null, source: 'manual', note }, 'ses');
        await db.put('tasks', { ...k, workLog: [...(k.workLog || []), { ts: now, minutes: mins, note }], updated: now });
        const p = m.box.querySelector('#lw_p'); if (p && p.value !== '' && k.documentId) { const d = await db.get('documents', k.documentId); if (d) await db.put('documents', { ...d, progress: Math.max(0, Math.min(100, Number(p.value))) }); }
        toast(t('saved'), 'ok'); draw(); } }] });
  }

  async function delTask(k) {
    if (!(await confirmDialog(t('confirm_delete_task', { name: k.title })))) return; await db.remove('tasks', k.id); toast(t('deleted')); draw();
  }

  async function editTask(k, preset = {}) {
    const [subjects, docs] = await Promise.all([listSubjects(), db.getAll('documents')]); const v = { title: '', date, start: '', end: '', duration: 60, priority: 'med', repeat: 'none', repeatUntil: '', deadline: '', subjectId: '', documentId: '', section: '', target: '', ...(k || {}), ...preset };
    if (preset.documentId && !k) { const dd = docs.find((d) => d.id === preset.documentId); if (dd) { v.subjectId = dd.subjectId || ''; v.title = v.title || `${t('study')}: ${dd.name}`; } }
    const F = {}; const inp = (id, type, val, extra = {}) => (F[id] = h('input', { id: 'tk_' + id, type, value: val ?? '', ...extra }));
    const sel = (id, opts, val) => (F[id] = h('select', { id: 'tk_' + id }, opts.map(([a, b]) => h('option', { value: a, selected: String(a) === String(val ?? '') }, b))));
    const docSel = () => { const sid = F.subjectId.value; const cur = F.documentId?.value ?? v.documentId; const list = docs.filter((d) => d.kind !== 'note' || true).filter((d) => !sid || d.subjectId === sid); const el = sel('documentId', [['', t('none')], ...list.map((d) => [d.id, d.name])], cur); return el; };
    const docWrap = h('div', { class: 'field' });
    sel('subjectId', [['', t('none')], ...subjects.map((s) => [s.id, s.name])], v.subjectId);
    const redrawDoc = () => { docWrap.textContent = ''; docWrap.append(h('label', null, t('library_document')), docSel()); }; F.subjectId.addEventListener('change', () => { if (F.documentId) F.documentId.value = ''; redrawDoc(); });
    F.documentId = { value: v.documentId }; redrawDoc();
    const durEl = inp('duration', 'number', v.duration, { min: 0, step: 5 }); const startEl = inp('start', 'time', v.start); const endEl = inp('end', 'time', v.end);
    startEl.addEventListener('change', () => { if (startEl.value && durEl.value) endEl.value = endFrom(startEl.value, durEl.value); });
    durEl.addEventListener('change', () => { if (startEl.value && durEl.value) endEl.value = endFrom(startEl.value, durEl.value); });
    endEl.addEventListener('change', () => { const d = durationFrom(startEl.value, endEl.value); if (d) durEl.value = d; });
    const lbl = (l, el, cls = 'field') => h('div', { class: cls }, h('label', null, l), el);
    const body = h('div', null, lbl(t('title'), inp('title', 'text', v.title)),
      h('div', { class: 'grid cols-2' }, lbl(t('date'), inp('date', 'date', v.date)), lbl(t('deadline'), inp('deadline', 'date', v.deadline))),
      h('div', { class: 'grid cols-3' }, lbl(t('start_time'), startEl), lbl(t('end_time'), endEl), lbl(t('duration_min'), durEl)),
      h('div', { class: 'grid cols-2' }, lbl(t('priority'), sel('priority', [['high', t('prio_high')], ['med', t('prio_med')], ['low', t('prio_low')]], v.priority)), lbl(t('subject'), F.subjectId)),
      docWrap, h('div', { class: 'grid cols-2' }, lbl(t('study_section'), inp('section', 'text', v.section, { placeholder: t('section_ph') })), lbl(t('target'), inp('target', 'text', v.target, { placeholder: t('target_ph') }))),
      h('div', { class: 'grid cols-2' }, lbl(t('repeat'), sel('repeat', [['none', t('rep_none')], ['daily', t('rep_daily')], ['weekly', t('rep_weekly')], ['monthly', t('rep_monthly')]], v.repeat)), lbl(t('repeat_until'), inp('repeatUntil', 'date', v.repeatUntil))));
    modal({ title: k ? t('edit_task') : t('add_task'), body, wide: true, actions: [{ label: t('cancel'), kind: 'ghost' }, { label: t('save'), onClick: async () => {
      const title = F.title.value.trim(); if (!title) { F.title.focus(); toast(t('field_required', { f: t('title') }), 'err'); return false; } if (!F.date.value) { toast(t('field_required', { f: t('date') }), 'err'); return false; }
      if (F.start.value && F.end.value && durationFrom(F.start.value, F.end.value) === null) { toast(t('end_after_start'), 'err'); return false; }
      const docId = F.documentId.value || null; const dd = docs.find((d) => d.id === docId);
      const rec = { ...(k || {}), title, date: F.date.value, deadline: F.deadline.value || '', start: F.start.value, end: F.end.value, duration: Number(F.duration.value) || 0, priority: F.priority.value, subjectId: F.subjectId.value || (dd?.subjectId ?? null) || null, documentId: docId, documentName: dd?.name || (docId ? k?.documentName : '') || '', section: F.section.value.trim(), target: F.target.value.trim(), repeat: F.repeat.value, repeatUntil: F.repeatUntil.value || '', done: k?.done || false };
      if (k) await db.put('tasks', { ...rec, updated: Date.now() }); else await db.create('tasks', rec, 'task'); toast(t('saved'), 'ok'); draw(); } }] });
  }
  await draw();
}

};
__d['js/features/pomodoro/pomodoro.js'] = function(exports){'use strict';
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
// Pomodoro with crash-safe state: the timer stores an absolute `endsAt` timestamp, so it survives reloads/backgrounding.
const db = __r('js/database/db.js');
const { h, ymd, minutesToHM, esc, startOfDay } = __r('js/services/utils.js');
const { t, getLang } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { getPrefs, setPref } = __r('js/services/prefs.js');
const { showNow } = __r('js/services/notify.js');
const { listSubjects } = __r('js/services/repo.js');
const { toast, modal, pageHead, progressBar } = __r('js/components/ui.js');
const { barChart } = __r('js/components/charts.js');
const { ymdOf, dailySeries } = __r('js/services/stats-calc.js');

const KEY = 'pomo-state';
const R = 122, C = 2 * Math.PI * R; // 122 + half the 12px stroke stays inside the 260 viewBox
const loadState = async () => db.kvGet('stats', KEY, null);
const saveState = (s) => db.kvSet('stats', KEY, s);
let tick = null, pomoVisHandler = null, completing = false;

function beep() { try { __r('js/features/float/float-pomo.js').playBell(); } catch (e) { /* audio optional */ } }


function noiseRow(c) {
  const fl = __r('js/features/float/float-pomo.js'); const ar = getLang() === 'ar';
  const sel = h('select', { onchange: async (e) => { fl.unlockNoise(); await setPref('pomo', { ...getPrefs().pomo, noise: e.target.value }); fl.syncNoise(); } },
    fl.NOISE.map((k) => h('option', { value: k, selected: (c.noise || 'off') === k }, fl.NOISE_LABEL[k][ar ? 0 : 1])));
  const vol = h('input', { type: 'range', min: 0, max: 100, value: Math.round(Number(c.noiseVol ?? 0.35) * 100), onchange: async (e) => { await setPref('pomo', { ...getPrefs().pomo, noiseVol: Number(e.target.value) / 100 }); fl.syncNoise(); } });
  const bellOn = h('input', { type: 'checkbox', checked: c.sound !== false, style: { width: 'auto', margin: 0 }, onchange: async (e) => { await setPref('pomo', { ...getPrefs().pomo, sound: e.target.checked }); if (e.target.checked) fl.playBell(); } });
  const tickOn = h('input', { type: 'checkbox', checked: c.tick === true, style: { width: 'auto', margin: 0 }, onchange: async (e) => { fl.unlockNoise(); await setPref('pomo', { ...getPrefs().pomo, tick: e.target.checked }); } });
  return h('div', null,
    h('div', { class: 'grid cols-2', style: { width: '100%' } },
      h('div', null, h('label', null, ar ? 'الضوضاء أثناء التركيز' : 'Focus noise'), sel),
      h('div', null, h('label', null, ar ? 'مستوى الصوت' : 'Volume'), vol)),
    h('div', { class: 'row wrap mt', style: { gap: '18px' } },
      h('label', { class: 'row' }, bellOn, h('span', null, ar ? 'جرس عند انتهاء الوقت' : 'Bell when time is up')),
      h('label', { class: 'row' }, tickOn, h('span', null, ar ? 'صوت دقات الساعة أثناء المؤقت' : 'Clock ticking sound while timing'))));
}

async function render(root, { params }) {
  const prefs = getPrefs(); const cfg = prefs.pomo; const subjects = await listSubjects(); const tasks = (await db.getAll('tasks')).filter((x) => !x.done);
  let st = await loadState();
  const fresh = () => ({ phase: 'focus', status: 'idle', remainingMs: cfg.focus * 60000, endsAt: null, startedAt: null, cycle: 0, subjectId: null, taskId: null, documentId: null, plannedMs: cfg.focus * 60000, elapsedMs: 0 });
  if (!st || !st.phase) st = fresh();
  if (params.task) { const k = tasks.find((x) => x.id === params.task); if (k && st.status !== 'running') { st = { ...fresh(), cycle: st.cycle || 0, taskId: k.id, subjectId: k.subjectId || null, documentId: k.documentId || null }; } }
  if (params.doc && st.status !== 'running') { const d = await db.get('documents', params.doc); if (d) st = { ...fresh(), cycle: st.cycle || 0, documentId: d.id, subjectId: d.subjectId || null }; }
  if (params.min && st.status !== 'running') { const m = Number(params.min); if (m > 0) { st = { ...fresh(), cycle: st.cycle || 0, subjectId: st.subjectId, remainingMs: m * 60000, plannedMs: m * 60000 }; } }

  const durFor = (ph) => (ph === 'focus' ? cfg.focus : ph === 'long' ? cfg.long : cfg.short) * 60000;
  const dial = h('div', { class: 'dial' }); const timeEl = h('b'); const phaseEl = h('span'); const dots = h('div', { class: 'dots' }); const btns = h('div', { class: 'row wrap', style: { justifyContent: 'center' } });
  dial.innerHTML = `<svg viewBox="0 0 260 260" aria-hidden="true"><circle class="bg" cx="130" cy="130" r="${R}"/></svg>`;
  const svgNS = 'http://www.w3.org/2000/svg'; const fgc = document.createElementNS(svgNS, 'circle'); fgc.setAttribute('class', 'fg'); fgc.setAttribute('cx', 130); fgc.setAttribute('cy', 130); fgc.setAttribute('r', R); fgc.setAttribute('stroke-dasharray', C); dial.querySelector('svg').append(fgc);
  dial.append(h('div', { class: 'time' }, timeEl, phaseEl));
  const subjSel = h('select', { onchange: (e) => { st.subjectId = e.target.value || null; if (st.status === 'idle') save(); else save(); } }, h('option', { value: '' }, t('no_subject')), subjects.map((s) => h('option', { value: s.id, selected: s.id === st.subjectId }, s.name)));
  const taskSel = h('select', { onchange: (e) => { st.taskId = e.target.value || null; const k = tasks.find((x) => x.id === st.taskId); if (k) { st.subjectId = k.subjectId || st.subjectId; st.documentId = k.documentId || null; subjSel.value = st.subjectId || ''; } save(); } }, h('option', { value: '' }, t('no_task')), tasks.map((k) => h('option', { value: k.id, selected: k.id === st.taskId }, k.title)));
  const hist = h('div'); const today = h('div', { class: 'grid cols-3' }); const chart = h('div');

  const save = () => saveState(st).catch(() => {});
  const remaining = () => (!st ? 0 : st.status === 'running' ? Math.max(0, st.endsAt - Date.now()) : st.remainingMs);

  function paint() {
    const rem = remaining(); const total = st.plannedMs || durFor(st.phase); const m = Math.floor(rem / 60000), s = Math.ceil((rem % 60000) / 1000); const mm = s === 60 ? m + 1 : m, ss = s === 60 ? 0 : s;
    timeEl.textContent = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`; phaseEl.textContent = t('phase_' + st.phase);
    fgc.setAttribute('stroke-dashoffset', C * (1 - Math.max(0, Math.min(1, rem / total)))); dial.classList.toggle('break', st.phase !== 'focus');
    document.title = st.status === 'running' ? `${timeEl.textContent} · APEX 27` : 'APEX 27';
    dots.textContent = ''; for (let i = 0; i < cfg.every; i++) dots.append(h('i', { class: i < (st.cycle % cfg.every) || (st.phase === 'long' && i < cfg.every) ? 'on' : '' }));
    btns.textContent = '';
    const b = (ic, label, fn, cls = '') => h('button', { class: 'btn ' + cls, onclick: fn, html: icon(ic) + `<span>${esc(label)}</span>` });
    if (st.status === 'running') btns.append(b('pause', t('pause'), pause));
    else if (st.status === 'paused') btns.append(b('play', t('resume'), resume));
    else btns.append(b('play', t('start'), start));
    btns.append(b('reset', t('reset'), reset, 'ghost'), b('skip', t('skip'), skip, 'ghost'));
  }

  function start() { try { __r('js/features/float/float-pomo.js').unlockNoise(); } catch (e) { /* audio optional */ } st.status = 'running'; st.startedAt = st.startedAt || Date.now(); st.endsAt = Date.now() + st.remainingMs; save(); paint(); saveState(st).then(() => { try { __r('js/features/float/float-pomo.js').syncNoise(); } catch (e) { /* audio optional */ } }); }
  function pause() { st.remainingMs = remaining(); st.elapsedMs = (st.plannedMs - st.remainingMs); st.status = 'paused'; st.endsAt = null; save(); paint(); saveState(st).then(() => { try { __r('js/features/float/float-pomo.js').syncNoise(); } catch (e) { /* audio optional */ } }); }
  function resume() { start(); }
  function reset() { st = { ...fresh(), cycle: st.cycle, subjectId: st.subjectId, taskId: st.taskId, documentId: st.documentId, phase: st.phase, remainingMs: durFor(st.phase), plannedMs: durFor(st.phase) }; save(); paint(); }
  async function skip() {
    // Skipping a focus phase records only the time actually spent (if at least 1 minute), never a "completed" pomodoro.
    if (st.phase === 'focus') { const spent = st.plannedMs - remaining(); if (spent >= 60000) await record(spent, false); }
    advance(false);
  }

  async function record(ms, completed) {
    const end = Date.now(); const start0 = end - ms;
    await db.create('pomodoros', { start: start0, end, duration: ms, planned: st.plannedMs, kind: 'focus', completed, subjectId: st.subjectId, taskId: st.taskId, documentId: st.documentId }, 'pom');
    await db.create('sessions', { start: start0, end, duration: ms, subjectId: st.subjectId, taskId: st.taskId, documentId: st.documentId, source: 'pomodoro' }, 'ses');
    if (st.taskId) { const k = await db.get('tasks', st.taskId); if (k) await db.put('tasks', { ...k, workLog: [...(k.workLog || []), { ts: end, minutes: Math.round(ms / 60000), note: '' }], updated: end }); }
    loadHist();
  }

  function advance(completedFocus, auto = false) {
    let next; let cycle = st.cycle;
    if (st.phase === 'focus') { if (completedFocus) cycle++; next = completedFocus && cycle % cfg.every === 0 ? 'long' : 'short'; } else next = 'focus';
    st = { ...st, phase: next, cycle, status: 'idle', startedAt: null, endsAt: null, remainingMs: durFor(next), plannedMs: durFor(next), elapsedMs: 0 }; save(); paint();
    if (auto && cfg.autoStart) start();
  }

  async function complete() {
    // Guard against double completion (interval + visibilitychange, or stale listeners): lock the phase synchronously before awaiting.
    if (completing || st.status !== 'running') return;
    completing = true;
    const wasFocus = st.phase === 'focus'; const planned = st.plannedMs;
    st.status = 'idle'; st.remainingMs = 0;
    try {
      beep();
      if (wasFocus) { await record(planned, true); showNow(t('focus_done_title'), t('focus_done_body')); toast(t('focus_done_title'), 'ok'); } else showNow(t('break_over_title'), t('break_over_body'));
    } catch (e) { toast(e?.message || 'error', 'err'); }
    finally { completing = false; }
    advance(wasFocus, true);
  }

  const onThisPage = () => (location.hash || '').startsWith('#/pomodoro');
  clearInterval(tick);
  if (pomoVisHandler) document.removeEventListener('visibilitychange', pomoVisHandler);
  tick = setInterval(() => {
    if (!onThisPage()) { clearInterval(tick); tick = null; return; }
    if (st.status === 'running') { if (remaining() <= 0) complete(); else { if (!document.hidden) paint(); try { __r('js/features/float/float-pomo.js').tickSound(st); } catch (e) { /* audio optional */ } } }
  }, 500);
  pomoVisHandler = () => { if (!onThisPage()) return; if (st.status === 'running' && remaining() <= 0) complete(); else paint(); };
  document.addEventListener('visibilitychange', pomoVisHandler);

  async function loadHist() {
    const [poms, sessions] = await Promise.all([db.getAll('pomodoros'), db.getAll('sessions')]); const t0 = startOfDay(); const wk0 = t0 - 6 * 86400000;
    const focus = poms.filter((p) => p.kind === 'focus'); const tdMs = focus.filter((p) => p.start >= t0).reduce((a, p) => a + p.duration, 0); const wkMs = focus.filter((p) => p.start >= wk0).reduce((a, p) => a + p.duration, 0);
    today.textContent = ''; [[t('focus_today'), minutesToHM(tdMs / 60000)], [t('focus_week'), minutesToHM(wkMs / 60000)], [t('sessions_completed'), focus.filter((p) => p.completed && p.start >= t0).length]].forEach(([l, v]) => today.append(h('div', { class: 'card stat' }, h('b', null, v), h('span', null, l))));
    const ser = dailySeries(sessions.filter((s) => s.source === 'pomodoro'), 7); chart.textContent = ''; chart.append(barChart(ser.map((d) => ({ label: d.date.slice(8), value: Math.round(d.ms / 60000) })), { label: t('focus_week'), unit: ' min' }));
    const recent = focus.sort((a, b) => b.start - a.start).slice(0, 8); hist.textContent = '';
    if (!recent.length) hist.append(h('p', { class: 'muted' }, t('no_sessions_yet')));
    recent.forEach((p) => { const s = subjects.find((x) => x.id === p.subjectId); hist.append(h('div', { class: 'list-item' }, h('div', { class: 'ico', html: icon(p.completed ? 'check' : 'timer') }), h('div', { class: 'grow' }, h('b', null, minutesToHM(p.duration / 60000)), h('div', { class: 'small muted' }, `${new Date(p.start).toLocaleString(getLang() === 'ar' ? 'ar-u-nu-latn' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })}${s ? ' · ' + s.name : ''}`)), h('span', { class: 'chip ' + (p.completed ? 'ok' : 'warn') }, p.completed ? t('completed') : t('stopped_early')))); });
  }

  function settings() {
    const f = {}; const num = (k, v, min, max) => (f[k] = h('input', { type: 'number', min, max, value: v }));
    modal({ title: t('pomo_settings'), body: h('div', null, h('div', { class: 'grid cols-2' }, [['focus', t('focus_min'), cfg.focus, 1, 180], ['short', t('short_min'), cfg.short, 1, 60], ['long', t('long_min'), cfg.long, 1, 90], ['every', t('long_every'), cfg.every, 2, 12]].map(([k, l, v, a, b]) => h('div', { class: 'field' }, h('label', null, l), num(k, v, a, b))))),
      actions: [{ label: t('cancel'), kind: 'ghost' }, { label: t('save'), onClick: async () => { const nv = {}; for (const k of ['focus', 'short', 'long', 'every']) { const n = Math.round(Number(f[k].value)); if (!(n >= Number(f[k].min) && n <= Number(f[k].max))) { toast(t('invalid_value'), 'err'); return false; } nv[k] = n; } await setPref('pomo', { ...cfg, ...nv }); Object.assign(cfg, nv); if (st.status === 'idle') { st.remainingMs = durFor(st.phase); st.plannedMs = durFor(st.phase); save(); } paint(); toast(t('saved'), 'ok'); } }] });
  }

  // v5.414 Fariss: floating pomodoro cancelled — no toggle button here.
  root.append(pageHead(t('nav_pomodoro'), t('pomodoro_sub'), h('button', { class: 'btn ghost', onclick: settings, html: icon('settings') + `<span>${t('customize')}</span>` })),
    h('div', { class: 'split split-even' },
      h('div', { class: 'card pomo' }, dial, dots, btns, noiseRow(cfg), h('div', { class: 'grid cols-2', style: { width: '100%' } }, h('div', null, h('label', null, t('subject')), subjSel), h('div', null, h('label', null, t('linked_task')), taskSel))),
      h('div', { class: 'grid' }, today, h('div', { class: 'card' }, h('h3', { class: 'mb' }, t('focus_week')), chart), h('div', { class: 'card' }, h('h3', { class: 'mb' }, t('session_history')), hist))));
  paint(); await loadHist();
  if (params.auto && st.status === 'idle') start();
  if (st.status === 'running' && remaining() <= 0) complete();
  return () => { clearInterval(tick); if (pomoVisHandler) document.removeEventListener('visibilitychange', pomoVisHandler); pomoVisHandler = null; document.title = 'APEX 27'; };
}

};
__d['js/features/settings/settings.js'] = function(exports){'use strict';
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
const db = __r('js/database/db.js');
const { h, fmtBytes, esc } = __r('js/services/utils.js');
const { t, getLang } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { getPrefs, setPref } = __r('js/services/prefs.js');
const { requestPermission, hasPermission, syncTaskReminders, syncReviewReminder, isNative, showNow } = __r('js/services/notify.js');
const { APP_VERSION } = __r('js/services/backup-format.js');
const { DB_VERSION, DATA_STORES } = __r('js/database/schema.js');
const { toast, modal, confirmDialog, pageHead } = __r('js/components/ui.js');
const { go } = __r('js/router.js');
const AI = __r('js/services/ai-generate.js');

async function render(root) {
  const p = getPrefs(); const body = h('div', { class: 'grid apex-settings-one-col' });
  const sec = (ic, title, ...kids) => h('div', { class: 'card' }, h('div', { class: 'card-title', html: icon(ic) + `<h3>${esc(title)}</h3>` }), ...kids);
  const num = (key, label, min, max, get, set) => h('div', { class: 'field' }, h('label', null, label), h('input', { type: 'number', min, max, value: get(), onchange: async (e) => { const v = Math.round(Number(e.target.value)); if (!(v >= min && v <= max)) { toast(t('invalid_value'), 'err'); e.target.value = get(); return; } await set(v); toast(t('saved'), 'ok'); } }));
  const seg = (opts, cur, on) => h('div', { class: 'seg', role: 'tablist' }, opts.map(([v, l]) => h('button', { class: 'chip' + (cur === v ? ' sel' : ''), type: 'button', role: 'tab', 'aria-selected': String(cur === v), onclick: (e) => { const box = e.currentTarget.parentElement; if (box) box.querySelectorAll('.chip').forEach((b) => { const sel = b === e.currentTarget; b.classList.toggle('sel', sel); b.setAttribute('aria-selected', String(sel)); }); on(v); } }, l)));

  const notifState = h('p', { class: 'small muted' });
  const refreshNotif = async () => { notifState.textContent = p.notif.enabled ? (await hasPermission() ? t('notif_on') : t('notif_perm_missing')) : t('notif_off'); };
  body.append(
    sec('globe', t('language'), seg([['ar', 'العربية'], ['en', 'English']], p.lang, (v) => setPref('lang', v).then(() => go('settings')))),
    sec('moon', t('theme'), seg([['light', t('light')], ['dark', t('dark')]], ((p.uiTheme || '').endsWith('-dark') || p.uiTheme === 'dark' || (!p.uiTheme && p.theme === 'dark')) ? 'dark' : 'light', async (v) => { const cur = p.uiTheme || (p.theme === 'dark' ? 'apex-dark' : 'apex-light'); const next = /-(light|dark)$/.test(cur) ? cur.replace(/-(light|dark)$/, '-' + v) : (v === 'dark' ? 'apex-dark' : 'apex-light'); await setPref('uiTheme', next); await setPref('theme', v); go('settings'); }),
      h('p', { class: 'small muted mt-s' }, getLang() === 'ar' ? 'ثيمات الواجهة — ١١ ثيمًا + ٨ ثيمات جديدة كل واحد فاتح وداكن، لونان هادئان ونقشة خفيفة وخط متناسق. اختيارك يتحفظ على جهازك.' : 'Interface themes — 11 themes + 8 new ones, each light and dark, two calm colours, a subtle pattern, one harmonious font. Saved on your device.'),
      h('div', { class: 'apex-ui-themes', role: 'group', 'aria-label': getLang() === 'ar' ? 'ثيمات الواجهة' : 'Interface themes' },
        [['apex-light','APEX فاتح','APEX Light','#F5F6FA','#7656D6'],['apex-dark','APEX داكن','APEX Dark','#0E1424','#9B82F0'],
         ['indigo','Indigo نيلي','Indigo','#F6F7FB','#5B54C7'],['teal','Teal فيروزي','Teal','#F2F8F7','#0F766E'],
         ['dark','Dark ليلي','Dark','#0F172A','#818CF8'],['forest','Forest غابة','Forest','#F3F7F1','#2E7D4F'],
         ['burgundy','Burgundy عنابي','Burgundy','#FBF6F7','#9F3555'],['slate','Slate أردوازي','Slate','#F8FAFC','#5B6B82'],
         ['sand','Sand رملي','Sand','#FFFBF2','#B07A2E'],['ocean','Ocean محيط','Ocean','#F3F9FD','#2E7CA6'],
         ['rose','Rose وردي','Rose','#FDF5F8','#BE4A7D'],
         ['atlas-light','الأطلس الأكاديمي فاتح','Academic Atlas Light','#F4F6F8','#7E6234','#2F4E6E'],['atlas-dark','الأطلس الأكاديمي داكن','Academic Atlas Dark','#101A26','#C9A86A','#8FB0CC'],['graphite-light','الجرافيت النقي فاتح','Pure Graphite Light','#F5F5F4','#3E444B','#7C8794'],['graphite-dark','الجرافيت النقي داكن','Pure Graphite Dark','#141618','#C7CDD4','#8A95A1'],['serenity-light','السكون الطبي فاتح','Medical Serenity Light','#F2F7F5','#226354','#527E96'],['serenity-dark','السكون الطبي داكن','Medical Serenity Dark','#0F1B19','#7FC4AE','#93B8C9'],['parchment-light','الورق العتيق فاتح','Antique Parchment Light','#F7F1E3','#75552C','#8A7A3A'],['parchment-dark','الورق العتيق داكن','Antique Parchment Dark','#1D1710','#D2AC72','#B7A86B'],['tide-light','المد الهادئ فاتح','Calm Tide Light','#EFF5F7','#2A5F78','#8F7648'],['tide-dark','المد الهادئ داكن','Calm Tide Dark','#0D1A21','#8FC1D6','#C9B183'],['lilac-light','الليلك الأكاديمي فاتح','Academic Lilac Light','#F6F3FA','#5F4A94','#8F5A7C'],['lilac-dark','الليلك الأكاديمي داكن','Academic Lilac Dark','#171221','#BFA8E6','#D3A3C2'],['olive-stone-light','الحجر الزيتوني فاتح','Olive Stone Light','#F4F5EF','#505C36','#7A6C46'],['olive-stone-dark','الحجر الزيتوني داكن','Olive Stone Dark','#161912','#B9C48E','#CDBE93'],['rosewood-light','خشب الورد فاتح','Rosewood Light','#FAF4F1','#7E4038','#96683E'],['rosewood-dark','خشب الورد داكن','Rosewood Dark','#1E1314','#DEA294','#D9B083']].map(([id, ar, en, bg, ac, ac2]) => {
          const cur = (p.uiTheme || (p.theme === 'dark' ? 'apex-dark' : 'apex-light')) === id;
          return h('button', { class: 'apex-ui-theme' + (cur ? ' sel' : ''), type: 'button', 'data-ui-theme-opt': id, 'aria-pressed': String(cur),
            onclick: async () => { await setPref('uiTheme', id); await setPref('theme', (id === 'dark' || id.endsWith('-dark')) ? 'dark' : 'light'); go('settings'); } },
            h('span', { class: 'apex-ui-sw', style: { background: ac2 ? `linear-gradient(135deg, ${bg} 40%, ${ac} 40% 70%, ${ac2} 70%)` : `linear-gradient(135deg, ${bg} 55%, ${ac} 55%)` } }),
            h('span', null, getLang() === 'ar' ? ar : en));
        }))),
    sec('target', getLang() === 'ar' ? 'الجهاز' : 'Device', h('div', { class: 'field' }, seg([['phone', getLang() === 'ar' ? 'هاتف' : 'Phone'], ['tablet', getLang() === 'ar' ? 'تابلت' : 'Tablet']], getPrefs().deviceType || 'tablet', async (v) => { await setPref('deviceType', v); document.body.dataset.device = v; toast(getLang() === 'ar' ? (v === 'phone' ? 'وضع الهاتف: أزرار وخط أكبر وعمود واحد' : 'وضع التابلت: مساحة أوسع وأعمدة أكثر') : (v === 'phone' ? 'Phone mode: larger buttons/text, one column' : 'Tablet mode: wider space, more columns'), 'ok'); }))),
    sec('target', t('study_goals'), h('div', { class: 'field' }, h('label', null, t('your_name')), h('input', { value: p.userName, onchange: async (e) => { await setPref('userName', e.target.value.trim()); toast(t('saved'), 'ok'); } })),
      num('d', t('daily_goal_min'), 10, 1440, () => getPrefs().dailyStudyGoalMin, (v) => setPref('dailyStudyGoalMin', v)), num('w', t('weekly_goal_min'), 30, 10080, () => getPrefs().weeklyStudyGoalMin, (v) => setPref('weeklyStudyGoalMin', v))),
    sec('cards', t('flashcard_goals'), num('r', t('daily_review_goal'), 5, 2000, () => getPrefs().dailyReviewGoal, (v) => setPref('dailyReviewGoal', v)), num('n', t('new_per_day'), 0, 500, () => getPrefs().newPerDay, (v) => setPref('newPerDay', v))),
    sec('timer', t('nav_pomodoro'), ...[['focus', t('focus_min'), 1, 180], ['short', t('short_min'), 1, 60], ['long', t('long_min'), 1, 90], ['every', t('long_every'), 2, 12]].map(([k, l, a, b]) => num(k, l, a, b, () => getPrefs().pomo[k], (v) => setPref('pomo', { ...getPrefs().pomo, [k]: v }))),
      h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: p.pomo.autoStart, onchange: (e) => setPref('pomo', { ...getPrefs().pomo, autoStart: e.target.checked }) }), t('auto_start_next'))),
    sec('bell', t('notifications'), h('label', { class: 'row field' }, h('input', { type: 'checkbox', checked: p.notif.enabled, onchange: async (e) => { if (e.target.checked) { const ok = await requestPermission(); if (!ok) { e.target.checked = false; toast(t('notif_denied'), 'err'); return; } } await setPref('notif', { ...getPrefs().notif, enabled: e.target.checked }); await syncTaskReminders(await db.getAll('tasks')); if (e.target.checked && window.__apexPushSubscribe) window.__apexPushSubscribe(); refreshNotif(); } }), t('enable_task_reminders')),
      h('label', { class: 'row field' }, h('input', { type: 'checkbox', checked: p.notif.topics !== false, onchange: async (e) => { await setPref('notif', { ...getPrefs().notif, topics: e.target.checked }); } }), t('notif_topics')),
      h('label', { class: 'row field' }, t('notif_nudge_at'), h('input', { type: 'time', value: p.notif.nudgeAt || '', onchange: async (e) => { await setPref('notif', { ...getPrefs().notif, nudgeAt: e.target.value }); await syncReviewReminder(); } })),
      h('label', { class: 'row field' }, t('review_reminder_at'), h('input', { type: 'time', value: p.notif.reviewAt || '', onchange: async (e) => { await setPref('notif', { ...getPrefs().notif, reviewAt: e.target.value }); await syncReviewReminder(); } })),
      h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
        const at = (getPrefs().notif.reviewAt || '20:00').replace(':', '') + '00';
        const d = new Date(); const day = '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
        const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//APEX27//AR', 'BEGIN:VEVENT', 'UID:apex27-daily-review', 'DTSTAMP:' + d.toISOString().replace(/[-:]|\.\d{3}/g, ''), 'DTSTART:' + day + 'T' + at, 'DURATION:PT15M', 'RRULE:FREQ=DAILY', 'SUMMARY:APEX 27 - مراجعة', 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:APEX 27', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'apex27-review.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      } }, (document.documentElement.lang === 'en') ? 'Add daily review to phone calendar' : 'أضف مراجعة يومية لتقويم الجوال'),
      num('l', t('remind_before_min'), 0, 1440, () => getPrefs().notif.leadMin, async (v) => { await setPref('notif', { ...getPrefs().notif, leadMin: v }); await syncTaskReminders(await db.getAll('tasks')); }), notifState,
      h('button', { class: 'btn ghost small', onclick: async () => { if (!(await hasPermission()) && !(await requestPermission())) return toast(t('notif_denied'), 'err'); showNow('APEX 27', t('notif_test_body'), 'test'); }, html: icon('bell') + `<span>${t('send_test')}</span>` }), !isNative() ? h('p', { class: 'small muted mt-s' }, t('notif_web_note')) : null),
    sec('planner', t('week_starts'), seg([[6, t('day_sat')], [0, t('day_sun')], [1, t('day_mon')]], p.weekStart, (v) => setPref('weekStart', v).then(() => go('settings')))));
  { const mvHost = h('div', { id: 'apex-reminders-settings' }); // controllable reminders + knowledge export/import
    body.append(sec('bell', getLang() === 'ar' ? 'تذكيرات الدراسة' : 'Study reminders', mvHost));
    try { window.ApexMotivator && window.ApexMotivator.mountSettings(mvHost); } catch (e) { console.warn('reminders settings', e); } }

  // v5.153 AI settings: one model registry, local-only key, «اختبر الذكاء»,
  // and explicit per-destination consent for free third-party providers.
  const aiAr = getLang() === 'ar';
  const aiStatus = h('p', { class: 'small muted', role: 'status' });
  const modelSel = h('select', { 'aria-label': aiAr ? 'نموذج Gemini' : 'Gemini model', onchange: (e) => { AI.setModel(e.target.value, 'gemini'); toast(t('saved'), 'ok'); } },
    (AI.GEMINI_MODELS || window.ApexGeminiModels).text.map((m) => h('option', { value: m.id, selected: AI.getModel('gemini') === m.id }, m.label)));
  const keyIn = h('input', { type: 'password', autocomplete: 'off', placeholder: AI.getKey('gemini') ? (aiAr ? 'مفتاح محفوظ على جهازك — الصق جديدًا للاستبدال' : 'Key saved on your device — paste a new one to replace') : 'AIza…', 'aria-label': aiAr ? 'مفتاح Gemini' : 'Gemini key' });
  const rememberKey = h('input', { type: 'checkbox', checked: true });
  const testBtn = h('button', { class: 'btn', type: 'button', onclick: async () => {
    if (keyIn.value.trim()) { AI.setKey(keyIn.value.trim(), 'gemini', { remember: rememberKey.checked }); keyIn.value = ''; }
    testBtn.disabled = true; aiStatus.textContent = aiAr ? 'جارٍ اختبار الذكاء…' : 'Testing AI…';
    try {
      const r = await AI.geminiPing({ apiKey: AI.getKey('gemini'), model: AI.getModel('gemini') });
      aiStatus.textContent = (r.ok ? (aiAr ? '✔ الذكاء يعمل: ' : '✔ AI works: ') : (aiAr ? '✖ الذكاء لا يعمل: ' : '✖ AI failed: ')) + String(r.text).slice(0, 400) + (r.ms ? ` (${r.ms}ms)` : '');
    } catch (e) { aiStatus.textContent = (aiAr ? '✖ الذكاء لا يعمل: ' : '✖ AI failed: ') + ((e && e.message) || e); }
    testBtn.disabled = false;
  } }, aiAr ? 'اختبر الذكاء' : 'Test AI');
  const freeNames = { pollinations: 'Pollinations', keyless: 'KeylessAI proxy', puter: 'Puter' };
  const freeRows = (AI.FREE_PROVIDERS || ['pollinations', 'keyless', 'puter']).map((fp) => h('label', { class: 'row field', style: { gap: '8px', alignItems: 'flex-start', flexWrap: 'nowrap', cursor: 'pointer' } },
    h('input', { type: 'checkbox', checked: !!(AI.freeConsentOn && AI.freeConsentOn(fp)), onchange: (e) => { if (AI.setFreeConsent) AI.setFreeConsent(fp, e.target.checked); toast(t('saved'), 'ok'); } }),
    h('span', { class: 'small' }, aiAr ? `أوافق صراحة على إرسال نص المرجع إلى ${freeNames[fp]} (مزود مجاني خارجي) عند الحاجة` : `I explicitly consent to sending source text to ${freeNames[fp]} (free external provider) when needed`)));
  body.append(sec('ai', aiAr ? 'الذكاء الاصطناعي (Gemini)' : 'AI (Gemini)',
    h('div', { class: 'field' }, h('label', null, aiAr ? 'النموذج (إعداد واحد لكل التطبيق)' : 'Model (one setting for the whole app)'), modelSel),
    h('div', { class: 'field' }, h('label', null, aiAr ? 'مفتاح Gemini — على جهازك فقط' : 'Gemini key — on your device only'), keyIn),
    h('label', { class: 'row small', style: { gap: '8px' } }, rememberKey, aiAr ? 'احفظ المفتاح محليًا على هذا الجهاز' : 'Save the key locally on this device'),
    h('div', { class: 'row wrap mt' }, testBtn,
    h('button', { class: 'btn ghost', type: 'button', onclick: () => { if (AI.clearKey) AI.clearKey('gemini'); else AI.setKey('', 'gemini', { remember: false }); keyIn.value = ''; aiStatus.textContent = aiAr ? 'تم مسح مفتاح Gemini من هذا الجهاز.' : 'Gemini key cleared from this device.'; } }, aiAr ? 'مسح المفتاح الحالي الآن' : 'Clear current key now')),
    aiStatus,
    h('p', { class: 'small muted' }, aiAr ? 'المفتاح لا يغادر جهازك إلا داخل طلباتك المباشرة إلى Google، ولا يدخل النسخ الاحتياطية. إن فشل التوليد تُبنى الشرائح والبطاقات محليًا من المصدر وتُوسم «محلي».' : 'The key never leaves your device except inside your direct requests to Google, and is excluded from backups. If generation fails, slides/cards are built locally from the source and labelled local.'),
    h('h4', { class: 'mt' }, aiAr ? 'المزودون المجانيون الخارجيون (مغلقون افتراضيًا)' : 'Free external providers (off by default)'),
    h('p', { class: 'small muted' }, aiAr ? 'لا يُرسل نص أي مرجع إلى مزود مجاني تلقائيًا أبدًا. التفعيل هنا موافقة صريحة لكل جهة على حدة، ويمكن إلغاؤها في أي وقت.' : 'Source text is never sent to a free provider automatically. Enabling here is explicit consent per destination, revocable anytime.'),
    ...freeRows,
    h('h4', { class: 'mt' }, aiAr ? 'المراجعة (FSRS)' : 'Review (FSRS)'),
    h('div', { class: 'field' }, h('label', null, aiAr ? 'هدف الاحتفاظ المطلوب' : 'Desired retention'),
      h('select', { onchange: (e) => { localStorage.setItem('apex_desired_retention', e.target.value); toast(t('saved'), 'ok'); } },
        [['0.85','85%'],['0.9','90%'],['0.92','92%'],['0.95','95%']].map(([v,l]) => h('option', { value: v, selected: (localStorage.getItem('apex_desired_retention') || '0.9') === v }, l)))),
    h('p', { class: 'small muted' }, aiAr ? 'هدف أعلى = مراجعات أقرب واحتفاظ أقوى. الافتراضي 90% كما كان؛ تغييره يؤثر في الجدولة القادمة فقط ولا يغيّر بياناتك الحالية.' : 'Higher target = sooner reviews, stronger retention. Default 90% as before; affects future scheduling only.')));
  const usage = h('p', { class: 'small muted' }); (async () => { try { const e = await navigator.storage?.estimate?.(); if (e) usage.textContent = t('storage_used', { u: fmtBytes(e.usage || 0), q: fmtBytes(e.quota || 0) }); } catch { /* ignore */ } })();
  const counts = h('div', { class: 'small muted' }); (async () => { const out = []; for (const s of DATA_STORES) { const n = await db.count(s); if (n) out.push(`${t('store_' + s)}: ${n}`); } counts.textContent = out.join(' · ') || t('no_data_yet'); })();
  const dataAr = getLang() === 'ar';
  const dataLine = h('p', { class: 'small', role: 'status' }, dataAr ? 'جارٍ حساب استهلاك اليوم…' : 'Counting today…');
  const dataDayKey = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  const swAsk = (type) => new Promise((res) => {
    try {
      const w = navigator.serviceWorker?.controller;
      if (!w) return res(null);
      const ch = new MessageChannel();
      const to = setTimeout(() => res(null), 4000);
      ch.port1.onmessage = (e) => {
        clearTimeout(to);
        res(e.data);
      };
      w.postMessage({ type }, [ch.port2]);
    } catch (e) {
      res(null);
    }
  });
  const paintData = async () => {
    const led = await swAsk('apex-data-ledger');
    const day = led?.days?.[dataDayKey()] || {};
    let relay = 0;
    try {
      const u = JSON.parse(localStorage.getItem('apex-data-usage-v1') || '{}');
      relay = u.days?.[dataDayKey()]?.relay || 0;
    } catch (e) {
    }
    const mb = (b) => (b / 1048576).toFixed(b >= 10485760 ? 1 : 2);
    const upd = day.update || 0, packs = day.packs || 0;
    dataLine.textContent = dataAr ? `استهلاك بيانات APEX اليوم تقريبًا: ${mb(upd + packs + relay)} MB (تحديثات ${mb(upd)} · حزم ${mb(packs)} · دردشة وملفات ${mb(relay)}) — عدّاد محلي على جهازك فقط، لا يخرج منه شيء.` : `APEX data today (approx): ${mb(upd + packs + relay)} MB (updates ${mb(upd)} · packs ${mb(packs)} · chat & files ${mb(relay)}) — local counter only.`;
  };
  const dlPacksBtn = h('button', { class: 'btn secondary', type: 'button', onclick: async () => {
    dlPacksBtn.disabled = true;
    const w = navigator.serviceWorker?.controller;
    if (!w) {
      toast(dataAr ? 'عامل الخدمة غير جاهز بعد' : 'Service worker not ready', 'err');
      dlPacksBtn.disabled = false;
      return;
    }
    toast(dataAr ? 'جارٍ تنزيل الحزم الناقصة بطلبك…' : 'Downloading missing packs…', 'ok');
    await swAsk('apex-cache-optional');
    await swAsk('apex-anatomy-download');
    dlPacksBtn.disabled = false;
    paintData();
    toast(dataAr ? 'اكتمل فحص/تنزيل الحزم' : 'Packs checked/downloaded', 'ok');
  } }, dataAr ? 'تنزيل الحزم الآن (بضغطتك فقط)' : 'Download packs now (only on your tap)');
  const resetDataBtn = h('button', { class: 'btn ghost', type: 'button', onclick: async () => {
    try {
      localStorage.removeItem('apex-data-usage-v1');
    } catch (e) {
    }
    await swAsk('apex-data-ledger-reset');
    paintData();
  } }, dataAr ? 'تصفير العدّاد' : 'Reset counter');
  body.append(sec(
    'backup',
    dataAr ? 'استهلاك البيانات' : 'Data usage',
    dataLine,
    h('p', { class: 'small muted' }, dataAr ? 'الحزم الكبيرة (اختيارية + تشريح) لا تُنزَّل تلقائيًا على بيانات الهاتف أو اتصال مجهول النوع — فقط على Wi-Fi معروف، أو بضغطتك هنا. التحديث الأساسي الصغير يبقى كما هو.' : 'Large packs never auto-download on cellular or unknown connections — only on known Wi-Fi, or by your tap here.'),
    h('div', { class: 'row wrap mt' }, dlPacksBtn, resetDataBtn)
  ));
  paintData();
  body.append(sec('info', getLang() === 'ar' ? 'مساعدة' : 'Help', h('p', { class: 'small muted' }, getLang() === 'ar' ? 'معلومات التواصل ودليل APEX المنظم لكل الأقسام.' : 'Contact information and the organized APEX guide for every section.'), h('div', { class: 'row wrap mt' }, h('button', { class: 'btn secondary', type: 'button', onclick: () => go('help'), html: icon('info') + `<span>${getLang() === 'ar' ? 'مساعدة — التواصل والدليل' : 'Help — contact & guide'}</span>` }))),
    sec('backup', t('data_management'), usage, counts, h('div', { class: 'row wrap mt' }, h('button', { class: 'btn secondary', onclick: () => go('backup'), html: icon('backup') + `<span>${t('nav_backup')}</span>` }))),
    h('div', { class: 'ds-danger-zone' }, h('div', { class: 'card-title', html: icon('warn') + `<h3>${getLang() === 'ar' ? 'منطقة الخطر' : 'Danger zone'}</h3>` }), h('p', { class: 'small muted mb' }, getLang() === 'ar' ? 'إجراءات لا يمكن التراجع عنها. خذ نسخة احتياطية أولاً.' : 'Irreversible actions. Take a backup first.'), h('button', { class: 'btn danger', onclick: wipe, html: icon('trash') + `<span>${t('erase_all')}</span>` })),
    sec('info', getLang() === 'ar' ? 'ما يعمل دون اتصال؟' : 'What works offline?', h('table', { class: 't' }, [
      [getLang() === 'ar' ? 'المكتبة والقراءة' : 'Library & reading', getLang() === 'ar' ? 'يعمل دون اتصال' : 'Works offline'],
      [getLang() === 'ar' ? 'البطاقات والمراجعة' : 'Flashcards & review', getLang() === 'ar' ? 'يعمل دون اتصال' : 'Works offline'],
      [getLang() === 'ar' ? 'الامتحانات وبنك الأسئلة' : 'Exams & question bank', getLang() === 'ar' ? 'يعمل دون اتصال' : 'Works offline'],
      [getLang() === 'ar' ? 'المخطط والمهام' : 'Planner & tasks', getLang() === 'ar' ? 'يعمل دون اتصال' : 'Works offline'],
      [getLang() === 'ar' ? 'النسخ الاحتياطي' : 'Backup', getLang() === 'ar' ? 'يعمل دون اتصال (ملف محلي)' : 'Works offline (local file)'],
      [getLang() === 'ar' ? 'مساعد الذكاء الاصطناعي' : 'AI assistant', getLang() === 'ar' ? 'يحتاج اتصالاً' : 'Needs network'],
      [getLang() === 'ar' ? 'الشرح الصوتي (توليد)' : 'Audio lecture (generation)', getLang() === 'ar' ? 'يحتاج اتصالاً — التشغيل دون اتصال' : 'Needs network — playback offline'],
      [getLang() === 'ar' ? 'مترجم الفيديو' : 'Video translator', getLang() === 'ar' ? 'يحتاج اتصالاً — التشغيل دون اتصال' : 'Needs network — playback offline'],
      [getLang() === 'ar' ? 'الاجتماعي' : 'Social', getLang() === 'ar' ? 'يحتاج اتصالاً' : 'Needs network']
    ].map(([a, b]) => h('tr', null, h('td', null, a), h('td', { class: 'muted' }, b))))),
    sec('info', t('about'), h('button', { class: 'btn secondary', type: 'button', onclick: async () => { try { const reg = await navigator.serviceWorker.getRegistration(); if (!reg) { location.reload(); return; } const done = new Promise((r) => { navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }); setTimeout(r, 12000); }); await reg.update(); const w = reg.waiting || reg.installing; if (w) { const send = () => { try { w.postMessage({ type: 'apex-skip-waiting' }); } catch (e) {} }; if (w.state === 'installed') send(); else w.addEventListener('statechange', () => { if (w.state === 'installed') send(); }); } await done; } catch (e) {} location.reload(); } }, getLang() === 'ar' ? 'تحقق من التحديث الآن (' + APP_VERSION + ')' : 'Check for update now (' + APP_VERSION + ')'), h('img', { src: 'assets/icons/logo.svg', alt: 'APEX 27', style: { width: '220px', maxWidth: '100%' } }), h('p', { class: 'mt-s' }, t('tagline')), h('table', { class: 't' }, [[t('version'), APP_VERSION + ' · ' + ((document.querySelector('meta[name="apex-build"]') || {}).content || '') + (window.__apexBuildActual ? (' · SW ' + window.__apexBuildActual.sw + (window.__apexBuildActual.complete ? ' ✓' : ' ⚠') + (window.__apexBuildActual.shell !== window.__apexBuildActual.sw ? ' (قشرة/SW مختلفان)' : '')) : '')], [t('db_version'), DB_VERSION], [t('platform'), isNative() ? 'Android (Capacitor)' : 'Web / PWA'], [t('works_offline'), 'service-worker' in navigator ? '✓' : '—']].map(([a, b]) => h('tr', null, h('td', { class: 'muted' }, a), h('td', null, String(b)))))));
  root.append(pageHead(t('nav_settings'), t('settings_sub')), body); refreshNotif();

  async function wipe() {
    if (!(await confirmDialog(t('erase_warning'))) ) return;
    const m = modal({ title: t('erase_all'), body: h('div', null, h('p', { class: 'mb' }, t('erase_type', { w: 'ERASE' })), h('input', { id: 'wipe_in' })), actions: [{ label: t('cancel'), kind: 'ghost' }, { label: t('erase_all'), kind: 'danger', onClick: async () => { if (m.box.querySelector('#wipe_in').value.trim() !== 'ERASE') { toast(t('erase_mismatch'), 'err'); return false; } for (const s of [...DATA_STORES.filter((x) => x !== 'prefs'), 'blobs']) await db.clearStore(s);
    try { Object.keys(localStorage).filter((k) => /fariss_ai_key|fariss_img_key|apex_social_|apex-muse-|apex_muse|token|secret|api[_-]?key|session|verifier|password/i.test(k)).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
    for (const extra of ['apex-bridge', 'apex-wb-cache', 'apex-videotr', 'apex-audiolec']) { try { indexedDB.deleteDatabase(extra); } catch (e) { /* ignore */ } } try { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && reg.pushManager && await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) {} toast(t('erased'), 'ok'); setTimeout(() => location.reload(), 500); } }] });
  }
}

};
__d['js/features/statistics/statistics.js'] = function(exports){'use strict';
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
// All numbers are derived from stored records only. Empty data shows empty states, never samples.
const db = __r('js/database/db.js');
const { h, ymd, minutesToHM, download, esc } = __r('js/services/utils.js');
const { t, getLang } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { getPrefs } = __r('js/services/prefs.js');
const { totalStudyMs, unionMs, msByDate, dailySeries, weeklySeries, activeDates, streaks, subjectStudyMs, subjectProgress, examSeries, avg, reviewsByDate, ymdOf, lastNDays } = __r('js/services/stats-calc.js');
const { retention } = __r('js/services/srs.js');
const { barChart, lineChart, donut, heatmap } = __r('js/components/charts.js');
const { subjectColor } = __r('js/services/covers.js');
const { emptyState, pageHead, progressBar, toast } = __r('js/components/ui.js');
const { listSubjects } = __r('js/services/repo.js');

// Study time by item: reading (files, notes, exams, cards, AI) with names, plus the pomodoro and the overlap that was counted once.
async function readingCard(sessions, pre) {
  const isAr = (document.documentElement.lang || 'ar') !== 'en';
  const reading = sessions.filter((x) => x.source === 'reading');
  if (!reading.length) return h('div', null);
  const [docs, notes, exams, decks] = pre || await Promise.all([db.getAll('documents'), db.getAll('notes'), db.getAll('exams'), db.getAll('decks')]);
  const KIND = { doc: isAr ? 'ملف' : 'File', note: isAr ? 'ملاحظة' : 'Note', exam: isAr ? 'امتحان' : 'Exam', deck: isAr ? 'بطاقات' : 'Cards', ai: isAr ? 'شرح بالذكاء الاصطناعي' : 'AI explanation' };
  const ALL = { note: isAr ? 'كل الملاحظات' : 'All notes', exam: isAr ? 'كل الامتحانات' : 'All exams', deck: isAr ? 'كل البطاقات' : 'All cards', ai: isAr ? 'مساعد الذكاء الاصطناعي' : 'AI assistant' };
  const nameOf = (k, id) => {
    if (id === 'all') return ALL[k] || KIND[k];
    const list = k === 'doc' ? docs : k === 'note' ? notes : k === 'exam' ? exams : k === 'deck' ? decks : [];
    const f = list.find((x) => x.id === id);
    return f ? (f.name || f.title || KIND[k]) : (ALL[k] || KIND[k]);
  };
  const groups = {};
  for (const x of reading) { const k = x.kind + '|' + x.refId; (groups[k] || (groups[k] = { kind: x.kind, refId: x.refId, list: [] })).list.push(x); }
  const rows = Object.values(groups).map((g) => ({ kind: g.kind, name: nameOf(g.kind, g.refId), ms: unionMs(g.list) })).sort((a, b) => b.ms - a.ms);
  const pomo = sessions.filter((x) => x.source === 'pomodoro');
  const readingMs = unionMs(reading), pomoMs = unionMs(pomo);
  const overlap = Math.max(0, readingMs + pomoMs - unionMs([...reading, ...pomo]));
  const max = Math.max(1, ...rows.map((r) => r.ms));
  return h('div', { class: 'card mb' },
    h('div', { class: 'row wrap small mb-s' }, h('b', null, isAr ? 'وقت الدراسة حسب الحاجة' : 'Study time by item'),
      h('span', { class: 'muted' }, ` · ${isAr ? 'القراءة والاستخدام' : 'Reading and use'}: ${minutesToHM(readingMs / 60000)} · ${isAr ? 'مؤقت التركيز' : 'Focus timer'}: ${minutesToHM(pomoMs / 60000)} · ${isAr ? 'تداخل محسوب مرة واحدة' : 'overlap counted once'}: ${minutesToHM(overlap / 60000)}`)),
    ...rows.map((r) => h('div', { class: 'mb-s' },
      h('div', { class: 'row small' }, h('span', { class: 'grow' }, h('b', null, r.name), h('span', { class: 'muted' }, `  ${KIND[r.kind] || ''}`)), h('b', null, minutesToHM(r.ms / 60000))),
      h('div', { style: { height: '6px', background: '#e5e7eb', borderRadius: '4px', overflow: 'hidden', marginTop: '4px' } }, h('div', { style: { width: (r.ms / max * 100).toFixed(1) + '%', height: '100%', background: '#7c3aed' } })))));
}

// v5.279 stats fix: never let one bad store/record kill the whole page, never show NaN,
// and paint the header + loading note instantly so the tap always answers at once.
const _fin = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
function _cleanSessions(list) {
  const out = [];
  for (const x of Array.isArray(list) ? list : []) {
    const start = _fin(x && x.start); if (start === null || start <= 0) continue;
    let dur = _fin(x.duration); if (dur === null || dur < 0) dur = 0;
    let end = _fin(x.end);
    if (end === null || end < start || end > start + 7 * 86400000) end = start + dur; // absurd/inverted end: trust duration
    if (end <= start && dur > 0) end = start + dur;
    out.push({ ...x, start, end, duration: Math.max(0, end - start) || dur });
  }
  return out;
}
const _cleanTs = (list) => (Array.isArray(list) ? list : []).filter((x) => x && _fin(x.ts) !== null && x.ts > 0);
async function _lightDocs() {
  // Cursor-read documents keeping only the fields stats needs: textCache can be MBs per book
  // and getAll('documents') structured-clones all of it (twice, before this fix).
  try {
    const idb = await db.openDB();
    return await new Promise((res, rej) => {
      const out = []; const req = idb.transaction('documents', 'readonly').objectStore('documents').openCursor();
      req.onsuccess = () => { const c = req.result; if (!c) return res(out); const d = c.value || {};
        out.push({ id: d.id, name: d.name, title: d.title, kind: d.kind, subjectId: d.subjectId, progress: _fin(d.progress) || 0 }); c.continue(); };
      req.onerror = () => rej(req.error);
    });
  } catch (e) { return (await db.getAll('documents')).map((d) => ({ id: d.id, name: d.name, title: d.title, kind: d.kind, subjectId: d.subjectId, progress: _fin(d.progress) || 0 })); }
}
async function render(root) {
  const isAr0 = getLang() === 'ar';
  const shell = h('div', { class: 'card empty', role: 'status' }, h('p', { class: 'muted' }, isAr0 ? 'جارٍ حساب إحصائياتك من بياناتك على هذا الجهاز…' : 'Calculating your statistics from your on-device data…'));
  root.append(pageHead(t('nav_stats'), t('stats_sub')), shell);
  let sessions, tasks, reviews, attempts, pomos, docs, subjects, notes, exams, decks;
  try {
    const safe = async (name, fn) => { try { return await fn(); } catch (e) { console.warn('stats: store failed', name, e); return []; } };
    [sessions, tasks, reviews, attempts, pomos, docs, subjects, notes, exams, decks] = await Promise.all([
      safe('sessions', () => db.getAll('sessions')), safe('tasks', () => db.getAll('tasks')),
      safe('reviews', () => db.getAll('reviews')), safe('attempts', () => db.getAll('attempts')),
      safe('pomodoros', () => db.getAll('pomodoros')), safe('documents', _lightDocs),
      safe('subjects', () => listSubjects()), safe('notes', () => db.getAll('notes')),
      safe('exams', () => db.getAll('exams')), safe('decks', () => db.getAll('decks'))]);
  } catch (e) {
    shell.textContent = '';
    shell.append(h('h2', null, isAr0 ? 'تعذّر حساب الإحصائيات' : 'Statistics could not be calculated'),
      h('p', { class: 'muted' }, isAr0 ? 'حدث خطأ أثناء قراءة بياناتك المحلية. بياناتك لم تُحذف ولم تتغيّر. جرّب إعادة المحاولة، وإن تكرر الخطأ أعد فتح التطبيق.' : 'An error occurred reading your local data. Nothing was deleted or changed. Try again, and reopen the app if it repeats.'),
      h('button', { class: 'btn', type: 'button', onclick: () => { root.textContent = ''; render(root); } }, isAr0 ? 'إعادة المحاولة' : 'Retry'));
    return;
  }
  shell.remove(); root.textContent = '';
  sessions = _cleanSessions(sessions);
  reviews = _cleanTs(reviews);
  attempts = _cleanTs(attempts).map((a) => ({ ...a, total: Math.max(0, _fin(a.total) || 0), score: Math.min(Math.max(0, _fin(a.score) || 0), Math.max(0, _fin(a.total) || 0)) }));
  pomos = (Array.isArray(pomos) ? pomos : []).filter((x) => x && _fin(x.start) !== null).map((x) => ({ ...x, duration: Math.max(0, _fin(x.duration) || 0) }));
  tasks = (Array.isArray(tasks) ? tasks : []).filter(Boolean).map((k) => ({ ...k, doneDates: Array.isArray(k.doneDates) ? k.doneDates : [] }));
  const today = ymd(); const byDate = msByDate(sessions); const month = today.slice(0, 7);
  const monthMs = Object.entries(byDate).filter(([k]) => k.startsWith(month)).reduce((a, [, v]) => a + v, 0); const todayMs = byDate[today] || 0; const wkMs = weeklySeries(sessions, 1, today)[0].ms;
  const done = tasks.reduce((a, k) => a + ((k.repeat && k.repeat !== 'none') ? (k.doneDates || []).length : (k.done ? 1 : 0)), 0);
  const ret = retention(reviews); const exAvg = attempts.length ? Math.round(avg(attempts.map((a) => (a.total ? 100 * a.score / a.total : 0)))) : null;
  const dates = activeDates(sessions, reviews, attempts); const st = streaks(dates, today); const focusN = pomos.filter((p) => p.kind === 'focus' && p.completed).length; const lang = getLang();
  const tile = (ic, v, l, sub) => h('div', { class: 'card stat' }, h('div', { html: icon(ic), style: { color: 'var(--accent)' } }), h('b', null, v), h('span', null, l), sub ? h('span', { class: 'small' }, sub) : null);
  const hasAny = sessions.length || reviews.length || attempts.length || tasks.length;
  root.append(pageHead(t('nav_stats'), t('stats_sub'), h('button', { class: 'btn ghost', onclick: exportCsv, html: icon('download') + `<span>${t('export_stats_csv')}</span>` })));
  root.append(h('div', { class: 'grid cols-4 mb' },
    tile('clock', (totalStudyMs(sessions) / 3600000).toFixed(1) + ' h', t('total_hours')), tile('target', minutesToHM(todayMs / 60000), t('today'), t('of_goal', { m: getPrefs().dailyStudyGoalMin })), tile('stats', minutesToHM(wkMs / 60000), t('this_week'), t('of_goal', { m: getPrefs().weeklyStudyGoalMin })), tile('planner', minutesToHM(monthMs / 60000), t('this_month')),
    tile('check', done, t('completed_tasks'), t('of_n', { n: tasks.length })), tile('cards', reviews.length, t('cards_reviewed'), ret === null ? t('no_retention_yet') : t('retention') + ': ' + Math.round(ret * 100) + '%'), tile('exam', exAvg === null ? '—' : exAvg + '%', t('avg_exam_score'), t('attempts_n', { n: attempts.length })), tile('flame', st.current, t('study_streak'), t('best_streak', { n: st.best }))));
  try { root.append(await readingCard(sessions, [docs, notes, exams, decks])); } catch (e) { console.warn('stats: reading card failed', e); }
  if (!hasAny) { const arE = getLang() === 'ar';
    root.append(h('div', { class: 'card mb', role: 'status' }, h('h3', { class: 'mb' }, arE ? 'لسه ما في أرقام — وده طبيعي في البداية' : 'No numbers yet — that is normal at the start'),
      h('p', { class: 'muted' }, arE ? 'الإحصائيات هنا تُحسب من نشاطك الحقيقي على هذا الجهاز فقط، وما بنخترع أرقام. عشان تبدأ تتجمع: اقرأ ملفًا من المكتبة (زمن القراءة يُحسب وانت فاتح وبتتفاعل)، أو شغّل مؤقت التركيز، أو راجع بطاقات، أو أدِّ امتحانًا — وارجع هنا حتلقى الأرقام ظهرت.' : 'Statistics here are calculated only from your real activity on this device; we never invent numbers. To start accumulating: read a file in the library (reading time counts while it is open and you interact), run the focus timer, review cards, or take an exam — then come back and the numbers will be here.'))); }
  const grid = h('div', { class: 'grid cols-2' });
  const card = (title, ...k) => h('div', { class: 'card' }, h('h3', { class: 'mb' }, title), ...k);
  const dayLabel = (d) => d.slice(8);
  grid.append(card(t('daily_hours'), barChart(dailySeries(sessions, 14, today).map((d) => ({ label: dayLabel(d.date), value: +(d.ms / 3600000).toFixed(2) })), { label: t('daily_hours'), unit: ' h' })),
    card(t('weekly_hours'), barChart(weeklySeries(sessions, 8, today).map((w) => ({ label: w.end.slice(5), value: +(w.ms / 3600000).toFixed(1) })), { label: t('weekly_hours'), unit: ' h' })));
  const months = []; const d0 = new Date(); for (let i = 5; i >= 0; i--) { const d = new Date(d0.getFullYear(), d0.getMonth() - i, 1); const k = ymd(d).slice(0, 7); months.push({ label: k.slice(5), value: +(Object.entries(byDate).filter(([x]) => x.startsWith(k)).reduce((a, [, v]) => a + v, 0) / 3600000).toFixed(1) }); }
  grid.append(card(t('monthly_hours'), barChart(months, { label: t('monthly_hours'), unit: ' h' })));
  const sm = subjectStudyMs(sessions); const segs = Object.entries(sm).filter(([, v]) => v > 0).map(([k, v]) => ({ label: subjects.find((s) => s.id === k)?.name || t('no_subject'), value: Math.round(v / 60000), color: k === '_none' ? '#94A3B8' : subjectColor(subjects.find((s) => s.id === k)?.name || k) }));
  grid.append(card(t('time_by_subject'), segs.length ? h('div', { class: 'row wrap' }, donut(segs, { center: minutesToHM(segs.reduce((a, s) => a + s.value, 0)) }), h('div', { class: 'legend', style: { flexDirection: 'column' } }, segs.map((s) => h('span', null, h('i', { class: 'dot', style: { background: s.color } }), ' ' + s.label + ' — ' + minutesToHM(s.value))))) : h('p', { class: 'muted' }, t('no_sessions_yet'))));
  grid.append(card(t('subject_progress'), subjects.length ? subjects.map((s) => { const p = subjectProgress(s.id, docs, tasks); return h('div', { class: 'mb' }, h('div', { class: 'row small' }, h('b', { class: 'grow' }, s.name), h('span', { class: 'muted' }, p + '%')), progressBar(p)); }) : h('p', { class: 'muted' }, t('no_subjects'))));
  const ex = examSeries(attempts); grid.append(card(t('exam_scores'), ex.length ? lineChart(ex.map((e, i) => ({ label: String(i + 1), value: e.pct })), { label: t('exam_scores'), unit: '%', max: 100 }) : h('p', { class: 'muted' }, t('no_attempts'))));
  const rbd = reviewsByDate(reviews); const rdays = dailySeries([], 14, today).map((d) => ({ label: dayLabel(d.date), value: rbd[d.date] || 0 }));
  grid.append(card(t('flashcards_reviewed'), reviews.length ? barChart(rdays, { label: t('flashcards_reviewed') }) : h('p', { class: 'muted' }, t('no_reviews_yet'))));
  const heatDays = lastNDays(119, today).map((d) => ({ date: d, value: Math.round((byDate[d] || 0) / 60000) + (rbd[d] || 0) })); grid.append(card(t('activity'), heatDays.some((x) => x.value) ? heatmap(heatDays) : h('p', { class: 'muted' }, t('no_sessions_yet')), h('p', { class: 'small muted mt-s' }, t('activity_note'))));
  grid.append(card(t('pomodoro'), h('div', { class: 'row wrap' }, h('div', { class: 'stat' }, h('b', null, focusN), h('span', null, t('sessions_completed'))), h('div', { class: 'stat' }, h('b', null, minutesToHM(pomos.filter((p) => p.kind === 'focus').reduce((a, p) => a + p.duration, 0) / 60000)), h('span', null, t('total_focus_time'))))));
  root.append(grid);

  function exportCsv() {
    const rows = [['date', 'study_minutes', 'cards_reviewed', 'pomodoros_completed', 'tasks_completed']]; const all = new Set([...Object.keys(byDate), ...Object.keys(rbd)]); pomos.forEach((p) => all.add(ymdOf(p.start)));
    [...all].sort().forEach((d) => rows.push([d, Math.round((byDate[d] || 0) / 60000), rbd[d] || 0, pomos.filter((p) => p.completed && p.kind === 'focus' && ymdOf(p.start) === d).length, tasks.filter((k) => k.completedAt && ymdOf(k.completedAt) === d).length]));
    if (rows.length === 1) return toast(getLang() === 'ar' ? 'ما في بيانات للتصدير بعد — ملف CSV حيكون فاضي، عشان كده ما نزّلنا ملف. اقرأ أو راجع أو شغّل مؤقت التركيز أولًا، وبعدها التصدير حيشتغل.' : 'Nothing to export yet — the CSV would be empty, so no file was downloaded. Read, review, or run the focus timer first, then export will work.', 'err'); download(new Blob(['﻿' + rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }), 'fariss-stats.csv'); toast(t('export_done', { n: rows.length - 1 }), 'ok');
  }
}

};
__d['js/features/backup/backup.js'] = function(exports){'use strict';
Object.defineProperty(exports,'collect',{enumerable:true,get:()=>collect});
Object.defineProperty(exports,'applyExtras',{enumerable:true,get:()=>applyExtras});
Object.defineProperty(exports,'collectExtras',{enumerable:true,get:()=>collectExtras});
Object.defineProperty(exports,'runExport',{enumerable:true,get:()=>runExport});
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
const db = __r('js/database/db.js');
const { h, download, pickFiles, fmtBytes, esc } = __r('js/services/utils.js');
const { t, getLang } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { buildBackup, parseBackup, SCOPES } = __r('js/services/backup-format.js');
const { loadPrefs, getPrefs } = __r('js/services/prefs.js');
const { toast, modal, pageHead, progressBar } = __r('js/components/ui.js');
const { go } = __r('js/router.js');

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');

// ---- side databases (outside the main DB) carried by a FULL backup ----
// Zolai bridge (messages/tasks/proposals), audio-lecture projects + audio
// blobs, video-translator projects/terms, non-secret localStorage. Opening
// with the same upgrade shape as the owning module never creates a broken
// empty DB. Secrets (mailbox token, WhatsApp number, API keys, social
// session/verifier) are never collected; stripSecrets is the second wall.
const SIDE_DBS = [
  { name: 'apex-bridge', stores: { apex_bridge: { keyPath: 'id' } } },
  { name: 'apex-audiolec', stores: { projects: { keyPath: 'id' }, audio: {} } },
  { name: 'apex-videotr', stores: { projects: { keyPath: 'id' }, terms: { keyPath: 'key' } } },
  // v5.305 parity: mind maps were outside the full backup entirely
  { name: 'apex-mindmaps', stores: { maps: { keyPath: 'id' }, meta: { keyPath: 'k' } } },
  { name: 'apex-mind-studio', stores: { maps: { keyPath: 'id' }, blobs: {} } }
];
function sideOpen(def) { return new Promise((res, rej) => { const r = indexedDB.open(def.name, 1);
  r.onupgradeneeded = () => { for (const [s, o] of Object.entries(def.stores)) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, o.keyPath ? { keyPath: o.keyPath } : undefined); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('IndexedDB blocked: ' + def.name)); }); }
const sideReq = (rq) => new Promise((res, rej) => { rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
async function sideAll(def, store) { const d = await sideOpen(def); try { if (!d.objectStoreNames.contains(store)) return { keys: [], values: [] };
  const os = d.transaction(store, 'readonly').objectStore(store);
  const [keys, values] = await Promise.all([sideReq(os.getAllKeys()), sideReq(os.getAll())]); return { keys, values }; } finally { d.close(); } }
const LS_KEEP_RE = /^(apex|al_|fu\.|decisive-|pomo-state)/;
const LS_SECRET_RE = /(key|token|secret|verifier|session|password|muse-config)/i; // v5.414 P0: apex-muse-config(-backup) holds Muse link tokens; never in backups, never restored from them
const lsPrivate = (k, v) => k === 'apex-muse-config' || k === 'apex-muse-config-backup' || /(token|secret|apiKey)[\w-]*\\?"\s*:/i.test(String(v || '')); // v5.414 Claude P0
function collectLocalStorage() { const out = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i);
  if (!k || k.startsWith('apex.lower.privateSheet.') || !LS_KEEP_RE.test(k) || LS_SECRET_RE.test(k)) continue; // v5.220 private sheet metadata never enters backups
  const v = localStorage.getItem(k);
  if (v != null && !lsPrivate(k, v) && v.length <= 2 * 1024 * 1024) out[k] = v; /* value-level guard: token-bearing values never enter backups */ } } catch (e) { /* storage unavailable */ } return out; }
async function collectExtras() {
  const extras = [];
  const zolai = (await sideAll(SIDE_DBS[0], 'apex_bridge')).values.map((r) => { if (r && r.kind === 'meta') { const { mailboxToken, waNumber, ...rest } = r; return rest; } return r; });
  extras.push({ path: 'extras/zolai.json', data: zolai });
  extras.push({ path: 'extras/audiolec-projects.json', data: (await sideAll(SIDE_DBS[1], 'projects')).values });
  const audio = await sideAll(SIDE_DBS[1], 'audio');
  audio.keys.forEach((k, i) => { const b = audio.values[i]; if (b && typeof b.arrayBuffer === 'function') extras.push({ path: 'extras/audiolec-audio/' + encodeURIComponent(String(k)), blob: b }); });
  extras.push({ path: 'extras/videotr-projects.json', data: (await sideAll(SIDE_DBS[2], 'projects')).values });
  extras.push({ path: 'extras/videotr-terms.json', data: (await sideAll(SIDE_DBS[2], 'terms')).values });
  extras.push({ path: 'extras/mindmaps.json', data: (await sideAll(SIDE_DBS[3], 'maps')).values });
  extras.push({ path: 'extras/mindmaps-meta.json', data: (await sideAll(SIDE_DBS[3], 'meta')).values });
  extras.push({ path: 'extras/mind-studio.json', data: (await sideAll(SIDE_DBS[4], 'maps')).values });
  const mindBlobs = await sideAll(SIDE_DBS[4], 'blobs');
  mindBlobs.keys.forEach((k, i) => { const b = mindBlobs.values[i]; if (b && typeof b.arrayBuffer === 'function') extras.push({ path: 'extras/mind-studio-blobs/' + encodeURIComponent(String(k)), blob: b }); });
  extras.push({ path: 'extras/localstorage.json', data: collectLocalStorage() });
  return extras;
}
/* Phase4: notes-scope backup also carries mind maps (they are notes). */
async function collectMindExtras() {
  const extras = [];
  extras.push({ path: 'extras/mindmaps.json', data: (await sideAll(SIDE_DBS[3], 'maps')).values });
  extras.push({ path: 'extras/mindmaps-meta.json', data: (await sideAll(SIDE_DBS[3], 'meta')).values });
  extras.push({ path: 'extras/mind-studio.json', data: (await sideAll(SIDE_DBS[4], 'maps')).values });
  const mindBlobs = await sideAll(SIDE_DBS[4], 'blobs');
  mindBlobs.keys.forEach((k, i) => { const b = mindBlobs.values[i]; if (b && typeof b.arrayBuffer === 'function') extras.push({ path: 'extras/mind-studio-blobs/' + encodeURIComponent(String(k)), blob: b }); });
  return extras;
}
async function applyExtras(p, mode) {
  const ex = p.extras || {}; if (!Object.keys(ex).length && !(p.extraBlobs || []).length) return; // old backup: leave side data untouched, even on replace
  const putAll = async (def, store, records, keyOf) => { const d = await sideOpen(def); try { await new Promise((res, rej) => {
    const tx = d.transaction(store, 'readwrite'); const os = tx.objectStore(store);
    if (mode === 'replace') os.clear();
    for (const r of records || []) { if (!r || typeof r !== 'object') continue; if (keyOf) { const k = keyOf(r); if (k != null) os.put(r, k); } else if (r.id != null || r.key != null) os.put(r); }
    tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('side restore aborted')); }); } finally { d.close(); } };
  if (ex.zolai) await putAll(SIDE_DBS[0], 'apex_bridge', ex.zolai.map((r) => { if (r && r.kind === 'meta') { const { mailboxToken, waNumber, ...rest } = r; return rest; } return r; }));
  if (ex['audiolec-projects']) await putAll(SIDE_DBS[1], 'projects', ex['audiolec-projects']);
  if (ex['videotr-projects']) await putAll(SIDE_DBS[2], 'projects', ex['videotr-projects']);
  if (ex['videotr-terms']) await putAll(SIDE_DBS[2], 'terms', ex['videotr-terms']);
  if (ex.mindmaps) await putAll(SIDE_DBS[3], 'maps', ex.mindmaps);
  if (ex['mindmaps-meta']) await putAll(SIDE_DBS[3], 'meta', ex['mindmaps-meta']);
  if (ex['mind-studio']) await putAll(SIDE_DBS[4], 'maps', ex['mind-studio']);
  const mindBlobRows = (p.extraBlobs || []).filter((b) => b.path.startsWith('extras/mind-studio-blobs/'));
  if (mindBlobRows.length || (mode === 'replace' && ex['mind-studio'])) { const d = await sideOpen(SIDE_DBS[4]); try {
    const have = mode === 'merge' ? new Set((await sideReq(d.transaction('blobs', 'readonly').objectStore('blobs').getAllKeys())).map(String)) : new Set();
    const rows = []; for (const b of mindBlobRows) if (!have.has(b.key)) rows.push([b.key, await p.readExtraBlob(b.path, b.type)]);
    await new Promise((res, rej) => { const tx = d.transaction('blobs', 'readwrite'); const os = tx.objectStore('blobs');
      if (mode === 'replace') os.clear(); rows.forEach(([k, blob]) => os.put(blob, k));
      tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('mind blob restore aborted')); });
  } finally { d.close(); } }
  if ((p.extraBlobs || []).some((b) => b.path.startsWith('extras/audiolec-audio/')) || (mode === 'replace' && ex['audiolec-projects'])) { const d = await sideOpen(SIDE_DBS[1]); try {
    const have = mode === 'merge' ? new Set((await sideReq(d.transaction('audio', 'readonly').objectStore('audio').getAllKeys())).map(String)) : new Set();
    const rows = []; for (const b of p.extraBlobs || []) if (b.path.startsWith('extras/audiolec-audio/') && !have.has(b.key)) rows.push([b.key, await p.readExtraBlob(b.path, b.type)]);
    await new Promise((res, rej) => { const tx = d.transaction('audio', 'readwrite'); const os = tx.objectStore('audio');
      if (mode === 'replace') os.clear(); rows.forEach(([k, blob]) => os.put(blob, k));
      tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('audio restore aborted')); });
  } finally { d.close(); } }
  if (ex.localstorage && typeof ex.localstorage === 'object') { try {
    if (mode === 'replace') { const drop = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && !k.startsWith('apex.lower.privateSheet.') && LS_KEEP_RE.test(k) && !LS_SECRET_RE.test(k) && !lsPrivate(k, localStorage.getItem(k))) drop.push(k); } drop.forEach((k) => localStorage.removeItem(k)); }
    for (const [k, v] of Object.entries(ex.localstorage)) if (!k.startsWith('apex.lower.privateSheet.') && LS_KEEP_RE.test(k) && !LS_SECRET_RE.test(k) && !lsPrivate(k, v) && typeof v === 'string' && v.length <= 2 * 1024 * 1024) localStorage.setItem(k, v);
  } catch (e) { /* storage full/unavailable: main restore already applied */ } }
}

async function collect(scope) {
  const stores = {}; for (const n of SCOPES[scope]) stores[n] = await db.getAll(n);
  // v5.305 parity: notes-only backup now also carries page notes/highlights
  // (annotated documents only) and ink/text sheets (stats ink:/sheets: only).
  // Private-sheet derivatives stay excluded; merge-only restore (partial scope).
  if (scope === 'notes') {
    const NL = window.ApexNotesLinks;
    if (NL && NL.notesBackupFilter) Object.assign(stores, NL.notesBackupFilter(stores));
    else {
      if (stores.documents) stores.documents = stores.documents.filter((d) => d.kind === 'note' || (d.pageNotes && d.pageNotes.length) || (d.highlights && d.highlights.length));
      if (stores.stats) stores.stats = stores.stats.filter((r) => /^(ink|sheets):/.test(String(r?.key || '')) && !String(r?.key || '').includes('lower-private-sheet-v1'));
    }
  }
  // v5.220 red-team: private-sheet viewer derivatives (OCR/ink/sheets/rot
  // keyed by the private doc id in stats) never enter backups.
  if (stores.stats) stores.stats = stores.stats.filter((r) => !String(r?.key || r?.id || '').includes('lower-private-sheet-v1'));
  let blobs = []; let extras = [];
  if (scope === 'all') { const keep = new Set();
    // every *BlobId reference in every store, plus unfinished-recording chunks
    // (rc_<recId>_c<i>) which have no blobId until the recording is finalized
    for (const rows of Object.values(stores)) for (const r of rows || []) { if (!r || typeof r !== 'object') continue;
      for (const [k, v] of Object.entries(r)) if (/blobId$/i.test(k) && typeof v === 'string' && v) keep.add(v); } // v5.203: was /BlobId$/ — lowercase blobId (documents/recordings) never matched, their blobs vanished from full backups (closing brace must stay before this comment or the whole bundle fails to parse)
    const recIds = (stores.recordings || []).map((r) => r.id);
    blobs = (await db.getAll('blobs')).filter((b) => !b.private && (keep.has(b.id) || recIds.some((id) => String(b.id).startsWith('rc_' + id + '_c')))).map((b) => ({ id: b.id, blob: b.blob }));
    // v5.203 race: startup recovery can finalize a recording between the
    // stores snapshot and the blobs read (chunks deleted, new blobId not in
    // keep) — its audio vanished from the backup (flaky round-trip test).
    // Re-read recordings; if any changed, refresh the snapshot + merge blobs.
    try { const fresh = await db.getAll('recordings');
      const sig = (rows) => (rows || []).map((r) => r.id + ':' + (r.blobId || '') + ':' + (r.status || '')).sort().join('|');
      if (sig(fresh) !== sig(stores.recordings)) {
        const have = new Set(blobs.map((b) => b.id));
        const want = []; fresh.forEach((r) => { if (r && r.blobId && !have.has(r.blobId)) want.push(r.blobId); });
        for (const id of want) { // direct fetch + retry: a failed full re-read must not lose the audio silently
          for (let attempt = 0; attempt < 3; attempt++) {
            try { const row = await db.get('blobs', id); if (row && row.blob) { blobs.push({ id: row.id, blob: row.blob }); break; } } catch (e) { /* retry */ }
            await new Promise((r) => setTimeout(r, 120));
          }
        }
        const fIds = fresh.map((r) => r.id);
        try { (await db.getAll('blobs')).forEach((b) => { if (!blobs.some((x) => x.id === b.id) && fIds.some((id) => String(b.id).startsWith('rc_' + id + '_c'))) blobs.push({ id: b.id, blob: b.blob }); }); } catch (e) { /* chunks best-effort */ }
        stores.recordings = fresh; }
    } catch (e) { /* snapshot already collected; merge is best-effort */ }
    extras = await collectExtras(); }
  if (scope === 'notes') { try { extras = await collectMindExtras(); } catch (e) { extras = []; } }
  return { stores, blobs, extras };
}

async function runExport(scope, filenamePrefix = 'apex-27') {
  const bar = progressBar(0); const m = modal({ title: t('backup_progress'), body: h('div', null, h('p', { class: 'muted' }, t('please_wait')), bar), actions: [] });
  try { const { bytes, manifest } = await buildBackup(await collect(scope), { scope, onProgress: (p) => { bar.firstChild.style.width = `${Math.round(p * 100)}%`; } });
    download(new Blob([bytes], { type: 'application/zip' }), `${filenamePrefix}-${scope}-${stamp()}.fubackup`); return { bytes: bytes.length, manifest }; } finally { m.close(); }
}

async function render(root) {
  const body = h('div');
  const card = (ic, title, desc, scope) => h('div', { class: 'card' }, h('div', { class: 'card-title', html: icon(ic) + `<h3>${esc(title)}</h3>` }), h('p', { class: 'muted mb' }, desc), h('button', { class: 'btn secondary', onclick: async (ev) => { const b = ev.currentTarget; if (b.disabled) return; b.disabled = true; b.classList.add('is-loading'); try { const r = await runExport(scope); toast(t('backup_saved', { s: fmtBytes(r.bytes) }), 'ok'); } catch (e) { console.error(e); toast(e.message, 'err'); } finally { b.disabled = false; b.classList.remove('is-loading'); } }, html: icon('download') + `<span>${t('export')}</span>` }));
  root.append(pageHead(t('nav_backup'), t('backup_sub')), h('div', { class: 'banner warn mb' }, t('backup_warning')), h('div', { class: 'banner mb' }, getLang() === 'ar' ? 'ملاحظة أمان: مفاتيح API لا تُضمَّن أبداً في النسخ الاحتياطية أو الصادرات، وتُحذف أي قيم سرية تلقائياً قبل التصدير.' : 'Security note: API keys are never included in backups or exports; secret-shaped values are stripped automatically before export.'),
    h('div', { class: 'grid cols-2' }, card('backup', t('bk_all'), t('bk_all_desc'), 'all'), card('note', t('bk_notes'), t('bk_notes_desc'), 'notes'), card('stats', t('bk_stats'), t('bk_stats_desc'), 'stats'), card('settings', t('bk_settings'), t('bk_settings_desc'), 'settings')),
    h('div', { class: 'card mt', id: 'open-export-card' }, h('div', { class: 'card-title', html: icon('download') + `<h3>${getLang() === 'ar' ? 'تصدير/استيراد مفتوح JSON' : 'Open JSON export/import'}</h3>` }),
      h('p', { class: 'muted mb' }, getLang() === 'ar' ? 'يحفظ الإحالات وروابط المصدر ببطاقة/سؤال/تشريح، ويستبعد المفاتيح والإعدادات والملفات الثنائية. المعاينة والموافقة قبل التنزيل أو الاستيراد، والتطبيق ذري مع تراجع.' : 'Preserves citations and source links to cards/questions/anatomy, excludes keys, settings and binaries. Preview and approval before download/import; atomic apply with rollback.'),
      h('div', { class: 'row wrap gap-s' },
        h('button', { class: 'btn secondary', type: 'button', onclick: openExportFlow }, getLang() === 'ar' ? 'معاينة وتصدير JSON' : 'Preview and export JSON'),
        h('button', { class: 'btn secondary', type: 'button', onclick: openImportFlow }, getLang() === 'ar' ? 'معاينة واستيراد JSON' : 'Preview and import JSON'),
        h('button', { class: 'btn danger', type: 'button', onclick: openImportUndo }, getLang() === 'ar' ? 'تراجع عن آخر استيراد مفتوح' : 'Undo last open import'))),
    (() => { const host = h('div', { id: 'decisive-trust' }); if (window.ApexDecisive) window.ApexDecisive.mount('trust', host); return host; })(),
    h('div', { class: 'card mt' }, h('div', { class: 'card-title', html: icon('upload') + `<h3>${t('restore')}</h3>` }), h('p', { class: 'muted mb' }, t('restore_desc')), h('button', { class: 'btn secondary', onclick: restoreFlow, html: icon('upload') + `<span>${t('choose_backup')}</span>` })), body);

  const openStores = async () => {
    const names = window.ApexStudio?.OPEN_EXPORT_STORES || [];
    const stores = {};
    for (const name of names) stores[name] = await db.getAll(name).catch(() => []);
    stores.recordings = await db.getAll('recordings').catch(() => []); // binary-manifest refs only; excluded from open stores
    return stores;
  };
  async function openExportFlow() {
    if (!window.ApexStudio?.buildOpenExport) { toast(getLang() === 'ar' ? 'محرك التصدير المفتوح غير جاهز.' : 'Open export engine is not ready.', 'err'); return; }
    const pkg = window.ApexStudio.buildOpenExport({ stores: await openStores(), appVersion: (window.ApexDecisive && window.ApexDecisive.VERSION) || 'unknown' });
    if (!pkg.valid) { toast(pkg.errors.map((e) => e.message).join(' · '), 'err'); return; }
    modal({ title: getLang() === 'ar' ? 'معاينة التصدير المفتوح' : 'Open export preview',
      body: h('div', null,
        h('p', { class: 'mb' }, `${pkg.manifest.totalRecords} ${getLang() === 'ar' ? 'سجل' : 'records'} · ${pkg.manifest.linkCount} ${getLang() === 'ar' ? 'رابط' : 'links'} · ${pkg.manifest.citationCount} ${getLang() === 'ar' ? 'إحالة' : 'citations'} · ${fmtBytes(pkg.manifest.bytes)}`),
        h('p', { class: 'small muted mb', dir: 'auto' }, pkg.manifest.fingerprint),
        h('p', { class: 'small muted mb' }, getLang() === 'ar' ? 'المفاتيح والإعدادات والملفات الثنائية مستبعدة. لا تنزيل قبل موافقتك.' : 'Keys, settings and binaries are excluded. No download before your approval.'),
        pkg.binaries?.length ? h('div', { class: 'banner warn mb' }, getLang() === 'ar' ? `تنبيه مرفقات مفقودة: ${pkg.binaries.length} ملف ثنائي مذكور في manifest وغير مضمّن؛ الاستيراد سيعيد البيانات والإحالات فقط، والثنائيات تحتاج .fubackup كاملة.` : `Missing attachments: ${pkg.binaries.length} binary file(s) in manifest, not included; import restores metadata/citations only.`) : null,
        pkg.warnings.map((w) => h('div', { class: 'banner warn mb' }, w))),
      actions: [{ label: t('cancel'), kind: 'ghost' }, { label: getLang() === 'ar' ? 'موافقة وتنزيل JSON' : 'Approve and download JSON', kind: 'primary', onClick: async () => {
        if (window.ApexZolaiGate) window.ApexZolaiGate.requireApproval('export open JSON', { approved: true, sensitive: true });
        download(new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' }), `apex-open-export-${stamp()}.json`);
        toast(getLang() === 'ar' ? 'نُزّل التصدير المفتوح بعد موافقتك.' : 'Open export downloaded after your approval.', 'ok');
      } }] });
  }
  async function openImportFlow() {
    if (!window.ApexStudio?.planOpenImport) { toast(getLang() === 'ar' ? 'محرك الاستيراد المفتوح غير جاهز.' : 'Open import engine is not ready.', 'err'); return; }
    const [file] = await pickFiles({ accept: '.json,application/json' }); if (!file) return;
    if (file.size > window.ApexStudio.OPEN_EXPORT_LIMITS.maxBytes) { toast(getLang() === 'ar' ? 'ملف الاستيراد أكبر من الحد الآمن.' : 'Import file exceeds the safe size cap.', 'err'); return; }
    let pkg;
    try { pkg = JSON.parse(await file.text()); } catch (e) { toast(getLang() === 'ar' ? 'JSON غير صالح؛ لم يتغير شيء.' : 'Invalid JSON; nothing changed.', 'err'); return; }
    const existing = await openStores();
    const plan = window.ApexStudio.planOpenImport(pkg, existing);
    const pv = plan.preview;
    if (!plan.valid) { toast(pv.errors.map((e) => e.message).slice(0, 3).join(' · '), 'err'); return; }
    modal({ title: getLang() === 'ar' ? 'معاينة الاستيراد المفتوح' : 'Open import preview',
      body: h('div', null,
        h('p', { class: 'mb' }, `${pv.totalRecords} ${getLang() === 'ar' ? 'سجل' : 'records'} · ${pv.newRecords} ${getLang() === 'ar' ? 'جديد' : 'new'} · ${pv.updates} ${getLang() === 'ar' ? 'تحديث' : 'updates'} · ${pv.unchanged} ${getLang() === 'ar' ? 'دون تغيير' : 'unchanged'}`),
        h('p', { class: 'small muted mb' }, `${pv.linkCount} ${getLang() === 'ar' ? 'رابط' : 'links'} · ${pv.citationCount} ${getLang() === 'ar' ? 'إحالة' : 'citations'} · ${pv.fingerprint}`),
        h('p', { class: 'small muted mb' }, pv.idempotentNoop
          ? (getLang() === 'ar' ? 'هذا الاستيراد مطبق مسبقًا؛ إعادة تطبيقه لن تغيّر شيئًا.' : 'This import is already applied; reapplying changes nothing.')
          : (getLang() === 'ar' ? 'التطبيق ذري بعد موافقتك، وتُحفظ لقطة تراجع محلية قبل التغيير.' : 'Apply is atomic after your approval, with a local rollback snapshot saved first.')),
        pv.missingBinaryCount ? h('div', { class: 'banner warn mb' }, getLang() === 'ar' ? `تحذير: ${pv.missingBinaryCount} مرفق ثنائي مفقود من JSON (manifest فقط)؛ لن يُستورد الملف نفسه.` : `Warning: ${pv.missingBinaryCount} binary attachment(s) missing from JSON (manifest only).`) : null,
        pv.warnings.map((w) => h('div', { class: 'banner warn mb' }, w))),
      actions: [{ label: t('cancel'), kind: 'ghost' }, { label: getLang() === 'ar' ? 'موافقة وتطبيق ذري' : 'Approve and apply atomically', kind: 'primary', onClick: async (btn) => {
        btn.disabled = true;
        try {
          if (window.ApexZolaiGate) window.ApexZolaiGate.requireApproval('import open JSON', { approved: true, sensitive: true });
          if (!plan.entries.length) { toast(getLang() === 'ar' ? 'لا تغييرات؛ الاستيراد idempotent.' : 'No changes; import is idempotent.', 'ok'); return; }
          const rollbackKey = 'open-import-rollback:' + plan.fingerprint;
          const snapshot = { key: rollbackKey, value: { fingerprint: plan.fingerprint, createdAt: Date.now(), rollbackEntries: plan.rollbackEntries }, updated: Date.now() };
          await db.writeManyAtomic([...plan.entries, { store: 'stats', record: snapshot }]);
          toast(getLang() === 'ar' ? 'طُبّق الاستيراد ذريًا؛ التراجع متاح من هذه الصفحة.' : 'Import applied atomically; rollback is available on this page.', 'ok');
        } catch (e) { toast(e.message, 'err'); btn.disabled = false; return false; }
      } }] });
  }
  async function openImportUndo() {
    const rows = (await db.getAll('stats')).filter((r) => String(r.key).startsWith('open-import-rollback:'))
      .sort((a, b) => (b.updated || 0) - (a.updated || 0));
    const row = rows[0];
    if (!row) { toast(getLang() === 'ar' ? 'لا توجد لقطة تراجع لاستيراد مفتوح.' : 'No open-import rollback snapshot exists.', 'err'); return; }
    modal({ title: getLang() === 'ar' ? 'التراجع عن آخر استيراد مفتوح؟' : 'Undo last open import?',
      body: h('p', { class: 'small muted', dir: 'auto' }, row.value?.fingerprint || row.key),
      actions: [{ label: t('cancel'), kind: 'ghost' }, { label: getLang() === 'ar' ? 'موافقة وتراجع ذري' : 'Approve atomic rollback', kind: 'danger', onClick: async () => {
        if (window.ApexZolaiGate) window.ApexZolaiGate.requireApproval('rollback open import', { approved: true, sensitive: true });
        await db.writeManyAtomic([...(row.value.rollbackEntries || []), { store: 'stats', deleteKey: row.key }]);
        toast(getLang() === 'ar' ? 'تم التراجع ذريًا.' : 'Rollback applied atomically.', 'ok');
      } }] });
  }

  async function restoreFlow() {
    const [file] = await pickFiles({ accept: '.fubackup,.zip,application/zip' }); if (!file) return;
    const bar = progressBar(0); const m = modal({ title: t('validating'), body: h('div', null, h('p', null, file.name), bar), actions: [] }); let parsed;
    try { parsed = await parseBackup(await file.arrayBuffer(), { onProgress: (p) => { bar.firstChild.style.width = `${Math.round(p * 100)}%`; } }); m.close(); }
    catch (e) { m.close(); modal({ title: t('restore_failed'), body: h('div', { class: 'banner err' }, e.message, h('p', { class: 'mt-s' }, t('nothing_changed'))), actions: [{ label: t('close') }] }); return; }
    const mf = parsed.manifest; const counts = Object.entries(mf.counts).filter(([k, n]) => n && parsed.stores[k]).map(([k, n]) => `${t('store_' + k)}: ${n}`); // v5.257: hide removed-feature stores
    const partial = mf.scope !== 'all'; let mode = 'merge';
    const modeBox = h('div', null, h('label', { class: 'row field' }, h('input', { type: 'radio', name: 'rm', checked: true, onchange: () => { mode = 'merge'; } }), h('span', null, h('b', null, t('mode_merge')), h('div', { class: 'small muted' }, t('mode_merge_desc')))),
      partial ? h('p', { class: 'small muted' }, t('partial_merge_only')) : h('label', { class: 'row field' }, h('input', { type: 'radio', name: 'rm', onchange: () => { mode = 'replace'; } }), h('span', null, h('b', null, t('mode_replace')), h('div', { class: 'small muted' }, t('mode_replace_desc')))));
    modal({ title: t('restore_confirm_title'), body: h('div', null, h('p', { class: 'mb' }, t('backup_from', { d: new Date(mf.createdAt).toLocaleString(getLang() === 'ar' ? 'ar-u-nu-latn' : 'en-US'), v: mf.appVersion })), h('p', { class: 'small muted mb' }, counts.join(' · ')), parsed.warnings.map((w) => h('div', { class: 'banner warn mb' }, w)), modeBox),
      actions: [{ label: t('cancel'), kind: 'ghost' }, { label: t('restore'), onClick: () => apply(parsed, mode) }] });
  }

  async function apply(p, mode) {
    const bar = progressBar(0); const m = modal({ title: t('restoring'), body: h('div', null, h('p', { class: 'muted' }, t('please_wait')), bar), actions: [] }); const setP = (x) => { bar.firstChild.style.width = `${Math.round(x * 100)}%`; };
    try {
      if (mode === 'replace') { const safety = await buildBackup(await collect('all'), { scope: 'all' }); download(new Blob([safety.bytes], { type: 'application/zip' }), `fariss-uni-before-restore-${stamp()}.fubackup`); }
      const names = Object.keys(p.stores);
      // v5.150: read every blob first, then apply stores+blobs in ONE IndexedDB
      // transaction. A failure mid-restore can no longer leave half-replaced data.
      const entries = [];
      if (mode === 'replace') { names.forEach((n) => entries.push({ store: n, clearStore: true })); entries.push({ store: 'blobs', clearStore: true }); if (!names.includes('search_index')) entries.push({ store: 'search_index', clearStore: true });
        // v5.220: private sheet blob survives replace-restore (its metadata does)
        try { const pm = JSON.parse(localStorage.getItem('apex.lower.privateSheet.v1') || 'null');
          if (pm?.blobId) { const rec = await db.get('blobs', pm.blobId); if (rec) entries.push({ store: 'blobs', record: rec }); } } catch (e) {} }
      for (const id of p.blobIds) { const exists = mode === 'merge' ? await db.get('blobs', id.id) : null; if (!exists) { const blob = await p.readBlob(id.id, id.type); entries.push({ store: 'blobs', record: { id: id.id, blob, size: blob.size, type: blob.type } }); } }
      names.forEach((n, i) => { (p.stores[n] || []).forEach((record) => entries.push({ store: n, record })); setP((i + 1) / names.length * 0.9); });
      await db.writeManyAtomic(entries); setP(0.95);
      try { await applyExtras(p, mode); } catch (e) { console.error(e); toast(getLang() === 'ar' ? 'استُعيدت البيانات الرئيسية، لكن تعذّرت استعادة بيانات زولاي/الصوت/الفيديو الجانبية: ' + e.message : 'Main data restored, but Zolai/audio/video side data failed: ' + e.message, 'err'); }
      setP(1);
      await loadPrefs(); m.close(); toast(t('restore_done'), 'ok'); setTimeout(() => location.reload(), 600);
    } catch (e) { m.close(); console.error(e); modal({ title: t('restore_failed'), body: h('div', { class: 'banner err' }, e.message, h('p', { class: 'mt-s' }, t('restore_partial_hint'))), actions: [{ label: t('close') }] }); }
  }
}

};
__d['js/services/backup-format.js'] = function(exports){'use strict';
Object.defineProperty(exports,'FORMAT',{enumerable:true,get:()=>FORMAT});
Object.defineProperty(exports,'VERSION',{enumerable:true,get:()=>VERSION});
Object.defineProperty(exports,'APP_VERSION',{enumerable:true,get:()=>APP_VERSION});
Object.defineProperty(exports,'SCOPES',{enumerable:true,get:()=>SCOPES});
Object.defineProperty(exports,'sha256',{enumerable:true,get:()=>sha256});
Object.defineProperty(exports,'buildBackup',{enumerable:true,get:()=>buildBackup});
Object.defineProperty(exports,'parseBackup',{enumerable:true,get:()=>parseBackup});
Object.defineProperty(exports,'stripSecrets',{enumerable:true,get:()=>stripSecrets});
// APEX 27 backup format v1 (documented in README "Backup format").
// A .fubackup file is a ZIP:  manifest.json | data/<store>.json | blobs/<id>
// manifest = { format:'fariss-backup', version:1, app, appVersion, createdAt, scope, dbVersion,
//              counts:{store:n}, files:{ 'data/x.json': {sha256,size}, 'blobs/id': {sha256,size,type} } }
// Restore validates the whole file (structure + checksums + record shapes) BEFORE touching any data.
const { validateRecord, DB_VERSION, STORES } = __r('js/database/schema.js');

const FORMAT = 'fariss-backup'; const VERSION = 1; const APP_VERSION = '10';
const SCOPES = {
  all: ['subjects', 'semesters', 'folders', 'documents', 'tasks', 'sessions', 'pomodoros', 'decks', 'cards', 'reviews', 'exams', 'questions', 'attempts', 'notes', 'lectures', 'recordings', 'topics', 'evidence', 'search_index', 'prefs', 'stats'],
  notes: ['notes', 'documents', 'stats'],
  stats: ['sessions', 'pomodoros', 'reviews', 'attempts', 'tasks'],
  settings: ['prefs']
};
const JSZ = () => { if (!globalThis.JSZip) throw new Error('JSZip is not loaded'); return globalThis.JSZip; };
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (u8) => hex(await crypto.subtle.digest('SHA-256', u8));
const enc = new TextEncoder(); const dec = new TextDecoder();

const SECRET_KEY_RE = /(api[_-]?key|access[_-]?token|refresh[_-]?token|auth[_-]?token|secret|password|passwd|fariss_ai_key|fariss_img_key|gemini[_-]?key|private[_-]?key|token$|apiKey$|accessKey$|verifier|waNumber|social_session|code_verifier|mailboxToken)/i;
const SECRET_VAL_RE = /AIza[0-9A-Za-z_-]{20,}|AQ\.[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|hf_[A-Za-z0-9]{20,}|sb_secret_[A-Za-z0-9_-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g;
function stripSecrets(value) {
  if (typeof value === 'string') return value.replace(SECRET_VAL_RE, '[redacted]');
  if (Array.isArray(value)) return value.map(stripSecrets);
  if (value && typeof value === 'object') { const out = {}; for (const [k, v] of Object.entries(value)) { if (SECRET_KEY_RE.test(k) || k === '__proto__' || k === 'constructor' || k === 'prototype') continue; out[k] = stripSecrets(v); } return out; }
  return value;
}
// src: { stores:{name:[rec]}, blobs:[{id, blob}], extras:[{path, data}|{path, blob}] }
// extras (scope 'all' only): side databases that live outside the main DB —
// Zolai bridge messages/tasks, audio-lecture projects+audio, video-translator
// projects/terms, and non-secret localStorage. Paths are allowlisted below;
// secrets are stripped from every JSON payload exactly like main stores.
const EXTRA_PATH_RE = /^extras\/(zolai|audiolec-projects|videotr-projects|videotr-terms|mindmaps|mindmaps-meta|mind-studio|localstorage)\.json$|^extras\/(audiolec-audio|mind-studio-blobs)\/[A-Za-z0-9._~%-]+$/;
async function buildBackup(src, { scope = 'all', onProgress = () => {} } = {}) {
  const zip = new (JSZ())(); const files = {}; const counts = {}; const names = Object.keys(src.stores); let i = 0; const extras = (scope === 'all' || scope === 'notes') ? (src.extras || []) : []; const total = names.length + (src.blobs?.length || 0) + extras.length || 1;
  for (const n of names) { const u8 = enc.encode(JSON.stringify(stripSecrets(src.stores[n]))); zip.file(`data/${n}.json`, u8); files[`data/${n}.json`] = { sha256: await sha256(u8), size: u8.length }; counts[n] = src.stores[n].length; onProgress(++i / total * 0.9); }
  for (const b of src.blobs || []) { const u8 = new Uint8Array(await b.blob.arrayBuffer()); zip.file(`blobs/${b.id}`, u8, { compression: 'STORE' }); files[`blobs/${b.id}`] = { sha256: await sha256(u8), size: u8.length, type: b.blob.type || '' }; onProgress(++i / total * 0.9); }
  counts.blobs = src.blobs?.length || 0;
  counts.extras = 0;
  for (const x of extras) { if (!EXTRA_PATH_RE.test(x.path)) throw new Error('Refusing to back up unknown extra path: ' + x.path);
    if (x.blob) { const u8 = new Uint8Array(await x.blob.arrayBuffer()); zip.file(x.path, u8, { compression: 'STORE' }); files[x.path] = { sha256: await sha256(u8), size: u8.length, type: x.blob.type || '' }; }
    else { const u8 = enc.encode(JSON.stringify(stripSecrets(x.data))); zip.file(x.path, u8); files[x.path] = { sha256: await sha256(u8), size: u8.length }; if (Array.isArray(x.data)) counts.extras += x.data.length; else if (x.data && typeof x.data === 'object') counts.extras += Object.keys(x.data).length; }
    onProgress(++i / total * 0.9); }
  const manifest = { format: FORMAT, version: VERSION, app: 'APEX 27', appVersion: APP_VERSION, createdAt: new Date().toISOString(), scope, dbVersion: DB_VERSION, counts, files };
  zip.file('manifest.json', JSON.stringify(manifest, null, 1));
  const out = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 3 } }, (m) => onProgress(0.9 + 0.1 * m.percent / 100));
  return { bytes: out, manifest };
}

// Throws Error with a user-presentable message if the file is not a usable backup.
async function parseBackup(buffer, { onProgress = () => {} } = {}) {
  let zip; try { zip = await JSZ().loadAsync(buffer); } catch { throw new Error('The file is not a valid backup (cannot be opened).'); }
  const mf = zip.file('manifest.json'); if (!mf) throw new Error('The file is not an APEX 27 backup (manifest missing).');
  let manifest; try { manifest = JSON.parse(await mf.async('string')); } catch { throw new Error('Backup manifest is corrupted.'); }
  if (manifest.format !== FORMAT) throw new Error('The file is not an APEX 27 backup.');
  if (!(manifest.version >= 1)) throw new Error('Backup has no valid version.');
  if (manifest.version > VERSION) throw new Error(`Backup version ${manifest.version} is newer than this app supports (${VERSION}). Update the app first.`);
  if (manifest.dbVersion > DB_VERSION) throw new Error('Backup was made by a newer database version. Update the app first.');
  if (!manifest.files || typeof manifest.files !== 'object') throw new Error('Backup manifest is incomplete.');
  const entries = Object.entries(manifest.files); const stores = {}; const extras = {}; const extraBlobs = []; let i = 0; const problems = [];
  // v5.150: reject incomplete/oversized backups before any write (zip-bomb guard).
  const totalDeclared = entries.reduce((a, [, m]) => a + (Number(m && m.size) || 0), 0);
  if (entries.length > 5000 || totalDeclared > 512 * 1024 * 1024) throw new Error('Backup is too large to restore safely. Nothing was changed.');
  // v5.305: old notes-scope backups contain only notes; documents/stats optional there
  const expectedStores = manifest.scope === 'notes' ? ['notes'] : (SCOPES[manifest.scope] || []);
  for (const n of expectedStores) if (!manifest.files[`data/${n}.json`]) problems.push(`missing store ${n} for scope ${manifest.scope}`);
  for (const [path, meta] of entries) {
    const f = zip.file(path); if (!f) { problems.push(`missing file ${path}`); continue; }
    const u8 = await f.async('uint8array');
    if (u8.length !== meta.size || (await sha256(u8)) !== meta.sha256) { problems.push(`checksum mismatch in ${path}`); continue; }
    if (path.startsWith('data/')) {
      const name = path.slice(5, -5); if (!STORES[name]) continue; // v5.257: skip stores of removed features (e.g. whiteboard) in old backups
      try { const arr = JSON.parse(dec.decode(u8)); if (!Array.isArray(arr)) throw 0; stores[name] = stripSecrets(arr); } catch { problems.push(`unreadable data ${path}`); continue; }
      for (const r of stores[name]) { const err = validateRecord(name, r); if (err) { problems.push(err); break; } }
    } else if (path.startsWith('extras/')) {
      if (!EXTRA_PATH_RE.test(path)) { problems.push(`unknown extra ${path}`); continue; }
      if (path.endsWith('.json')) { try { extras[path.slice(7, -5)] = stripSecrets(JSON.parse(dec.decode(u8))); } catch { problems.push(`unreadable extra ${path}`); continue; } }
      else extraBlobs.push({ path, key: decodeURIComponent(path.slice(path.lastIndexOf('/') + 1)), type: meta.type || '' });
    }
    onProgress(++i / entries.length);
  }
  for (const [n, arr] of Object.entries(stores)) if (manifest.counts && manifest.counts[n] != null && manifest.counts[n] !== arr.length) problems.push(`count mismatch in ${n}`);
  if (problems.length) throw new Error('Backup is corrupted: ' + problems.slice(0, 3).join('; ') + (problems.length > 3 ? ` (+${problems.length - 3} more)` : '') + '. Nothing was changed.');
  const blobIds = entries.filter(([p]) => p.startsWith('blobs/')).map(([p, m]) => ({ id: p.slice(6), type: m.type || '' }));
  // referential sanity: documents' blobs must exist when the backup claims to include blobs
  const warn = []; if (stores.documents && manifest.scope === 'all') { const have = new Set(blobIds.map((b) => b.id)); const miss = stores.documents.filter((d) => d.blobId && !have.has(d.blobId)).length; if (miss) warn.push(`${miss} document file(s) are not included in this backup`); }
  return { manifest, stores, blobIds, extras, extraBlobs, warnings: warn, readBlob: async (id, type) => new Blob([await zip.file(`blobs/${id}`).async('uint8array')], { type }), readExtraBlob: async (path, type) => new Blob([await zip.file(path).async('uint8array')], { type }) };
}

};
__d['js/services/deck-io.js'] = function(exports){'use strict';
Object.defineProperty(exports,'DECK_FORMAT',{enumerable:true,get:()=>DECK_FORMAT});
Object.defineProperty(exports,'DECK_VERSION',{enumerable:true,get:()=>DECK_VERSION});
Object.defineProperty(exports,'exportDeckJson',{enumerable:true,get:()=>exportDeckJson});
Object.defineProperty(exports,'validateDeckJson',{enumerable:true,get:()=>validateDeckJson});
Object.defineProperty(exports,'remapDeckJson',{enumerable:true,get:()=>remapDeckJson});
Object.defineProperty(exports,'cardsToTsv',{enumerable:true,get:()=>cardsToTsv});
Object.defineProperty(exports,'parseTsv',{enumerable:true,get:()=>parseTsv});
Object.defineProperty(exports,'isClozeText',{enumerable:true,get:()=>isClozeText});
// APEX 27 deck JSON + Anki-compatible plain-text (TSV) import/export. Pure functions.
const DECK_FORMAT = 'fariss-deck'; const DECK_VERSION = 1;
const rid = (p) => `${p}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;

function exportDeckJson({ decks, cards, reviews = [] }) {
  return { format: DECK_FORMAT, version: DECK_VERSION, exportedAt: new Date().toISOString(), decks, cards, reviews };
}

function validateDeckJson(o) {
  if (!o || typeof o !== 'object') return 'Not a JSON object';
  if (o.format !== DECK_FORMAT) return 'Not a APEX 27 deck file';
  if (o.version > DECK_VERSION) return `File version ${o.version} is newer than this app supports (${DECK_VERSION})`;
  if (!Array.isArray(o.decks) || !Array.isArray(o.cards)) return 'Missing decks or cards';
  const ids = new Set(o.decks.map((d) => d.id));
  for (const d of o.decks) if (!d.id || typeof d.name !== 'string') return 'A deck is missing id or name';
  for (const c of o.cards) { if (!c.id || !c.deckId || !c.type) return 'A card is missing id, deckId or type'; if (!ids.has(c.deckId)) return `Card ${c.id} references an unknown deck`; }
  return null;
}

// Re-key ids so imports never overwrite existing data; skips cards whose guid already exists.
function remapDeckJson(o, existingGuids = new Set()) {
  const dmap = new Map(o.decks.map((d) => [d.id, rid('deck')])); const cmap = new Map(); const nmap = new Map(); let skipped = 0;
  const decks = o.decks.map((d) => ({ ...d, id: dmap.get(d.id), parentId: d.parentId ? dmap.get(d.parentId) || null : null, updated: Date.now() }));
  const cards = [];
  for (const c of o.cards) {
    if (c.guid && existingGuids.has(c.guid + '|' + c.ord)) { skipped++; continue; }
    const nid = c.noteId ? (nmap.get(c.noteId) || (nmap.set(c.noteId, rid('note')), nmap.get(c.noteId))) : rid('note');
    const id = rid('card'); cmap.set(c.id, id); cards.push({ ...c, id, deckId: dmap.get(c.deckId), noteId: nid, updated: Date.now() });
  }
  const reviews = (o.reviews || []).filter((r) => cmap.has(r.cardId)).map((r) => ({ ...r, id: rid('rev'), cardId: cmap.get(r.cardId) }));
  return { decks, cards, reviews, skipped };
}

// ---- Anki "Notes in Plain Text": tab separated, columns: front, back, tags ----
const flat = (s) => String(s ?? '').replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
function cardsToTsv(cards) {
  const seen = new Set(); const lines = ['#separator:tab', '#html:true', '#tags column:3'];
  for (const c of cards) {
    const k = c.noteId || c.id; if (seen.has(k)) continue; seen.add(k); const f = c.fields || {};
    const front = c.type === 'cloze' ? (f.cloze || f.front || '') : f.front; const back = c.type === 'cloze' ? (f.extra || '') : [f.back, f.extra].filter(Boolean).join('<br><br>');
    lines.push([flat(front), flat(back), (c.tags || []).join(' ')].join('\t'));
  }
  return lines.join('\n') + '\n';
}

function parseTsv(text) {
  let sep = '\t'; const rows = [];
  for (const raw of String(text).replace(/^﻿/, '').split(/\r?\n/)) {
    const line = raw.trimEnd(); if (!line) continue;
    if (line.startsWith('#')) { const m = /^#separator:(.*)$/.exec(line); if (m) sep = { tab: '\t', comma: ',', semicolon: ';', pipe: '|', space: ' ' }[m[1].toLowerCase()] || m[1]; continue; }
    if (!raw.includes(sep) && sep === '\t') { if (raw.includes(';')) sep = ';'; else if (raw.includes(',')) sep = ','; }
    const parts = line.split(sep); if (parts.length < 2) continue;
    rows.push({ front: parts[0].trim(), back: parts[1].trim(), tags: (parts[2] || '').split(/\s+/).filter(Boolean) });
  }
  return rows;
}
const isClozeText = (s) => /\{\{c\d+::/.test(s);

};
__d['js/services/apkg.js'] = function(exports){'use strict';
Object.defineProperty(exports,'importApkg',{enumerable:true,get:()=>importApkg});
Object.defineProperty(exports,'exportApkg',{enumerable:true,get:()=>exportApkg});
// Anki .apkg import/export (legacy collection.anki2 / collection.anki21 formats, schema 11).
// Supported: Basic, Basic(+reversed), Cloze note types, tags, decks/subdecks, images (embedded as data URIs),
// scheduling (type/queue/due/ivl/factor/reps/lapses) and review history. Unsupported: collection.anki21b (zstd/protobuf,
// Anki >= 2.1.50 "new" export), audio/video, custom CSS/templates, LaTeX, image occlusion — reported as warnings.
const { SqliteReader, SqliteBuilder } = __r('js/services/sqlite-lite.js');
const { dayStartAfter } = __r('js/services/srs.js');

const JSZ = () => { const z = globalThis.JSZip; if (!z) throw new Error('JSZip is not loaded'); return z; };
const SEP = '\x1f';
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp' };
const extOf = (n) => (n.split('.').pop() || '').toLowerCase();
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const rid = (p) => `${p}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
const MAX_IMG = 3 * 1024 * 1024;

async function sha1int(s) {
  try { const d = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)); return parseInt([...new Uint8Array(d)].slice(0, 4).map((x) => x.toString(16).padStart(2, '0')).join(''), 16); } catch { return 0; }
}
const stripHtmlText = (s) => String(s).replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ');

// ---------------- IMPORT ----------------
async function importApkg(buffer, { onProgress = () => {} } = {}) {
  const warnings = []; const JSZip = JSZ();
  let zip; try { zip = await JSZip.loadAsync(buffer); } catch { throw new Error('Not a valid .apkg file (cannot open as ZIP)'); }
  const names = Object.keys(zip.files);
  // v5.162 safe import: zip-bomb / resource caps before decompressing media.
  if (names.length > 20000) throw new Error('Package rejected: too many entries (' + names.length + ')');
  let totalUncompressed = 0;
  for (const n of names) { const u = zip.files[n] && zip.files[n]._data && zip.files[n]._data.uncompressedSize;
    if (typeof u === 'number') { totalUncompressed += u; if (u > 128 * 1024 * 1024) throw new Error('Package rejected: entry "' + n + '" is too large'); } }
  if (totalUncompressed > 512 * 1024 * 1024) throw new Error('Package rejected: uncompressed size exceeds 512MB');
  const dbName = names.includes('collection.anki21') ? 'collection.anki21' : names.includes('collection.anki2') ? 'collection.anki2' : null;
  if (!dbName) {
    if (names.includes('collection.anki21b')) throw new Error('This package uses the newer Anki 2.1.50+ format (collection.anki21b). In Anki, export again with "Support older Anki versions" enabled, then import the new file.');
    throw new Error('Invalid .apkg: no collection database found');
  }
  onProgress(0.1);
  const dbBytes = await zip.file(dbName).async('uint8array');
  if (dbBytes.length > 64 * 1024 * 1024) throw new Error('Package rejected: collection database exceeds 64MB');
  let rd; try { rd = new SqliteReader(dbBytes); } catch (e) { throw new Error('Collection database is corrupted: ' + e.message); }
  for (const tname of ['col', 'notes', 'cards']) if (!rd.schema[tname]) throw new Error(`Invalid collection: table "${tname}" missing`);
  const col = rd.rows('col')[0]; if (!col) throw new Error('Invalid collection: empty col table');
  let models, deckMap; try { models = JSON.parse(col.models); deckMap = JSON.parse(col.decks); } catch { throw new Error('Invalid collection metadata (models/decks JSON)'); }
  const crtSec = col.crt || 0; const notes = rd.rows('notes'); const cards = rd.rows('cards'); const revlog = rd.schema.revlog ? rd.rows('revlog') : [];
  if (notes.length > 100000 || cards.length > 100000) throw new Error('Package rejected: more than 100000 notes/cards');
  onProgress(0.3);

  // media
  let mediaMap = {}; if (zip.file('media')) { try { mediaMap = JSON.parse(await zip.file('media').async('string')); } catch { warnings.push('media index unreadable; images skipped'); } }
  const nameToKey = {}; Object.entries(mediaMap).forEach(([k, v]) => { nameToKey[v] = k; });
  const mediaCache = {}; let mediaBytes = 0;
  const mediaUri = async (fname) => {
    if (fname in mediaCache) return mediaCache[fname]; const key = nameToKey[fname]; const f = key !== undefined ? zip.file(key) : null; let uri = null;
    if (f) { const u8 = await f.async('uint8array'); const mime = MIME[extOf(fname)]; mediaBytes += u8.length;
      if (mime && mime !== 'image/svg+xml' && u8.length <= MAX_IMG && mediaBytes <= 128 * 1024 * 1024) uri = `data:${mime};base64,${b64(u8)}`;
      else warnings.push(`media "${fname}" skipped (${mime === 'image/svg+xml' ? 'svg not imported for safety' : mime ? 'too large / media budget exceeded' : 'unsupported type'})`); }
    return (mediaCache[fname] = uri);
  };
  const convertHtml = async (html) => {
    let out = String(html ?? '').slice(0, 200000);
    // v5.162: strip active content before storage/export, not only at render.
    out = out.replace(/<(script|iframe|object|embed|form|link|meta|base)\b[\s\S]*?(?:<\/\1\s*>|\/>|>)/gi, '')
      .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1=$2#$2');
    const imgs = [...out.matchAll(/<img\b[^>]*?\bsrc=(["'])(.*?)\1[^>]*>/gi)];
    for (const m of imgs) { let src = m[2]; try { src = decodeURIComponent(src); } catch { /* keep raw name */ }
      const uri = /^data:image\/(png|jpeg|gif|webp);base64,/i.test(src) && src.length <= 4 * 1024 * 1024 ? src
        : /^data:/i.test(src) ? null : await mediaUri(src);
      out = out.replace(m[0], uri ? `<img src="${uri}">` : ''); }
    if (/\[sound:/.test(out)) { out = out.replace(/\[sound:[^\]]*\]/g, ''); warnings.push('audio ([sound:]) is not supported and was removed'); }
    return out;
  };

  // decks (hierarchy via "::")
  const decks = []; const deckByName = {}; const ankiDeckToId = {};
  const ensureDeck = (full) => {
    const parts = String(full).slice(0, 300).split('::').filter(Boolean).slice(0, 8).map((x) => x.slice(0, 80)); let parent = null; let path = '';
    for (const p of parts) { path = path ? `${path}::${p}` : p; if (!deckByName[path]) { const d = { id: rid('deck'), name: p, parentId: parent, created: Date.now(), updated: Date.now() }; decks.push(d); deckByName[path] = d; } parent = deckByName[path].id; }
    return parent;
  };
  Object.entries(deckMap).forEach(([did, d]) => { if (d.dyn) { warnings.push(`filtered deck "${d.name}" ignored`); return; } ankiDeckToId[did] = d.name === 'Default' ? null : d.name; });
  const defaultDeckName = 'Imported';

  const notesById = new Map(notes.map((n) => [n.id, n])); const unsupported = {};
  const out = []; const cardIdMap = new Map(); let i = 0;
  for (const c of cards) {
    const n = notesById.get(c.nid); if (!n) { warnings.push(`card ${c.id} has no note; skipped`); continue; }
    const model = models[n.mid]; const flds = String(n.flds).split(SEP); const tags = String(n.tags || '').trim().split(/\s+/).filter(Boolean).slice(0, 50).map((t) => t.slice(0, 64));
    let type = 'basic'; const f = {}; let ord = c.ord || 0;
    if (!model) { unsupported['(unknown)'] = (unsupported['(unknown)'] || 0) + 1; }
    const isCloze = model && model.type === 1;
    if (isCloze) { type = 'cloze'; f.cloze = await convertHtml(flds[0]); f.extra = await convertHtml(flds[1] || ''); ord = (c.ord || 0) + 1; }
    else {
      const nt = model ? model.tmpls.length : 1;
      if (model && nt === 2 && flds.length >= 2 && model.tmpls[1].qfmt.includes('{{' + (model.flds[1]?.name || '\0') + '}}')) type = 'reversed';
      else if (model && nt > 1) { unsupported[model.name] = (unsupported[model.name] || 0) + 1; if (c.ord > 0) continue; }
      else if (model && (flds.length > 2 || /image.occlusion/i.test(model.name))) unsupported[model.name] = (unsupported[model.name] || 0) + 1;
      f.front = await convertHtml(flds[0]); f.back = await convertHtml(flds[1] || '');
      if (flds.length > 2) f.more = await Promise.all(flds.slice(2).map(async (v, k) => ({ name: model?.flds?.[k + 2]?.name || `Field ${k + 3}`, value: await convertHtml(v) })));
      if (type === 'reversed') ord = c.ord || 0; else ord = 0;
    }
    const deckName = ankiDeckToId[String(c.did)] ?? defaultDeckName; const deckId = ensureDeck(deckName);
    // scheduling
    let state = 'new', due = Date.now(), interval = 0;
    if (c.type === 2 || c.queue === 2 || c.queue === -1 && c.type === 2) { state = 'review'; due = (crtSec * 1000) + c.due * 86400000; interval = Math.max(1, c.ivl); due = dayStartAfter(due, 0); }
    else if (c.type === 1) { state = 'learning'; due = c.due * 1000; }
    else if (c.type === 3) { state = 'relearning'; due = c.due * 1000; interval = Math.max(1, c.ivl); }
    const rec = { id: rid('card'), deckId, noteId: 'n_' + n.id, guid: n.guid, ord, type, fields: f, tags, state, step: 0, due, interval, ease: c.factor || 2500, reps: c.reps || 0, lapses: c.lapses || 0, created: n.id > 1e11 ? n.id : Date.now(), updated: Date.now(), suspended: c.queue === -1 ? 1 : 0 };
    if (state === 'new') { rec.ease = 2500; }
    cardIdMap.set(c.id, rec.id); out.push(rec);
    if (++i % 200 === 0) onProgress(0.3 + 0.5 * (i / cards.length));
  }
  for (const [k, v] of Object.entries(unsupported)) warnings.push(`${v} card(s) of note type "${k}" imported with simplified front/back fields`);

  const reviews = []; const stateOfType = ['learning', 'review', 'relearning', 'review'];
  for (const r of revlog) { const cid = cardIdMap.get(r.cid); if (!cid) continue; reviews.push({ id: rid('rev'), cardId: cid, ts: r.id, rating: Math.min(4, Math.max(1, r.ease)), prevState: stateOfType[r.type] || 'review', interval: r.ivl, imported: 1 }); }
  onProgress(1);
  const usedDeckIds = new Set(out.map((c) => c.deckId)); const keep = decks.filter((d) => usedDeckIds.has(d.id) || decks.some((x) => x.parentId === d.id));
  return { decks: keep, cards: out, reviews, warnings: [...new Set(warnings)], summary: { notes: notes.length, cards: out.length, decks: keep.length, reviews: reviews.length } };
}

// ---------------- EXPORT ----------------
const MODELS = (mid, now) => {
  const fld = (name, ord) => ({ name, ord, sticky: false, rtl: false, font: 'Arial', size: 20, media: [] });
  const base = { vers: [], tags: [], did: 1, usn: -1, mod: now, sortf: 0, latexPre: '', latexPost: '', css: '.card{font-family:arial;font-size:1.25rem;text-align:center;color:black;background-color:white}.cloze{font-weight:bold;color:blue}', latexsvg: false };
  const tm = (name, ord, q, a) => ({ name, ord, qfmt: q, afmt: a, bqfmt: '', bafmt: '', did: null, bfont: '', bsize: 0 });
  return {
    [mid.basic]: { ...base, id: mid.basic, name: 'Basic', type: 0, flds: [fld('Front', 0), fld('Back', 1)], tmpls: [tm('Card 1', 0, '{{Front}}', '{{FrontSide}}\n\n<hr id=answer>\n\n{{Back}}')], req: [[0, 'all', [0]]] },
    [mid.rev]: { ...base, id: mid.rev, name: 'Basic (and reversed card)', type: 0, flds: [fld('Front', 0), fld('Back', 1)], tmpls: [tm('Card 1', 0, '{{Front}}', '{{FrontSide}}\n\n<hr id=answer>\n\n{{Back}}'), tm('Card 2', 1, '{{Back}}', '{{FrontSide}}\n\n<hr id=answer>\n\n{{Front}}')], req: [[0, 'all', [0]], [1, 'all', [1]]] },
    [mid.cloze]: { ...base, id: mid.cloze, name: 'Cloze', type: 1, flds: [fld('Text', 0), fld('Extra', 1)], tmpls: [tm('Cloze', 0, '{{cloze:Text}}', '{{cloze:Text}}<br>\n{{Extra}}')], req: [[0, 'all', [0]]] }
  };
};

async function exportApkg({ decks, cards, reviews = [] }, { onProgress = () => {} } = {}) {
  const JSZip = JSZ(); const zip = new JSZip(); const now = Date.now(); const nowSec = Math.floor(now / 1000);
  const crt = Math.floor(dayStartAfter(now, 0) / 1000); const mid = { basic: now - 3, rev: now - 2, cloze: now - 1 };
  // deck ids & full names
  const byId = new Map(decks.map((d) => [d.id, d])); const fullName = (d) => { const parts = []; let x = d; let g = 0; while (x && g++ < 20) { parts.unshift(x.name.replace(/::/g, '-')); x = x.parentId ? byId.get(x.parentId) : null; } return parts.join('::'); };
  const ankiDeckId = new Map(); const deckJson = { 1: { id: 1, name: 'Default', desc: '', mod: nowSec, usn: -1, collapsed: false, browserCollapsed: false, newToday: [0, 0], revToday: [0, 0], lrnToday: [0, 0], timeToday: [0, 0], dyn: 0, extendNew: 10, extendRev: 50, conf: 1 } };
  decks.forEach((d, i) => { const id = now - 1000 + i; ankiDeckId.set(d.id, id); deckJson[id] = { ...deckJson[1], id, name: fullName(d) }; });
  // media extraction from data URIs
  const media = {}; let mediaN = 0; const mediaByHash = new Map();
  const extractImgs = (html) => String(html ?? '').replace(/<img\b[^>]*?\bsrc=(["'])(data:image\/([a-z+]+);base64,([^"']+))\1[^>]*>/gi, (m, q, uri, sub, data) => {
    if (mediaByHash.has(uri)) return `<img src="${mediaByHash.get(uri)}">`;
    const ext = sub === 'jpeg' ? 'jpg' : sub === 'svg+xml' ? 'svg' : sub; const fname = `fariss_${mediaN}.${ext}`; zip.file(String(mediaN), fromB64(data)); media[mediaN] = fname; mediaN++; mediaByHash.set(uri, fname); return `<img src="${fname}">`;
  });
  const noteRows = []; const cardRows = []; const noteSeen = new Map(); let nid = now; let cidSeq = now; let pos = 0;
  const fieldHtml = (c) => { const f = c.fields || {}; const more = (f.more || []).map((m) => `<br><b>${m.name}:</b> ${m.value}`).join(''); return { front: extractImgs(f.front), back: extractImgs((f.back || '') + (f.extra ? `<br><br>${f.extra}` : '') + more), cloze: extractImgs(f.cloze || f.front || ''), extra: extractImgs(f.extra || '') }; };
  let k = 0;
  for (const c of cards) {
    let note = noteSeen.get(c.noteId || c.id);
    if (!note) {
      const h = fieldHtml(c); const m = c.type === 'cloze' ? mid.cloze : c.type === 'reversed' ? mid.rev : mid.basic;
      const flds = c.type === 'cloze' ? [h.cloze, h.extra] : [h.front, h.back];
      note = { id: ++nid, guid: c.guid || rid('g').slice(0, 10), mid: m }; noteSeen.set(c.noteId || c.id, note);
      noteRows.push([note.id, note.guid, m, nowSec, -1, ' ' + (c.tags || []).join(' ') + (c.tags?.length ? ' ' : ''), flds.join(SEP), stripHtmlText(flds[0]), await sha1int(stripHtmlText(flds[0])), 0, '']);
    }
    const ord = c.type === 'cloze' ? Math.max(0, (c.ord || 1) - 1) : (c.ord || 0);
    let type = 0, queue = 0, due = pos++, ivl = 0, left = 0;
    if (c.state === 'review') { type = 2; queue = 2; due = Math.max(0, Math.floor((c.due - crt * 1000) / 86400000)); ivl = c.interval || 1; }
    else if (c.state === 'learning') { type = 1; queue = 1; due = Math.floor(c.due / 1000); left = 1001; }
    else if (c.state === 'relearning') { type = 3; queue = 1; due = Math.floor(c.due / 1000); ivl = c.interval || 1; left = 1001; }
    if (c.suspended) queue = -1;
    cardRows.push([++cidSeq, note.id, ankiDeckId.get(c.deckId) || 1, ord, nowSec, -1, type, queue, due, ivl, c.ease || 2500, c.reps || 0, c.lapses || 0, left, 0, 0, 0, '']);
    if (++k % 500 === 0) onProgress(0.5 * k / cards.length);
  }
  const cardIdByOurs = new Map(); cards.forEach((c, i) => cardIdByOurs.set(c.id, cardRows[i][0]));
  const revRows = reviews.filter((r) => cardIdByOurs.has(r.cardId)).map((r, i) => [r.ts + (i % 1000) * 0, cardIdByOurs.get(r.cardId), -1, r.rating, r.interval || 0, 0, 2500, 0, r.prevState === 'review' ? 1 : r.prevState === 'relearning' ? 2 : 0]);
  const seen = new Set(); revRows.forEach((r) => { while (seen.has(r[0])) r[0]++; seen.add(r[0]); });

  const conf = { nextPos: pos + 1, estTimes: true, activeDecks: [1], sortType: 'noteFld', timeLim: 0, sortBackwards: false, addToCur: true, curDeck: 1, newBury: true, newSpread: 0, dueCounts: true, curModel: String(mid.basic), collapseTime: 1200 };
  const dconf = { 1: { id: 1, name: 'Default', replayq: true, lapse: { leechFails: 8, minInt: 1, delays: [10], leechAction: 0, mult: 0 }, rev: { perDay: 200, fuzz: 0.05, ivlFct: 1, maxIvl: 36500, ease4: 1.3, bury: true, minSpace: 1 }, timer: 0, maxTaken: 60, usn: 0, new: { perDay: 20, delays: [1, 10], separate: true, ints: [1, 4, 7], initialFactor: 2500, bury: true, order: 1 }, mod: 0, autoplay: true } };
  const b = new SqliteBuilder();
  b.addTable('col', 'CREATE TABLE col (id integer primary key, crt integer not null, mod integer not null, scm integer not null, ver integer not null, dty integer not null, usn integer not null, ls integer not null, conf text not null, models text not null, decks text not null, dconf text not null, tags text not null)',
    [[1, crt, now, now, 11, 0, 0, 0, JSON.stringify(conf), JSON.stringify(MODELS(mid, nowSec)), JSON.stringify(deckJson), JSON.stringify(dconf), '{}']], 0);
  b.addTable('notes', 'CREATE TABLE notes (id integer primary key, guid text not null, mid integer not null, mod integer not null, usn integer not null, tags text not null, flds text not null, sfld integer not null, csum integer not null, flags integer not null, data text not null)', noteRows, 0);
  b.addTable('cards', 'CREATE TABLE cards (id integer primary key, nid integer not null, did integer not null, ord integer not null, mod integer not null, usn integer not null, type integer not null, queue integer not null, due integer not null, ivl integer not null, factor integer not null, reps integer not null, lapses integer not null, left integer not null, odue integer not null, odid integer not null, flags integer not null, data text not null)', cardRows, 0);
  b.addTable('revlog', 'CREATE TABLE revlog (id integer primary key, cid integer not null, usn integer not null, ease integer not null, ivl integer not null, lastIvl integer not null, factor integer not null, time integer not null, type integer not null)', revRows, 0);
  b.addTable('graves', 'CREATE TABLE graves (usn integer not null, oid integer not null, type integer not null)', [], -1);
  const dbBytes = b.build(); zip.file('collection.anki2', dbBytes); zip.file('media', JSON.stringify(media));
  onProgress(0.8);
  const blob = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }, (m) => onProgress(0.8 + 0.2 * m.percent / 100));
  return { bytes: blob, summary: { decks: decks.length, cards: cards.length, notes: noteRows.length, media: mediaN } };
}

};
__d['js/services/sqlite-lite.js'] = function(exports){'use strict';
Object.defineProperty(exports,'SqliteReader',{enumerable:true,get:()=>SqliteReader});
Object.defineProperty(exports,'SqliteBuilder',{enumerable:true,get:()=>SqliteBuilder});
// Minimal SQLite file reader + writer (no WASM, no network) — just enough for Anki .apkg collections.
// Reader: rowid tables (leaf/interior b-trees, overflow pages), UTF-8 text. Writer: rowid tables only, no indexes.
// Not a general SQL engine. Pure JS, works in browsers and Node.

const td = new TextDecoder('utf-8'); const te = new TextEncoder();

// ======================= READER =======================
class SqliteReader {
  constructor(bytes) {
    this.b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    this.v = new DataView(this.b.buffer, this.b.byteOffset, this.b.byteLength);
    const magic = td.decode(this.b.subarray(0, 15));
    if (magic !== 'SQLite format 3') throw new Error('Not an SQLite database');
    this.ps = this.v.getUint16(16); if (this.ps === 1) this.ps = 65536;
    this.U = this.ps - this.b[20];
    if (this.v.getUint32(56) !== 1) throw new Error('Unsupported SQLite text encoding (UTF-8 only)');
    this._schema = null;
  }
  varint(o) { let r = 0n, i = 0; for (; i < 8; i++) { const c = this.b[o + i]; r = (r << 7n) | BigInt(c & 0x7f); if (!(c & 0x80)) return [Number(r), i + 1]; } r = (r << 8n) | BigInt(this.b[o + 8]); return [Number(BigInt.asIntN(64, r)), 9]; }
  page(n) { const s = (n - 1) * this.ps; if (n < 1 || s + this.ps > this.b.length) throw new Error(`Corrupt database: page ${n} out of range`); return s; }

  payload(cellOff, plen, isTableLeaf) {
    const U = this.U; const maxLocal = U - 35; const minLocal = Math.floor(((U - 12) * 32) / 255) - 23;
    if (plen <= maxLocal) return this.b.subarray(cellOff, cellOff + plen);
    let local = minLocal + ((plen - minLocal) % (U - 4)); if (local > maxLocal) local = minLocal;
    const out = new Uint8Array(plen); out.set(this.b.subarray(cellOff, cellOff + local), 0);
    let got = local; let next = this.v.getUint32(cellOff + local); let guard = 0;
    while (next && got < plen) {
      if (++guard > 100000) throw new Error('Corrupt overflow chain');
      const po = this.page(next); const take = Math.min(U - 4, plen - got);
      out.set(this.b.subarray(po + 4, po + 4 + take), got); got += take; next = this.v.getUint32(po);
    }
    if (got < plen) throw new Error('Corrupt overflow data');
    return out;
  }

  decodeRecord(p) {
    const dv = new DataView(p.buffer, p.byteOffset, p.byteLength);
    const [hlen, n0] = this.varint2(p, 0); let o = n0; const types = [];
    while (o < hlen) { const [t, n] = this.varint2(p, o); types.push(t); o += n; }
    const vals = []; let d = hlen;
    for (const t of types) {
      if (t === 0) vals.push(null);
      else if (t >= 1 && t <= 6) { const sz = [0, 1, 2, 3, 4, 6, 8][t]; let x = 0n; for (let i = 0; i < sz; i++) x = (x << 8n) | BigInt(p[d + i]); x = BigInt.asIntN(sz * 8, x); vals.push(Number(x)); d += sz; }
      else if (t === 7) { vals.push(dv.getFloat64(d)); d += 8; }
      else if (t === 8) vals.push(0); else if (t === 9) vals.push(1);
      else if (t >= 12) { const len = t % 2 === 0 ? (t - 12) / 2 : (t - 13) / 2; const slice = p.subarray(d, d + len); vals.push(t % 2 === 0 ? slice.slice() : td.decode(slice)); d += len; }
      else throw new Error('Corrupt record');
    }
    return vals;
  }
  varint2(p, o) { let r = 0n; for (let i = 0; i < 8; i++) { const c = p[o + i]; r = (r << 7n) | BigInt(c & 0x7f); if (!(c & 0x80)) return [Number(r), i + 1]; } r = (r << 8n) | BigInt(p[o + 8]); return [Number(r), 9]; }

  // Walk a table b-tree, yielding [rowid, valuesArray]
  *walk(rootPage, depth = 0) {
    if (depth > 20) throw new Error('Corrupt b-tree (too deep)');
    const po = this.page(rootPage); const hdr = rootPage === 1 ? po + 100 : po; const type = this.b[hdr]; const nCells = this.v.getUint16(hdr + 3);
    if (type === 0x0d) {
      const ptrs = hdr + 8;
      for (let i = 0; i < nCells; i++) {
        let c = po + this.v.getUint16(ptrs + i * 2); const [plen, n1] = this.varint(c); c += n1; const [rowid, n2] = this.varint(c); c += n2;
        yield [rowid, this.decodeRecord(this.payload(c, plen, true))];
      }
    } else if (type === 0x05) {
      const ptrs = hdr + 12;
      for (let i = 0; i < nCells; i++) { const c = po + this.v.getUint16(ptrs + i * 2); yield* this.walk(this.v.getUint32(c), depth + 1); }
      yield* this.walk(this.v.getUint32(hdr + 8), depth + 1);
    } else throw new Error(`Unsupported b-tree page type ${type}`);
  }

  get schema() {
    if (this._schema) return this._schema; const s = {};
    for (const [, r] of this.walk(1)) { if (r[0] === 'table') s[r[1]] = { root: r[3], sql: r[4], columns: parseColumns(r[4]) }; }
    return (this._schema = s);
  }
  tables() { return Object.keys(this.schema); }

  // Returns array of objects keyed by column name. INTEGER PRIMARY KEY gets the rowid.
  rows(table) {
    const t = this.schema[table]; if (!t) throw new Error(`Table not found: ${table}`);
    const out = [];
    for (const [rowid, vals] of this.walk(t.root)) {
      const o = {}; t.columns.forEach((c, i) => { o[c.name] = c.pk && vals[i] === null ? rowid : (vals[i] === undefined ? null : vals[i]); }); out.push(o);
    }
    return out;
  }
}

function parseColumns(sql) {
  if (!sql) return [];
  const start = sql.indexOf('('); const end = sql.lastIndexOf(')'); const inner = sql.slice(start + 1, end);
  const parts = []; let depth = 0, cur = '';
  for (const ch of inner) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch; }
  if (cur.trim()) parts.push(cur);
  return parts.map((p) => p.trim()).filter((p) => !/^(primary|unique|foreign|check|constraint)\b/i.test(p))
    .map((p) => { const m = /^["'`\[]?([^"'`\]\s]+)["'`\]]?\s*(.*)$/s.exec(p); return { name: m[1], pk: /integer\s+primary\s+key/i.test(m[2]) }; });
}

// ======================= WRITER =======================
const PS = 4096;
function vInt(n) { // SQLite varint encode for non-negative numbers < 2^56
  if (n < 0) throw new Error('negative varint'); const out = []; let big = BigInt(n);
  if (big > 0xffffffffffffffn) throw new Error('varint too large');
  const bytes = []; do { bytes.unshift(Number(big & 0x7fn)); big >>= 7n; } while (big > 0n);
  for (let i = 0; i < bytes.length - 1; i++) bytes[i] |= 0x80; return bytes;
}
function serial(v) {
  if (v === null || v === undefined) return { t: 0, d: [] };
  if (typeof v === 'number' && Number.isInteger(v)) {
    if (v === 0) return { t: 8, d: [] }; if (v === 1) return { t: 9, d: [] };
    const sizes = [[1, 1], [2, 2], [3, 3], [4, 4], [5, 6], [6, 8]];
    for (const [t, sz] of sizes) { const lim = 2n ** BigInt(sz * 8 - 1); const bv = BigInt(v); if (bv >= -lim && bv < lim) { const d = []; let x = BigInt.asUintN(sz * 8, bv); for (let i = 0; i < sz; i++) { d.unshift(Number(x & 0xffn)); x >>= 8n; } return { t, d }; } }
  }
  if (typeof v === 'number') { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, v); return { t: 7, d: [...b] }; }
  if (typeof v === 'string') { const b = te.encode(v); return { t: 13 + 2 * b.length, d: b }; }
  if (v instanceof Uint8Array) return { t: 12 + 2 * v.length, d: v };
  throw new Error('Unsupported value type');
}
function record(values) {
  const ser = values.map(serial); const hdrBody = ser.flatMap((s) => vInt(s.t)); let hlen = hdrBody.length + 1; if (hlen >= 128) hlen = hdrBody.length + 2;
  const hb = [...vInt(hlen), ...hdrBody]; const parts = [Uint8Array.from(hb), ...ser.map((s) => Uint8Array.from(s.d))];
  const total = parts.reduce((a, p) => a + p.length, 0); const out = new Uint8Array(total); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.length; }); return out;
}

class SqliteBuilder {
  constructor() { this.pages = [null]; this.master = []; } // page 1 reserved
  newPage() { const p = new Uint8Array(PS); this.pages.push(p); return { n: this.pages.length, buf: p }; }

  // rows: array of arrays. If pkCol >= 0 that column is the rowid (stored as NULL in the record).
  addTable(name, sql, rows, pkCol = -1) {
    const U = PS, maxLocal = U - 35, minLocal = Math.floor(((U - 12) * 32) / 255) - 23;
    const cells = rows.map((r, i) => {
      const rowid = pkCol >= 0 ? r[pkCol] : i + 1; const vals = pkCol >= 0 ? r.map((v, j) => (j === pkCol ? null : v)) : r;
      const pay = record(vals); let local = pay, ovf = 0;
      if (pay.length > maxLocal) {
        let k = minLocal + ((pay.length - minLocal) % (U - 4)); if (k > maxLocal) k = minLocal; local = pay.subarray(0, k);
        let rest = pay.subarray(k); let prev = null;
        while (rest.length) { const pg = this.newPage(); const take = Math.min(U - 4, rest.length); pg.buf.set(rest.subarray(0, take), 4); if (prev) new DataView(prev.buf.buffer).setUint32(0, pg.n); else ovf = pg.n; prev = pg; rest = rest.subarray(take); }
      }
      const head = [...vInt(pay.length), ...vInt(rowid)]; const cell = new Uint8Array(head.length + local.length + (ovf ? 4 : 0));
      cell.set(head, 0); cell.set(local, head.length); if (ovf) new DataView(cell.buffer).setUint32(head.length + local.length, ovf);
      return { rowid, cell };
    });
    let level = []; // {n, maxRowid}
    const flushLeaf = (group) => {
      const pg = this.newPage(); const dv = new DataView(pg.buf.buffer); pg.buf[0] = 0x0d; dv.setUint16(3, group.length);
      let end = PS; group.forEach((c, i) => { end -= c.cell.length; pg.buf.set(c.cell, end); dv.setUint16(8 + i * 2, end); }); dv.setUint16(5, end);
      level.push({ n: pg.n, maxRowid: group[group.length - 1]?.rowid ?? 0 });
    };
    if (!cells.length) flushLeaf([]);
    else { let group = [], used = 8; for (const c of cells) { if (used + 2 + c.cell.length > PS && group.length) { flushLeaf(group); group = []; used = 8; } group.push(c); used += 2 + c.cell.length; } if (group.length) flushLeaf(group); }
    while (level.length > 1) {
      const maxKids = 200; const groups = []; for (let i = 0; i < level.length; i += maxKids) groups.push(level.slice(i, i + maxKids));
      if (groups.length > 1 && groups[groups.length - 1].length === 1) groups[groups.length - 1].unshift(groups[groups.length - 2].pop());
      const next = [];
      for (const g of groups) {
        const pg = this.newPage(); const dv = new DataView(pg.buf.buffer); pg.buf[0] = 0x05; dv.setUint16(3, g.length - 1); dv.setUint32(8, g[g.length - 1].n);
        let end = PS; g.slice(0, -1).forEach((k, i) => { const key = vInt(k.maxRowid); const cell = new Uint8Array(4 + key.length); new DataView(cell.buffer).setUint32(0, k.n); cell.set(key, 4); end -= cell.length; pg.buf.set(cell, end); dv.setUint16(12 + i * 2, end); }); dv.setUint16(5, end);
        next.push({ n: pg.n, maxRowid: g[g.length - 1].maxRowid });
      }
      level = next;
    }
    this.master.push(['table', name, name, level[0].n, sql]);
  }

  build() {
    // page 1 = sqlite_master leaf
    const p1 = new Uint8Array(PS); const dv = new DataView(p1.buffer);
    const rows = this.master.map((r, i) => ({ rowid: i + 1, cell: (() => { const pay = record(r); if (pay.length > PS - 135) throw new Error('schema too large for page 1'); const head = [...vInt(pay.length), ...vInt(i + 1)]; const c = new Uint8Array(head.length + pay.length); c.set(head, 0); c.set(pay, head.length); return c; })() }));
    p1[100] = 0x0d; dv.setUint16(103, rows.length); let end = PS; rows.forEach((c, i) => { end -= c.cell.length; p1.set(c.cell, end); dv.setUint16(108 + i * 2, end); }); dv.setUint16(105, end);
    if (end < 108 + rows.length * 2) throw new Error('sqlite_master overflow');
    p1.set(te.encode('SQLite format 3\0'), 0); dv.setUint16(16, PS); p1[18] = 1; p1[19] = 1; p1[20] = 0; p1[21] = 64; p1[22] = 32; p1[23] = 32;
    dv.setUint32(24, 1); dv.setUint32(28, this.pages.length); dv.setUint32(40, 1); dv.setUint32(44, 4); dv.setUint32(56, 1); dv.setUint32(92, 1); dv.setUint32(96, 3039000);
    this.pages[0] = p1; const out = new Uint8Array(this.pages.length * PS); this.pages.forEach((p, i) => out.set(p, i * PS)); return out;
  }
}

};
__d['js/features/social/social.js'] = function(exports){'use strict';
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
// APEX SOCIAL: home, friends, and notifications screens. Works without an account.
// Signed-in data and actions come from the optional social.js module (window.ApexSocial).
const { h } = __r('js/services/utils.js');
const { getLang } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { pageHead, toast } = __r('js/components/ui.js');
const L = (a, e) => (getLang() === 'ar' ? a : e);
// Bridge for APEX SOCIAL challenges: lists exam packs from the local bank (read-only, no changes to exams).
const _apexDb = __r('js/database/db.js');
window.apexExamBank = {
  list: async () => {
    const exams = await _apexDb.getAll('exams');
    const bank = await _apexDb.getAll('questions');
    const en = getLang() !== 'ar';
    const diffOf = (d) => { const x = String(d || '').toLowerCase(); return /hard|صعب|difficult/.test(x) ? 3 : /medium|متوسط/.test(x) ? 2 : 1; };
    return exams.map((e) => {
      const pool = e.mode === 'manual'
        ? bank.filter((q) => (e.questionIds || []).includes(q.id))
        : bank.filter((q) => !e.subjectId || q.subjectId === e.subjectId);
      const usable = [];
      pool.forEach((q) => {
        const body = String(q.text || '').trim();
        if (body.length < 3 || body.length > 500) return;
        if (q.type === 'mcq') {
          const opts = (q.options || []).map((o) => String(o).trim());
          if (opts.length < 2 || opts.length > 4 || opts.some((o) => !o)) return;
          if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= opts.length) return;
          usable.push({ body, choices: opts, answer_index: q.correct, explanation: String(q.explanation || '').slice(0, 500), difficulty: diffOf(q.difficulty) });
        } else if (q.type === 'tf') {
          usable.push({ body, choices: en ? ['True', 'False'] : ['صح', 'خطأ'], answer_index: q.correct ? 0 : 1, explanation: String(q.explanation || '').slice(0, 500), difficulty: diffOf(q.difficulty) });
        }
      });
      return { id: e.id, title: e.title || '', total: pool.length, usable: usable.length, questions: usable };
    });
  }
};

let loadingScript = null;
let mount = null;
let view = 'home';          // home | friends | notifs
let fTab = 'friends';       // friends | requests | discover | invites
let searchText = '';
let searchRows = null;
let searchNote = '';
let bTab = 'friends';       // friends | tribes | improve | soon
let bDays = 7;              // 7 = weekly, 30 = monthly
let bSubj = '';

function ensureSocial() {
  if (window.ApexSocial) return Promise.resolve();
  if (loadingScript) return loadingScript;
  const load = (src) => new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src;
    s.onload = () => res(); s.onerror = () => rej(new Error('load_failed'));
    document.head.appendChild(s);
  });
  loadingScript = (window.APEX_SOCIAL_CONFIG ? Promise.resolve() : load('social-config.js')).then(() => load('social.js')).catch((e) => { loadingScript = null; throw e; });
  return loadingScript;
}
function api() { return window.ApexSocial.api; }
function openTab(tab) { ensureSocial().then(() => window.ApexSocial.openPanel(tab)).catch(() => { try { toast(L('تعذّر تحميل وحدة التواصل — تحقق من الاتصال وحاول مجددًا', 'Could not load the social module — check connection and retry'), 'err'); } catch (e) { /* toast unavailable */ } }); }
function redraw() { if (mount) { mount.textContent = ''; draw(mount); } }
function go(v, tab) { view = v; if (tab) fTab = tab; redraw(); }
function errBox() {
  return section(L('تعذّر تحميل الصفحة', 'Could not load the page'),
    h('button', { class: 'btn small', onclick: () => openTab('profile') }, L('افتح APEX SOCIAL', 'Open APEX SOCIAL')));
}
function errMsg(e) {
  const m = (e && e.message) || '';
  return window.ApexSocial && m ? m : L('حدث خطأ، حاول مرة أخرى', 'Something went wrong, try again');
}

function injectCss() {
  if (document.getElementById('asx-home-css')) return;
  const st = document.createElement('style'); st.id = 'asx-home-css';
  st.textContent = `
.asx-home{--asx-navy:#1e1b4b;--asx-purple:#6d28d9;--asx-lilac:#f5f3ff;--asx-line:#e9e5ff;--asx-gold:#c99a2e;display:flex;flex-direction:column;gap:12px}
.asx-hero{background:linear-gradient(135deg,#eef2ff,#f5f3ff);border-color:var(--asx-line)}
.asx-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
.asx-kpi{background:var(--asx-lilac);border:1px solid var(--asx-line);border-radius:12px;padding:10px 6px;text-align:center;display:flex;flex-direction:column;gap:2px}
.asx-kpi b{font-size:18px;color:var(--asx-navy)}
.asx-sec{margin-bottom:8px}
.asx-empty{padding:12px;border:1px dashed #d8d3f5;border-radius:12px;text-align:center}
.asx-soon{display:inline-block;font-size:12px;color:#7c4a03;background:#fef3c7;border:1px solid var(--asx-gold);border-radius:999px;padding:2px 10px}
.asx-badges{display:flex;flex-wrap:wrap;gap:6px}
.asx-badge{background:#fef3c7;border:1px solid var(--asx-gold);color:#78350f;border-radius:999px;padding:4px 10px;font-size:13px}
.asx-shorts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.asx-short{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:12px;border-radius:14px;border:1px solid var(--asx-line);background:#fff;text-align:start;cursor:pointer;min-height:76px;font:inherit;color:var(--asx-navy)}
.asx-short:active{transform:scale(.98)}
.asx-short[disabled]{opacity:.55;cursor:default}
.asx-short small{color:#7c4a03}
.asx-topbar{display:flex;justify-content:flex-end;gap:8px}
.asx-bell{position:relative}
.asx-count{display:inline-block;min-width:18px;padding:0 6px;border-radius:999px;background:var(--asx-purple);color:#fff;font-size:12px;text-align:center;margin-inline-start:4px}
.asx-seg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.asx-segbtn{padding:9px 4px;border-radius:12px;border:1px solid var(--asx-line);background:#fff;color:var(--asx-navy);font:inherit;font-size:13px;cursor:pointer}
.asx-segbtn.on{background:var(--asx-purple);border-color:var(--asx-purple);color:#fff}
.asx-person{display:flex;flex-direction:column;gap:10px;padding:12px}
.asx-actions{display:flex;gap:6px;flex-wrap:wrap}
.asx-notif{display:flex;gap:10px;align-items:center;padding:12px;border-radius:14px;border:1px solid var(--asx-line);background:#fff;cursor:pointer;font:inherit;text-align:start;color:var(--asx-navy);width:100%}
.asx-notif.unread{border-color:var(--asx-purple);background:var(--asx-lilac)}
.asx-dot{width:8px;height:8px;border-radius:50%;background:var(--asx-purple);flex:none}
.asx-podium{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.asx-pod{background:#fff;border:1px solid var(--asx-line);border-radius:14px;padding:10px 6px;text-align:center;display:flex;flex-direction:column;gap:4px;min-width:0}
.asx-pod.first{border-color:var(--asx-gold);background:#fffbeb}
.asx-pod-rank{font-weight:700;color:#7c4a03}
.asx-person.me{border-color:var(--asx-purple)}
.asx-val{color:var(--asx-navy)}
.asx-search{flex:1;min-width:0;padding:10px 12px;border-radius:12px;border:1px solid var(--asx-line);font:inherit;font-size:15px;background:#fff;color:var(--asx-navy)}
@media (max-width:360px){.asx-kpis{grid-template-columns:1fr 1fr}.asx-seg{grid-template-columns:1fr 1fr}}
`;
  document.head.appendChild(st);
}

function section(title, ...kids) {
  return h('div', { class: 'card' }, h('div', { class: 'asx-sec' }, h('b', null, title)), ...kids);
}
function empty(text) { return h('div', { class: 'asx-empty small muted' }, text); }
function soonCard() { return h('span', { hidden: true }); } // v5.418: dead «قريباً» cards hidden — no wasted space, no empty promises
function kpi(label, val) { return h('div', { class: 'asx-kpi' }, h('b', null, String(val)), h('span', { class: 'small muted' }, label)); }
function avatarOf(p) {
  return p.avatar_url
    ? h('img', { src: p.avatar_url, alt: '', style: { width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' } })
    : String(p.display_name || '?').trim().charAt(0).toUpperCase();
}
function greet() {
  const hr = new Date().getHours();
  return hr < 12 ? L('صباح الخير', 'Good morning') : hr < 18 ? L('مساء النور', 'Good afternoon') : L('مساء الخير', 'Good evening');
}
function badgeName(b) {
  const m = {
    first_challenge: ['أول تحدي', 'First challenge'], five_challenges: ['5 تحديات', '5 challenges'],
    perfect: ['علامة كاملة', 'Perfect score'], duel_win: ['فوز في مواجهة', 'Duel win']
  };
  const x = m[b]; return x ? L(x[0], x[1]) : b;
}
function person(p, extra, actions) {
  const kids = [
    h('div', { class: 'pf-avatar', style: { width: '48px', height: '48px', overflow: 'hidden', flex: 'none' } }, avatarOf(p)),
    h('div', { class: 'grow' },
      h('b', null, p.display_name || '—'),
      h('div', { class: 'small muted', dir: 'ltr' }, `@${p.username || ''}${p.apex_id ? ' · ' + p.apex_id : ''}`),
      ...(extra ? [h('div', { class: 'small muted' }, extra)] : []))
  ];
  return h('div', { class: 'card asx-person' },
    h('div', { class: 'row', style: { gap: '10px', alignItems: 'center' } }, ...kids),
    ...(actions && actions.length ? [h('div', { class: 'asx-actions' }, ...actions)] : []));
}
function act(label, fn, cls) {
  return h('button', { class: 'btn small' + (cls ? ' ' + cls : ''), type: 'button', onclick: fn }, label);
}
function presenceText(p) {
  if (p.is_online) return L('متصل الآن', 'Online now');
  if (p.last_seen_at) return L('آخر نشاط: ', 'Last seen: ') + new Date(p.last_seen_at).toLocaleString(getLang() === 'ar' ? 'ar' : 'en-GB');
  return '';
}

/* ---------- HOME ---------- */
function hero(d) {
  const m = d.me || {}, st = d.stats || {};
  return h('div', { class: 'card asx-hero' },
    h('div', { class: 'row', style: { gap: '12px', alignItems: 'center' } },
      h('div', { class: 'pf-avatar', style: { width: '64px', height: '64px', overflow: 'hidden' } }, avatarOf(m)),
      h('div', { class: 'grow' },
        h('div', { class: 'small muted' }, greet()),
        h('h2', { style: { margin: '2px 0' } }, `${L('أهلاً', 'Hi')} ${m.display_name || ''}`),
        h('div', { class: 'small muted', dir: 'ltr' }, `@${m.username || ''} · ${m.apex_id || ''}`))),
    h('div', { class: 'asx-kpis' },
      kpi(L('المستوى', 'Level'), st.level || 1),
      kpi(L('النقاط', 'Points'), m.points || 0),
      kpi(L('الأصدقاء', 'Friends'), st.friends || 0)));
}
function guestCard() {
  return section(L('مرحباً بك في APEX SOCIAL', 'Welcome to APEX SOCIAL'),
    h('p', { class: 'small muted' }, L('التطبيق كامل بدون حساب. سجّل الدخول بحساب Google لتضيف أصدقاءك وتنضم لقبيلة وتتحدى زملاءك.',
      'The app works fully without an account. Sign in with Google to add friends, join a tribe and challenge classmates.')),
    h('button', { class: 'btn btn-primary mt', 'data-primary': '1', onclick: () => openTab('profile') }, L('تسجيل الدخول بحساب Google', 'Sign in with Google')));
}
function tribeCard(d) {
  const T = d.tribe && d.tribe.tribe;
  if (!T) {
    return section(L('قبيلتي', 'My tribe'),
      empty(L('أنت لست في قبيلة بعد', 'You are not in a tribe yet')),
      h('button', { class: 'btn small secondary mt', onclick: () => openTab('tribe') }, L('انضم إلى قبيلة', 'Join a tribe')));
  }
  const members = (d.tribe.members || []).length;
  return section(L('قبيلتي', 'My tribe'),
    h('div', { class: 'row', style: { gap: '10px', alignItems: 'center' } },
      h('div', { style: { fontSize: '28px' } }, T.logo || '🦁'),
      h('div', { class: 'grow' },
        h('b', null, T.name),
        h('div', { class: 'small muted' }, `${members} / ${T.max_members} · ${d.tribe.points_week || 0} ${L('نقطة هذا الأسبوع', 'pts this week')}`))),
    h('button', { class: 'btn small secondary mt', onclick: () => openTab('tribe') }, L('فتح القبيلة', 'Open tribe')));
}
function friendsCard(d) {
  const lg = d.league || [];
  const myIdx = lg.findIndex((x) => x.user_id === (d.me && d.me.id));
  return section(L('أصدقائي', 'My friends'),
    h('div', { class: 'asx-kpis' },
      kpi(L('عدد الأصدقاء', 'Friends'), (d.friends || []).length),
      kpi(L('ترتيبي بينهم هذا الأسبوع', 'My rank this week'), myIdx >= 0 ? `#${myIdx + 1}` : '—')),
    h('button', { class: 'btn small secondary mt', onclick: () => go('friends', 'friends') }, L('إدارة الأصدقاء', 'Manage friends')));
}
function challengesCard(d) {
  const list = d.chList || [];
  const now = Date.now();
  const invited = list.filter((c) => c.my_status === 'invited').length;
  const active = list.filter((c) => c.my_status !== 'invited' && !c.finished && new Date(c.closes_at).getTime() > now).length;
  const done = list.filter((c) => c.finished).length;
  return section(L('التحديات', 'Challenges'),
    h('div', { class: 'asx-kpis' },
      kpi(L('دعوات تنتظر ردك', 'Waiting for you'), invited),
      kpi(L('نشطة', 'Active'), active),
      kpi(L('مكتملة', 'Done'), done)),
    h('div', { class: 'row mt', style: { gap: '8px', flexWrap: 'wrap' } },
      h('button', { class: 'btn btn-primary', 'data-primary': '1', onclick: () => openTab('challenges') }, L('تحدَّ صديقاً', 'Challenge a friend'))));
}
function achievementsCard(d) {
  const b = d.badges || [];
  return section(L('الإنجازات', 'Achievements'),
    b.length
      ? h('div', { class: 'asx-badges' }, ...b.map((x) => h('span', { class: 'asx-badge' }, badgeName(x.badge))))
      : empty(L('ستظهر إنجازاتك هنا بعد أول تحدي', 'Your achievements appear here after your first challenge')));
}
function shortcuts(signed) {
  const items = [
    { ic: 'user', label: L('أضف صديقاً', 'Add a friend'), go: () => go('friends', 'discover') },
    { ic: 'target', label: L('تحدَّ صديقاً', 'Challenge a friend'), go: () => openTab('challenges') },
    { ic: 'plus', label: L('انضم إلى قبيلة', 'Join a tribe'), go: () => openTab('tribe') },
    { ic: 'edit', label: L('أرسل سؤالاً', 'Send a question'), go: () => ensureSocial().then(() => api().askFriend(null)) },
    { ic: 'target', label: L('شاهد المتصدرين', 'View leaders'), go: () => go('board') }
  ];
  return section(L('اختصارات', 'Shortcuts'),
    h('div', { class: 'asx-shorts' }, ...items.map((it) => h('button', {
      class: 'asx-short', type: 'button',
      onclick: signed ? it.go : () => openTab('profile')
    },
      h('span', { html: icon(it.ic) }),
      h('span', { class: 'small' }, it.label)))));
}
function drawHome(wrap, d) {
  wrap.append(pageHead('APEX SOCIAL', L('مجتمعك الدراسي: أصدقاء، قبيلة، وتحديات', 'Your study community: friends, tribe and challenges')));
  const unread = (d.stats && d.stats.unread) || 0;
  wrap.append(h('div', { class: 'asx-home' },
    h('div', { class: 'asx-topbar' },
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => go('profile') }, L('ملفي', 'My profile')),
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => go('board') }, L('المتصدرين', 'Leaders')),
      h('button', { class: 'btn small ghost asx-bell', type: 'button', onclick: () => go('notifs') },
        h('span', { html: icon('bell') }),
        h('span', null, L('الإشعارات', 'Notifications')),
        unread ? h('span', { class: 'asx-count' }, String(unread)) : null)),
    ...(d.signedIn ? [hero(d)] : [guestCard()]),
    shortcuts(!!d.signedIn),
    ...(d.signedIn ? [
      tribeCard(d), challengesCard(d), friendsCard(d), achievementsCard(d),
      soonCard(L('منافسات القبائل', 'Tribe wars'), L('البطولات والمواجهات بين القبائل ستظهر هنا', 'Tribe tournaments and matches will appear here')),
      soonCard(L('نشاط الأصدقاء', 'Friends activity'), L('آخر نشاط أصدقائك سيظهر هنا', 'Your friends latest activity will appear here')),
      soonCard(L('المجموعات النشطة', 'Active groups'), L('مجموعاتك الدراسية ستظهر هنا', 'Your study groups will appear here'))
    ] : [])));
}

/* ---------- FRIENDS ---------- */
function backBtn() {
  return h('button', { class: 'btn small ghost', type: 'button', onclick: () => go('home') }, L('رجوع', 'Back'));
}
function drawFriends(wrap) {
  wrap.append(pageHead(L('الأصدقاء', 'Friends'), L('ابنِ شبكتك الدراسية', 'Build your study network')));
  wrap.append(h('div', { class: 'asx-home' }, backBtn()));
  const tabs = [['friends', L('أصدقائي', 'My friends')], ['requests', L('الطلبات', 'Requests')],
                ['discover', L('اكتشف', 'Discover')], ['invites', L('الدعوات', 'Invites')]];
  const seg = h('div', { class: 'asx-seg' }, ...tabs.map(([k, label]) => h('button', {
    class: 'asx-segbtn' + (fTab === k ? ' on' : ''), type: 'button', onclick: () => go('friends', k)
  }, label)));
  const content = h('div', { class: 'asx-home' }, h('div', { class: 'card small muted' }, L('جارٍ التحميل…', 'Loading…')));
  wrap.append(h('div', { class: 'asx-home' }, seg), content);
  if (fTab === 'discover') return drawDiscover(content);
  ensureSocial().then(() => {
    if (fTab === 'friends') return api().friends().then((rows) => fillFriends(content, rows || []));
    if (fTab === 'requests') return api().requests().then((rows) => fillRequests(content, rows || []));
    return api().invites().then((x) => fillInvites(content, x));
  }).catch((e) => { content.textContent = ''; content.append(section(errMsg(e))); });
}
function fillFriends(content, rows) {
  content.textContent = '';
  if (!rows.length) return content.append(empty(L('لا يوجد أصدقاء بعد. ابحث عنهم من تبويب اكتشف.', 'No friends yet. Find them in Discover.')));
  rows.forEach((p) => content.append(person(p, presenceText(p), [
    act(L('محادثة', 'Message'), () => { ensureSocial().then(() => api().openChat({ id: p.user_id, name: p.display_name })); }, 'gold'),
    act(L('تحدٍّ', 'Challenge'), () => ensureSocial().then(() => api().askFriend(p.user_id)), 'gold'),
    act(L('سؤال', 'Question'), () => ensureSocial().then(() => api().askFriend(p.user_id))),
    act(L('إزالة', 'Remove'), () => {
      if (confirm(L('إزالة هذا الصديق؟', 'Remove this friend?'))) api().remove(p.user_id).then(redraw).catch((e) => { content.append(section(errMsg(e))); });
    }, 'ghost'),
    act(L('إبلاغ', 'Report'), () => {
      const r = prompt(L('سبب البلاغ (5 أحرف على الأقل)', 'Reason (at least 5 characters)'));
      if (r && r.trim().length >= 5) api().reportUser(p.user_id, r.trim()).then(() => { content.append(section(L('تم إرسال البلاغ', 'Report sent'))); }).catch((e) => { content.append(section(errMsg(e))); });
    }, 'ghost')
  ])));
}
function fillRequests(content, rows) {
  content.textContent = '';
  const inc = rows.filter((r) => r.direction === 'incoming');
  const out = rows.filter((r) => r.direction === 'outgoing');
  content.append(h('b', null, L('واردة', 'Incoming')));
  if (!inc.length) content.append(empty(L('لا توجد طلبات واردة', 'No incoming requests')));
  inc.forEach((r) => content.append(person(r, null, [
    act(L('قبول', 'Accept'), () => api().respond(r.friendship_id, true).then(redraw), 'gold'),
    act(L('رفض', 'Decline'), () => api().respond(r.friendship_id, false).then(redraw), 'ghost')
  ])));
  content.append(h('b', null, L('مرسلة', 'Sent')));
  if (!out.length) content.append(empty(L('لا توجد طلبات مرسلة', 'No sent requests')));
  out.forEach((r) => content.append(person(r, L('بانتظار الرد', 'Waiting for reply'), [
    act(L('إلغاء', 'Cancel'), () => api().cancel(r.friendship_id).then(redraw), 'ghost')
  ])));
}
function fillInvites(content, x) {
  content.textContent = '';
  const total = x.challenges.length + x.tribes.length;
  if (!total) return content.append(empty(L('لا توجد دعوات الآن', 'No invites right now')));
  x.challenges.forEach((c) => content.append(section(L('تحدٍّ مباشر', 'Head-to-head'),
    h('div', { class: 'small' }, c.title),
    h('div', { class: 'asx-actions' },
      act(L('قبول', 'Accept'), () => api().acceptChallenge(c.challenge_id).then(redraw), 'gold'),
      act(L('رفض', 'Decline'), () => api().declineChallenge(c.challenge_id).then(redraw), 'ghost')))));
  x.tribes.forEach((t) => content.append(section(L('دعوة قبيلة', 'Tribe invite'),
    h('div', { class: 'small' }, `${t.logo || '🦁'} ${t.name} · ${t.inviter_name || ''}`),
    h('div', { class: 'asx-actions' },
      act(L('قبول', 'Accept'), () => api().acceptTribe(t.tribe_id).then(redraw), 'gold'),
      act(L('رفض', 'Decline'), () => api().declineTribe(t.tribe_id).then(redraw), 'ghost')))));
}
function drawDiscover(content) {
  content.textContent = '';
  const input = h('input', { class: 'asx-search', maxlength: 40, placeholder: L('الاسم أو اسم المستخدم أو APEX ID', 'Name, username or APEX ID'), value: searchText });
  const results = h('div', { class: 'asx-home' });
  const note = h('div', { class: 'small muted' }, searchNote);
  const run = () => {
    searchText = input.value.trim();
    searchNote = '';
    if (searchText.length < 3) { searchNote = L('اكتب 3 أحرف على الأقل', 'Type at least 3 characters'); note.textContent = searchNote; return; }
    ensureSocial().then(() => api().search(searchText)).then((rows) => {
      results.textContent = '';
      if (!rows.length) results.append(empty(L('لا نتائج', 'No results')));
      rows.forEach((p) => results.append(person(p, null, [
        act(L('إضافة', 'Add'), () => api().addFriend(p.user_id).then(() => { searchNote = L('تم إرسال الطلب', 'Request sent'); redraw(); }), 'gold')
      ])));
    }).catch((e) => { note.textContent = errMsg(e); });
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
  content.append(h('div', { class: 'row', style: { gap: '8px' } }, input, act(L('بحث', 'Search'), run, 'gold')), note, results);
}

/* ---------- NOTIFICATIONS ---------- */
function notifText(n) {
  const who = n.actor_name || '';
  const map = {
    friend_request: L('أرسل لك طلب صداقة', 'sent you a friend request'),
    friend_accepted: L('قبل طلب صداقتك', 'accepted your friend request'),
    challenge_invite: L('دعاك لتحدٍّ', 'challenged you'),
    tribe_invite: L('دعاك للانضمام لقبيلة', 'invited you to a tribe'),
    tribe_request: L('طلب الانضمام لقبيلتك', 'asked to join your tribe'),
    tribe_accepted: L('تم قبولك في القبيلة', 'You were accepted to the tribe')
  };
  return `${who} ${map[n.kind] || ''}`.trim();
}
function notifTarget(n) {
  if (n.kind === 'friend_request') return () => go('friends', 'requests');
  if (n.kind === 'friend_accepted') return () => go('friends', 'friends');
  if (n.kind === 'challenge_invite') return () => openTab('challenges');
  return () => openTab('tribe');
}
function drawNotifs(wrap) {
  wrap.append(pageHead(L('الإشعارات', 'Notifications'), L('كل ما يخص مجتمعك في مكان واحد', 'Everything about your community in one place')));
  wrap.append(h('div', { class: 'asx-home' }, backBtn()));
  const box = h('div', { class: 'asx-home' }, h('div', { class: 'card small muted' }, L('جارٍ التحميل…', 'Loading…')));
  wrap.append(box);
  ensureSocial().then(() => api().notifications()).then((rows) => {
    box.textContent = '';
    const anyUnread = (rows || []).some((n) => !n.read_at);
    box.append(h('div', { class: 'row', style: { justifyContent: 'space-between', alignItems: 'center' } },
      h('b', null, L('آخر الإشعارات', 'Latest')),
      anyUnread ? act(L('تعليم الكل كمقروء', 'Mark all read'), () => api().readAll().then(redraw), 'ghost') : null));
    if (!rows || !rows.length) return box.append(empty(L('لا توجد إشعارات بعد', 'No notifications yet')));
    rows.forEach((n) => box.append(h('button', {
      class: 'asx-notif' + (n.read_at ? '' : ' unread'), type: 'button', onclick: notifTarget(n)
    },
      n.read_at ? null : h('span', { class: 'asx-dot' }),
      h('div', { class: 'grow' },
        h('div', null, notifText(n)),
        h('div', { class: 'small muted' }, new Date(n.created_at).toLocaleString(getLang() === 'ar' ? 'ar' : 'en-GB'))))));
  }).catch((e) => { box.textContent = ''; box.append(section(errMsg(e))); });
}

/* ---------- PROFILE ---------- */
function drawProfile(wrap) {
  wrap.append(pageHead(L('ملفي', 'My profile'), L('مستواك وإنجازاتك وتحدياتك', 'Your level, achievements and challenges')));
  wrap.append(h('div', { class: 'asx-home' }, backBtn()));
  const box = h('div', { class: 'asx-home' }, h('div', { class: 'card small muted' }, L('جارٍ التحميل…', 'Loading…')));
  wrap.append(box);
  ensureSocial().then(() => window.ApexSocial.home()).then((d) => {
    box.textContent = '';
    if (!d.signedIn) return box.append(guestCard());
    const list = d.chList || [];
    const finished = list.filter((c) => c.finished);
    const duelWins = (d.badges || []).filter((b) => b.badge === 'duel_win').length;
    box.append(hero(d));
    box.append(section(L('إحصائيات التحديات', 'Challenge stats'),
      h('div', { class: 'asx-kpis' },
        kpi(L('مكتملة', 'Done'), finished.length),
        kpi(L('فوز مواجهات', 'Duel wins'), duelWins),
        kpi(L('الشارات', 'Badges'), (d.badges || []).length))));
    box.append(tribeCard(d));
    box.append(section(L('آخر تحدياتي', 'Recent challenges'),
      ...(finished.length
        ? finished.slice(0, 5).map((c) => h('div', { class: 'small', style: { padding: '6px 0', borderBottom: '1px solid var(--asx-line)' } },
            h('b', null, c.title), ` · ${L('الدرجة', 'Score')}: ${c.my_score}`))
        : [empty(L('لم تكمل أي تحدٍّ بعد', 'No completed challenges yet'))])));
    box.append(achievementsCard(d));
    box.append(section(L('تعديل وخصوصية', 'Edit & privacy'),
      h('div', { class: 'asx-actions' },
        act(L('تعديل الملف', 'Edit profile'), () => openTab('profile'), 'gold'),
        act(L('الخصوصية', 'Privacy'), () => openTab('settings')))));
    box.append(soonCard(L('المواد المتميزة', 'Top subjects'), L('تظهر بعد تحديات في مواد مختلفة', 'Shown after challenges in different subjects')));
  }).catch((e) => { box.textContent = ''; box.append(section(errMsg(e))); });
}

/* ---------- LEADERBOARD ---------- */
function rankRow(rank, name, sub, value, isMe) {
  return h('div', { class: 'card asx-person' + (isMe ? ' me' : '') },
    h('div', { class: 'row', style: { gap: '10px', alignItems: 'center' } },
      h('b', { style: { width: '34px' } }, `#${rank}`),
      h('div', { class: 'grow' },
        h('b', null, name || '—'),
        ...(sub ? [h('div', { class: 'small muted', dir: 'ltr' }, sub)] : [])),
      h('b', { class: 'asx-val' }, String(value))));
}
function podium(items, unit) {
  return h('div', { class: 'asx-podium' }, ...items.slice(0, 3).map((r, i) =>
    h('div', { class: 'asx-pod' + (i === 0 ? ' first' : '') },
      h('div', { class: 'asx-pod-rank' }, `#${i + 1}`),
      h('b', { class: 'small' }, r.name || '—'),
      h('div', { class: 'small muted' }, `${r.value} ${unit}`))));
}
function periodBtns() {
  return h('div', { class: 'asx-seg', style: { gridTemplateColumns: '1fr 1fr' } },
    h('button', { class: 'asx-segbtn' + (bDays === 7 ? ' on' : ''), type: 'button', onclick: () => { bDays = 7; redraw(); } }, L('أسبوعي', 'Weekly')),
    h('button', { class: 'asx-segbtn' + (bDays === 30 ? ' on' : ''), type: 'button', onclick: () => { bDays = 30; redraw(); } }, L('شهري', 'Monthly')));
}
function drawBoard(wrap) {
  wrap.append(pageHead(L('لوحة الترتيب', 'Leaderboard'), L('تنافس مع أصدقائك وقبيلتك', 'Compete with friends and your tribe')));
  wrap.append(h('div', { class: 'asx-home' }, backBtn()));
  const tabs = [['friends', L('الأصدقاء', 'Friends')], ['tribes', L('القبائل', 'Tribes')],
                ['improve', L('التحسّن', 'Improvement')], ['soon', L('المزيد', 'More')]];
  const seg = h('div', { class: 'asx-seg' }, ...tabs.map(([k, label]) => h('button', {
    class: 'asx-segbtn' + (bTab === k ? ' on' : ''), type: 'button', onclick: () => { bTab = k; redraw(); }
  }, label)));
  const content = h('div', { class: 'asx-home' }, h('div', { class: 'card small muted' }, L('جارٍ التحميل…', 'Loading…')));
  wrap.append(h('div', { class: 'asx-home' }, seg), content);
  ensureSocial().then(() => fillBoard(content)).catch((e) => { content.textContent = ''; content.append(section(errMsg(e))); });
}
function fillBoard(content) {
  const A = window.ApexSocial.api;
  content.textContent = '';
  if (bTab === 'soon') {
    return content.append(
      soonCard(L('ترتيب الطلاب', 'All students'), L('الترتيب العام بين كل الطلاب سيظهر هنا', 'The global ranking of all students will appear here')),
      soonCard(L('ترتيب المجموعات', 'Groups ranking'), L('ترتيب المجموعات الدراسية سيظهر هنا', 'Study groups ranking will appear here')),
      soonCard(L('الترتيب الموسمي والكؤوس', 'Seasons & trophies'), L('المواسم والكؤوس ستظهر هنا', 'Seasons and trophies will appear here')));
  }
  if (bTab === 'friends') {
    return Promise.all([A.league(bDays), window.ApexSocial.home()]).then(([rows, d]) => {
      const meId = d && d.me && d.me.id;
      content.textContent = '';
      content.append(periodBtns());
      if (!rows || !rows.length) return content.append(empty(L('لا توجد نقاط بعد', 'No points yet')));
      content.append(podium(rows.map((r) => ({ name: r.display_name, value: r.points })), L('نقطة', 'pts')));
      rows.forEach((r, i) => content.append(rankRow(i + 1, r.display_name, r.username ? '@' + r.username : '', r.points, r.user_id === meId)));
    });
  }
  if (bTab === 'tribes') {
    return A.tribeRanking(bDays).then((rows) => {
      content.textContent = '';
      content.append(periodBtns());
      if (!rows || !rows.length) return content.append(empty(L('لا توجد قبائل بعد', 'No tribes yet')));
      content.append(podium(rows.map((r) => ({ name: `${r.logo || '🦁'} ${r.name}`, value: r.points })), L('نقطة', 'pts')));
      rows.forEach((r, i) => content.append(rankRow(i + 1, `${r.logo || '🦁'} ${r.name}`, `${r.member_count} ${L('عضو', 'members')}`, r.points, false)));
    });
  }
  // improvement: change from first to latest challenge in a subject
  const subj = h('input', { class: 'asx-search', maxlength: 60, placeholder: L('المادة (اختياري)', 'Subject (optional)'), value: bSubj });
  const out = h('div', { class: 'asx-home' });
  const run = () => {
    bSubj = subj.value.trim();
    out.textContent = '';
    A.improvement(bSubj).then((rows) => {
      if (!rows || !rows.length) return out.append(empty(L('يظهر التحسّن بعد أن تكمل تحديين على الأقل', 'Improvement shows after two completed challenges')));
      rows.forEach((r, i) => {
        const dlt = r.delta || 0;
        out.append(rankRow(i + 1, r.display_name, `${r.first_pct}% → ${r.last_pct}%`, `${dlt >= 0 ? '+' : ''}${dlt}`, false));
      });
    }).catch((e) => { out.append(section(errMsg(e))); });
  };
  subj.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
  content.append(h('div', { class: 'row', style: { gap: '8px' } }, subj, act(L('عرض', 'Show'), run, 'gold')), out);
  run();
  return Promise.resolve();
}

/* ---------- ENTRY ---------- */
function draw(wrap) {
  if (view === 'friends') return drawFriends(wrap);
  if (view === 'notifs') return drawNotifs(wrap);
  if (view === 'profile') return drawProfile(wrap);
  if (view === 'board') return drawBoard(wrap);
  wrap.append(h('div', { class: 'asx-home' }, h('div', { class: 'card small muted' }, L('جارٍ التحميل…', 'Loading…'))));
  ensureSocial().then(() => window.ApexSocial.home()).then((d) => {
    wrap.textContent = '';
    if (view !== 'home') return redraw();
    drawHome(wrap, d);
  }).catch(() => { wrap.textContent = ''; wrap.append(errBox()); });
}
function render(root) {
  injectCss();
  mount = h('div');
  root.append(mount);
  draw(mount);
}
};
__d['js/features/profile/profile.js'] = function(exports){'use strict';
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
// "My account": account + Google placeholder, full student file, and an AI daily report that finds weak points
// and maps every wrong flashcard / exam question back to the document page it most likely comes from.
// Page mapping is local and offline (reads the search index of each file); only the daily report text uses the AI (on click).
const db = __r('js/database/db.js');
const { h, esc, download } = __r('js/services/utils.js');
const { t, getLang } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { pageHead, toast, emptyState, progressBar, tabs, modal } = __r('js/components/ui.js');
const { getPrefs, setPref } = __r('js/services/prefs.js');
const { barChart, lineChart } = __r('js/components/charts.js');
const { go } = __r('js/router.js');
const { retention } = __r('js/services/srs.js');
const S = __r('js/services/stats-calc.js');
const ai = __r('js/services/ai-generate.js');

const L = (a, e) => (getLang() === 'ar' ? a : e);
const DAY = 86400000;
const INDEXABLE = ['pdf', 'pptx'];
const sigOf = (d) => `v1|${d.blobId}|${d.size || 0}|${d.kind}`;
const normT = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const STOP = new Set(('هذا هذه ذلك تلك التي الذي الذين على الى إلى من في عن مع أن إن ان كان كانت يكون تكون ما هو هي هم قد لا لم لن كل بعد قبل بين حتى او أو ثم عند عندما هناك ايضا أيضا the and for that with from this are was were has have not but can which what when into than then they them their its you your').split(' ').map(normT));
const clip = (s, n = 140) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const fmtMin = (ms) => { const m = Math.round((ms || 0) / 60000); return m >= 60 ? `${Math.floor(m / 60)}${L('س', 'h')} ${m % 60}${L('د', 'm')}` : `${m}${L('د', 'm')}`; };
const pctOf = (a, b) => (b ? Math.round(100 * a / b) : 0);
const plain = (html) => { try { return (new DOMParser().parseFromString(String(html || ''), 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim(); } catch (e) { return String(html || '').replace(/<[^>]*>/g, ' '); } };
const clozeText = (s) => String(s || '').replace(/\{\{c\d+::([\s\S]*?)(?:::[\s\S]*?)?\}\}/g, '$1');
const cardText = (c) => Object.entries(c.fields || {}).filter(([k]) => k !== 'extra').map(([, v]) => clozeText(plain(v))).join(' — ');
const questionText = (q) => {
  const stem = q.type === 'blank' ? String(q.text || '').replace(/\[\[([^\]|]*)[^\]]*\]\]/g, '$1') : String(q.text || '');
  const ans = q.type === 'mcq' ? (q.options || [])[q.correct] : q.type === 'short' ? (q.answers || []).join(' ') : '';
  return `${stem} ${ans || ''}`.trim();
};
const kvGet = (k, fb) => db.kvGet('stats', k, fb).catch(() => fb);

// ---------- source of an item: stored (docId/page) or written in the "source" line of highlight cards/questions ----------
function srcFromText(txt, docs) {
  const s = plain(txt); const m = s.match(/^(?:[^:：\n]{1,20}[:：]\s*)?(.+?)\s*[—–]\s*\D{0,12}(\d{1,4})\s*$/);
  if (!m) return null; const name = m[1].trim(); const d = docs.find((x) => x.name === name);
  return d ? { docId: d.id, page: Number(m[2]) } : null;
}

// ---------- offline page locator: IDF-weighted word overlap against the per-page text of the files ----------
function makePool(rows, docs) {
  const byId = new Map(docs.map((d) => [d.id, d])); const out = [];
  for (const r of rows) {
    const d = byId.get(r.id); if (!d || !INDEXABLE.includes(d.kind) || !Array.isArray(r.pages)) continue;
    r.pages.forEach((txt, i) => { if (txt && String(txt).length > 20) out.push({ docId: d.id, docName: d.name, subjectId: d.subjectId || null, page: i + 1, n: normT(txt), raw: String(txt) }); });
  }
  return out;
}
const toks = (s) => [...new Set(normT(s).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3 && !STOP.has(w)))].slice(0, 26);
function locate(text, pool) {
  const tk = toks(text); if (tk.length < 2 || !pool.length) return [];
  const idf = tk.map((w) => { let df = 0; for (const p of pool) if (p.n.includes(w)) df++; return Math.log(1 + pool.length / (1 + df)); });
  const total = idf.reduce((a, b) => a + b, 0) || 1; const scored = [];
  for (const p of pool) {
    let s = 0, hits = 0, first = -1;
    tk.forEach((w, i) => { const k = p.n.indexOf(w); if (k >= 0) { s += idf[i]; hits++; if (first < 0 || k < first) first = k; } });
    if (hits >= 2) scored.push({ p, s, first });
  }
  scored.sort((a, b) => b.s - a.s);
  return scored.slice(0, 3).map((x) => ({ docId: x.p.docId, docName: x.p.docName, subjectId: x.p.subjectId, page: x.p.page, conf: Math.round(100 * x.s / total), snippet: clip(x.p.raw.slice(Math.max(0, x.first - 30), x.first + 150), 130) })).filter((x) => x.conf >= 30);
}

async function indexMissing(docs, rows, onProg, cancelled) {
  const { indexDocument } = __r('js/features/search/search.js'); const have = new Map(rows.map((r) => [r.id, r]));
  const todo = docs.filter((d) => INDEXABLE.includes(d.kind) && d.blobId && (!have.has(d.id) || have.get(d.id).sig !== sigOf(d))); let i = 0;
  for (const d of todo) {
    if (cancelled()) break; onProg(i, todo.length, d); let pages = []; let err = false;
    try { pages = await indexDocument(d, cancelled); if (pages === null) { if (cancelled()) break; pages = []; err = true; } } catch (e) { pages = []; err = true; }
    const row = { id: d.id, sig: sigOf(d), name: d.name, kind: d.kind, pages, err, at: Date.now() };
    try { await db.put('search_index', row); } catch (e) { /* storage full */ }
    have.set(d.id, row); i++;
  }
  return [...have.values()];
}
const missingDocs = (docs, rows) => { const have = new Map(rows.map((r) => [r.id, r])); return docs.filter((d) => INDEXABLE.includes(d.kind) && d.blobId && (!have.has(d.id) || have.get(d.id).sig !== sigOf(d))); };

// ---------- analysis of everything the student did ----------
async function analyze() {
  const g = (s) => db.getAll(s).catch(() => []);
  const [subjects, docs, cards, reviews, exams, questions, attempts, sessions, tasks, pomos, rows] = await Promise.all(['subjects', 'documents', 'cards', 'reviews', 'exams', 'questions', 'attempts', 'sessions', 'tasks', 'pomodoros', 'search_index'].map(g));
  const now = Date.now(); const ymd = S.ymdOf(now); const t7 = now - 7 * DAY; const pool = makePool(rows, docs);
  const docById = new Map(docs.map((d) => [d.id, d]));
  const resolve = (text, hint) => {
    if (hint && hint.docId && hint.page && docById.has(hint.docId)) { const d = docById.get(hint.docId); return { docId: d.id, docName: d.name, subjectId: d.subjectId || null, page: Number(hint.page), method: 'source', conf: 100, cands: [] }; }
    const c = locate(text, pool); return c.length ? { ...c[0], method: 'estimate', cands: c } : null;
  };

  // weak flashcards: lapses + "Again" answers
  const rvBy = new Map(); for (const r of reviews) { if (!rvBy.has(r.cardId)) rvBy.set(r.cardId, []); rvBy.get(r.cardId).push(r); }
  const byNote = new Map();
  for (const c of cards) {
    const again = (rvBy.get(c.id) || []).filter((r) => r.rating === 1); if (!again.length && !(c.lapses > 0)) continue;
    const again7 = again.filter((r) => r.ts >= t7).length; const againToday = again.filter((r) => S.ymdOf(r.ts) === ymd).length;
    const score = (c.lapses || 0) * 3 + again7 * 2 + againToday * 2 + (c.ease && c.ease < 2000 ? 1 : 0) + Math.min(again.length, 5) * 0.5;
    const it = { kind: 'card', id: c.id, text: cardText(c), lapses: c.lapses || 0, again: again.length, again7, againToday, score, hint: c.docId ? { docId: c.docId, page: c.page } : srcFromText((c.fields || {}).extra, docs) };
    const k = c.noteId || c.id; if (!byNote.has(k) || byNote.get(k).score < score) byNote.set(k, it);
  }
  const weakCards = [...byNote.values()].sort((a, b) => b.score - a.score).slice(0, 12);
  weakCards.forEach((x) => { x.res = resolve(x.text, x.hint); });

  // weak exam questions: from every attempt
  const qb = new Map(questions.map((q) => [q.id, q])); const qm = new Map();
  for (const a of attempts) {
    const snap = new Map((a.snapshot || []).map((q) => [q.id, q])); const wToday = S.ymdOf(a.ts) === ymd;
    for (const d of a.detail || []) {
      const q = qb.get(d.qid) || snap.get(d.qid); if (!q) continue;
      const e = qm.get(d.qid) || { kind: 'question', id: d.qid, q, seen: 0, wrong: 0, wrong7: 0, wrongToday: 0, last: 0, examTitle: '' };
      e.seen++;
      if (d.correct !== true) { e.wrong++; if (a.ts >= t7) e.wrong7++; if (wToday) e.wrongToday++; if (a.ts >= e.last) { e.last = a.ts; e.examTitle = a.title || ''; e.attemptId = a.id; } }
      qm.set(d.qid, e);
    }
  }
  const weakQs = [...qm.values()].filter((e) => e.wrong > 0).map((e) => ({ ...e, text: questionText(e.q), score: e.wrong * 2 + e.wrong7 + e.wrongToday * 2 + e.wrong / e.seen }))
    .sort((a, b) => b.score - a.score).slice(0, 12);
  weakQs.forEach((x) => { const q = x.q; x.res = resolve(`${x.text} ${q.explanation && !srcFromText(q.explanation, docs) ? q.explanation : ''}`, q.docId && q.page ? { docId: q.docId, page: q.page } : srcFromText(q.explanation, docs)); });

  // weakest pages (doc + page) from all resolved items
  const pm = new Map();
  for (const x of [...weakCards, ...weakQs]) {
    if (!x.res) continue; const k = `${x.res.docId}|${x.res.page}`;
    const e = pm.get(k) || { docId: x.res.docId, docName: x.res.docName, page: x.res.page, cards: 0, questions: 0, score: 0 };
    if (x.kind === 'card') e.cards++; else e.questions++; e.score += x.score; pm.set(k, e);
  }
  const pageMap = [...pm.values()].sort((a, b) => b.score - a.score).slice(0, 8);

  const subjStats = subjects.map((s) => {
    const at = attempts.filter((a) => a.subjectId === s.id); let seen = 0, wrong = 0;
    for (const e of qm.values()) if (e.q.subjectId === s.id) { seen += e.seen; wrong += e.wrong; }
    const ss = sessions.filter((x) => x.subjectId === s.id);
    return { id: s.id, name: s.name, attempts: at.length, examAvg: at.length ? Math.round(S.avg(at.map((a) => (a.total ? 100 * a.score / a.total : 0)))) : null,
      seen, wrongRate: seen ? pctOf(wrong, seen) : null, studyMs: S.totalStudyMs(ss), study7Ms: S.totalStudyMs(ss.filter((x) => x.start >= t7)), progress: S.subjectProgress(s.id, docs, tasks),
      docs: docs.filter((d) => d.subjectId === s.id && d.kind !== 'cover').length, weakCards: weakCards.filter((c) => c.res && c.res.subjectId === s.id).length };
  });

  const dayMap = S.msByDate(sessions); const days14 = S.dailySeries(sessions, 14, ymd); const study7 = days14.slice(-7).reduce((a, x) => a + x.ms, 0);
  const rToday = reviews.filter((r) => S.ymdOf(r.ts) === ymd); const aToday = attempts.filter((a) => S.ymdOf(a.ts) === ymd);
  const series = S.examSeries(attempts); const st = S.streaks(S.activeDates(sessions, reviews, attempts), ymd);
  const kinds = {}; docs.forEach((d) => { if (d.kind !== 'cover') kinds[d.kind] = (kinds[d.kind] || 0) + 1; });
  const ret = retention(reviews);
  return {
    ymd, now, subjects: subjStats, weakCards, weakQs, pageMap, docs, rows, missing: missingDocs(docs, rows), series, days14,
    today: { studyMs: dayMap[ymd] || 0, reviews: rToday.length, again: rToday.filter((r) => r.rating === 1).length, exams: aToday.length, wrongQs: weakQs.reduce((a, x) => a + x.wrongToday, 0) },
    last7: { studyMs: study7, activeDays: days14.slice(-7).filter((x) => x.ms > 0).length, examAvg: (() => { const x = series.filter((s) => s.ts >= t7).map((s) => s.pct); return x.length ? Math.round(S.avg(x)) : null; })() },
    history: { sessions, reviews, attempts, tasks, pomos, cards, questions, exams, subjects, docs },
    totals: { studyMs: S.totalStudyMs(sessions), streak: st, cards: cards.length, due: cards.filter((c) => c.state !== 'new' && c.due <= now).length, mature: cards.filter((c) => (c.interval || 0) >= 21).length,
      reviews: reviews.length, retention: ret == null ? null : Math.round(ret * 100), attempts: attempts.length, examAvg: series.length ? Math.round(S.avg(series.map((s) => s.pct))) : null, bestExam: series.length ? Math.max(...series.map((s) => s.pct)) : null,
      docs: docs.filter((d) => d.kind !== 'cover').length, kinds, questions: questions.length, exams: exams.length, tasksDone: tasks.filter((x) => x.done).length, tasks: tasks.length, pomos: pomos.length }
  };
}

// ---------- profile (stored locally, included in backups) ----------
const PROFILE_KEY = 'profile';
async function loadProfile() { const p = await kvGet(PROFILE_KEY, null); return { name: getPrefs().userName || '', college: '', level: '', goal: '', ...(p || {}) }; }

// ---------- AI daily report ----------
const REPORT_PREFIX = 'apexReport:'; const REPORT_INDEX = 'apexReports';
const REPORT_SYSTEM = 'You are a kind, precise study coach for a university medical student. You analyse ONLY the JSON data you are given. Never invent numbers, pages, subjects or facts. Reply with ONE valid JSON object and nothing else.';
const creds = () => ai.featureCreds ? ai.featureCreds('study-report') : { provider: ai.getProvider(), apiKey: ai.getKey(ai.getProvider()), model: ai.getModel(ai.getProvider()) };
const errMsg = (e) => (e && /[\u0600-\u06FF]/.test(e.message || '') ? e.message : t({ network: 'ai_err_network', auth: 'ai_err_auth', rate: 'ai_err_rate', nosrc: 'ai_err_nosrc', model: 'ai_err_model', notext: 'ai_err_notext', parse: 'ai_err_parse', nokey: 'ai_err_auth', size: 'ai_err_generic', consent: 'ai_err_generic' }[e.code] || 'ai_err_generic', { msg: e.message }));
const online = () => navigator.onLine !== false;

function payloadOf(A, prof) {
  const lite = (x, rid) => {
    const o = { id: rid, text: clip(x.text, 170) };
    if (x.kind === 'card') Object.assign(o, { lapses: x.lapses, again_total: x.again, again_last7d: x.again7, again_today: x.againToday });
    else Object.assign(o, { wrong: x.wrong, seen: x.seen, wrong_last7d: x.wrong7, wrong_today: x.wrongToday, exam: x.examTitle });
    if (x.res && x.res.method === 'source') o.known_page = { doc: x.res.docName, page: x.res.page };
    else if (x.res) o.candidates = x.res.cands.map((c) => ({ doc: c.docName, page: c.page, snippet: clip(c.snippet, 100) }));
    return o;
  };
  return {
    date: A.ymd, student: { name: prof.name || undefined, level: prof.level || undefined, goal: prof.goal || undefined },
    goals: { daily_study_min: getPrefs().dailyStudyGoalMin, daily_reviews: getPrefs().dailyReviewGoal },
    today: { study_min: Math.round(A.today.studyMs / 60000), card_reviews: A.today.reviews, card_again: A.today.again, exams_taken: A.today.exams, questions_wrong: A.today.wrongQs },
    last7days: { study_min: Math.round(A.last7.studyMs / 60000), active_days: A.last7.activeDays, exam_avg_pct: A.last7.examAvg },
    overall: { streak_days: A.totals.streak.current, retention_pct: A.totals.retention, exam_avg_pct: A.totals.examAvg, cards_due: A.totals.due },
    subjects: A.subjects.filter((s) => s.attempts || s.studyMs || s.weakCards).map((s) => ({ name: s.name, exam_avg_pct: s.examAvg, wrong_rate_pct: s.wrongRate, study_min_7d: Math.round(s.study7Ms / 60000), progress_pct: s.progress, weak_cards: s.weakCards })),
    weak_cards: A.weakCards.slice(0, 8).map((x, i) => lite(x, 'c' + (i + 1))),
    weak_questions: A.weakQs.slice(0, 8).map((x, i) => lite(x, 'q' + (i + 1)))
  };
}
const idMap = (A) => { const m = new Map(); A.weakCards.slice(0, 8).forEach((x, i) => m.set('c' + (i + 1), x)); A.weakQs.slice(0, 8).forEach((x, i) => m.set('q' + (i + 1), x)); return m; };

function parseObj(raw) {
  const s = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''); const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) throw new ai.AiError('parse', 'no JSON object in reply');
  try { const o = JSON.parse(s.slice(a, b + 1)); if (o && typeof o === 'object' && !Array.isArray(o)) return o; } catch (e) { /* fall through */ }
  throw new ai.AiError('parse', 'bad JSON in reply');
}
const str = (x, n = 400) => clip(typeof x === 'string' ? x : '', n);
const strs = (x, n, m = 200) => (Array.isArray(x) ? x.map((y) => str(y, m)).filter(Boolean).slice(0, n) : []);

async function generateReport(A, prof, status) {
  const c = creds(); const ids = idMap(A); const payload = payloadOf(A, prof);
  const lang = getLang() === 'ar' ? 'Arabic (clear, warm, simple wording a student understands)' : 'English';
  const prompt = `Write today's study report for this student, in ${lang}.\nReturn one JSON object with exactly these keys:\n{"headline":"one short sentence","mood":"good|ok|low","summary":"2-3 sentences: today compared with the last 7 days","weak_points":[{"topic":"specific weak topic (max 8 words)","why":"what the data shows","advice":"one concrete action","evidence":["c1","q2"]}],"page_fixes":[{"id":"c1","page":12}],"plan_today":["3-5 short concrete steps for today"],"tomorrow_focus":"one sentence","encouragement":"one short sentence"}\nRules: at most 4 weak_points; every evidence id must exist in the data; page_fixes only for items that have "candidates" and "page" must be one of that item's candidate pages (pick the page whose snippet best matches the item, omit if unsure); items with "known_page" are already certain; never invent data; if there is little data say so honestly and give a gentle starting plan.\n\nDATA:\n${JSON.stringify(payload)}`;
  let obj = null; let lastErr = null;
  for (let k = 0; k < 2 && !obj; k++) {
    status.textContent = t('ai_working');
    try { obj = parseObj(await ai.callModel({ ...c, system: REPORT_SYSTEM, maxTokens: 2500, prompt })); } catch (e) { lastErr = e; if (e.code !== 'parse') throw e; }
  }
  if (!obj) throw lastErr;
  const fixes = {};
  for (const f of Array.isArray(obj.page_fixes) ? obj.page_fixes : []) {
    const it = ids.get(f && f.id); const p = Number(f && f.page);
    if (it && it.res && it.res.method === 'estimate' && it.res.cands.some((x) => x.page === p)) fixes[f.id] = it.res.cands.find((x) => x.page === p);
  }
  const refs = {};
  for (const [rid, it] of ids) { const r = fixes[rid] || it.res; refs[rid] = { kind: it.kind, text: clip(it.text, 90), doc: r ? r.docName : null, docId: r ? r.docId : null, page: r ? r.page : null, certain: !!(it.res && it.res.method === 'source'), ai: !!fixes[rid] }; }
  const known = new Set(ids.keys());
  const report = {
    headline: str(obj.headline, 160), mood: ['good', 'ok', 'low'].includes(obj.mood) ? obj.mood : 'ok', summary: str(obj.summary, 700),
    weak_points: (Array.isArray(obj.weak_points) ? obj.weak_points : []).slice(0, 4).map((w) => ({ topic: str(w && w.topic, 100), why: str(w && w.why, 320), advice: str(w && w.advice, 260), evidence: strs(w && w.evidence, 6, 8).filter((x) => known.has(x)) })).filter((w) => w.topic),
    plan_today: strs(obj.plan_today, 6, 220), tomorrow_focus: str(obj.tomorrow_focus, 240), encouragement: str(obj.encouragement, 200)
  };
  const rec = { date: A.ymd, createdAt: Date.now(), model: `${c.provider}/${c.model}`, report, refs };
  await db.kvSet('stats', REPORT_PREFIX + A.ymd, rec);
  const list = (await kvGet(REPORT_INDEX, [])).filter((d) => d !== A.ymd); list.unshift(A.ymd); await db.kvSet('stats', REPORT_INDEX, list.slice(0, 60));
  return rec;
}

// ---------- UI pieces ----------
const kpi = (label, value, sub) => h('div', { class: 'card pf-kpi' }, h('div', { class: 'stat' }, h('b', null, value), h('span', null, label)), sub ? h('div', { class: 'small muted' }, sub) : null);
const section = (title, ic, ...kids) => h('div', { class: 'card mb' }, h('div', { class: 'card-title' }, h('span', { class: 'ic', html: icon(ic) }), h('h3', null, title)), ...kids);
const openDoc = (docId, page) => go(`library/doc/${docId}?page=${page}`);

function pageChip(res, over) {
  if (!res && !over) return h('span', { class: 'chip warn' }, L('الصفحة غير محددة', 'Page unknown'));
  const r = over || res; const certain = over ? over.certain : res.method === 'source';
  return h('div', { class: 'row wrap gap-s' },
    h('button', { class: 'btn small secondary', type: 'button', onclick: () => openDoc(r.docId, r.page), html: icon('file') + `<span>${esc(clip(r.docName || r.doc, 34))} — ${L('ص', 'p.')} ${r.page}</span>` }),
    h('span', { class: 'chip ' + (certain ? 'ok' : '') }, certain ? L('مصدر مؤكد', 'Confirmed') : over && over.ai ? L('تقدير AI', 'AI estimate') : `${L('تقدير', 'Estimate')} ${res && res.conf != null ? res.conf + '%' : ''}`));
}
function itemRow(x, over) {
  const card = x.kind === 'card';
  const meta = card
    ? [x.lapses ? h('span', { class: 'chip err' }, `${L('نسيتها', 'Lapses')} ${x.lapses}`) : null, x.again7 ? h('span', { class: 'chip warn' }, `${L('"مرة أخرى" هذا الأسبوع', 'Again this week')} ${x.again7}`) : null, x.againToday ? h('span', { class: 'chip err' }, `${L('اليوم', 'Today')} ${x.againToday}`) : null]
    : [h('span', { class: 'chip err' }, `${L('أخطأت', 'Wrong')} ${x.wrong}/${x.seen}`), x.examTitle ? h('span', { class: 'chip' }, clip(x.examTitle, 28)) : null, x.wrongToday ? h('span', { class: 'chip err' }, L('اليوم', 'Today')) : null];
  return h('div', { class: 'pf-item' }, h('div', { class: 'row wrap gap-s mb-s' }, h('span', { class: 'chip' }, card ? L('بطاقة', 'Card') : L('سؤال امتحان', 'Exam question')), ...meta),
    h('div', { class: 'pf-text', dir: 'auto' }, clip(x.text, 220)), h('div', { class: 'mt-s' }, pageChip(x.res, over)));
}

function indexBanner(A, onDone) {
  if (!A.missing.length) return null;
  const status = h('div', { class: 'small muted mt-s' }); const bar = h('div', { class: 'mt-s', hidden: true }); let stop = false;
  const btn = h('button', { class: 'btn', type: 'button', html: icon('search') + `<span>${L('تحليل الملفات الآن', 'Analyse files now')}</span>`, onclick: async () => {
    btn.disabled = true; bar.hidden = false;
    try {
      await indexMissing(A.docs, A.rows, (i, n, d) => { status.textContent = `${L('جاري قراءة', 'Reading')} ${clip(d.name, 30)} (${i + 1}/${n})`; bar.textContent = ''; bar.append(progressBar(100 * i / n)); }, () => stop);
      toast(L('اكتمل تحليل الملفات', 'Files analysed'), 'ok'); onDone();
    } catch (e) { console.error(e); status.textContent = String(e.message || e); btn.disabled = false; }
  } });
  return h('div', { class: 'banner mb' }, h('div', { class: 'bold mb-s' }, L(`لربط الأخطاء بالصفحات بدقة يلزم قراءة ${A.missing.length} ملف مرة واحدة`, `To map mistakes to pages, ${A.missing.length} file(s) must be read once`)),
    h('div', { class: 'small muted mb-s' }, L('تتم القراءة داخل جهازك بدون إنترنت، وتُحفظ للمرات القادمة (ويستفيد منها البحث أيضاً).', 'Runs on your device, offline, and is saved for next time (search uses it too).')), btn, status, bar);
}

// ---------- tabs ----------
function accountTab(root, A, prof, redraw) {
  const name = h('input', { value: prof.name, placeholder: L('اسمك', 'Your name'), maxlength: 60 });
  const college = h('input', { value: prof.college, placeholder: L('الكلية / الجامعة', 'College / university'), maxlength: 80 });
  const level = h('input', { value: prof.level, placeholder: L('الدفعة / السنة الدراسية', 'Batch / year'), maxlength: 60 });
  const goal = h('textarea', { rows: 2, placeholder: L('هدفي من الدراسة (مثال: اجتياز امتحان نهاية الفصل بتقدير جيد جداً)', 'My goal'), maxlength: 240 }); goal.value = prof.goal;
  const initial = (prof.name || '?').trim().charAt(0).toUpperCase() || '?';
  const field = (label, el) => h('div', { class: 'field' }, h('label', null, label), el);
  root.append(
    h('div', { class: 'card mb' }, h('div', { class: 'row pf-head' }, h('div', { class: 'pf-avatar' }, initial), h('div', { class: 'grow' }, h('h2', null, prof.name || L('طالب APEX 27', 'APEX 27 student')),
      h('div', { class: 'small muted' }, [prof.college, prof.level].filter(Boolean).join(' · ') || L('أكمل بياناتك بالأسفل', 'Complete your details below')))),
      h('div', { class: 'grid cols-2 mt' }, field(L('الاسم', 'Name'), name), field(L('الكلية / الجامعة', 'College'), college), field(L('الدفعة / السنة', 'Batch / year'), level)), field(L('هدفي', 'My goal'), goal),
      h('div', { class: 'row mt' }, h('button', { class: 'btn', type: 'button', html: icon('check') + `<span>${t('save')}</span>`, onclick: async () => {
        const p = { name: name.value.trim(), college: college.value.trim(), level: level.value.trim(), goal: goal.value.trim() };
        await db.kvSet('stats', PROFILE_KEY, p); await setPref('userName', p.name); toast(t('saved'), 'ok'); redraw('account');
      } }))),
    h('div', { class: 'card mb' }, h('div', { class: 'pf-top' }, h('div', { class: 'pf-google', html: '<svg viewBox="0 0 48 48" width="26" height="26" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.3 5.7c4.3-4 6.9-9.9 7-17.1z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2 1.4-4.7 2.3-8.6 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>' }),
      h('div', { class: 'grow' }, h('b', null, L('الربط بحساب Google', 'Link your Google account')), h('div', { class: 'small muted' }, L('سجّل الدخول لتفعيل الأصدقاء والملف الاجتماعي. بياناتك الدراسية تبقى على جهازك.', 'Sign in to enable friends and your social profile. Your study data stays on this device.'))),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => (window.apexSocialAccount ? window.apexSocialAccount() : toast(L('تعذّر فتح ربط الحساب، حدّث الصفحة', 'Could not open account linking, reload the page'), 'err')), html: `<span>${L('ربط', 'Link')}</span>` }))),
    h('div', { class: 'card' }, h('div', { class: 'small muted' }, L('بياناتك محفوظة داخل جهازك فقط ويمكنك نسخها احتياطياً من صفحة "النسخ الاحتياطي".', 'Your data stays on this device; back it up from the Backup page.')))
  );
}

function fileTab(root, A, prof, redraw) {
  const T = A.totals; const goalMin = getPrefs().dailyStudyGoalMin || 120; const revGoal = getPrefs().dailyReviewGoal || 50;
  const b = indexBanner(A, () => redraw('file')); if (b) root.append(b);
  root.append(h('div', { class: 'card mb' }, h('div', { class: 'row pf-head' }, h('div', { class: 'pf-avatar' }, (prof.name || '?').trim().charAt(0).toUpperCase() || '?'),
    h('div', { class: 'grow' }, h('h2', null, prof.name || L('ملف الطالب', 'Student file')), h('div', { class: 'small muted' }, [prof.college, prof.level].filter(Boolean).join(' · ') || L('أضف بياناتك من تبويب "الملف الشخصي"', 'Add details in the Profile tab')),
      prof.goal ? h('div', { class: 'small mt-s', dir: 'auto' }, `🎯 ${prof.goal}`) : null),
    h('button', { class: 'btn ghost small', type: 'button', html: icon('download') + `<span>${L('تنزيل الملف', 'Download')}</span>`, onclick: () => exportFile(A, prof) }))));

  root.append(h('div', { class: 'grid auto mb' },
    kpi(L('إجمالي وقت الدراسة', 'Total study'), fmtMin(T.studyMs), `${L('آخر 7 أيام', 'Last 7 days')}: ${fmtMin(A.last7.studyMs)}`),
    kpi(L('أيام متتالية', 'Streak'), String(T.streak.current), `${L('أفضل رقم', 'Best')}: ${T.streak.best}`),
    kpi(L('البطاقات', 'Cards'), String(T.cards), `${L('مستحقة الآن', 'Due')}: ${T.due} · ${L('ناضجة', 'Mature')}: ${T.mature}`),
    kpi(L('نسبة الاحتفاظ', 'Retention'), T.retention == null ? '—' : T.retention + '%', `${T.reviews} ${L('مراجعة', 'reviews')}`),
    kpi(L('متوسط الامتحانات', 'Exam average'), T.examAvg == null ? '—' : T.examAvg + '%', T.attempts ? `${T.attempts} ${L('محاولة', 'attempts')} · ${L('الأفضل', 'Best')} ${T.bestExam}%` : L('لا توجد محاولات', 'No attempts yet')),
    kpi(L('المستندات', 'Documents'), String(T.docs), Object.entries(T.kinds).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(' · ') || '—'),
    kpi(L('بنك الأسئلة', 'Question bank'), String(T.questions), `${T.exams} ${L('امتحان', 'exams')}`),
    kpi(L('المهام', 'Tasks'), `${T.tasksDone}/${T.tasks}`, `${T.pomos} ${L('جلسة تركيز', 'focus sessions')}`)));

  root.append(section(L('هدف اليوم', "Today's goals"), 'timer',
    h('div', { class: 'mb' }, h('div', { class: 'row small mb-s' }, h('span', { class: 'grow' }, L('وقت الدراسة', 'Study time')), h('b', null, `${fmtMin(A.today.studyMs)} / ${goalMin}${L('د', 'm')}`)), progressBar(pctOf(A.today.studyMs / 60000, goalMin))),
    h('div', null, h('div', { class: 'row small mb-s' }, h('span', { class: 'grow' }, L('مراجعة البطاقات', 'Card reviews')), h('b', null, `${A.today.reviews} / ${revGoal}`)), progressBar(pctOf(A.today.reviews, revGoal), 'ok'))));

  root.append(section(L('الدراسة في آخر 14 يوماً', 'Study, last 14 days'), 'stats', barChart(A.days14.map((d) => ({ label: d.date.slice(5), value: Math.round(d.ms / 60000) })), { label: L('دقائق', 'Minutes'), unit: L(' د', ' min') })));

  const subj = A.subjects;
  root.append(section(L('المواد', 'Subjects'), 'library', subj.length ? h('div', { style: { overflowX: 'auto' } }, h('table', { class: 't' },
    h('thead', null, h('tr', null, [L('المادة', 'Subject'), L('الوقت', 'Time'), L('التقدم', 'Progress'), L('الامتحانات', 'Exams'), L('نسبة الخطأ', 'Error rate'), L('بطاقات ضعيفة', 'Weak cards')].map((x) => h('th', null, x)))),
    h('tbody', null, subj.map((s) => h('tr', null, h('td', null, h('b', null, s.name), h('div', { class: 'small muted' }, `${s.docs} ${L('ملف', 'files')}`)), h('td', null, fmtMin(s.studyMs)),
      h('td', { style: { minWidth: '110px' } }, h('div', { class: 'small' }, s.progress + '%'), progressBar(s.progress)),
      h('td', null, s.examAvg == null ? '—' : s.examAvg + '%'), h('td', null, s.wrongRate == null ? '—' : h('span', { class: 'chip ' + (s.wrongRate >= 40 ? 'err' : s.wrongRate >= 25 ? 'warn' : 'ok') }, s.wrongRate + '%')), h('td', null, String(s.weakCards)))))))
    : h('p', { class: 'muted' }, L('أضف مواد من المكتبة لتظهر هنا.', 'Add subjects in the Library.'))));

  root.append(section(L('أداء الامتحانات', 'Exam performance'), 'exam', A.series.length > 1 ? lineChart(A.series.map((x, i) => ({ label: String(i + 1), value: x.pct })), { label: '%', unit: '%', max: 100 }) : h('p', { class: 'muted' }, A.series.length ? L('محاولة واحدة حتى الآن، أجرِ المزيد لترى المنحنى.', 'One attempt so far.') : L('لا توجد محاولات بعد.', 'No attempts yet.'))));

  root.append(section(L('أضعف الصفحات', 'Weakest pages'), 'file', A.pageMap.length ? h('div', null, A.pageMap.map((p) => h('div', { class: 'list-item', style: { cursor: 'pointer' }, onclick: () => openDoc(p.docId, p.page) },
    h('div', { class: 'grow' }, h('b', null, `${clip(p.docName, 40)} — ${L('ص', 'p.')} ${p.page}`), h('div', { class: 'small muted' }, `${p.cards} ${L('بطاقة', 'cards')} · ${p.questions} ${L('سؤال', 'questions')}`)), h('span', { class: 'chip err' }, L('راجعها', 'Review'))))) :
    h('p', { class: 'muted' }, L('ستظهر هنا الصفحات التي تتكرر فيها أخطاؤك بعد أن تراجع بطاقات وتحل امتحانات.', 'Pages with repeated mistakes will appear here.')),
    h('div', { class: 'mt' }, h('button', { class: 'btn secondary', type: 'button', onclick: () => redraw('report'), html: icon('ai') + `<span>${L('عرض التقرير اليومي', 'Open daily report')}</span>` }))));
}

async function exportFile(A, prof) {
  const learningExperiments = await kvGet('learning-experiments', []);
  const out = { app: 'APEX 27', kind: 'student-file-with-history', exportedAt: new Date().toISOString(), profile: prof, totals: A.totals, today: A.today, last7: A.last7,
    subjects: A.subjects, weakPages: A.pageMap, weakCards: A.weakCards.map((x) => ({ text: x.text, lapses: x.lapses, again: x.again, doc: x.res && x.res.docName, page: x.res && x.res.page, certain: !!(x.res && x.res.method === 'source') })),
    weakQuestions: A.weakQs.map((x) => ({ text: x.text, wrong: x.wrong, seen: x.seen, exam: x.examTitle, doc: x.res && x.res.docName, page: x.res && x.res.page, certain: !!(x.res && x.res.method === 'source') })),
    history: A.history || {}, learningExperiments };
  download(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }), `apex27-student-file-${A.ymd}.json`); toast(L('تم تنزيل ملف الطالب وسجله التاريخي', 'Downloaded student file and history'), 'ok');
}

const MOOD = { good: ['ok', '😊'], ok: ['warn', '🙂'], low: ['err', '💪'] };
function renderReport(rec) {
  const r = rec.report; const refs = rec.refs || {};
  const evChip = (id) => { const x = refs[id]; if (!x) return null; return h('button', { class: 'chip', type: 'button', style: { border: 0, cursor: x.docId ? 'pointer' : 'default', fontFamily: 'inherit' }, onclick: () => { if (x.docId && x.page) openDoc(x.docId, x.page); },
    title: x.text }, `${x.kind === 'card' ? L('بطاقة', 'Card') : L('سؤال', 'Q')}${x.docId ? ` · ${L('ص', 'p.')} ${x.page}` : ''}`); };
  return h('div', null,
    h('div', { class: 'card mb' }, h('div', { class: 'row wrap' }, h('span', { class: 'chip ' + MOOD[r.mood][0] }, MOOD[r.mood][1]), h('b', { class: 'grow', dir: 'auto' }, r.headline || L('تقرير اليوم', "Today's report"))),
      h('p', { class: 'mt-s', dir: 'auto' }, r.summary)),
    r.weak_points.length ? section(L('نقاط الضعف', 'Weak points'), 'exam', r.weak_points.map((w) => h('div', { class: 'pf-item' }, h('b', { dir: 'auto' }, w.topic), h('div', { class: 'small', dir: 'auto' }, w.why),
      w.advice ? h('div', { class: 'small mt-s', dir: 'auto' }, `💡 ${w.advice}`) : null, w.evidence.length ? h('div', { class: 'row wrap gap-s mt-s' }, w.evidence.map(evChip)) : null))) : null,
    r.plan_today.length ? section(L('خطة اليوم', "Today's plan"), 'planner', h('ol', { class: 'pf-plan', dir: 'auto' }, r.plan_today.map((x) => h('li', null, x)))) : null,
    (r.tomorrow_focus || r.encouragement) ? h('div', { class: 'card mb' }, r.tomorrow_focus ? h('div', { dir: 'auto' }, `🎯 ${r.tomorrow_focus}`) : null, r.encouragement ? h('div', { class: 'muted mt-s', dir: 'auto' }, r.encouragement) : null) : null,
    h('div', { class: 'small muted mb' }, `${new Date(rec.createdAt).toLocaleString(getLang() === 'ar' ? 'ar-u-nu-latn' : 'en-US')} · ${rec.model}`));
}

async function reportTab(root, A, prof, redraw) {
  const b = indexBanner(A, () => redraw('report')); if (b) root.append(b);
  const status = h('div', { class: 'small muted mt-s' }); const out = h('div');
  let rec = await kvGet(REPORT_PREFIX + A.ymd, null); const hist = (await kvGet(REPORT_INDEX, [])).filter((d) => d !== A.ymd).slice(0, 14);
  const hasData = A.weakCards.length || A.weakQs.length || A.today.studyMs || A.today.reviews || A.totals.attempts;
  const gen = h('button', { class: 'btn', type: 'button', html: icon('ai') + `<span>${rec ? L('إعادة إنشاء تقرير اليوم', 'Regenerate') : L('إنشاء تقرير اليوم بالذكاء الاصطناعي', "Generate today's AI report")}</span>`, onclick: async () => {
    if (!online()) { toast(t('ai_offline'), 'err'); return; }
    const c = creds(); if (!ai.PROVIDERS[c.provider].noKey && !c.apiKey) { status.textContent = t('ai_need_key'); return; }
    gen.disabled = true;
    try { rec = await generateReport(A, prof, status); status.textContent = ''; out.textContent = ''; out.append(renderReport(rec)); toast(L('تم إنشاء التقرير', 'Report ready'), 'ok'); }
    catch (e) { console.error(e); status.textContent = errMsg(e); }
    finally { gen.disabled = false; }
  } });
  root.append(h('div', { class: 'card mb' }, h('div', { class: 'pf-top' }, h('div', { class: 'grow' }, h('h3', null, L('تقرير اليوم', "Today's report")), h('div', { class: 'small muted' }, L('يحلل الذكاء الاصطناعي دراستك وأخطاءك ويحدد نقاط ضعفك والصفحات التي تراجعها.', 'The AI analyses your study and mistakes and tells you what and where to review.'))), gen),
    status, !hasData ? h('div', { class: 'small muted mt-s' }, L('لا توجد بيانات كافية بعد؛ راجع بعض البطاقات أو حل امتحاناً ثم عد للتقرير.', 'Not enough data yet.')) : null), out);
  if (rec) out.append(renderReport(rec));

  const wc = A.weakCards.filter((x) => x.againToday || x.again7), wq = A.weakQs.filter((x) => x.wrongToday || x.wrong7);
  root.append(section(L('أخطاء اليوم والأسبوع', "Mistakes today & this week"), 'cards',
    h('div', { class: 'small muted mb' }, L('كل عنصر مرتبط بالصفحة المرجحة التي يتبعها في ملفاتك (اضغط الزر لفتح الصفحة).', 'Each item is tied to the page it most likely belongs to.')),
    h('div', { class: 'grid cols-2' }, h('div', null, h('h4', { class: 'mb-s' }, L('البطاقات الخاطئة', 'Missed cards')), wc.length ? wc.slice(0, 8).map((x) => itemRow(x, refOf(rec, x, A))) : h('p', { class: 'muted small' }, L('لا بطاقات خاطئة مؤخراً 👏', 'No missed cards lately'))),
      h('div', null, h('h4', { class: 'mb-s' }, L('أخطاء الامتحانات', 'Exam mistakes')), wq.length ? wq.slice(0, 8).map((x) => itemRow(x, refOf(rec, x, A))) : h('p', { class: 'muted small' }, L('لا أخطاء امتحانات مؤخراً 👏', 'No recent exam mistakes'))))));

  const old = A.weakCards.filter((x) => !wc.includes(x)), oldq = A.weakQs.filter((x) => !wq.includes(x));
  if (old.length || oldq.length) root.append(section(L('نقاط ضعف مزمنة', 'Chronic weak spots'), 'stats', h('div', { class: 'grid cols-2' }, h('div', null, old.slice(0, 6).map((x) => itemRow(x))), h('div', null, oldq.slice(0, 6).map((x) => itemRow(x))))));

  if (hist.length) {
    const list = h('div'); hist.forEach(async (d) => { const r = await kvGet(REPORT_PREFIX + d, null); if (r) list.append(h('button', { class: 'list-item', type: 'button', style: { width: '100%', textAlign: 'start', background: 'none', border: 0, color: 'inherit', font: 'inherit', cursor: 'pointer' },
      onclick: () => modal({ title: d, wide: true, body: renderReport(r), actions: [{ label: t('close'), kind: 'ghost' }] }) }, h('div', { class: 'grow' }, h('b', null, d), h('div', { class: 'small muted', dir: 'auto' }, r.report.headline)), h('span', { class: 'chip ' + MOOD[r.report.mood][0] }, MOOD[r.report.mood][1]))); });
    root.append(section(L('تقارير سابقة', 'Previous reports'), 'note', list));
  }
}
// If today's AI report picked a better page for an item, show that one.
function refOf(rec, x, A) { if (!rec) return null; const ids = idMap(A); for (const [rid, it] of ids) if (it === x && rec.refs && rec.refs[rid] && rec.refs[rid].ai) return { ...rec.refs[rid], docName: rec.refs[rid].doc, certain: false, ai: true }; return null; }


async function intelligenceTab(root, A, prof, redraw) {
  const T = A.totals, H = A.history || {};
  const Lc = (a, e) => L(a, e);
  const avg = (xs) => xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : null;
  const scores = (A.series || []).map((x) => x.pct);
  const recent = scores.slice(-5), previous = scores.slice(-10, -5);
  const trend = recent.length >= 2 && previous.length ? avg(recent) - avg(previous) : null;
  const subjects = [...(A.subjects || [])].filter((s) => s.examAvg != null || s.wrongRate != null || s.studyMs > 0);
  const priority = subjects.map((s) => ({
    ...s,
    risk: (s.examAvg == null ? 0 : Math.max(0, 75 - s.examAvg) * 0.55) +
      (s.wrongRate == null ? 0 : Math.max(0, s.wrongRate - 15) * 0.65) +
      Math.min(15, s.weakCards * 2) +
      (s.studyMs < 60 * 60000 && s.docs ? 8 : 0)
  })).sort((a,b) => b.risk-a.risk);
  const top = priority[0];
  const active = A.last7.activeDays || 0;
  const evidenceN = (H.sessions || []).length + (H.reviews || []).length + (H.attempts || []).length;
  const suff = evidenceN >= 40 ? Lc('بيانات جيدة للتحليل','Good evidence base') : evidenceN >= 10 ? Lc('بيانات أولية؛ ستتحسن الدقة مع الاستخدام','Early evidence; accuracy improves with use') : Lc('بيانات محدودة؛ ابدأ بتسجيل الدراسة والاختبارات','Limited data; start logging study and tests');
  const panel = (title, ic, ...children) => section(title, ic, ...children);
  const methodName = (m) => ({ active:'الاسترجاع النشط / Active recall', spaced:'التكرار المتباعد / Spaced repetition', cases:'الحالات التطبيقية / Case-based', explain:'الشرح بصوتك / Self-explanation', mixed:'التدريب المختلط / Interleaving' }[m] || m);
  const experiments = await kvGet('learning-experiments', []);
  const plan = [];
  if (top && (top.examAvg == null || top.examAvg < 75 || (top.wrongRate || 0) >= 25 || top.weakCards > 0)) {
    plan.push(Lc(`ابدأ بمادة ${top.name}: خصص 25 دقيقة لاسترجاع المعلومات دون النظر للمصدر، ثم حل 10–15 سؤالاً.`,`Start with ${top.name}: spend 25 minutes recalling without notes, then answer 10–15 questions.`));
  }
  if (T.due > 0) plan.push(Lc(`راجع ${Math.min(T.due, 30)} بطاقة مستحقة اليوم قبل إضافة بطاقات جديدة.`,`Review ${Math.min(T.due, 30)} due cards today before adding new ones.`));
  if (A.pageMap.length) plan.push(Lc(`ارجع إلى ${Math.min(A.pageMap.length,3)} من الصفحات التي تكررت فيها الأخطاء، وأعد اختبار نفسك بعدها.`,`Revisit the ${Math.min(A.pageMap.length,3)} pages linked to repeated mistakes, then retest yourself.`));
  if (active < 5) plan.push(Lc('وزّع الدراسة على أيام أكثر خلال الأسبوع بدلاً من ضغطها في جلسات قليلة.','Spread study across more days instead of concentrating it into a few sessions.'));
  if (!plan.length) plan.push(Lc('حافظ على المراجعة المتباعدة، واستخدم اختباراً قصيراً بعد كل موضوع لقياس الإتقان.','Maintain spaced reviews and use a short quiz after each topic to measure mastery.'));
  root.append(h('div', { class:'banner mb' }, h('b', null, Lc('تحليل مبني على سجلّك الفعلي','Analysis based on your recorded history')), h('div',{class:'small mt-s'}, suff),
    h('div',{class:'small mt-s'}, Lc('لا يفترض النظام أسلوب تعلم ثابتاً؛ التوصيات فرضيات عملية تُراجع بنتائجك.','The system does not assume a fixed learning style; recommendations are hypotheses checked against your results.'))));
  root.append(h('div',{class:'grid auto mb'},
    kpi(Lc('متوسط الامتحانات','Exam average'), T.examAvg == null ? '—' : T.examAvg+'%', `${T.attempts} ${Lc('محاولة مسجلة','recorded attempts')}`),
    kpi(Lc('الاحتفاظ بالبطاقات','Card retention'), T.retention == null ? '—' : T.retention+'%', `${T.reviews} ${Lc('مراجعة','reviews')}`),
    kpi(Lc('نشاط آخر 7 أيام','Active days · 7d'), `${active}/7`, fmtMin(A.last7.studyMs)),
    kpi(Lc('قوة السجل','History evidence'), String(evidenceN), Lc('جلسات + مراجعات + محاولات','sessions + reviews + attempts'))));
  root.append(panel(Lc('اتجاه الأداء','Performance trend'),'trending-up',
    scores.length > 1 ? lineChart(A.series.map((x,i)=>({label:String(i+1),value:x.pct})),{label:'%',unit:'%',max:100}) : h('p',{class:'muted'},Lc('يلزم تسجيل محاولتين على الأقل لعرض الاتجاه.','At least two attempts are needed to show a trend.')),
    trend == null ? h('p',{class:'small muted'},Lc('لا توجد بيانات كافية لمقارنة آخر خمس محاولات بما قبلها.','Not enough attempts to compare recent and previous results.')) :
      h('div',{class:'chip '+(trend>=3?'ok':trend<=-3?'err':'warn')},`${trend>0?'+':''}${trend} ${Lc('نقطة مئوية في آخر المحاولات','percentage points in recent attempts')}`)));
  root.append(panel(Lc('أولوية المواد','Subject priorities'),'target',
    priority.length ? priority.slice(0,5).map((s,i)=>h('div',{class:'list-item'},
      h('div',{class:'grow'},h('b',null,`${i+1}. ${esc(s.name)}`),h('div',{class:'small muted'},`${Lc('متوسط الامتحان','Exam avg')}: ${s.examAvg==null?'—':s.examAvg+'%'} · ${Lc('معدل الخطأ','Error rate')}: ${s.wrongRate==null?'—':s.wrongRate+'%'} · ${Lc('وقت الدراسة','Study time')}: ${fmtMin(s.studyMs)}`)),
      h('span',{class:'chip '+(s.risk>=35?'err':s.risk>=15?'warn':'ok')},s.risk>=35?Lc('أولوية عالية','High'):s.risk>=15?Lc('متوسطة','Medium'):Lc('مستقرة','Stable')))) :
      h('p',{class:'muted'},Lc('أضف مواد وسجّل جلسات أو امتحانات حتى يمكن ترتيب الأولويات.','Add subjects and record study sessions or exams to rank priorities.'))));
  root.append(panel(Lc('خطة التحسين المقترحة','Suggested improvement plan'),'list-check',
    h('ol',{class:'pf-plan'},plan.map(x=>h('li',null,x))),
    h('p',{class:'small muted'},Lc('تتغير هذه الخطة عندما تتغير نتائجك وسجلّك. لا تمثل تنبؤاً مضموناً بالدرجات.','This plan changes as your records and results change. It is not a guaranteed grade prediction.'))));
  // Track real-world method experiments rather than claiming a learning style from sparse data.
  const method = h('select',{class:'input', 'aria-label':Lc('طريقة التعلم','Learning method')},
    ...[['active','الاسترجاع النشط / Active recall'],['spaced','التكرار المتباعد / Spaced repetition'],['cases','الحالات التطبيقية / Case-based'],['explain','الشرح بصوتك / Self-explanation'],['mixed','التدريب المختلط / Interleaving']].map(([v,n])=>h('option',{value:v},n)));
  const subject = h('select',{class:'input','aria-label':Lc('المادة','Subject')},...subjects.map(s=>h('option',{value:s.id},s.name)));
  const before = h('input',{class:'input',type:'number',min:'0',max:'100',placeholder:Lc('درجة اختبار قبل التجربة %','Baseline quiz score %')});
  const after = h('input',{class:'input',type:'number',min:'0',max:'100',placeholder:Lc('درجة اختبار بعد التجربة %','Follow-up quiz score %')});
  const saveExperiment = h('button',{class:'btn',type:'button',disabled:!subjects.length,html:icon('plus')+`<span>${Lc('حفظ نتيجة التجربة','Save experiment')}</span>`,onclick:async()=>{
    const b=Number(before.value), a=Number(after.value);
    if(before.value===''||after.value===''||b<0||b>100||a<0||a>100){toast(Lc('أدخل درجتين صحيحتين من 0 إلى 100.','Enter two valid scores from 0 to 100.'),'err');return;}
    const rows=await kvGet('learning-experiments',[]);
    rows.unshift({id:'lexp_'+Date.now(),method:method.value,subjectId:subject.value,before:b,after:a,delta:a-b,at:Date.now()});
    await db.kvSet('stats','learning-experiments',rows.slice(0,100));
    toast(Lc('تم حفظ التجربة؛ ستُستخدم لمقارنة الطرق مع الوقت.','Experiment saved; it will help compare methods over time.'),'ok'); redraw('intelligence');
  }});
  root.append(panel(Lc('تجارب طرق المذاكرة','Study-method experiments'),'flask-conical',
    h('p',{class:'small muted'},Lc('جرّب طريقة واحدة في موضوع محدد. اختبر قبلياً وبعدياً باختبارين متقاربين في الصعوبة. لا تُعدّ النتيجة دليلاً قاطعاً إذا اختلفت صعوبة الاختبار أو مدة الدراسة.','Test one method on a topic. Use comparable pre/post quizzes; results are not causal proof if quiz difficulty or study time differs.')),
    h('div',{class:'grid cols-2'},h('div',{class:'field'},h('label',null,Lc('طريقة التعلم','Method')),method),h('div',{class:'field'},h('label',null,Lc('المادة','Subject')),subject),h('div',{class:'field'},h('label',null,Lc('قبل','Before')),before),h('div',{class:'field'},h('label',null,Lc('بعد','After')),after)),
    saveExperiment,
    experiments.length ? h('div',{class:'mt'},h('h4',null,Lc('سجل التجارب','Experiment history')),experiments.slice(0,8).map(x=>h('div',{class:'list-item'},h('div',{class:'grow'},h('b',null,methodName(x.method)),h('div',{class:'small muted'},`${new Date(x.at).toLocaleDateString()} · ${x.before}% → ${x.after}%`)),h('span',{class:'chip '+(x.delta>=0?'ok':'err')},`${x.delta>0?'+':''}${x.delta}`)))) :
      h('p',{class:'small muted mt-s'},Lc('لم تسجل تجارب بعد.','No experiments recorded yet.'))));
}

async function render(root) {
  let tab = 'account'; const body = h('div'); let busy = 0;
  root.append(pageHead(t('nav_profile'), L('حسابك وملفك الدراسي وتقريرك اليومي', 'Your account, student file and daily report')), body);
  async function draw(next) {
    if (next) tab = next; const my = ++busy; body.textContent = '';
    body.append(h('div', { class: 'toolbar' }, tabs([{ id: 'account', label: L('الملف الشخصي', 'Profile') }, { id: 'file', label: L('ملف الطالب', 'Student file') }, { id: 'intelligence', label: L('تحليل الأداء الدراسي', 'Study performance analysis') }, { id: 'report', label: L('التقرير اليومي', 'Daily report') }], tab, (x) => draw(x))));
    const host = h('div'); body.append(host);
    try {
      const [A, prof] = await Promise.all([analyze(), loadProfile()]); if (my !== busy) return;
      if (tab === 'account') accountTab(host, A, prof, draw); else if (tab === 'file') fileTab(host, A, prof, draw); else if (tab === 'intelligence') await intelligenceTab(host, A, prof, draw); else await reportTab(host, A, prof, draw);
    } catch (e) { console.error(e); host.append(h('div', { class: 'banner err' }, 'Error: ' + (e.message || e))); }
  }
  await draw();
  return () => { busy++; };
}

};

/* v5.356 Fariss: «زر حق مساعدة فيو معلوماتي حقات التواصل ودليل شامل
   منظم لي ابيكس يكون في الازرار الجانبية تحت الاعدادات» — help button
   directly under Settings in the side buttons (and More sheet), plus a
   Help section inside Settings. Two parts only: التواصل + دليل APEX.
   No button leaves APEX: contact opens the in-app Muse chat; external
   handles are copyable text. Guide chapters link internally to sections. */
__d['js/features/help/help.js'] = function(exports){'use strict';
Object.defineProperty(exports,'render',{enumerable:true,get:()=>render});
const { h, esc } = __r('js/services/utils.js');
const { t, getLang } = __r('js/services/i18n.js');
const { icon } = __r('js/services/icons.js');
const { toast, pageHead } = __r('js/components/ui.js');
const { go } = __r('js/router.js');

const CHAPTERS = [
  ['home', 'target', 'اليوم', 'Today',
   'شاشتك الرئيسية: مهام اليوم، المراجعات المستحقة، وسلسلة مذاكرتك.',
   'Your home screen: today tasks, due reviews and your study streak.'],
  ['library', 'library', 'المكتبة والملفات', 'Library & files',
   'ارفع ملفاتك (PDF/PPTX/صور/صوت/فيديو) وافتح كل ملف في مشغّله الكامل داخل APEX. زر ✨ على بطاقة الملف يفتح مركز التوليد: شرح، شرائح كاملة، بطاقات، أسئلة، صوت، صورة، فيديو، ترجمة فيديو، تفريغ صوت، وخريطة ذهنية — وتختار في كل ميزة بين Muse وGemini، والمصدر هو الملف المضغوط نفسه.',
   'Upload files (PDF/PPTX/images/audio/video) and open each in its full in-app player. The ✨ button on a file card opens the generation center: explain, full slides, flashcards, questions, audio, image, video, video translation, transcription and mind maps — choose Muse or Gemini per feature; the source is the tapped file.'],
  ['flashcards', 'cards', 'المراجعة والبطاقات', 'Review & flashcards',
   'بطاقات بتكرار متباعد (FSRS): راجع المستحق اليوم، وقيّم تذكّرك بصدق حتى تتقارب البطاقات الصعبة وتتباعد السهلة.',
   'Spaced-repetition flashcards (FSRS): review what is due today and rate recall honestly so hard cards return sooner.'],
  ['mindstudio', 'map', 'Mind Studio — الخرائط الذهنية', 'Mind Studio',
   'خرائطك أولًا ثم 15 قالبًا و15 طريقة تنظيم تلقائي. اضغط عقدة لتظهر أدواتها الخمسة: + فرع مباشر، * فرع جانبي، تنسيق كامل، ونقل. ويمكن توليد خريطة من ملفك حسب وصفك من مركز التوليد.',
   'Your maps first, then 15 templates and 15 auto-organize layouts. Tap a node for its five controls: + direct branch, * side branch, full formatting, move. Generate a map from your file by your own description in the generation center.'],
  ['anatomy', 'user', 'التشريح ثلاثي الأبعاد', '3D Anatomy',
   'جسم كامل من BodyParts3D. لا أسماء قبل الضغط: اضغط أي عظمة أو جزء فيصبح باقي الجسم شفافًا وتظهر تسميات الجزء وأجزائه المرتبطة ملوّنة بخطوطها. اضغط مكانًا فارغًا للإلغاء.',
   'Full body from BodyParts3D. No names before a tap: tap a bone/part and the rest turns transparent while exactly one label — the tapped part only — appears with a leader line. Bone parts are picked one at a time from the card. Tap empty space to clear.'],
  ['lectures', 'mic', 'تسجيل المحاضرات', 'Lecture recorder',
   'سجّل المحاضرة داخل APEX ثم فرّغها وترجمها وحوّلها لبطاقات وأسئلة من مركز التوليد.',
   'Record lectures inside APEX, then transcribe, translate and turn them into cards and questions from the generation center.'],
  ['audiolec', 'audiolec', 'الشرح الصوتي', 'Audio explanation',
   'حوّل أي ملف لشرح صوتي مسموع، واختر المزوّد (Muse أو Gemini) لكل توليد.',
   'Turn any file into a spoken explanation; choose the provider (Muse or Gemini) per generation.'],
  ['exams', 'exam', 'الامتحانات وبنك الأسئلة', 'Exams & question bank',
   'امتحانات وبنك أسئلة مع توهّج الإجابة: الصح أخضر والخطأ أحمر، وأرقام الأسئلة المُجابة تتوهّج. استورد أسئلة بصيغة APEX النصية.',
   'Exams and a question bank with answer glow: correct green, wrong red, answered numbers glow. Import questions in the APEX text format.'],
  ['ai', 'ai', 'مساعد الذكاء الاصطناعي', 'AI assistant',
   'شاشة شرح نظيفة كاملة: اسأل عن ملفك واختر Muse أو Gemini من الترس، مع المصدر والصوت والمرفقات. مفاتيح Gemini تبقى على جهازك فقط.',
   'A clean full explanation screen: ask about your file and pick Muse or Gemini from the gear, with source, voice and attachments. Gemini keys stay on your device only.'],
  ['planner', 'planner', 'التنظيم: مخطط ومهام وملاحظات ومؤقت', 'Organize: planner, tasks, notes, timer',
   'من «المزيد»: المخطط والمهام، الملاحظات، مؤقت التركيز، الإحصائيات والبحث — كلها تعمل دون اتصال وبياناتها على جهازك.',
   'From More: planner and tasks, notes, focus timer, statistics and search — all offline, data on your device.'],
  ['settings', 'settings', 'الإعدادات والإشعارات', 'Settings & notifications',
   'اللغة والمظهر والجهاز والأهداف والإشعارات ومفتاح Gemini. فعّل الإشعارات ووافق على إذن أندرويد حتى يصلك تنبيه عند رد Muse والتطبيق مقفول، وجرّب «إرسال تجربة».',
   'Language, theme, device, goals, notifications and the Gemini key. Enable notifications and allow the Android permission so Muse replies wake the closed app; try the test notification.'],
  ['backup', 'backup', 'النسخ الاحتياطي وحساب Google', 'Backup & Google account',
   'صدّر نسخة كاملة بملف تملكه واستعدها لاحقًا؛ الأسرار والمفاتيح لا تدخل النسخ أبدًا. مركز Google في ملفك الشخصي لنسخ الإعدادات والتقدم والتقويم والمهام.',
   'Export a full backup file you own and restore it later; secrets and keys never enter backups. The Google center in your profile backs up settings/progress, calendar and tasks.'],
  ['profile', 'user', 'الملف الشخصي وربط Muse', 'Profile & linking Muse',
   'اربط Muse الخاص بك من زر Muse دون أي كود: اتبع الدليل داخل الزر مرة واحدة، وبعدها راسل وأرسل ملفات حتى 100MB داخل APEX والردود تصلك داخل التطبيق.',
   'Link your own Muse from the Muse button with no code: follow the in-button guide once, then chat and send files up to 100MB inside APEX; replies arrive in-app.']
];

async function render(root) {
  const ar = getLang() === 'ar';
  const L = (a, e) => (ar ? a : e);
  const body = h('div', { class: 'grid cols-2' });
  const sec = (ic, title, ...kids) => h('div', { class: 'card' }, h('div', { class: 'card-title', html: icon(ic) + `<h3>${esc(title)}</h3>` }), ...kids);
  const copyBtn = (label, value) => h('button', { class: 'btn ghost small', type: 'button', onclick: async () => {
    try { await navigator.clipboard.writeText(value); toast(L('اتنسخ: ', 'Copied: ') + value, 'ok'); }
    catch (e) { toast(value, 'ok'); }
  } }, L('نسخ ', 'Copy ') + label);
  const openChat = () => { if (window.__apexMuse && window.__apexMuse.open) window.__apexMuse.open(); else toast(L('زر Muse أسفل الشاشة — اضغطه للمراسلة داخل APEX', 'The Muse button is at the bottom — tap it to chat inside APEX'), 'ok'); };

  body.append(sec('info', L('التواصل مع المطور', 'Contact the developer'),
    h('p', { class: 'small muted' }, L('للتواصل مع مطور APEX 27 اضغط زر واتساب، وسيفتح واتساب على رقمه مباشرة.', 'To contact the APEX 27 developer, tap the WhatsApp button and WhatsApp will open directly on his number.')),
    h('div', { class: 'row wrap mt', style: { alignItems: 'center', gap: '12px' } },
      h('a', { class: 'btn', href: 'https://wa.me/249967238949', target: '_blank', 'data-external': 'whatsapp', rel: 'noopener noreferrer', 'aria-label': L('فتح واتساب المطور 0967238949', 'Open developer WhatsApp 0967238949'), style: { background: '#25D366', color: '#fff', display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }, html: '<svg viewBox="0 0 32 32" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M16 3C9.4 3 4 8.3 4 14.9c0 2.6.8 5 2.4 7L5 29l7.3-1.9c1.2.6 2.4.9 3.7.9 6.6 0 12-5.3 12-11.9S22.6 3 16 3zm0 21.7c-1.2 0-2.4-.3-3.5-.9l-.3-.2-4.3 1.1 1.2-4.2-.2-.3a9.6 9.6 0 0 1-1.5-5.3C7.4 9.6 11.3 5.7 16 5.7s8.6 3.9 8.6 8.7-3.8 10.3-8.6 10.3zm4.7-7.2c-.3-.1-1.5-.8-1.8-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a7.8 7.8 0 0 1-3.8-3.3c-.3-.5.3-.5.8-1.6a.5.5 0 0 0 0-.5c-.1-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.9.9-1.1 2.2-.2 3.9a12.6 12.6 0 0 0 4.9 4.3c1.8.9 2.5 1 3.4.8.6-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.5-.3z"/></svg><span>' + L('واتساب المطور', 'Developer WhatsApp') + '</span>' }),
      h('span', { dir: 'ltr', style: { fontWeight: '700', fontSize: '18px', letterSpacing: '.5px' } }, '0967238949'))));

  const search = h('input', { type: 'search', placeholder: L('ابحث في الدليل…', 'Search the guide…'), 'aria-label': L('بحث في دليل APEX', 'Search the APEX guide') });
  const list = h('div', null);
  const paint = () => {
    const q = search.value.trim().toLowerCase();
    list.textContent = '';
    let shown = 0;
    for (const [route, ic, arT, enT, arB, enB] of CHAPTERS) {
      const title = L(arT, enT), text = L(arB, enB);
      if (q && !(title + ' ' + text).toLowerCase().includes(q)) continue;
      shown++;
      list.append(h('div', { class: 'card mt-s' },
        h('div', { class: 'card-title', html: icon(ic) + `<h3>${esc(title)}</h3>` }),
        h('p', { class: 'small' }, text),
        h('div', { class: 'row wrap mt-s' }, h('button', { class: 'btn ghost small', type: 'button', onclick: () => go(route) }, L('افتح القسم', 'Open section')))));
    }
    if (!shown) list.append(h('p', { class: 'small muted mt-s' }, L('لا نتيجة — جرّب كلمة أخرى أو راسلنا من التواصل فوق.', 'No result — try another word or contact us above.')));
  };
  search.addEventListener('input', paint);
  body.append(sec('book', L('دليل APEX', 'APEX guide'),
    h('p', { class: 'small muted' }, L('دليل منظم بفصول أقسام التطبيق؛ كل فصل يشرح القسم ويربطك به مباشرة دون تكرار وظائفه.', 'An organized guide by app section; each chapter explains the section and links straight to it.')),
    h('div', { class: 'field mt-s' }, search), list));
  paint();
  root.append(pageHead(L('مساعدة', 'Help'), L('التواصل ودليل APEX المنظم', 'Contact and the organized APEX guide')), body);
}
};
