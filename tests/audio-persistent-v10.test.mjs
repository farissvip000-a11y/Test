// Fariss 2026-12-31: «الصوت بعد أطلع من محله بقيف عايز يكون شغال وأخش PDF»
// + «أو أي محل — الصوت يستمر في أي مكان داخل APEX».
// Functional part runs the real service in a fake DOM (headless Chromium in
// this sandbox cannot reach localhost/workspace, verified 2026-12-31), and
// simulates route changes + a PDF surface replacing #view content.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const lib = readFileSync(root + 'apex-library.js', 'utf8');
const notes = readFileSync(root + 'apex-notes-max.js', 'utf8');
const idx = readFileSync(root + 'index.html', 'utf8');
const svc = readFileSync(root + 'apex-audio-persistent.js', 'utf8');
let pass = 0; const t = (n, fn) => { fn(); pass++; console.log('ok', n); };

t('persistent service loads before library; element outside #view', () => {
  assert(idx.indexOf('apex-audio-persistent.js') > 0);
  assert(idx.indexOf('apex-audio-persistent.js') < idx.indexOf('apex-library.js'));
  assert(svc.includes("app.insertBefore(bar, nav || null)"));
  assert(svc.includes("window.addEventListener('hashchange', function () {"));
  assert(svc.includes('routeGuardUntil = routeGuardStart + 1500'), 'route guard armed on navigation');
  assert(!svc.includes("hashchange', function () { audio.pause"));
});
t('library audio + recording + note attachment use persistent player, leave never pauses', () => {
  assert(lib.includes("PA.load({ id: 'doc:' + id"));
  assert(lib.includes("PA.load({ id: 'rec:' + rec.id"));
  assert(lib.includes('leaving the workspace must NOT stop playback'));
  assert(!lib.includes("content.append(bar.bar, seek, audio);\n        extraCleanups.push(() => { try { audio.pause(); }"));
  assert(notes.includes('ApexPersistentAudio.load'));
});

/* ---- fake DOM ---- */
class El {
  constructor(tag) {
    this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null;
    this.style = {}; this.dataset = {}; this.textContent = ''; this.id = '';
    this._cls = new Set(); this._listeners = {};
    this.classList = {
      toggle: (c, on) => { if (on) this._cls.add(c); else this._cls.delete(c); },
      contains: (c) => this._cls.has(c), add: (c) => this._cls.add(c), remove: (c) => this._cls.delete(c),
    };
  }
  set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get className() { return [...this._cls].join(' '); }
  append(...kids) { kids.forEach((k) => this.appendChild(k)); }
  appendChild(k) { if (k.parentNode) k.parentNode.children = k.parentNode.children.filter((x) => x !== k); k.parentNode = this; this.children.push(k); return k; }
  insertBefore(k, ref) {
    if (k.parentNode) k.parentNode.children = k.parentNode.children.filter((x) => x !== k);
    k.parentNode = this;
    const i = ref ? this.children.indexOf(ref) : -1;
    if (i < 0) this.children.push(k); else this.children.splice(i, 0, k);
    return k;
  }
  setAttribute() {}
  addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); }
  removeEventListener(ev, fn) { this._listeners[ev] = (this._listeners[ev] || []).filter((f) => f !== fn); }
  emit(ev) { (this._listeners[ev] || []).slice().forEach((f) => f()); }
  click() { if (this.onclick) this.onclick(); }
}
class FakeAudio extends El {
  constructor() { super('audio'); this.paused = true; this.ended = false; this.error = null; this.currentTime = 0; this.duration = 1800; this.playbackRate = 1; this.src = ''; }
  play() { this.paused = false; this.ended = false; this.emit('play'); return Promise.resolve(); }
  pause() { this.paused = true; this.emit('pause'); }
  load() {}
  removeAttribute(n) { if (n === 'src') this.src = ''; }
}
const app = new El('div'); app.id = 'app';
const main = new El('main'); main.id = 'main';
const view = new El('div'); view.id = 'view';
const nav = new El('nav'); nav.id = 'bottomnav';
main.append(view); app.append(main, nav);
const byId = { app, main, view, bottomnav: nav };
const winListeners = {}; const docListeners = {};
const store = new Map();
const sandbox = {
  console, setTimeout, clearTimeout, Blob, URL,
  Audio: FakeAudio,
  navigator: {},
  location: { hash: '#/library/doc/a1' },
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
  document: {
    readyState: 'complete', hidden: false, documentElement: { lang: 'ar' },
    head: new El('head'), body: new El('body'),
    createElement: (tag) => new El(tag),
    getElementById: (id) => byId[id] || app.children.find((c) => c.id === id) || null,
    addEventListener: (ev, fn) => { (docListeners[ev] ||= []).push(fn); },
  },
};
sandbox.window = sandbox;
sandbox.addEventListener = (ev, fn) => { (winListeners[ev] ||= []).push(fn); };
vm.createContext(sandbox);
vm.runInContext(svc, sandbox);

t('playback survives every route change and a PDF surface replacing #view', () => {
  const PA = sandbox.window.ApexPersistentAudio;
  assert(PA, 'service exposed');
  const audio = PA.load({ id: 'doc:a1', title: 'Bones audio', route: 'library/doc/a1',
    blob: new Blob(['x'], { type: 'audio/mpeg' }), autoplay: true });
  assert.equal(audio.paused, false, 'playing');
  const bar = app.children.find((c) => c.id === 'apex-audio-mini');
  assert(bar, 'mini bar mounted in #app');
  assert.equal(bar.parentNode, app, 'mini outside #view');
  assert(app.children.indexOf(bar) > app.children.indexOf(main), 'mini after main');
  assert(app.children.indexOf(bar) < app.children.indexOf(nav), 'mini before bottomnav (in-flow)');
  assert(sandbox.document.body.classList.contains('apex-audio-on'), 'mini shown after play');
  assert.equal(audio.parentNode, bar, 'audio element lives in mini bar');

  for (const r of ['library', 'home', 'notes', 'settings', 'flashcards', 'lectures']) {
    sandbox.location.hash = '#/' + r;
    view.children = []; view.textContent = r; // routed view fully replaced
    (winListeners.hashchange || []).forEach((f) => f());
    audio.currentTime += 5; audio.emit('timeupdate');
    assert.equal(audio.paused, false, 'still playing on ' + r);
    assert.equal(PA.element(), audio, 'same element on ' + r);
    assert.equal(audio.parentNode, bar, 'element untouched on ' + r);
  }
  // PDF reader surface opens in #view while audio plays.
  const pdf = new El('div'); pdf.className = 'pdf-viewer'; view.children = [pdf]; pdf.parentNode = view;
  (winListeners.hashchange || []).forEach((f) => f());
  assert.equal(audio.paused, false, 'still playing with PDF open');

  // Returning to the audio page rebinds the same element, no restart.
  const tBefore = audio.currentTime;
  const again = PA.load({ id: 'doc:a1', title: 'Bones audio', route: 'library/doc/a1',
    blob: new Blob(['y'], { type: 'audio/mpeg' }) });
  assert.equal(again, audio); assert.equal(audio.currentTime, tBefore); assert.equal(audio.paused, false);

  // Mini controls from anywhere: pause, resume, seek, close.
  const playBtn = bar.children[4];
  playBtn.click(); assert.equal(audio.paused, true, 'mini pause');
  playBtn.click(); assert.equal(audio.paused, false, 'mini resume');
  PA.seekBy(10); assert.equal(audio.currentTime, tBefore + 10, 'seek +10');
  PA.close();
  assert.equal(PA.current(), null, 'close clears');
  assert(!sandbox.document.body.classList.contains('apex-audio-on'), 'mini hidden after close');
  assert(store.has('apex-audio-pos:doc:a1'), 'position saved for resume');
});

/* ---- v10.16 hardening: intent guard (Fariss still reported stopping) ---- */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fireWin = (ev) => (winListeners[ev] || []).slice().forEach((f) => f());
const fireDoc = (ev) => (docListeners[ev] || []).slice().forEach((f) => f());
async function ta(name, fn) { await fn(); pass++; console.log('ok', name); }

await ta('route-cleanup pause (no gesture) is undone; PDF open keeps playing', async () => {
  const PA = sandbox.window.ApexPersistentAudio;
  const audio = PA.load({ id: 'doc:a2', title: 'Lecture', route: 'library/doc/a2',
    blob: new Blob(['x'], { type: 'audio/mpeg' }), autoplay: true });
  assert.equal(audio.paused, false);
  assert.equal(PA.current().wantPlay, true);
  // navigation to a PDF doc; route cleanup pauses the element right after
  sandbox.location.hash = '#/library/doc/pdf1';
  const pdf = new El('div'); pdf.className = 'pdf-viewer'; view.children = [pdf]; pdf.parentNode = view;
  fireWin('hashchange');
  audio.pause(); // external cleanup damage, no user gesture after nav start
  assert.equal(audio.paused, true, 'cleanup pause landed');
  await sleep(200);
  assert.equal(audio.paused, false, 'resumed by intent guard with PDF open');
  assert.equal(PA.element(), audio, 'same element');
  assert.equal(PA.current().id, 'doc:a2');
});

await ta('explicit pause is never fought (mini bar and page button)', async () => {
  const PA = sandbox.window.ApexPersistentAudio;
  const audio = PA.element();
  const bar = app.children.find((c) => c.id === 'apex-audio-mini');
  const playBtn = bar.children[4];
  playBtn.click(); // explicit mini pause
  assert.equal(audio.paused, true);
  assert.equal(PA.current().wantPlay, false);
  fireWin('hashchange');
  await sleep(500);
  assert.equal(audio.paused, true, 'still paused after navigation');
  playBtn.click(); // resume
  assert.equal(audio.paused, false);
  // page-button pause: user gesture, then direct element pause, even
  // inside a fresh route-guard window
  fireWin('hashchange');
  fireWin('pointerdown');
  audio.pause();
  assert.equal(PA.current().wantPlay, false, 'gesture pause = intent');
  await sleep(500);
  assert.equal(audio.paused, true, 'not resumed against the user');
});

await ta('detached bar is re-mounted and playback resumes', async () => {
  const PA = sandbox.window.ApexPersistentAudio;
  const audio = PA.element();
  const bar = app.children.find((c) => c.id === 'apex-audio-mini');
  bar.children[4].click(); // resume
  assert.equal(audio.paused, false);
  // something rips the bar out of #app; Chrome pauses moved media
  app.children = app.children.filter((c) => c !== bar); bar.parentNode = null;
  audio.pause();
  await sleep(200);
  assert.equal(bar.parentNode, app, 'bar repaired into #app');
  assert.equal(audio.parentNode, bar, 'element back inside bar');
  assert.equal(audio.paused, false, 'resumed after detachment repair');
});

await ta('system pause while hidden resumes on return', async () => {
  const PA = sandbox.window.ApexPersistentAudio;
  const audio = PA.element();
  sandbox.document.hidden = true; fireDoc('visibilitychange');
  audio.pause(); // system, not the user
  assert.equal(PA.current().wantPlay, true, 'intent kept while hidden');
  sandbox.document.hidden = false; fireDoc('visibilitychange');
  await sleep(200);
  assert.equal(audio.paused, false, 'resumed on foreground return');
});

await ta('onEnded chains parts; decode-error retry keeps intent', async () => {
  const PA = sandbox.window.ApexPersistentAudio;
  let endedCalls = 0;
  const audio = PA.load({ id: 'al:p1:0', title: 'Part 1', route: 'audiolec/p1',
    blob: new Blob(['x'], { type: 'audio/mpeg' }), autoplay: true,
    onEnded: () => { endedCalls++; } });
  assert.equal(audio.paused, false);
  audio.ended = true; audio.paused = true; audio.emit('ended');
  assert.equal(endedCalls, 1, 'onEnded fired once');
  assert.equal(PA.current().wantPlay, false, 'ended clears intent');

  const a4 = PA.load({ id: 'doc:a4', title: 'Bad mime', route: 'library/doc/a4',
    blob: new Blob(['x'], { type: 'audio/mpeg' }), autoplay: true });
  const srcBefore = a4.src;
  a4.error = { code: 4 }; a4.pause(); // error pause must not clear intent
  assert.equal(PA.current().wantPlay, true);
  a4.emit('error'); // alternate-MIME retry, same id, resumes by intent
  assert.notEqual(a4.src, srcBefore, 'retry swapped blob URL');
  assert.equal(a4.paused, false, 'retry resumed playback');
  a4.error = null;
  PA.close();
  assert.equal(PA.current(), null);
});

console.log('audio-persistent-v10 PASS', pass + '/' + pass);
