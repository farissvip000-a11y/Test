import fs from 'node:fs';
import assert from 'node:assert';

const root = new URL('..', import.meta.url).pathname;
const index = fs.readFileSync(root + 'index.html', 'utf8');
const sw = fs.readFileSync(root + 'service-worker.js', 'utf8');
const data = JSON.parse(fs.readFileSync(root + 'anatomy/lower-limb.json', 'utf8'));
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };

// Version / cache bump
ok(index.includes("APP_VERSION = '5.220'"), 'app version 5.220');
ok(index.includes('lower-limb.json?v=5.220'), 'lower data cache-busted');
ok(sw.includes("apex-27-v5.220"), 'service worker cache 5.220');
ok(!index.includes('?v=5.215'), 'no stale shell asset version');

// Private import surface: choose from phone, validate, store device-only
ok(index.includes("accept: 'application/pdf,.pdf'"), 'PDF file picker');
ok(index.includes("head.includes('%PDF-')"), 'PDF magic validation');
ok(index.includes('file.size > 200 * 1024 * 1024'), 'size guard');
ok(index.includes('task.onPassword = () => task.destroy()'), 'password PDF rejected clearly');
ok(index.includes('repo.saveBlob(file, { private: true })'), 'stored in local IndexedDB blobs');
ok(index.includes("source: 'device-only'"), 'device-only metadata');
ok(index.includes('navigator.storage?.persist?.()'), 'persistent storage requested');
ok(index.includes('لا يُرفع، لا يُنشر، لا يُرسل للذكاء، ولا يدخل النسخ الاحتياطي'), 'privacy promise in UI');

// Backup exclusion: metadata/highlights skipped on collect, replace and restore;
// the blob itself is unreferenced by any document record, so full-backup
// blob collection (referenced *BlobId only) cannot include it.
ok((index.match(/startsWith\('apex\.lower\.privateSheet\.'\)/g) || []).length >= 3, 'private metadata excluded from backup paths');
ok(index.includes('apex.lower.privateSheet.highlights.v1'), 'private highlights key');
const privateCode = index.slice(index.indexOf('v5.220 private verbatim sheet'), index.indexOf('const lessonById'));
ok(!/fetch\(|XMLHttpRequest|sendBeacon|api\.github|generativelanguage/.test(privateCode), 'private sheet code has no upload/network path');
ok(!privateCode.includes('addDocumentFromFile'), 'private sheet is not added as a library document');

// Verbatim viewer: existing PDF reader, original order, resume, highlights
ok(index.includes("mountPdfViewer(host, blob"), 'uses in-app PDF viewer');
ok(index.includes('بنفس ترتيب الصفحات بدون اختصار'), 'original order unabridged copy');
ok(index.includes('m.lastPage = page'), 'last page remembered');
ok(index.includes('privateSheetHighlights()'), 'highlights restored');
ok(index.includes('disposePrivateViewer()'), 'viewer disposed on leave');

// Page <-> lesson <-> anatomy linking
ok(data.coverageRegister.length === 132 && data.coverageRegister[0].page === 3 && data.coverageRegister.at(-1).page === 134, 'coverage pages 3-134');
ok(index.includes('coverageRegister?.find((r) => r.page === refPage)'), 'current sheet page mapped to lessons');
ok(index.includes('onclick: () => drawLesson(l)'), 'page opens linked lesson');
ok(index.includes('onclick: () => jumpLower3d(l)'), 'page highlights linked BodyParts3D');
ok(index.includes('privateSheetCard(lesson)'), 'lesson opens sheet at its page');
ok(index.includes('lesson?.pageList?.[0]'), 'lesson page used as start page');
ok(index.includes('غلاف/فهرس/ملحق خارج دروس 3–134'), 'cover/index/appendix handled');

// Replace/delete/missing-copy recovery
ok(index.includes('استبدال الملف من الهاتف'), 'replace action');
ok(index.includes('حذف النسخة الخاصة'), 'delete action');
ok(index.includes('النسخة الخاصة غير موجودة على الجهاز'), 'missing blob recovery');
ok(index.includes('old?.blobId && old.blobId !== blobId'), 'old blob removed after replace');

ok(/data-sync-term/.test(index), 'term-level sync chips');
ok(/jumpStructure3d/.test(index), 'single-structure highlight');
ok(/apex\.lower\.open3dStruct/.test(index), 'cross-pack pending structure');
ok(/غائب absent|absent/.test(index), 'absent declared');
ok(/بديل أقرب محمّل، ليس البنية نفسها/.test(index), 'proxy honesty');
ok(/wrap\.append\(h\('div', \{ class: 'an-bar' \}, search, lowerBtn/.test(index), 'toolbar assembly restored');
ok(/افتح الشيت عند صفحة/.test(index), 'reverse sync part->sheet page');
ok(index.includes('extractSheetTitles'), 'on-device verbatim titles extraction');
ok(index.includes('apex.lower.privateSheet.titles.v1'), 'titles private key');
ok(index.includes('apex.lower.privateSheet.titles.v1'), 'titles private key present');
ok(index.includes('data-sheet-title'), 'titles jump to page');
ok(index.includes('عناوين الكتاب كما هي'), 'book titles verbatim UI');
ok(index.includes('pageOffset'), 'page calibration offset');
ok(index.includes('pageCount !== 139'), 'page identity warning');
ok(index.includes('storage?.estimate'), 'storage quota check');
ok(index.includes('stillThere'), 'delete verified');
ok(index.includes('أُبرز '), 'partial highlight announced n/m');
ok(index.includes('120000'), 'pending structure expiry');
ok(index.includes('min-height:44px'), 'touch targets 44px');
ok(index.includes("startsWith('apex.lower.privateSheet.')"), 'prefix exclusion');
ok(index.includes('lower-private-sheet-v1') && index.includes('stores.stats = stores.stats.filter'), 'derivatives excluded from backup');
ok(index.includes('private: true') && index.includes('!b.private'), 'private blob flag + collect filter');
ok(index.includes('private sheet blob survives replace-restore'), 'replace-restore preserves sheet');
ok(index.includes('تحذير خصوصية'), 'highlight convert privacy warning');
ok(index.includes('part.visible = true'), 'highlight unhides parts');
console.log(`private-sheet-v5217 ${n}/${n}`);
