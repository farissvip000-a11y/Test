import {readFileSync} from 'fs';
import {createRequire} from 'module';
const require=createRequire(import.meta.url);
const muse=readFileSync(new URL('../apex-muse.js',import.meta.url),'utf8');
const design=readFileSync(new URL('../apex-chat-design.js',import.meta.url),'utf8');
const api=require('../apex-muse.js');
let n=0;const ok=(c,m)=>{if(!c)throw new Error(m);console.log('ok',++n,m)};
// pure helpers
ok(api.validAvatar('data:image/jpeg;base64,/9j/abc123+/=='),'valid jpeg data URL accepted');
ok(!api.validAvatar('https://example.com/a.jpg'),'remote URL rejected (offline only)');
ok(!api.validAvatar('data:text/html;base64,PHNjcmlwdD4='),'non-image data URL rejected');
ok(!api.validAvatar('data:image/jpeg;base64,'+'A'.repeat(400000)),'oversized avatar rejected');
let p=api.avatarCropPlan(1200,800,256);
ok(p.side===800&&p.sx===200&&p.sy===0&&p.out===256,'landscape centre square crop');
p=api.avatarCropPlan(600,1400,9999);
ok(p.side===600&&p.sx===0&&p.sy===400&&p.out===256,'portrait crop, output capped 256');
p=api.avatarCropPlan(0,0,10);
ok(p.side===1&&p.out===64,'degenerate size safe');
// muse picker wiring
ok(muse.includes("AVA_KEY = 'apex-avatars-v1'"),'shared on-device avatar store');
ok(muse.includes("inp.accept = 'image/*'"),'gallery picker accepts images');
ok(!/inp\.hidden = true/.test(muse),'picker input not display:none (Android gallery)');
ok(muse.includes("pickAvatar('muse')"),'header avatar tap opens gallery');
ok(muse.includes("el('button', 'amr-ava'"),'header avatar is a real button');
ok(muse.includes('صورة أفاتار Gemini من المعرض'),'settings has Gemini avatar row');
ok(muse.includes('من المعرض')&&muse.includes('إزالة'),'settings pick + remove');
ok(muse.includes('applyAvatar(fabAva'),'pill icon shows photo');
ok(muse.includes('applyAvatar(mini'),'reply mini avatar shows photo');
ok(muse.includes('SEEN_KEY, AVA_KEY'),'delete-all clears avatars');
ok(muse.includes("toDataURL('image/jpeg'"),'photo compressed to small JPEG');
// gemini wiring
ok(design.includes('pickGeminiAvatar'),'Gemini header avatar tap opens gallery');
ok(design.includes("createElement('button'); gava.type = 'button'"),'Gemini avatar is a real button');
ok(design.includes('--axd-gem-ava-bg')&&design.includes('--axd-muse-ava-bg'),'bubble avatars use photos');
ok(design.includes("addEventListener('apex-avatar-changed'"),'avatar change refreshes chats');
ok(!design.includes('.amr-ava{background:var(--axd-me)!important}'),'theme no longer paints over avatar photo');
console.log('PASS avatar-photo-v5326',n+'/'+n);
