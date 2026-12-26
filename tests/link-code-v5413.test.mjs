import fs from 'fs'; const s=fs.readFileSync('apex-muse.js','utf8');
const checks=[s.includes('pending_muse_token: j.muse_token'),s.includes('if (cfg.pending_muse_token && !cfg.pending_ack) { lastRenderSig = null; return renderLinked'),s.includes('delete cfg.pending_muse_token'),s.includes('إظهار كود ربط Muse'),s.includes('استرجاع الربط السابق')];
if(checks.some(x=>!x)){console.error(checks);process.exit(1)} console.log('link-code-v5413 PASS');
