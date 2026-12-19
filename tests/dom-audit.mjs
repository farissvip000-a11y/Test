// APEX 27 — DOM audit (round 2, Team A). Real-browser checks, not CSS guesses:
//   * every interactive target >= 48x48 (buttons, tabs, chips, icon buttons,
//     inputs, selects, summaries, role=button) in every reachable view,
//     including modals / bottom sheets / menus opened during the walk;
//   * exactly one primary action per work area (card / modal / page head /
//     toolbar / hero / form section);
//   * no horizontal overflow at 320/360/390/430/768/1024;
//   * contrast >= 4.5:1 for normal text pairs (computed from live styles);
//   * :focus-visible outline present; prefers-reduced-motion honoured;
//   * boot with zero console errors and zero CSP violations.
// Usage: node tests/dom-audit.mjs [--json out.json]   (exit 1 on any failure)
import { writeFileSync } from 'node:fs';
import { startServer, launchBrowser, bootApp, sleep } from './cdp-harness.mjs';

const WIDTHS = [320, 360, 390, 430, 768, 1024];
const MIN = 48;

const AUDIT_FN = `(() => {
  const MIN = ${MIN};
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
  const label = (el) => (el.getAttribute('aria-label') || el.textContent || el.className || el.tagName).trim().slice(0, 60).replace(/\\s+/g, ' ');
  const targets = [...document.querySelectorAll('button, a.btn, a.nav-item, [role="button"], summary, input, select, textarea, .tab, .chip, .ds-seg-item, [tabindex]')].filter(vis);
  const small = [];
  for (const el of targets) {
    if (el.type === 'checkbox' || el.type === 'radio') {
      const lab = el.closest('label'); const r = lab ? lab.getBoundingClientRect() : el.getBoundingClientRect();
      if (r.width < MIN - 0.5 || r.height < MIN - 0.5) small.push({ el: label(el), kind: 'checkbox-label', w: Math.round(r.width), h: Math.round(r.height) });
      continue;
    }
    if (el.tagName === 'A' && !el.classList.contains('btn') && !el.closest('nav')) continue; // inline text links: WCAG inline exception
    const r = el.getBoundingClientRect();
    if (r.width < MIN - 0.5 || r.height < MIN - 0.5) small.push({ el: label(el), cls: String(el.className).slice(0, 50), w: Math.round(r.width), h: Math.round(r.height) });
  }
  // one primary per work area
  const areas = [...document.querySelectorAll('.card, .modal, .page-head, .toolbar, .hero, form, .ds-exam-bar, .modal .actions')].filter(vis);
  const multiPrimary = [];
  for (const a of areas) {
    const prim = [...a.querySelectorAll('.btn-primary, .btn:not(.secondary):not(.ghost):not(.tertiary):not(.ok):not(.danger):not(.small), .pri')].filter(vis)
      .filter((b) => b.closest('.card, .modal, .page-head, .toolbar, .hero, form, .ds-exam-bar') === a);
    if (prim.length > 1) multiPrimary.push({ area: String(a.className).slice(0, 40), n: prim.length, labels: prim.map(label).slice(0, 4) });
  }
  const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
  // contrast: live computed pairs
  const lum = (rgb) => { const m = rgb.match(/[\\d.]+/g).map(Number); const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
  const ratio = (fg, bg) => { const a = lum(fg), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const bgOf = (el) => { let n = el; while (n) { const bg = getComputedStyle(n).backgroundColor; if (bg && !/rgba\\(0, 0, 0, 0\\)|transparent/.test(bg)) return bg; n = n.parentElement; } return 'rgb(255,255,255)'; };
  const contrastFails = [];
  const textEls = [...document.querySelectorAll('#view p, #view span, #view b, #view h1, #view h2, #view h3, #view button, #view .muted, #view .small, #view td, #view li')].filter(vis).filter((e) => (e.textContent || '').trim()).slice(0, 400);
  for (const el of textEls) {
    const cs = getComputedStyle(el); const r = ratio(cs.color, bgOf(el));
    const large = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && parseInt(cs.fontWeight) >= 700);
    if (r < (large ? 3 : 4.5)) contrastFails.push({ el: label(el), ratio: +r.toFixed(2), fg: cs.color, bg: bgOf(el) });
  }
  return { targets: targets.length, small, multiPrimary, overflow, scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, contrastFails: contrastFails.slice(0, 12) };
})()`;

async function main() {
  const jsonOut = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : null;
  const { server, url } = await startServer();
  const browser = await launchBrowser();
  const report = { widths: {}, views: [], failures: [] };
  const fail = (msg) => { report.failures.push(msg); console.log('FAIL', msg); };
  try {
    await bootApp(browser, url, { width: 390 });
    if (browser.events.errors.length) fail(`boot console errors: ${browser.events.errors.slice(0, 3).join(' | ')}`);
    if (browser.events.csp.length) fail(`boot CSP violations: ${browser.events.csp.slice(0, 3).join(' | ')}`);
    console.log(`boot: errors=${browser.events.errors.length} csp=${browser.events.csp.length}`);

    // discover views from bottom nav / sidebar
    const navLabels = await browser.evaluate(`[...document.querySelectorAll('#bottomnav button, #sidebar button, #sidebar a')].map(b=>b.textContent.trim()).filter(Boolean)`);
    console.log('nav:', navLabels.join(' · '));

    const seenViews = new Set();
    async function auditView(name) {
      if (seenViews.has(name)) return; seenViews.add(name);
      await sleep(700);
      const r = await browser.evaluate(AUDIT_FN);
      report.views.push({ name, ...r });
      console.log(`view ${name}: targets=${r.targets} small=${r.small.length} multiPrimary=${r.multiPrimary.length} overflow=${r.overflow} contrastFails=${r.contrastFails.length}`);
      r.small.slice(0, 8).forEach((s) => fail(`[${name}] target <48: ${s.el} (${s.cls || s.kind || ''}) ${s.w}x${s.h}`));
      r.multiPrimary.forEach((m) => fail(`[${name}] ${m.n} primaries in ${m.area}: ${m.labels.join(', ')}`));
      if (r.overflow) fail(`[${name}] horizontal overflow ${r.scrollW}>${r.clientW}`);
      r.contrastFails.slice(0, 6).forEach((c) => fail(`[${name}] contrast ${c.ratio} <4.5: ${c.el} fg=${c.fg} bg=${c.bg}`));
      // open first modal-ish trigger if present (overflow menus / settings)
      const opened = await browser.evaluate(`(()=>{ const b=[...document.querySelectorAll('.ds-overflow-btn, [data-menu], button[aria-haspopup]')].find(x=>x.offsetParent); if(b){b.click(); return true;} return false; })()`);
      if (opened) {
        await sleep(400);
        const r2 = await browser.evaluate(AUDIT_FN);
        report.views.push({ name: name + ' +menu', ...r2 });
        r2.small.slice(0, 8).forEach((s) => fail(`[${name}+menu] target <48: ${s.el} ${s.w}x${s.h}`));
        if (r2.overflow) fail(`[${name}+menu] horizontal overflow`);
        await browser.evaluate(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);
      }
    }

    await auditView('home');
    const nNav = await browser.evaluate(`document.querySelectorAll('#bottomnav button').length`);
    for (let i = 0; i < nNav; i++) {
      await browser.evaluate(`document.querySelectorAll('#bottomnav button')[${i}]?.click()`);
      await auditView('nav-' + i);
    }
    // settings / account via sidebar (desktop width shows sidebar)
    await browser.setViewport(1024);
    await sleep(600);
    const sideCount = await browser.evaluate(`document.querySelectorAll('#sidebar button, #sidebar a').length`);
    for (let i = 0; i < Math.min(sideCount, 10); i++) {
      await browser.evaluate(`document.querySelectorAll('#sidebar button, #sidebar a')[${i}]?.click()`);
      await auditView('side-' + i);
    }

    // overflow + target spot-check at every width on home
    for (const w of WIDTHS) {
      await browser.setViewport(w);
      await browser.navigate(url);
      await sleep(1600);
      const r = await browser.evaluate(AUDIT_FN);
      report.widths[w] = { overflow: r.overflow, small: r.small.length, targets: r.targets };
      console.log(`width ${w}: overflow=${r.overflow} small=${r.small.length}/${r.targets}`);
      if (r.overflow) fail(`width ${w}: horizontal overflow ${r.scrollW}>${r.clientW}`);
      r.small.slice(0, 6).forEach((s) => fail(`[w${w}] target <48: ${s.el} ${s.w}x${s.h}`));
    }

    // focus-visible + reduced motion
    await browser.setViewport(390);
    await browser.navigate(url); await sleep(1500);
    const focusOk = await browser.evaluate(`(()=>{ const b=document.querySelector('#view button, #bottomnav button'); if(!b) return false; b.focus(); const cs=getComputedStyle(b); return cs.outlineStyle!=='none' && parseFloat(cs.outlineWidth)>=2; })()`);
    console.log('focus-visible outline:', focusOk);
    if (!focusOk) fail('focus-visible outline missing on first button');
    await browser.S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await sleep(300);
    const rmOk = await browser.evaluate(`(()=>{ const b=document.querySelector('.btn'); if(!b) return false; const cs=getComputedStyle(b); return cs.transitionDuration==='0s' || cs.transitionProperty==='none' || parseFloat(cs.transitionDuration)===0; })()`);
    console.log('reduced-motion honoured:', rmOk);
    if (!rmOk) fail('prefers-reduced-motion not honoured (button transition still active)');
    await browser.S('Emulation.setEmulatedMedia', { features: [] });

    if (browser.events.csp.length) fail(`CSP violations during walk: ${browser.events.csp.slice(0, 3).join(' | ')}`);
  } finally {
    if (jsonOut) writeFileSync(jsonOut, JSON.stringify(report, null, 1));
    await browser.close(); server.close();
  }
  console.log(report.failures.length ? `\nDOM AUDIT: ${report.failures.length} failure(s)` : '\nDOM AUDIT: ALL PASS');
  process.exit(report.failures.length ? 1 : 0);
}
main().catch((e) => { console.error('dom-audit crashed:', e.message); process.exit(2); });
