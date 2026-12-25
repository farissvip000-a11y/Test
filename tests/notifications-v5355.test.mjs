// v5.355 Fariss: notifications stopped — Android constructor throw,
// no push subscribe, no SW push handler, relay never sent.
import { readFileSync } from 'node:fs';
const R = new URL('..', import.meta.url).pathname;
const read = (f) => readFileSync(R + f, 'utf8');
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL') + ' ' + name); };
const core = read('apex-core.js'), muse = read('apex-muse.js'), sw = read('service-worker.js'),
      audio = read('audio-lecture.js'), study = read('apex-study.js'), idx = read('index.html');
ok('showNow uses SW showNotification first', /navigator\.serviceWorker\.ready/.test(core) && /reg\.showNotification\(title, opts\)/.test(core));
ok('showNow keeps desktop fallback', /if \(!shown\) new Notification\(title, opts\)/.test(core));
ok('audio lecture uses SW showNotification', /r\.showNotification/.test(audio));
ok('SW push handler generic content-free', /addEventListener\('push'/.test(sw) && /وصل رد جديد/.test(sw));
ok('SW notificationclick focuses/opens', /notificationclick/.test(sw) && /openWindow/.test(sw));
ok('SW resubscribe relay', /pushsubscriptionchange/.test(sw));
ok('client subscribes push with VAPID key', /pushManager\.subscribe/.test(muse) && /\/v1\/push\/key/.test(muse) && /applicationServerKey/.test(muse));
ok('client uploads subscription', /call\('\/v1\/push', \{ method: 'PUT'/.test(muse));
ok('subscribe only when granted+linked', /Notification\.permission !== 'granted'/.test(muse) && /!configured\(\)/.test(muse));
ok('settings toggle triggers subscribe', /__apexPushSubscribe/.test(study));
ok('SW version 5.355', /SW_VERSION = '5\.355'/.test(sw));
ok('index bumps core/muse/study', /apex-core\.js\?v=5\.355/.test(idx) && /apex-muse\.js\?v=5\.355/.test(idx) && /apex-study\.js\?v=5\.355/.test(idx));
console.log(`notifications-v5355 ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
