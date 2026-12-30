/* APEX v10 — home-screen shortcuts support (Fariss 2026-12-30 «اعملهن اي»):
   manifest shortcuts (مهام/ملفات/تشريح/بطاقات) open their sections directly;
   this layer keeps the app-icon badge = today's unfinished tasks (incl.
   overdue) via the Badging API, and sends ONE daily tasks reminder
   notification — only when Fariss enabled reminders in settings AND granted
   notification permission (both respected, never forced). No network. */
(function () {
  'use strict';
  if (window.__apexHomeShortcuts) return; window.__apexHomeShortcuts = true;
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };

  /* Same recurrence rules as planner-logic occursOn/tasksOnDate. */
  function occursOn(t, date) {
    if (!t || !t.date) return false;
    if (t.date === date) return true;
    if (!t.repeat || t.repeat === 'none') return false;
    if (date < t.date) return false;
    if (t.repeatUntil && date > t.repeatUntil) return false;
    const a = parse(t.date), b = parse(date);
    if (t.repeat === 'daily') return true;
    if (t.repeat === 'weekly') return Math.round((b - a) / 86400000) % 7 === 0;
    if (t.repeat === 'monthly') return a.getDate() === b.getDate();
    return false;
  }
  function openTasksToday(tasks, today) {
    return (tasks || []).filter((t) => {
      if (occursOn(t, today)) {
        const done = t.repeat && t.repeat !== 'none' ? (t.doneDates || []).includes(today) : !!t.done;
        return !done;
      }
      /* overdue one-off tasks still need him */
      return !t.done && (!t.repeat || t.repeat === 'none') && t.date && t.date < today;
    }).length;
  }

  function idbAll(store) {
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open('fariss-uni');
        req.onerror = () => resolve([]);
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(store)) { db.close(); resolve([]); return; }
          const tx = db.transaction(store, 'readonly');
          const get = tx.objectStore(store).getAll();
          get.onerror = () => { db.close(); resolve([]); };
          get.onsuccess = () => { const v = get.result || []; db.close(); resolve(v); };
        };
      } catch (e) { resolve([]); }
    });
  }

  let lastBadge = -1;
  async function refreshBadge() {
    const tasks = await idbAll('tasks');
    const n = openTasksToday(tasks, ymd(new Date()));
    if (n !== lastBadge) {
      lastBadge = n;
      try {
        if (n > 0 && navigator.setAppBadge) await navigator.setAppBadge(n);
        else if (navigator.clearAppBadge) await navigator.clearAppBadge();
      } catch (e) { /* badge unsupported on this launcher: honest no-op */ }
    }
    return n;
  }

  async function remindersEnabled() {
    const prefs = await idbAll('prefs');
    for (const p of prefs) {
      const v = p && (p.value !== undefined ? p.value : p);
      const notif = v && (v.notif || (p.key === 'notif' ? v : null));
      if (notif && typeof notif === 'object') return !!notif.enabled && !(notif.types && notif.types.task === false);
    }
    return false; /* default off in APEX: never notify uninvited */
  }

  const REMIND_KEY = 'apex.home.tasksRemindedOn';
  async function dailyReminder() {
    try {
      const today = ymd(new Date());
      if (localStorage.getItem(REMIND_KEY) === today) return;
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const hour = new Date().getHours();
      if (hour < 7 || hour >= 22) return; /* quiet hours mirror settings default */
      if (!(await remindersEnabled())) return;
      const n = await refreshBadge();
      if (!n) return;
      const reg = navigator.serviceWorker && await navigator.serviceWorker.ready;
      if (!reg || !reg.showNotification) return;
      await reg.showNotification('تذكير APEX', {
        body: `عندك ${n} ${n === 1 ? 'مهمة' : 'مهام'} اليوم`,
        icon: 'icon-192.png', badge: 'icon-192.png', dir: 'rtl', lang: 'ar',
        tag: 'apex-tasks-daily', renotify: false,
        data: { url: './#/today', type: 'task' },
      });
      localStorage.setItem(REMIND_KEY, today);
    } catch (e) { /* reminder is best-effort, never breaks the app */ }
  }

  const tick = () => { refreshBadge(); dailyReminder(); };
  tick();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  window.addEventListener('focus', tick);
  window.addEventListener('hashchange', () => setTimeout(refreshBadge, 800));
  setInterval(() => { if (!document.hidden) refreshBadge(); }, 30000);
  window.__apexHomeShortcutsApi = { openTasksToday, occursOn, refreshBadge };
})();
