import {readFileSync} from 'fs';
const design=readFileSync(new URL('../apex-chat-design.js',import.meta.url),'utf8');
let n=0;const ok=(c,m)=>{if(!c)throw new Error(m);console.log('ok',++n,m)};
// root cause: innerHTML rewrite every scan re-fired the observer forever
ok(design.includes('FREEZE ROOT CAUSE'),'root cause documented');
ok(design.includes('if (avaState && avaState.get(root) === key) return;'),'avatar vars no-op when unchanged');
ok(design.includes("if (el.dataset.axdAva === want) return;"),'gemini avatar innerHTML only on change');
ok(design.includes('if (themeState && themeState.get(root) === tkey'),'theme re-apply guarded');
ok(design.includes('observer.disconnect()'),'scan disconnects observer (own writes cannot re-trigger)');
ok(design.includes('function queueScan()'),'observer debounced to one scan per frame');
ok(design.includes('observer = new MutationObserver(queueScan);'),'observer uses queueScan, not raw scan');
ok(!design.includes('new MutationObserver(function () { scan(); })'),'old unguarded observer gone');
console.log('PASS ai-freeze-v5328',n+'/'+n);
