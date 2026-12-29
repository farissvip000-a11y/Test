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
        /* Flexion is forward (+Z): a positive x-rotation would swing
           a downward limb backward, so x DOFs apply negated. */
        if (d[2] === 'x' && !/^knee/.test(j.id)) deg = -deg; /* knee flexion is backward */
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
  /* ---- Stage 2: muscle tracks bound to THIS skeleton ----
     Hand-authored attachments (bone + fraction along bone + outward
     offset), labelled derived — never template-generated, never
     invented structures. A muscle exists only with both ends on real
     bones of the tree; its track bends around the joint it crosses,
     shortens when it is the prime mover and thickens volume-
     preserving. Actions are existing joint movements only. */
  /* [id, nameEn, nameAr, originBone, oFrac, oOut, insBone, iFrac, iOut,
      actions: [joint, dof, dir(+1/-1), labelEn, labelAr, targetDeg]] */
  function M(id, en, ar, ob, of, oo, ib, inf, io, acts) {
    return { id: id, en: en, ar: ar, origin: { bone: ob, frac: of, out: oo },
      insertion: { bone: ib, frac: inf, out: io }, actions: acts };
  }
  var MUSCLES = [
    M('rectus-abdominis', 'Rectus abdominis', 'المستقيمة البطنية', 'pelvis', 0.9, 0.05, 'thorax', 0.15, 0.06,
      [['lumbar', 0, 1, 'Trunk flexion', 'ثني الجذع', 45]]),
    M('erector-spinae', 'Erector spinae', 'ناصبة العمود الفقري', 'pelvis', 0.7, -0.05, 'thorax', 0.8, -0.05,
      [['lumbar', 0, -1, 'Trunk extension', 'بسط الجذع', -25]]),
    M('sternocleidomastoid', 'Sternocleidomastoid', 'القصية الترقوية الخشائية', 'thorax', 0.95, 0.05, 'skull', 0.25, -0.03,
      [['neck', 1, 1, 'Neck rotation', 'تدوير الرقبة', 60], ['neck', 0, 1, 'Neck flexion', 'ثني الرقبة', 35]])
  ];
  ['R', 'L'].forEach(function (s) {
    MUSCLES.push(
      M('deltoid' + s, 'Deltoid ' + s, 'الدالية', 'scapula' + s, 0.1, 0.05, 'humerus' + s, 0.45, 0.04,
        [['shoulder' + s, 0, 1, 'Shoulder abduction', 'تبعيد الكتف', 150],
         ['shoulder' + s, 1, 1, 'Shoulder flexion', 'ثني الكتف', 120]]),
      M('pectoralis-major' + s, 'Pectoralis major ' + s, 'الصدرية الكبرى', 'thorax', 0.75, 0.07, 'humerus' + s, 0.18, 0.04,
        [['shoulder' + s, 1, 1, 'Shoulder flexion', 'ثني الكتف', 90],
         ['shoulder' + s, 2, 1, 'Shoulder medial rotation', 'تدوير الكتف إنسيًا', 60]]),
      M('latissimus-dorsi' + s, 'Latissimus dorsi ' + s, 'الظهرية العريضة', 'lumbar', 0.2, -0.05, 'humerus' + s, 0.15, -0.03,
        [['shoulder' + s, 1, -1, 'Shoulder extension', 'بسط الكتف', -45],
         ['shoulder' + s, 2, 1, 'Shoulder medial rotation', 'تدوير الكتف إنسيًا', 50]]),
      M('trapezius' + s, 'Trapezius ' + s, 'شبه المنحرفة', 'neck', 0.6, -0.04, 'scapula' + s, 0.15, -0.03,
        [['scapulothoracic' + s, 0, 1, 'Scapular upward rotation', 'دوران اللوح لأعلى', 45],
         ['scapulothoracic' + s, 1, -1, 'Scapular retraction', 'سحب اللوح', -12]]),
      M('serratus-anterior' + s, 'Serratus anterior ' + s, 'المنشارية الأمامية', 'thorax', 0.45, 0.06, 'scapula' + s, 0.7, -0.02,
        [['scapulothoracic' + s, 1, 1, 'Scapular protraction', 'دفع اللوح', 12],
         ['scapulothoracic' + s, 0, 1, 'Scapular upward rotation', 'دوران اللوح لأعلى', 40]]),
      M('biceps-brachii' + s, 'Biceps brachii ' + s, 'ذات الرأسين العضدية', 'scapula' + s, 0.35, 0.04, 'radius' + s, 0.12, 0.03,
        [['elbow' + s, 0, 1, 'Elbow flexion', 'ثني المرفق', 140],
         ['radioulnar' + s, 0, 1, 'Supination', 'استلقاء الساعد', 70],
         ['shoulder' + s, 1, 1, 'Shoulder flexion', 'ثني الكتف', 60]]),
      M('brachialis' + s, 'Brachialis ' + s, 'العضدية', 'humerus' + s, 0.65, 0.04, 'ulna' + s, 0.1, 0.03,
        [['elbow' + s, 0, 1, 'Elbow flexion', 'ثني المرفق', 140]]),
      M('triceps-brachii' + s, 'Triceps brachii ' + s, 'ثلاثية الرؤوس العضدية', 'humerus' + s, 0.3, -0.06, 'ulna' + s, 0.02, -0.06,
        [['elbow' + s, 0, -1, 'Elbow extension', 'بسط المرفق', 0],
         ['shoulder' + s, 1, -1, 'Shoulder extension', 'بسط الكتف', -40]]),
      M('brachioradialis' + s, 'Brachioradialis ' + s, 'العضدية الكعبرية', 'humerus' + s, 0.8, 0.04, 'radius' + s, 0.9, 0.03,
        [['elbow' + s, 0, 1, 'Elbow flexion', 'ثني المرفق', 120]]),
      M('pronator-teres' + s, 'Pronator teres ' + s, 'الكابة المدورة', 'humerus' + s, 0.95, 0.04, 'radius' + s, 0.5, 0.03,
        [['radioulnar' + s, 0, -1, 'Pronation', 'كب الساعد', -70]]),
      M('supinator' + s, 'Supinator ' + s, 'المستلقية', 'ulna' + s, 0.15, -0.03, 'radius' + s, 0.2, -0.02,
        [['radioulnar' + s, 0, 1, 'Supination', 'استلقاء الساعد', 70]]),
      M('flexor-carpi-radialis' + s, 'Flexor carpi radialis ' + s, 'مثنية الرسغ الكعبرية', 'humerus' + s, 0.97, 0.04, 'hand' + s, 0.15, 0.03,
        [['wrist' + s, 0, 1, 'Wrist flexion', 'ثني الرسغ', 70]]),
      M('extensor-carpi-radialis' + s, 'Extensor carpi radialis longus ' + s, 'باسطة الرسغ الكعبرية الطويلة', 'humerus' + s, 0.85, -0.04, 'hand' + s, 0.15, -0.03,
        [['wrist' + s, 0, -1, 'Wrist extension', 'بسط الرسغ', -60]]),
      M('iliopsoas' + s, 'Iliopsoas ' + s, 'الحرقفية القطنية', 'lumbar', 0.5, 0.05, 'femur' + s, 0.1, 0.04,
        [['hip' + s, 0, 1, 'Hip flexion', 'ثني الورك', 110]]),
      M('gluteus-maximus' + s, 'Gluteus maximus ' + s, 'الألوية الكبرى', 'pelvis', 0.55, -0.06, 'femur' + s, 0.22, -0.04,
        [['hip' + s, 0, -1, 'Hip extension', 'بسط الورك', -25],
         ['hip' + s, 2, -1, 'Hip lateral rotation', 'تدوير الورك وحشيًا', -40]]),
      M('gluteus-medius' + s, 'Gluteus medius ' + s, 'الألوية الوسطى', 'pelvis', 0.35, 0.05, 'femur' + s, 0.06, 0.05,
        [['hip' + s, 1, 1, 'Hip abduction', 'تبعيد الورك', 40]]),
      M('adductor-magnus' + s, 'Adductor magnus ' + s, 'المقربة الكبرى', 'pelvis', 0.85, 0.02, 'femur' + s, 0.55, -0.02,
        [['hip' + s, 1, -1, 'Hip adduction', 'تقريب الورك', -20]]),
      M('rectus-femoris' + s, 'Rectus femoris ' + s, 'المستقيمة الفخذية', 'pelvis', 0.75, 0.05, 'tibia' + s, 0.08, 0.05,
        [['knee' + s, 0, -1, 'Knee extension', 'بسط الركبة', 0],
         ['hip' + s, 0, 1, 'Hip flexion', 'ثني الورك', 90]]),
      M('vastus-lateralis' + s, 'Vastus lateralis ' + s, 'المتسعة الوحشية', 'femur' + s, 0.2, 0.05, 'tibia' + s, 0.08, 0.04,
        [['knee' + s, 0, -1, 'Knee extension', 'بسط الركبة', 0]]),
      M('biceps-femoris' + s, 'Biceps femoris ' + s, 'ذات الرأسين الفخذية', 'pelvis', 0.9, -0.05, 'fibula' + s, 0.05, -0.03,
        [['knee' + s, 0, 1, 'Knee flexion', 'ثني الركبة', 125],
         ['hip' + s, 0, -1, 'Hip extension', 'بسط الورك', -20]]),
      M('semitendinosus' + s, 'Semitendinosus ' + s, 'نصف الوترية', 'pelvis', 0.9, -0.04, 'tibia' + s, 0.15, 0.03,
        [['knee' + s, 0, 1, 'Knee flexion', 'ثني الركبة', 125]]),
      M('gastrocnemius' + s, 'Gastrocnemius ' + s, 'التوأمية الساقية', 'femur' + s, 0.95, -0.05, 'foot' + s, 0.08, -0.04,
        [['ankle' + s, 0, -1, 'Plantarflexion', 'ثني الكاحل أخمصيًا', -45],
         ['knee' + s, 0, 1, 'Knee flexion', 'ثني الركبة', 60]]),
      M('soleus' + s, 'Soleus ' + s, 'النعلية', 'tibia' + s, 0.2, -0.05, 'foot' + s, 0.08, -0.04,
        [['ankle' + s, 0, -1, 'Plantarflexion', 'ثني الكاحل أخمصيًا', -45]]),
      M('tibialis-anterior' + s, 'Tibialis anterior ' + s, 'الظنبوبية الأمامية', 'tibia' + s, 0.25, 0.05, 'foot' + s, 0.45, 0.03,
        [['ankle' + s, 0, 1, 'Dorsiflexion', 'ثني الكاحل ظهريًا', 18]])
    );
  });
  var muscleById = {};
  MUSCLES.forEach(function (m) { muscleById[m.id] = m; });

  function attachPoint(pose, att) {
    var p = pose[att.bone], b = boneById[att.bone];
    var base = [p.origin[0] + p.dir[0] * b.len * att.frac,
                p.origin[1] + p.dir[1] * b.len * att.frac,
                p.origin[2] + p.dir[2] * b.len * att.frac];
    var out = qRot(p.q, [0, 0, att.out]);
    return [base[0] + out[0], base[1] + out[1], base[2] + out[2]];
  }
  /* Track: origin -> via (pushed away from the crossed joint centre so
     the belly bends around it, never cuts through) -> insertion. */
  function muscleTrack(skel, muscle) {
    var pose = skel.pose();
    var o = attachPoint(pose, muscle.origin);
    var i = attachPoint(pose, muscle.insertion);
    var mid = [(o[0] + i[0]) / 2, (o[1] + i[1]) / 2, (o[2] + i[2]) / 2];
    var jc = pose[muscle.insertion.bone].origin;
    /* Wrap point: joint centre pushed to the muscle's own side
       (anterior flexors / posterior extensors) in the proximal
       bone frame, blended with the belly midpoint — the track
       bends around the joint instead of cutting through it. */
    var parentId = boneById[muscle.insertion.bone].parent;
    var side = muscle.origin.out >= 0 ? 1 : -1;
    var wrap = qRot(parentId ? pose[parentId].q : [0, 0, 0, 1], [0, 0, side * 0.09]);
    var via = [mid[0] * 0.65 + (jc[0] + wrap[0]) * 0.35, mid[1] * 0.65 + (jc[1] + wrap[1]) * 0.35,
               mid[2] * 0.65 + (jc[2] + wrap[2]) * 0.35];
    function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
    var len = dist(o, via) + dist(via, i);
    return { origin: o, via: via, insertion: i, length: len };
  }
  var restLengths = null;
  function muscleState(skel, muscle) {
    if (!restLengths) {
      restLengths = {};
      var rest = new Skeleton();
      MUSCLES.forEach(function (m) { restLengths[m.id] = muscleTrack(rest, m).length; });
    }
    var t = muscleTrack(skel, muscle);
    var ratio = t.length / restLengths[muscle.id];
    return { track: t, ratio: ratio, shorteningPct: (1 - ratio) * 100,
      thickness: clamp(Math.sqrt(1 / Math.max(ratio, 0.4)), 0.7, 1.6) };
  }
  /* ---- Stage 3: movement choice — a muscle with several actions
     asks first («عايز ياتو حركة؟»); nothing plays unchosen. ---- */
  function actionsFor(muscleId) {
    var m = muscleById[muscleId];
    return m ? m.actions.map(function (a, idx) {
      return { index: idx, joint: a[0], dof: a[1], dir: a[2], en: a[3], ar: a[4], target: a[5] };
    }) : [];
  }
  /* ---- Stage 4: timing + roles. One clock, phases in order, speed
     from range (never one duration for every movement), roles per
     individual muscle: prime / synergist / stabilizer / antagonist. */
  function rolesFor(muscleId, action) {
    var roles = {};
    MUSCLES.forEach(function (m) {
      var same = m.actions.some(function (a) { return a[0] === action.joint && a[1] === action.dof && a[2] === action.dir; });
      var opposite = m.actions.some(function (a) { return a[0] === action.joint && a[1] === action.dof && a[2] === -action.dir; });
      var crosses = m.actions.some(function (a) { return a[0] === action.joint; });
      roles[m.id] = m.id === muscleId ? 'prime' : same ? 'synergist' : opposite ? 'antagonist' : crosses ? 'stabilizer' : 'rest';
    });
    return roles;
  }
  function movementPlan(muscleId, actionIndex) {
    var acts = actionsFor(muscleId), a = acts[actionIndex || 0];
    if (!a) return null;
    var j = jointById[a.joint], d = j.dofs[a.dof];
    var target = clamp(a.target, d[3], d[4]);
    var range = Math.abs(target);
    var main = clamp(range / 30, 0.8, 5); /* ~30°/s educational pace */
    var phases = [
      { id: 'setup', ar: 'تهيئة', sec: 0.4 },
      { id: 'stabilize', ar: 'تثبيت', sec: 0.4 },
      { id: 'main', ar: 'الحركة', sec: main },
      { id: 'hold', ar: 'إمساك', sec: 0.8 },
      { id: 'eccentric', ar: 'رجوع متحكم', sec: main * 1.2 },
      { id: 'rest', ar: 'راحة', sec: 0.4 }
    ];
    return { muscle: muscleId, action: a, target: target, phases: phases,
      total: phases.reduce(function (s, p) { return s + p.sec; }, 0),
      roles: rolesFor(muscleId, a) };
  }
  function minJerk(t) { t = clamp(t, 0, 1); return t * t * t * (10 - 15 * t + 6 * t * t); }
  /* Sample the plan at time t (seconds): joint angle + phase + role
     activation 0..1 per role. Pure and testable. */
  function samplePlan(plan, t) {
    var acc = 0, phase = plan.phases[plan.phases.length - 1], local = 1;
    for (var k = 0; k < plan.phases.length; k++) {
      if (t <= acc + plan.phases[k].sec) { phase = plan.phases[k]; local = (t - acc) / plan.phases[k].sec; break; }
      acc += plan.phases[k].sec;
    }
    var frac = phase.id === 'main' ? minJerk(local)
      : phase.id === 'hold' ? 1
      : phase.id === 'eccentric' ? 1 - minJerk(local)
      : phase.id === 'rest' ? 0 : 0;
    var act = { prime: 0, synergist: 0, stabilizer: 0, antagonist: 0, rest: 0 };
    if (phase.id === 'stabilize') { act.stabilizer = 0.6; act.prime = 0.2; }
    if (phase.id === 'main') { act.prime = 0.4 + 0.6 * Math.sin(Math.PI * clamp(local, 0, 1)); act.synergist = act.prime * 0.7; act.stabilizer = 0.6; act.antagonist = 0.15; }
    if (phase.id === 'hold') { act.prime = 0.8; act.synergist = 0.55; act.stabilizer = 0.6; }
    if (phase.id === 'eccentric') { act.prime = 0.6; act.synergist = 0.4; act.stabilizer = 0.5; act.antagonist = 0.1; }
    return { phase: phase.id, phaseAr: phase.ar, angle: plan.target * frac, activation: act };
  }
  function validateMuscles() {
    var errors = [];
    MUSCLES.forEach(function (m) {
      if (!boneById[m.origin.bone]) errors.push(m.id + ' origin bone missing');
      if (!boneById[m.insertion.bone]) errors.push(m.id + ' insertion bone missing');
      if (!m.actions.length) errors.push(m.id + ' has no action');
      m.actions.forEach(function (a) {
        var j = jointById[a[0]];
        if (!j || !j.dofs[a[1]]) errors.push(m.id + ' action joint missing ' + a[0]);
        else if (a[5] < j.dofs[a[1]][3] || a[5] > j.dofs[a[1]][4]) errors.push(m.id + ' target outside ROM');
      });
    });
    return errors;
  }
  var api = { BONES: BONES, JOINTS: JOINTS, MUSCLES: MUSCLES, Skeleton: Skeleton, validate: validate, validateMuscles: validateMuscles, muscleState: muscleState, actionsFor: actionsFor, movementPlan: movementPlan, samplePlan: samplePlan, rolesFor: rolesFor, clamp: clamp };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.ApexSkeletonCore = api;

  /* ---- In-flow panel (browser only; nothing floats) ---- */
  if (typeof document === 'undefined') return;
  var skel = new Skeleton(), open = false;
  var layers = { skin: true, muscles: true, bones: true };
  var selectedMuscle = 'biceps-brachiiR', activePlan = null, activeSample = null, playRaf = 0;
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
    /* Stage 5: skin/fascia capsules follow the same bones — one body,
       nothing fixed while its bone moves, nothing torn. */
    if (layers.skin) BONES.forEach(function (b) {
      var p = pose[b[0]], a = px(p.origin), c = px(p.end);
      ctx.strokeStyle = 'rgba(232,196,160,0.20)';
      ctx.lineWidth = /thorax|pelvis/.test(b[0]) ? 64 : /femur|humerus/.test(b[0]) ? 34 : 24;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
    });
    /* Stage 2/4: muscle tracks origin->via->insertion, coloured by
       role and live activation, thickening as they shorten. */
    if (layers.muscles) MUSCLES.forEach(function (m) {
      var st = muscleState(skel, m), t = st.track;
      var role = activePlan ? activePlan.roles[m.id] : (m.id === selectedMuscle ? 'prime' : 'rest');
      var act = activeSample ? activeSample.activation[role] : (m.id === selectedMuscle ? 0.7 : 0.12);
      var col = role === 'prime' ? 'rgba(224,49,49,' : role === 'synergist' ? 'rgba(240,140,60,'
        : role === 'antagonist' ? 'rgba(90,140,240,' : role === 'stabilizer' ? 'rgba(240,200,80,' : 'rgba(160,70,70,';
      ctx.strokeStyle = col + (0.25 + 0.75 * act).toFixed(2) + ')';
      ctx.lineWidth = (m.id === selectedMuscle ? 9 : 5) * st.thickness;
      var o = px(t.origin), v = px(t.via), i2 = px(t.insertion);
      ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.quadraticCurveTo(v[0], v[1], i2[0], i2[1]); ctx.stroke();
      if (m.id === selectedMuscle) {
        ctx.fillStyle = '#ffd34d';
        [o, i2].forEach(function (pt) { ctx.beginPath(); ctx.arc(pt[0], pt[1], 4.5, 0, 7); ctx.fill(); });
      }
    });
    if (layers.bones) BONES.forEach(function (b) {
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
    head.appendChild(el('b', null, 'هيكل الحركة — جسم واحد: عظام وعضلات وجلد'));
    head.appendChild(el('span', 'sp'));
    var reset = el('button', 'skel-btn', 'وضع التشريح'); reset.type = 'button';
    var close = el('button', 'skel-btn', 'إغلاق'); close.type = 'button';
    close.onclick = function () { open = false; cancelAnimationFrame(playRaf); activePlan = null; panel.remove(); };
    head.appendChild(reset); head.appendChild(close);
    panel.appendChild(head);
    var body = el('div', 'skel-body');
    var canvas = el('canvas', 'skel-canvas'); canvas.width = 420; canvas.height = 560;
    canvas.setAttribute('aria-label', 'هيكل عظمي واحد مترابط — عرض أمامي');
    body.appendChild(canvas);
    var controls = el('div', 'skel-controls');
    controls.appendChild(el('p', 'skel-note',
      'جسم واحد مترابط: ' + BONES.length + ' عظمة، ' + JOINTS.length + ' مفصلًا، ' + MUSCLES.length +
      ' عضلة مربوطة بالهيكل من المنشأ للمغرز (نقاط الارتباط مشتقة ومُعلنة). اختر عضلة، ولو عندها كم حركة حنسألك عايز ياتو حركة قبل التشغيل. ' +
      'الأحمر المحرك الرئيسي، البرتقالي مساعد، الأزرق مضاد، الأصفر مثبّت. بدون قوالب وبدون ترقيع.'));
    var status = el('p', 'skel-note', '');
    var layerRow = el('div', 'skel-row');
    [['skin', 'جلد/لفافة'], ['muscles', 'عضلات'], ['bones', 'عظام']].forEach(function (pair) {
      var lab = el('label', null, pair[1]);
      var chk = el('input'); chk.type = 'checkbox'; chk.checked = layers[pair[0]];
      chk.onchange = function () { layers[pair[0]] = chk.checked; draw(canvas); };
      lab.appendChild(chk); layerRow.appendChild(lab);
    });
    controls.appendChild(layerRow);
    var muscleRow = el('div', 'skel-row');
    muscleRow.appendChild(el('label', null, 'العضلة'));
    var sel = el('select'); sel.setAttribute('aria-label', 'اختر العضلة');
    MUSCLES.forEach(function (m) {
      var opt = el('option', null, m.en + ' — ' + m.ar); opt.value = m.id;
      if (m.id === selectedMuscle) opt.selected = true;
      sel.appendChild(opt);
    });
    muscleRow.appendChild(sel);
    controls.appendChild(muscleRow);
    var choiceBox = el('div', 'skel-controls');
    controls.appendChild(choiceBox);
    controls.appendChild(status);
    function playAction(actionIndex) {
      var plan = movementPlan(selectedMuscle, actionIndex);
      if (!plan) return;
      activePlan = plan;
      var start = performance.now();
      cancelAnimationFrame(playRaf);
      function frame(now) {
        var t = (now - start) / 1000;
        activeSample = samplePlan(plan, t);
        skel.setAngle(plan.action.joint, plan.action.dof, activeSample.angle);
        var m = muscleById[selectedMuscle], st = muscleState(skel, m);
        status.textContent = m.en + ' — ' + plan.action.en + ' | ' + activeSample.phaseAr +
          ' | الزاوية ' + Math.round(activeSample.angle) + '° | قصر العضلة ' +
          st.shorteningPct.toFixed(1) + '%';
        draw(canvas);
        if (t < plan.total) playRaf = requestAnimationFrame(frame);
        else { activePlan = null; activeSample = null; draw(canvas); }
      }
      playRaf = requestAnimationFrame(frame);
    }
    function showChoices() {
      choiceBox.textContent = '';
      var acts = actionsFor(selectedMuscle);
      var m = muscleById[selectedMuscle];
      status.textContent = m.en + ' — Origin: ' + boneById[m.origin.bone].en +
        ' | Insertion: ' + boneById[m.insertion.bone].en + ' (مشتق)';
      if (acts.length > 1) choiceBox.appendChild(el('p', 'skel-note',
        'العضلة دي عندها ' + acts.length + ' حركات — عايز ياتو حركة؟'));
      acts.forEach(function (a) {
        var b = el('button', 'skel-btn', '▶ ' + a.en + ' — ' + a.ar); b.type = 'button';
        b.onclick = function () { playAction(a.index); };
        choiceBox.appendChild(b);
      });
      draw(canvas);
    }
    sel.onchange = function () { selectedMuscle = sel.value; showChoices(); };
    showChoices();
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
