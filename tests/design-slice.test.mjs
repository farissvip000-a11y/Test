// APEX v5.144 P2 Zolai Gate integration battery.
// Runs the real index.html + apex-bridge.js in headless Chromium. Files are
// served through CDP Fetch interception at apex.test because this sandbox
// blocks localhost navigation. Gemini is mocked at the app AI boundary; no
// network calls to Google and no real keys are used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.wasm': 'application/wasm' };

async function launchBrowser() {
  const profile = `/tmp/apex-zolai-${process.pid}-${Date.now()}`;
  mkdirSync(profile, { recursive: true });
  const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
    '--headless=new', '--no-sandbox', `--user-data-dir=${profile}`,
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
    '--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights',
    '--allow-insecure-localhost', '--remote-debugging-pipe', '--window-size=420,900', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[3].on('error', () => {}); chrome.stdio[4].on('error', () => {}); chrome.on('error', () => {});
  let id = 0; let buf = ''; let SID = null;
  const pending = new Map(); const errors = [];
  const send = (method, params = {}, sessionId) => new Promise((res) => {
    const i = ++id; pending.set(i, res);
    const msg = { id: i, method, params }; if (sessionId) msg.sessionId = sessionId;
    chrome.stdio[3].write(JSON.stringify(msg) + '\0');
  });
  const S = (m, p) => send(m, p, SID);
  chrome.stdio[4].on('data', (d) => {
    buf += d.toString();
    let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const raw = buf.slice(0, i); buf = buf.slice(i + 1);
      if (!raw.trim()) continue;
      let m; try { m = JSON.parse(raw); } catch { continue; }
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); continue; }
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '');
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params;
        try {
          const pathname = decodeURIComponent(new URL(request.url).pathname);
          const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[\/\\])+/, ''));
          if (!existsSync(file)) { S('Fetch.fulfillRequest', { requestId, responseCode: 404, body: '' }); continue; }
          S('Fetch.fulfillRequest', { requestId, responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: MIME[extname(file)] || 'application/octet-stream' }, { name: 'Cache-Control', value: 'no-store' }],
            body: readFileSync(file).toString('base64') });
        } catch { S('Fetch.failRequest', { requestId, errorReason: 'Failed' }); }
      }
    }
  });
  await sleep(700);
  const targets = await send('Target.getTargets');
  const page = targets.result.targetInfos.find((x) => x.type === 'page');
  SID = (await send('Target.attachToTarget', { targetId: page.targetId, flatten: true })).result.sessionId;
  await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
  await S('Fetch.enable', { patterns: [{ urlPattern: 'http://apex.test/*' }] });
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  return {
    evaluate, errors, navigate: (url) => S('Page.navigate', { url }),
    setViewport: (width, height = 844) => S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true }),
    setMedia: (features) => S('Emulation.setEmulatedMedia', { features }),
    close: async () => { try { chrome.kill('SIGKILL'); } catch {} },
  };
}

async function bootApp(browser, url) {
  await browser.navigate(url);
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    const ready = await browser.evaluate(`!!(window.ApexBridge && window.ApexZolai && document.querySelector('.zb-fab') && document.querySelectorAll('#bottomnav button').length === 5)`).catch(() => false);
    if (ready) return;
  }
  throw new Error('APEX bridge did not boot; browser errors: ' + browser.errors.slice(0, 5).join(' | '));
}



test('design slice: 5-destination nav, grouped More, safe bottom, svg sanitizer', async (t) => {
  const browser = await launchBrowser(); t.after(async () => { await browser.close(); });
  await bootApp(browser, 'http://apex.test/index.html');
  const r = await browser.evaluate(`(async () => {
    const out = {};
    const nav = document.getElementById('bottomnav');
    out.navCount = nav ? nav.querySelectorAll('button').length : -1;
    out.navLabels = nav ? [...nav.querySelectorAll('button span')].map((x) => x.textContent.trim()) : [];
    out.navHeights = nav ? [...nav.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().height)) : [];
    out.mainPadBottom = parseFloat(getComputedStyle(document.getElementById('main')).paddingBottom);
    const fab = document.querySelector('.zb-fab');
    out.fab = fab ? { h: Math.round(fab.getBoundingClientRect().height), bottom: getComputedStyle(fab).bottom } : null;
    const utils = window.__r('js/services/utils.js');
    window.__xss = 0;
    const evil = utils.h('div', null, '<svg><animate onbegin="window.__xss=1" attributeName="href" values="javascript:window.__xss=2"/><a xlink:href="javascript:window.__xss=3"><text>x</text></a></svg>');
    document.body.append(evil);
    await new Promise((res) => setTimeout(res, 300));
    out.xss = window.__xss; out.evilHtml = evil.innerHTML.slice(0, 200); evil.remove();
    const moreBtn = [...nav.querySelectorAll('button')].pop(); moreBtn.click();
    await new Promise((res) => setTimeout(res, 500));
    out.moreGroups = [...document.querySelectorAll('.more-group-title')].map((x) => x.textContent.trim());
    out.moreRows = document.querySelectorAll('.more-row').length;
    out.moreRowH = Math.round(document.querySelector('.more-row').getBoundingClientRect().height);
    return out;
  })()`);
  assert.equal(r.navCount, 5, JSON.stringify(r));
  assert.deepEqual(r.navLabels, ['اليوم','المكتبة','المراجعة','السبورة','المزيد']);
  assert.ok(r.navHeights.every((x) => x >= 48), JSON.stringify(r.navHeights));
  assert.ok(r.mainPadBottom >= 120, 'pad=' + r.mainPadBottom);
  assert.ok(r.fab && r.fab.h >= 48, JSON.stringify(r.fab));
  assert.equal(r.xss, 0, r.evilHtml);
  assert.deepEqual(r.moreGroups, ['تعلّم','تنظيم','مجتمع','حساب']);
  assert.ok(r.moreRows >= 14 && r.moreRowH >= 48, JSON.stringify(r));
});

// Dense fixture: every reusable state + crowded components with long
// Arabic/Latin strings, injected into the real app shell (#view) so the
// bottom nav, Zolai FAB and floating timer are all present while measuring.
const FIXTURE = `
<div id="ds-fixture">
  <div class="page-head"><div class="grow">
    <h1>عنوان طويل جدًا لشاشة ممتلئة MusculoskeletalAnatomyRevisionPlan2026 بدون قص</h1>
    <p class="sub muted">نص ثانوي طويل للتحقق من التباين والالتفاف عند العروض الضيقة والتكبير</p>
  </div><button class="btn" type="button">إجراء رئيسي طويل النص</button></div>
  ${['empty', 'loading', 'error', 'offline', 'success', 'warning', 'info', 'disabled'].map((s) => `
  <section class="ds-state ds-state--${s}" data-state="${s}" ${s === 'error' ? 'role="alert"' : ''} ${s === 'loading' ? 'aria-busy="true"' : ''}>
    <span class="ds-state__icon" aria-hidden="true">${s === 'loading' ? '<span class="ds-spinner"></span>' : '!'}</span>
    <h3 class="ds-state__title">حالة ${s} — عنوان واضح لا يُقص أبدًا</h3>
    <p class="ds-state__body">شرح الحالة بنص ثانوي مقروء يلتف داخل البطاقة حتى عند 320 بكسل وتكبير النص.</p>
    <div class="ds-state__actions">
      <button class="btn" type="button" ${s === 'disabled' ? 'disabled' : ''}>إعادة المحاولة الآن</button>
      <button class="btn ghost" type="button">رجوع</button>
    </div>
  </section>`).join('')}
  <div class="ds-skeleton" aria-busy="true"><div class="ds-skel"></div><div class="ds-skel-line"></div><div class="ds-skel-line short"></div></div>
  <div class="banner ok">تم الحفظ بنجاح</div><div class="banner warn">تنبيه مهم</div>
  <div class="banner err">حدث خطأ</div><div class="banner info">معلومة</div><div class="banner offline">أنت غير متصل — تُحفظ التغييرات محليًا</div>
  <div class="row wrap">
    <span class="chip ok">ناجح</span><span class="chip err">خطأ</span><span class="chip warn">تحذير</span>
    <span class="chip info">معلومة</span><span class="chip offline">أوفلاين</span>
    <button class="btn is-loading" type="button" aria-busy="true">جارٍ التحميل</button>
    <button class="btn" type="button" disabled>معطّل مقروء</button>
    <button class="btn secondary" type="button">ثانوي</button>
  </div>
  <div class="tabs" role="tablist">${['اليوم', 'المكتبة الطبية', 'المراجعة المتباعدة', 'السبورة التفاعلية', 'التشريح ثلاثي الأبعاد', 'الإعدادات المتقدمة'].map((x, i) => `<button class="tab${i === 0 ? ' active' : ''}" role="tab" type="button">${x}</button>`).join('')}</div>
  <div class="seg">${['الكل', 'قيد الدراسة', 'مكتمل', 'يحتاج مراجعة عاجلة'].map((x, i) => `<button class="chip${i === 0 ? ' sel' : ''}" type="button">${x}</button>`).join('')}</div>
  <div class="grid cols-3">
    <article class="card"><h3>بطاقة مزدحمة</h3><p class="muted">نص ثانوي داخل بطاقة ضيقة مع كلمة طويلة Supercalifragilisticexpialidocious</p><button class="btn btn-block" type="button">ابدأ الآن</button></article>
    <article class="card"><h3>إحصائية</h3><div class="stat"><b>١٢٨٤</b><span>بطاقة مراجعة اليوم</span></div></article>
    <article class="card"><h3>قائمة</h3><div class="list-item"><div class="grow"><b>عنصر قائمة طويل الاسم جدًا</b><div class="small muted">وصف ثانوي</div></div><button class="btn small" type="button">فتح</button></div></article>
  </div>
  <form class="card">
    <div class="field"><label for="ds-f1">الاسم الكامل</label>
      <input id="ds-f1" type="text" value="قيمة طويلة داخل حقل ضيق">
      <p class="ds-field-hint">تلميح ثانوي مقروء</p></div>
    <div class="field"><label for="ds-f2">المادة</label>
      <select id="ds-f2" aria-invalid="true"><option>Musculoskeletal — الجهاز العضلي الهيكلي</option></select>
      <p class="ds-field-error">اختر مادة صحيحة</p></div>
    <div class="field"><label for="ds-f3">ملاحظات</label>
      <textarea id="ds-f3" rows="2" disabled>حقل معطّل بنص مقروء</textarea></div>
    <label class="row ds-check-wrap"><span class="ds-check"><input type="checkbox" checked></span> خيار بمساحة لمس كاملة</label>
  </form>
  <div class="ds-table-wrap" tabindex="0" aria-label="جدول قابل للتمرير">
    <table class="t"><thead><tr><th>المادة</th><th>الموضوع</th><th>التقدم</th><th>الاستحقاق</th><th>الدقة</th><th>ملاحظة طويلة</th></tr></thead>
    <tbody><tr><td>Anatomy</td><td>UpperLimbNeurovascularStructures</td><td>٨٧٪</td><td>اليوم</td><td>٩٢٪</td><td>مراجعة مركزة قبل الامتحان النهائي</td></tr></tbody></table>
  </div>
  <div class="card"><table class="t"><tbody><tr><td>جدول داخل بطاقة</td><td>LongUnbrokenLatinTermForOverflowCheck</td><td>قيمة</td><td>قيمة أخرى طويلة</td></tr></tbody></table></div>
  <div class="ds-exam-bar"><div class="row wrap"><div class="grow"><h2>امتحان تجريبي بعنوان طويل جدًا لا يزاحم المؤقت</h2></div>
    <span class="timer">١٢:٣٤</span></div></div>
  <p id="ds-last">آخر محتوى في الصفحة — يجب ألا يغطيه زولاي أو المؤقت أو التنقل</p>
</div>`;

const MEASURE = `(() => {
  const lum = (c) => { const scale = c.startsWith('color(') ? 1 : 255; const [r, g, b] = c.match(/[\\d.]+/g).slice(0, 3).map((v) => { const x = v / scale; return x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const fx = document.getElementById('ds-fixture');
  const vw = innerWidth;
  const out = { vw, docOverflow: document.documentElement.scrollWidth - vw,
    mainOverflow: document.getElementById('main').scrollWidth - document.getElementById('main').clientWidth };
  // elements that must stay inside the viewport (internal scrollers excluded by design)
  out.escapes = [...fx.querySelectorAll('.ds-state,.card,.banner,.tabs,.seg,.ds-table-wrap,.ds-exam-bar,h1,.page-head')]
    .filter((el) => { const r = el.getBoundingClientRect(); return r.left < -1 || r.right > vw + 1; })
    .map((el) => el.className + ':' + Math.round(el.getBoundingClientRect().right) + '>' + vw);
  out.smallTargets = [...fx.querySelectorAll('button,input:not([type=checkbox]),select,textarea,.tab,.chip,.ds-check')]
    .filter((el) => el.getBoundingClientRect().height < 47.5)
    .map((el) => (el.className || el.tagName) + ':' + Math.round(el.getBoundingClientRect().height));
  out.states = [...fx.querySelectorAll('.ds-state')].map((el) => {
    const bg = getComputedStyle(el).backgroundColor;
    const title = el.querySelector('.ds-state__title'), body = el.querySelector('.ds-state__body');
    return { name: el.dataset.state,
      titleRatio: +ratio(getComputedStyle(title).color, bg).toFixed(2),
      bodyRatio: +ratio(getComputedStyle(body).color, bg).toFixed(2),
      titleClipped: title.scrollWidth > title.clientWidth + 1 };
  });
  const muted = fx.querySelector('.card .muted');
  out.mutedRatio = +ratio(getComputedStyle(muted).color, getComputedStyle(muted.closest('.card')).backgroundColor).toFixed(2);
  const dis = fx.querySelector('button[disabled]');
  out.disabledRatio = +ratio(getComputedStyle(dis).color, getComputedStyle(dis).backgroundColor).toFixed(2);
  out.chipRatios = [...fx.querySelectorAll('.chip.ok,.chip.err,.chip.warn,.chip.info,.chip.offline')]
    .map((el) => +ratio(getComputedStyle(el).color, getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)' ? getComputedStyle(document.body).backgroundColor : getComputedStyle(el).backgroundColor).toFixed(2));
  out.h1Clipped = fx.querySelector('h1').scrollWidth > fx.querySelector('h1').clientWidth + 1;
  const tw = fx.querySelector('.ds-table-wrap');
  out.tableWrap = { within: tw.getBoundingClientRect().right <= vw + 1, scrollsInternally: tw.scrollWidth >= tw.clientWidth };
  const nav = document.getElementById('bottomnav');
  out.nav = { count: nav.querySelectorAll('button').length,
    clipped: [...nav.querySelectorAll('button span')].filter((s) => s.scrollWidth > s.clientWidth + 1).map((s) => s.textContent),
    minH: Math.min(...[...nav.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height)) };
  return out;
})()`;

async function injectFixture(browser) {
  await browser.evaluate(`document.getElementById('view').innerHTML = ${JSON.stringify(FIXTURE)}; true`);
  await sleep(250);
}

test('design slice 2: states + dense screens at 320/390/430, light and dark', async (t) => {
  const browser = await launchBrowser(); t.after(async () => { await browser.close(); });
  await bootApp(browser, 'http://apex.test/index.html');
  // real home screen (not just the fixture) must not overflow at 320
  await browser.setViewport(320);
  await sleep(400);
  const home = await browser.evaluate(`({ doc: document.documentElement.scrollWidth - innerWidth,
    main: document.getElementById('main').scrollWidth - document.getElementById('main').clientWidth,
    nav: document.querySelectorAll('#bottomnav button').length })`);
  assert.ok(home.doc <= 1 && home.main <= 1 && home.nav === 5, 'real home @320 ' + JSON.stringify(home));
  await injectFixture(browser);
  for (const theme of ['light', 'dark']) {
    await browser.setMedia([{ name: 'prefers-color-scheme', value: theme }]);
    await browser.evaluate(`document.documentElement.dataset.theme = '${theme}'; true`);
    await sleep(700); // let card background transitions settle before contrast reads
    for (const width of [320, 390, 430]) {
      await browser.setViewport(width);
      await sleep(300);
      const r = await browser.evaluate(MEASURE);
      const tag = theme + '@' + width + ' ' + JSON.stringify(r);
      assert.ok(r.docOverflow <= 1 && r.mainOverflow <= 1, 'horizontal overflow ' + tag);
      assert.deepEqual(r.escapes, [], 'escaping elements ' + tag);
      assert.deepEqual(r.smallTargets, [], 'touch targets <48 ' + tag);
      assert.equal(r.states.length, 8, tag);
      for (const s of r.states) {
        assert.ok(s.titleRatio >= 4.5 && s.bodyRatio >= 4.5, 'state contrast ' + s.name + ' ' + tag);
        assert.equal(s.titleClipped, false, 'state title clipped ' + s.name + ' ' + tag);
      }
      assert.ok(r.mutedRatio >= 4.5, 'secondary contrast ' + tag);
      assert.ok(r.disabledRatio >= 4.5, 'disabled contrast ' + tag);
      assert.ok(r.chipRatios.every((x) => x >= 4.5), 'chip contrast ' + tag);
      assert.equal(r.h1Clipped, false, 'h1 clipped ' + tag);
      assert.ok(r.tableWrap.within, 'table wrap escapes ' + tag);
      assert.equal(r.nav.count, 5, tag);
      assert.deepEqual(r.nav.clipped, [], 'nav labels clipped ' + tag);
      assert.ok(r.nav.minH >= 48, 'nav height ' + tag);
    }
  }
  // last content must scroll clear of nav + Zolai FAB + floating timer
  await browser.setViewport(390);
  await sleep(300);
  const clear = await browser.evaluate(`(async () => {
    const main = document.getElementById('main');
    main.style.scrollBehavior = 'auto';
    main.scrollTop = main.scrollHeight;
    await new Promise((r) => setTimeout(r, 350));
    const last = document.getElementById('ds-last').getBoundingClientRect();
    const fab = document.querySelector('.zb-fab')?.getBoundingClientRect();
    const nav = document.getElementById('bottomnav').getBoundingClientRect();
    const fp = document.querySelector('.fp-root')?.getBoundingClientRect();
    return { lastBottom: Math.round(last.bottom), fabTop: fab && Math.round(fab.top),
      navTop: Math.round(nav.top), fpTop: fp && Math.round(fp.top),
      padBottom: parseFloat(getComputedStyle(main).paddingBottom) };
  })()`);
  assert.ok(clear.lastBottom <= clear.navTop + 1, 'nav covers last content ' + JSON.stringify(clear));
  if (clear.fabTop) assert.ok(clear.lastBottom <= clear.fabTop + 1, 'Zolai FAB covers last content ' + JSON.stringify(clear));
  if (clear.fpTop) assert.ok(clear.lastBottom <= clear.fpTop + 1, 'floating timer covers last content ' + JSON.stringify(clear));
});

test('design slice 2: 200% text zoom simulation + reduced motion', async (t) => {
  const browser = await launchBrowser(); t.after(async () => { await browser.close(); });
  await bootApp(browser, 'http://apex.test/index.html');
  await injectFixture(browser);
  // 200% text zoom simulated as root font-size 32px (2x the 16px default);
  // rem-based type (nav, inputs, state body) must wrap, never clip/overflow.
  await browser.evaluate(`document.documentElement.style.fontSize = '32px'; true`);
  for (const width of [320, 390]) {
    await browser.setViewport(width);
    await sleep(300);
    const r = await browser.evaluate(MEASURE);
    const tag = 'zoom200@' + width + ' ' + JSON.stringify(r);
    assert.ok(r.docOverflow <= 1 && r.mainOverflow <= 1, 'horizontal overflow ' + tag);
    assert.deepEqual(r.escapes, [], 'escaping elements ' + tag);
    assert.deepEqual(r.smallTargets, [], 'touch targets <48 ' + tag);
    assert.equal(r.h1Clipped, false, 'h1 clipped ' + tag);
    assert.deepEqual(r.nav.clipped, [], 'nav labels clipped at 200% ' + tag);
    assert.ok(r.states.every((s) => !s.titleClipped), 'state titles clipped at 200% ' + tag);
  }
  await browser.setMedia([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await sleep(200);
  const motion = await browser.evaluate(`(() => {
    const sp = document.querySelector('.ds-spinner');
    const sk = document.querySelector('.ds-skel');
    return { spinner: getComputedStyle(sp).animationName, skeleton: getComputedStyle(sk).animationName,
      scroll: getComputedStyle(document.documentElement).scrollBehavior };
  })()`);
  assert.equal(motion.spinner, 'none', JSON.stringify(motion));
  assert.equal(motion.skeleton, 'none', JSON.stringify(motion));
});
