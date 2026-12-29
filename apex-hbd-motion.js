/* APEX 27 v10 — Human-Body-Diagram movement architecture, assembled whole.
   Fariss 2026-12-29: «ركب Human-Body-Diagram كامل كمعمارية حركة مع
   Z-Anatomy، بدون ترقيع». The movement core is the complete
   Human-Body-Diagram engine (Rust/WASM, WebGPU + WebGL2 fallback):
   135 joints, 98 DOFs, 59 movements, scapula gliding on the ribs,
   muscles on bone-held tracks bending around joints, volume-preserving
   shortening/thickening, per-muscle work/yield roles with timing.
   It replaces the invented 21-movement layer outright — no patched
   weights, no imaginary movement. The Z-Anatomy atlas (3,398 named
   structures, Arabic, offline, PDF/PPT summon) stays untouched beside
   it for full exploration; both derive from Z-Anatomy/BodyParts3D.
   Male body only (Fariss cancelled the female model): the female
   switch, packs and figures are removed from the shipped copy.
   Nothing downloads until Fariss presses; then packs cache for offline.
   Licences: engine code MIT © 2026 Farzam Karimi; model CC BY-SA 4.0,
   adapted from Z-Anatomy by Gauthier Kervyn and contributors, itself
   built on BodyParts3D © DBCLS CC BY 4.0. Credit also in-panel. */
(function () {
  'use strict';
  var SRC = 'anatomy/hbd/index.html#move';
  var open = false;
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function css() {
    if (document.getElementById('apex-hbd-css')) return;
    var s = el('style'); s.id = 'apex-hbd-css';
    s.textContent =
      '.hbd-btn{background:#2a2340;color:#f2eef8;border:1px solid #4a3d6e;border-radius:12px;padding:8px 14px;cursor:pointer;font:inherit}' +
      '.hbd-entry{margin-inline-start:8px}' +
      '.hbd-panel{position:absolute;inset:0;z-index:40;background:#171226;display:flex;flex-direction:column}' +
      '.hbd-head{display:flex;align-items:center;gap:8px;padding:10px 12px;color:#f2eef8}' +
      '.hbd-head .sp{flex:1}' +
      '.hbd-frame{flex:1;min-height:0;border:0;width:100%;background:#171226}' +
      '.hbd-consent{padding:18px 16px;color:#f2eef8;line-height:1.9;max-width:640px;margin:auto}' +
      '.hbd-consent .hbd-btn{background:#7c6bb0;border-color:#7c6bb0;color:#fff;padding:12px 20px}';
    document.head.appendChild(s);
  }
  function entryButton() {
    var top = document.querySelector('.an-top');
    if (!top || top.querySelector('.hbd-entry')) return;
    css();
    var b = el('button', 'hbd-btn hbd-entry', 'الحركة المتناسقة');
    b.type = 'button';
    b.setAttribute('aria-label', 'الحركة المتناسقة — Human-Body-Diagram');
    b.onclick = openPanel;
    top.appendChild(b);
  }
  function watch() {
    entryButton();
    new MutationObserver(entryButton).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();

  function openPanel() {
    if (open) return;
    open = true; css();
    var root = document.querySelector('.an-studio-root') || document.body;
    var panel = el('section', 'hbd-panel'); panel.id = 'apex-hbd-panel';
    var head = el('div', 'hbd-head');
    head.appendChild(el('b', null, 'الحركة المتناسقة — 135 مفصلًا · 59 حركة'));
    head.appendChild(el('span', 'sp'));
    var close = el('button', 'hbd-btn', 'إغلاق'); close.type = 'button';
    close.onclick = function () { open = false; panel.remove(); };
    head.appendChild(close);
    panel.appendChild(head);
    var consent = el('div', 'hbd-consent');
    consent.appendChild(el('p', null,
      'نواة حركة Human-Body-Diagram كاملة: جسم واحد متناسق، لوح الكتف ينزلق على الأضلاع، ' +
      'العضلات على مسارات تثبتها العظام وتنحني حول المفاصل، والعضلة القصيرة تسمك بحفظ الحجم. ' +
      '59 حركة بأدوار العضلات وتوقيتها. أطلس Z-Anatomy الكامل (3,398 تركيبًا) باقٍ كما هو للاستكشاف.'));
    consent.appendChild(el('p', null,
      'ما في تنزيل إلا بضغطتك: البداية حوالي 2MB، وتفاصيل أدق تصل تدريجيًا حسب ما تفتح، ثم يعمل من الكاش أوفلاين.'));
    var go = el('button', 'hbd-btn', 'تشغيل نواة الحركة'); go.type = 'button';
    go.onclick = function () {
      consent.remove();
      var f = el('iframe', 'hbd-frame');
      f.title = 'Human-Body-Diagram — الحركة المتناسقة';
      f.src = SRC;
      panel.appendChild(f);
    };
    consent.appendChild(go);
    consent.appendChild(el('p', null,
      'المصدر: Human-Body-Diagram (الكود MIT © Farzam Karimi)، النموذج CC BY-SA 4.0 مقتبس من Z-Anatomy ' +
      'لـGauthier Kervyn ومساهمين، المبني على BodyParts3D © DBCLS.'));
    panel.appendChild(consent);
    root.appendChild(panel);
  }
  window.APEX_HBD = { open: openPanel, src: SRC, joints: 135, movements: 59 };
})();
