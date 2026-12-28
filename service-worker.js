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
const SW_VERSION = '10'; // v10 Fariss pen+eraser (clear Arabic buttons, finger/mouse/stylus, colors/widths, undo/clear-all, local save per file+page/time, stop returns player control, zero network) + laptop keyboard shortcuts every screen (Alt+letter nav, / search, ? categorized help + sidebar button, library Ctrl+A/Delete/Esc/Alt+M, exams 1-4/arrows/F, anatomy R/F, audio Space/arrows; pauses while typing, no browser-shortcut hijack) + // v5.418 Fariss multi-select library (long-press + clear select button, counter, select-all/cancel, bulk delete confirm+undo/move/copy/share/download/favorite/generate, icon+Arabic text) + benefit-filtered clarity bundle every area: home label fixed, add-file at library root, subject naming unified, Arabic file-kind names, more-button context, dead soon-cards hidden, remove attached source in generation, anatomy Arabic filter/quality, voice buttons labeled, clear Gemini key in settings (trial, DEVICE UNVERIFIED) + // v5.417 Fariss direct share + wasted-space root fix (content fills its container, no viewport-minus-guess; second pane main bar visible; divider follows finger RTL; regression gate MAX_GAP_PX=8): Web Share Target upgraded — shared files land in library folder «المشاركات الواردة», SHA-256 dedupe (no repeats), confirmation with file name+place, zero relay/upload (trial, DEVICE UNVERIFIED) + // v5.416 Fariss players lag: lite mode weak phones (no video filter/backdrop/motion, PDF canvas budget, fewer PPT slides ahead, throttled saves) + autosave badge silent + relay navigator.onLine false-positive fix (trial, DEVICE UNVERIFIED) + // v5.415 Claude P1 manual merge (key rotation 429, calendar reminder, no reload in exam/recording, Tesseract SRI, CSP relay-only) + anatomy regions panel fix (trial, DEVICE UNVERIFIED) + // v5.414 merged teams: anatomy regions (6, Upper Limb 322) + tap-dimming fix + relay orphan-claim recovery + split/players rewrite + PPT source-image/templates + motivator/reminders/knowledge-map (trial, DEVICE UNVERIFIED) + // v5.413 Fariss Muse link code disappeared after first show; pending token on-device until done, re-show on open + settings show/regenerate (trial, DEVICE UNVERIFIED) + // v5.412 Fariss: PPT Studio deck generated but PPTX build failed 'verb is not defined' — preview() fileKey used run()-local verb instead of its verbatim param; fixed, save/download/retry reuse generated slides (trial, DEVICE UNVERIFIED) + // v5.411 Fariss: home crashed 'getLang is not defined' — router split-button (v5.410) used getLang/toast without importing them; imports added + split-button fault can no longer kill a section; pdf-viewer getLang import too (trial, DEVICE UNVERIFIED) + // v5.410 Fariss: 8 new paired themes x light/dark over 11 (27 total) + split button in every section; anatomy apex-vt pins/point notes+labels at any point + fixed surface anchor + draggable name/pin chips; Gemini PPT save/download fixed without studio + re-save without regeneration; includes v5.409 Muse link code shows + developer WhatsApp wa.me/249967238949 external; Claude->Muse in link UI (trial, DEVICE UNVERIFIED) + // v5.409 Fariss: Muse link code shows (register/redeem snapshot base/token, no global cfg mutation before success, null.base race killed, token box visible once) + developer WhatsApp opens wa.me/249967238949 externally (interceptor exempt, no blank internal viewer); anatomy untouched (trial, DEVICE UNVERIFIED) + // v5.408 Fariss full audit: confirmDialog confirm button restored (30 flows), Gemini source text actually attached (fileName extension, MIME/ZIP sniff, notesSlides, numeric slide order, real-text gate, board slide images inline, no topic fallback), folder tiles horizontal small cover, meta 1-line clamp, duplicate add-files removed, modal dead space cut (trial, DEVICE UNVERIFIED) + // v5.407 Fariss: Gemini destinations fixed (cards->flashcards decks, exams->question bank, audio from file text with TTS model fallback, mindmap JSON mode, PPT tile/button visible for Gemini, source content attached); anatomy untouched (trial, DEVICE UNVERIFIED) + // v5.405 Fariss: interface themes (old APEX light/dark restored + 9 calm slide themes, saved, harmonious font); duplicate file-AI paths unified into tile output switcher (explain kept); image/video/complete PPT Muse-only (hidden from Gemini in paintKinds/CAP/legacy/aiSlides); Zolai poll flushes outbox + 401/403 shown with relink + etag reset on link/unlink; chat settings overlay under header closing on typing; dead zb-fab remnants removed, #amr-fab fixed (small draggable Zolai pill stays); includes v5.404 WhatsApp developer contact 0967238949 (trial, DEVICE UNVERIFIED) + // v5.404 Fariss: developer contact = WhatsApp 0967238949 only, wa.me button opens chat directly; old contact info removed (trial, DEVICE UNVERIFIED) + // v5.403 Fariss full parallel audit: wasted space cut, reader/player file-only, APEX RUN fully removed, anatomy tap no screen dimming (offscreen ID pick), Gemini-first design + PPT save/download live status + retry without regeneration; anatomy untouched (trial, DEVICE UNVERIFIED) + // v5.402 Fariss «امسح ابيكس رن»: APEX RUN removed entirely (apex-run.js + build-run.js deleted, loader/buttons/injector/account card removed, old files pruned from stable optional cache on activate); reader/player screen is file-only (no details/study-progress/linked-tasks cards, no translation panel under video); includes v5.401 design meeting; anatomy untouched (trial, DEVICE UNVERIFIED) + // v5.401 Fariss design meeting: calm navy #172B3A/ivory #F7F6F2/muted gold #B69A68 (no loud colors), horizontal file cards, generation starts Muse-or-Gemini then model/task/design/description/review, PPT Studio four-group workspace, Gemini PPT six-stage delivery with retry without regeneration; zero feature loss, anatomy untouched (trial, DEVICE UNVERIFIED) + // v5.400 Fariss mature unified redesign (apex-v5400.css last layer: navy/teal academic identity, home/library/generate/chat/review/settings/bottom bar, library file cards wide horizontal + name max-2-line clean clamp; no DOM/button/feature removed; games+made maps stay deleted) (trial, DEVICE UNVERIFIED) + // v5.399 Fariss «امسح الخرائط المعمولات كلهن» + «امسح اللعبتين»: all made/generated mind maps deleted on device (studio+legacy DBs, library map JSON+blobs, jobs/refs, no seed maps, legacy apex-mindmap.js removed); empty Mind Studio kept; APEX BATTLE + MCQ 3D (game/) removed entirely (buttons, loaders, apex-battle.js, game/, 17 precache entries); old game files pruned from stable optional cache on activate; APEX RUN + anatomy untouched (trial, DEVICE UNVERIFIED) +  // v5.398 APEX MCQ 3D game integrated in-app (game/ overlay iframe beside BATTLE, lazy on first tap, 8 GLB models + vendor as OPTIONAL precache: Wi-Fi-only auto-download, verify-only on cellular/unknown, runtime hash-verified cache while playing; anatomy packs untouched) (trial, DEVICE UNVERIFIED) + v5.397 Fariss: APEX BATTLE huge professional MCQ game (pseudo-3D arena, monsters/bosses, questions from his banks + built-in medical bank, correct=attack wrong=damage+explanation, energy/coins/upgrades/levels/25-stage map/day streak, local save, lazy-loaded, offline) (trial, DEVICE UNVERIFIED) + // v5.396 Fariss: Gemini PPT download/save failure classified in Arabic (build vs save vs storage vs studio) with working retry reusing generated slides, no regeneration/key spend; double-tap guard cleared on error; async download needs fresh tap, never claims downloaded (trial, DEVICE UNVERIFIED) + v5.395 Fariss: file download failure shows clear Arabic reason + retry button on the file card instead of vague red notice/stuck downloading (trial, DEVICE UNVERIFIED) + v5.394 Fariss: Gemini PPT auto-saves to library (dated name, source folder, retry-save without regenerating) (trial, DEVICE UNVERIFIED) + // v5.393 Fariss: player top file-tabs bar removed (small open-files button instead), bottom video/translator controls never clipped (flex stage + bounded vt panel + safe-area) (trial, DEVICE UNVERIFIED) + v5.392 Fariss cancelled the Huawei/Chrome70 condition: modern files restored (compat layer removed), v5.388-v5.391 features kept — data cap/quiet, friend sharing, library folders, PPT source folder (trial, DEVICE UNVERIFIED) + v5.389 FRIEND SHARING (trial, DEVICE UNVERIFIED): friend account on host quota, same limits, isolation, counter, instant revoke + chrome70 gate fixes (matchAll/fromEntries polyfills, mind-parity ??) + v5.388 DATA CAP merged over Huawei Y6 compat v5.387 (trial, DEVICE UNVERIFIED): stable optional cache + local migration (update with unchanged optional = 0 optional download), in-flight locks, retry gate + data ledger in stable meta cache, verify-only passes on cellular/unknown, no automatic full-history relay fetch (client) + // v5.386 PPT restructure: ONE Muse PPT path (✨ + Studio same [APEX-GENERATE kind=ppt] marker/idea/saved design+device+idea), 10/10 board montage apex-board-reference.jpg as second reference attachment (once, then fingerprint-only reference_* fields + 409 resend-full-once), honest PPTX acceptance inspection (boards/composite/unknown, display only, always saved), sent-prompt snapshot in job record, curFile reset on open (trial, DEVICE UNVERIFIED) + // v5.385 Fariss: screens would not scroll down — shell pinned 100dvh, minmax(0,1fr) row, #main real touch scroller, stuck split classes cleared off-reader (trial, DEVICE UNVERIFIED) + // v5.384 Fariss: «مرات بضغط عضو المؤشر بمش لي عضو اخر» — anatomy tap pointer: solid organ wins over transparent ghost in front (two-pass id pick, ghost only if nothing solid), tap slop (no rotation <=7px, pick at press point not lift), bone-part second-tap radius 110->72 (trial, DEVICE UNVERIFIED) + // v5.382 Fariss: design prompts = flexible IDEA only, no conditions («ما تشرط عليهو حاجة انا عايزو يفهم الفكرة بس») — mandatory flex engine/no-template ban/rejection gate removed, idea saved+editable in PPT place (trial, DEVICE UNVERIFIED) + // v5.381 Fariss: flexible design prompts saved in the PPT place — each of the 14 designs + custom carries its own flexible prompt (composition chosen per slide from content: central hero / diagonal chain / branching / duel / stations, like the approved preview slides), shown+editable in the PPT box, user edit saved on-device per design, flex engine + no-template gate always appended (trial, DEVICE UNVERIFIED) + // v5.380 Fariss: library search keyboard wrote one letter then stopped (draw cleared body detaching focused input) — toolbar/search mounted once, results repaint only, same fix subject+notes search; generated files (subjectId null) now visible: latest-files section on library home + All-files tab + recent includes updated/created, no search needed (trial, DEVICE UNVERIFIED) + // v5.380 Fariss: generation reply reception after update — ask/resume poll LIGHT+ETag (was full history with every attachment body joined every few seconds, never finished on mobile, answered reply unseen at 18m); file downloads once via resumable chunks with live status; call timeout covers body; no background full-history fetch (trial, DEVICE UNVERIFIED) + // v5.377 Fariss: explanation fold = permanent off until user turns it on (trial, DEVICE UNVERIFIED) + // v5.375 Fariss: fullscreen clean — everything disappears except ONE small button that brings the buttons back (tap again hides them), native + split pane-full + lecture lw-full (trial, DEVICE UNVERIFIED) + // v5.374 Fariss: word-linked summon (tap a specific anatomical word inside PDF/PPT, highlight it, or select it and press 🦴 استدعاء; highlight colour + writing colours in the explanation) + model explanation + text (شرح ونص للمجسم) in summoned overlay and main anatomy, Arabic/English positional text, bone parts, own note saved on-device per structure/part, copy button (trial, DEVICE UNVERIFIED) + // v5.374 Fariss label jitter fix: no left/top CSS transition retargeted per frame, transform-only label locked to leader line same frame, continuous tanh side offset (no 88px flip at centre), DOM writes only on label change (trial, DEVICE UNVERIFIED) + // v5.372 Fariss MERGED publish: v5.369 legacy PPT full-fidelity conversion (every shape/image/text in place, user feels no difference) + v5.370 split top bar stable, confined to second pane only, never over original half + v5.371 anatomy summon real bone colours, rotate-vs-drag separated, summon only inside its reader, clean single pill bar (trial, DEVICE UNVERIFIED) + // v5.371 Fariss anatomy summon 1/10 fix: REAL bone colours (ivory, parts in bone shades), black-bone normals fix (LOD1 packs have no normals), rotate-vs-move فرز (bone drag=rotate, pinch=zoom, grip=move), bone hides outside its reader, one compact pill toolbar (trial, DEVICE UNVERIFIED) + v5.370 Fariss: split top bar stable — no auto-hide timer, drag never toggles, explicit grip tap only, labels never squash (trial, DEVICE UNVERIFIED) + // v5.368 Fariss: anatomy ONE floating label only — no neighbour labels, bone parts picked one at a time (card chips / second tap), explanation card no longer clips text; Zolai button never sticks over top search/chrome (top zone forbidden, stuck saved position reset, drag always ends) (trial, DEVICE UNVERIFIED) + v5.367 Fariss: legacy PPT support .ppt/.pps/.pot OLE binary parsed+converted in-memory to PPTX reader, pptm/ppsm/potm + ODP accepted, old-unsupported banner removed (trial, DEVICE UNVERIFIED) + v5.365 Fariss: small back button top-right in readers/players/split; fullscreen inside split redirected to whole split container (other half untouched, incl. second-pane iframe); split second pane = every APEX section + split button in every player (trial, DEVICE UNVERIFIED) + v5.364 Fariss FREEZE+DATA fix: tab-bar mutation loop froze phone on PDF open (signature guard + observer circuit-breaker); install downloads ONLY shell+critical (~4.1MB), optional/anatomy deferred to frugal-aware page message; missing-pack auto-retry max once/24h; no retry on HTTP/hash errors; SW update check throttled 10min (trial, DEVICE UNVERIFIED) +  // v5.363 Fariss: flexible split divider (fat grab zone, pointer capture, 10-90%, dblclick half) + split owns full viewport zero gaps (trial, DEVICE UNVERIFIED) + v5.362 Fariss: PPT generation text+image together NO OCR, 14 designs + custom description, phone-or-tablet question first (trial, DEVICE UNVERIFIED) + v5.361 Fariss: file to Muse ONCE then light fingerprint reference (generation+chat, relay resolves stored copy, zero re-upload) (trial, DEVICE UNVERIFIED) + v5.360 Fariss: split screen PDF/PPT + anatomy/exams/cards/AI/notes/mind/library, zero gaps, draggable divider (trial, DEVICE UNVERIFIED) + v5.359 Fariss: anatomy summon over PDF/PPT sometimes did nothing — open-while-minimized shows, overlay script lazy-loads+retries (trial, DEVICE UNVERIFIED) + v5.358 Fariss: bone divided into named parts (derived regions, each labelled on tap; scapula/humerus/femur/etc) (trial, DEVICE UNVERIFIED) + v5.357 Fariss: reader empty band removed (offline banner hidden in PDF/PPT reader, slim chrome, taller viewer) + anatomy ONE label only (tapped part) (trial, DEVICE UNVERIFIED) + v5.356 Fariss: help button under Settings in side buttons + Help section in Settings (contact + organized APEX guide, internal links, no exit) + displayed version fixed 5.309->5.356 (trial, DEVICE UNVERIFIED) + v5.355 Fariss: notifications fixed — SW showNotification (Android constructor threw), Web Push subscribe + push/click handlers, relay sends content-free push on Muse reply (trial, DEVICE UNVERIFIED) + // v5.354 Fariss: anatomy labels only after tap — rest of body transparent, tapped part + related neighbours solid with coloured labels/leader lines, zero labels pre-tap (trial, DEVICE UNVERIFIED) + v5.353 Fariss: chat messages bouncing up/down fix (no DOM rebuild on unchanged poll, atomic swap, one synchronous scroll restore, fitViewport dedupe, reserved media aspect) (trial, DEVICE UNVERIFIED) + v5.352 Fariss: PDF viewer TDZ fix (pl2 before init broke every PDF open) + v5.351 generate Failed-to-fetch fix (trial, DEVICE UNVERIFIED) + v5.350 Fariss: APEX map cancelled, More restored, no reserved strip, bottom bar never covers interfaces (trial, DEVICE UNVERIFIED) + v5.349 Fariss: mind map generation by Zolai/Muse or Gemini from source + his description, real editable map in Mind Studio (trial, DEVICE UNVERIFIED) + v5.348 Fariss: assistant composer visible (fixed full screen, pill pinned bottom) + v5.347 AI assistant = same clean screen as Gemini explanation (trial, DEVICE UNVERIFIED) + v5.346 all old file-AI menu options merged into generation center, source=tapped card (trial, DEVICE UNVERIFIED) + v5.345 same six generate options directly inside file AI menu (trial, DEVICE UNVERIFIED) + v5.344 FAB removed + APEX-GENERATE marker (trial, DEVICE UNVERIFIED) + v5.343 generation center first inside file AI menu with file preset + v5.342 Fariss: unified generation center (PPT/audio/image/video/video-translate/transcribe, Muse or Gemini, one button, one job engine) + v5.341 complete designed PPTX by Muse (trial, DEVICE UNVERIFIED)
const CACHES = {
  shell: 'apex-shell-v' + SW_VERSION,
  critical: 'apex-critical-v' + SW_VERSION,
  // v5.388 DATA CAP: optional lives in a STABLE cache, never versioned.
  // Before, install deferred optional and activate deleted the old
  // versioned optional cache before the deferred pass could reuse it,
  // so every release re-downloaded the whole optional pack (~2.98MB
  // gzip; 66.7MB across 23 releases in one day). Now an update whose
  // optional hashes are unchanged downloads ZERO optional bytes; only
  // files whose SHA-256 changed are fetched, one by one.
  optional: 'apex-optional-v1',
};
// v5.388: stable meta store (retry gate + data ledger). Versioned shell
// caches are deleted every release, which used to reset the 24h retry
// gate and would reset the usage counter the same way.
const META_CACHE = 'apex-meta-v1';
const ANATOMY_CACHE = 'apex-anatomy-bp3d-v2'; // viewer-owned; survives app updates
const LIVING_CACHE = 'apex-living-v6.15';    // v5.329: the ONE current living cache (same name the living-trial SW uses); old living caches are deleted on activate
const LIVING_KEEP = ['apex-living-v6.15'];
const SHARE_CACHE = 'apex-share-inbox-v1'; // v5.334 share-target inbox: survives updates until imported // v5.329 Fariss: old anatomy conflicts with the new — keep ONLY the current living cache, delete every older apex-* cache
const HASH_HEADER = 'x-apex-sha256';
const FETCH_TIMEOUT_MS = 15000;
const FETCH_RETRIES = 3;

/*__PRECACHE__*/
const PRECACHE = [{"u":"./index.html","h":"169f271476d10cbe33d8bcda8503027bd0da54b3b2918ad764ac85ae49ed8845","s":141388,"g":"shell"},{"u":"./manifest.json","h":"f6e18b4dc8feb29818a65352a8156b73c8bfa42b9834c6f9bc62459bf60f94dd","s":2302,"g":"shell"},{"u":"./apex-design.css","h":"d5f7a78d144da3f1408f536401adf59afe6061665aba3cb3bcd1a4399ac8b2ea","s":83041,"g":"critical"},{"u":"./apex-v5400.css","h":"8c0a1c7d18c0fbb216792afb72952d937af2423485e5391dc5b5219905630a24","s":51775,"g":"critical"},{"u":"./apex-ui-v5419.css","h":"62b97110119e59fb1e4829f05499f377d41978da3c2ce5aa16edc3994382e85e","s":22850,"g":"critical"},{"u":"./apex-v5233.css","h":"86aa6d16828c4cc5f43f572a23a94330391163df5de8215372b7a6bc259e61d6","s":5847,"g":"critical"},{"u":"./apex-v5233.js","h":"b8c2bd3b8b001a105be606f9a1810dd8ab4ca8430214bc5f9eca2a5b16c32b85","s":60484,"g":"critical"},{"u":"./apex-v5234.css","h":"8c79f07e888b33fd8276b735853683b914b4d80f6bc6b66e18bda4e44ff62b6c","s":4792,"g":"critical"},{"u":"./apex-v5234.js","h":"1a5637ef2fd5cd83d3b9d99c5dc07b034db72d8415d67aa0c036f7bdfed8b450","s":3598,"g":"critical"},{"u":"./apex-v5235.css","h":"78f9a9c8aaacd41cc690ceae18f16336b4f5a2ef63d5e542da4a271578bfa727","s":3003,"g":"critical"},{"u":"./apex-v5235.js","h":"82a1e77062c297bc3f1f08d8761b68537eab5d2ec8b202db34c40353c9f1d66a","s":26493,"g":"critical"},{"u":"./apex-v5236.css","h":"87b41437ece79f73e2318dc192def27669278e73646f7887e9810fc18afa1a86","s":1580,"g":"critical"},{"u":"./apex-v5236.js","h":"f059287a539ad421db4e20408f8610d384c2fe4170563e215e665c2c50f69258","s":43207,"g":"critical"},{"u":"./apex-v5237.css","h":"9c8686f66ed209f0b1eea65089b76d1310e0b3461a595c2fb78c39ceda1b255a","s":1919,"g":"critical"},{"u":"./apex-v5237.js","h":"9d0fdad624eff3cc86256f47c86eb19cddb7fde16344f2e2fbf53e51224c3dc8","s":62066,"g":"critical"},{"u":"./apex-v5238.css","h":"6ad6282bf6844d6305248176875929fc5caf9603b431ca13cca708c14ecf8baf","s":9268,"g":"critical"},{"u":"./apex-v5238.js","h":"3aa8fb2e018dee522e5eae4f9ff0ff697ce8f74ba2f6619754b5b1b4c2079da4","s":52577,"g":"critical"},{"u":"./apex-v5241.css","h":"847a033ba67667a800ff3ec08a42588788a15a6ca521c78812a22e848d918ac0","s":489,"g":"critical"},{"u":"./apex-v5241.js","h":"c6fa031aecf0789c55d20e053500199f59e8c0ba39c5f03391458485a9e9896e","s":14914,"g":"critical"},{"u":"./apex-v5244.css","h":"d269779bdcff358bca44f071429f6c83f8818d0ccb50dd27f62192e65b693299","s":98,"g":"critical"},{"u":"./apex-v5244.js","h":"3c3f776d02f83cca3f95f2c5afba0e52f47f1ff9d05e858dfaf05462765e18e4","s":1847,"g":"critical"},{"u":"./apex-v5251.css","h":"ac262bbabc9da283120475121dce8cc1e8bfccbca935ac2a09dab7669d9741d4","s":336,"g":"critical"},{"u":"./apex-v5251.js","h":"ffcb5a360960d440ad07b3aa91713462d69dae35e7360592eff7efdb1f87a4ef","s":8443,"g":"critical"},{"u":"./apex-v5254.js","h":"c1e461aba403f8cc3c7a5a02b11e04bbdcaf2b67d604a74d908cc5c8acf2993c","s":45400,"g":"critical"},{"u":"./apex-teacher-local.js","h":"c20662426022e0103ee31cded1991b2f54cd0704b62de0c606343539677a4d2e","s":26258,"g":"critical"},{"u":"./apex-device-functions.js","h":"b9891d2c5ee531a1015fe0b596741b70c699af67ade60513e03577b41c19305c","s":48536,"g":"critical"},{"u":"./apex-v5259.js","h":"e6e13ffbcdf923936c98bde94f78ca2b3dfff7dcc47fd17a3f0d13d1c495a332","s":10441,"g":"critical"},{"u":"./apex-anatomy-overlay.js","h":"992f29e6a1d3d291a19b0cd95204fe04d0695fd98e696de6dea811cd6d18705d","s":119019,"g":"critical"},{"u":"./apex-parity.js","h":"2e8e5b874c89a34f73ad79da632f4b19bc12b8e623931d3b202a3dd24b2745b4","s":86370,"g":"critical"},{"u":"./apex-features100.js","h":"4696c0edeb2190f9c25585a73b4d4a211f184bbe3761ff2dba2637449e2583e9","s":51523,"g":"critical"},{"u":"./apex-design-system.js","h":"7a61fda2d0386ac7a22cbfc7969066c60c78e20c203c3985debc69dc355dd459","s":10595,"g":"critical"},{"u":"./apex-anatomy-studio.js","h":"e094f40eeb30c0d2d281a430b87fe1068a74e58d1830cabf14fb8758c29b4426","s":110996,"g":"critical"},{"u":"./apex-controls-max.css","h":"02a4d9f8aefb8501ab6be3e859a69904a22623660e44844161e8d09b7cca6cc0","s":4744,"g":"critical"},{"u":"./apex-controls-max.js","h":"498489eb6dab9aa65a21fb43a58c8fc82eec3add0ff1792376160ce4ea538a34","s":15689,"g":"critical"},{"u":"./apex-anatomy-overlay-index.json","h":"54102182531b1111e7802771a835981c961089d58dbc70f7238d63310f913848","s":298659,"g":"critical"},{"u":"./sameh-overlay-map.json","h":"4e697ca25cd95154ed609e9dc0fb2839acd1d20df33fb7dc7061cd1ba847cd26","s":274148,"g":"critical"},{"u":"./apex-gemini-gate.js","h":"9bc0f726e82d18a0ca676a52db2c6d2a47161f5efd1bdd02b3cae458b138753f","s":24209,"g":"critical"},{"u":"./apex-gemini-parallel.js","h":"6894a777198ea704445199f694c5d88b684bb9206fe08a927d8c862002e91b79","s":9348,"g":"critical"},{"u":"./apex-core.js","h":"17ce044225ae21be73ab61692456f74f7f4dac7145dfbe9298b8c94214b5b7ae","s":283086,"g":"critical"},{"u":"./apex-library.js","h":"531660e9374a82db8873a69ce9eb71318678bec49c7b20c420ac1077ccb58abd","s":693420,"g":"critical"},{"u":"./apex-study.js","h":"dd470a67bcd12c054e8e910f09e8f59e41c00dab666f4ad967535ffc85c794c7","s":348851,"g":"critical"},{"u":"./apex-ai.js","h":"d19634fe7ddac04a452237505563e3ae6710d9538a14b73aaa19a6749937fe42","s":469595,"g":"critical"},{"u":"./apex-pptx.js","h":"fb27c321a57b6bf4cb1bd0a649b5b5eaa1711d403d839383bc8e62d7e27ffa95","s":315479,"g":"critical"},{"u":"./apex-vendor.js","h":"a67fe933b7b365f6b4d976637caf066e0a869db47143b7f7e04235e054f524be","s":97632,"g":"critical"},{"u":"./apex-voice.js","h":"67d2d8ade99196281b40974616ae6302dd92826f6cb0aca807a965ae1972bf2d","s":60921,"g":"critical"},{"u":"./apex-vt.js","h":"5105038533a7c2ea276452a5256ae155e1230b4001590e1d1d1db4502d658ec3","s":601237,"g":"critical"},{"u":"./assets/vendor/pdfjs/wasm/jbig2.wasm","h":"e6bee67724a7b5436fe8162638e3708cfc8d52b6342db69a49715e30ff27cfdc","s":104852,"g":"critical"},{"u":"./assets/misc/inline-1.svg","h":"586d93ad5266722cd43da68269bad4035c34a32476a46793fced435d9d1c9beb","s":35,"g":"critical"},{"u":"./assets/icons/icon-maskable.svg","h":"b96a317ec8ba92b38d4585f231688857faff501ef3a30851a7596dff6b057a89","s":92739,"g":"critical"},{"u":"./apex-muscle-oi-data.js","h":"3f42d8d25cc6f4fea06d941851aedc5845d28a71cc877276c5a4ed59fd332e87","s":64178,"g":"optional"},{"u":"./apex-anatomy-part-tools.js","h":"ec4dfa6f9e75ffcef84e5ac91fde7548d27edebe7ed2f441d280cb32e167ae5d","s":30332,"g":"optional"},{"u":"./apex-anatomy-describe.js","h":"e79bb5c157d7117dc4c4173094537fe375387634468e3d755c7c4f1a15818c2e","s":22049,"g":"optional"},{"u":"./apex-anatomy-quality.js","h":"a9097f343580bc1cb0c3c74ef9d24115456c9b0c0a9b0722942cc0ec7857abcd","s":14216,"g":"optional"},{"u":"./apex-term-lens.js","h":"538b3a7229a902c08ea025b25c6317e2672c894871f6c3e89b4e1e5805c93465","s":44572,"g":"optional"},{"u":"./apex-terms-anatomy.js","h":"ce4d2585c5626358d88f3d18103161e783348dbfaf21afdcdb7f8bb9f13f4782","s":71834,"g":"optional"},{"u":"./apex-terms-physio.js","h":"81d9460a0ca7d8e22d5ab0d8316ae30ea4cf806629cbe6e19e7581bd4ad237ab","s":82001,"g":"optional"},{"u":"./apex-terms-pharm.js","h":"2a6a6c6ea319ea2faa0b14c67a2c31b0f36de0bb6b983dd145ccd90084cb42dc","s":72559,"g":"optional"},{"u":"./apex-terms-path.js","h":"901bc6feef8fa50262151ca737cfa802acca1d877bc1484ef408c0f5953bc318","s":85340,"g":"optional"},{"u":"./apex-terms-clinical.js","h":"2fbf02d4461ffd0db34d5e0febc6ae9fc7ecbb10d7e160cd2a128bdd4373ea9e","s":73054,"g":"optional"},{"u":"./apex-terms-misc.js","h":"3eb308cb2b56602dbe24948fb0dee2260101112c254e1fab01e0490d1c7194fe","s":56707,"g":"optional"},{"u":"./apex-voice-saver.js","h":"c640459f1e926dfc4df0d9de6a009da3bf71eb07ede27e6ba158798792d2b031","s":14911,"g":"optional"},{"u":"./apex-video-link.js","h":"92a6ba4aaf35901765d0a35c7f3a2b6a4bffb8ba406b8e70d9c5f6f18870d41c","s":22740,"g":"optional"},{"u":"./apex-notes-max.js","h":"fca6872f761493dbd0ddc43a0b1d8e1af11869b4d12ac584fc8378c353f4c0d0","s":48221,"g":"optional"},{"u":"./apex-note-summon.js","h":"39294b48aff42c349b5de77ba508288c2d125c35659c2ac702ec7cadbcc0f2c7","s":12359,"g":"optional"},{"u":"./apex-pick-study.js","h":"9918b4b074310ff695f711eb94bf46ea0f8daf20b10ad334a3ea70d8aa4744b8","s":44967,"g":"optional"},{"u":"./apex-pick-video.js","h":"149411c7cf103c896a65c9e037688b606e2f96763a87c3a3aa4e5db07a6d24ca","s":43729,"g":"optional"},{"u":"./apex-vt-max.js","h":"7e8c2a796e89dcee2793faf6a1680b44c98a26989d74a72274de9acc464efdf2","s":16620,"g":"optional"},{"u":"./apex-pick-anatomy-notes.js","h":"ad33a7133de84c86bb83550c1ee2b34c0e26b7d7fac51a842af69a6af90c2769","s":79228,"g":"optional"},{"u":"./living-trial/vendor/three.module.js","h":"76dea8151bc9352aef3528b4262e249b2604f62543828328db978d060d61a495","s":1272972,"g":"optional"},{"u":"./living-trial/vendor/addons/loaders/GLTFLoader.js","h":"d073b438e6a07e1359741dd5d6c76c953420cc0d4fd84eb1bdde94315540e6a3","s":108522,"g":"optional"},{"u":"./living-trial/vendor/addons/controls/OrbitControls.js","h":"5a44a9e86a2a0fb11933eed69bc2cd33c76a496854c1aed6ed776efa87d7b064","s":29868,"g":"optional"},{"u":"./living-trial/vendor/addons/libs/meshopt_decoder.module.js","h":"01f48524f4bac6141eaba07e94cc36e7ee56f311796fa6117c159842941b0468","s":24850,"g":"optional"},{"u":"./living-trial/vendor/addons/utils/BufferGeometryUtils.js","h":"9be041e96308775d00e2695cc607645b9a9b64fd7c0e759dd8f7c00a8d92becb","s":31906,"g":"optional"},{"u":"./apex-quality.js","h":"d0c8c3af4512ca091fe8cb2f551d459504da2a465460256c57f14829a3ba8667","s":182176,"g":"optional"},{"u":"./apex-studio.js","h":"89c8b5645c68749fdee6fa859f8773d94613e25b6d6efdfbb395faebd38b4333","s":211039,"g":"optional"},{"u":"./apex-ppt-design.js","h":"8ea37236025a22e0f34403be0fd48de65e7102cb3dc67034082fceafb4886e17","s":16376,"g":"optional"},{"u":"./apex-decisive.js","h":"a7f1e5499c81076f62c01a8058720a6430a8504b0a292b03ff4e001086f5f940","s":127750,"g":"optional"},{"u":"./pdfjs-src.js","h":"ffa4959cba521cc38906577aa37f29a1d6de753c22efb06fc41ee0d5c590cbbe","s":2433396,"g":"optional"},{"u":"./icon-192.png","h":"75ff45f0052605a1e84309014819539c74f6443bdc01ad63b5646c8cdfef5ec6","s":43473,"g":"optional"},{"u":"./icon-512.png","h":"5f50abb18ef664853ca8838968bcb6a3f9f8bc5d73e2ceec817a54451946b3f5","s":229880,"g":"optional"},{"u":"./video-translator.js","h":"b4aa9e19c5b299c2abc22a746d5610e8065aa34f0ca9527418281c9c4cda0d75","s":151372,"g":"optional"},{"u":"./audio-lecture.js","h":"9ec1b9d0f25a6fee94a80102e3a64b326014059d84ac45438d09f49fb06e72d8","s":95082,"g":"optional"},{"u":"./social.js","h":"d0394bf452534393ba1b8d79612e8da6dc2b4582ecf48a7e7e48d02f2e0ba237","s":116365,"g":"optional"},{"u":"./social-config.js","h":"f5a20feefae2e01484fabb610d884ebdbdb1a1f67020000dcc7e612b755bcbde","s":293,"g":"optional"},{"u":"./audio-split.js","h":"fa5900828ba9f18fad57c04cac8c750ed3ee8be1ce77365126140f081959699f","s":1053,"g":"optional"},{"u":"./assets/illustrations/empty-generic.svg","h":"13d559c6bfee4ff88531bdce2394f7d31a95688c90dec79a6159c7c3868895e0","s":512,"g":"optional"},{"u":"./assets/illustrations/empty-library.svg","h":"ce64bc54790d035d1ee1e0093e9119508b34266dc150f1901fdbf1fe355f360d","s":594,"g":"optional"},{"u":"./assets/illustrations/empty-flashcards.svg","h":"c1badb0bf12d7093719a2adefd74effeb7cfa89fd3d518361b2dfb8226446bbd","s":548,"g":"optional"},{"u":"./assets/illustrations/empty-planner.svg","h":"2e0a9e6220c05cfe7e1b89ee38e677134c97b742d3e48f8e140b5441d187e885","s":625,"g":"optional"},{"u":"./assets/illustrations/achievement.svg","h":"6978b7dc92c0e3c6efc3381b60e7099b6b8be2205eb4cd20232264a1386a79c0","s":537,"g":"optional"},{"u":"./assets/illustrations/pomodoro.svg","h":"b7b08aa398b67a0e828b0146648f278f8313473e231d26800c5c15e5a9838c98","s":399,"g":"optional"},{"u":"./assets/illustrations/welcome.svg","h":"c7fce6c2671e91c43e90bb016f7c0dd42f077cf93054114ee4dc77fc005dbcd4","s":984,"g":"optional"},{"u":"./assets/icons/icon.svg","h":"5b8240d11659c4797aa7a01a2e8268be94a1165877c287c5eaba186128ec1959","s":133951,"g":"optional"},{"u":"./assets/icons/logo.svg","h":"fa792bc201ec0f8338f93e0bc55d29659ad444e9967766c72f37d96f827e9fef","s":315831,"g":"optional"},{"u":"./apex-ppt-studio.js","h":"4674a2471c45fe84e7180f98a6e6b33cddc2c8bd9a65d107767e82d7194b5be5","s":40557,"g":"optional"},{"u":"./mind-studio.html","h":"71ae5de28f6ac075272fec0b333b39a33b7d7c02d8f482053241789ae9df9451","s":114814,"g":"optional"},{"u":"./mind-parity-core.js","h":"9f94b3b5f8f9988b690085d8dcb29734ee9de37787281c88453f291b723794c1","s":26960,"g":"optional"},{"u":"./apex-phase3.js","h":"562c73d289d3ad3f18fb3835a0fb15f2eb7e32d5aac0f2df345fdcc702775a82","s":49111,"g":"optional"},{"u":"./apex-muse.js","h":"083faab1995d296152050028574e24755fd1a865ca9569ee5ebae9ca1be260ee","s":189360,"g":"optional"},{"u":"./apex-chat-design.js","h":"6cb9e78c016ed72f08240c93cddc0100352988c88873f8c7e0bbec7c9bb45648","s":45941,"g":"optional"},{"u":"./apex-v5333.css","h":"07b3328892f9a99b2a0002d7fde22699be70d6639eed6f20c86bb61a92282467","s":17086,"g":"optional"},{"u":"./apex-v5333.js","h":"023357dd005f72bd8a745fd844723cbe7613bd0070a858c9cfb63b28c9ce0bf8","s":406,"g":"optional"},{"u":"./apex-share-target.js","h":"5e3d9d9f94aa1130ef7528e4b0dbd45f7733f40f3b803d915dfe980b4be12f13","s":7682,"g":"optional"},{"u":"./apex-shortcuts.js","h":"fb8b4c4d04d62eb95f656b72c388c4a316125e4a8faae6f6a967e304eb3e8bb5","s":16254,"g":"optional"},{"u":"./apex-ink.js","h":"225d9159637ef2c5c6690f9298bfe4f113f742cda7ef2151ac18e52d4861989d","s":17739,"g":"optional"},{"u":"./apex-google.js","h":"64a24b66b9a9e290a05f6b8f27f2d445f17d9feac71a78b512560baf7151745e","s":18769,"g":"optional"},{"u":"./apex-generate.js","h":"c3b7b603a57a10ccf61918402be20366f7566437137fcc98ee0bd5cbf3113dc3","s":180658,"g":"optional"},{"u":"./apex-split.js","h":"8ac7062e6140fc1963e6b4088e609507e92e05e05e891ccd6934479cb059df4c","s":53681,"g":"optional"},{"u":"./apex-motivator.js","h":"963ce6b832611099abe4fdaab364c226b339ad949270404a261d4eca8d3a0335","s":53728,"g":"optional"},{"u":"./apex-board-reference.jpg","h":"c25388156716f2bdc8480d155e18950b2ddc1d5627e3ac312861f1e017a1e7db","s":75826,"g":"optional"},{"u":"./APEX-Muse-Connect-Instructions.md","h":"5ba32f5ac86d11a23c226b1541d9de2cc2f460d2f5f49405f1d765abf62d2619","s":3057,"g":"optional"},{"u":"./anatomy/names.json","h":"97098942091a04151c799a680ede199440d4651181ad381ca3913e080950e45a","s":3831118,"g":"anatomy"},{"u":"./anatomy/coverage.json","h":"e40e5c82c9e1228d7f30651b8b822b295ff08a0d3634ac58611c05a0e6770145","s":9317,"g":"anatomy"},{"u":"./anatomy/manifest.json","h":"04607e90484a22ffb3a023935abe88f257d7799e484effb2948eb5d814b45f9b","s":10564,"g":"anatomy"},{"u":"./anatomy/lower-limb.json","h":"4ccb86430810fd17a68c4019379a66d3415eaefd97e7410c5dc5d78680aff14c","s":1337402,"g":"anatomy"},{"u":"./anatomy/lower-audit.json","h":"e4d10144643b18e24c32fca53d02245a123f42a1199f9773f0d180ea337f42f6","s":74526,"g":"anatomy"},{"u":"./anatomy/lower-page-audit.json","h":"8c056dfef4a1eedb3c1017f996136009a4064cb2beeef29f2ccd9770c953df94","s":29586,"g":"anatomy"},{"u":"./anatomy/skeleton-skull-lod1.glb","h":"4b7110bd6e6b6e06a9b90bba1fd407a9d2ee6aeb4a3e5182ed0ea66e4fadea06","s":221348,"g":"anatomy"},{"u":"./anatomy/skeleton-spine-lod1.glb","h":"61d998c389b064611a03252a8f84bba424b6151836483b56de4b2efbdfde4da2","s":145480,"g":"anatomy"},{"u":"./anatomy/skeleton-thorax-lod1.glb","h":"ed893530c33e5edac182d448687fe9745a8c808316bbf235985cb4f654051428","s":75188,"g":"anatomy"},{"u":"./anatomy/skeleton-upper-lod1.glb","h":"ccd2fb660beaa502c90bf7e98e4b3cf724ed2bf615357354228779041b9107a2","s":97336,"g":"anatomy"},{"u":"./anatomy/skeleton-lower-lod1.glb","h":"78dcc19fa1cf34554f7b6ccb05d427bedfc76cdb0911d8f50cedcb2ec79faedb","s":152772,"g":"anatomy"},{"u":"./anatomy/lower-exact-lod1.glb","h":"b795a006eb732e8597fdde5a61e2bf96b01e870737047db097632b12f093708a","s":683556,"g":"anatomy"},{"u":"./anatomy/muscles-leg-lod1.glb","h":"b2b680323beb7575cdc6753a0617279def4118f5e7eae29192ba995b47c22155","s":320352,"g":"anatomy"},{"u":"./anatomy/cardio-vessels-lod1.glb","h":"bdf4150bbd364f333086b574839e3af3bafaab424af9709db550bb65d0d46185","s":771448,"g":"anatomy"},{"u":"./anatomy/joints-lod1.glb","h":"31dcc752e68a7729668f41359816239dff45d55a808f0e6a488980443df1cbf3","s":187488,"g":"anatomy"},{"u":"./anatomy/nervous-lod1.glb","h":"52b5954845f5bc8bc2afdfa00ba8d5df23ac710e5ba49c3d64b93c7f3f963369","s":375204,"g":"anatomy"},{"u":"./anatomy/lymphatic-lod1.glb","h":"af03dc873fd20c684b9e533e781d47d43761ccac2603b1e83115af09888256b3","s":13652,"g":"anatomy"},{"u":"./anatomy/skin-lod1.glb","h":"0576e895671d1290c6618392b95515792fd1b1f847dce0e6e179a0eb0d1fe7ba","s":79120,"g":"anatomy"},{"u":"./anatomy/cardio-heart-lod1.glb","h":"6b76a53158ecec519bec53da2275e137f5cd779b87122d358949ac1e4350ee3b","s":112348,"g":"anatomy"},{"u":"./anatomy/respiratory-lod1.glb","h":"daed1329d48a0a7b0d815010ec82815fc64b18fbc51f19fed99c71fb2e2acded","s":396584,"g":"anatomy"},{"u":"./anatomy/urinary-lod1.glb","h":"c492da449bcf517f11957466028a18a512f7826390557b9eace15bde4b22f47f","s":64592,"g":"anatomy"},{"u":"./anatomy/digestive-lod1.glb","h":"cc91445e2d163a0070d472909baf3a7a0be4be35c29f1bd6ae1838649916fbee","s":282188,"g":"anatomy"},{"u":"./anatomy/muscles-arm-lod1.glb","h":"872153f02ed5a5a45e230c839a09b9d7d25256399e0c23e0742857d8f9e22c92","s":199460,"g":"anatomy"},{"u":"./anatomy/skeleton-skull.glb","h":"ac3a6a2cb224b24c82d1b9e0bf78cebed769ded710e871629792e6bd77b5be63","s":486456,"g":"anatomy"},{"u":"./anatomy/skeleton-spine.glb","h":"e13e40ef266b5a45cab646e652767156d856660c3cbbd225dae4969f96711c62","s":290472,"g":"anatomy"},{"u":"./anatomy/skeleton-thorax.glb","h":"414d65b95629325d69c63f9a39658e3a2d1b898afb9df2f867b471276aa2084c","s":153332,"g":"anatomy"},{"u":"./anatomy/skeleton-upper.glb","h":"c5eb041af48739f4975b476c61fa831c61a0beeb83bdf3d6c60ad5ee7f0cfad6","s":211256,"g":"anatomy"},{"u":"./anatomy/skeleton-lower.glb","h":"8f5a3a081e87c4f5b939d3b4aae880d9582fd5dafd17284adf4f843864b3e158","s":269372,"g":"anatomy"},{"u":"./anatomy/lower-exact.glb","h":"05ee4d62d7f247e43b6267ed47018851238716e8bea2b53d25c660358c1740c6","s":784272,"g":"anatomy"},{"u":"./anatomy/muscles-leg.glb","h":"081f4edd7824ee2038f9dfbaf7b7b7e1b3d71d99ca89b6f43614ba3a789ba1a7","s":613976,"g":"anatomy"},{"u":"./anatomy/cardio-vessels.glb","h":"f44517d1ad1a50240eac24964c79f886a3033635f9e0fc38a933557377a31a4f","s":1123596,"g":"anatomy"},{"u":"./anatomy/joints.glb","h":"f1483b7a83ba1ad143ad7631894e3b6878c3efa6ad52e587b55e48d8a4424dd8","s":252608,"g":"anatomy"},{"u":"./anatomy/nervous.glb","h":"1c164a7fe34588d8b95160612778e5f376b9325bc1c8a9c6001b58fba8004243","s":788644,"g":"anatomy"},{"u":"./anatomy/lymphatic.glb","h":"af03dc873fd20c684b9e533e781d47d43761ccac2603b1e83115af09888256b3","s":13652,"g":"anatomy"},{"u":"./anatomy/skin.glb","h":"9ece7b0639ccc65c11500ee9ab617d98bdbc7aa0d36f37c01b3cc939c58b9224","s":194552,"g":"anatomy"},{"u":"./anatomy/cardio-heart.glb","h":"8f84e34ca1188f68d3a22bef9fc19af65c4608ef198b50c8b4f7753ecda94057","s":240352,"g":"anatomy"},{"u":"./anatomy/respiratory.glb","h":"9c4eb97307e082106985f206b88aa97e53fa3c06acf3fbac5110ad7b5cd2786a","s":683284,"g":"anatomy"},{"u":"./anatomy/urinary.glb","h":"c492da449bcf517f11957466028a18a512f7826390557b9eace15bde4b22f47f","s":64592,"g":"anatomy"},{"u":"./anatomy/digestive.glb","h":"ed77aa8851f93e3ea6650c69149e57fa1ebdeb9c39b4ad5d8f843fb054385f59","s":526412,"g":"anatomy"},{"u":"./anatomy/muscles-arm.glb","h":"0c2590ee42c6fab8ac7c1acc57d56118d037bb947c76776f6bf159e7991a2536","s":292604,"g":"anatomy"},{"u":"./anatomy/endocrine-lod1.glb","h":"d5311a035caae7f62994a5d3ed22dd0a5dbd4d0a80de2f721f605f95c68d153e","s":84860,"g":"anatomy"},{"u":"./anatomy/endocrine.glb","h":"a0bd4056afd1fa70e8cc71ab368ca1fd101875dbed2d9cbf45490434a287887d","s":141804,"g":"anatomy"},{"u":"./anatomy/muscles-head-lod1.glb","h":"c0cf8d17a19213e56211a56367fa021c68f8bab73697635ccee8c0ceb3cfe8ec","s":160580,"g":"anatomy"},{"u":"./anatomy/muscles-head.glb","h":"dc4251aa37310bb0fc1b5645a7f566c8594a826b582d35db5ec278985fcdbcf7","s":321176,"g":"anatomy"},{"u":"./anatomy/muscles-trunk-lod1.glb","h":"46beb6e9da756c1c5f74b306915359d73431f3e1751347b8c14413bea4024b8a","s":398280,"g":"anatomy"},{"u":"./anatomy/muscles-trunk.glb","h":"ca3ddf094b6d8795ddb6d6a203e492df355f8064ff1f58ce4159275a57864240","s":577044,"g":"anatomy"},{"u":"./anatomy/sensory-lod1.glb","h":"539d919c454c248c4a9544d37019e1839333dc18f00328612a7b91ae90a038d3","s":183552,"g":"anatomy"},{"u":"./anatomy/sensory.glb","h":"524a7eda49a2721b292a4604f29867a800a018e2ceb3061d538b54abf96c1aa2","s":358680,"g":"anatomy"}];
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
async function fetchVerified(entry) {
  let lastErr = null;
  for (let i = 0; i < FETCH_RETRIES; i++) {
    try {
      const res = await fetchWithTimeout(abs(entry.u), FETCH_TIMEOUT_MS);
      if (!res.ok) { const e = new Error('HTTP ' + res.status + ' for ' + entry.u); e.noRetry = true; throw e; }
      if (res.headers.get('set-cookie')) { const e = new Error('refusing Set-Cookie response for ' + entry.u); e.noRetry = true; throw e; }
      const buf = await res.clone().arrayBuffer();
      if ((await sha256Hex(buf)) !== entry.h) { const e = new Error('hash mismatch for ' + entry.u); e.noRetry = true; throw e; }
      ledgerAdd(entry.g === 'optional' || entry.g === 'anatomy' ? 'packs' : 'update', entry.s || buf.byteLength);
      return res;
    } catch (e) {
      lastErr = e;
      if (e && e.noRetry) break; // v5.364: HTTP/hash failure will not heal in 500ms; retrying only burns data
      if (i < FETCH_RETRIES - 1) await new Promise((r) => setTimeout(r, 500 * (i + 1) * (i + 1)));
    }
  }
  throw lastErr || new Error('fetch failed for ' + entry.u);
}
// Find a hash-verified copy in any existing apex cache (resume + reuse).
async function findReusable(entry) {
  const keys = await caches.keys();
  for (const k of keys) {
    if (!k.startsWith('apex-')) continue;
    const c = await caches.open(k);
    const hit = await c.match(abs(entry.u), { ignoreSearch: true });
    if (hit && (await responseMatches(hit, entry.h))) return hit;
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
    if (!k.startsWith('apex-shell-')) continue;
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
async function installAll() {
  const stats = { reused: 0, downloaded: 0, bytes: 0, optionalMissing: [], anatomyMissing: [], anatomyPresent: 0, anatomyTotal: 0 };
  const required = PRECACHE.filter((e) => e.g === 'shell' || e.g === 'critical');
  const optional = PRECACHE.filter((e) => e.g === 'optional');
  const anatomy = PRECACHE.filter((e) => e.g === 'anatomy');
  try {
    for (const e of required) await ensureEntry(e, stats);
  } catch (err) {
    // Roll back the partial new version; the running version is untouched.
    // v5.388: only the versioned shell+critical are rolled back — the
    // stable optional/meta caches belong to every version and must
    // survive a failed install.
    await Promise.all([CACHES.shell, CACHES.critical].map((k) => caches.delete(k).catch(() => {})));
    throw err;
  }
  stats.optionalMigrated = await migrateOptionalToStable().catch(() => 0);
  // v5.364 data fix (Fariss): install downloads ONLY shell+critical
  // (~4.1MB). Optional (~7.1MB) + anatomy (~15.7MB) are deferred to the
  // page's apex-cache-optional / apex-cache-anatomy messages, which the
  // page already sends on load/controllerchange UNLESS saveData/2g.
  // Previously install pulled all ~27MB even on a frugal connection, and
  // every update re-walked the whole set. Hash-reuse still applies when
  // the deferred pass runs, so updates download only changed files and
  // the anatomy cache survives untouched.
  stats.deferredOptional = optional.length;
  stats.deferredAnatomy = anatomy.length;
  const ast = await anatomyStatus();
  stats.anatomyMissing = ast.missing;
  stats.anatomyTotal = ast.total;
  stats.anatomyPresent = ast.present;
  const meta = await caches.open(CACHES.shell);
  await meta.put(abs('./__apex_update_status__'), new Response(JSON.stringify({ version: SW_VERSION, ...stats }), { headers: { 'Content-Type': 'application/json' } }));
  return stats;
}
async function verifyRequired() {
  for (const e of PRECACHE) {
    if (e.g !== 'shell' && e.g !== 'critical') continue;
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
    await installAll();
    // First install: activate now.
    if (!self.registration.active) { await self.skipWaiting(); return; }
    // Update: announce to open pages; hold only if a banner-capable
    // page asks. Old pages (v5.254/v5.255 without this handshake reply)
    // and the no-client case fall through to self-activation, so an
    // installed old version can never deadlock in `waiting` again.
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (!clients.length) { await self.skipWaiting(); return; }
    for (const c of clients) { try { c.postMessage({ type: 'apex-update-ready', version: SW_VERSION }); } catch (err) {} }
    const held = await waitForHold(4000);
    if (!held) { await self.skipWaiting(); return; }
    // Held for banner: never wait forever (Fariss stuck on v5.290). If no
    // tap within 90s, self-activate; page reloads on controllerchange.
    setTimeout(() => { self.skipWaiting().catch(() => {}); }, 90000);
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const complete = await verifyRequired();
    if (complete) {
      const keep = new Set([...Object.values(CACHES), META_CACHE, ANATOMY_CACHE, SHARE_CACHE, ...LIVING_KEEP]);
      const keys = await caches.keys();
      // v5.329: delete EVERY old apex-* cache (old anatomy/living/shell),
      // not just shell/critical/optional — the old regex never matched
      // apex-anatomy-*/apex-living-*, so stale anatomy caches piled up
      // and caches.match() could serve old anatomy over the new.
      await Promise.all(keys
        .filter((k) => k.indexOf('apex-') === 0 && !keep.has(k))
        .map((k) => caches.delete(k)));
      // v5.399: the two games + legacy apex-mindmap.js were removed; their files live in the
      // STABLE optional cache, which activate otherwise keeps forever.
      // Prune exactly the removed paths (apex-battle.js + apex-mindmap.js + game/*);
      // anatomy and every other cache are untouched.
      try {
        const opt = await caches.open(CACHES.optional);
        const optKeys = await opt.keys();
        await Promise.all(optKeys
          .filter((r) => { const p = new URL(r.url).pathname; return p.endsWith('/apex-battle.js') || p.endsWith('/apex-mindmap.js') || p.endsWith('/apex-run.js') || p.endsWith('/build-run.js') || p.indexOf('/game/') !== -1; })
          .map((r) => opt.delete(r)));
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
    const p = cacheOptionalMisses(!!(e.data && e.data.verifyOnly));
    if (e.ports && e.ports[0]) e.waitUntil(p.then((s) => e.ports[0].postMessage(s)).catch((err) => e.ports[0].postMessage({ error: String((err && err.message) || err) })));
    else e.waitUntil(p);
  }
  if (t === 'apex-cache-anatomy') e.waitUntil(downloadAnatomyMissing(false, !!(e.data && e.data.verifyOnly)));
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
      e.ports[0].postMessage(r ? await r.json() : { version: SW_VERSION });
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
      if (hit) return hit; // cache-first (v5.224 behaviour): zero network for cached anatomy; updates arrive hash-verified via cacheAnatomyCore on every load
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
        const anyHit = await caches.match(r, { ignoreSearch: true });
        if (anyHit) return anyHit;
        try {
          const res = await fetchVerified(pEntry);
          e.waitUntil(taggedPut(pc, abs(pEntry.u), res.clone(), pEntry.h).catch(() => {}));
          return res;
        } catch (err) { return phit || Response.error(); }
      }
      if (r.mode !== 'navigate') {
        const anyHit2 = await caches.match(r, { ignoreSearch: true });
        if (anyHit2) return anyHit2;
      }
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
  const entry = byPath.get(u.pathname);
  e.respondWith((async () => {
    // v5.301: a navigate to a precached standalone page (mind-studio.html
    // in its iframe / full-screen tab) must serve THAT page, not the APEX
    // shell — Fariss saw the APEX home duplicated inside Mind Studio.
    if (r.mode === 'navigate' && entry && entry.u.endsWith('.html') && entry.u !== './index.html') {
      const cache = await caches.open(CACHES[entry.g] || CACHES.optional);
      const hit = await cache.match(abs(entry.u), { ignoreSearch: true });
      if (hit && (await responseMatches(hit, entry.h))) return hit;
      try {
        const res = await fetchVerified(entry);
        e.waitUntil(taggedPut(cache, abs(entry.u), res.clone(), entry.h).catch(() => {}));
        return res;
      } catch (err) { return hit || Response.error(); }
    }
    if (r.mode === 'navigate') {
      const shell = await caches.open(CACHES.shell);
      const hit = await shell.match(abs('./index.html'));
      if (hit) return hit; // cache-first shell: instant open, updates install atomically aside
      const donor = await findReusable({ u: './index.html', h: (PRECACHE.find((x) => x.u === './index.html') || {}).h || '' });
      if (donor) return donor;
      try {
        const res = await fetch(r, { cache: 'no-cache' });
        if (cacheable(res)) e.waitUntil(shell.put(abs('./index.html'), res.clone()).catch(() => {}));
        return res;
      } catch (err) { return Response.error(); }
    }
    if (entry) {
      const cache = await caches.open(CACHES[entry.g] || CACHES.optional);
      const hit = await cache.match(abs(entry.u), { ignoreSearch: true });
      if (hit && (await responseMatches(hit, entry.h))) return hit;
      // Missing or poisoned: repair from network, verify before storing.
      try {
        const res = await fetchVerified(entry);
        e.waitUntil(taggedPut(cache, abs(entry.u), res.clone(), entry.h).catch(() => {}));
        return res;
      } catch (err) { return hit || Response.error(); }
    }
    // Unversioned static assets: cache-first + background revalidation.
    if (/\.(png|svg|ico|json|css|woff2?)$/.test(u.pathname)) {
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
