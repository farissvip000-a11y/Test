/* APEX 27 v10 — Musculoskeletal core (العضلي الهيكلي، درس فارس الحالي).
   Fariss 2026-12-29: «اعمل الموسكلو سكليتن لانهو درسنا حاليا» + التناسق
   أهم شيء + إعادة هيكلة من الصفر بدون حركات خيالية.
   Movement core = human-muscle-rig 1.2.0 (male): 328 structures,
   118 joints, one skinned body. Posing follows the upstream six rules
   (docs/integration/poses.md): ease joints, shoulder elevation driver,
   scapulohumeral rhythm (clavicle+scapula turn with a raised arm),
   clavicle follow, rider (keeps) joints. Angles clamp to joint limits.
   Z-Anatomy atlas (3,398) stays for full exploration; this is the
   coordinated musculoskeletal movement core. Model+metadata load on
   demand only (~3.9MB once measured, tendon diagnostics only,
   then cached offline); shell update small.
   Licence: human-muscle-rig © 2026 Robin Neubauer, CC BY 4.0, adapted
   from BodyParts3D © DBCLS CC BY 4.0. Credit shown in the panel. */
(function () {
  'use strict';
  var BASE = 'anatomy/msk/';
  var GLB = BASE + 'human-muscle-rig.male.meshopt.glb';
  var META = BASE + 'human-muscle-rig.json';
  /* P0 (2026-12-29): measured binding data + canonical registry, one
     coordinate frame / ID space. Loaded on press with the model;
     a binding fetch failure degrades diagnostics only, never the model. */
  /* stage .54: only bindings actually used (tendon diagnostics);
     registry/vessel/nerve/organ/map/soft-tissue were downloaded and
     parsed for counting only (~4.5MB waste) — now lazy/not fetched. */
  var BINDING_FILES = {
    tendonPaths: BASE + 'tendon-glide-paths.json',
    elongation: BASE + 'elongation-limits.json'
  };
  var SIZE_MB = '3.9'; /* GLB 1.96 + meta .14 + tendon .61 + three 1.46, measured */
  var D2R = Math.PI / 180;
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  /* ---------- quaternion math (pure, testable) ---------- */
  function qAxis(axis, deg) {
    var l = Math.hypot(axis[0], axis[1], axis[2]) || 1;
    var s = Math.sin(deg * D2R / 2) / l;
    return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(deg * D2R / 2)];
  }
  function qMul(a, b) {
    return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
            a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
            a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
            a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
  }
  function qInv(q) { return [-q[0], -q[1], -q[2], q[3]]; }
  function qRot(q, v) {
    var x=q[0],y=q[1],z=q[2],w=q[3];
    var ix=w*v[0]+y*v[2]-z*v[1], iy=w*v[1]+z*v[0]-x*v[2],
        iz=w*v[2]+x*v[1]-y*v[0], iw=-x*v[0]-y*v[1]-z*v[2];
    return [ix*w+iw*-x+iy*-z-iz*-y, iy*w+iw*-y+iz*-x-ix*-z, iz*w+iw*-z+ix*-y-iy*-x];
  }
  function qSlerpId(q, t) { /* slerp(identity, q, t) */
    var w = clamp(q[3], -1, 1), ang = Math.acos(w);
    if (ang < 1e-6) return [q[0]*t, q[1]*t, q[2]*t, 1];
    var s = Math.sin(ang * t) / Math.sin(ang);
    return [q[0]*s, q[1]*s, q[2]*s, Math.cos(ang * t)];
  }
  function qArc(from, to) { /* shortest arc quaternion */
    var d = clamp(from[0]*to[0]+from[1]*to[1]+from[2]*to[2], -1, 1);
    var cx = from[1]*to[2]-from[2]*to[1], cy = from[2]*to[0]-from[0]*to[2],
        cz = from[0]*to[1]-from[1]*to[0];
    var q = [cx, cy, cz, 1 + d], l = Math.hypot(q[0],q[1],q[2],q[3]) || 1;
    return q.map(function (v) { return v / l; });
  }
  var IDENT = [0, 0, 0, 1];

  /* ---------- pose solver: named angles -> local joint quaternions ---------- */
  function solve(meta, anglesIn) {
    var joints = {}, order = [];
    meta.joints.forEach(function (j) { joints[j.name] = j; order.push(j.name); });
    var angles = {};
    Object.keys(anglesIn || {}).forEach(function (jn) {
      angles[jn] = {};
      Object.keys(anglesIn[jn]).forEach(function (dof) {
        var j = joints[jn]; if (!j || !j.dof[dof]) return;
        var v = +anglesIn[jn][dof] || 0;
        var lim = j.limits && j.limits[dof] && j.limits[dof].limit;
        if (lim) v = clamp(v, lim[0], lim[1]); /* impossible angle unrepresentable */
        angles[jn][dof] = v;
      });
    });
    function get(jn, dof) { return (angles[jn] && angles[jn][dof]) || 0; }
    function set(jn, dof, v) { (angles[jn] = angles[jn] || {})[dof] = v; }
    /* rule: drivers.with — shoulder elevation brings acromion level */
    ['_r', '_l'].forEach(function (s) {
      var e = get('shoulder' + s, 'elevation');
      if (e) set('acromion' + s, 'level', get('acromion' + s, 'level') - 0.85 * e);
    });
    function compose(jn) {
      var j = joints[jn]; if (!j) return IDENT.slice();
      var q = IDENT.slice();
      Object.keys(j.dof).forEach(function (dof) {
        var v = get(jn, dof);
        if (v) q = qMul(q, qAxis(j.dof[dof], v));
      });
      return q;
    }
    var local = {};
    order.forEach(function (jn) { local[jn] = compose(jn); });
    /* rule: scapulohumeral rhythm — girdle+acromion turn with raised arm,
       arm keeps the direction the pose gave it (clavicle/scapula move too) */
    var rhythm = meta.drivers && meta.drivers.shoulder_rhythm;
    ['_r', '_l'].forEach(function (s) {
      if (!rhythm) return;
      var armQ = compose('upper_arm' + s);
      var bone = (meta.armBone && meta.armBone['upper_arm' + s]) ||
        (s === '_r' ? [-0.181549,-0.982693,-0.036797] : [0.181549,-0.982693,-0.036797]);
      var dir = qRot(armQ, bone);
      var dot = clamp(dir[0]*bone[0] + dir[1]*bone[1] + dir[2]*bone[2], -1, 1);
      var a = Math.acos(dot) / D2R;
      var b = Math.asin(clamp(-dir[2], -1, 1)) / D2R;
      function r(x) { return clamp((x - rhythm.from) * rhythm.share, 0, rhythm.limit); }
      var t = r(a) - 2 * r(b);
      if (!t) return;
      set('girdle' + s, 'lift', get('girdle' + s, 'lift') + t * rhythm.split['girdle.lift']);
      set('acromion' + s, 'turn', get('acromion' + s, 'turn') + t * rhythm.split['acromion.turn']);
      local['girdle' + s] = compose('girdle' + s);
      local['acromion' + s] = compose('acromion' + s);
      var chain = qMul(qMul(qMul(local['girdle' + s], local['shoulder' + s]),
        local['acromion' + s]), local['scapula' + s]);
      local['upper_arm' + s] = qMul(qInv(chain), armQ);
    });
    /* rule: ease (in-between) joints take a share of their joint */
    order.forEach(function (jn) {
      var j = joints[jn];
      if (j.ease) local[jn] = qSlerpId(local[j.ease.of] || IDENT, j.ease.share);
    });
    /* world quaternions down the parent tree */
    function worldQuats() {
      var world = {}, pending = order.slice(), guard = 0;
      while (pending.length && guard++ < 200) {
        pending = pending.filter(function (jn) {
          var p = joints[jn].parent;
          if (p && !world[p]) return true;
          world[jn] = p ? qMul(world[p], local[jn]) : local[jn];
          return false;
        });
      }
      return world;
    }
    /* rule: clavicle follows the scapula/acromion meeting point */
    var follow = (meta.drivers && meta.drivers.follow) || [];
    follow.forEach(function (f) {
      ['_r', '_l'].forEach(function (s) {
        var jn = f.joint + s, of = f.of + s;
        if (!joints[jn] || !joints[of]) return;
        var world = worldQuats();
        var pt = f.point.slice(); if (s === '_l') pt[0] = -pt[0];
        var parent = joints[jn].parent;
        var origin = joints[parent].position;
        var rest = pt.map(function (v, i) { return v - origin[i]; });
        var rl = Math.hypot(rest[0], rest[1], rest[2]) || 1;
        rest = rest.map(function (v) { return v / rl; });
        /* point carried by the scapula chain above the clavicle parent */
        var moved = qRot(world[of], rest);
        var parentWorld = world[parent] || IDENT;
        var localDir = qRot(qInv(parentWorld), moved);
        local[jn] = qArc(rest, localDir);
      });
    });
    /* rule: rider (keeps) joints keep their named joint's orientation */
    var world2 = worldQuats();
    order.forEach(function (jn) {
      var j = joints[jn];
      if (!j.keeps) return;
      var pw = j.parent ? (world2[j.parent] || IDENT) : IDENT;
      local[jn] = qMul(qInv(pw), world2[j.keeps] || IDENT);
    });
    return { local: local, angles: angles };
  }

  /* ---------- musculoskeletal movements (ask-first menu) ---------- */
  /* angles: {jointBase: {dof: deg}} with _r/_l appended when sided.
     prime: structure groups highlighted as prime movers. */
  var MOVEMENTS = [
    { id:'sh-flex', ar:'ثني الكتف', en:'Shoulder flexion', sided:1,
      angles:{ upper_arm:{flexion:150} }, prime:['shoulders','chest'] },
    { id:'sh-abd', ar:'تبعيد الكتف', en:'Shoulder abduction', sided:1,
      angles:{ upper_arm:{abduction:150} }, prime:['shoulders','traps'] },
    { id:'sh-ext', ar:'بسط الكتف', en:'Shoulder extension', sided:1,
      angles:{ upper_arm:{flexion:-50} }, prime:['lats','triceps'] },
    { id:'scap-elev', ar:'رفع لوح الكتف', en:'Scapular elevation', sided:1,
      angles:{ shoulder:{elevation:20}, scapula:{elevation:15} }, prime:['traps','neck'] },
    { id:'el-flex', ar:'ثني المرفق', en:'Elbow flexion', sided:1,
      angles:{ forearm:{flexion:140} }, prime:['biceps'] },
    { id:'el-ext', ar:'بسط المرفق', en:'Elbow extension', sided:1,
      angles:{ upper_arm:{flexion:90}, forearm:{flexion:0} }, prime:['triceps'],
      from:{ upper_arm:{flexion:90}, forearm:{flexion:140} } },
    { id:'pron', ar:'كبّ الساعد', en:'Pronation', sided:1,
      angles:{ forearm:{flexion:90}, radius:{supination:-80} }, prime:['forearm_flexors'],
      from:{ forearm:{flexion:90}, radius:{supination:0} } },
    { id:'supi', ar:'استلقاء الساعد', en:'Supination', sided:1,
      angles:{ forearm:{flexion:90}, radius:{supination:0} }, prime:['biceps','forearm_extensors'],
      from:{ forearm:{flexion:90}, radius:{supination:-80} } },
    { id:'wr-flex', ar:'ثني الرسغ', en:'Wrist flexion', sided:1,
      angles:{ hand:{flexion:70} }, prime:['forearm_flexors'] },
    { id:'wr-ext', ar:'بسط الرسغ', en:'Wrist extension', sided:1,
      angles:{ hand:{flexion:-60} }, prime:['forearm_extensors'] },
    { id:'hip-flex', ar:'ثني الورك', en:'Hip flexion', sided:1,
      angles:{ thigh:{flexion:110}, shin:{flexion:40} }, prime:['hip_flexors','quads'] },
    { id:'hip-abd', ar:'تبعيد الورك', en:'Hip abduction', sided:1,
      angles:{ thigh:{abduction:40} }, prime:['hip_abductors','glutes'] },
    { id:'hip-ext', ar:'بسط الورك', en:'Hip extension', sided:1,
      angles:{ thigh:{flexion:-20} }, prime:['glutes','hamstrings'] },
    { id:'knee-flex', ar:'ثني الركبة', en:'Knee flexion', sided:1,
      angles:{ shin:{flexion:130} }, prime:['hamstrings'] },
    { id:'knee-ext', ar:'بسط الركبة', en:'Knee extension', sided:1,
      angles:{ thigh:{flexion:80}, shin:{flexion:0} }, prime:['quads'],
      from:{ thigh:{flexion:80}, shin:{flexion:90} } },
    { id:'ankle-dorsi', ar:'ثني الكاحل لأعلى', en:'Dorsiflexion', sided:1,
      angles:{ foot:{dorsiflexion:18} }, prime:['shins'] },
    { id:'ankle-plantar', ar:'ثني الكاحل لأسفل', en:'Plantarflexion', sided:1,
      angles:{ foot:{dorsiflexion:-45} }, prime:['calves'] },
    { id:'trunk-flex', ar:'ثني الجذع', en:'Trunk flexion', sided:0,
      angles:{ spine:{flexion:12}, pelvis:{flexion:25} }, prime:['abs','obliques'] },
    { id:'trunk-rot', ar:'تدوير الجذع', en:'Trunk rotation', sided:0,
      angles:{ spine:{rotation:3}, pelvis:{rotation:12} }, prime:['obliques'] },
    { id:'neck-flex', ar:'ثني الرقبة', en:'Neck flexion', sided:0,
      angles:{ neck:{flexion:12} }, prime:['neck'] },
    { id:'neck-rot', ar:'تدوير الرقبة', en:'Neck rotation', sided:0,
      angles:{ neck:{rotation:14} }, prime:['neck','traps'] }
  ];
  function expandAngles(spec, side) {
    var out = {};
    Object.keys(spec || {}).forEach(function (base) {
      if (base === 'spine') {
        ['spine_01','spine_02','spine_03','spine_04','spine_05'].forEach(function (jn) {
          out[jn] = Object.assign({}, spec[base]);
        });
      } else if (base === 'neck') {
        ['neck_01','neck_02','head'].forEach(function (jn) {
          out[jn] = Object.assign({}, spec[base]);
        });
      } else if (base === 'pelvis') out.pelvis = Object.assign({}, spec[base]);
      else out[base + (side === 'left' ? '_l' : '_r')] = Object.assign({}, spec[base]);
    });
    return out;
  }
  function lerpAngles(a, b, t) {
    var out = {}, keys = {};
    Object.keys(a || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(b || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (jn) {
      out[jn] = {};
      var dofs = {};
      Object.keys((a || {})[jn] || {}).forEach(function (d) { dofs[d] = 1; });
      Object.keys((b || {})[jn] || {}).forEach(function (d) { dofs[d] = 1; });
      Object.keys(dofs).forEach(function (d) {
        var va = ((a || {})[jn] || {})[d] || 0, vb = ((b || {})[jn] || {})[d] || 0;
        out[jn][d] = va + (vb - va) * t;
      });
    });
    return out;
  }

  var api = { solve: solve, MOVEMENTS: MOVEMENTS, expandAngles: expandAngles,
              lerpAngles: lerpAngles, qAxis: qAxis, qMul: qMul, qRot: qRot };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  window.ApexMskRig = api;
  api._state = function () { return state; };

  function movementExcursion(m) {
    var from = expandAngles(m.from || {}, 'right');
    var to = expandAngles(m.angles, 'right');
    var max = 0, keys = {};
    Object.keys(from).forEach(function (k) { keys[k] = 1; });
    Object.keys(to).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (jn) {
      var dofs = {};
      Object.keys(from[jn] || {}).forEach(function (d) { dofs[d] = 1; });
      Object.keys(to[jn] || {}).forEach(function (d) { dofs[d] = 1; });
      Object.keys(dofs).forEach(function (d) {
        max = Math.max(max, Math.abs(((to[jn] || {})[d] || 0) - ((from[jn] || {})[d] || 0)));
      });
    });
    return Math.max(1, max);
  }
  function newMovementSession(m, preservePhase) {
    var excursion = movementExcursion(m);
    var old = preservePhase && state.session ? state.session.sample(performance.now()) : null;
    state.session = window.ApexMotionSession.create({
      from: 0, to: excursion, phase: old ? old.phase : 0,
      direction: old ? old.direction : 1,
      reduced: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    });
    state.excursion = excursion;
    state.t = old ? old.phase : 0;
    state.playing = false;
    return state.session;
  }

  /* ---------- viewer panel (in-flow, nothing floats) ---------- */
  var state = { open:false, loaded:false, loading:false, meta:null, bones:{},
    side:'right', movement:null, t:0, playing:false, raf:0, three:null, session:null,
    paint:null, selected:null, layers:{muscles:true,bones:true,connective:true,shell:false} };
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function css() {
    if (document.getElementById('apex-msk-css')) return;
    var s = el('style'); s.id = 'apex-msk-css';
    s.textContent =
      '.msk-panel{position:absolute;inset:0;z-index:40;display:flex;flex-direction:column;background:#17141f;color:#f2eef8}' +
      '.msk-head{display:flex;align-items:center;gap:8px;padding:10px 12px;flex-wrap:wrap}' +
      '.msk-head b{font-size:17px}.msk-head .sp{flex:1}' +
      '.msk-btn{background:#2a2438;color:#f2eef8;border:1px solid #453b5e;border-radius:12px;padding:8px 12px;font-size:14px;cursor:pointer}' +
      '.msk-btn[aria-pressed="true"]{background:#7c6bb0;border-color:#7c6bb0;color:#fff}' +
      '.msk-stage{flex:1;min-height:0;position:relative}.msk-stage canvas{display:block;width:100%;height:100%;touch-action:none}' +
      '.msk-bar{padding:10px 12px;display:flex;flex-direction:column;gap:8px}' +
      '.msk-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}' +
      '.msk-moves{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px}' +
      '.msk-moves .msk-btn{white-space:nowrap}' +
      '.msk-note{font-size:12px;opacity:.75;line-height:1.7}' +
      '.msk-search{background:#221d30;color:#f2eef8;border:1px solid #453b5e;border-radius:12px;padding:9px 12px;flex:1;min-width:140px}' +
      '.msk-results{max-height:130px;overflow:auto;display:flex;flex-direction:column;gap:4px}' +
      '.msk-results button{text-align:start;background:#221d30;color:#f2eef8;border:1px solid #3a3152;border-radius:10px;padding:7px 10px;cursor:pointer}' +
      '.msk-slider{flex:1;accent-color:#a78bfa}' +
      '.msk-entry{margin-inline-start:8px}';
    document.head.appendChild(s);
  }
  function entryButton() {
    var top = document.querySelector('.an-top');
    if (!top || top.querySelector('.msk-entry')) return;
    css();
    var b = el('button', 'msk-btn msk-entry', 'العضلي الهيكلي');
    b.type = 'button';
    b.setAttribute('aria-label', 'العضلي الهيكلي — Musculoskeletal');
    b.onclick = open;
    top.appendChild(b);
  }
  function watch() {
    entryButton();
    new MutationObserver(entryButton).observe(document.body, { childList:true, subtree:true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();

  function open() {
    var root = document.querySelector('.an-studio-root') || document.body;
    if (state.open) return;
    state.open = true; css();
    var panel = el('section', 'msk-panel'); panel.id = 'apex-msk-panel';
    var head = el('div', 'msk-head');
    head.appendChild(el('b', null, 'العضلي الهيكلي — Musculoskeletal'));
    var sp = el('span', 'sp'); head.appendChild(sp);
    var sideBtn = el('button', 'msk-btn', 'الجهة: يمين'); sideBtn.type = 'button';
    sideBtn.onclick = function () {
      state.side = state.side === 'right' ? 'left' : 'right';
      sideBtn.textContent = state.side === 'right' ? 'الجهة: يمين' : 'الجهة: يسار';
      applyPose();
    };
    var close = el('button', 'msk-btn', 'إغلاق'); close.type = 'button';
    close.onclick = function () {
      state.open = false; state.playing = false;
      cancelAnimationFrame(state.raf); panel.remove();
    };
    head.appendChild(sideBtn); head.appendChild(close);
    panel.appendChild(head);
    var stage = el('div', 'msk-stage'); panel.appendChild(stage);
    var bar = el('div', 'msk-bar'); panel.appendChild(bar);
    root.appendChild(panel);
    state.stage = stage; state.bar = bar; state.panel = panel;
    if (state.loaded) { mountCanvas(); buildControls(); applyPose(); }
    else {
      var note = el('p', 'msk-note',
        'نموذج حركة متناسقة واحد: 328 تركيبًا و118 مفصلًا، الترقوة ولوح الكتف يتحركان مع الذراع. ' +
        'التنزيل مرة واحدة حوالي ' + SIZE_MB + 'MB ثم يعمل أوفلاين من الكاش.');
      var load = el('button', 'msk-btn', 'تنزيل وتشغيل (' + SIZE_MB + 'MB)');
      load.type = 'button';
      load.onclick = function () { load.disabled = true; load.textContent = 'جارٍ التنزيل…'; loadModel(); };
      bar.appendChild(note); bar.appendChild(load);
    }
  }
  function loadModel() {
    if (state.loading) return; state.loading = true;
    if (!document.querySelector('script[type="importmap"]')) {
      var im = document.createElement('script'); im.type = 'importmap'; im.dataset.msk = '1';
      im.textContent = JSON.stringify({ imports: {
        three: new URL('living-trial/vendor/three.module.js', location.href).href,
        'three/addons/': new URL('living-trial/vendor/addons/', location.href).href } });
      document.head.appendChild(im);
    }
    Promise.race([Promise.all([
      fetch(META).then(function (r) { if (!r.ok) throw new Error('meta ' + r.status); return r.json(); }),
      Promise.all(Object.keys(BINDING_FILES).map(function (key) {
        return fetch(BINDING_FILES[key]).then(function (r) {
          if (!r.ok) throw new Error(key + ' bindings ' + r.status);
          return r.json();
        }).then(function (data) { return [key, data]; })
          .catch(function () { return [key, null]; });
      })),
      import('three'),
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
      import('three/addons/controls/OrbitControls.js')
    ]), new Promise(function (_, rej) {
      setTimeout(function () { rej(new Error('انتهت مهلة التحميل (45 ثانية)')); }, 45000);
    })]).then(function (res) {
      var meta = res[0], THREE = res[2];
      state.meta = meta;
      state.bindingData = {}; state.bindingMissing = [];
      res[1].forEach(function (entry) {
        if (entry[1]) state.bindingData[entry[0]] = entry[1];
        else state.bindingMissing.push(entry[0]);
      });
      state.bindingSummary = Object.keys(state.bindingData).reduce(function (out, key) {
        var d = state.bindingData[key];
        out[key] = (d.counts && d.counts.entities) || d.count ||
          (d.bindings && d.bindings.length) || 0;
        return out;
      }, {});
      var loader = new res[3].GLTFLoader();
      loader.setMeshoptDecoder(res[4].MeshoptDecoder);
      return loader.loadAsync(GLB).then(function (gltf) {
        setupScene(THREE, res[5].OrbitControls, gltf, meta);
        state.loaded = true; state.loading = false;
        state.bar.textContent = '';
        mountCanvas(); buildControls(); applyPose();
      });
    }).catch(function (err) {
      state.loading = false;
      state.bar.textContent = '';
      state.bar.appendChild(el('p', 'msk-note',
        'تعذّر تنزيل نموذج العضلي الهيكلي (' + (err && err.message || err) + '). تحقق من النت وحاول تاني.'));
      var retry = el('button', 'msk-btn', 'حاول تاني'); retry.type = 'button';
      retry.onclick = open; state.bar.appendChild(retry);
    });
  }
  function setupScene(THREE, OrbitControls, gltf, meta) {
    var renderer = new THREE.WebGLRenderer({ antialias:true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.APEX_LITE ? 1 : 1.5));
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1d1929);
    var camera = new THREE.PerspectiveCamera(40, 1, 0.01, 50);
    camera.position.set(0.35, 1.0, 2.55);
    var controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.9, 0); controls.enableDamping = true; controls.minDistance = 0.25; controls.maxDistance = 6;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x40385a, 1.15));
    var key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(2, 3, 2.5); scene.add(key);
    var fill = new THREE.DirectionalLight(0xcdd6ff, 0.5);
    fill.position.set(-2.5, 1.5, -2); scene.add(fill);
    scene.add(gltf.scene);
    state.bones = {}; state.meshes = [];
    gltf.scene.traverse(function (o) {
      if (o.isBone || meta.joints.some(function (j) { return j.name === o.name; }))
        state.bones[o.name] = o;
      if (o.isSkinnedMesh) { o.frustumCulled = false; state.meshes.push(o); state.mesh = o; }
    });
    /* palette painting (upstream recipe) */
    var pal = meta.palette;
    var data = new Uint8Array(pal.width * pal.height * 4);
    var tex = new THREE.DataTexture(data, pal.width, pal.height, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false;
    tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    function paint(cell, rgb, alpha, floor) {
      floor = floor == null ? pal.shadeMin : floor;
      for (var row = 0; row < pal.rows; row++) {
        var f = floor + (1 - floor) * (row / (pal.rows - 1));
        for (var p = 0; p < pal.cellPixels; p++) {
          var i = (row * pal.width + cell * pal.cellPixels + p) * 4;
          data[i] = Math.round(rgb[0] * f); data[i+1] = Math.round(rgb[1] * f);
          data[i+2] = Math.round(rgb[2] * f); data[i+3] = alpha == null ? 255 : alpha;
        }
      }
      tex.needsUpdate = true;
    }
    state.paint = paint;
    var layerColor = {}; meta.layers.forEach(function (l) { layerColor[l.id] = l.defaultColor; });
    var MUSCLE = [176, 58, 54], BONE = [234, 217, 184], CONN = [217, 185, 106], SHELL = [217, 163, 126];
    state.baseColor = {};
    meta.structures.forEach(function (s) {
      var c = s.defaultColor || (s.layer === 'muscles' ? MUSCLE :
        s.layer === 'bones' ? BONE : s.layer === 'connective' ? CONN : SHELL);
      state.baseColor[s.id] = c; paint(s.cell, c);
    });
    (meta.patches || []).forEach(function (p) {
      if (state.baseColor[p.covering]) paint(p.cell, state.baseColor[p.covering]);
    });
    state.materials = [];
    (state.meshes || []).forEach(function (mesh) {
      var mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach(function (m) {
        m.map = tex; if (m.color) m.color.setRGB(1, 1, 1); m.needsUpdate = true;
        m.userData.layer = m.name; /* muscles|bones|connective|shell */
        state.materials.push(m);
      });
    });
    state.three = { THREE:THREE, renderer:renderer, scene:scene, camera:camera, controls:controls };
    /* rest = stand pose */
    applyRotations(meta.poses.stand.rotations);
    if (state.bones.root && meta.poses.stand.rootTranslation)
      state.bones.root.position.y += meta.poses.stand.rootTranslation[1];
    state.standRootY = state.bones.root ? state.bones.root.position.y : 0;
  }
  function applyRotations(rot) {
    Object.keys(state.bones).forEach(function (name) {
      var q = rot[name] || IDENT;
      state.bones[name].quaternion.set(q[0], q[1], q[2], q[3]);
    });
  }
  function mountCanvas() {
    var t = state.three; if (!t) return;
    state.stage.appendChild(t.renderer.domElement);
    function resize() {
      var w = state.stage.clientWidth || 1, h = state.stage.clientHeight || 1;
      t.renderer.setSize(w, h, false);
      t.camera.aspect = w / h; t.camera.updateProjectionMatrix();
    }
    resize(); state.resize = resize;
    cancelAnimationFrame(state.raf);
    var last = performance.now();
    (function loop(now) {
      if (!state.open) return;
      /* batt: idle rig wakes ~7x/s; playing/dirty resume full rate next wake */
      if (!state.playing && !state.dirty) { state.raf = setTimeout(function(){ state.raf = requestAnimationFrame(loop); }, 150); }
      else state.raf = requestAnimationFrame(loop);
      last = now || performance.now();
      if (state.playing && state.session) {
        var sample = state.session.advance(last);
        state.t = sample.phase;
        state.playing = sample.playing;
        if (state.slider && document.activeElement !== state.slider)
          state.slider.value = String(Math.round(state.t * 100));
        applyPose();
      }
      var moved = t.controls.update();
      if (state.playing || moved || state.dirty) {
        t.renderer.render(t.scene, t.camera); state.dirty = false;
      }
    })();
  }
  function currentAngles() {
    var m = state.movement;
    if (!m) return {};
    var from = expandAngles(m.from || {}, state.side);
    var to = expandAngles(m.angles, state.side);
    var sample = state.session ? state.session.sample(performance.now()) : null;
    var e = sample && state.excursion ? sample.jointDeg / state.excursion
      : state.t * state.t * state.t * (10 - 15 * state.t + 6 * state.t * state.t);
    return lerpAngles(from, to, e);
  }
  /* Tendon excursion / geometric elongation diagnostics (P0 data).
     Geometric excursion estimate; not measured physiological strain. */
  function evaluateTendonLengths(angles) {
    var paths = state.bindingData && state.bindingData.tendonPaths &&
      state.bindingData.tendonPaths.paths || [];
    var limits = state.bindingData && state.bindingData.elongation &&
      state.bindingData.elongation.limits || [];
    var byId = {};
    limits.forEach(function (x) { byId[x.id] = x; });
    var rows = [], missing = 0, clamped = 0;
    paths.forEach(function (p) {
      var lim = byId[p.id];
      if (!lim) { missing++; return; }
      var raw = p.pathLengthM;
      (p.excursions || []).forEach(function (ex) {
        var deg = angles && angles[ex.joint] && +angles[ex.joint][ex.dof] || 0;
        raw += ex.excursionPerRadM * deg * D2R;
      });
      var lo = lim.clamp && lim.clamp.minLengthM;
      var hi = lim.clamp && lim.clamp.maxLengthM;
      var current = (Number.isFinite(lo) && Number.isFinite(hi)) ?
        clamp(raw, lo, hi) : raw;
      if (current !== raw) clamped++;
      rows.push({ id: p.id, rawLengthM: raw, currentLengthM: current,
        restLengthM: lim.restPathLengthM, ratio: current / lim.restPathLengthM,
        clamped: current !== raw });
    });
    state.tendonMetrics = { count: rows.length, missing: missing, clamped: clamped,
      rows: rows, note: 'Geometric excursion estimate; not measured physiological strain.' };
    var status = document.getElementById('msk-tendon-status');
    if (status) status.textContent = rows.length
      ? 'انزلاق/استطالة هندسية: ' + rows.length + ' عضلة | ضمن حدود Rig: ' +
        (rows.length - clamped) + ' | Clamp: ' + clamped +
        ' | مراجع ناقصة: ' + missing + ' — تقدير هندسي وليس قياس إجهاد فسيولوجي.'
      : 'بيانات انزلاق الأوتار ما وصلت (تشخيص فقط، النموذج شغال).';
  }
  function applyPose() {
    if (!state.loaded || !state.meta) return;
    /* start from stand, then solve movement angles on top */
    applyRotations(state.meta.poses.stand.rotations);
    var poseAngles = currentAngles();
    var solved = solve(state.meta, poseAngles);
    evaluateTendonLengths(poseAngles);
    Object.keys(solved.local).forEach(function (name) {
      var bone = state.bones[name]; if (!bone) return;
      var q = solved.local[name];
      var stand = state.meta.poses.stand.rotations[name];
      var total = stand ? qMul(q, stand) : q;
      bone.quaternion.set(total[0], total[1], total[2], total[3]);
    });
    paintSelection();
  }
  function paintSelection() {
    if (!state.paint || !state.meta) return;
    var prime = {};
    if (state.movement) {
      var groups = {};
      state.meta.groups.forEach(function (g) { groups[g.id] = g; });
      state.movement.prime.forEach(function (gid) {
        var g = groups[gid]; if (!g) return;
        g.structures.forEach(function (id) {
          if (!state.movement.sided || id.endsWith(state.side === 'right' ? '_r' : '_l') ||
              !/_(r|l)$/.test(id)) prime[id] = 1;
        });
      });
    }
    state.meta.structures.forEach(function (s) {
      if (state.selected && s.id === state.selected) state.paint(s.cell, [255, 190, 60]);
      else if (prime[s.id]) state.paint(s.cell, [232, 84, 60]);
      else state.paint(s.cell, state.baseColor[s.id]);
    });
    (state.meta.patches || []).forEach(function (p) {
      var deep = p.deep && p.deep[0];
      if (state.selected && deep === state.selected) state.paint(p.cell, [255, 190, 60]);
      else if (deep && prime[deep]) state.paint(p.cell, [232, 84, 60]);
      else if (state.baseColor[p.covering]) state.paint(p.cell, state.baseColor[p.covering]);
    });
  }
  function syncPlay() {
    if (state.playBtn) state.playBtn.textContent = state.playing ? 'إيقاف' : 'تشغيل الحركة';
  }
  function buildControls() {
    var bar = state.bar; bar.textContent = '';
    bar.appendChild(el('p', 'msk-note', 'عايز ياتو حركة؟ اختر حركة وتشتغل بتناسق الجسم كله، والعضلات المحركة بالأحمر.'));
    var tendonStatus = el('p', 'msk-note', 'تحميل بيانات انزلاق الأوتار…');
    tendonStatus.id = 'msk-tendon-status'; bar.appendChild(tendonStatus);
    var moves = el('div', 'msk-moves');
    MOVEMENTS.forEach(function (m) {
      var b = el('button', 'msk-btn', m.ar); b.type = 'button';
      b.setAttribute('aria-pressed', state.movement === m ? 'true' : 'false');
      b.onclick = function () {
        state.movement = m; newMovementSession(m, false);
        state.session.play(performance.now()); state.playing = true; syncPlay();
        moves.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        if (state.slider) state.slider.value = '0';
        applyPose();
      };
      moves.appendChild(b);
    });
    bar.appendChild(moves);
    var row = el('div', 'msk-row');
    var play = el('button', 'msk-btn', 'تشغيل الحركة'); play.type = 'button';
    state.playBtn = play;
    play.onclick = function () {
      if (!state.movement || !state.session) return;
      var sample = state.session.toggle(performance.now());
      state.t = sample.phase; state.playing = sample.playing; syncPlay(); applyPose();
    };
    var reset = el('button', 'msk-btn', 'تصفير'); reset.type = 'button';
    reset.onclick = function () {
      state.movement = null; state.session = null; state.t = 0; state.playing = false; syncPlay();
      if (state.slider) state.slider.value = '0';
      moves.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      applyPose();
    };
    var slider = el('input', 'msk-slider');
    slider.type = 'range'; slider.min = '0'; slider.max = '100'; slider.value = '0';
    slider.setAttribute('aria-label', 'مدى الحركة');
    slider.oninput = function () {
      if (!state.session) return;
      var sample = state.session.setJoint((+slider.value) / 100 * state.excursion, performance.now());
      state.t = sample.phase; state.playing = false; syncPlay(); applyPose();
    };
    state.slider = slider;
    row.appendChild(play); row.appendChild(reset); row.appendChild(slider);
    bar.appendChild(row);
    var layers = el('div', 'msk-row');
    [['muscles','العضلات'],['bones','العظام'],['connective','الأوتار واللفافة'],['shell','الجلد']]
    .forEach(function (L) {
      var b = el('button', 'msk-btn', L[1]); b.type = 'button';
      b.setAttribute('aria-pressed', state.layers[L[0]] ? 'true' : 'false');
      b.onclick = function () {
        state.layers[L[0]] = !state.layers[L[0]];
        b.setAttribute('aria-pressed', state.layers[L[0]] ? 'true' : 'false');
        applyLayers();
      };
      layers.appendChild(b);
    });
    var bonesOnly = el('button', 'msk-btn', 'العظام براها'); bonesOnly.type = 'button';
    bonesOnly.onclick = function () {
      state.layers = { muscles:false, bones:true, connective:false, shell:false };
      layers.querySelectorAll('button').forEach(function (x, i) {
        x.setAttribute('aria-pressed', i === 1 ? 'true' : 'false');
      });
      applyLayers();
    };
    layers.appendChild(bonesOnly);
    bar.appendChild(layers);
    applyLayers();
    var search = el('input', 'msk-search');
    search.type = 'search'; search.placeholder = 'ابحث عن عضلة أو عظمة بالإنجليزي…';
    var results = el('div', 'msk-results');
    var info = el('p', 'msk-note', '');
    search.oninput = function () {
      var q = search.value.trim().toLowerCase(); results.textContent = '';
      if (q.length < 2) return;
      state.meta.structures.filter(function (s) {
        return (s.names.en + ' ' + (s.names.la || '')).toLowerCase().indexOf(q) >= 0;
      }).slice(0, 12).forEach(function (s) {
        var b = el('button', null, s.names.en + (s.side ? ' (' + s.side + ')' : ''));
        b.type = 'button';
        b.onclick = function () {
          state.selected = s.id; paintSelection();
          var oi = window.APEX_MUSCLE_OI &&
            window.APEX_MUSCLE_OI[s.names.en.toLowerCase().replace(/,.*$/, '')];
          info.textContent = s.names.en + (s.names.la ? ' — ' + s.names.la : '') +
            (oi ? ' | Origin: ' + oi.o + ' | Insertion: ' + oi.i + ' | Action: ' + oi.a : '');
        };
        results.appendChild(b);
      });
    };
    bar.appendChild(search); bar.appendChild(results); bar.appendChild(info);
    bar.appendChild(el('p', 'msk-note',
      'human-muscle-rig © 2026 Robin Neubauer, CC BY 4.0 — adapted from BodyParts3D © DBCLS, CC BY 4.0. ' +
      'نواة حركة عضلية هيكلية (328 تركيبًا)؛ الأطلس الكامل 3,398 في التشريح الأساسي.'));
    if (state.resize) state.resize();
  }
  function applyLayers() {
    if (!state.materials) return;
    state.materials.forEach(function (m) {
      var layer = m.userData.layer;
      m.visible = layer ? !!state.layers[layer] : true;
    });
  }
})();
