/* APEX 27 service worker v5.277 — PPT span scope fix (save/download) + version labels; v5.276 — living v6.11 reconciled (brightness slider, EN names) + anatomy pack guarantee (best-effort precache of all 40 packs at install, hash-verified, missing recorded by name+reason, never fatal; measured x/40) + v5.274 PPT source scenes + v5.273 buttons/sections + v5.271 coloured bones + v5.270 offline summon routing fix + v5.269 light updates + separated caches.
 * v5.258: podcast feature removed entirely (owner decision 2026-12-21 16:32 CAT);
 * single-voice audio lectures and lecture recording/transcription unchanged.
 * v5.257: smart whiteboard removed entirely (owner decision 2026-12-21); v5.256 handshake activation preserved.
 * v5.256 UPDATE-MIGRATION FIX (Fariss device evidence 2026-12-21 16:44:
 * «تحديث الموجود فشل»): v5.255 waited for a page banner that the
 * installed v5.254 page does not have, so the new worker sat in
 * `waiting` forever while the old cache-first shell kept serving the
 * old page — a deadlock no reload could break. Activation is now
 * handshake-based: after install the worker announces
 * 'apex-update-ready'; a banner-capable page may hold activation
 * ('apex-update-hold') and let Fariss choose; if no page holds within
 * the grace window (old page, no page, missed listener) the worker
 * activates itself and the page reloads on controllerchange.
 *
 * Design (Master Execution Prompt PART 2):
 * - Five separated stores: shell / critical / optional / anatomy / living.
 *   User data lives in IndexedDB and is NEVER touched here.
 * - Light update: every precached file carries a SHA-256 in PRECACHE.
 *   Install reuses any byte-identical copy already on the device (old
 *   version caches included) and downloads ONLY files whose hash changed.
 *   Unchanged immutable modules (apex-v52xx, design CSS) cost 0 network.
 * - No incomplete activation: shell+critical must verify (hash) before
 *   install succeeds; on any critical failure the partial new caches are
 *   deleted and the previous worker keeps serving untouched. Optional
 *   failures are recorded, never fatal.
 * - Resume: re-running install reuses hash-verified entries already staged
 *   in the new caches, so an interrupted download continues, not restarts.
 * - Anti-poisoning: network bytes enter a precache store only after their
 *   SHA-256 matches the manifest; runtime caching refuses non-OK,
 *   Set-Cookie, non-GET, cross-origin and secret-bearing URLs.
 * - Activation is handshake-based (v5.256): first install activates
 *   immediately; an update announces itself and activates itself unless
 *   a banner-capable page holds it for Fariss's tap ('apex-skip-waiting').
 */
/* v10 relay-link fix (trial, DEVICE UNVERIFIED): register 30s timeout x3 tries/base, fallback relay base on network failure only, periodic auto-retry 20s up to 10min with countdown+stop, timed health probe, fallback in CSP. Version stays 10; precache hash change ships the update. */
const SW_VERSION = '10.20270102.11'; /* v10 delivery fix: unique build suffix per publish (gen-precache auto-bumps); plain '10' reused live cache names */ // v10 Fariss pen+eraser (clear Arabic buttons, finger/mouse/stylus, colors/widths, undo/clear-all, local save per file+page/time, stop returns player control, zero network) + laptop keyboard shortcuts every screen (Alt+letter nav, / search, ? categorized help + sidebar button, library Ctrl+A/Delete/Esc/Alt+M, exams 1-4/arrows/F, anatomy R/F, audio Space/arrows; pauses while typing, no browser-shortcut hijack) + // v5.418 Fariss multi-select library (long-press + clear select button, counter, select-all/cancel, bulk delete confirm+undo/move/copy/share/download/favorite/generate, icon+Arabic text) + benefit-filtered clarity bundle every area: home label fixed, add-file at library root, subject naming unified, Arabic file-kind names, more-button context, dead soon-cards hidden, remove attached source in generation, anatomy Arabic filter/quality, voice buttons labeled, clear Gemini key in settings (trial, DEVICE UNVERIFIED) + // v5.417 Fariss direct share + wasted-space root fix (content fills its container, no viewport-minus-guess; second pane main bar visible; divider follows finger RTL; regression gate MAX_GAP_PX=8): Web Share Target upgraded — shared files land in library folder «المشاركات الواردة», SHA-256 dedupe (no repeats), confirmation with file name+place, zero relay/upload (trial, DEVICE UNVERIFIED) + // v5.416 Fariss players lag: lite mode weak phones (no video filter/backdrop/motion, PDF canvas budget, fewer PPT slides ahead, throttled saves) + autosave badge silent + relay navigator.onLine false-positive fix (trial, DEVICE UNVERIFIED) + // v5.415 Claude P1 manual merge (key rotation 429, calendar reminder, no reload in exam/recording, Tesseract SRI, CSP relay-only) + anatomy regions panel fix (trial, DEVICE UNVERIFIED) + // v5.414 merged teams: anatomy regions (6, Upper Limb 322) + tap-dimming fix + relay orphan-claim recovery + split/players rewrite + PPT source-image/templates + motivator/reminders/knowledge-map (trial, DEVICE UNVERIFIED) + // v5.413 Fariss Muse link code disappeared after first show; pending token on-device until done, re-show on open + settings show/regenerate (trial, DEVICE UNVERIFIED) + // v5.412 Fariss: PPT Studio deck generated but PPTX build failed 'verb is not defined' — preview() fileKey used run()-local verb instead of its verbatim param; fixed, save/download/retry reuse generated slides (trial, DEVICE UNVERIFIED) + // v5.411 Fariss: home crashed 'getLang is not defined' — router split-button (v5.410) used getLang/toast without importing them; imports added + split-button fault can no longer kill a section; pdf-viewer getLang import too (trial, DEVICE UNVERIFIED) + // v5.410 Fariss: 8 new paired themes x light/dark over 11 (27 total) + split button in every section; anatomy apex-vt pins/point notes+labels at any point + fixed surface anchor + draggable name/pin chips; Gemini PPT save/download fixed without studio + re-save without regeneration; includes v5.409 Muse link code shows + developer WhatsApp wa.me/249967238949 external; Claude->Muse in link UI (trial, DEVICE UNVERIFIED) + // v5.409 Fariss: Muse link code shows (register/redeem snapshot base/token, no global cfg mutation before success, null.base race killed, token box visible once) + developer WhatsApp opens wa.me/249967238949 externally (interceptor exempt, no blank internal viewer); anatomy untouched (trial, DEVICE UNVERIFIED) + // v5.408 Fariss full audit: confirmDialog confirm button restored (30 flows), Gemini source text actually attached (fileName extension, MIME/ZIP sniff, notesSlides, numeric slide order, real-text gate, board slide images inline, no topic fallback), folder tiles horizontal small cover, meta 1-line clamp, duplicate add-files removed, modal dead space cut (trial, DEVICE UNVERIFIED) + // v5.407 Fariss: Gemini destinations fixed (cards->flashcards decks, exams->question bank, audio from file text with TTS model fallback, mindmap JSON mode, PPT tile/button visible for Gemini, source content attached); anatomy untouched (trial, DEVICE UNVERIFIED) + // v5.405 Fariss: interface themes (old APEX light/dark restored + 9 calm slide themes, saved, harmonious font); duplicate file-AI paths unified into tile output switcher (explain kept); image/video/complete PPT Muse-only (hidden from Gemini in paintKinds/CAP/legacy/aiSlides); Zolai poll flushes outbox + 401/403 shown with relink + etag reset on link/unlink; chat settings overlay under header closing on typing; dead zb-fab remnants removed, #amr-fab fixed (small draggable Zolai pill stays); includes v5.404 WhatsApp developer contact 0967238949 (trial, DEVICE UNVERIFIED) + // v5.404 Fariss: developer contact = WhatsApp 0967238949 only, wa.me button opens chat directly; old contact info removed (trial, DEVICE UNVERIFIED) + // v5.403 Fariss full parallel audit: wasted space cut, reader/player file-only, APEX RUN fully removed, anatomy tap no screen dimming (offscreen ID pick), Gemini-first design + PPT save/download live status + retry without regeneration; anatomy untouched (trial, DEVICE UNVERIFIED) + // v5.402 Fariss «امسح ابيكس رن»: APEX RUN removed entirely (apex-run.js + build-run.js deleted, loader/buttons/injector/account card removed, old files pruned from stable optional cache on activate); reader/player screen is file-only (no details/study-progress/linked-tasks cards, no translation panel under video); includes v5.401 design meeting; anatomy untouched (trial, DEVICE UNVERIFIED) + // v5.401 Fariss design meeting: calm navy #172B3A/ivory #F7F6F2/muted gold #B69A68 (no loud colors), horizontal file cards, generation starts Muse-or-Gemini then model/task/design/description/review, PPT Studio four-group workspace, Gemini PPT six-stage delivery with retry without regeneration; zero feature loss, anatomy untouched (trial, DEVICE UNVERIFIED) + // v5.400 Fariss mature unified redesign (apex-v5400.css last layer: navy/teal academic identity, home/library/generate/chat/review/settings/bottom bar, library file cards wide horizontal + name max-2-line clean clamp; no DOM/button/feature removed; games+made maps stay deleted) (trial, DEVICE UNVERIFIED) + // v5.399 Fariss «امسح الخرائط المعمولات كلهن» + «امسح اللعبتين»: all made/generated mind maps deleted on device (studio+legacy DBs, library map JSON+blobs, jobs/refs, no seed maps, legacy apex-mindmap.js removed); empty Mind Studio kept; APEX BATTLE + MCQ 3D (game/) removed entirely (buttons, loaders, apex-battle.js, game/, 17 precache entries); old game files pruned from stable optional cache on activate; APEX RUN + anatomy untouched (trial, DEVICE UNVERIFIED) +  // v5.398 APEX MCQ 3D game integrated in-app (game/ overlay iframe beside BATTLE, lazy on first tap, 8 GLB models + vendor as OPTIONAL precache: Wi-Fi-only auto-download, verify-only on cellular/unknown, runtime hash-verified cache while playing; anatomy packs untouched) (trial, DEVICE UNVERIFIED) + v5.397 Fariss: APEX BATTLE huge professional MCQ game (pseudo-3D arena, monsters/bosses, questions from his banks + built-in medical bank, correct=attack wrong=damage+explanation, energy/coins/upgrades/levels/25-stage map/day streak, local save, lazy-loaded, offline) (trial, DEVICE UNVERIFIED) + // v5.396 Fariss: Gemini PPT download/save failure classified in Arabic (build vs save vs storage vs studio) with working retry reusing generated slides, no regeneration/key spend; double-tap guard cleared on error; async download needs fresh tap, never claims downloaded (trial, DEVICE UNVERIFIED) + v5.395 Fariss: file download failure shows clear Arabic reason + retry button on the file card instead of vague red notice/stuck downloading (trial, DEVICE UNVERIFIED) + v5.394 Fariss: Gemini PPT auto-saves to library (dated name, source folder, retry-save without regenerating) (trial, DEVICE UNVERIFIED) + // v5.393 Fariss: player top file-tabs bar removed (small open-files button instead), bottom video/translator controls never clipped (flex stage + bounded vt panel + safe-area) (trial, DEVICE UNVERIFIED) + v5.392 Fariss cancelled the Huawei/Chrome70 condition: modern files restored (compat layer removed), v5.388-v5.391 features kept — data cap/quiet, friend sharing, library folders, PPT source folder (trial, DEVICE UNVERIFIED) + v5.389 FRIEND SHARING (trial, DEVICE UNVERIFIED): friend account on host quota, same limits, isolation, counter, instant revoke + chrome70 gate fixes (matchAll/fromEntries polyfills, mind-parity ??) + v5.388 DATA CAP merged over Huawei Y6 compat v5.387 (trial, DEVICE UNVERIFIED): stable optional cache + local migration (update with unchanged optional = 0 optional download), in-flight locks, retry gate + data ledger in stable meta cache, verify-only passes on cellular/unknown, no automatic full-history relay fetch (client) + // v5.386 PPT restructure: ONE Muse PPT path (✨ + Studio same [APEX-GENERATE kind=ppt] marker/idea/saved design+device+idea), 10/10 board montage apex-board-reference.jpg as second reference attachment (once, then fingerprint-only reference_* fields + 409 resend-full-once), honest PPTX acceptance inspection (boards/composite/unknown, display only, always saved), sent-prompt snapshot in job record, curFile reset on open (trial, DEVICE UNVERIFIED) + // v5.385 Fariss: screens would not scroll down — shell pinned 100dvh, minmax(0,1fr) row, #main real touch scroller, stuck split classes cleared off-reader (trial, DEVICE UNVERIFIED) + // v5.384 Fariss: «مرات بضغط عضو المؤشر بمش لي عضو اخر» — anatomy tap pointer: solid organ wins over transparent ghost in front (two-pass id pick, ghost only if nothing solid), tap slop (no rotation <=7px, pick at press point not lift), bone-part second-tap radius 110->72 (trial, DEVICE UNVERIFIED) + // v5.382 Fariss: design prompts = flexible IDEA only, no conditions («ما تشرط عليهو حاجة انا عايزو يفهم الفكرة بس») — mandatory flex engine/no-template ban/rejection gate removed, idea saved+editable in PPT place (trial, DEVICE UNVERIFIED) + // v5.381 Fariss: flexible design prompts saved in the PPT place — each of the 14 designs + custom carries its own flexible prompt (composition chosen per slide from content: central hero / diagonal chain / branching / duel / stations, like the approved preview slides), shown+editable in the PPT box, user edit saved on-device per design, flex engine + no-template gate always appended (trial, DEVICE UNVERIFIED) + // v5.380 Fariss: library search keyboard wrote one letter then stopped (draw cleared body detaching focused input) — toolbar/search mounted once, results repaint only, same fix subject+notes search; generated files (subjectId null) now visible: latest-files section on library home + All-files tab + recent includes updated/created, no search needed (trial, DEVICE UNVERIFIED) + // v5.380 Fariss: generation reply reception after update — ask/resume poll LIGHT+ETag (was full history with every attachment body joined every few seconds, never finished on mobile, answered reply unseen at 18m); file downloads once via resumable chunks with live status; call timeout covers body; no background full-history fetch (trial, DEVICE UNVERIFIED) + // v5.377 Fariss: explanation fold = permanent off until user turns it on (trial, DEVICE UNVERIFIED) + // v5.375 Fariss: fullscreen clean — everything disappears except ONE small button that brings the buttons back (tap again hides them), native + split pane-full + lecture lw-full (trial, DEVICE UNVERIFIED) + // v5.374 Fariss: word-linked summon (tap a specific anatomical word inside PDF/PPT, highlight it, or select it and press 🦴 استدعاء; highlight colour + writing colours in the explanation) + model explanation + text (شرح ونص للمجسم) in summoned overlay and main anatomy, Arabic/English positional text, bone parts, own note saved on-device per structure/part, copy button (trial, DEVICE UNVERIFIED) + // v5.374 Fariss label jitter fix: no left/top CSS transition retargeted per frame, transform-only label locked to leader line same frame, continuous tanh side offset (no 88px flip at centre), DOM writes only on label change (trial, DEVICE UNVERIFIED) + // v5.372 Fariss MERGED publish: v5.369 legacy PPT full-fidelity conversion (every shape/image/text in place, user feels no difference) + v5.370 split top bar stable, confined to second pane only, never over original half + v5.371 anatomy summon real bone colours, rotate-vs-drag separated, summon only inside its reader, clean single pill bar (trial, DEVICE UNVERIFIED) + // v5.371 Fariss anatomy summon 1/10 fix: REAL bone colours (ivory, parts in bone shades), black-bone normals fix (LOD1 packs have no normals), rotate-vs-move فرز (bone drag=rotate, pinch=zoom, grip=move), bone hides outside its reader, one compact pill toolbar (trial, DEVICE UNVERIFIED) + v5.370 Fariss: split top bar stable — no auto-hide timer, drag never toggles, explicit grip tap only, labels never squash (trial, DEVICE UNVERIFIED) + // v5.368 Fariss: anatomy ONE floating label only — no neighbour labels, bone parts picked one at a time (card chips / second tap), explanation card no longer clips text; Zolai button never sticks over top search/chrome (top zone forbidden, stuck saved position reset, drag always ends) (trial, DEVICE UNVERIFIED) + v5.367 Fariss: legacy PPT support .ppt/.pps/.pot OLE binary parsed+converted in-memory to PPTX reader, pptm/ppsm/potm + ODP accepted, old-unsupported banner removed (trial, DEVICE UNVERIFIED) + v5.365 Fariss: small back button top-right in readers/players/split; fullscreen inside split redirected to whole split container (other half untouched, incl. second-pane iframe); split second pane = every APEX section + split button in every player (trial, DEVICE UNVERIFIED) + v5.364 Fariss FREEZE+DATA fix: tab-bar mutation loop froze phone on PDF open (signature guard + observer circuit-breaker); install downloads ONLY shell+critical (~4.1MB), optional/anatomy deferred to frugal-aware page message; missing-pack auto-retry max once/24h; no retry on HTTP/hash errors; SW update check throttled 10min (trial, DEVICE UNVERIFIED) +  // v5.363 Fariss: flexible split divider (fat grab zone, pointer capture, 10-90%, dblclick half) + split owns full viewport zero gaps (trial, DEVICE UNVERIFIED) + v5.362 Fariss: PPT generation text+image together NO OCR, 14 designs + custom description, phone-or-tablet question first (trial, DEVICE UNVERIFIED) + v5.361 Fariss: file to Muse ONCE then light fingerprint reference (generation+chat, relay resolves stored copy, zero re-upload) (trial, DEVICE UNVERIFIED) + v5.360 Fariss: split screen PDF/PPT + anatomy/exams/cards/AI/notes/mind/library, zero gaps, draggable divider (trial, DEVICE UNVERIFIED) + v5.359 Fariss: anatomy summon over PDF/PPT sometimes did nothing — open-while-minimized shows, overlay script lazy-loads+retries (trial, DEVICE UNVERIFIED) + v5.358 Fariss: bone divided into named parts (derived regions, each labelled on tap; scapula/humerus/femur/etc) (trial, DEVICE UNVERIFIED) + v5.357 Fariss: reader empty band removed (offline banner hidden in PDF/PPT reader, slim chrome, taller viewer) + anatomy ONE label only (tapped part) (trial, DEVICE UNVERIFIED) + v5.356 Fariss: help button under Settings in side buttons + Help section in Settings (contact + organized APEX guide, internal links, no exit) + displayed version fixed 5.309->5.356 (trial, DEVICE UNVERIFIED) + v5.355 Fariss: notifications fixed — SW showNotification (Android constructor threw), Web Push subscribe + push/click handlers, relay sends content-free push on Muse reply (trial, DEVICE UNVERIFIED) + // v5.354 Fariss: anatomy labels only after tap — rest of body transparent, tapped part + related neighbours solid with coloured labels/leader lines, zero labels pre-tap (trial, DEVICE UNVERIFIED) + v5.353 Fariss: chat messages bouncing up/down fix (no DOM rebuild on unchanged poll, atomic swap, one synchronous scroll restore, fitViewport dedupe, reserved media aspect) (trial, DEVICE UNVERIFIED) + v5.352 Fariss: PDF viewer TDZ fix (pl2 before init broke every PDF open) + v5.351 generate Failed-to-fetch fix (trial, DEVICE UNVERIFIED) + v5.350 Fariss: APEX map cancelled, More restored, no reserved strip, bottom bar never covers interfaces (trial, DEVICE UNVERIFIED) + v5.349 Fariss: mind map generation by Zolai/Muse or Gemini from source + his description, real editable map in Mind Studio (trial, DEVICE UNVERIFIED) + v5.348 Fariss: assistant composer visible (fixed full screen, pill pinned bottom) + v5.347 AI assistant = same clean screen as Gemini explanation (trial, DEVICE UNVERIFIED) + v5.346 all old file-AI menu options merged into generation center, source=tapped card (trial, DEVICE UNVERIFIED) + v5.345 same six generate options directly inside file AI menu (trial, DEVICE UNVERIFIED) + v5.344 FAB removed + APEX-GENERATE marker (trial, DEVICE UNVERIFIED) + v5.343 generation center first inside file AI menu with file preset + v5.342 Fariss: unified generation center (PPT/audio/image/video/video-translate/transcribe, Muse or Gemini, one button, one job engine) + v5.341 complete designed PPTX by Muse (trial, DEVICE UNVERIFIED)
const CACHES = {
  shell: 'apex2-shell-v' + SW_VERSION,
  critical: 'apex2-critical-v2', /* .44 Fariss «ما اتحدث»: stable like optional — versioned critical was deleted on every activation, so the 24.2MB movement core could never survive/resume across publishes */
  // v5.388 DATA CAP: optional lives in a STABLE cache, never versioned.
  // Before, install deferred optional and activate deleted the old
  // versioned optional cache before the deferred pass could reuse it,
  // so every release re-downloaded the whole optional pack (~2.98MB
  // gzip; 66.7MB across 23 releases in one day). Now an update whose
  // optional hashes are unchanged downloads ZERO optional bytes; only
  // files whose SHA-256 changed are fetched, one by one.
  optional: 'apex2-optional-v2',
};
// v5.388: stable meta store (retry gate + data ledger). Versioned shell
// caches are deleted every release, which used to reset the 24h retry
// gate and would reset the usage counter the same way.
const META_CACHE = 'apex2-meta-v2';
const ANATOMY_CACHE = 'apex-anatomy-za-v1'; // viewer-owned; survives app updates
const LIVING_CACHE = 'apex-living-v6.15';    // v5.329: the ONE current living cache (same name the living-trial SW uses); old living caches are deleted on activate
const LIVING_KEEP = ['apex-living-v6.15'];
const SHARE_CACHE = 'apex-share-inbox-v1';
const BERGAMOT_CACHE = 'apex-bergamot-enar-v1';
const OCR_CACHE = 'apex-ocr-tesseract-v1'; // OCR pack (~12MB, one-press download); survives app updates like the Mozilla model (Fariss 2027-01-01 «اضمن اوف لاين») // Mozilla model (~40.9MB, one-press download); survives app updates — activate deleting it was the root of «ملف النموذج غير موجود» after Fariss downloaded it (2027-01-01)
/* Sameh Doss audio deleted 2026-12-31 (Fariss order): no cache kept, so activate purges 'apex-sameh-audio-v1' from devices. */
const HASH_HEADER = 'x-apex-sha256';
const FETCH_TIMEOUT_MS = 15000;
const FETCH_RETRIES = 6; /* .46: more retries on 2-3KB/s Zain */

/*__PRECACHE__*/
const PRECACHE = [{"u":"./index.html","h":"1ca27a3de8f819604a1ff7168a9d71862f6f66c600cf3ff97da8748c702836e9","s":145822,"g":"shell"},{"u":"./manifest.json","h":"b47b19f564fb1b99b909feb0d190da2a8a572ff670b73ba56e5eb3d8588b6432","s":3448,"g":"shell"},{"u":"./build.json","h":"61bab1eacee1c4e17ac4d17da3342dfc89030f4c56d38229e676ea0463326570","s":42,"g":"shell"},{"u":"./apex-design.css","h":"3f8b21581a6a655fc9dae3aeacecf30c9d2638b0fd9e96634b19c50377002ba4","s":82284,"g":"critical"},{"u":"./apex-v5400.css","h":"8c0a1c7d18c0fbb216792afb72952d937af2423485e5391dc5b5219905630a24","s":51775,"g":"critical"},{"u":"./apex-ui-v5419.css","h":"d4ebc6a5aadf3fc52eba68224e5e2f65e31bd6c3096a5ed1441328b070e103bd","s":40977,"g":"critical"},{"u":"./apex-v5233.css","h":"86aa6d16828c4cc5f43f572a23a94330391163df5de8215372b7a6bc259e61d6","s":5847,"g":"critical"},{"u":"./apex-v5233.js","h":"60389c0bfccbac8c5cf7be678b6a1034af86f70fdf2eee97df76e330064e5446","s":60539,"g":"critical"},{"u":"./apex-v5234.css","h":"0c780b03f4ffb36a78697efb8657ea1dd65fff0de8f5661923a356cdaa655575","s":4144,"g":"critical"},{"u":"./apex-v5234.js","h":"ab6ef13a789a3aef91822f47e0ef75aa3ecf49030cb5c02d3c2726e30c47f7fa","s":4568,"g":"critical"},{"u":"./apex-v5235.css","h":"641523dc6b930db3ab7d3159b06e3a01ca215f4536123fb06ed30f2d68a54460","s":2453,"g":"critical"},{"u":"./apex-v5235.js","h":"29d0876b9bfd5b4bac86fc05a9ec05612ee80892522cc8df23ed48583cfb6776","s":26154,"g":"critical"},{"u":"./apex-v5236.css","h":"87b41437ece79f73e2318dc192def27669278e73646f7887e9810fc18afa1a86","s":1580,"g":"critical"},{"u":"./apex-v5236.js","h":"3d33526dd44932874c5a4d94478418b11b51eac38eeedbb6d1773b41b8c67244","s":43238,"g":"critical"},{"u":"./apex-v5237.css","h":"9c8686f66ed209f0b1eea65089b76d1310e0b3461a595c2fb78c39ceda1b255a","s":1919,"g":"critical"},{"u":"./apex-v5237.js","h":"93c37e306427e146e714eddddb45485c10ee33dc1b4e66bc153b359e454da5bd","s":62243,"g":"critical"},{"u":"./apex-v5238.css","h":"2562887532f27f3a6198de2cf84a617fde958ce322073de67938c4b2a7b97249","s":7325,"g":"critical"},{"u":"./apex-v5238.js","h":"2d5021685cd6167e2eb793b4de7c3593bcb3123f00e9a421ceb446625b72dbd4","s":53233,"g":"critical"},{"u":"./apex-v5241.css","h":"847a033ba67667a800ff3ec08a42588788a15a6ca521c78812a22e848d918ac0","s":489,"g":"critical"},{"u":"./apex-v5241.js","h":"0ce4b56096f034e6f1737af5780988004b39e575f0052f825d84abf05f73e37e","s":15476,"g":"critical"},{"u":"./apex-v5244.css","h":"d269779bdcff358bca44f071429f6c83f8818d0ccb50dd27f62192e65b693299","s":98,"g":"critical"},{"u":"./apex-v5244.js","h":"3c3f776d02f83cca3f95f2c5afba0e52f47f1ff9d05e858dfaf05462765e18e4","s":1847,"g":"critical"},{"u":"./apex-v5254.js","h":"6b17266a026434c3f4afd3ae94671c463cfa037b470b705cb4394126d72e30d1","s":45399,"g":"critical"},{"u":"./apex-teacher-local.js","h":"c20662426022e0103ee31cded1991b2f54cd0704b62de0c606343539677a4d2e","s":26258,"g":"critical"},{"u":"./apex-device-functions.js","h":"eafc0a365ccb3897c7ce3916efdbdf4abb937b5bde47afdc504450024ff921f0","s":48523,"g":"critical"},{"u":"./apex-v5259.js","h":"e6e13ffbcdf923936c98bde94f78ca2b3dfff7dcc47fd17a3f0d13d1c495a332","s":10441,"g":"critical"},{"u":"./apex-anatomy-overlay.js","h":"202698d244fd46442bfa5633c777877e045025970e975709df4774324438a644","s":135913,"g":"critical"},{"u":"./apex-parity.js","h":"2e8e5b874c89a34f73ad79da632f4b19bc12b8e623931d3b202a3dd24b2745b4","s":86370,"g":"critical"},{"u":"./apex-features100.js","h":"4696c0edeb2190f9c25585a73b4d4a211f184bbe3761ff2dba2637449e2583e9","s":51523,"g":"critical"},{"u":"./apex-design-system.js","h":"88c9b3a00ef8734311195b917ea91b2a4731145c67a317935048726ff1ff2037","s":9719,"g":"critical"},{"u":"./apex-anatomy-studio.js","h":"de595e1cea470accb41a45d03856d28b504880eeda11a7580dedf99fe4807ea4","s":128873,"g":"critical"},{"u":"./apex-controls-max.css","h":"02a4d9f8aefb8501ab6be3e859a69904a22623660e44844161e8d09b7cca6cc0","s":4744,"g":"critical"},{"u":"./apex-controls-max.js","h":"498489eb6dab9aa65a21fb43a58c8fc82eec3add0ff1792376160ce4ea538a34","s":15689,"g":"critical"},{"u":"./apex-anatomy-overlay-index.json","h":"149a019cbc04df3d64b02c57a3f742cd04c169fe0a56491cec0adb6915783906","s":470795,"g":"critical"},{"u":"./sameh-overlay-map.json","h":"f6a92fa733fb890155be351549ed562f451a3b80aaaddd2af62efb4e27d023d6","s":273866,"g":"critical"},{"u":"./apex-gemini-gate.js","h":"9bc0f726e82d18a0ca676a52db2c6d2a47161f5efd1bdd02b3cae458b138753f","s":24209,"g":"critical"},{"u":"./apex-gemini-parallel.js","h":"6894a777198ea704445199f694c5d88b684bb9206fe08a927d8c862002e91b79","s":9348,"g":"critical"},{"u":"./apex-core.js","h":"590b020f28d0ca9280dacf96db7c94601a00d752674aec684ade2c6af8221b06","s":310199,"g":"critical"},{"u":"./apex-audio-persistent.js","h":"b70d8bdf21e3e33e56043b296a22d584301f80f3dc0636d5216e153f442c86b8","s":12353,"g":"critical"},{"u":"./apex-library.js","h":"2f903c4a8993719f4a16bbf5f7bf47cb426b7cce42500b9881d43acf08156964","s":730886,"g":"critical"},{"u":"./apex-study.js","h":"9f96c339985c4f36b7abb069b82dc93391d78d6aae974ef8dbc80e3dcfa2e930","s":349927,"g":"critical"},{"u":"./apex-ai.js","h":"4c74b53f6126c91ff979a2a21db5b6407aba7ea142915747dc39f22dd8238632","s":470603,"g":"critical"},{"u":"./apex-pptx.js","h":"fb27c321a57b6bf4cb1bd0a649b5b5eaa1711d403d839383bc8e62d7e27ffa95","s":315479,"g":"critical"},{"u":"./apex-vendor.js","h":"a67fe933b7b365f6b4d976637caf066e0a869db47143b7f7e04235e054f524be","s":97632,"g":"critical"},{"u":"./apex-voice.js","h":"0b4077a81b5a17c85457150e406994e3b59b38afb62a63aaa4a2972a7ffaee57","s":63086,"g":"critical"},{"u":"./apex-vt.js","h":"10016bc0134dc1c46c172ac585e1ceb8322793b07426a898d16a14b1915d087e","s":617592,"g":"critical"},{"u":"./apex-identity-search.js","h":"acd294f4b8190bb6c2fcf80a2ab1c6d70290d7fcc978970f86d3308a2d1d46de","s":35795,"g":"critical"},{"u":"./apex-hbd-motion.js","h":"613abe18d492940d0e65f1f9f82b8bab1a4fd49e35964f1c887987ac8b729031","s":58457,"g":"critical"},{"u":"./apex-muscle-oi-data.js","h":"a92dd6355ce6ae2278e8c9db9bf0acd2bfbaba0bf5e1aad27d9536b9e7f2b026","s":89601,"g":"critical"},{"u":"./apex-motion-session.js","h":"f83a36491ca4c92ac8c3f4ad362f4dd9d8c9e6f1e13f21635a0ab54ed374b296","s":6582,"g":"critical"},{"u":"./apex-anatomy-part-tools.js","h":"ec4dfa6f9e75ffcef84e5ac91fde7548d27edebe7ed2f441d280cb32e167ae5d","s":30332,"g":"critical"},{"u":"./apex-anatomy-peel.js","h":"647762fdb10311d86bc4d126e8c8d8da4081c16546abc256d09327f9d37ef50b","s":21743,"g":"critical"},{"u":"./apex-anatomy-latin.js","h":"e095c4643690020962e7b6de8b43f1bc449acdf564839d30d3b793373c5d90f5","s":40968,"g":"critical"},{"u":"./apex-anatomy-describe.js","h":"0c95c21d074daddeac3e6038918563d4f06d0075a7028f5b3238b56c2f9a8ed0","s":75633,"g":"critical"},{"u":"./apex-anatomy-quality.js","h":"420e589cc209106c4856850b3f7ba04521bb2826e17b4d6c8cac24903ed07493","s":19962,"g":"critical"},{"u":"./apex-anatomy-complete.js","h":"870ae104c5a4520b4fa839c9f057a0817f903b1b0f0b8bb84f81ee56a6a384c4","s":43510,"g":"critical"},{"u":"./anatomy/hbd/LICENSE-MIT.txt","h":"d66f703998fc8ba3d3133bec719525d53c0fe8ba0713f63f35c2ce893a17f675","s":1070,"g":"critical"},{"u":"./anatomy/hbd/assets/ask-B64m-MK0.js","h":"bb7cb0278fa90618750dda4acf8f971eb16f7c0e874ffefbe8050abad73f4615","s":3636,"g":"critical"},{"u":"./anatomy/hbd/assets/callouts-DMfqlV_M.js","h":"9f6396546798a3bcf96836440bfde99fccc3dce323ced49c94b7aa0d16b13b42","s":3288,"g":"critical"},{"u":"./anatomy/hbd/assets/engine-5qqNZYVV.js","h":"90fd07a81c1e1b721250d0f86b84be89b69c2f2d0c39e29c8bcb5bf3077c9561","s":42322,"g":"critical"},{"u":"./anatomy/hbd/assets/engine-COnwUBSy.js","h":"606874eb840cb6e628cbdcb2a94e024af718511a955cd810ade9696a03d1d757","s":41241,"g":"critical"},{"u":"./anatomy/hbd/assets/engine_bg-lWqXnqou.wasm","h":"af47b6a55eefcd30a648f02c3d8694740c0627371b544047c80aed21e5eb3111","s":622913,"g":"critical"},{"u":"./anatomy/hbd/assets/engine_bg-rMZDt2_L.wasm","h":"92e386cd76325c414a9e6433dc5488dd66e96882dc976445ca28926c6e907332","s":2559131,"g":"critical"},{"u":"./anatomy/hbd/assets/handleHiddenInputInvalid-Bm7sJbnB.js","h":"1b9ad5a34ba97ad44380c0209ec56c2129ffc0afeb1acb08c67186ad0996982c","s":87,"g":"critical"},{"u":"./anatomy/hbd/assets/index-CYUJCzh7.js","h":"23f91c6d5227af457456ae85e4251ac07a1396d20ec1383e5c719190a6f988f8","s":504450,"g":"critical"},{"u":"./anatomy/hbd/assets/index-DnCQigwi.css","h":"b938d5407c5ca1860f577a60e427d368d3538930647f14182ceb1633130a105e","s":32483,"g":"critical"},{"u":"./anatomy/hbd/assets/newsreader-latin-ext-wght-italic-DFS986qL.woff2","h":"d8c263970d52e0b94b3d5d4250d5962fe39f8f3b6fa9ad13b406d73ff3f4b036","s":39684,"g":"critical"},{"u":"./anatomy/hbd/assets/newsreader-latin-wght-italic-Bxi8ein9.woff2","h":"48bc8861b9b2ca9300747cad4fd6a3b4ac3028d364df00bd1b72097baa75e509","s":64520,"g":"critical"},{"u":"./anatomy/hbd/assets/newsreader-vietnamese-wght-italic-xAqemagA.woff2","h":"7e7b2f90f01bfa307d6536712eba7dbc9df2c89e837247281d6ff5d9c4781b74","s":12080,"g":"critical"},{"u":"./anatomy/hbd/assets/open-DdE9lb-I.js","h":"846bdf84a6662da2d68b567391c4d665ea5353db2fdb7e29b11ee2583a598b02","s":31920,"g":"critical"},{"u":"./anatomy/hbd/assets/panel-CUOHfg6I.js","h":"0ff8b53df746d8ff1ad968fd6a0555da6f9a18eb034fcf55910b839a73ddc2f9","s":5516,"g":"critical"},{"u":"./anatomy/hbd/assets/schibsted-grotesk-latin-ext-wght-normal-hsMS0n0O.woff2","h":"ee9eeb232cc1fe7979dad813a570f4b19f1eb4496daf56c94ec9de63abdb2936","s":20924,"g":"critical"},{"u":"./anatomy/hbd/assets/schibsted-grotesk-latin-wght-normal-Bb8VGrTG.woff2","h":"4c8b93f431d462c696e12b9d6a033feb3394d36e66e781357c496b95d8a75e05","s":46752,"g":"critical"},{"u":"./anatomy/hbd/assets/scrollable-Ol6GgzK1.js","h":"616d46d2dd02217a5fcc522bf57578c0132d19d8ab791a3eb61eff7839322db0","s":502,"g":"critical"},{"u":"./anatomy/hbd/assets/search-BKv9PNZ1.js","h":"ec5d66fc71f978b1a65999651675bfb691a3949919a9a45effc6477c8b7607fc","s":40563,"g":"critical"},{"u":"./anatomy/hbd/assets/settings-BBUjfbvi.js","h":"ea95c57bbc27f302a0614dffd547f2e751e6fd5e6a488e61eb030cd39a175c52","s":51451,"g":"critical"},{"u":"./anatomy/hbd/assets/sheet-uph7dKXK.js","h":"f3ade7262934c22c07443c07d0cb3610d053f198418672b30bac5228b6d5db21","s":26375,"g":"critical"},{"u":"./anatomy/hbd/assets/unpack-DJ-E10_G.js","h":"d12ca525947d19a75868808b862f2758a8087a178537939adcaa43e4b7e6e268","s":27172,"g":"critical"},{"u":"./anatomy/hbd/assets/unpack.worker-BAakTdEh.js","h":"89e768131d974df00b5380b46a336fd43697b8f7220722d43060858420547314","s":27922,"g":"critical"},{"u":"./anatomy/hbd/atlas/about.bin","h":"b79934e8c11bf78878bda13308eaffedf5bc5d53c105cb78da4c793413381ac2","s":141330,"g":"critical"},{"u":"./anatomy/hbd/atlas/artery.0.36359ef6.bin","h":"b591cf79766de8c44d81d5dbcb2b179fe7b13d72ff5ce0198fdbb6698bc0bd10","s":463,"g":"critical"},{"u":"./anatomy/hbd/atlas/artery.1.deb77d05.bin","h":"07148ab85ed85bbfb4b0a50128464a67c53c7bdaa10ca6515a167d77152f6537","s":92,"g":"critical"},{"u":"./anatomy/hbd/atlas/artery.2.d8c39ba9.bin","h":"818a3cbeb9ee77b006769b999ad092d64916b7c3bb02dc1139636c2e603342a3","s":203,"g":"critical"},{"u":"./anatomy/hbd/atlas/atlas.bin","h":"d0345523d8efb56b8a78f1384407d9a5af6cf3879a7066b0881c8cf7c9806058","s":188935,"g":"critical"},{"u":"./anatomy/hbd/atlas/bone.0.f57a1c8a.bin","h":"b07b4973f92d9aee9c4db5634c24b494f7440a492f36307fbcf60ca31a922c69","s":1277725,"g":"critical"},{"u":"./anatomy/hbd/atlas/bone.1.f87dcdd5.bin","h":"d1ef19ffc95213787062a547f3088e08804049f0c0069be7eca898923f323a73","s":402117,"g":"critical"},{"u":"./anatomy/hbd/atlas/bone.2.badfb5ce.bin","h":"22c32cbf410269ae57a2fdeae88b8e5dd56818765d7acb70d8ccbc73597e02cb","s":103218,"g":"critical"},{"u":"./anatomy/hbd/atlas/brain.0.75db30a7.bin","h":"edb78544a93fbbeefcd687ddae24c612a0e0eeeb2cbd05ca3fdb94cf1853f00f","s":1386899,"g":"critical"},{"u":"./anatomy/hbd/atlas/brain.1.b84d7d18.bin","h":"4339d262119fad8ce72477343df217a8988965f8e19b6643049dbbbf72e71dd3","s":380542,"g":"critical"},{"u":"./anatomy/hbd/atlas/brain.2.81beeac7.bin","h":"d37e457be824c905b12ffdf020ff41f51014d2a520cb389d3fabb8a28df6b478","s":118953,"g":"critical"},{"u":"./anatomy/hbd/atlas/content.bin","h":"e981ba02bcf22f63aca667aca30ab78fdaaa80a96a7b04cde6e1666395c45034","s":22493,"g":"critical"},{"u":"./anatomy/hbd/atlas/deep.0.a4490410.bin","h":"3fce6f894332991e9d4aa27d4cf62f8504c95268dc5a92a8beddaf3ef65c0951","s":300501,"g":"critical"},{"u":"./anatomy/hbd/atlas/deep.1.4fe0f8b2.bin","h":"e4620cf3e64e9c3fb879a01f8ac09d22b53338c50aca735e0b33dd3adb3d9b3f","s":92532,"g":"critical"},{"u":"./anatomy/hbd/atlas/deep.2.55ee0be9.bin","h":"8d105012a2f30cf0deb591a6927f33eeed21b1e0c6c4bbbff57b1d3ae6970b7c","s":29017,"g":"critical"},{"u":"./anatomy/hbd/atlas/fascia.0.0ddc9361.bin","h":"d35c4cbc66091407f9db095d5645ff2977f69795e21c5a55e2854d640df58895","s":1047423,"g":"critical"},{"u":"./anatomy/hbd/atlas/fascia.1.c8bdffda.bin","h":"8d897122506a7f5b10faebc913d01eeba308e44a3abd6d617a484990e37ee2cf","s":275854,"g":"critical"},{"u":"./anatomy/hbd/atlas/fascia.2.36ecea59.bin","h":"ab47fe563ff7b472db1d0b449f3794dcc8f7d804852052784f4fe816c95e4fe4","s":84193,"g":"critical"},{"u":"./anatomy/hbd/atlas/fat.0.5ff938a6.bin","h":"2386710cbc732c6c722ce003133d48d6abe9ca2177dc595f6abad248d8c99f08","s":794275,"g":"critical"},{"u":"./anatomy/hbd/atlas/fat.1.b9f4bdc6.bin","h":"8722637e9950f30de7715a8c6c6c192c73b421ba1c746b70a2e5af260340f289","s":307127,"g":"critical"},{"u":"./anatomy/hbd/atlas/fat.2.265a2480.bin","h":"fbd3fd722f87ba19b7a052343ff8e027f0ba547b2cd9e13699adaf2dc574dcd2","s":290335,"g":"critical"},{"u":"./anatomy/hbd/atlas/heart.0.af14faba.bin","h":"3625819ea9eb6828f4637c3bd935ee57e48e880dd6e878ffbb7eb724954f0129","s":244516,"g":"critical"},{"u":"./anatomy/hbd/atlas/heart.1.153f906c.bin","h":"339ea505ae40b8c322c5d74404012ed1670bbf22c51de7caf65ed031cca3dc1b","s":48075,"g":"critical"},{"u":"./anatomy/hbd/atlas/heart.2.372b644f.bin","h":"7ad913c6886757c80cc9dc375bc59ccf251081ff6bb69388fd57beed27a767e0","s":13177,"g":"critical"},{"u":"./anatomy/hbd/atlas/joint.0.89d2774b.bin","h":"0c6caf487cd73dfe22e64a82519bc949662b690e3cf72b54222ebc929be21feb","s":724156,"g":"critical"},{"u":"./anatomy/hbd/atlas/joint.1.a64b4b53.bin","h":"0206767917abb70315d02b6e17de3584cc9ce894f53d0a55f7961d4a1d83c9fd","s":174224,"g":"critical"},{"u":"./anatomy/hbd/atlas/joint.2.6f524a3a.bin","h":"0dafb8b231202429484e4f4f58394e1b6b3ba7aab798c2105ac58dacdd66a0c2","s":56579,"g":"critical"},{"u":"./anatomy/hbd/atlas/lines.79aced55.bin","h":"4a31023828bd1770bf22a5119d282e8259bd93286ded80971dbc9808c2ec0f16","s":470695,"g":"critical"},{"u":"./anatomy/hbd/atlas/lymph.0.85b2c0a9.bin","h":"66e78e30bd21a48b7c4346123c41a175bc37c03c8dffcefd6678fd655cb94622","s":315265,"g":"critical"},{"u":"./anatomy/hbd/atlas/lymph.1.d52cf630.bin","h":"2d82ba1e383a6695e39d6b97f1ecfae8769bd565fea268a236ef29119df3e10d","s":112162,"g":"critical"},{"u":"./anatomy/hbd/atlas/lymph.2.ae828829.bin","h":"619add798efd89a451c9a019e86edf2d9cd50b28158fb99d6ad630f0fbcd617c","s":25316,"g":"critical"},{"u":"./anatomy/hbd/atlas/muscle.0.4c653a6e.bin","h":"f3ad623e85ecfbdeccbafc828594c410135778de6b352f94d7b7af223bf1ff0a","s":4942449,"g":"critical"},{"u":"./anatomy/hbd/atlas/muscle.1.e5ffd2bb.bin","h":"9203e75ed7071fd45f7cbeefdb04e27059d8c0e3653c6e4774ad701c3ff2a28f","s":3020537,"g":"critical"},{"u":"./anatomy/hbd/atlas/muscle.2.e889f5d7.bin","h":"23198c8b6dd8beb95fbef63faac061a5715694fb1459edb4ffa4d09c22c8a534","s":341937,"g":"critical"},{"u":"./anatomy/hbd/atlas/near.bin","h":"128c9f2314170ec2efd7ce734d53ae090147bf6ef29624ebb5bc6057dd2e8538","s":61624,"g":"critical"},{"u":"./anatomy/hbd/atlas/nerve.0.6c4dfac4.bin","h":"b902f3ae35ef44238c63f7f6fa1fe241c8e15686857eedff1a03f70dd4f74bcf","s":19452,"g":"critical"},{"u":"./anatomy/hbd/atlas/nerve.1.0c19ccde.bin","h":"eeaf006a06717c4d118eed0b1f0dd442fed2c8c6284f0434557705623a714a44","s":5966,"g":"critical"},{"u":"./anatomy/hbd/atlas/nerve.2.44ca9f90.bin","h":"74e5134a8fac4cc7ed9dd29d999b25044cfe8ab404ef588ba9d8edf24a02b3e6","s":901,"g":"critical"},{"u":"./anatomy/hbd/atlas/organ.0.79a3b56b.bin","h":"e5f2e9eab29f6d790cc96d9f56eb48b51b8153f2cc12cd1112ed4424b611938d","s":871116,"g":"critical"},{"u":"./anatomy/hbd/atlas/organ.1.db9d7354.bin","h":"7aa7bf0d9b8882bf32a0cf29303f3d0e58b829071536ed091004dc8ecaa00743","s":263207,"g":"critical"},{"u":"./anatomy/hbd/atlas/organ.2.4859a934.bin","h":"f9025ca4e1ce9c0c701bd5ed19682e7074fc96063d652ef4f7b190200b927fa3","s":151215,"g":"critical"},{"u":"./anatomy/hbd/atlas/patch.0.89d5406b.bin","h":"0d00046fe7663308b1cb9bd50ea4b91ca70921b680864f92e659d272c2e410c3","s":134870,"g":"critical"},{"u":"./anatomy/hbd/atlas/patch.1.ce5ae90f.bin","h":"ca65363ee11991f241bb5acaf6adda136912e38adb4c5fe1ddd4e5030f75afdd","s":40156,"g":"critical"},{"u":"./anatomy/hbd/atlas/patch.2.11d9d439.bin","h":"5511f505cea486a6b14f171a789ad83d8cdb5e8b6ac27ccec60f50e354402d05","s":47168,"g":"critical"},{"u":"./anatomy/hbd/atlas/skin.0.8a904ec6.bin","h":"217e689f101a26db38a26395033567380a10b9cc65b3a861772d28c0b85305ae","s":1050820,"g":"critical"},{"u":"./anatomy/hbd/atlas/skin.1.8d7caebf.bin","h":"4bbc3306058f45bccd6483e73c4d71ae8901f77287eec9e7419b76667717e961","s":213978,"g":"critical"},{"u":"./anatomy/hbd/atlas/skin.2.e4298d22.bin","h":"d8a58760b46f5f8eed285e269183da9146d35e798b9719bfe3b0f94b88d75f4e","s":67724,"g":"critical"},{"u":"./anatomy/hbd/atlas/vein.0.459ed727.bin","h":"ec442190796aa076aedd02cfff1ff9e31715ee8f1390b8018fd47d4f79d86482","s":7586,"g":"critical"},{"u":"./anatomy/hbd/atlas/vein.1.c6a23e66.bin","h":"89713ab466b45cb3346e85b4d61345457b729e6a0d5e81c3970b10357471ed52","s":2229,"g":"critical"},{"u":"./anatomy/hbd/atlas/vein.2.69757024.bin","h":"05dd9abf39457a71719e5bfd92514e4cbaca68fb8fb1d093a9ebb7d7f5ee8178","s":1220,"g":"critical"},{"u":"./anatomy/hbd/figures/bone.webp","h":"bb56a06e45181c0aebd4009aa94cf3450bfd03ca652d44656fdfb6a9adca6277","s":13550,"g":"critical"},{"u":"./anatomy/hbd/figures/fascia.webp","h":"61b398ef20399f71dfa8f17d582a93f092023f42386a2aa7e05df2551922002c","s":9074,"g":"critical"},{"u":"./anatomy/hbd/figures/fat.webp","h":"03e0af2636958b3442f6e567a1fedbe0dd692c1724c6bbe6f595fe52fa7fb48c","s":9088,"g":"critical"},{"u":"./anatomy/hbd/figures/joint.webp","h":"3158ae84569d617c4abc5f7b04ea8855a7f084e7779062481e02c848e10ac343","s":18572,"g":"critical"},{"u":"./anatomy/hbd/figures/lymph.webp","h":"b0fa6d0e0ad83236d027e95ec8b97d9b1b793d68e1d59dcf3ff69c84a4795db4","s":33774,"g":"critical"},{"u":"./anatomy/hbd/figures/muscle.webp","h":"f3339a7d59c2ba4f4c887f4c38b4eb8262f9ae4f07dc5b356a0f6664d8ee0e0e","s":13150,"g":"critical"},{"u":"./anatomy/hbd/figures/nerve.webp","h":"8f7b98f57103360ce464c79e5e7cc7191db967c6d74f59ea6f2607ca0797985a","s":23042,"g":"critical"},{"u":"./anatomy/hbd/figures/organ.webp","h":"372efdd03901c40e9ef901a52b6f9cf3ce8a6528fbfe4dfb2bced973e8908393","s":15544,"g":"critical"},{"u":"./anatomy/hbd/figures/skin.webp","h":"c019306f05f1182824da6acd0bbab1ae2b2a09ade0831535d21c9fb16c60900d","s":8254,"g":"critical"},{"u":"./anatomy/hbd/figures/start.webp","h":"e2d68bbd312f8d1e6ee835993e2e1ff9c35d8a551d64c3ed6828f5db1594ebe9","s":35240,"g":"critical"},{"u":"./anatomy/hbd/figures/vessel.webp","h":"13caec6dfa63407f30364297ed3d2f91f464198fad68c180bbb0d1aaae71cfdc","s":25166,"g":"critical"},{"u":"./anatomy/hbd/index.html","h":"b3142b89188aed86b6676c2fd666fd22e494651aeefadc3be185e5a6efea8ae6","s":15418,"g":"critical"},{"u":"./anatomy/hbd/move.html","h":"b3142b89188aed86b6676c2fd666fd22e494651aeefadc3be185e5a6efea8ae6","s":15418,"g":"critical","aliasOf":"./anatomy/hbd/index.html"},{"u":"./anatomy/hbd/muscle-movements.json","h":"5ab59b018b01770c4a649e475dec1d2e0187bb4197cfc49370dcef1731e70cba","s":104007,"g":"critical"},{"u":"./anatomy/hbd/names/arteries.txt","h":"782835665a9a5b89869f1eb9b1a987070181c1529b76dbe91cbf585874ee0897","s":11002,"g":"critical"},{"u":"./anatomy/hbd/names/bones.txt","h":"b6577d1292c00b1b2b57bc6d9e0e4301e644396881c83995a10ce0bd87391249","s":7760,"g":"critical"},{"u":"./anatomy/hbd/names/brain.txt","h":"43a486b21e05ab9344fb8e6a8fc12d20ea55f279b7e821308e494d71f900e5da","s":7796,"g":"critical"},{"u":"./anatomy/hbd/names/fat.txt","h":"f76284408e621207878363057585a0b27bed9fd06c40ea112917351f71c224a4","s":2284,"g":"critical"},{"u":"./anatomy/hbd/names/joints.txt","h":"265002e08e241a66d77857fadf4976b1f4f945c2fbe8dc7a47f0d3be6cf1b251","s":12809,"g":"critical"},{"u":"./anatomy/hbd/names/lymph.txt","h":"8bbc210e645eb49ca84f634b6a218326d20069e71f2edd6022e53b9452704a63","s":9884,"g":"critical"},{"u":"./anatomy/hbd/names/muscles.txt","h":"0cc54ee02dee12daab2c4ab0b76cc887b15a07d4e5db8161367694ea61837815","s":22149,"g":"critical"},{"u":"./anatomy/hbd/names/nerves.txt","h":"874a2472cd3ac985ab5b322433e6dc7a3e7bd5c72960b1f291a593f44b075c15","s":8280,"g":"critical"},{"u":"./anatomy/hbd/names/organs.txt","h":"b3ac5ccb0ca2e8b8b5395243f9b595d21cd20a0676e5afc596492515c2da03e2","s":9460,"g":"critical"},{"u":"./anatomy/hbd/names/skin.txt","h":"866bc5138bdd784a6bf7207816724e49b18165899e9947b6798d691854eed23c","s":4642,"g":"critical"},{"u":"./anatomy/hbd/names/veins.txt","h":"cd4da0aba7fa0f8eabdb4bb5d22dc4321f40d5bb10f3dfe2ec0d34969240a7f3","s":5617,"g":"critical"},{"u":"./apex-muse.js","h":"352b40d263462a0f891ab0914ae0f437b9d53a79077a5d9f6215aa9f81c8018f","s":223460,"g":"critical"},{"u":"./audio/zolai-greeting.opus","h":"5c17692990c3ba78f84b1cf76e3ddc3ff44bb3f7d008e38e9e6bfa09ac3855b4","s":9793,"g":"critical"},{"u":"./assets/vendor/pdfjs/wasm/jbig2.wasm","h":"e6bee67724a7b5436fe8162638e3708cfc8d52b6342db69a49715e30ff27cfdc","s":104852,"g":"critical"},{"u":"./assets/misc/inline-1.svg","h":"586d93ad5266722cd43da68269bad4035c34a32476a46793fced435d9d1c9beb","s":35,"g":"critical"},{"u":"./assets/icons/icon-maskable.svg","h":"b96a317ec8ba92b38d4585f231688857faff501ef3a30851a7596dff6b057a89","s":92739,"g":"critical"},{"u":"./icon-192.png","h":"41958fb4e4dbef4ebcd00a6bb52207e2134e1ef5a7bca7d133ed600c76b642e9","s":41959,"g":"critical"},{"u":"./apex-v5333.css","h":"07b3328892f9a99b2a0002d7fde22699be70d6639eed6f20c86bb61a92282467","s":17086,"g":"critical"},{"u":"./icon-splash-384.webp","h":"7f5a81fb4a8c9be66f9b6a1e3ae0841a3be27c4e12bf176aa99415811e50f09a","s":29154,"g":"critical"},{"u":"./apex-voice-saver.js","h":"6cecd98866348f47df40980313bc21a675d81abbac10214f872811d334482068","s":15884,"g":"critical"},{"u":"./apex-split.js","h":"cf6fb3ba31b9573bcce0142628f2e0e6a0a9651b23906bc67fe98189f95d39a0","s":54318,"g":"critical"},{"u":"./apex-phase3.js","h":"562c73d289d3ad3f18fb3835a0fb15f2eb7e32d5aac0f2df345fdcc702775a82","s":49111,"g":"critical"},{"u":"./apex-chat-design.js","h":"7425f1b575ceb240662d029ceacba1356978eddc1616e2bfc14b3f58c5233a43","s":46481,"g":"critical"},{"u":"./apex-v5333.js","h":"023357dd005f72bd8a745fd844723cbe7613bd0070a858c9cfb63b28c9ce0bf8","s":406,"g":"critical"},{"u":"./apex-share-target.js","h":"3d462c73dc265943bcf8f14464feedef736966ba17a6d509a39b98f5be93bf4b","s":12511,"g":"critical"},{"u":"./apex-shortcuts.js","h":"fb8b4c4d04d62eb95f656b72c388c4a316125e4a8faae6f6a967e304eb3e8bb5","s":16254,"g":"critical"},{"u":"./apex-home-shortcuts.js","h":"4456b771c44d3336768c58474d524d8a59263dc90ba46aa284d9b385a0dd2574","s":4893,"g":"critical"},{"u":"./apex-ink.js","h":"9aab07738c3ed589c9d20274c14cf84954d35b9db56df33dee1abe2c7ffff1cf","s":18523,"g":"critical"},{"u":"./apex-video-link.js","h":"0efba6cef4060425be7db6b707ee8eb9c4b03a7cce2af93be3b844a139512ace","s":23076,"g":"critical"},{"u":"./apex-notes-max.js","h":"49c4d99c9d323e0cea0949ddeae94b08b4697dded881e83d1e6023dbbed724ef","s":49114,"g":"critical"},{"u":"./apex-note-summon.js","h":"5269cfe71929a8a7ea80c625bcfbf7a0e753df76b80b5b5836b38741cb9c7796","s":12370,"g":"critical"},{"u":"./apex-ocr-offline.js","h":"11d962df263025b1137d90ca63536d9cecfa34bba4aa20df2fe00879b5c6dd86","s":15708,"g":"critical"},{"u":"./apex-bergamot.js","h":"62ee67401b740821353aa3c4fb3710c0ba1caf90c045e32f24ee4bd4df556c28","s":26549,"g":"critical"},{"u":"./apex-term-lens.js","h":"c453a3b6448baab7361d73d8af7d4634923d96aa7f84dd910500404897c0d064","s":101206,"g":"critical"},{"u":"./apex-pick-study.js","h":"3225eeaad49fef4fd4ce24d02c984e257b1d63b769ee32c14fe31350b1c26ca1","s":45290,"g":"critical"},{"u":"./apex-pick-video.js","h":"69b9838372a1074dfe5fb797605b2c1e6f57bbbb9071f116316309893f9dea2a","s":44050,"g":"critical"},{"u":"./apex-vt-max.js","h":"7e8c2a796e89dcee2793faf6a1680b44c98a26989d74a72274de9acc464efdf2","s":16620,"g":"critical"},{"u":"./apex-pick-anatomy-notes.js","h":"1b5cacfa46256d5e69af0084bc3ab7e248ccc87718a68e6dddb998bdb9210833","s":79083,"g":"critical"},{"u":"./apex-google.js","h":"349d688d533706973f8ebd82cfc4d3c596f3740b4a20955b4fecdb52abbeceac","s":19146,"g":"critical"},{"u":"./apex-generate.js","h":"6e767f5b437ff918e253783bf911d984ced5219f97a05e1bda3ca8d841db092e","s":183545,"g":"critical"},{"u":"./apex-motivator.js","h":"020175c83f988fa740838a9e832938b08b167d1dac003dcf1ba364f514d77c8c","s":42738,"g":"critical"},{"u":"./apex-100-updates.js","h":"5390dc35ad4596eb7ee7136310594af6f6f88a33aaed9a0c4de2bfcf12d44fb6","s":1839,"g":"critical"},{"u":"./apex-terms-anatomy.js","h":"ce4d2585c5626358d88f3d18103161e783348dbfaf21afdcdb7f8bb9f13f4782","s":71834,"g":"optional"},{"u":"./apex-terms-physio.js","h":"81d9460a0ca7d8e22d5ab0d8316ae30ea4cf806629cbe6e19e7581bd4ad237ab","s":82001,"g":"optional"},{"u":"./apex-terms-pharm.js","h":"2a6a6c6ea319ea2faa0b14c67a2c31b0f36de0bb6b983dd145ccd90084cb42dc","s":72559,"g":"optional"},{"u":"./apex-terms-path.js","h":"901bc6feef8fa50262151ca737cfa802acca1d877bc1484ef408c0f5953bc318","s":85340,"g":"optional"},{"u":"./apex-terms-clinical.js","h":"2fbf02d4461ffd0db34d5e0febc6ae9fc7ecbb10d7e160cd2a128bdd4373ea9e","s":73054,"g":"optional"},{"u":"./apex-terms-misc.js","h":"3eb308cb2b56602dbe24948fb0dee2260101112c254e1fab01e0490d1c7194fe","s":56707,"g":"optional"},{"u":"./apex-terms-general.js","h":"283a34301eaa6fdad4544821a8377dc76fe7b53d8d96d37deb1dadf56d57e83c","s":245304,"g":"optional"},{"u":"./apex-terms-medical2.js","h":"f8f51c114bed43827f22f0d713be27f3ed0ae5489130133ab4a5fab3dba17dad","s":298392,"g":"optional"},{"u":"./apex-terms-structures.js","h":"c772025f92988d10737ef6d2bdcc99ec8a70d7bca621ad7be7048252fb88b095","s":229415,"g":"optional"},{"u":"./apex-terms-gh-ATTRIBUTION.md","h":"66f03882a1e0646c718a7812c64db8a89006d3906f0b923a1f457d2699b9f769","s":1120,"g":"optional"},{"u":"./apex-terms-gh-a.js","h":"18165348235ffd62ce218ca6a58f74af71b4c75e9d9972a8b9b9b09f23ed566f","s":204321,"g":"optional"},{"u":"./apex-terms-gh-b.js","h":"bafe078cb8bbbbea93e8c8bb9232dc1b098f99f4329a2297d76acb175fcc4652","s":185446,"g":"optional"},{"u":"./apex-terms-gh-c.js","h":"768b56ed413e80985405a7bd9d8a42ab2b06f68b9ea16c2a0d51d587b917ba82","s":290641,"g":"optional"},{"u":"./apex-terms-gh-d.js","h":"4b2da86955af16cc3917a7e144f62f6c37fa991f5af73898a1bae4260d62ed6a","s":160664,"g":"optional"},{"u":"./apex-terms-gh-e.js","h":"ebbb3de5b61a109d343b8ed314493898e41ded7e7679b8430543bc18a975a648","s":114858,"g":"optional"},{"u":"./apex-terms-gh-f.js","h":"a226bd0040dcf4fa6dfdbe8b6b66ff5aa27b1ef09d47446eeb40251073073a67","s":140606,"g":"optional"},{"u":"./apex-terms-gh-g.js","h":"1f933590f47401880df518a318419093eeb56646a15180bc635316e552f1229c","s":117285,"g":"optional"},{"u":"./apex-terms-gh-h.js","h":"d59f150041b5fd4eb98dba3c99e5169d09d8ff77d5a2fbab7915739fd86ca0ca","s":120199,"g":"optional"},{"u":"./apex-terms-gh-i.js","h":"4495f91fe281efb2a7010a5f9f70af11eb1fef929b70d9cb2d8201461d804643","s":132927,"g":"optional"},{"u":"./apex-terms-gh-j.js","h":"0ecfc5b4aea4f843b06fc4983d4c2cb3a3278764291e3d97dea3a7bd9ef65642","s":28112,"g":"optional"},{"u":"./apex-terms-gh-k.js","h":"c7140388df42d6d7d82d5e390c71fcd352fe5cdedc014a714e1fec41eb612f04","s":40725,"g":"optional"},{"u":"./apex-terms-gh-l.js","h":"d727f7888d76a8d08852e6caf5acc200944a1eaf36c537ab6929cf49b7ec663e","s":107052,"g":"optional"},{"u":"./apex-terms-gh-m.js","h":"62cf09a91c7f0f59064bca06b4c3edcaa7643c10944871e38b26d8fc71f05925","s":172125,"g":"optional"},{"u":"./apex-terms-gh-n.js","h":"1f99235bf16704f2ed9f4286dd1f9305aab6a41447cbd1dda7c766516cd427fa","s":78280,"g":"optional"},{"u":"./apex-terms-gh-o.js","h":"b36a5e4959b22c99fde266bc714e3b9adada1eb446aebdb0d5d8797cb422ae34","s":90956,"g":"optional"},{"u":"./apex-terms-gh-p.js","h":"0cc097ba3fc0548f18462fca03c323fffab158819c7501b59b0f7f513bbadb90","s":238569,"g":"optional"},{"u":"./apex-terms-gh-q.js","h":"3085682ffefb0668c7d775d859585073a840194fdec78cbadc4bcfc105c75657","s":14436,"g":"optional"},{"u":"./apex-terms-gh-r.js","h":"cc9e46b5da4abd3d371f9da8d3616a714289d8d78788a40a4be9984ebb3800af","s":145521,"g":"optional"},{"u":"./apex-terms-gh-s.js","h":"3f882c7058d4ba965a253264269ce48dae6924b0d0d0252ade0c2c1c6466d035","s":336270,"g":"optional"},{"u":"./apex-terms-gh-t.js","h":"796e894a7994221fb69a4125023356a97e0c6a87eecc8f88ff86f9fd75863d8f","s":167848,"g":"optional"},{"u":"./apex-terms-gh-u.js","h":"8b22c320e55b2690e73cf05adfabb5e2e80bc823d5793a9c203194d56ec8a8d0","s":76608,"g":"optional"},{"u":"./apex-terms-gh-v.js","h":"d5569f7521fde0fd0fc6530dd6a4d3d1218c383f4b14c1a06944377149809a20","s":40864,"g":"optional"},{"u":"./apex-terms-gh-w.js","h":"5067a547eeda07e9c2f71ca7fc7ed7defc67110828eb4d93b32bae62bfc86a89","s":86407,"g":"optional"},{"u":"./apex-terms-gh-x.js","h":"fffd4e58b032facc8f80fb65334b8b456e561988a6bf9747b83c4f732eeb5eb7","s":2187,"g":"optional"},{"u":"./apex-terms-gh-y.js","h":"2b86b5f724cff39af670640d888f8e3c3ea37716966c2a6fadb2bb1cf9cf06cd","s":14435,"g":"optional"},{"u":"./apex-terms-gh-z.js","h":"0bb8ba07747b5ddb37d4afc64cab0232f7bf303766831c4e55d0f5165a81efea","s":8289,"g":"optional"},{"u":"./living-trial/vendor/three.module.js","h":"76dea8151bc9352aef3528b4262e249b2604f62543828328db978d060d61a495","s":1272972,"g":"optional"},{"u":"./living-trial/vendor/addons/loaders/GLTFLoader.js","h":"d073b438e6a07e1359741dd5d6c76c953420cc0d4fd84eb1bdde94315540e6a3","s":108522,"g":"optional"},{"u":"./living-trial/vendor/addons/controls/OrbitControls.js","h":"5a44a9e86a2a0fb11933eed69bc2cd33c76a496854c1aed6ed776efa87d7b064","s":29868,"g":"optional"},{"u":"./living-trial/vendor/addons/libs/meshopt_decoder.module.js","h":"01f48524f4bac6141eaba07e94cc36e7ee56f311796fa6117c159842941b0468","s":24850,"g":"optional"},{"u":"./living-trial/vendor/addons/utils/BufferGeometryUtils.js","h":"9be041e96308775d00e2695cc607645b9a9b64fd7c0e759dd8f7c00a8d92becb","s":31906,"g":"optional"},{"u":"./apex-quality.js","h":"d0c8c3af4512ca091fe8cb2f551d459504da2a465460256c57f14829a3ba8667","s":182176,"g":"optional"},{"u":"./apex-real100-b01.js","h":"278764ed42918d7536a94a511d4d66973b85e17e28b6f9f234165c8bdbd96c11","s":26742,"g":"optional"},{"u":"./apex-real100-b02.js","h":"9d54322c994e7558dd456f332fda4b018159f05cb430d2f478479dfdb35285a2","s":16304,"g":"optional"},{"u":"./apex-real100-b03.js","h":"9a88ac0fb5fc31061b6efadb0864a604e310e415c241a197b7c27fc64701585a","s":21322,"g":"optional"},{"u":"./apex-real100-b04.js","h":"dae8705a1d67ca887d054e03bf5c1b1340a6e0050bbabaa3d7d6c744ecfe55fe","s":18666,"g":"optional"},{"u":"./apex-real100-b05.js","h":"f1dc96de2dbd80c22fc98151599ca9346811d9baf277239414b976d6a4769fa0","s":13100,"g":"optional"},{"u":"./apex-real100-b06.js","h":"4ba34497a7d36f03d8032f37886176eb6a9795490be8e469eb0f901b134ab8e9","s":36257,"g":"optional"},{"u":"./apex-real100-b07.js","h":"511211587660dc0559816e2a88c8752cb3a8eb0a33f6f83b91b0cd4393e085b0","s":10889,"g":"optional"},{"u":"./apex-studio.js","h":"89c8b5645c68749fdee6fa859f8773d94613e25b6d6efdfbb395faebd38b4333","s":211039,"g":"optional"},{"u":"./apex-ppt-design.js","h":"8ea37236025a22e0f34403be0fd48de65e7102cb3dc67034082fceafb4886e17","s":16376,"g":"optional"},{"u":"./apex-decisive.js","h":"a7f1e5499c81076f62c01a8058720a6430a8504b0a292b03ff4e001086f5f940","s":127750,"g":"optional"},{"u":"./pdfjs-src.js","h":"ffa4959cba521cc38906577aa37f29a1d6de753c22efb06fc41ee0d5c590cbbe","s":2433396,"g":"optional"},{"u":"./icon-512.png","h":"5f50abb18ef664853ca8838968bcb6a3f9f8bc5d73e2ceec817a54451946b3f5","s":229880,"g":"optional"},{"u":"./video-translator.js","h":"3ce050f8e412f1cd7c5befe55a60da115051edddf70ac9d78482c7d722f09ec6","s":151383,"g":"optional"},{"u":"./audio-lecture.js","h":"9ec1b9d0f25a6fee94a80102e3a64b326014059d84ac45438d09f49fb06e72d8","s":95082,"g":"optional"},{"u":"./social.js","h":"d0394bf452534393ba1b8d79612e8da6dc2b4582ecf48a7e7e48d02f2e0ba237","s":116365,"g":"optional"},{"u":"./social-config.js","h":"f5a20feefae2e01484fabb610d884ebdbdb1a1f67020000dcc7e612b755bcbde","s":293,"g":"optional"},{"u":"./audio-split.js","h":"fa5900828ba9f18fad57c04cac8c750ed3ee8be1ce77365126140f081959699f","s":1053,"g":"optional"},{"u":"./assets/illustrations/empty-generic.svg","h":"13d559c6bfee4ff88531bdce2394f7d31a95688c90dec79a6159c7c3868895e0","s":512,"g":"optional"},{"u":"./assets/illustrations/empty-library.svg","h":"ce64bc54790d035d1ee1e0093e9119508b34266dc150f1901fdbf1fe355f360d","s":594,"g":"optional"},{"u":"./assets/illustrations/empty-flashcards.svg","h":"c1badb0bf12d7093719a2adefd74effeb7cfa89fd3d518361b2dfb8226446bbd","s":548,"g":"optional"},{"u":"./assets/illustrations/empty-planner.svg","h":"2e0a9e6220c05cfe7e1b89ee38e677134c97b742d3e48f8e140b5441d187e885","s":625,"g":"optional"},{"u":"./assets/illustrations/achievement.svg","h":"6978b7dc92c0e3c6efc3381b60e7099b6b8be2205eb4cd20232264a1386a79c0","s":537,"g":"optional"},{"u":"./assets/illustrations/pomodoro.svg","h":"b7b08aa398b67a0e828b0146648f278f8313473e231d26800c5c15e5a9838c98","s":399,"g":"optional"},{"u":"./assets/illustrations/welcome.svg","h":"c7fce6c2671e91c43e90bb016f7c0dd42f077cf93054114ee4dc77fc005dbcd4","s":984,"g":"optional"},{"u":"./assets/icons/icon.svg","h":"5b8240d11659c4797aa7a01a2e8268be94a1165877c287c5eaba186128ec1959","s":133951,"g":"optional"},{"u":"./assets/icons/logo.svg","h":"fa792bc201ec0f8338f93e0bc55d29659ad444e9967766c72f37d96f827e9fef","s":315831,"g":"optional"},{"u":"./apex-ppt-studio.js","h":"4674a2471c45fe84e7180f98a6e6b33cddc2c8bd9a65d107767e82d7194b5be5","s":40557,"g":"optional"},{"u":"./mind-studio.html","h":"ade93498ce966bd50e869d4c99da973319e8226789ace7d36affacc04774b345","s":114738,"g":"optional"},{"u":"./mind-parity-core.js","h":"9f94b3b5f8f9988b690085d8dcb29734ee9de37787281c88453f291b723794c1","s":26960,"g":"optional"},{"u":"./apex-board-reference.jpg","h":"c25388156716f2bdc8480d155e18950b2ddc1d5627e3ac312861f1e017a1e7db","s":75826,"g":"optional"},{"u":"./APEX-Muse-Connect-Instructions.md","h":"5ba32f5ac86d11a23c226b1541d9de2cc2f460d2f5f49405f1d765abf62d2619","s":3057,"g":"optional"},{"u":"./anatomy/names.json","h":"282d52f7b680d32b2a85b8512001fcd6e4caf5a189f23c00f11e0d522bffab13","s":891189,"g":"anatomy"},{"u":"./anatomy/manifest.json","h":"9032a282e73641f9773171fbfb91e3addbf9332ddc4ac900abd032a72266f19f","s":10447,"g":"anatomy"},{"u":"./anatomy/coverage.json","h":"b66d8761dea15a3328f98301219fcfabbf338642c398f0a6cb408e9b11f49a2a","s":4412,"g":"anatomy"},{"u":"./anatomy/concepts.json","h":"9f84d0c4751c79a656bba4e6f06b04754cc5dbf73d6df69ee4b6a7958d4a3b2d","s":646911,"g":"anatomy"},{"u":"./anatomy/lower-limb.json","h":"4ccb86430810fd17a68c4019379a66d3415eaefd97e7410c5dc5d78680aff14c","s":1337402,"g":"anatomy"},{"u":"./anatomy/cardio-heart-lod1.glb","h":"57b6eb0005154384873bf02359a5177a7644d7237cee3def3707cbfe35807e09","s":95308,"g":"anatomy"},{"u":"./anatomy/cardio-vessels-lod1.glb","h":"6f1eaf1c75cabc3a1a8f4a55d9a0332a0f0ff04d686bc5ee19147e2334dd663d","s":2169860,"g":"anatomy"},{"u":"./anatomy/digestive-lod1.glb","h":"7ecf0c81701fb72a0b35cab4d1695eeac65ce023449185eada0e65e18f4ec39e","s":387940,"g":"anatomy"},{"u":"./anatomy/endocrine-lod1.glb","h":"e12e3903daa98fac1c23a4c8a5378b04b27f4c42be5690a0385ef7afc44bd10c","s":19820,"g":"anatomy"},{"u":"./anatomy/joints-lod1.glb","h":"41dea799d9298c80be05263702d0deecd60927034b0c0a5d0460891108900d7e","s":1317016,"g":"anatomy"},{"u":"./anatomy/lower-exact-lod1.glb","h":"b795a006eb732e8597fdde5a61e2bf96b01e870737047db097632b12f093708a","s":683556,"g":"anatomy"},{"u":"./anatomy/lymphatic-lod1.glb","h":"7fe0bdc7222499b55d61425b966f970dd4bc1193f9739129f5c42b93bbf364c1","s":660852,"g":"anatomy"},{"u":"./anatomy/muscles-arm-lod1.glb","h":"8cab00bb1ef17b5e276bf6b43d72a46e4ba8f87d44c05efa6819e6dc8950cbf3","s":497956,"g":"anatomy"},{"u":"./anatomy/muscles-head-lod1.glb","h":"f7e86b3ac0015b6ffc7f9e33045f732a5b6d56be3abc5ce7869d0ed2ac25a7fa","s":549340,"g":"anatomy"},{"u":"./anatomy/muscles-leg-lod1.glb","h":"e487f6581797fc95009584e3892ec87faec4d6d4070bb0b64092577bdb8180ce","s":819908,"g":"anatomy"},{"u":"./anatomy/muscles-trunk-lod1.glb","h":"4a57534d80b02369fb9672cdf6c13a588e6dcf6a4c4135e1c9c61f5c4ffef374","s":1166512,"g":"anatomy"},{"u":"./anatomy/nervous-lod1.glb","h":"27a05188c9c51b99e22ad458d38bc735d81135784a0b24a67bbc967c0cb2f30b","s":2514908,"g":"anatomy"},{"u":"./anatomy/respiratory-lod1.glb","h":"a6b710625a50230c9fd1a273a4e66855024dc80584fcca9fc8f38c0657633bfa","s":204264,"g":"anatomy"},{"u":"./anatomy/sensory-lod1.glb","h":"539d919c454c248c4a9544d37019e1839333dc18f00328612a7b91ae90a038d3","s":183552,"g":"anatomy"},{"u":"./anatomy/skeleton-lower-lod1.glb","h":"dd3c5caf9f956170290bd0f6c639a7a22879b835ee22e5911bf44aa8a1957195","s":218312,"g":"anatomy"},{"u":"./anatomy/skeleton-skull-lod1.glb","h":"9bb29e73626770f48dace64a69e2fc9bed2e689aa778d6d0ed2e94786eb22dde","s":291096,"g":"anatomy"},{"u":"./anatomy/skeleton-spine-lod1.glb","h":"29dca219f7c4c86fcac4c9bbc2c451c120b53483c48cf03fb829f8a7927a3585","s":135160,"g":"anatomy"},{"u":"./anatomy/skeleton-thorax-lod1.glb","h":"321751842c501909fdca3b70781516a005af3efe8acec77d5e90fd3b3e04bfd7","s":537964,"g":"anatomy"},{"u":"./anatomy/skeleton-upper-lod1.glb","h":"08a4f58d11ab27de437e8c5908779ce4f9b8679e63faffc8560732d66e53d237","s":292252,"g":"anatomy"},{"u":"./anatomy/skin-lod1.glb","h":"524be729ad102d612b54113debf42ac4e902ac3ac2fa1d7782482d44de7e8083","s":687768,"g":"anatomy"},{"u":"./anatomy/urinary-lod1.glb","h":"22980d9a946fbd17ae9cc05c64ade257b3ee7f405e2ae98ad6092d5f7b21e24f","s":53280,"g":"anatomy"}];
/*__/PRECACHE__*/

const byPath = new Map();
for (const e of PRECACHE) byPath.set(new URL(e.u, self.registration.scope).pathname, e);
const abs = (u) => new URL(u, self.registration.scope).href;
// v5.388 data ledger: local-only daily record of bytes this worker
// actually downloaded from the network, by reason (update =
// shell+critical, packs = optional+anatomy). Stored in META_CACHE,
// read by the page via 'apex-data-ledger'. Nothing leaves the device.
// Sizes are the precache raw sizes (gzip on the wire is smaller), so
// the counter is an honest upper-bound estimate, labelled as such.
let ledgerChain = Promise.resolve();
function ledgerDayKey(d) { d = d || new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function ledgerAdd(category, bytes) {
  if (!bytes) return Promise.resolve();
  ledgerChain = ledgerChain.then(async () => {
    try {
      const c = await caches.open(META_CACHE);
      let led = { days: {} };
      const r = await c.match(abs('./__apex_data_ledger__'));
      if (r) led = await r.json().catch(() => ({ days: {} }));
      if (!led.days) led.days = {};
      const k = ledgerDayKey();
      const day = led.days[k] || { update: 0, packs: 0 };
      day[category] = (day[category] || 0) + bytes;
      led.days[k] = day;
      // keep only the last 31 days
      const keys = Object.keys(led.days).sort();
      while (keys.length > 31) delete led.days[keys.shift()];
      await c.put(abs('./__apex_data_ledger__'),
        new Response(JSON.stringify(led), { headers: { 'Content-Type': 'application/json' } }));
    } catch (e) { /* counting must never break a download */ }
  });
  return ledgerChain;
}
async function ledgerRead() {
  await ledgerChain.catch(() => {});
  try { const c = await caches.open(META_CACHE);
    const r = await c.match(abs('./__apex_data_ledger__'));
    return r ? await r.json() : { days: {} }; } catch (e) { return { days: {} }; }
}

async function sha256Hex(buf) {
  const d = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function responseMatches(res, hash) {
  if (!res || !res.ok) return false;
  const tagged = res.headers.get(HASH_HEADER);
  if (tagged) return tagged === hash;
  try { return (await sha256Hex(await res.clone().arrayBuffer())) === hash; } catch (e) { return false; }
}
async function taggedPut(cache, url, res, hash) {
  const body = await res.clone().arrayBuffer();
  const headers = new Headers(res.headers);
  headers.set(HASH_HEADER, hash);
  await cache.put(url, new Response(body, { status: res.status, statusText: res.statusText, headers }));
}
function fetchWithTimeout(url, ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  return fetch(new Request(url, { cache: 'reload', signal: ctrl.signal })).finally(() => clearTimeout(t));
}
async function fetchVerified(entry, tries) {
  // v10 delivery fix 3 (Fariss «ما وصلني لسه» 2026-12-29): install was
  // all-or-nothing with a flat 15s timeout and NO retry on hash/HTTP
  // failure. Right after a publish, GitHub Pages edges can serve the new
  // SW script beside a still-old precache file -> hash mismatch -> whole
  // install rolled back and the phone stayed on the old build until some
  // later check happened to retry. Now: timeout scales with file size
  // (slow Zain links), and hash/HTTP failures retry with a cache-busting
  // query (fresh edge copy) and real backoff. Only the failed file is
  // refetched; verified bytes are still the only bytes ever stored.
  /* .45 ROOT (Fariss «التحديث 39 للآن»): timeout assumed ~12KB/s and
     capped at 90s, but his Zain link runs ~2-3KB/s (his screenshots) —
     any large changed file aborted every attempt, the whole install
     rolled back, and the phone stayed on .39 through .42/.43/.44.
     Timeout now assumes ~2KB/s raw and caps at 10 minutes; background
     downloads are resumable per file and never block activation. */
  const timeout = Math.min(900000, Math.max(180000, Math.ceil((entry.s || 0) * 2))); /* .46: assume ~0.5KB/s worst case, cap 15min */
  let lastErr = null;
  for (let i = 0; i < (tries || FETCH_RETRIES); i++) {
    try {
      const url = abs(entry.u) + (i ? '?apex-retry=' + Date.now() + '-' + i : '');
      const res = await fetchWithTimeout(url, timeout);
      if (!res.ok) { const e = new Error('HTTP ' + res.status + ' for ' + entry.u); throw e; }
      if (res.headers.get('set-cookie')) { const e = new Error('refusing Set-Cookie response for ' + entry.u); e.noRetry = true; throw e; }
      const buf = await res.clone().arrayBuffer();
      if ((await sha256Hex(buf)) !== entry.h) { const e = new Error('hash mismatch for ' + entry.u); throw e; }
      ledgerAdd(entry.g === 'optional' || entry.g === 'anatomy' ? 'packs' : 'update', entry.s || buf.byteLength);
      return res;
    } catch (e) {
      lastErr = e;
      if (e && e.noRetry) break;
      if (i < (tries || FETCH_RETRIES) - 1) await new Promise((r) => setTimeout(r, 2000 * (i + 1) * (i + 1)));
    }
  }
  throw lastErr || new Error('fetch failed for ' + entry.u);
}
// Find a hash-verified copy in any existing apex cache (resume + reuse).
async function findReusable(entry) {
  const keys = await caches.keys();
  for (const k of keys) {
    if (!k.startsWith('apex-') && !k.startsWith('apex2-')) continue;
    const c = await caches.open(k);
    const hit = await c.match(abs(entry.u), { ignoreSearch: true });
    if (hit && (await responseMatches(hit, entry.h))) return hit;
  }
  return null;
}
/* .6 OFFLINE ROOT (Fariss «أوفلاين وقف» 2026-12-31): shell-only
   activation + 90s-deferred background download meant a fresh/updated
   install had only the 3 shell files cached; boot JS/CSS (20 of them
   even classified optional) were missing, activate deleted the old
   generations, and offline reload died. Any working copy from ANY
   cache generation now beats Response.error offline. */
async function findStaleDonor(entry) {
  const keys = await caches.keys();
  for (const k of keys) {
    if (!k.startsWith('apex-') && !k.startsWith('apex2-')) continue;
    const c = await caches.open(k);
    const hit = await c.match(abs(entry.u), { ignoreSearch: true });
    if (hit && hit.ok) return hit;
  }
  return null;
}
async function ensureEntry(entry, stats) {
  const cacheName = entry.g === 'anatomy' ? ANATOMY_CACHE : CACHES[entry.g];
  const cache = await caches.open(cacheName);
  const key = entry.g === 'anatomy' ? entry.u.split('/').pop() : abs(entry.u);
  const staged = await cache.match(key, { ignoreSearch: true });
  if (staged && (await responseMatches(staged, entry.h))) { stats.reused++; return; }
  if (entry.aliasOf) {
    const donor = await findReusable({ u: entry.aliasOf, h: entry.h });
    if (donor) { await taggedPut(cache, key, donor, entry.h); stats.reused++; return; }
  }
  const donor = await findReusable(entry);
  if (donor) { await taggedPut(cache, key, donor, entry.h); stats.reused++; return; }
  const res = await fetchVerified(entry);
  await taggedPut(cache, key, res, entry.h);
  stats.downloaded++; stats.bytes += entry.s;
}
// v5.271 anatomy guarantee helpers. A pack counts as present ONLY after
// its SHA-256 (PRECACHE h) verifies — tagged copies (x-apex-sha256 header,
// written by taggedPut after verification) check in O(1); untagged runtime
// copies get a full hash once and are then upgraded to tagged.
function anatomyReason(err) {
  const m = String((err && err.message) || err || '');
  const http = m.match(/HTTP (\d+)/);
  if (http) return 'http ' + http[1];
  if (/hash mismatch/i.test(m)) return 'بصمة';
  if (/set-cookie/i.test(m)) return 'رفض الخادم (Set-Cookie)';
  return 'شبكة';
}
async function writeStatus(patch) {
  const meta = await caches.open(CACHES.shell);
  let cur = {};
  try { const r = await meta.match(abs('./__apex_update_status__')); if (r) cur = await r.json(); } catch (e) {}
  const next = { version: SW_VERSION, ...cur, ...patch };
  await meta.put(abs('./__apex_update_status__'), new Response(JSON.stringify(next), { headers: { 'Content-Type': 'application/json' } }));
  return next;
}
async function anatomyStatus() {
  const entries = PRECACHE.filter((e) => e.g === 'anatomy');
  const cache = await caches.open(ANATOMY_CACHE);
  const missing = [];
  let present = 0;
  for (const e of entries) {
    const key = e.u.split('/').pop();
    const hit = await cache.match(key, { ignoreSearch: true });
    if (!hit) { missing.push({ u: e.u, reason: 'غير موجود' }); continue; }
    if (await responseMatches(hit, e.h)) {
      present++;
      if (!hit.headers.get(HASH_HEADER)) { try { await taggedPut(cache, key, hit, e.h); } catch (err) {} }
    } else missing.push({ u: e.u, reason: 'بصمة' });
  }
  return { total: entries.length, present, missing };
}
// v5.364 data fix: a pack that failed to download was retried on EVERY app
// open (page posts apex-cache-* each load), burning mobile data forever.
// Auto paths retry a failed entry at most once per 24h; the explicit
// user-tapped anatomy download (apex-anatomy-download) always forces.
const RETRY_GATE_MS = 86400000;
async function retryGate() {
  // v5.388: gate lives in the stable META_CACHE so a release can no
  // longer reset it. One-time migration: merge any gate left in an old
  // versioned shell cache (newest timestamp per entry wins).
  try { const c = await caches.open(META_CACHE);
    const r = await c.match(abs('./__apex_retry_gate__'));
    if (r) return await r.json(); } catch (e) {}
  const merged = {};
  try { for (const k of await caches.keys()) {
    if (!k.startsWith('apex-shell-') && !k.startsWith('apex2-shell-')) continue;
    const r = await (await caches.open(k)).match(abs('./__apex_retry_gate__'));
    if (!r) continue;
    const g = await r.json().catch(() => ({}));
    for (const key of Object.keys(g || {})) merged[key] = Math.max(merged[key] || 0, g[key] || 0);
  } } catch (e) {}
  if (Object.keys(merged).length) await retryGateSave(merged);
  return merged;
}
async function retryGateSave(g) {
  try { const c = await caches.open(META_CACHE);
    await c.put(abs('./__apex_retry_gate__'), new Response(JSON.stringify(g), { headers: { 'Content-Type': 'application/json' } })); } catch (e) {}
}
async function ensureGated(entry, stats, gate, force, verifyOnly) {
  const key = entry.u;
  // Present + verified copies never touch network and never hit the gate.
  const cacheName = entry.g === 'anatomy' ? ANATOMY_CACHE : CACHES[entry.g];
  const cache = await caches.open(cacheName);
  const ckey = entry.g === 'anatomy' ? entry.u.split('/').pop() : abs(entry.u);
  const hit = await cache.match(ckey, { ignoreSearch: true });
  if (hit && (await responseMatches(hit, entry.h))) { stats.reused++; return; }
  // v5.388 verify-only pass (cellular / saveData / 2g-3g / unknown
  // connection): presence was just checked locally at zero network
  // cost; a miss is recorded, NEVER downloaded automatically.
  if (verifyOnly) { const e = new Error('verify-only miss ' + entry.u); e.verifyOnly = true; throw e; }
  if (!force && gate[key] && Date.now() - gate[key] < RETRY_GATE_MS) {
    const e = new Error('retry-gated ' + entry.u); e.gated = true; throw e;
  }
  try { await ensureEntry(entry, stats); if (gate[key]) { delete gate[key]; await retryGateSave(gate); } }
  // v5.388: persist the gate after EACH failure, not only at the end
  // of the pass — a killed worker mid-pass used to lose every stamp
  // and retry the whole failing set on the next open.
  catch (err) { gate[key] = Date.now(); await retryGateSave(gate); throw err; }
}
// v5.388 in-flight locks: the page posts apex-cache-* on load AND on
// controllerchange, and the anatomy screen can ask again — without a
// lock, concurrent passes downloaded the same missing files twice.
// A second caller now receives the SAME promise.
let anatomyInFlight = null; // { force, promise }
function downloadAnatomyMissing(force, verifyOnly) {
  if (anatomyInFlight) {
    if (!force || anatomyInFlight.force) return anatomyInFlight.promise;
    // manual force while an auto pass runs: run forced right after it
    return anatomyInFlight.promise.catch(() => {}).then(() => downloadAnatomyMissing(true));
  }
  const promise = (async () => {
    const stats = { reused: 0, downloaded: 0, bytes: 0 };
    const failed = [];
    const gate = await retryGate();
    for (const e of PRECACHE.filter((x) => x.g === 'anatomy')) {
      try { await ensureGated(e, stats, gate, force, verifyOnly); } catch (err) { failed.push({ u: e.u, reason: anatomyReason(err) }); }
    }
    await retryGateSave(gate);
    const st = await anatomyStatus();
    await writeStatus({ anatomyMissing: st.missing, anatomyPresent: st.present, anatomyTotal: st.total });
    return { ...st, downloaded: stats.downloaded, reused: stats.reused, failed };
  })();
  anatomyInFlight = { force: !!force, promise };
  promise.then(() => { if (anatomyInFlight && anatomyInFlight.promise === promise) anatomyInFlight = null; },
               () => { if (anatomyInFlight && anatomyInFlight.promise === promise) anatomyInFlight = null; });
  return promise;
}
const isMovement = (e) => e.g === 'critical' && e.u.indexOf('./anatomy/hbd/') === 0;
let movementInFlight = null;
let installInProgress = false; /* .46: background downloads must never compete with an update install */
const deferBg = (fn) => new Promise((res) => setTimeout(() => fn().then(res, res), installInProgress ? 180000 : 90000)); /* .46: let update check/install settle first */
const deferBgMs = (fn, ms) => new Promise((res) => setTimeout(() => fn().then(res, res), installInProgress ? Math.max(ms, 180000) : ms));
/* .45: ALL critical (app + movement) downloads resumably in background.
   Activation requires only the shell, so no single slow/failed file on
   Zain can ever block an update again; the fetch handler repairs any
   missing critical file on demand and falls back to the old copy. */
function downloadMovementMissing(verifyOnly) {
  if (movementInFlight) return movementInFlight;
  movementInFlight = (async () => {
    const stats = { reused: 0, downloaded: 0, bytes: 0 };
    const failed = []; const gate = await retryGate();
    const entries = PRECACHE.filter((e) => e.g === 'critical').sort((a, b) => (isMovement(a) ? 1 : 0) - (isMovement(b) ? 1 : 0)); /* .6: app boot files before 25MB movement core */
    let i = 0;
    const lanes = Array.from({ length: 1 }, async () => { /* .46: one lane, never saturate Zain */
      while (i < entries.length) { const e = entries[i++];
        try { await ensureGated(e, stats, gate, false, verifyOnly); } catch (err) { failed.push(e.u); } }
    });
    await Promise.all(lanes);
    const movement = entries.filter(isMovement);
    const movementFailed = failed.filter((u) => u.indexOf('./anatomy/hbd/') === 0);
    await writeStatus({ criticalPresent: entries.length - failed.length, criticalTotal: entries.length, criticalMissing: failed, movementPresent: movement.length - movementFailed.length, movementTotal: movement.length, movementMissing: movementFailed }).catch(() => {});
    return { present: entries.length - failed.length, total: entries.length, failed, ...stats };
  })().finally(() => { movementInFlight = null; });
  return movementInFlight;
}
async function installAll() {
  installInProgress = true;
  try { return await installAllInner(); } finally { installInProgress = false; }
}
async function installAllInner() {
  const stats = { reused: 0, downloaded: 0, bytes: 0, optionalMissing: [], anatomyMissing: [], anatomyPresent: 0, anatomyTotal: 0 };
  /* .44 ROOT (Fariss «ما اتحدث»): activation required shell+ALL critical
     incl. 24.2MB movement core hash-verified first — on Zain that install
     never completed, so NO update ever activated on his phone. Activation
     now requires only shell+app critical (~5.4MB, mostly hash-reused);
     movement core downloads resumably in background into the stable
     critical cache and never blocks the update. */
  /* .45: shell ONLY (~0.14MB) gates activation. .44 still required
     5.41MB of app critical all-or-nothing; on Fariss's 2-3KB/s Zain
     link with a 90s/file cap that install never completed (.39 stuck
     through .42/.43/.44). Critical now backgrounds resumably. */
  const required = PRECACHE.filter((e) => e.g === 'shell');
  const optional = PRECACHE.filter((e) => e.g === 'optional');
  const anatomy = PRECACHE.filter((e) => e.g === 'anatomy');
  try {
    for (const e of required) await ensureEntry(e, stats); /* .46: ONE lane — 6 parallel lanes split a 2-3KB/s link and every file timed out */
  } catch (err) {
    // Roll back the partial new version; the running version is untouched.
    // v5.388: only the versioned shell+critical are rolled back — the
    // stable optional/meta caches belong to every version and must
    // survive a failed install.
    /* .42 offline root (Fariss: movements need net): rolling back the
       critical cache deleted every hash-verified HBD file already
       downloaded, so on Zain one failure restarted the ~23MB core
       download from zero and offline never completed. Keep critical:
       entries are hash-verified and reused by the next install, so
       the download resumes instead of restarting. Shell still rolls
       back so a partial shell never activates. */
    /* .46 ROOT (Fariss «ما ظبط» .45 never landed): deleting the new shell cache on failure threw away every hash-verified file, so each retry restarted from zero on Zain and never finished. KEEP it: entries are hash-verified and ensureEntry reuses them, so install RESUMES. A partial shell never activates (install throws). */
    throw err;
  }
  /* .7 ROOT (Fariss «الواجهات كلهن وقفن والتحديث وقف» + «module not
     found agent.js» everywhere): .6 downloaded the whole 79-file /
     6.4MB boot set sequentially BEFORE skipWaiting, each file with a
     >=180s timeout — on Zain the install parked for hours, the update
     never activated, and its downloads starved every interface module
     repair, so mixed-generation cache (old core without agent + new
     ai without agent) killed every section. Activation is shell-only
     again (.45/.46 proven); the boot set fills resumably in the
     background AFTER activation, and stale donors keep offline boot. */
  stats.bootMissing = [];
  stats.optionalMigrated = await migrateOptionalToStable().catch(() => 0);
  // v5.364 data fix (Fariss): install downloads ONLY shell+critical
  // (~4.1MB). Optional (~7.1MB) + anatomy (~15.7MB) are deferred to the
  // page's apex-cache-optional / apex-cache-anatomy messages, which the
  // page already sends on load/controllerchange UNLESS saveData/2g.
  // Previously install pulled all ~27MB even on a frugal connection, and
  // every update re-walked the whole set. Hash-reuse still applies when
  // the deferred pass runs, so updates download only changed files and
  // the anatomy cache survives untouched.
  stats.deferredMovement = PRECACHE.filter(isMovement).length;
  stats.deferredOptional = optional.length;
  stats.deferredAnatomy = anatomy.length;
  const ast = await anatomyStatus();
  stats.anatomyMissing = ast.missing;
  stats.anatomyTotal = ast.total;
  stats.anatomyPresent = ast.present;
  const meta = await caches.open(CACHES.shell);
  await meta.put(abs('./__apex_update_status__'), new Response(JSON.stringify({ version: SW_VERSION, ...stats }), { headers: { 'Content-Type': 'application/json' } }));
  /* .46: do NOT start background critical download during install — it saturated Zain and starved the update. Page re-requests after controllerchange; message handler defers it. */
  return stats;
}
async function verifyRequired() {
  for (const e of PRECACHE) {
    if (e.g !== 'shell') continue; /* .45: complete = shell activated; critical completeness reported separately */
    const c = await caches.open(CACHES[e.g]);
    const hit = await c.match(abs(e.u), { ignoreSearch: true });
    if (!hit || !(await responseMatches(hit, e.h))) return false;
  }
  return true;
}
async function cacheAnatomyCore() {
  // v5.271: same best-effort repair as install, but misses are recorded
  // (name + reason) in __apex_update_status__ instead of swallowed.
  return downloadAnatomyMissing();
}
let optionalInFlight = null;
function cacheOptionalMisses(verifyOnly) {
  if (optionalInFlight) return optionalInFlight; // v5.388 in-flight lock
  optionalInFlight = (async () => {
    const stats = { reused: 0, downloaded: 0, bytes: 0, optionalMissing: [] };
    const gate = await retryGate();
    for (const e of PRECACHE.filter((x) => x.g === 'optional')) {
      try { await ensureGated(e, stats, gate, false, verifyOnly); } catch (err) { stats.optionalMissing.push(e.u); }
    }
    await retryGateSave(gate);
    return stats;
  })().finally(() => { optionalInFlight = null; });
  return optionalInFlight;
}
// v5.388 one-time local migration: copy hash-verified optional entries
// from any old versioned optional cache into the stable cache. Pure
// Cache Storage copy — zero network — so the FIRST v5.388 update also
// downloads no optional bytes, before activate deletes the old caches.
async function migrateOptionalToStable() {
  const stable = await caches.open(CACHES.optional);
  let copied = 0;
  for (const e of PRECACHE.filter((x) => x.g === 'optional')) {
    const hit = await stable.match(abs(e.u), { ignoreSearch: true });
    if (hit && (await responseMatches(hit, e.h))) continue;
    const donor = await findReusable(e);
    if (donor) { await taggedPut(stable, abs(e.u), donor, e.h); copied++; }
  }
  return copied;
}
// v5.256 handshake: a banner-capable page replies 'apex-update-hold'
// to keep this worker waiting for Fariss's tap. No hold within the
// grace window -> self-activate (migration path for old pages).
let holdResolve = null;
function waitForHold(ms) {
  return new Promise((res) => {
    holdResolve = res;
    setTimeout(() => { if (holdResolve) { holdResolve = null; res(false); } }, ms);
  });
}
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    try { await installAll(); } catch (err) { try { const c = await caches.open(META_CACHE); await c.put(abs('./__apex_install_error__'), new Response(JSON.stringify({ version: SW_VERSION, at: Date.now(), error: String((err && err.message) || err) }), { headers: { 'Content-Type': 'application/json' } })); } catch (e2) {} throw err; }
    // v10 delivery fix 3 (Fariss «ما وصلني لسه» 2026-12-29): activate
    // IMMEDIATELY. The old banner-hold handshake parked the new worker in
    // `waiting` for a tap, and its 90s self-activate setTimeout ran
    // outside waitUntil — the browser could kill the worker before it
    // fired, leaving the phone on the old build indefinitely. Fariss
    // ordered updates to arrive; data/anatomy caches are untouched by
    // activation, and the page reloads once on controllerchange (never
    // mid-exam/recording: the page defers that reload itself).
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of clients) { try { c.postMessage({ type: 'apex-update-ready', version: SW_VERSION }); } catch (err) {} }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const complete = await verifyRequired();
    {
      // v10 old-browser conflict root fix: old cache generations are
      // deleted on EVERY activation, complete or not. Keeping them when
      // verifyRequired() failed let old and current builds coexist and
      // serve mixed files. Anatomy/share/meta/living/user data survive.
      const keep = new Set([...Object.values(CACHES), META_CACHE, ANATOMY_CACHE, SHARE_CACHE, BERGAMOT_CACHE, OCR_CACHE, ...LIVING_KEEP]);
      const keys = await caches.keys();
      /* .6: keep ONE previous shell generation as offline donor until
         this build's boot set is proven cached; deleting every old
         generation at activation left nothing to fall back to. */
      const prevShells = keys.filter((k) => k.indexOf('apex2-shell-v') === 0 && k !== CACHES.shell).sort();
      if (prevShells.length) keep.add(prevShells[prevShells.length - 1]);
      await Promise.all(keys
        .filter((k) => (k.indexOf('apex-') === 0 || k.indexOf('apex2-') === 0) && !keep.has(k) && k.indexOf('apex-bergamot-') !== 0 && k.indexOf('apex-ocr-') !== 0)
        .map((k) => caches.delete(k)));
      // v5.399: the two games + legacy apex-mindmap.js were removed; their files live in the
      // STABLE optional cache, which activate otherwise keeps forever.
      // Prune exactly the removed paths (apex-battle.js + apex-mindmap.js + game/*);
      // anatomy and every other cache are untouched.
      try {
        // v10 old-browser conflict: the stable optional cache kept every
        // file forever, so removed/renamed modules from old builds kept
        // serving under the current shell. Prune it to exactly the
        // current manifest's optional entries on activation.
        const opt = await caches.open(CACHES.optional);
        const optKeys = await opt.keys();
        const optKeep = new Set(PRECACHE.filter((e) => e.g === 'optional').map((e) => abs(e.u)));
        await Promise.all(optKeys
          .filter((r) => !optKeep.has(r.url.split('?')[0]))
          .map((r) => opt.delete(r)));
      } catch (err) {}
      try {
        const crit = await caches.open(CACHES.critical);
        const critKeys = await crit.keys();
        const critKeep = new Set(PRECACHE.filter((e) => e.g === 'critical').map((e) => abs(e.u)));
        await Promise.all(critKeys.filter((r) => !critKeep.has(r.url.split('?')[0])).map((r) => crit.delete(r)));
      } catch (err) {}
    }
    await self.clients.claim();
    const clients = await self.clients.matchAll({ type: 'window' });
    for (const c of clients) c.postMessage({ type: 'apex-sw-activated', version: SW_VERSION, complete });
  })());
});
self.addEventListener('message', (e) => {
  const t = e.data && e.data.type;
  if (t === 'apex-skip-waiting') e.waitUntil(self.skipWaiting());
  if (t === 'apex-update-hold' && holdResolve) { const r = holdResolve; holdResolve = null; r(true); }
  if (t === 'apex-cache-optional') {
    const p = deferBg(() => cacheOptionalMisses(!!(e.data && e.data.verifyOnly)));
    if (e.ports && e.ports[0]) e.waitUntil(p.then((s) => e.ports[0].postMessage(s)).catch((err) => e.ports[0].postMessage({ error: String((err && err.message) || err) })));
    else e.waitUntil(p);
  }
  if (t === 'apex-cache-critical') e.waitUntil(deferBgMs(() => downloadMovementMissing(!!(e.data && e.data.verifyOnly)), 30000)); /* .7: UI/module repairs first; boot fill 30s later, single lane */
  if (t === 'apex-cache-movement') e.waitUntil(deferBg(() => downloadMovementMissing(!!(e.data && e.data.verifyOnly))));
  if (t === 'apex-cache-anatomy') e.waitUntil(deferBg(() => downloadAnatomyMissing(false, !!(e.data && e.data.verifyOnly))));
  if (t === 'apex-data-ledger' && e.ports && e.ports[0]) {
    e.waitUntil(ledgerRead().then((l) => e.ports[0].postMessage(l)).catch(() => e.ports[0].postMessage({ days: {} })));
  }
  if (t === 'apex-data-ledger-reset') {
    e.waitUntil((async () => {
      try { const c = await caches.open(META_CACHE); await c.delete(abs('./__apex_data_ledger__')); } catch (err) {}
      if (e.ports && e.ports[0]) e.ports[0].postMessage({ ok: true });
    })());
  }
  if (t === 'apex-anatomy-status' && e.ports && e.ports[0]) {
    e.waitUntil(anatomyStatus().then((s) => e.ports[0].postMessage(s)).catch(() => e.ports[0].postMessage({ total: 40, present: 0, missing: [], error: true })));
  }
  if (t === 'apex-anatomy-download' && e.ports && e.ports[0]) {
    e.waitUntil(downloadAnatomyMissing(true).then((s) => e.ports[0].postMessage(s)).catch((err) => e.ports[0].postMessage({ error: String((err && err.message) || err) })));
  }
  if (t === 'apex-get-status' && e.ports && e.ports[0]) {
    e.waitUntil((async () => {
      const c = await caches.open(CACHES.shell);
      const r = await c.match(abs('./__apex_update_status__'));
      const st = r ? await r.json() : { version: SW_VERSION };
      st.version = SW_VERSION;
      st.complete = await verifyRequired().catch(() => false);
      try {
        const mc = await caches.open(META_CACHE);
        const er = await mc.match(abs('./__apex_install_error__'));
        if (er) st.installError = await er.json();
      } catch (err) {}
      e.ports[0].postMessage(st);
    })());
  }
});
const SECRET_PARAM = /[?&](token|key|secret|auth|password|api[_-]?key)=/i;
function cacheable(res) { return res && res.ok && !res.headers.get('set-cookie'); }
self.addEventListener('fetch', (e) => {
  const r = e.request; const u = new URL(r.url);
  // v5.334 Web Share Target: Android POSTs shared files/text here. Park them
  // in Cache Storage (nothing leaves the device / no server), then redirect
  // into APEX where apex-share-target.js imports them into the library.
  if (r.method === 'POST' && u.origin === location.origin && /\/share-target$/.test(u.pathname)) {
    e.respondWith((async () => {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      try {
        const form = await r.formData();
        const files = form.getAll('files').filter((f) => f && typeof f === 'object' && 'arrayBuffer' in f);
        const meta = {
          id, at: Date.now(),
          title: String(form.get('title') || ''), text: String(form.get('text') || ''), url: String(form.get('url') || ''),
          files: files.map((f) => ({ name: f.name || 'shared-file', type: f.type || '', size: f.size || 0, done: false })),
          textDone: false,
        };
        const cache = await caches.open(SHARE_CACHE);
        for (let i = 0; i < files.length; i++) {
          await cache.put(abs('./__apex_share__/file-' + id + '-' + i),
            new Response(files[i], { headers: { 'Content-Type': files[i].type || 'application/octet-stream' } }));
        }
        await cache.put(abs('./__apex_share__/meta-' + id),
          new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
        return Response.redirect(abs('./index.html?shared=' + id + '#/library'), 303);
      } catch (err) {
        return Response.redirect(abs('./index.html?shared=error#/library'), 303);
      }
    })());
    return;
  }
  if (r.method !== 'GET' || u.origin !== location.origin) return; // never touch AI APIs / writes
  if (u.search.indexOf('probe=') !== -1) return; // connectivity probe must hit network
  if (SECRET_PARAM.test(u.search)) return; // never cache secret-bearing URLs
  if (r.headers.get('range')) return; // media streaming stays direct
  if (u.pathname.indexOf('/media/') !== -1) return; // Zolai media: stream, never cache
  if (u.pathname.indexOf('/anatomy/') !== -1 && u.pathname.indexOf('/anatomy/ppt-assets/') === -1) {
    e.respondWith((async () => {
      const cache = await caches.open(ANATOMY_CACHE);
      const bare = u.pathname.split('/').pop();
      const hit = await cache.match(bare);
      // v10 Fariss «لازم كل تحديث يصلني» + scientific names never arrived:
      // this branch served anatomy JSON cache-first by bare name forever,
      // ignoring ?v=<build> and the precache hash — old names.json /
      // muscle-movements.json survived every update. Precached JSON is
      // now hash-verified against THIS build's manifest; a mismatch is
      // repaired from network (verified) in the same request, so one
      // update delivers the new file. GLB packs use the cheap hash tag.
      const aEntry = byPath.get(u.pathname);
      // .37: precached HBD core assets live in the critical cache (abs key),
      // but this branch only searched ANATOMY_CACHE by bare name — the
      // precache was unreachable and the core re-downloaded on cold open
      // (Fariss: movement needs a minute). Check the entry's own group cache.
      if (!hit && aEntry && aEntry.g !== 'anatomy') {
        const pc = await caches.open(CACHES[aEntry.g] || CACHES.optional);
        const phit = await pc.match(abs(aEntry.u), { ignoreSearch: true });
        if (phit && (await responseMatches(phit.clone(), aEntry.h))) return phit;
      }
      if (hit && aEntry) {
        const tag = hit.headers.get(HASH_HEADER);
        const fresh = tag ? tag === aEntry.h
          : (/\.(json|js|html|css)$/.test(u.pathname) ? await responseMatches(hit.clone(), aEntry.h) : true);
        if (fresh) return hit;
        try {
          const res = await fetchVerified(aEntry);
          e.waitUntil(taggedPut(cache, bare, res.clone(), aEntry.h).catch(() => {}));
          return res;
        } catch (err) { return hit; } // offline: old copy beats none
      }
      if (hit) return hit;
      try {
        const res = await fetch(r);
        if (cacheable(res)) {
          // v5.271: runtime-cached packs are hash-verified and tagged when
          // they match the manifest, so x/40 counting stays exact and fast.
          const pEntry = byPath.get(u.pathname);
          if (pEntry && pEntry.g === 'anatomy') {
            e.waitUntil((async () => {
              try {
                const buf = await res.clone().arrayBuffer();
                if ((await sha256Hex(buf)) === pEntry.h) await taggedPut(cache, bare, new Response(buf), pEntry.h);
                else await cache.put(bare, res.clone());
              } catch (err) {}
            })());
          } else e.waitUntil(cache.put(bare, res.clone()).catch(() => {}));
        }
        return res;
      } catch (err) { return Response.error(); }
    })());
    return;
  }
  if (u.pathname.indexOf('/living-trial/') !== -1) {
    e.respondWith((async () => {
      // v5.270 ROOT FIX: precached vendor files live in apex-critical-v<version>;
      // this branch used to search only LIVING_CACHE, so the guaranteed offline
      // copies were unreachable and summon failed offline (GLTFLoader, Fariss phone).
      const pEntry = byPath.get(u.pathname);
      if (pEntry && r.mode !== 'navigate') {
        const pc = await caches.open(CACHES[pEntry.g] || CACHES.optional);
        const phit = await pc.match(abs(pEntry.u), { ignoreSearch: true });
        if (phit && (await responseMatches(phit, pEntry.h))) return phit;
        // v10 old-browser conflict: never serve an unverified copy from
        // ANY cache (old generations included) — hash-verified precache
        // or verified network only.
        try {
          const res = await fetchVerified(pEntry);
          e.waitUntil(taggedPut(pc, abs(pEntry.u), res.clone(), pEntry.h).catch(() => {}));
          return res;
        } catch (err) { return phit || Response.error(); }
      }
      // v10 old-browser conflict: non-precached living assets come from
      // LIVING_CACHE only, never from an arbitrary old cache generation.
      const c = await caches.open(LIVING_CACHE);
      const key = r.mode === 'navigate' ? abs('living-trial/index.html') : r;
      if (r.mode === 'navigate') { // v6.10.1 (order #23/#26): living shell network-first so fixes reach the phone; cache is the offline fallback
        try { const res = await Promise.race([fetch(r, { cache: 'no-cache' }), new Promise((_, rej) => setTimeout(rej, 2500))]);
          if (res && res.ok) { if (cacheable(res)) e.waitUntil(c.put(key, res.clone()).catch(() => {})); return res; }
          const hit0 = await c.match(key, { ignoreSearch: true }); if (hit0) return hit0; return res;
        } catch (err) { return (await c.match(key, { ignoreSearch: true })) || Response.error(); }
      }
      const hit = await c.match(key, { ignoreSearch: true }); if (hit) return hit;
      try { const res = await fetch(r); if (cacheable(res)) e.waitUntil(c.put(key, res.clone()).catch(() => {})); return res; }
      catch (err) { return Response.error(); } // v5.269: never serve HTML for a JS module request
    })());
    return;
  }
  /* .2: Sameh audio deleted 2026-12-31 — an old cached index still
     requests its script; answer an empty module instantly so boot is
     never blocked by the deleted file (404 + retries). */
  if (/\/apex-sameh-audio\.js$/.test(u.pathname)) {
    e.respondWith(new Response('/* Sameh audio removed by owner order */', { headers: { 'Content-Type': 'text/javascript' } }));
    return;
  }
  const entry = byPath.get(u.pathname);
  e.respondWith((async () => {
    // v5.301: a navigate to a precached standalone page (mind-studio.html
    // in its iframe / full-screen tab) must serve THAT page, not the APEX
    // shell — Fariss saw the APEX home duplicated inside Mind Studio.
    if (r.mode === 'navigate' && entry && entry.u.endsWith('.html') && entry.u !== './index.html') {
      const cache = await caches.open(CACHES[entry.g] || CACHES.optional);
      const hit = await cache.match(abs(entry.u), { ignoreSearch: true });
      if (hit && (await responseMatches(hit, entry.h))) return hit;
      if (hit) { e.waitUntil(fetchVerified(entry, 1).then((res) => taggedPut(cache, abs(entry.u), res, entry.h)).catch(() => {})); return hit; }
      try {
        const res = await fetchVerified(entry, 1);
        e.waitUntil(taggedPut(cache, abs(entry.u), res.clone(), entry.h).catch(() => {}));
        return res;
      } catch (err) { return Response.error(); }
    }
    if (r.mode === 'navigate') {
      const shell = await caches.open(CACHES.shell);
      const hit = await shell.match(abs('./index.html'));
      // v10 delivery root fix (Fariss updated, no change 2026-12-29):
      // cache-first navigation + throttled old-page SW check trapped the
      // installed app on the old shell. Network-first with a short race:
      // fresh shell when online, cached shell instantly when slow/offline.
      // v10 delivery fix 3: keep the network fetch alive in the
      // background even when the 1.8s race loses on a slow link, and
      // store the fresh shell so the NEXT open boots the new index
      // (its inline head script then forces the SW check/skip-waiting)
      // instead of losing the same race forever.
      const netShell = fetch(r, { cache: 'no-cache' }).then(async (res) => {
        if (res && res.ok && cacheable(res)) {
          try {
            const t = await res.clone().text();
            const m = t.match(/name="apex-build" content="([0-9.]+)"/);
            // v10 old-browser conflict root fix (Fariss 2026-12-29): a
            // network shell from ANOTHER build must never run on top of
            // this worker's caches — fresh index + old modules was the
            // old/current conflict on his device. Same-build shell is
            // cached+served; a different build means a newer worker is
            // installing, so keep serving this build's consistent shell
            // until controllerchange reloads into the new one.
            if (m && m[1] === SW_VERSION) { await shell.put(abs('./index.html'), new Response(t, { headers: res.headers })); return res; }
            if (hit) return hit;
            return res; // first install: no cached shell to stay consistent with
          } catch (err) {}
        }
        return res;
      });
      e.waitUntil(netShell.catch(() => {}));
      try {
        const res = await Promise.race([
          netShell,
          new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), hit ? 600 : 8000)) /* .2 Fariss fast open online+offline: cached shell after 600ms, fresh shell still cached in background for next open */,
        ]);
        if (res && res.ok) return res;
        if (hit) return hit;
        return res;
      } catch (err) {
        if (hit) return hit;
        const donor = await findReusable({ u: './index.html', h: (PRECACHE.find((x) => x.u === './index.html') || {}).h || '' })
          || await findStaleDonor({ u: './index.html' }).catch(() => null);
        if (donor) return donor;
        return Response.error();
      }
    }
    if (entry) {
      const cache = await caches.open(CACHES[entry.g] || CACHES.optional);
      const hit = await cache.match(abs(entry.u), { ignoreSearch: true });
      if (hit && (await responseMatches(hit, entry.h))) return hit;
      /* .2 BOOT ROOT FIX (Fariss 2026-12-31 «ما بفتح من البداية، شاشة
         الأيقونة بس»): a hash-mismatched cached copy used to BLOCK the
         request on fetchVerified — 6 retries, timeouts scaled to
         0.5KB/s, sequential boot scripts on Zain = splash forever.
         Any working copy now serves IMMEDIATELY and the verified repair
         runs in the background; boot never waits on the network when a
         copy exists. No copy at all: hash-verified donor from any old
         cache first, then ONE network attempt (no retry storm). */
      if (hit) {
        e.waitUntil(fetchVerified(entry, 1).then((res) => taggedPut(cache, abs(entry.u), res, entry.h)).catch(() => {}));
        return hit;
      }
      const donor = await findReusable(entry).catch(() => null);
      if (donor) { e.waitUntil(taggedPut(cache, abs(entry.u), donor.clone(), entry.h).catch(() => {})); return donor; }
      /* .13 BOOT-STUCK ROOT (Fariss 2027-01-01 splash + broken icon):
         a working copy in ANOTHER cache generation was only consulted
         AFTER fetchVerified failed — its timeout is min 180s, max 15min
         at 0.5KB/s, so one boot script missing from its own cache (group
         reclassified / storage eviction) parked the splash for minutes
         on Zain while a usable copy sat on the device. Stale donor now
         serves IMMEDIATELY, verified repair in background, exactly like
         the own-cache hit above. Network is only for no-copy-at-all. */
      const stale = await findStaleDonor(entry).catch(() => null);
      if (stale) {
        e.waitUntil(fetchVerified(entry, 1).then((res) => taggedPut(cache, abs(entry.u), res, entry.h)).catch(() => {}));
        return stale;
      }
      try {
        const res = await fetchVerified(entry, 1);
        e.waitUntil(taggedPut(cache, abs(entry.u), res.clone(), entry.h).catch(() => {}));
        return res;
      } catch (err) {
        return Response.error();
      }
    }
    // Unversioned static assets: cache-first + background revalidation.
    if (/\.(png|svg|ico|json|css|woff2?|webp|jpe?g|gif)$/.test(u.pathname)) { /* .13: splash webp was excluded -> network-first unversioned path */
      const cache = await caches.open(CACHES.optional);
      const hit = await cache.match(r, { ignoreSearch: true });
      if (hit) {
        // v5.416 data: revalidate at most once/day per asset (was: a
        // no-cache background fetch on EVERY hit — icons/logo in the UI
        // re-downloaded on every screen). Precached assets update by hash.
        const d = Date.parse(hit.headers.get('date') || '');
        if (!d || Date.now() - d > 86400000) e.waitUntil(fetch(r, { cache: 'no-cache' }).then((res) => { if (cacheable(res)) return cache.put(r, res); }).catch(() => {}));
        return hit;
      }
      try { const res = await fetch(r); if (cacheable(res)) e.waitUntil(cache.put(r, res.clone()).catch(() => {})); return res; }
      catch (err) { return Response.error(); }
    }
    // Unversioned JS: network-first with 1.2s race to cache (v5.205 boot fix).
    const cache = await caches.open(CACHES.optional);
    const hit = await cache.match(r, { ignoreSearch: true });
    const net = fetch(r).then((res) => { if (cacheable(res)) e.waitUntil(cache.put(r, res.clone()).catch(() => {})); return res; });
    if (!hit) { try { return await net; } catch (err) { return Response.error(); } }
    try { return await Promise.race([net, new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 1200))]); }
    catch (err) { e.waitUntil(net.catch(() => {})); return hit; }
  })());
});

/* v5.355 Fariss: Web Push — relay sends a content-free wake push when
   Muse replies; no message text ever travels in the push. */
self.addEventListener('push', (e) => {
  let title = 'APEX 27', body = 'وصل رد جديد من مساعدك داخل APEX';
  try { const d = e.data && e.data.json(); if (d && d.title) title = d.title; if (d && d.body) body = d.body; } catch (err) { /* empty payload: generic text above */ }
  e.waitUntil(self.registration.showNotification(title, {
    body, icon: 'icon-192.png', badge: 'icon-192.png', dir: 'rtl', lang: 'ar',
    tag: 'apex27-muse-reply', renotify: true, data: { url: './' }
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return clients.openWindow(url);
  }));
});
self.addEventListener('pushsubscriptionchange', (e) => {
  /* Browser rotated the subscription: tell open pages to re-subscribe. */
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { try { c.postMessage({ type: 'apex-push-resubscribe' }); } catch (err) {} }
  }));
});
