/* APEX v5.317 chat design (Fariss 2026-12-23): WhatsApp/Telegram-like chats.
   Full-width question row + send, NO grey placeholder, themes + gallery
   background per chat (local only), full space, composer glued to keyboard
   (visualViewport), no repeated system notices. Keys untouched/local. */
(function () {
  'use strict';
  var THEMES = {
    apex:   { name: 'APEX',   bg: '#ECE7F7', me: '#6948CC', them: '#FFFFFF', ink: '#1E1B3A' },
    wa:     { name: 'واتساب', bg: '#ECE5DD', me: '#D9FDD3', them: '#FFFFFF', ink: '#111B21' },
    tg:     { name: 'تليجرام', bg: '#0E1621', me: '#2B5278', them: '#182533', ink: '#FFFFFF' },
    night:  { name: 'ليلي',   bg: '#12101F', me: '#5B45B8', them: '#221E3D', ink: '#F2F0FF' },
    sand:   { name: 'رملي',   bg: '#F3E9D7', me: '#E8C98A', them: '#FFFDF7', ink: '#3A2E1B' }
  };
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var css = [
    '.axd-chat{background:var(--axd-bg,#ECE7F7)!important;background-size:cover!important;background-position:center!important}',
    '.axd-chat .apex-chat-log,.axd-chat .zb-body,.axd-chat .amr-body{background:transparent!important}',
    '.axd-chat .apex-bub.u,.axd-chat .zb-m.me,.axd-chat .amr-m.u{background:var(--axd-me,#6948CC)!important}',
    '.axd-chat .apex-bub.a,.axd-chat .zb-m.them,.axd-chat .amr-m.a{background:var(--axd-them,#fff)!important;color:var(--axd-ink,#1E1B3A)!important}',
    /* composer: question row full width + round send, glued to keyboard */
    '.axd-comp{display:flex!important;gap:8px;align-items:flex-end;width:100%;box-sizing:border-box;padding:8px;background:transparent;border-top:0!important}',
    '.axd-comp textarea{flex:1 1 auto!important;width:100%!important;min-width:0;min-height:52px;max-height:130px;border-radius:26px!important;padding:14px 18px!important;font-size:1rem;resize:none;box-shadow:0 1px 4px rgba(0,0,0,.18)}',
    '.axd-comp textarea::placeholder{color:transparent!important}',
    '.axd-send{flex:none!important;width:52px!important;height:52px!important;min-height:52px!important;border-radius:50%!important;padding:0!important;display:grid;place-items:center;font-size:20px;background:#6948CC!important;color:#fff!important;border:0!important;box-shadow:0 2px 8px rgba(80,50,180,.4)}',
    '.axd-send span{display:none}',
    '.axd-bar{display:flex;gap:6px;align-items:center;padding:4px 10px;flex:none;flex-wrap:wrap}',
    '.axd-bar button{border:1px solid rgba(0,0,0,.15);background:rgba(255,255,255,.85);color:#1E1B3A;border-radius:999px;min-height:36px;padding:4px 12px;font:inherit;font-size:.85rem;font-weight:700;cursor:pointer}',
    '.axd-bar button.on{background:#6948CC;color:#fff}',
    'body.axd-kb nav,body.axd-kb .bottom-nav,body.axd-kb .tabbar{display:none!important}',
    '.zb-sheet,.amr-sheet{height:var(--axd-vvh,100dvh)!important;top:var(--axd-vvt,0px)!important}',
    '.amr-sheet{top:var(--axd-vvt,0px)!important;bottom:auto!important;border-radius:0!important;max-width:100%!important}',
    'body .modal:has(.apex-chat-full){height:var(--axd-vvh,100dvh)!important;max-height:var(--axd-vvh,100dvh)!important}'
  ].join('');
  var st = document.createElement('style'); st.id = 'apex-chat-design-css'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  /* keyboard: track visual viewport so composer sits on the keyboard, no grey gap */
  function vv() {
    var v = window.visualViewport;
    var h = v ? v.height : window.innerHeight, t = v ? v.offsetTop : 0;
    document.documentElement.style.setProperty('--axd-vvh', h + 'px');
    document.documentElement.style.setProperty('--axd-vvt', t + 'px');
    document.body.classList.toggle('axd-kb', !!v && (window.innerHeight - h) > 120);
  }
  if (window.visualViewport) { visualViewport.addEventListener('resize', vv); visualViewport.addEventListener('scroll', vv); }
  window.addEventListener('resize', vv); vv();

  function chatKey(root) {
    if (root.classList.contains('zb-sheet')) return 'zolai';
    if (root.classList.contains('amr-sheet')) return 'muse';
    var h = document.querySelector('.modal h2'); return 'ai:' + (h ? h.textContent.slice(0, 60) : 'ask');
  }
  function applyTheme(root) {
    var key = chatKey(root), prefs = load('apex-chat-theme', {}), p = prefs[key] || {};
    var th = THEMES[p.theme] || THEMES.apex;
    root.classList.add('axd-chat');
    root.style.setProperty('--axd-bg', th.bg); root.style.setProperty('--axd-me', th.me);
    root.style.setProperty('--axd-them', th.them); root.style.setProperty('--axd-ink', th.ink);
    root.style.backgroundImage = p.bg ? 'url(' + p.bg + ')' : '';
    root.querySelectorAll('.axd-bar button[data-th]').forEach(function (b) { b.classList.toggle('on', b.dataset.th === (p.theme || 'apex')); });
  }
  function themeBar(root) {
    if (root.querySelector('.axd-bar')) return;
    var bar = document.createElement('div'); bar.className = 'axd-bar';
    bar.setAttribute('aria-label', 'ثيم الدردشة وخلفية');
    Object.keys(THEMES).forEach(function (id) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.th = id; b.textContent = THEMES[id].name;
      b.onclick = function () { var prefs = load('apex-chat-theme', {}); var k = chatKey(root); prefs[k] = prefs[k] || {}; prefs[k].theme = id; save('apex-chat-theme', prefs); applyTheme(root); };
      bar.appendChild(b);
    });
    var file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
    var gal = document.createElement('button'); gal.type = 'button'; gal.textContent = '🖼 خلفية من المعرض';
    gal.onclick = function () { file.click(); };
    file.onchange = function () {
      var f = file.files && file.files[0]; if (!f) return;
      var img = new Image(), url = URL.createObjectURL(f);
      img.onload = function () {
        var c = document.createElement('canvas'), s = Math.min(1, 900 / img.width);
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var prefs = load('apex-chat-theme', {}), k = chatKey(root);
        prefs[k] = prefs[k] || {}; prefs[k].bg = c.toDataURL('image/jpeg', 0.72);
        save('apex-chat-theme', prefs); applyTheme(root);
      };
      img.src = url;
    };
    var clr = document.createElement('button'); clr.type = 'button'; clr.textContent = 'إزالة الخلفية';
    clr.onclick = function () { var prefs = load('apex-chat-theme', {}), k = chatKey(root); if (prefs[k]) delete prefs[k].bg; save('apex-chat-theme', prefs); applyTheme(root); };
    bar.append(gal, clr, file);
    var log = root.querySelector('.apex-chat-log,.zb-body,.amr-body');
    if (log && log.parentNode) log.parentNode.insertBefore(bar, log); else root.prepend(bar);
  }
  /* dedupe repeated system/sync notices: keep only the latest identical one */
  function dedupe(root) {
    var seen = {};
    root.querySelectorAll('.zb-st,.apex-keybar,[role="status"]').forEach(function (n) {
      var t = (n.textContent || '').trim(); if (!t) return;
      if (seen[t]) seen[t].style.display = 'none';
      seen[t] = n;
    });
    var msgs = root.querySelectorAll('.zb-body > *, .amr-body > *, .apex-chat-log > *');
    var last = null, lastText = '';
    msgs.forEach(function (m) {
      var t = (m.textContent || '').trim();
      if (t && t === lastText && /تعذ|مزامنة|sync|failed/i.test(t)) m.style.display = 'none';
      else { last = m; lastText = t; }
    });
  }
  function enhance(root) {
    if (!root || root.dataset.axd) { if (root) { applyTheme(root); dedupe(root); } return; }
    root.dataset.axd = '1';
    themeBar(root); applyTheme(root); dedupe(root);
    root.querySelectorAll('textarea').forEach(function (ta) {
      ta.removeAttribute('placeholder'); /* no grey example text (Fariss) */
      if (!ta.getAttribute('aria-label')) ta.setAttribute('aria-label', 'اكتب سؤالك');
    });
    root.querySelectorAll('.apex-chat-comp,.zb-composer .zb-row,.amr-foot').forEach(function (c) {
      c.classList.add('axd-comp');
      c.querySelectorAll('button').forEach(function (b) {
        if (/إرسال|اسأل|➤|send/i.test(b.textContent || '') || b.classList.contains('zb-send')) {
          b.classList.add('axd-send'); b.setAttribute('aria-label', 'إرسال'); b.title = 'إرسال';
          if (!/➤/.test(b.textContent)) b.innerHTML = '➤';
        }
      });
    });
  }
  function scan() {
    document.querySelectorAll('.apex-chat-full,.zb-sheet,.amr-sheet').forEach(enhance);
  }
  new MutationObserver(function () { scan(); }).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== 'loading') scan(); else document.addEventListener('DOMContentLoaded', scan);
  window.APEX_CHAT_DESIGN = { themes: THEMES, scan: scan };
})();
