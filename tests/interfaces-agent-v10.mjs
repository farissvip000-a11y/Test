// .7 Fariss «الواجهات كلهن module not found agent.js»: visit every route,
// assert no section dies with module-not-found.
import { startServer, launchBrowser, sleep } from './cdp-harness.mjs';
const ROUTES = ['home','library','flashcards','planner','stats','pomodoro','exams','notes','ai','settings','help','backup','lectures','search','brain','today','anatomy','profile','social','videotr','audiolec','mindstudio'];
const { server, url } = await startServer();
const b = await launchBrowser();
let fail = 0;
try {
  await b.S('Page.navigate', { url });
  await sleep(6000);
  for (const r of ROUTES) {
    await b.evaluate(`location.hash = '#/${r}'`);
    await sleep(r === 'anatomy' || r === 'mindstudio' ? 5000 : 1800);
    const txt = await b.evaluate(`document.body.innerText.slice(0,4000)`);
    const bad = /module not found|تعذّر فتح هذا القسم/.test(txt);
    console.log(bad ? 'FAIL' : 'PASS', r, bad ? txt.slice(0,200).replace(/\n/g,' ') : '');
    if (bad) fail++;
  }
  const sw = await b.evaluate(`(navigator.serviceWorker?navigator.serviceWorker.getRegistration():Promise.resolve(null)).then(r=>r&&r.active?r.active.state:'none')`);
  console.log('SW active:', sw);
} finally { server.close(); }
console.log(fail ? `interfaces FAIL ${fail}` : 'interfaces ALL PASS');
process.exit(fail ? 1 : 0);
