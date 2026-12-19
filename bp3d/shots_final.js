const fs = require('fs');
const path = require('path');
const ROOT = '/home/hatch/workspace/projects/Test';
const SHOTS = ROOT + '/bp3d/shots';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
async function main() {
  const list = await (await fetch('http://127.0.0.1:9224/json')).json();
  const page = list.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(res => ws.onopen = res);
  let id = 0; const pending = new Map(); const errs = [];
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  ws.onmessage = async (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); return; } if (d.method === 'Runtime.exceptionThrown') errs.push(JSON.stringify(d.params.exceptionDetails).slice(0, 200));
    if (d.method === 'Fetch.requestPaused') { const { requestId, request } = d.params;
      try { const u = new URL(request.url); let p = decodeURIComponent(u.pathname); if (p === '/' || p === '') p = '/index.html';
        const file = path.join(ROOT, p);
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { await send('Fetch.fulfillRequest', { requestId, responseCode: 404, body: Buffer.from('nf').toString('base64') }); return; }
        const body = fs.readFileSync(file); const mime = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
        await send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: mime }, { name: 'Cache-Control', value: 'no-store' }], body: body.toString('base64') });
      } catch (e) { try { await send('Fetch.failRequest', { requestId, errorReason: 'Failed' }); } catch (_) {} } } };
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : undefined; };
  const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(SHOTS + '/' + name, Buffer.from(s.result.data, 'base64')); console.log('shot', name); };
  const dismiss = async () => { await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='إلغاء'); if(b) b.click(); return !!b;})()`); await sleep(600); };
  const waitParts = async (min) => { for (let i = 0; i < 120; i++) { await sleep(400); if (await ev(`!!window.__anatomy && window.__anatomy.parts.length>${min}`)) return true; } return false; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
  await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  await send('Page.navigate', { url: 'about:blank' }); await sleep(600);
  await send('Page.navigate', { url: 'https://preview.local/index.html#/anatomy' }); await sleep(3000);
  await dismiss();
  await ev(`window.__anatomy.openSystem('muscles','all')`); await waitParts(300); await sleep(2500); await dismiss(); await shot('final-muscles-all.png');
  await ev(`window.__anatomy.openSystem('skeleton','lower')`); await waitParts(100); await sleep(2200);
  // knee joint focus
  const kf = await ev(`(()=>{const A=window.__anatomy; A.focusJoint('knee'); return A.parts.filter(p=>p.visible).map(p=>p.en);})()`);
  console.log('knee visible parts', JSON.stringify(kf)); await sleep(1500); await shot('final-knee.png');
  await ev(`window.__anatomy.openSystem('skeleton','all')`); await waitParts(200); await sleep(2000); await shot('final-skeleton-all.png');
  await ev(`window.__anatomy.openSystem('muscles','arm')`); await waitParts(50); await sleep(1500);
  await ev(`(()=>{const A=window.__anatomy; const p=A.parts.find(p=>/biceps brachii/i.test(p.en)); A.choose(p.i,true);})()`);
  await sleep(1200); await shot('final-tap-biceps.png');
  // labels ON (optional toggle)
  await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('الأسماء')); if(b) b.click();})()`);
  await sleep(1200); await shot('final-labels-on.png');
  await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('الأسماء')); if(b) b.click();})()`);
  // layers: skeleton + muscles
  await ev(`window.__anatomy.openSystem('muscles','all')`); await waitParts(300); await sleep(1500);
  await ev(`window.__anatomy.setLayer('skeleton', true)`); await sleep(2000); await shot('final-layers.png');
  await ev(`window.__anatomy.setLayer('skeleton', false)`);
  // downloads panel
  await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('التنزيلات')); if(b) b.click();})()`);
  await sleep(1500); await shot('final-downloads.png');
  console.log('ERRORS', JSON.stringify(errs.slice(0, 5)));
  process.exit(0);
}
main().catch(e => { console.error('FATAL', e); process.exit(1); });
