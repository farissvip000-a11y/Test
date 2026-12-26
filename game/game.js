/* APEX MCQ — معركة معرفة طبية 3D
   Castle Knight ضد أعداء يتبدلون حسب المرحلة + زعيم كل 5 مراحل.
   إجابة صحيحة = هجوم البطل، خطأ/انتهاء وقت = هجوم العدو + شرح فوري.
   النماذج: vinish.dev (CC BY 4.0) — مضغوطة meshopt+webp، تُحمَّل lazy.
   المحرك: three 0.160 من ./vendor/ — كل الاستيرادات محلية. */
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/meshopt_decoder.module.js';
import { BANK } from './questions.js';

/* ================= الإعداد ================= */
const MODEL_BASE = './models/opt/';
const HERO_MODEL = 'castle-knight';
/* أسماء الحركات الفعلية مفحوصة من ملفات GLB نفسها (2026-12-25).
   idle/attack/hit/death/victory لكل نموذج، مع بدائل احتياطية. */
const FIGHTERS = {
  'castle-knight':    { ar: 'فارس القلعة',        idle: ['Sword Idle', 'Idle'], attack: ['Sword Slash', 'Sword Thrust'], hit: ['Hit'], death: ['Death'], victory: ['Victory'], block: ['Sword Block'], height: 1.9 },
  'skeleton-warrior': { ar: 'المحارب الهيكلي',    idle: ['Idle'], attack: ['Sword Chop', 'Sword Swing'], hit: ['Hit'], death: ['Death'], victory: ['Battle Cry'] },
  'zombie':           { ar: 'الزومبي',            idle: ['Idle'], attack: ['Claw Swipes', 'Grab and Bite'], hit: ['Hit'], death: ['Death'], victory: ['Groan'] },
  'vampire':          { ar: 'مصّاص الدماء',       idle: ['Idle'], attack: ['Claw Swipes'], hit: ['Hit'], death: ['Death'], victory: ['Spread Cape', 'Hiss'] },
  'mummy':            { ar: 'المومياء',           idle: ['Idle'], attack: ['Grab Left and Right', 'Double Slam', 'Whip Bandage'], hit: ['Hit'], death: ['Death'], victory: ['Moan'] },
  'ghost-knight':     { ar: 'الفارس الشبح',       idle: ['Hover'], attack: ['Sword Chop', 'Wide Sword Swing'], hit: ['Hit'], death: ['Fade Away'], victory: ['Ghostly Howl'] },
  'giant-spider':     { ar: 'العنكبوت العملاق',   idle: ['Idle'], attack: ['Bite', 'Leg Stab'], hit: ['Hit'], death: ['Death'], victory: ['Rear Up'] },
  'bone-colossus':    { ar: 'عملاق العظام',       idle: ['Idle'], attack: ['Ground Slam', 'Claw Swipes', 'Stomp'], hit: ['Hit'], death: ['Death'], victory: ['Roar'] }
};
const ENEMY_CYCLE = ['skeleton-warrior', 'zombie', 'vampire', 'mummy', 'ghost-knight', 'giant-spider'];
const BOSS_MODEL = 'bone-colossus';
const WORLDS = [
  { name: 'وادي العظام',   sub: 'الجهاز العضلي الهيكلي', sky: 0x0b1e3a, fog: 0x0d2440, ground: 0x1c2b45, ring: 0xc9a24b, light: 0xbfd4ff },
  { name: 'غابة الأعصاب',  sub: 'الجهاز العصبي',         sky: 0x06231c, fog: 0x0a2e24, ground: 0x14302a, ring: 0x2dd4bf, light: 0xc8ffe9 },
  { name: 'بركان القلب',   sub: 'القلب والأوعية',        sky: 0x2a0d14, fog: 0x38121c, ground: 0x33161d, ring: 0xe05252, light: 0xffd9c4 },
  { name: 'مدينة الدماغ',  sub: 'الدماغ والحواس',        sky: 0x180f33, fog: 0x201545, ground: 0x211a42, ring: 0x9a7bff, light: 0xdccfff },
  { name: 'قمة APEX',      sub: 'الاختبار الشامل',       sky: 0x0a1830, fog: 0x10233f, ground: 0x1a2a47, ring: 0xe6c877, light: 0xfff0cf }
];
const STAGES_PER_WORLD = 5;
const TOTAL_STAGES = WORLDS.length * STAGES_PER_WORLD; // 25
const SAVE_KEY = 'apex.mcq.game.v1';

const stageInfo = (stage) => {
  const boss = stage % STAGES_PER_WORLD === 0;
  const world = WORLDS[Math.min(WORLDS.length - 1, Math.floor((stage - 1) / STAGES_PER_WORLD))];
  const model = boss ? BOSS_MODEL : ENEMY_CYCLE[(stage - 1) % ENEMY_CYCLE.length];
  return { stage, boss, world, model, enemyAr: FIGHTERS[model].ar };
};
const enemyMaxHp = (stage, boss) => Math.round((55 + stage * 16) * (boss ? 2.1 : 1));
const enemyDamage = (stage, boss) => Math.round(7 + stage * 1.1 + (boss ? 7 : 0));
const questionSeconds = (stage) => Math.max(18, 32 - Math.floor((stage - 1) / STAGES_PER_WORLD) * 3);

/* ================= الحفظ المحلي ================= */
const defaultSave = () => ({ unlocked: 1, stage: 1, coins: 0, xp: 0, level: 1, wins: 0,
  answered: 0, correct: 0, bestCombo: 0, bestScore: 0, cleared: {} });
let S = (() => { try { return Object.assign(defaultSave(), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); }
  catch (e) { return defaultSave(); } })();
const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} };
const heroMaxHp = () => 120 + (S.level - 1) * 12;
const heroDamage = (combo) => 15 + combo * 2 + (S.level - 1);

/* ================= أدوات ================= */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let toastTimer = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 3200); }
function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
  window.scrollTo(0, 0);
}

/* ================= أسئلة فارس من IndexedDB (نفس نمط apex-battle) ================= */
function mapUserQuestion(q) {
  if (!q || !q.text) return null;
  if (q.type === 'tf') return { id: q.id, text: q.text, options: ['صح', 'خطأ'],
    correct: (q.correct === true || q.correct === 0 ||
      (q.answers && /true|صح/i.test(String(q.answers[0])))) ? 0 : 1,
    explanation: q.explanation || '', src: 'أسئلتك' };
  if (q.type === 'mcq' && Array.isArray(q.options) && q.options.filter(Boolean).length >= 2) {
    const opts = q.options.map(String);
    let ci = (q.correct != null ? q.correct :
      (q.correctIndex != null ? q.correctIndex : q.answerIndex)) | 0;
    if (ci < 0 || ci >= opts.length) ci = 0;
    return { id: q.id, text: q.text, options: opts, correct: ci,
      explanation: q.explanation || '', src: 'أسئلتك من ملفاتك' };
  }
  return null;
}
async function userQuestions() {
  /* 1) نفس نمط apex-battle: وحدة قاعدة بيانات APEX إن كانت محمّلة في الصفحة */
  try {
    const db = window.__r && window.__r('js/database/db.js');
    if (db && db.getAll) {
      const qs = await db.getAll('questions');
      const mapped = (qs || []).map(mapUserQuestion).filter(Boolean);
      if (mapped.length) return mapped;
    }
  } catch (e) { /* نتابع للطريقة الثانية */ }
  /* 2) تعداد قواعد IndexedDB الموجودة فعلًا والبحث عن مخزن questions —
        لا ننشئ أي قاعدة جديدة. */
  try {
    if (!window.indexedDB || !indexedDB.databases) return [];
    const dbs = await indexedDB.databases();
    for (const info of dbs) {
      if (!info.name) continue;
      const found = await new Promise((resolve) => {
        const req = indexedDB.open(info.name);
        req.onerror = () => resolve([]);
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('questions')) { db.close(); resolve([]); return; }
          try {
            const getAll = db.transaction('questions', 'readonly')
              .objectStore('questions').getAll();
            getAll.onsuccess = () => { const r = getAll.result || []; db.close(); resolve(r); };
            getAll.onerror = () => { db.close(); resolve([]); };
          } catch (e) { db.close(); resolve([]); }
        };
      });
      const mapped = found.map(mapUserQuestion).filter(Boolean);
      if (mapped.length) return mapped;
    }
  } catch (e) { /* لا أسئلة خاصة — البنك المدمج يكفي */ }
  return [];
}

/* ================= مشهد Three.js ================= */
let renderer = null, scene = null, camera = null, clock = null;
let arenaLights = {}, groundMat = null, ringMat = null, pillars = [];
let rafId = 0, shakeAmp = 0;
const tweens = [];
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const modelCache = new Map(); // name -> Promise<gltf>  (lazy: لا يُحمَّل إلا عند الحاجة)

function loadModel(name, onProgress) {
  if (!modelCache.has(name)) {
    const url = MODEL_BASE + name + '.glb';
    const p = new Promise((resolve, reject) => {
      loader.load(url, resolve, (ev) => {
        if (onProgress && ev.total) onProgress(ev.loaded / ev.total);
      }, reject);
    });
    p.catch(() => modelCache.delete(name)); // فشل التحميل لا يُخزَّن — يمكن إعادة المحاولة
    modelCache.set(name, p);
  }
  return modelCache.get(name);
}

function initThree() {
  if (renderer) return;
  const canvas = $('arena');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1e3a);
  scene.fog = new THREE.Fog(0x0d2440, 14, 34);
  camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
  camera.position.set(0, 2.35, 7.6);
  camera.lookAt(0, 1.15, 0);
  clock = new THREE.Clock();

  /* إضاءة: محيطة + رئيسية بظلال + حافة ملونة + نقطية دافئة */
  arenaLights.ambient = new THREE.HemisphereLight(0xdfe9ff, 0x1a2438, 0.85);
  scene.add(arenaLights.ambient);
  arenaLights.key = new THREE.DirectionalLight(0xbfd4ff, 2.4);
  arenaLights.key.position.set(4.5, 7, 5);
  arenaLights.key.castShadow = true;
  arenaLights.key.shadow.mapSize.set(1024, 1024);
  arenaLights.key.shadow.camera.left = -6; arenaLights.key.shadow.camera.right = 6;
  arenaLights.key.shadow.camera.top = 6; arenaLights.key.shadow.camera.bottom = -4;
  arenaLights.key.shadow.bias = -0.0004;
  scene.add(arenaLights.key);
  arenaLights.rim = new THREE.DirectionalLight(0xc9a24b, 1.1);
  arenaLights.rim.position.set(-5, 3.5, -4);
  scene.add(arenaLights.rim);
  arenaLights.glow = new THREE.PointLight(0xc9a24b, 12, 12, 1.8);
  arenaLights.glow.position.set(0, 2.6, 2.2);
  scene.add(arenaLights.glow);

  /* أرضية الساحة: قرص حجري + حلقة مضيئة + شبكة خفيفة */
  groundMat = new THREE.MeshStandardMaterial({ color: 0x1c2b45, roughness: 0.92, metalness: 0.05 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(9, 48), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(3.6, 48),
    new THREE.MeshStandardMaterial({ color: 0x24365a, roughness: 0.8, metalness: 0.12 }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.012; disc.receiveShadow = true;
  scene.add(disc);
  ringMat = new THREE.MeshBasicMaterial({ color: 0xc9a24b });
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.52, 3.64, 64), ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
  scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.2, 48),
    new THREE.MeshBasicMaterial({ color: 0x8fa5cc, transparent: true, opacity: 0.35 }));
  ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.018;
  scene.add(ring2);

  /* أعمدة خلفية تعطي عمقًا */
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x141f38, roughness: 0.95 });
  for (let i = 0; i < 7; i++) {
    const h = 3.2 + (i % 3) * 1.1;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.55, h, 0.55), pillarMat);
    const ang = Math.PI * (0.72 + i * 0.093);
    p.position.set(Math.cos(ang) * 8.2, h / 2, Math.sin(ang) * 8.2 - 2.4);
    p.castShadow = true; p.receiveShadow = true;
    scene.add(p); pillars.push(p);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.75), ringMat);
    cap.position.set(p.position.x, h + 0.08, p.position.z);
    scene.add(cap); pillars.push(cap);
  }

  /* جسيمات غبار مضيئة */
  const dustGeo = new THREE.BufferGeometry();
  const N = 260, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 16;
    pos[i * 3 + 1] = Math.random() * 5;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xe6c877, size: 0.045, transparent: true, opacity: 0.55, depthWrite: false }));
  dust.name = 'dust';
  scene.add(dust);

  resizeArena();
  window.addEventListener('resize', resizeArena);
}

function resizeArena() {
  if (!renderer) return;
  const canvas = $('arena');
  const w = canvas.clientWidth || 800, h = canvas.clientHeight || 400;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

function applyWorldTheme(world) {
  if (!scene) return;
  scene.background.setHex(world.sky);
  scene.fog.color.setHex(world.fog);
  groundMat.color.setHex(world.ground);
  ringMat.color.setHex(world.ring);
  arenaLights.key.color.setHex(world.light);
  arenaLights.rim.color.setHex(world.ring);
  arenaLights.glow.color.setHex(world.ring);
}

/* مقاتل: مجموعة + خلّاط أنيميشن + crossfade سلس */
class Fighter {
  constructor(gltf, def) {
    this.def = def;
    this.group = new THREE.Group();
    this.inner = gltf.scene;
    this.group.add(this.inner);
    this.mixer = new THREE.AnimationMixer(this.inner);
    this.clips = new Map();
    (gltf.animations || []).forEach((c) => this.clips.set(c.name, c));
    this.current = null;
    this.materials = [];
    this.inner.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = false;
        o.frustumCulled = false; // هياكل عظمية متحركة — لا تقصّها خطأً
        if (o.material) {
          o.material = o.material.clone(); // نسخة خاصة لوميض الإصابة
          this.materials.push(o.material);
        }
      }
    });
    this.normalize(def.height || 1.95);
  }
  normalize(targetHeight) {
    this.inner.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const tmp = new THREE.Box3();
    let any = false;
    this.inner.traverse((o) => {
      if (!o.isMesh) return;
      if (o.isSkinnedMesh && o.computeBoundingBox) {
        o.computeBoundingBox();
        if (o.boundingBox && !o.boundingBox.isEmpty()) {
          tmp.copy(o.boundingBox).applyMatrix4(o.matrixWorld);
          box.union(tmp); any = true; return;
        }
      }
      if (o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        box.union(tmp); any = true;
      }
    });
    if (!any || box.isEmpty()) return;
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = size.y > 0.01 ? targetHeight / size.y : 1;
    this.inner.scale.setScalar(scale);
    this.inner.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  }
  clipFor(kind) {
    const names = this.def[kind] || [];
    for (const n of names) if (this.clips.has(n)) return this.clips.get(n);
    return null;
  }
  play(kind, opts = {}) {
    const clip = this.clipFor(kind);
    if (!clip) return null;
    const action = this.mixer.clipAction(clip);
    const fade = opts.fade != null ? opts.fade : 0.22;
    action.reset();
    action.setLoop(opts.loop ? THREE.LoopRepeat : THREE.LoopOnce, opts.loop ? Infinity : 1);
    action.clampWhenFinished = !opts.loop;
    action.timeScale = opts.timeScale || 1;
    action.fadeIn(fade).play();
    if (this.current && this.current !== action) this.current.fadeOut(fade);
    this.current = action;
    if (opts.onDone) {
      const handler = (e) => {
        if (e.action === action) { this.mixer.removeEventListener('finished', handler); opts.onDone(); }
      };
      this.mixer.addEventListener('finished', handler);
    }
    return action;
  }
  idle() { this.play('idle', { loop: true, fade: 0.3 }); }
  flash(color = 0xff2222) {
    this.materials.forEach((m) => { if (m.emissive) { m.emissive.setHex(color); m.emissiveIntensity = 0.55; } });
    setTimeout(() => this.materials.forEach((m) => { if (m.emissive) m.emissiveIntensity = 0; }), 160);
  }
  update(dt) { this.mixer.update(dt); }
  dispose() {
    this.mixer.stopAllAction();
    this.materials.forEach((m) => m.dispose());
    if (this.group.parent) this.group.parent.remove(this.group);
  }
}

function tween(dur, onUpdate, onDone) {
  tweens.push({ t: 0, dur, onUpdate, onDone });
}
function renderLoop() {
  rafId = requestAnimationFrame(renderLoop);
  if (!renderer || !$('screen-battle').classList.contains('active')) return;
  const dt = Math.min(0.05, clock.getDelta());
  const t = clock.elapsedTime;
  if (battle) {
    if (battle.heroF) battle.heroF.update(dt);
    if (battle.enemyF) battle.enemyF.update(dt);
  }
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]; tw.t += dt;
    const k = Math.min(1, tw.t / tw.dur);
    tw.onUpdate(k);
    if (k >= 1) { tweens.splice(i, 1); if (tw.onDone) tw.onDone(); }
  }
  const dust = scene.getObjectByName('dust');
  if (dust) dust.rotation.y = t * 0.016;
  /* حركة كاميرا خفيفة + اهتزاز عند الضربات */
  shakeAmp *= Math.pow(0.0015, dt); if (shakeAmp < 0.001) shakeAmp = 0;
  camera.position.x = Math.sin(t * 0.32) * 0.22 + (Math.random() - 0.5) * shakeAmp;
  camera.position.y = 2.35 + Math.sin(t * 0.45) * 0.07 + (Math.random() - 0.5) * shakeAmp * 0.7;
  camera.lookAt(0, 1.15, 0);
  renderer.render(scene, camera);
}

/* هجوم بصري: اندفاع نحو الخصم + حركة الهجوم ثم عودة */
function visualAttack(attacker, defender, homeX, dirSign, done) {
  const g = attacker.group;
  const lungeX = homeX + dirSign * 1.55;
  attacker.play('attack', { timeScale: 1.15 });
  tween(0.34, (k) => { g.position.x = homeX + (lungeX - homeX) * (k * k); }, () => {
    if (defender) defender.flash();
    shakeAmp = Math.max(shakeAmp, 0.16);
    tween(0.42, (k) => { g.position.x = lungeX + (homeX - lungeX) * (1 - (1 - k) * (1 - k)); }, () => {
      g.position.x = homeX;
      attacker.idle();
      if (done) done();
    });
  });
}
function damageNumber(text, side, cls) {
  const wrap = $('arena-wrap');
  const el = document.createElement('div');
  el.className = 'dmg-num' + (cls ? ' ' + cls : '');
  el.textContent = text;
  el.style.top = (30 + Math.random() * 14) + '%';
  el.style[side === 'enemy' ? 'left' : 'right'] = (16 + Math.random() * 10) + '%';
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

/* ================= المعركة ================= */
let battle = null;
const HERO_X = -1.75, ENEMY_X = 1.75;

async function startBattle(stage) {
  const info = stageInfo(stage);
  S.stage = stage; save();
  showScreen('screen-battle');
  initThree();
  resizeArena();
  applyWorldTheme(info.world);
  if (!rafId) renderLoop();

  $('battle-stage').textContent = 'المرحلة ' + stage + ' — ' + info.world.name +
    (info.boss ? ' · زعيم' : '');
  $('enemy-name').textContent = info.enemyAr + (info.boss ? ' (زعيم)' : '');
  $('q-text').textContent = 'جارٍ تجهيز المعركة…';
  $('q-opts').innerHTML = '';
  $('q-explain').className = 'explain';
  $('q-actions').style.display = 'none';
  const veil = $('loading-veil');
  veil.classList.add('on');
  $('loading-text').textContent = 'تحميل المقاتلين…';
  $('load-fill').style.width = '4%';

  /* تنظيف معركة سابقة */
  if (battle) {
    clearInterval(battle.timerId);
    if (battle.heroF) battle.heroF.dispose();
    if (battle.enemyF) battle.enemyF.dispose();
  }
  battle = { info, heroHp: heroMaxHp(), heroMax: heroMaxHp(),
    enemyHp: enemyMaxHp(stage, info.boss), enemyMax: enemyMaxHp(stage, info.boss),
    combo: 0, score: 0, qIndex: 0, pool: [], q: null, locked: true,
    timerId: 0, left: 0, total: questionSeconds(stage), heroF: null, enemyF: null, over: false };
  updateHud();

  const progress = (frac) => { $('load-fill').style.width = Math.round(4 + frac * 92) + '%'; };
  try {
    const [heroGltf, enemyGltf, uq] = await Promise.all([
      loadModel(HERO_MODEL, progress),
      loadModel(info.model, progress),   // lazy: نموذج عدو هذه المرحلة فقط
      userQuestions()
    ]);
    if (!battle || battle.info.stage !== stage) return; // انسحب أثناء التحميل
    battle.pool = shuffle(uq.concat(BANK));
    battle.userCount = uq.length;

    const heroF = new Fighter(heroGltf, FIGHTERS[HERO_MODEL]);
    heroF.group.position.set(HERO_X, 0, 0);
    heroF.group.rotation.y = 0.92; // ثلاثة أرباع نحو العدو والكاميرا
    scene.add(heroF.group);
    heroF.idle();
    battle.heroF = heroF;

    const enemyDef = Object.assign({}, FIGHTERS[info.model],
      { height: info.boss ? 2.65 : (info.model === 'giant-spider' ? 1.35 : 2.0) });
    const enemyF = new Fighter(enemyGltf, enemyDef);
    enemyF.group.position.set(ENEMY_X, 0, 0);
    enemyF.group.rotation.y = -0.92;
    scene.add(enemyF.group);
    enemyF.idle();
    battle.enemyF = enemyF;

    veil.classList.remove('on');
    if (uq.length) toast('تم دمج ' + uq.length + ' من أسئلتك الخاصة مع بنك APEX');
    nextQuestion();
  } catch (err) {
    console.error(err);
    $('loading-text').innerHTML = 'تعذّر تحميل النماذج ثلاثية الأبعاد.<br>' +
      'تأكد أن اللعبة تُفتح عبر خادم محلي (لا ملف مباشر) وأن مجلد models موجود بجانبها.';
    $('load-fill').style.width = '0%';
    toast('فشل تحميل النموذج — راجع الاتصال/المسارات');
  }
}

function updateHud() {
  if (!battle) return;
  $('hero-hp-fill').style.width = Math.max(0, battle.heroHp / battle.heroMax * 100) + '%';
  $('enemy-hp-fill').style.width = Math.max(0, battle.enemyHp / battle.enemyMax * 100) + '%';
  $('hero-hp-num').textContent = Math.max(0, battle.heroHp) + ' / ' + battle.heroMax;
  $('enemy-hp-num').textContent = Math.max(0, battle.enemyHp) + ' / ' + battle.enemyMax;
  $('battle-score').textContent = 'النقاط: ' + battle.score;
  $('battle-qcount').textContent = 'سؤال ' + (battle.qIndex + 1);
  const cb = $('combo-badge');
  if (battle.combo >= 2) { cb.textContent = 'سلسلة ×' + battle.combo; cb.classList.add('on'); }
  else cb.classList.remove('on');
}

function nextQuestion() {
  if (!battle || battle.over) return;
  if (battle.qIndex >= battle.pool.length) { battle.pool = shuffle(battle.pool); battle.qIndex = 0; }
  const q = battle.pool[battle.qIndex++];
  battle.q = q; battle.locked = false;
  battle.total = questionSeconds(battle.info.stage);
  battle.left = battle.total;
  $('q-src').textContent = q.src || 'بنك APEX الطبي';
  $('q-text').textContent = q.text;
  $('q-explain').className = 'explain';
  $('q-actions').style.display = 'none';
  const order = shuffle(q.options.map((_, i) => i));
  const optsEl = $('q-opts');
  optsEl.innerHTML = '';
  const letters = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
  order.forEach((oi, pos) => {
    const b = document.createElement('button');
    b.className = 'opt'; b.dir = 'auto'; b.dataset.oi = oi;
    b.textContent = letters[pos] + '. ' + q.options[oi];
    b.onclick = () => answer(oi, b);
    optsEl.appendChild(b);
  });
  updateHud();
  startTimer();
}

function startTimer() {
  clearInterval(battle.timerId);
  const tick = () => {
    if (!battle || battle.locked) return;
    battle.left -= 0.1;
    const frac = Math.max(0, battle.left / battle.total);
    $('timer-fill').style.width = (frac * 100) + '%';
    $('timer-wrap').classList.toggle('low', battle.left <= 6);
    $('q-timer-num').textContent = Math.ceil(Math.max(0, battle.left)) + ' ث';
    if (battle.left <= 0) { clearInterval(battle.timerId); answer(-1, null); }
  };
  $('timer-fill').style.width = '100%';
  $('q-timer-num').textContent = battle.total + ' ث';
  battle.timerId = setInterval(tick, 100);
}

function answer(oi, btn) {
  if (!battle || battle.locked || battle.over) return;
  battle.locked = true;
  clearInterval(battle.timerId);
  const q = battle.q;
  const right = oi === q.correct;
  S.answered++;
  document.querySelectorAll('#q-opts .opt').forEach((b) => {
    b.disabled = true;
    if (+b.dataset.oi === q.correct) b.classList.add('right');
    else if (b === btn) b.classList.add('wrong');
  });

  let msg = '';
  if (right) {
    S.correct++;
    battle.combo++;
    S.bestCombo = Math.max(S.bestCombo, battle.combo);
    const critChance = Math.min(0.32, 0.08 + battle.combo * 0.03);
    const crit = Math.random() < critChance;
    let dmg = heroDamage(battle.combo);
    if (crit) dmg *= 2;
    battle.enemyHp -= dmg;
    const pts = Math.round(100 + battle.left * 5 + battle.combo * 20) * (crit ? 2 : 1);
    battle.score += pts;
    const coins = 6 + battle.combo * 2;
    S.coins += coins;
    S.xp += 10 + battle.combo * 2;
    msg = 'إجابة صحيحة — ضربة بقوة ' + dmg + (crit ? ' (ضربة قاضية!)' : '') +
      ' · +' + pts + ' نقطة · +' + coins + ' عملة';
    visualAttack(battle.heroF, battle.enemyF, HERO_X, +1, () => {
      if (battle && !battle.over && battle.enemyHp > 0) battle.enemyF.play('hit', { fade: 0.08,
        onDone: () => { if (battle && !battle.over) battle.enemyF.idle(); } });
    });
    damageNumber('-' + dmg, 'enemy', crit ? 'crit' : '');
  } else {
    battle.combo = 0;
    const dmg = enemyDamage(battle.info.stage, battle.info.boss);
    battle.heroHp -= dmg;
    msg = (oi < 0 ? 'انتهى الوقت! ' : 'إجابة غير صحيحة. ') +
      battle.info.enemyAr + ' يهاجمك بقوة ' + dmg + '. الصحيحة: ' + q.options[q.correct];
    visualAttack(battle.enemyF, battle.heroF, ENEMY_X, -1, () => {
      if (battle && !battle.over && battle.heroHp > 0) battle.heroF.play('hit', { fade: 0.08,
        onDone: () => { if (battle && !battle.over) battle.heroF.idle(); } });
    });
    damageNumber('-' + dmg, 'hero', 'hurt');
  }

  const newLevel = 1 + Math.floor(S.xp / 250);
  if (newLevel > S.level) { S.level = newLevel; msg += ' · ارتقيت إلى المستوى ' + newLevel + '!'; }
  save();
  updateHud();

  const ex = $('q-explain');
  ex.className = 'explain on ' + (right ? 'good' : 'bad');
  ex.innerHTML = '<b>' + esc(msg) + '</b>' +
    (q.explanation ? '<br>الشرح: ' + esc(q.explanation) : '');
  const nextBtn = $('btn-next');
  nextBtn.textContent = battle.enemyHp <= 0 ? 'إنهاء المعركة — نصر'
    : battle.heroHp <= 0 ? 'إنهاء المعركة' : 'السؤال التالي';
  $('q-actions').style.display = 'flex';
  nextBtn.onclick = () => {
    if (battle.enemyHp <= 0) return victory();
    if (battle.heroHp <= 0) return defeat();
    nextQuestion();
  };
  ex.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function endBattleCleanup() {
  if (battle) clearInterval(battle.timerId);
}
function victory() {
  if (!battle) return;
  battle.over = true;
  endBattleCleanup();
  const stage = battle.info.stage;
  const reward = 40 + stage * 10 + (battle.info.boss ? 120 : 0);
  S.coins += reward;
  S.xp += 50 + stage * 5;
  S.wins++;
  S.cleared[stage] = true;
  if (stage >= S.unlocked && S.unlocked < TOTAL_STAGES) S.unlocked = stage + 1;
  if (stage < TOTAL_STAGES) S.stage = stage + 1;
  S.bestScore = Math.max(S.bestScore, battle.score);
  const newLevel = 1 + Math.floor(S.xp / 250);
  if (newLevel > S.level) S.level = newLevel;
  save();

  if (battle.enemyF) battle.enemyF.play('death', { fade: 0.15 });
  if (battle.heroF) setTimeout(() => { if (battle && battle.heroF) battle.heroF.play('victory', { fade: 0.25 }); }, 650);
  const score = battle.score, combo = S.bestCombo, bRef = battle;
  setTimeout(() => {
    if (battle !== bRef || !$('screen-battle').classList.contains('active')) return;
    showResult(true, 'انتصرت على ' + battle.info.enemyAr,
      'أكملت المرحلة ' + stage + ' في ' + battle.info.world.name + '.' +
      (stage < TOTAL_STAGES ? ' فُتحت المرحلة ' + Math.min(TOTAL_STAGES, stage + 1) + '.' : ' أكملت كل المراحل — أنت في قمة APEX!'),
      [['نقاط المعركة', score], ['المكافأة', reward + ' عملة'],
       ['أفضل سلسلة', '×' + combo], ['المستوى', S.level]],
      stage < TOTAL_STAGES ? stage + 1 : null);
  }, 2100);
}
function defeat() {
  if (!battle) return;
  battle.over = true;
  endBattleCleanup();
  S.bestScore = Math.max(S.bestScore, battle.score);
  save();
  if (battle.heroF) battle.heroF.play('death', { fade: 0.15 });
  if (battle.enemyF) setTimeout(() => { if (battle && battle.enemyF) battle.enemyF.play('victory', { fade: 0.25 }); }, 650);
  const stage = battle.info.stage, score = battle.score, bRef = battle;
  setTimeout(() => {
    if (battle !== bRef || !$('screen-battle').classList.contains('active')) return;
    showResult(false, 'سقط الفارس هذه المرة',
      'هزمك ' + battle.info.enemyAr + ' في المرحلة ' + stage +
      '. راجع الشروحات التي ظهرت لك وحاول مجددًا — تقدمك وعملاتك محفوظة.',
      [['نقاط المعركة', score], ['الدقة العامة',
        (S.answered ? Math.round(S.correct / S.answered * 100) : 0) + '%'],
       ['المستوى', S.level]],
      stage);
  }, 2100);
}
let resultNextStage = null;
function showResult(won, title, text, grid, nextStage) {
  resultNextStage = nextStage;
  $('result-title').textContent = title;
  $('result-text').textContent = text;
  $('result-grid').innerHTML = grid.map(([k, v]) =>
    '<div class="stat"><b>' + esc(v) + '</b><span>' + esc(k) + '</span></div>').join('');
  const btn = $('btn-result-next');
  btn.textContent = won ? (nextStage ? 'المرحلة التالية (' + nextStage + ')' : 'العب مرحلة من الخريطة')
    : 'حاول مجددًا — المرحلة ' + nextStage;
  showScreen('screen-result');
}

/* ================= الشاشات ================= */
function renderStart() {
  const acc = S.answered ? Math.round(S.correct / S.answered * 100) : 0;
  $('start-stats').innerHTML =
    [['المستوى', S.level], ['العملات', S.coins], ['الانتصارات', S.wins],
     ['الدقة', acc + '%'], ['أفضل سلسلة', '×' + S.bestCombo], ['أفضل نقاط', S.bestScore]]
    .map(([k, v]) => '<div class="stat"><b>' + esc(v) + '</b><span>' + esc(k) + '</span></div>').join('');
  const info = stageInfo(Math.min(S.stage, TOTAL_STAGES));
  $('btn-continue').textContent = 'العب المرحلة ' + Math.min(S.stage, TOTAL_STAGES) +
    ' — ' + info.world.name + ' ضد ' + info.enemyAr + (info.boss ? ' (زعيم)' : '');
}
function renderMap() {
  $('map-coins').textContent = 'العملات: ' + S.coins;
  $('map-level').textContent = 'المستوى ' + S.level;
  const wrap = $('worlds');
  wrap.innerHTML = '';
  WORLDS.forEach((world, wi) => {
    const sec = document.createElement('div');
    sec.className = 'world';
    sec.innerHTML = '<div class="world-head"><h3>' + esc(world.name) + '</h3><small>' +
      esc(world.sub) + '</small></div>';
    const grid = document.createElement('div');
    grid.className = 'stages';
    for (let i = 1; i <= STAGES_PER_WORLD; i++) {
      const stage = wi * STAGES_PER_WORLD + i;
      const info = stageInfo(stage);
      const locked = stage > S.unlocked;
      const done = !!S.cleared[stage];
      const b = document.createElement('button');
      b.className = 'stage' + (info.boss ? ' boss' : '') + (done ? ' done' : '');
      b.disabled = locked;
      b.innerHTML = '<div class="num">المرحلة ' + stage + (info.boss ? ' · زعيم' : '') + '</div>' +
        '<div class="enemy">' + (locked ? 'مقفلة' : esc(info.enemyAr)) + '</div>' +
        '<div class="meta">' + (locked ? 'أكمل المرحلة السابقة لفتحها'
          : done ? 'مكتملة — العبها مجددًا للتدريب'
          : 'صحة العدو ' + enemyMaxHp(stage, info.boss) + ' · ' + questionSeconds(stage) + ' ث/سؤال') + '</div>';
      b.onclick = () => startBattle(stage);
      grid.appendChild(b);
    }
    sec.appendChild(grid);
    wrap.appendChild(sec);
  });
}

/* ================= ربط الأزرار ================= */
$('btn-continue').onclick = () => startBattle(Math.min(S.stage, TOTAL_STAGES));
$('btn-map').onclick = () => { renderMap(); showScreen('screen-map'); };
$('btn-map-back').onclick = () => { renderStart(); showScreen('screen-start'); };
$('btn-reset').onclick = () => {
  if (confirm('تصفير كل التقدم والنقاط والمراحل المفتوحة؟')) {
    S = defaultSave(); save(); renderStart(); toast('تم تصفير التقدم');
  }
};
$('btn-flee').onclick = () => {
  endBattleCleanup();
  if (battle) { battle.over = true; }
  renderMap(); showScreen('screen-map');
};
$('btn-result-next').onclick = () => {
  if (resultNextStage) startBattle(resultNextStage);
  else { renderMap(); showScreen('screen-map'); }
};
$('btn-result-map').onclick = () => { renderMap(); showScreen('screen-map'); };
$('btn-result-home').onclick = () => { renderStart(); showScreen('screen-start'); };
document.addEventListener('visibilitychange', () => {
  if (clock) clock.getDelta(); // منع قفزة زمنية بعد العودة للتبويب
});

renderStart();

/* واجهة اختبار صغيرة (منطق فقط، بلا رسوم) */
window.__apexMcqTest = { BANK: BANK.length, TOTAL_STAGES, stageInfo, enemyMaxHp,
  enemyDamage, questionSeconds, mapUserQuestion, FIGHTERS, ENEMY_CYCLE, BOSS_MODEL };
