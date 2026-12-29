// v5.376 Fariss: «عند ملء الشاشة يختفي كل شئ زر واحد يرجع الازرار بس»
import { readFileSync } from 'node:fs';
const js = readFileSync(new URL('../apex-split.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); ok ? pass++ : fail++; };

t('clean class hides reader toolbars', js.includes('body.apex-fs-clean .pdf-bar') && js.includes('body.apex-fs-clean .ppt-row') && js.includes('body.apex-fs-clean .apb-row'));
t('clean hides file tabs + split head/divider', js.includes('.apex-fs-clean .apex-file-tabs') && js.includes('.apex-fs-clean .apex-split-head') && js.includes('.apex-fs-clean .apex-split-div'));
t('clean hides back + split buttons', js.includes('.apex-fs-clean .apex-back-btn') && js.includes('.apex-fs-clean .apex-split-btn') && js.includes('.apex-fs-clean .apex-split-fab'));
t('clean hides floaters (Zolai/fp/autosave)', js.includes('.apex-fs-clean .zb-fab') && js.includes('.apex-fs-clean .fp-root') && js.includes('.apex-fs-clean #apex-autosave-pill') && js.includes('.apex-fs-clean #amr-fab'));
t('clean hides video + anatomy bars', js.includes('.apex-fs-clean .vp-controls') && js.includes('.apex-fs-clean .axo-bar') && js.includes('.apex-fs-clean .vt-bar'));
t('clean hides app chrome', js.includes('.apex-fs-clean #bottomnav') && js.includes('.apex-fs-clean #sidebar') && js.includes('.apex-fs-clean .page-head'));
t('one restore button only', (js.match(/apex-fs-restore/g) || []).length >= 3 && js.includes("fsRestoreBtn.className = 'apex-fs-restore'"));
t('restore is a slim static bar (Fariss 2026-12-29 only Zolai floats)', js.includes('.apex-fs-restore{position:static;') && js.includes('height:44px'));
t('restore toggles buttons back/hide', js.includes('fsCleanWanted = !fsCleanWanted;') && js.includes("L('إظهار الأزرار', 'Show buttons')") && js.includes("L('إخفاء الأزرار', 'Hide buttons')"));
t('entering fullscreen starts clean', js.includes('if (document.fullscreenElement) fsCleanWanted = true;') && js.includes('fsCleanWanted = true; syncFsClean();'));
t('button lives inside fullscreen element', js.includes('host.appendChild(fsRestoreBtn)') && js.includes('document.fullscreenElement) return document.fullscreenElement'));
t('split pane-full also clean', js.includes('if (paneFullEl) return'));
t('lecture lw-full also clean', js.includes("document.querySelector('.lw-full')"));
t('leaving fullscreen restores everything', js.includes("document.body.classList.remove('apex-fs-clean');") && js.includes('fsRestoreBtn.remove()'));
t('observer ignores restore button (no loop)', js.includes('.apex-fs-restore\')'));
t('content fills height in clean', js.includes('body.apex-fs-clean .doc-split{height:100dvh!important}'));
t('SW 5.386', sw.includes("SW_VERSION = '5.386'"));
t('script v5.386', html.includes('apex-split.js?v=5.386'));
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
