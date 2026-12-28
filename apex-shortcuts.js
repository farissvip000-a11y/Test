/* APEX v10 — keyboard shortcuts for laptop users (Fariss: «في ناس بستخدمو
   لابتوب اعمل اختصارات لكل شاشة وحاول الاختصارات تكون واضحة وساهلة»).
   Benefit filter: every shortcut maps to a frequent action; nothing here
   fires while typing (except Esc / Alt-navigation), and no browser shortcut
   is hijacked (no Ctrl+T/W/N/R, no Ctrl+K). Players/readers keep their
   existing data-kb handlers; this layer adds global navigation, search,
   library multi-select, exams, anatomy, chat and settings, plus a clear
   categorized help list on "?" and a visible «⌨ اختصارات» button. */
(function () {
  'use strict';
  if (window.__apexShortcuts) return; window.__apexShortcuts = true;
  const ar = () => (document.documentElement.lang || 'ar') !== 'en';
  const L = (a, e) => (ar() ? a : e);
  const route = () => (location.hash.replace(/^#\/?/, '').split('/')[0] || 'home');
  const go = (r) => { location.hash = '#/' + r; };
  const visible = (el) => !!el && el.isConnected && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none'; /* offsetParent is null inside position:fixed bars */
  const typing = (e) => {
    const t = e.target;
    return !!t && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName || ''));
  };
  const clickText = (root, texts) => {
    const bs = [...(root || document).querySelectorAll('button')].filter((b) => visible(b) && !b.disabled);
    const b = bs.find((x) => texts.some((s) => x.textContent.includes(s)));
    if (b) { b.click(); return true; }
    return false;
  };

  /* ---- categorized help: current screen first, then global ---- */
  const NAV = [
    ['Alt+H', 'home', 'الرئيسية', 'Home'], ['Alt+L', 'library', 'المكتبة', 'Library'],
    ['Alt+F', 'flashcards', 'البطاقات', 'Flashcards'], ['Alt+E', 'exams', 'الامتحانات', 'Exams'],
    ['Alt+A', 'anatomy', 'التشريح', 'Anatomy'], ['Alt+C', 'ai', 'المحادثة / المساعد', 'Chat / assistant'],
    ['Alt+N', 'notes', 'الملاحظات', 'Notes'], ['Alt+P', 'planner', 'الخطة', 'Planner'],
    ['Alt+,', 'settings', 'الإعدادات', 'Settings'],
  ];
  const SECTIONS = {
    global: { title: ['عام — كل الشاشات', 'Global — every screen'], rows: [
      ...NAV.map(([k, , a, e]) => [k, [a, e]]),
      ['/', ['بحث — يركّز خانة البحث', 'Search — focus the search box']],
      ['?', ['قائمة الاختصارات هذه', 'This shortcuts list']],
      ['Esc', ['إغلاق / إلغاء / خروج من الكتابة', 'Close / cancel / leave typing']],
    ] },
    library: { title: ['المكتبة والتحديد المتعدد', 'Library & multi-select'], rows: [
      ['Ctrl+A', ['تحديد كل الملفات الظاهرة', 'Select all visible files']],
      ['Delete', ['مسح المحدد (بتأكيد وتراجع)', 'Delete selected (confirm + undo)']],
      ['Alt+M', ['نقل المحدد لمجلد', 'Move selected to a folder']],
      ['Alt+Shift+C', ['نسخ المحدد', 'Copy selected']],
      ['Alt+Shift+S', ['مشاركة المحدد', 'Share selected']],
      ['Esc', ['إلغاء التحديد', 'Cancel selection']],
    ] },
    exams: { title: ['الامتحانات', 'Exams'], rows: [
      ['1 – 4', ['اختيار الإجابة', 'Choose an answer']],
      ['← / →', ['السؤال السابق / التالي', 'Previous / next question']],
      ['F', ['علّم للمراجعة', 'Mark for review']],
    ] },
    flashcards: { title: ['البطاقات', 'Flashcards'], rows: [
      ['Space / Enter', ['قلب البطاقة، ثم «جيد»', 'Flip card, then Good']],
      ['1 – 4', ['تقييم: مجددًا / صعب / جيد / سهل', 'Rate: Again / Hard / Good / Easy']],
    ] },
    player: { title: ['المشغلات والقراء', 'Players & readers'], rows: [
      ['Space / K', ['تشغيل / إيقاف (فيديو وصوت)', 'Play / pause (video & audio)']],
      ['← / →', ['صفحة/شريحة أو 5 ثوانٍ', 'Page/slide or 5 seconds']],
      ['F', ['ملء الشاشة', 'Fullscreen']],
      ['+ / − / 0', ['تكبير / تصغير / إعادة الحجم (قراء)', 'Zoom in / out / reset (readers)']],
    ] },
    anatomy: { title: ['التشريح', 'Anatomy'], rows: [
      ['/', ['بحث / تصفية المكونات', 'Search / filter structures']],
      ['R', ['إعادة ضبط العرض', 'Reset view']],
      ['F', ['ملء الشاشة', 'Fullscreen']],
    ] },
    ai: { title: ['المحادثة', 'Chat'], rows: [
      ['Alt+C', ['التركيز على خانة الكتابة', 'Focus the message box']],
      ['Ctrl+Enter', ['إرسال الرسالة', 'Send message']],
      ['Esc', ['الخروج من خانة الكتابة', 'Leave the message box']],
    ] },
    settings: { title: ['الإعدادات', 'Settings'], rows: [
      ['/', ['التركيز على أول خانة بحث/إدخال', 'Focus the first search/input']],
      ['Alt+,', ['فتح الإعدادات من أي شاشة', 'Open settings from anywhere']],
    ] },
  };
  function currentKind() {
    if (document.querySelector('[data-kb]')) return 'player';
    const r = route();
    if (r === 'library') return 'library';
    if (r === 'exams') return 'exams';
    if (r === 'flashcards') return 'flashcards';
    if (r === 'anatomy') return 'anatomy';
    if (r === 'ai') return 'ai';
    if (r === 'settings') return 'settings';
    return null;
  }
  function help() {
    const old = document.getElementById('apex-sc-help');
    if (old) { old.remove(); return; }
    const isAr = ar();
    const box = document.createElement('div');
    box.id = 'apex-sc-help'; box.setAttribute('dir', isAr ? 'rtl' : 'ltr');
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;';
    const card = document.createElement('div');
    card.style.cssText = 'background:var(--surface,#fff);color:var(--text,#111);border-radius:14px;padding:16px 18px;max-width:460px;width:100%;max-height:86vh;overflow:auto;box-shadow:0 10px 40px rgba(0,0,0,.35);font:14px/1.5 system-ui,sans-serif;';
    const title = document.createElement('div');
    title.style.cssText = 'font-weight:800;font-size:16px;margin-bottom:6px;';
    title.textContent = L('⌨ اختصارات لوحة المفاتيح', '⌨ Keyboard shortcuts');
    card.appendChild(title);
    const cur = currentKind();
    const order = [...(cur ? [cur] : []), 'global', ...Object.keys(SECTIONS).filter((k) => k !== cur && k !== 'global')];
    order.forEach((kind) => {
      const sec = SECTIONS[kind]; if (!sec) return;
      const h = document.createElement('div');
      h.style.cssText = 'font-weight:700;margin:12px 0 4px;color:var(--accent,#718C7A);';
      h.textContent = sec.title[isAr ? 0 : 1] + (kind === cur ? L(' — الشاشة الحالية', ' — current screen') : '');
      card.appendChild(h);
      sec.rows.forEach(([keys, labels]) => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:10px;align-items:baseline;padding:4px 0;border-bottom:1px solid var(--border,#eee);';
        const k = document.createElement('kbd');
        k.style.cssText = 'flex:0 0 auto;direction:ltr;background:var(--surface2,#f1f3f5);border:1px solid var(--border,#ccc);border-radius:6px;padding:2px 7px;font-family:ui-monospace,monospace;font-size:12.5px;white-space:nowrap;';
        k.textContent = keys;
        const d = document.createElement('span');
        d.textContent = labels[isAr ? 0 : 1];
        row.append(k, d); card.appendChild(row);
      });
    });
    const hint = document.createElement('div');
    hint.style.cssText = 'margin-top:10px;font-size:12px;opacity:.7;';
    hint.textContent = L('اضغط ? أو Esc أو اضغط في أي مكان للإغلاق. الاختصارات لا تعمل أثناء الكتابة.', 'Press ? or Esc, or click anywhere, to close. Shortcuts pause while typing.');
    card.appendChild(hint);
    box.appendChild(card);
    box.addEventListener('pointerdown', () => box.remove());
    document.body.appendChild(box);
  }

  /* visible button + nav tooltips (hints where a keyboard exists) */
  function decorate() {
    const side = document.getElementById('sidebar');
    if (side && !document.getElementById('apex-sc-btn')) {
      const b = document.createElement('button');
      b.id = 'apex-sc-btn'; b.type = 'button'; b.className = 'nav-item';
      b.title = L('اختصارات لوحة المفاتيح (?)', 'Keyboard shortcuts (?)');
      b.innerHTML = '<span aria-hidden="true">⌨</span><span>' + L('اختصارات', 'Shortcuts') + '</span>';
      b.onclick = help;
      side.appendChild(b);
    }
    NAV.forEach(([keys, r]) => {
      document.querySelectorAll('#sidebar a[href="#/' + r + '"], #sidebar button[data-route="' + r + '"]').forEach((el) => {
        if (!el.title.includes(keys)) el.title = (el.title ? el.title + ' ' : '') + '(' + keys + ')';
      });
    });
  }
  const mo = new MutationObserver(() => decorate());
  const start = () => {
    decorate();
    const s = document.getElementById('sidebar');
    if (s) mo.observe(s, { childList: true });
    /* sidebar is rendered by the app after boot: retry until the button lands */
    let tries = 0;
    const iv = setInterval(() => { decorate(); if (document.getElementById('apex-sc-btn') || ++tries > 40) clearInterval(iv); }, 500);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  function focusSearch() {
    const inputs = [...document.querySelectorAll('input[type="search"], input[placeholder*="ابحث"], input[placeholder*="بحث"], input[placeholder*="earch"]')].filter(visible);
    if (inputs.length) { inputs[0].focus(); inputs[0].select && inputs[0].select(); return true; }
    if (route() !== 'search') { go('search'); setTimeout(focusSearch, 600); return true; }
    const any = [...document.querySelectorAll('#main input, #view input')].filter(visible)[0];
    if (any) { any.focus(); return true; }
    return false;
  }
  function focusComposer() {
    const tas = [...document.querySelectorAll('textarea')].filter(visible);
    if (tas.length) { tas[tas.length - 1].focus(); return true; }
    return false;
  }

  document.addEventListener('keydown', (e) => { /* capture: Esc-cancel-selection and ? must win over modal-stack Esc */
    const helpOpen = document.getElementById('apex-sc-help');
    if (helpOpen) {
      if (e.key === '?' || e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); helpOpen.remove(); }
      return;
    }
    if (e.isComposing) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const isTyping = typing(e);

    /* Esc: leave typing / cancel library selection (modals keep their own Esc) */
    if (e.key === 'Escape') {
      const bar = document.getElementById('apex-sel-bar');
      if (bar && getComputedStyle(bar).display !== 'none') {
        if (clickText(bar, ['إلغاء التحديد', 'Cancel'])) { e.preventDefault(); return; }
      }
      if (isTyping) { e.target.blur(); e.preventDefault(); }
      return;
    }

    /* Alt+letter navigation — safe even while typing, no browser clash */
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      if (e.shiftKey && route() === 'library') {
        const bar = document.getElementById('apex-sel-bar');
        if (bar && getComputedStyle(bar).display !== 'none') {
          if (key === 'c' && clickText(bar, ['نسخ', 'Copy'])) { e.preventDefault(); return; }
          if (key === 's' && clickText(bar, ['مشاركة', 'Share'])) { e.preventDefault(); return; }
        }
      }
      if (!e.shiftKey) {
        const hit = NAV.find(([k]) => k === 'Alt+' + (e.key === ',' ? ',' : key.toUpperCase()));
        if (hit) {
          e.preventDefault();
          if (route() !== hit[1]) go(hit[1]);
          if (hit[1] === 'ai') setTimeout(focusComposer, 500);
          return;
        }
        if (key === 'm' && route() === 'library') {
          const bar = document.getElementById('apex-sel-bar');
          if (bar && getComputedStyle(bar).display !== 'none' && clickText(bar, ['نقل لمجلد', 'Move'])) { e.preventDefault(); return; }
        }
      }
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      /* library select-all only; Ctrl+A stays native in text fields */
      if ((!isTyping || !(e.target.value || '')) && key === 'a' && route() === 'library' /* empty search box: Ctrl+A means select files; with text it stays native */ && document.querySelector('.doc-card[data-doc-id]')) {
        const bar = document.getElementById('apex-sel-bar');
        if (!bar || getComputedStyle(bar).display === 'none') clickText(document, ['تحديد ملفات', 'Select files']);
        let tries = 0;
        const iv = setInterval(() => {
          const b2 = document.getElementById('apex-sel-bar');
          const cnt = b2 && b2.querySelector('.sel-count');
          if (cnt && /[1-9]/.test(cnt.textContent)) { clearInterval(iv); return; }
          if (b2) clickText(b2, ['تحديد الكل', 'Select all']);
          if (++tries > 10) clearInterval(iv);
        }, 120);
        e.preventDefault();
      }
      return;
    }
    if (isTyping) return;

    if (e.key === '?') { e.preventDefault(); help(); return; }
    if (e.key === '/') { if (focusSearch()) e.preventDefault(); return; }

    const r = route();
    const playerOpen = !!document.querySelector('[data-kb]');

    /* library selection actions */
    if (r === 'library') {
      const bar = document.getElementById('apex-sel-bar');
      const selecting = bar && getComputedStyle(bar).display !== 'none';
      if (selecting && (e.key === 'Delete' || e.key === 'Backspace')) {
        if (clickText(bar, ['مسح', 'Delete'])) e.preventDefault();
        return;
      }
    }

    /* exams: answers + navigation + flag (only when options are on screen) */
    if (r === 'exams' && document.querySelector('.q-opt')) {
      if (/^[1-4]$/.test(e.key)) {
        const opt = document.querySelectorAll('.q-opt')[Number(e.key) - 1];
        if (opt && visible(opt)) { opt.click(); e.preventDefault(); }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        /* RTL: Right = previous, Left = next (matches reading direction) */
        const next = ar() ? e.key === 'ArrowLeft' : e.key === 'ArrowRight';
        if (clickText(document.querySelector('.ds-exam-nav') || document, next ? ['التالي', 'Next'] : ['السابق', 'Previous'])) e.preventDefault();
        return;
      }
      if (key === 'f') { if (clickText(document, ['علّم للمراجعة', 'إزالة العلامة', 'Mark for review', 'Unmark'])) e.preventDefault(); return; }
    }

    /* anatomy: reset view / fullscreen via its own buttons */
    if (r === 'anatomy' && !playerOpen) {
      if (key === 'r') { if (clickText(document, ['إعادة ضبط', 'إعادة العرض', 'Reset'])) e.preventDefault(); return; }
      if (key === 'f') { if (clickText(document, ['ملء الشاشة', 'Fullscreen', 'Full screen'])) e.preventDefault(); return; }
    }

    /* audio player (video/readers already handled by data-kb layer) */
    if (!playerOpen) {
      const media = [...document.querySelectorAll('audio')].filter((m) => m.src || m.currentSrc)[0];
      if (media) {
        if (e.code === 'Space' || key === 'k') {
          if (e.target.tagName !== 'BUTTON') { media.paused ? media.play().catch(() => {}) : media.pause(); e.preventDefault(); }
          return;
        }
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          const fwd = ar() ? e.key === 'ArrowLeft' : e.key === 'ArrowRight';
          media.currentTime = Math.max(0, media.currentTime + (fwd ? 5 : -5) * (e.shiftKey ? 2 : 1));
          e.preventDefault(); return;
        }
      }
    }
  }, true);
  window.APEX_SHORTCUTS = { help, sections: SECTIONS, nav: NAV };
})();
