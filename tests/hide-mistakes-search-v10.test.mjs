import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const src = readFileSync(new URL('../apex-pick-study.js', import.meta.url), 'utf8');
// No visible buttons for the two features anywhere in rendered markup
assert(!src.includes('data-act="mistakes"'), 'mistakes button still rendered');
assert(!src.includes('data-act="search"'), 'search button still rendered');
assert(!src.includes('>بنك أخطائي</button>'), 'mistakes label button remains');
assert(!src.includes('>بحث في كل الملفات</button>'), 'search label button remains');
// Logic retained behind API
assert(src.includes('openMistakes: openMistakes'), 'mistakes logic removed');
assert(src.includes('openSearch: openSearch'), 'search logic removed');
// Global bar hidden entirely (no wasted space) outside reader
assert(src.includes("barEl.style.display = 'none'"), 'global bar not hidden');
// Reader tools remain
for (const a of ['pageq','index','paper']) assert(src.includes(`data-act="${a}"`), a+' missing');
console.log('hide-mistakes-search-v10 ALL PASS');
