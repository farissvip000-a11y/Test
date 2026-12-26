import fs from 'fs'; const s=fs.readFileSync('apex-study.js','utf8');
const checks=[/LS_SECRET_RE = \/\(key\|token\|secret\|verifier\|session\|password\|muse-config\)\/i/.test(s),
 s.includes('pending_muse_token|apex_token|mailboxToken|token'),
 (s.match(/LS_SECRET_RE\.test\(k\)/g)||[]).length>=3];
if(checks.some(x=>!x)){console.error(checks);process.exit(1)} console.log('backup-secret-v5414 PASS');
