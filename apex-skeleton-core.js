/* APEX 27 — Skeleton Core, built from scratch (P0 foundation).
   Fariss 2026-12-29: «ابدا بناء هيكل التشريح من الصفر بدون ترقيع».
   One connected body: a single kinematic tree. Every bone has ONE
   parent and articulates at ONE joint with declared DOF and hard
   anatomical ROM clamps — an impossible pose is unrepresentable.
   Distal bones follow proximal ones by forward kinematics, rigidly.
   Shoulder elevation couples clavicle + scapula + humerus
   (scapulohumeral rhythm ~2:1 after the first 30 degrees).
   This is the foundation the living model binds to: muscles, skin
   and fascia will follow THIS skeleton, never patched weights.
   ROM: AAOS clinical reference where published; scapula/TMJ/toes
   declared approximate. Bone lengths normalized, labelled derived.
   Pure math core (testable in Node) + in-flow panel, nothing floats
   except Zolai. Honest stage label: أساس الهيكل — مرحلة أولى. */
(function (global) {
  'use strict';
  var D2R = Math.PI / 180;
  /* Bone tree: [id, parentId, length(normalized), nameAr, nameEn] */
  var BONES = [
    ['pelvis', null, 0.16, 'الحوض', 'Pelvis'],
    ['lumbar', 'pelvis', 0.18, 'الفقرات القطنية', 'Lumbar spine'],
    ['thorax', 'lumbar', 0.30, 'القفص الصدري', 'Thorax'],
    ['neck', 'thorax', 0.10, 'الرقبة', 'Neck'],
    ['skull', 'neck', 0.20, 'الجمجمة', 'Skull'],
    ['mandible', 'skull', 0.08, 'الفك السفلي', 'Mandible']
  ];
  ['R', 'L'].forEach(function (s) {
    var ar = s === 'R' ? 'يمنى' : 'يسرى';
    BONES.push(
      ['clavicle' + s, 'thorax', 0.16, 'الترقوة ال' + ar, 'Clavicle ' + s],
      ['scapula' + s, 'clavicle' + s, 0.14, 'لوح الكتف الأ' + (s === 'R' ? 'يمن' : 'يسر'), 'Scapula ' + s],
      ['humerus' + s, 'scapula' + s, 0.30, 'عظم العضد الأ' + (s === 'R' ? 'يمن' : 'يسر'), 'Humerus ' + s],
      ['ulna' + s, 'humerus' + s, 0.26, 'الزند الأ' + (s === 'R' ? 'يمن' : 'يسر'), 'Ulna ' + s],
      ['radius' + s, 'ulna' + s, 0.24, 'الكعبرة ال' + ar, 'Radius ' + s],
      ['carpals' + s, 'radius' + s, 0.06, 'عظام الرسغ ال' + ar, 'Carpals ' + s],
      ['hand' + s, 'carpals' + s, 0.16, 'اليد ال' + ar, 'Hand ' + s],
      ['femur' + s, 'pelvis', 0.46, 'عظم الفخذ الأ' + (s === 'R' ? 'يمن' : 'يسر'), 'Femur ' + s],
      ['patella' + s, 'femur' + s, 0.05, 'الرضفة ال' + ar, 'Patella ' + s],
      ['tibia' + s, 'femur' + s, 0.42, 'الظنبوب الأ' + (s === 'R' ? 'يمن' : 'يسر'), 'Tibia ' + s],
      ['fibula' + s, 'tibia' + s, 0.40, 'الشظية ال' + ar, 'Fibula ' + s],
      ['talus' + s, 'tibia' + s, 0.05, 'عظم الكاحل الأ' + (s === 'R' ? 'يمن' : 'يسر'), 'Talus ' + s],
      ['foot' + s, 'talus' + s, 0.20, 'القدم ال' + ar, 'Foot ' + s]);
  });
  /* Joints: [id, childBone, DOF...] DOF=[nameAr,nameEn,axis,min,max,src] */
  function J(id, bone, dofs) { return { id: id, bone: bone, dofs: dofs }; }
  var JOINTS = [
    J('lumbar', 'lumbar', [['ثني الجذع', 'Trunk flexion/extension', 'x', -30, 80, 'approx'],
      ['تدوير الجذع', 'Trunk rotation', 'y', -30, 30, 'approx'],
      ['ميل الجذع', 'Trunk lateral flexion', 'z', -35, 35, 'approx']]),
    J('neck', 'neck', [['ثني الرقبة', 'Neck flexion/extension', 'x', -45, 45, 'AAOS'],
      ['تدوير الرقبة', 'Neck rotation', 'y', -80, 80, 'AAOS'],
      ['ميل الرقبة', 'Neck lateral flexion', 'z', -45, 45, 'AAOS']]),
    J('tmj', 'mandible', [['فتح الفك', 'Jaw opening', 'x', 0, 35, 'approx']])
  ];
  ['R', 'L'].forEach(function (s) {
    var ar = s === 'R' ? 'الأيمن' : 'الأيسر';
    JOINTS.push(
      J('sternoclavicular' + s, 'clavicle' + s, [['رفع الترقوة', 'Clavicle elevation ' + s, 'z', -10, 30, 'approx']]),
      J('scapulothoracic' + s, 'scapula' + s, [['دوران اللوح لأعلى', 'Scapular upward rotation ' + s, 'z', 0, 60, 'approx'],
        ['سحب/دفع اللوح', 'Scapular retraction/protraction ' + s, 'y', -15, 15, 'approx']]),
      J('shoulder' + s, 'humerus' + s, [['رفع الذراع ' + ar, 'Shoulder elevation ' + s, 'z', 0, 180, 'AAOS'],
        ['ثني الكتف ' + ar, 'Shoulder flexion ' + s, 'x', -60, 180, 'AAOS'],
        ['تدوير الكتف ' + ar, 'Shoulder rotation ' + s, 'y', -70, 90, 'AAOS']]),
      J('elbow' + s, 'ulna' + s, [['ثني المرفق ' + ar, 'Elbow flexion ' + s, 'x', 0, 150, 'AAOS']]),
      J('radioulnar' + s, 'radius' + s, [['كب/استلقاء ' + ar, 'Pronation/supination ' + s, 'y', -80, 80, 'AAOS']]),
      J('wrist' + s, 'carpals' + s, [['ثني الرسغ ' + ar, 'Wrist flexion/extension ' + s, 'x', -70, 80, 'AAOS'],
        ['انحراف الرسغ ' + ar, 'Wrist deviation ' + s, 'z', -30, 20, 'AAOS']]),
      J('hip' + s, 'femur' + s, [['ثني الورك ' + ar, 'Hip flexion/extension ' + s, 'x', -30, 120, 'AAOS'],
        ['تبعيد الورك ' + ar, 'Hip abduction/adduction ' + s, 'z', -30, 45, 'AAOS'],
        ['تدوير الورك ' + ar, 'Hip rotation ' + s, 'y', -45, 45, 'AAOS']]),
      J('knee' + s, 'tibia' + s, [['ثني الركبة ' + (s === 'R' ? 'اليمنى' : 'اليسرى'), 'Knee flexion ' + s, 'x', 0, 135, 'AAOS']]),
      J('ankle' + s, 'talus' + s, [['ثني الكاحل ' + ar, 'Dorsi/plantarflexion ' + s, 'x', -50, 20, 'AAOS']]));
  });
  var boneById = {}, jointByBone = {}, jointById = {};
  BONES.forEach(function (b) { boneById[b[0]] = { id: b[0], parent: b[1], len: b[2], ar: b[3], en: b[4] }; });
  JOINTS.forEach(function (j) { jointByBone[j.bone] = j; jointById[j.id] = j; });

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function qAxis(axis, deg) {
    var h = deg * D2R / 2, s = Math.sin(h), c = Math.cos(h);
    return axis === 'x' ? [s, 0, 0, c] : axis === 'y' ? [0, s, 0, c] : [0, 0, s, c];
  }
  function qMul(a, b) {
    return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
      a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
      a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  }
  function qRot(q, v) {
    var x = q[0], y = q[1], z = q[2], w = q[3];
    var ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2],
        iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
    return [ix * w + iw * -x + iy * -z - iz * -y,
            iy * w + iw * -y + iz * -x - ix * -z,
            iz * w + iw * -z + ix * -y - iy * -x];
  }
  /* Rest direction of each bone in anatomical position (+Y up). */
  function restDir(id) {
    if (/^(lumbar|thorax|neck|skull)$/.test(id)) return [0, 1, 0];
    if (id === 'mandible') return [0, -0.4, 0.9];
    var s = id.slice(-1) === 'L' ? -1 : 1;
    if (/^clavicle/.test(id)) return [0.95 * s, 0.15, 0];
    if (/^scapula/.test(id)) return [0.55 * s, -0.35, -0.2];
    if (/^(humerus|ulna|radius|carpals|hand)/.test(id)) return [0.18 * s, -1, 0];
    if (/^(femur|tibia|fibula)/.test(id)) return [0.06 * s, -1, 0];
    if (/^patella/.test(id)) return [0, -0.2, 1];
    if (/^talus/.test(id)) return [0, -1, 0.25];
    if (/^foot/.test(id)) return [0, -0.25, 1];
    return [0, -1, 0];
  }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

  function Skeleton() {
    this.angles = {};
    var self = this;
    JOINTS.forEach(function (j) { self.angles[j.id] = j.dofs.map(function () { return 0; }); });
  }
  /* The ONLY way to pose: hard-clamped to anatomical ROM.
     Shoulder elevation couples scapula + clavicle automatically. */
  Skeleton.prototype.setAngle = function (jointId, dofIndex, deg) {
    var j = jointById[jointId]; if (!j || !j.dofs[dofIndex]) return null;
    var d = j.dofs[dofIndex];
    var applied = clamp(+deg || 0, d[3], d[4]);
    this.angles[jointId][dofIndex] = applied;
    if (/^shoulder[RL]$/.test(jointId) && dofIndex === 0) {
      var s = jointId.slice(-1);
      /* Scapulohumeral rhythm: first 30° mostly glenohumeral,
         then ~2:1 — at 180° elevation scapula contributes ~60°. */
      var scap = clamp((applied - 30) / 3, 0, 60);
      this.angles['scapulothoracic' + s][0] = scap;
      this.angles['sternoclavicular' + s][0] = clamp(scap / 2, -10, 30);
    }
    return applied;
  };
  Skeleton.prototype.reset = function () {
    var self = this;
    JOINTS.forEach(function (j) { self.angles[j.id] = j.dofs.map(function () { return 0; }); });
  };
  /* Forward kinematics: world orientation + joint position per bone. */
  Skeleton.prototype.pose = function () {
    var out = {}, self = this;
    function solve(id) {
      if (out[id]) return out[id];
      var b = boneById[id];
      var parent = b.parent ? solve(b.parent) : null;
      var q = parent ? parent.q : [0, 0, 0, 1];
      var j = jointByBone[id];
      if (j) j.dofs.forEach(function (d, i) {
        var deg = self.angles[j.id][i];
        if (id.slice(-1) === 'L' && d[2] === 'z') deg = -deg;
        q = qMul(q, qAxis(d[2], deg));
      });
      var origin = parent ? parent.end : [0, 1.0, 0];
      var dir = norm(qRot(q, restDir(id)));
      var end = [origin[0] + dir[0] * b.len, origin[1] + dir[1] * b.len, origin[2] + dir[2] * b.len];
      out[id] = { q: q, origin: origin, end: end, dir: dir };
      return out[id];
    }
    BONES.forEach(function (b) { solve(b[0]); });
    return out;
  };
  function validate() {
    var errors = [], seen = {};
    BONES.forEach(function (b) {
      if (seen[b[0]]) errors.push('duplicate bone ' + b[0]);
      seen[b[0]] = 1;
      if (b[1] && !boneById[b[1]]) errors.push('missing parent ' + b[1]);
    });
    JOINTS.forEach(function (j) {
      if (!boneById[j.bone]) errors.push('joint on missing bone ' + j.bone);
      j.dofs.forEach(function (d) { if (d[3] > d[4]) errors.push('bad ROM ' + j.id); });
    });
    /* No cycles: walk every bone to the root. */
    BONES.forEach(function (b) {
      var id = b[0], hops = 0;
      while (boneById[id].parent && hops++ < 40) id = boneById[id].parent;
      if (hops >= 40) errors.push('cycle at ' + b[0]);
    });
    return errors;
  }
  var api = { BONES: BONES, JOINTS: JOINTS, Skeleton: Skeleton, validate: validate, clamp: clamp };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.ApexSkeletonCore = api;

  /* ---- In-flow panel (browser only; nothing floats) ---- */
  if (typeof document === 'undefined') return;
  var skel = new Skeleton(), open = false;
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function css() {
    if (document.getElementById('apex-skel-css')) return;
    var s = el('style'); s.id = 'apex-skel-css';
    s.textContent =
      '.skel-btn{background:#2a2340;color:#f2eef8;border:1px solid #4a3d6e;border-radius:12px;padding:8px 14px;cursor:pointer;font:inherit}' +
      '.skel-entry{margin-inline-start:8px}' +
      '.skel-panel{position:absolute;inset:0;z-index:41;background:#171226;display:flex;flex-direction:column;color:#f2eef8}' +
      '.skel-head{display:flex;align-items:center;gap:8px;padding:10px 12px}' +
      '.skel-head .sp{flex:1}' +
      '.skel-body{flex:1;min-height:0;display:flex;flex-wrap:wrap;gap:10px;padding:10px;overflow:auto}' +
      '.skel-canvas{background:#100b1e;border:1px solid #4a3d6e;border-radius:14px;max-width:100%}' +
      '.skel-controls{flex:1;min-width:240px;display:flex;flex-direction:column;gap:8px}' +
      '.skel-row{display:flex;align-items:center;gap:8px}' +
      '.skel-row label{flex:0 0 42%;font-size:14px}' +
      '.skel-row input{flex:1;min-width:0}' +
      '.skel-row output{flex:0 0 52px;text-align:center}' +
      '.skel-note{line-height:1.9;opacity:.9}';
    document.head.appendChild(s);
  }
  function draw(canvas) {
    var ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    var pose = skel.pose();
    function px(p) { return [W / 2 + p[0] * H * 0.42, H * 0.96 - p[1] * H * 0.42]; }
    ctx.lineCap = 'round';
    BONES.forEach(function (b) {
      var p = pose[b[0]], a = px(p.origin), c = px(p.end);
      ctx.strokeStyle = /clavicle|scapula/.test(b[0]) ? '#e8b34b' : '#e9e2f5';
      ctx.lineWidth = /femur|tibia|humerus|thorax|pelvis/.test(b[0]) ? 7 : 4;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
      ctx.fillStyle = '#7c6bb0';
      ctx.beginPath(); ctx.arc(a[0], a[1], 3.5, 0, 7); ctx.fill();
    });
    var head = px(pose.skull.end);
    ctx.strokeStyle = '#e9e2f5'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(head[0], head[1] - 12, 20, 0, 7); ctx.stroke();
  }
  function openPanel() {
    if (open) return; open = true; css();
    var root = document.querySelector('.an-studio-root') || document.body;
    var panel = el('section', 'skel-panel'); panel.id = 'apex-skeleton-panel';
    var head = el('div', 'skel-head');
    head.appendChild(el('b', null, 'هيكل الحركة — أساس من الصفر'));
    head.appendChild(el('span', 'sp'));
    var reset = el('button', 'skel-btn', 'وضع التشريح'); reset.type = 'button';
    var close = el('button', 'skel-btn', 'إغلاق'); close.type = 'button';
    close.onclick = function () { open = false; panel.remove(); };
    head.appendChild(reset); head.appendChild(close);
    panel.appendChild(head);
    var body = el('div', 'skel-body');
    var canvas = el('canvas', 'skel-canvas'); canvas.width = 420; canvas.height = 560;
    canvas.setAttribute('aria-label', 'هيكل عظمي واحد مترابط — عرض أمامي');
    body.appendChild(canvas);
    var controls = el('div', 'skel-controls');
    controls.appendChild(el('p', 'skel-note',
      'مرحلة أولى صادقة: شجرة عظام واحدة (' + BONES.length + ' عظمة، ' + JOINTS.length +
      ' مفصلًا) بحدود تشريحية صلبة — مستحيل تكسر عظمة أو تحرك حركة خيالية. ' +
      'ارفع الذراع: الترقوة واللوح بيتحركوا مع الكتف تلقائيًا. العضلات والجلد حيتبعوا الهيكل ده، بدون ترقيع.'));
    var sliders = [];
    [['shoulderR', 0], ['elbowR', 0], ['wristR', 0], ['shoulderL', 0], ['elbowL', 0],
     ['hipR', 0], ['kneeR', 0], ['ankleR', 0], ['hipL', 0], ['kneeL', 0],
     ['lumbar', 0], ['neck', 1]].forEach(function (pair) {
      var j = jointById[pair[0]], d = j.dofs[pair[1]];
      var row = el('div', 'skel-row');
      row.appendChild(el('label', null, d[0]));
      var input = el('input'); input.type = 'range';
      input.min = d[3]; input.max = d[4]; input.value = 0; input.step = 1;
      input.setAttribute('aria-label', d[0] + ' — ' + d[1]);
      var out = el('output', null, '0°');
      input.oninput = function () {
        var applied = skel.setAngle(pair[0], pair[1], +input.value);
        out.textContent = Math.round(applied) + '°';
        draw(canvas);
      };
      sliders.push({ input: input, out: out });
      row.appendChild(input); row.appendChild(out);
      controls.appendChild(row);
    });
    reset.onclick = function () {
      skel.reset();
      sliders.forEach(function (s) { s.input.value = 0; s.out.textContent = '0°'; });
      draw(canvas);
    };
    body.appendChild(controls);
    panel.appendChild(body);
    root.appendChild(panel);
    draw(canvas);
  }
  function entryButton() {
    var top = document.querySelector('.an-top');
    if (!top || top.querySelector('.skel-entry')) return;
    css();
    var b = el('button', 'skel-btn skel-entry', 'هيكل الحركة');
    b.type = 'button';
    b.setAttribute('aria-label', 'هيكل الحركة — أساس التشريح من الصفر');
    b.onclick = openPanel;
    top.appendChild(b);
  }
  function watch() {
    entryButton();
    new MutationObserver(entryButton).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();
  global.APEX_SKELETON = { open: openPanel, core: api };
})(typeof window !== 'undefined' ? window : globalThis);
