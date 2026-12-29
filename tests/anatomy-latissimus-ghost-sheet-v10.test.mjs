// Fariss 2026-12-29 screenshot: Latissimus dorsi, shoulder adduction —
// huge grey ghost sheet rotated beside the body (trunk/abdominal shell
// joined the arm movement) and Insertion marker in the lower back
// (origin/insertion reversed for sheet muscles inserting superiorly).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const vt = readFileSync(new URL('../apex-vt.js', import.meta.url), 'utf8');
const oi = readFileSync(new URL('../apex-muscle-oi-data.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// Shell joins a limb movement only when it is that limb's own skin/fascia
ok(vt.includes('const armShell ='), 'arm shell is name-gated to arm skin/fascia');
ok(vt.includes('const legShell ='), 'leg shell is name-gated to leg skin/fascia');
ok(vt.includes("region === 'arm' ? armShell : region === 'leg' ? legShell"), 'shellOk uses limb shell gates');
ok(!vt.includes('const shellOk = shell && (region !=='), 'old any-shell gate gone');
ok(vt.includes('sheetH <= 0.38'), 'axial whole-trunk sheets excluded');
// Latissimus + sheet/shoulder/trunk muscles: anatomical endpoint fractions
ok(oi.includes('"latissimus dorsi"') && oi.includes('ep:{o:[0.06,0.08,0.15], i:[1,0.97,0.58]}'),
  'latissimus origin medial-inferior, insertion lateral-superior (humerus)');
for (const m of ['pectoralis major', 'serratus anterior', 'teres major', 'subscapularis',
  'sternocleidomastoid', 'external oblique', 'gluteus maximus', 'sartorius'])
  ok(new RegExp('"' + m + '": \\{[^\\n]*ep:\\{').test(oi), m + ' has endpoint fractions');
ok((oi.match(/ep:\{/g) || []).length >= 27, 'endpoint fractions cover sheet muscles broadly');
// Generic fallback: insertion above origin when landmarks say so
ok(vt.includes('const insHigh ='), 'fallback orients endpoints by attachment landmarks');
ok(vt.includes('intertubercular|greater tubercle'), 'superior insertion landmarks recognised');
console.log(`anatomy-latissimus-ghost-sheet ${n}/${n} PASS`);
