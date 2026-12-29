/* APEX 27 v10 — Motion Engine 2 (محرك الحركة الجديد، إعادة هيكلة من الصفر).
   Fariss order 2026-12-29: «إعادة هيكلة كاملة، ترقيع ما بنفع أبدًا من الصفر».
   The old engine rotated every vertex below a pivot Y with regex segment
   matching and linear position blending — that produced ghost sheets,
   detached hands and trunk skin swinging with the arm. It is replaced by:
   1. A real kinematic skeleton: 34 segments in a parent tree
      (pelvis→lumbar→thoracic→neck→head, clavicle→scapula→upperArm→forearm→hand→
      fingers/thumb, thigh→shank→foot→toes), joint centres derived at
      runtime from the named bones of the Z-Anatomy model itself.
   2. Forward kinematics with quaternions; coupled motion is anatomical
      (scapulohumeral rhythm 2:1, trunk/neck angle distributed over
      segments, finger MCP+IP coupling, knee screw-home twist).
   3. Bone-capsule skinning: every part is classified to the segments it
      may follow (a trunk sheet can NEVER join an arm movement, leg skin
      can never join a scapular movement); per-vertex weights come from
      distance to the segment capsules, top-2, blended in the shader by
      dual-quaternion skinning (rigid, no sheet stretching).
   4. Return movements (extension from flexion etc.) pose the canonical
      degree of freedom at the current joint value, so the start pose is
      always the counterpart's end pose — no impossible starting poses.
   Frame: +X anatomical right, +Y up, +Z anterior, height ≈ 2 units.
   Axes/signs follow the joint-motion registry (AAOS ROM, Snell actions);
   left side uses the axial-vector mirror [ax,-ay,-az], same angle.
   Honest limits: joint centres/axes are derived from model geometry
   (labelled derived in the card); one segment per finger group (not per
   finger); muscle belly deformation is a documented estimate. */
(function (global) {
  'use strict';
  var D2R = Math.PI / 180;
  /* ---------- quaternion / transform math ---------- */
  function qAxis(axis, deg) {
    var l = Math.hypot(axis[0], axis[1], axis[2]) || 1;
    var s = Math.sin(deg * D2R / 2) / l;
    return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(deg * D2R / 2)];
  }
  function qMul(a, b) {
    return [
      a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
      a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
      a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  }
  function qRot(q, v) {
    var x = q[0], y = q[1], z = q[2], w = q[3];
    var ix = w * v[0] + y * v[2] - z * v[1];
    var iy = w * v[1] + z * v[0] - x * v[2];
    var iz = w * v[2] + x * v[1] - y * v[0];
    var iw = -x * v[0] - y * v[1] - z * v[2];
    return [
      ix * w + iw * -x + iy * -z - iz * -y,
      iy * w + iw * -y + iz * -x - ix * -z,
      iz * w + iw * -z + ix * -y - iy * -x];
  }
  /* transform {q,t}: p' = q·p + t ; compose(outer, inner) applies inner first */
  function compose(o, i) {
    var t = qRot(o.q, i.t);
    return { q: qMul(o.q, i.q), t: [t[0] + o.t[0], t[1] + o.t[1], t[2] + o.t[2]] };
  }
  var IDENT = { q: [0, 0, 0, 1], t: [0, 0, 0] };
  function jointTransform(center, axis, deg, trans) {
    var q = qAxis(axis, deg), rc = qRot(q, center);
    return { q: q, t: [center[0] - rc[0] + (trans ? trans[0] : 0),
                        center[1] - rc[1] + (trans ? trans[1] : 0),
                        center[2] - rc[2] + (trans ? trans[2] : 0)] };
  }
  function applyT(T, p) { var r = qRot(T.q, p); return [r[0] + T.t[0], r[1] + T.t[1], r[2] + T.t[2]]; }

  /* ---------- segment tree ---------- */
  var SEG = [
    'pelvis', 'lumbar', 'thoracic', 'ribs', 'neck', 'head', 'jaw',
    'clavicleR', 'scapulaR', 'upperArmR', 'forearmR', 'handR', 'fingersProxR', 'fingersDistR', 'thumbR',
    'clavicleL', 'scapulaL', 'upperArmL', 'forearmL', 'handL', 'fingersProxL', 'fingersDistL', 'thumbL',
    'thighR', 'shankR', 'footR', 'toesProxR', 'toesDistR',
    'thighL', 'shankL', 'footL', 'toesProxL', 'toesDistL',
    'coccyx'];
  var IDX = {}; SEG.forEach(function (s, i) { IDX[s] = i; });
  var PARENT = {
    pelvis: null, lumbar: 'pelvis', thoracic: 'lumbar', ribs: 'thoracic',
    neck: 'thoracic', head: 'neck', jaw: 'head', coccyx: 'pelvis' };
  ['R', 'L'].forEach(function (s) {
    PARENT['clavicle' + s] = 'thoracic'; PARENT['scapula' + s] = 'clavicle' + s;
    PARENT['upperArm' + s] = 'scapula' + s;
    PARENT['forearm' + s] = 'upperArm' + s; PARENT['hand' + s] = 'forearm' + s;
    PARENT['fingersProx' + s] = 'hand' + s; PARENT['fingersDist' + s] = 'fingersProx' + s;
    PARENT['thumb' + s] = 'hand' + s;
    PARENT['thigh' + s] = 'pelvis'; PARENT['shank' + s] = 'thigh' + s;
    PARENT['foot' + s] = 'shank' + s; PARENT['toesProx' + s] = 'foot' + s;
    PARENT['toesDist' + s] = 'toesProx' + s;
  });
  /* capsule radius per segment (normalised units; body height = 2) */
  var RADIUS = { pelvis: 0.115, lumbar: 0.105, thoracic: 0.125, ribs: 0.15,
    neck: 0.055, head: 0.085, jaw: 0.045, coccyx: 0.03 };
  ['R', 'L'].forEach(function (s) {
    RADIUS['clavicle' + s] = 0.035; RADIUS['scapula' + s] = 0.045; RADIUS['upperArm' + s] = 0.052;
    RADIUS['forearm' + s] = 0.042; RADIUS['hand' + s] = 0.038;
    RADIUS['fingersProx' + s] = 0.02; RADIUS['fingersDist' + s] = 0.016;
    RADIUS['thumb' + s] = 0.02; RADIUS['thigh' + s] = 0.075;
    RADIUS['shank' + s] = 0.052; RADIUS['foot' + s] = 0.042;
    RADIUS['toesProx' + s] = 0.02; RADIUS['toesDist' + s] = 0.016;
  });

  /* Rest-pose joint centres in the normalised frame, measured from the
     Z-Anatomy packs; buildSkeleton() re-derives them from the loaded
     bones when present and falls back to these. */
  function restCenters() {
    var C = {
      pelvis: [0, 0.02, -0.03], lumbar: [0, 0.16, -0.03],
      thoracic: [0, 0.32, -0.04], ribs: [0, 0.50, -0.10],
      neck: [0, 0.69, -0.04], head: [0, 0.80, -0.03], jaw: [0, 0.83, -0.01],
      coccyx: [0, 0.015, -0.085] };
    [1, -1].forEach(function (sgn) {
      var s = sgn > 0 ? 'R' : 'L';
      C['clavicle' + s] = [0.018 * sgn, 0.64, 0.01]; /* sternoclavicular joint */
      C['scapula' + s] = [0.185 * sgn, 0.65, -0.04]; /* acromioclavicular joint */
      C['upperArm' + s] = [0.205 * sgn, 0.615, -0.03];
      C['forearm' + s] = [0.265 * sgn, 0.295, -0.03];
      C['hand' + s] = [0.30 * sgn, 0.01, 0.0];
      C['fingersProx' + s] = [0.315 * sgn, -0.075, 0.055];
      C['fingersDist' + s] = [0.325 * sgn, -0.125, 0.075];
      C['thumb' + s] = [0.335 * sgn, -0.01, 0.045];
      C['thigh' + s] = [0.095 * sgn, 0.0, -0.02];
      C['shank' + s] = [0.10 * sgn, -0.475, -0.02];
      C['foot' + s] = [0.09 * sgn, -0.895, -0.04];
      C['toesProx' + s] = [0.115 * sgn, -0.95, 0.075];
      C['toesDist' + s] = [0.115 * sgn, -0.958, 0.115];
    });
    return C;
  }
  /* capsule endpoints (proximal joint -> distal end) per segment */
  function capsules(C) {
    var cap = {
      pelvis: [[0, 0.16, -0.03], [0, -0.06, -0.03]],
      lumbar: [C.lumbar, C.thoracic], thoracic: [C.thoracic, C.neck],
      ribs: [[0, 0.34, -0.01], [0, 0.66, -0.01]],
      neck: [C.neck, C.head], head: [C.head, [0, 0.97, -0.02]],
      jaw: [C.jaw, [0, 0.78, 0.05]], coccyx: [C.coccyx, [0, -0.02, -0.09]] };
    ['R', 'L'].forEach(function (s) {
      var sgn = s === 'R' ? 1 : -1;
      cap['clavicle' + s] = [C['clavicle' + s], C['scapula' + s]];
      /* scapula is a plate on the thorax, not the clavicle line: its
         primary capsule is the medial border (superior -> inferior
         angle, measured on the Z-Anatomy scapula bbox); capsuleSets
         adds spine/acromion + lateral border so every scapular muscle
         vertex weights to the scapula it actually sits on. */
      cap['scapula' + s] = [[0.075 * sgn, 0.64, -0.11], [0.10 * sgn, 0.475, -0.10]];
      cap['upperArm' + s] = [C['upperArm' + s], C['forearm' + s]];
      cap['forearm' + s] = [C['forearm' + s], C['hand' + s]];
      cap['hand' + s] = [C['hand' + s], C['fingersProx' + s]];
      cap['fingersProx' + s] = [C['fingersProx' + s], C['fingersDist' + s]];
      cap['fingersDist' + s] = [C['fingersDist' + s],
        [C['fingersDist' + s][0] + 0.005 * sgn, -0.175, 0.095]];
      cap['thumb' + s] = [C['thumb' + s], [0.375 * sgn, -0.085, 0.07]];
      cap['thigh' + s] = [C['thigh' + s], C['shank' + s]];
      cap['shank' + s] = [C['shank' + s], C['foot' + s]];
      cap['foot' + s] = [[0.09 * sgn, -0.93, -0.09], C['toesProx' + s]];
      cap['toesProx' + s] = [C['toesProx' + s], C['toesDist' + s]];
      cap['toesDist' + s] = [C['toesDist' + s], [0.115 * sgn, -0.962, 0.155]];
    });
    return cap;
  }

  /* Derive joint centres from loaded bone parts (bbox fractions measured
     on the model). Missing bones keep the rest constants. */
  function buildSkeleton(parts) {
    var C = restCenters();
    var find = function (re, side) {
      var best = null;
      (parts || []).forEach(function (p) {
        if (!re.test(p.en || '')) return;
        if (side && p.side && p.side !== side) return;
        if (!best || (p.radius || 0) > (best.radius || 0)) best = p;
      });
      return best;
    };
    var at = function (p, fx, fy, fz) {
      if (!p || !p.bbox) return null;
      return [0, 1, 2].map(function (k) {
        var f = [fx, fy, fz][k];
        return p.bbox.a[k] + f * (p.bbox.b[k] - p.bbox.a[k]);
      });
    };
    ['right', 'left'].forEach(function (side) {
      var s = side === 'right' ? 'R' : 'L', sgn = s === 'R' ? 1 : -1;
      var hum = find(/^humerus$/i, side);
      if (hum) { /* humeral head: medial-superior */
        var c = at(hum, sgn > 0 ? 0.32 : 0.68, 0.92, 0.5);
        if (c) C['upperArm' + s] = c;
      }
      var ulna = find(/^ulna$/i, side);
      if (ulna) { var e = at(ulna, 0.5, 0.97, 0.5); if (e) C['forearm' + s] = e; }
      var rad = find(/^radius$/i, side);
      if (rad) { var w = at(rad, 0.5, 0.03, 0.55); if (w) C['hand' + s] = w; }
      var mc3 = find(/^third metacarpal/i, side);
      if (mc3) { var m = at(mc3, 0.5, 0.04, 0.5); if (m) C['fingersProx' + s] = m; }
      var pp3 = find(/^proximal phalanx of third finger of hand/i, side);
      if (pp3) { var ip = at(pp3, 0.5, 0.05, 0.5); if (ip) C['fingersDist' + s] = ip; }
      var mc1 = find(/^first metacarpal/i, side);
      if (mc1) { var t = at(mc1, sgn > 0 ? 0.15 : 0.85, 0.95, 0.5); if (t) C['thumb' + s] = t; }
      var fem = find(/^femur$/i, side);
      if (fem) { /* femoral head: medial-superior */
        var h = at(fem, sgn > 0 ? 0.30 : 0.70, 0.96, 0.5);
        if (h) C['thigh' + s] = h;
        var k = at(fem, 0.5, 0.03, 0.5); if (k) C['shank' + s] = k;
      }
      var tib = find(/^tibia$/i, side);
      if (tib) { var a = at(tib, 0.5, 0.03, 0.5); if (a) C['foot' + s] = a; }
      var mt3 = find(/^third metatarsal/i, side);
      if (mt3) { var mt = at(mt3, 0.5, 0.5, 0.92); if (mt) C['toesProx' + s] = mt; }
    });
    var l5 = find(/vertebra l5/i), t12 = find(/vertebra t12/i),
        c7 = find(/vertebra c7/i), atlas = find(/atlas/i);
    if (l5) C.lumbar = [0, l5.bbox.a[1], -0.03];
    if (t12) C.thoracic = [0, t12.bbox.a[1], -0.04];
    if (c7) C.neck = [0, c7.bbox.b[1], -0.04];
    if (atlas) C.head = [0, atlas.bbox.b[1] - 0.01, -0.03];
    var caps = capsules(C), sets = {};
    Object.keys(caps).forEach(function (k) { sets[k] = [caps[k]]; });
    ['R', 'L'].forEach(function (s) {
      var sgn = s === 'R' ? 1 : -1;
      sets['scapula' + s].push(
        [[0.075 * sgn, 0.625, -0.125], [0.195 * sgn, 0.655, -0.045]], /* spine -> acromion */
        [[0.195 * sgn, 0.60, -0.06], [0.10 * sgn, 0.475, -0.10]],    /* lateral border */
        [[0.075 * sgn, 0.64, -0.11], [0.195 * sgn, 0.60, -0.06]]);   /* superior border */
    });
    return { centers: C, capsules: caps, capsuleSets: sets };
  }

  /* ---------- forward kinematics ---------- */
  /* pose: { segId: [ {center, axis, deg, trans}, ... ] } local joint rots */
  function fk(pose) {
    var world = {};
    var solve = function (seg) {
      if (world[seg]) return world[seg];
      var parent = PARENT[seg];
      var T = parent ? solve(parent) : IDENT;
      var rots = (pose && pose[seg]) || [];
      for (var i = 0; i < rots.length; i++)
        T = compose(T, jointTransform(rots[i].center, rots[i].axis, rots[i].deg, rots[i].trans));
      world[seg] = T;
      return T;
    };
    SEG.forEach(solve);
    return world;
  }

  /* ---------- movement -> pose ---------- */
  /* Canonical DOF per movement id: [segmentKey, axis, sign].
     segmentKey: 'girdle'|'upperArm'|... (side appended), or axial name.
     Return movements pose the canonical DOF at the joint value. */
  var DOF = {
    'scap-elev': ['scapula', 'scapElev'], 'scap-depress': ['scapula', 'scapElev'],
    'scap-protract': ['scapula', 'scapProtract'], 'scap-retract': ['scapula', 'scapProtract'],
    'scap-uprot': ['scapula', 'scapUprot'], 'scap-downrot': ['scapula', 'scapUprot'],
    'shoulder-flex': ['upperArm', [1, 0, 0], -1], 'shoulder-ext': ['upperArm', [1, 0, 0], 1],
    'shoulder-abd': ['upperArm', [0, 0, 1], 1], 'shoulder-add': ['upperArm', [0, 0, 1], 1],
    'shoulder-medrot': ['upperArm', 'longUp', -1], 'shoulder-latrot': ['upperArm', 'longUp', 1],
    'elbow-flex': ['forearm', [1, 0, 0], -1], 'elbow-ext': ['forearm', [1, 0, 0], -1],
    'forearm-pron': ['hand', 'longUp', -1], 'forearm-sup': ['hand', 'longUp', 1],
    'wrist-flex': ['hand', [1, 0, 0], -1], 'wrist-ext': ['hand', [1, 0, 0], 1],
    'wrist-radial': ['hand', [0, 0, 1], 1], 'wrist-ulnar': ['hand', [0, 0, 1], -1],
    'finger-mcp-flex': ['fingersProx', [1, 0, 0], -1], 'finger-mcp-ext': ['fingersProx', [1, 0, 0], 1],
    'finger-abd': ['fingersProx', [0, 0, 1], 1], 'finger-add': ['fingersProx', [0, 0, 1], 1],
    'finger-ip-flex': ['fingersDist', [1, 0, 0], -1], 'finger-ip-ext': ['fingersDist', [1, 0, 0], 1],
    'finger-opp': ['fingersProx', [0.5, 0.4, 0.75], -1],
    'thumb-flex': ['thumb', [0.4, 0, 0.9], -1], 'thumb-ext': ['thumb', [0.4, 0, 0.9], -1],
    'thumb-abd': ['thumb', [1, 0, 0.2], -1], 'thumb-add': ['thumb', [1, 0, 0.2], -1],
    'thumb-opp': ['thumb', [0.5, 0.6, 0.6], -1],
    'hip-flex': ['thigh', [1, 0, 0], -1], 'hip-ext': ['thigh', [1, 0, 0], 1],
    'hip-abd': ['thigh', [0, 0, 1], 1], 'hip-add': ['thigh', [0, 0, 1], 1],
    'hip-medrot': ['thigh', 'longUp', -1], 'hip-latrot': ['thigh', 'longUp', 1],
    'knee-flex': ['shank', [1, 0, 0], 1], 'knee-ext': ['shank', [1, 0, 0], 1],
    'ankle-dorsi': ['foot', [1, 0, 0.18], -1], 'ankle-plantar': ['foot', [1, 0, 0.18], 1],
    'foot-inv': ['foot', [0.3, 0.2, 1], 1], 'foot-ev': ['foot', [0.3, 0.2, 1], -1],
    'toe-flex': ['toesProx', [1, 0, 0], 1], 'toe-ext': ['toesProx', [1, 0, 0], -1],
    'toe-abd': ['toesProx', [0, 0, 1], 1], 'toe-add': ['toesProx', [0, 0, 1], 1],
    'toe-tmt-flex': ['toesProx', [1, 0, 0.3], 1],
    'neck-flex': ['neck', [1, 0, 0], 1], 'neck-ext': ['neck', [1, 0, 0], -1],
    'neck-latflex': ['neck', [0, 0, 1], -1], 'neck-rot': ['neck', [0, 1, 0], 1],
    'trunk-flex': ['trunk', [1, 0, 0], 1], 'trunk-ext': ['trunk', [1, 0, 0], -1],
    'trunk-latflex': ['trunk', [0, 0, 1], -1], 'trunk-rot': ['trunk', [0, 1, 0], 1],
    'rib-elev': ['ribs', [1, 0, 0], -1], 'rib-depress': ['ribs', [1, 0, 0], -1],
    'coccyx-flex': ['coccyx', [1, 0, 0], -1],
    'tmj-open': ['jaw', [1, 0, 0], 1], 'tmj-close': ['jaw', [1, 0, 0], 1],
    'tmj-protract': ['jaw', 'jawProtract'], 'tmj-retract': ['jaw', 'jawProtract']
  };
  function mirrorAxis(axis, sideSign) {
    return sideSign > 0 ? axis.slice() : [axis[0], -axis[1], -axis[2]];
  }
  /* long-axis of a limb segment pointing proximally (up the limb) */
  function longUp(C, seg, s) {
    var pairs = { upperArm: ['upperArm', 'forearm'], hand: ['forearm', 'hand'],
                  thigh: ['thigh', 'shank'] };
    var pr = pairs[seg]; if (!pr) return [0, 1, 0];
    var a = C[pr[0] + s], b = C[pr[1] + s];
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  /* poseForMove(moveId, jointDeg, sideSign, skeleton) -> pose for fk().
     jointDeg is the current joint value (from..to of the registry). */
  function poseForMove(moveId, jointDeg, sideSign, skeleton) {
    var C = (skeleton && skeleton.centers) || restCenters();
    var s = sideSign < 0 ? 'L' : 'R';
    var pose = {};
    var add = function (seg, center, axis, deg, trans) {
      if (!deg && !trans) return;
      (pose[seg] = pose[seg] || []).push(
        { center: center, axis: axis, deg: deg, trans: trans || null });
    };
    /* Shoulder girdle as two real bones (Fariss screenshot 2026-12-29:
       one rigid girdle rotating about the glenoid tore the scapula off
       its muscles and dragged the clavicle's sternal end off the
       sternum). Clavicle elevates/retracts about the sternoclavicular
       joint (its medial end never leaves the sternum); the scapula
       upwardly rotates about the acromioclavicular joint around an
       axis normal to the scapular plane, posteriorly tilts and glides
       anteriorly round the ribs, so the inferior angle wraps the
       thorax instead of jutting laterally into air. */
    var addScapularUpward = function (scapDeg, clavYaw) {
      var k = scapDeg / 60;
      add('clavicle' + s, C['clavicle' + s], mirrorAxis([0, 0, 1], sideSign), 22 * k);
      add('clavicle' + s, C['clavicle' + s], mirrorAxis([0, 1, 0], sideSign), (clavYaw == null ? -6 : clavYaw) * k);
      /* Upward rotation stays in the elevation plane so the humerus
         reaches the announced angle exactly; the anterior glide
         translation (not an out-of-plane tilt) wraps the inferior
         angle round the ribs. */
      add('scapula' + s, C['scapula' + s], mirrorAxis([0, 0, 1], sideSign),
          38 * k, [-0.015 * sideSign * k, 0, 0.035 * k]);
    };
    var d = DOF[moveId];
    if (!d) return pose;
    var segKey = d[0], kind = d[1];
    if (kind === 'scapElev') {
      var k = jointDeg / 15;
      add('clavicle' + s, C['clavicle' + s], mirrorAxis([0, 0, 1], sideSign), 10 * k);
      add('scapula' + s, C['scapula' + s], mirrorAxis([0, 0, 1], sideSign),
          3 * k, [0, 0.01 * k, 0]);
      return pose;
    }
    if (kind === 'scapProtract') {
      var k2 = jointDeg / 20;
      add('clavicle' + s, C['clavicle' + s], mirrorAxis([0, 1, 0], sideSign), -14 * k2);
      add('scapula' + s, [0, 0.55, -0.02], mirrorAxis([0, 1, 0], sideSign),
          -jointDeg * 0.35, [0.01 * sideSign * k2, 0, 0.01 * k2]);
      return pose;
    }
    if (kind === 'scapUprot') {
      addScapularUpward(jointDeg);
      return pose;
    }
    if (kind === 'jawProtract') {
      add('jaw', C.jaw, [0, 1, 0], 0, [0, 0, 0.02 * (jointDeg / 10)]);
      return pose;
    }
    var axis = kind === 'longUp' ? longUp(C, segKey, s) : kind;
    var deg = d[2] * jointDeg;
    var ax = mirrorAxis(axis, sideSign);
    if (segKey === 'neck') {
      add('neck', C.neck, ax, deg * 0.6);
      add('head', C.head, ax, deg * 0.4);
      return pose;
    }
    if (segKey === 'trunk') {
      var rot = moveId === 'trunk-rot';
      add('lumbar', C.lumbar, ax, deg * (rot ? 0.3 : 0.55));
      add('thoracic', C.thoracic, ax, deg * (rot ? 0.7 : 0.45));
      return pose;
    }
    if (segKey === 'ribs') {
      var k3 = jointDeg / 10;
      add('ribs', C.ribs, ax, deg, [0, 0.010 * k3, 0.006 * k3]);
      return pose;
    }
    if (segKey === 'jaw') {
      var k4 = jointDeg / 25;
      add('jaw', C.jaw, ax, deg, [0, -0.010 * k4, 0.006 * k4]);
      return pose;
    }
    if (segKey === 'coccyx') {
      add('coccyx', C.coccyx, ax, deg);
      return pose;
    }
    /* limb segments */
    var seg = segKey + s;
    if ((moveId === 'shoulder-abd' || moveId === 'shoulder-flex' ||
         moveId === 'shoulder-add') && jointDeg > 30) {
      /* scapulohumeral rhythm: scapula upwardly rotates ~1/3 of elevation.
         In abduction (same frontal plane) the glenohumeral angle is the
         remainder; in flexion the girdle rotation is visual coupling and
         does not subtract from the flexion angle. */
      var scap = Math.min(60, (jointDeg - 30) * 0.4);
      addScapularUpward(moveId === 'shoulder-flex' ? scap * 0.5 : scap,
          moveId === 'shoulder-flex' ? 0 : -6);
      if (moveId !== 'shoulder-flex') deg = d[2] * (jointDeg - scap);
    }
    add(seg, C[seg], ax, deg);
    if (moveId === 'finger-mcp-flex')
      add('fingersDist' + s, C['fingersDist' + s], mirrorAxis([1, 0, 0], sideSign),
          -jointDeg * 0.7);
    if (moveId === 'toe-flex')
      add('toesDist' + s, C['toesDist' + s], mirrorAxis([1, 0, 0], sideSign),
          jointDeg * 0.6);
    if (moveId === 'knee-flex' || moveId === 'knee-ext') {
      /* screw-home: tibia laterally rotates as extension completes */
      var twist = -8 * (1 - jointDeg / 135);
      add(seg, C[seg], mirrorAxis([0, 1, 0], sideSign), twist);
    }
    if (moveId === 'forearm-pron' || moveId === 'forearm-sup') {
      /* radius carries the hand around the ulna: forearm soft tissue
         follows partially (distal blend comes from capsule weights) */
      add('forearm' + s, C['forearm' + s], ax, deg * 0.25);
    }
    return pose;
  }

  /* ---------- part classification ---------- */
  var TRUNK_MUSCLE = /latissimus|trapezius|rhomboid|serratus|pectoralis|erector|multifidus|rotator|semispinalis|spinalis|longissimus|iliocostalis|interspinal|intertransvers|oblique|rectus abdominis|transversus|quadratus lumborum|intercostal|diaphragm|levatores|levator scapulae|splenius|scalen|sternocleidomastoid|longus|rectus capitis|obliquus capitis|subclavius|thoracis|abdominis|lumbar|thoracic|cervical/i;
  var ARM_MUSCLE = /deltoid|biceps brachii|triceps brachii|brachialis|coracobrachialis|anconeus|brachioradialis|pronator|supinator|flexor carpi|extensor carpi|palmaris|flexor digitorum|extensor digitorum|extensor indicis|extensor digiti|flexor digiti|abductor digiti|lumbrical.*hand|interossei of hand|pollicis|opponens|thenar|hypothenar|supraspinatus|infraspinatus|teres|subscapularis|brachial|antebrachial|axillary|radial|ulnar|median/i;
  var LEG_MUSCLE = /gluteus|piriformis|obturator|gemellus|quadratus femoris|tensor fasciae|iliopsoas|psoas|iliacus|sartorius|pectineus|adductor|gracilis|rectus femoris|vastus|quadriceps|biceps femoris|semitendinosus|semimembranosus|gastrocnemius|soleus|plantaris|popliteus|tibialis|fibularis|peroneus|flexor hallucis|extensor hallucis|flexor digitorum|extensor digitorum|lumbrical.*foot|interossei of foot|hallucis|plantar|femoral|saphenous|sciatic|tibial|fibular/i;
  var HEAD_PART = /skull|cranium|cranial|brain|cerebr|cerebell|eye|eyeball|optic|retina|cornea|iris|lens|ear|nose|nasal|sinus|frontal bone|parietal|temporal bone|occipital|sphenoid|ethmoid|maxilla|zygomatic|palatine|vomer|lacrimal bone|upper .* tooth|upper .* teeth|gingiva of upper|tongue|pharynx|larynx|trachea|thyroid|parathyroid|salivary|parotid|submandibular|sublingual|face|scalp|eyelid|lip|cheek|forehead/i;
  function sideOf(p) {
    if (p.side === 'right') return 'R';
    if (p.side === 'left') return 'L';
    return (p.center && p.center[0] < 0) ? 'L' : 'R';
  }
  /* classify(part) -> { allowed:[segIds], rigid: segId|null }
     A part may ONLY follow its allowed segments. This is the rule that
     makes ghost sheets impossible. */
  function classifyRaw(p) {
    var en = (p.en || p.name || '').toLowerCase();
    var s = sideOf(p);
    var c = p.center || [0, 0, 0];
    var axial = ['pelvis', 'lumbar', 'thoracic', 'ribs', 'neck', 'head'];
    var armChain = ['clavicle' + s, 'scapula' + s, 'upperArm' + s, 'forearm' + s, 'hand' + s,
                    'fingersProx' + s, 'fingersDist' + s, 'thumb' + s];
    var legChain = ['thigh' + s, 'shank' + s, 'foot' + s,
                    'toesProx' + s, 'toesDist' + s];
    var R = function (seg) { return { allowed: [seg], rigid: seg }; };
    var A = function (list) { return { allowed: list, rigid: null }; };
    /* bones: rigid to their segment */
    if (/^scapula$/.test(en)) return R('scapula' + s);
    if (/^clavicle$/.test(en)) return R('clavicle' + s);
    if (/^humerus$/.test(en)) return R('upperArm' + s);
    if (/^ulna$/.test(en)) return R('forearm' + s);
    if (/^radius$/.test(en)) return A(['forearm' + s, 'hand' + s]);
    if (/carpal|scaphoid|lunate|triquetrum|pisiform|trapezium|trapezoid|capitate|hamate|metacarpal/.test(en) &&
        !/first metacarpal/.test(en)) return R('hand' + s);
    if (/first metacarpal/.test(en)) return A(['hand' + s, 'thumb' + s]);
    if (/proximal phalanx of first finger of hand/.test(en)) return R('thumb' + s);
    if (/middle phalanx of first finger of hand|distal phalanx of first finger of hand/.test(en)) return R('thumb' + s);
    if (/proximal phalanx .* of hand/.test(en)) return R('fingersProx' + s);
    if (/(middle|distal) phalanx .* of hand/.test(en)) return R('fingersDist' + s);
    if (/^femur$/.test(en)) return R('thigh' + s);
    if (/^patella$/.test(en)) return A(['thigh' + s, 'shank' + s]);
    if (/^tibia$|^fibula$/.test(en)) return R('shank' + s);
    if (/talus|calcaneus|navicular|cuboid|cuneiform|metatarsal|tarsal/.test(en)) return R('foot' + s);
    if (/proximal phalanx .* of foot/.test(en)) return R('toesProx' + s);
    if (/(middle|distal) phalanx .* of foot/.test(en)) return R('toesDist' + s);
    if (/hip bone|ilium|ischium|pubis|sacrum/.test(en)) return R('pelvis');
    if (/^coccyx$/.test(en)) return R('coccyx');
    if (/vertebra l|lumbar vertebra/.test(en)) return R('lumbar');
    if (/vertebra t|thoracic vertebra/.test(en)) return R('thoracic');
    if (/vertebra c|atlas|axis \(c2\)|cervical vertebra/.test(en)) return A(['neck', 'head']);
    if (/\brib\b|ribs|costal cartilage|sternum|xiphoid|manubrium/.test(en)) return R('ribs');
    if (/mandible|lower .* tooth|lower .* teeth|gingiva of lower|masseter|temporalis|pterygoid|digastric|mylohyoid|geniohyoid/.test(en))
      return A(['head', 'jaw']);
    if (HEAD_PART.test(en)) return A(['neck', 'head']);
    /* trunk sheet / axial muscles: never join a limb movement */
    if (TRUNK_MUSCLE.test(en)) {
      var list = axial.slice();
      if (/trapezius|rhomboid|serratus|levator scapulae|pectoralis minor|subclavius/.test(en))
        list.push('scapula' + s);
      if (/trapezius|subclavius/.test(en)) list.push('clavicle' + s);
      if (/latissimus|pectoralis major/.test(en)) {
        /* belly stays with the trunk; only the humeral tendon tip may
           follow the arm (penalised score in skinVertex) */
        list.push('clavicle' + s, 'upperArm' + s);
        return { allowed: list, rigid: null, penalized: ['upperArm' + s] };
      }
      if (/intercostal|diaphragm|levatores|serratus posterior|transversus thoracis/.test(en))
        list = ['thoracic', 'ribs', 'lumbar'];
      if (/rotator|multifidus|semispinalis|interspinal|intertransvers/.test(en))
        list = ['lumbar', 'thoracic', 'neck'];
      return A(list);
    }
    if (ARM_MUSCLE.test(en)) {
      if (/deltoid/.test(en))
        return A(['clavicle' + s, 'scapula' + s, 'upperArm' + s]);
      if (/supraspinatus|infraspinatus|teres|subscapularis/.test(en))
        return A(['scapula' + s, 'upperArm' + s]);
      if (/coracobrachialis/.test(en))
        return A(['scapula' + s, 'upperArm' + s]);
      if (/biceps brachii|triceps brachii|brachialis/.test(en))
        return A(['scapula' + s, 'upperArm' + s, 'forearm' + s]);
      if (/pronator|supinator|brachioradialis|flexor carpi|extensor carpi|palmaris|flexor digitorum|extensor digitorum|extensor indicis|extensor digiti|flexor pollicis|extensor pollicis|abductor pollicis/.test(en))
        return A(['forearm' + s, 'hand' + s, 'fingersProx' + s, 'fingersDist' + s, 'thumb' + s]);
      if (/pollicis|thenar|opponens pollicis|adductor pollicis/.test(en))
        return A(['forearm' + s, 'hand' + s, 'thumb' + s]);
      if (/lumbrical|interossei of hand|hypothenar|opponens digiti|abductor digiti|flexor digiti minimi/.test(en))
        return A(['hand' + s, 'fingersProx' + s, 'fingersDist' + s]);
      return A(armChain);
    }
    if (LEG_MUSCLE.test(en)) {
      if (/gluteus|piriformis|obturator|gemellus|quadratus femoris/.test(en))
        return A(['pelvis', 'thigh' + s]);
      if (/hallucis|lumbrical|interossei of foot|plantar|abductor digiti|flexor digiti|opponens digiti|adductor hallucis/.test(en))
        return A(['foot' + s, 'toesProx' + s, 'toesDist' + s]);
      return A(legChain);
    }
    /* skin / fascia / regions / vessels / nerves / organs: by region name,
       else by position. Never the whole body. */
    if (/\b(arm|forearm|elbow|wrist|hand|finger|thumb|deltoid|brachial|antebrachial|palmar|dorsum of hand|nail)\b/.test(en))
      return A(armChain);
    if (/\b(thigh|leg|knee|ankle|foot|toe|heel|plantar|crural|femoral|gluteal)\b|fascia lata/.test(en))
      return A(legChain);
    if (/\b(head|neck|face|scalp|nuchal|occipital region|frontal region)\b/.test(en))
      return A(['neck', 'head']);
    if (/\b(thorax|thoracic|abdomen|abdominal|back|lumbar|perineal|pelvic|inguinal|axillary|pectoral|scapular|infrascapular|interscapular|vertebral| sacral)\b/.test(en))
      return A(axial.concat(['clavicle' + s, 'scapula' + s]));
    /* position fallback */
    var ax = Math.abs(c[0]), y = c[1];
    if (y > 0.78) return A(['neck', 'head']);
    if (ax > 0.20 && y > 0.20) return A(armChain);
    if (ax > 0.22 && y <= 0.20) return A(['forearm' + s, 'hand' + s,
      'fingersProx' + s, 'fingersDist' + s, 'thumb' + s]);
    if (y < -0.05 && ax < 0.24) return A(legChain);
    return A(axial);
  }


  /* Fariss 2026-12-29 (rectus femoris / deltoid / abdomen screenshots):
     bilateral parts (trapezius, latissimus, whole-body skin/fascia
     sheets) are ONE part spanning both sides. Classifying by the part
     centre put every vertex on one side: the opposite half followed
     the moving girdle/thigh as shards, and whole-body skin classified
     axial stayed behind as a detached shank. Side is per-vertex now:
     skinVertex remaps R/L segment suffixes to the vertex's own side
     for bilateral parts, and generic skin/fascia may follow every
     segment (capsule distance decides, never the whole body at once). */
  function classify(p) {
    var cls = classifyRaw(p);
    var bb = p.bbox;
    cls.bilateral = !!(bb && bb.a[0] < -0.02 && bb.b[0] > 0.02);
    var en = (p.en || p.name || '').toLowerCase();
    if (/skin|fascia|subcutaneous|superficial/.test(en) && !cls.rigid &&
        !/\b(arm|forearm|elbow|wrist|hand|finger|thumb|thigh|leg|knee|ankle|foot|toe|heel|crural|gluteal|thorax|abdomen|abdominal|back|lumbar|pectoral|scapular|head|neck|face|scalp)\b/.test(en)) {
      var s = sideOf(p);
      cls.allowed = ['pelvis','lumbar','thoracic','ribs','neck','head',
        'clavicle'+s,'scapula'+s,'upperArm'+s,'forearm'+s,'hand'+s,'fingersProx'+s,'fingersDist'+s,'thumb'+s,
        'thigh'+s,'shank'+s,'foot'+s,'toesProx'+s,'toesDist'+s];
      cls.bilateral = true;
    }
    return cls;
  }
  /* ---------- capsule skinning weights ---------- */
  function distToCapsule(p, cap) {
    var a = cap[0], b = cap[1];
    var abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
    var t = ((p[0] - a[0]) * abx + (p[1] - a[1]) * aby + (p[2] - a[2]) * abz) /
            (abx * abx + aby * aby + abz * abz || 1);
    t = Math.max(0, Math.min(1, t));
    var dx = p[0] - (a[0] + abx * t), dy = p[1] - (a[1] + aby * t),
        dz = p[2] - (a[2] + abz * t);
    return Math.hypot(dx, dy, dz);
  }
  /* skinVertex(classification, point, skeleton) -> [segIdxA, segIdxB, wB] */
  function skinVertex(cls, p, skeleton) {
    if (cls.rigid) return [IDX[cls.rigid], IDX[cls.rigid], 0];
    var caps = skeleton.capsules;
    var best = null, second = null;
    var vs = p[0] < 0 ? 'L' : 'R';
    for (var i = 0; i < cls.allowed.length; i++) {
      var seg = cls.allowed[i];
      if (cls.bilateral && /[RL]$/.test(seg)) seg = seg.slice(0, -1) + vs;
      var set = (skeleton.capsuleSets && skeleton.capsuleSets[seg]) || [caps[seg]];
      var dc = Infinity;
      for (var j = 0; j < set.length; j++) dc = Math.min(dc, distToCapsule(p, set[j]));
      /* Soft capsule falloff: the old clamp made every point inside a
         fat axial capsule tie at the floor, so trapezius/serratus
         vertices sitting ON the scapula weighted to thorax and tore
         away from it (Fariss screenshot 2026-12-29). Distance itself
         now discriminates, and the wider floor spreads the blend
         across the tendon instead of a one-vertex cliff. */
      var d = 0.02 + Math.max(0, dc - (RADIUS[seg] || 0.05)) + 0.3 * dc;
      var score = 1 / (d * d);
      if (cls.penalized && cls.penalized.indexOf(seg) >= 0) score *= 0.12;
      if (!best || score > best.score) { second = best; best = { seg: seg, score: score }; }
      else if (!second || score > second.score) second = { seg: seg, score: score };
    }
    if (!second) return [IDX[best.seg], IDX[best.seg], 0];
    var wB = second.score / (best.score + second.score);
    if (wB < 0.02) return [IDX[best.seg], IDX[best.seg], 0];
    return [IDX[best.seg], IDX[second.seg], wB];
  }
  /* Dual-quaternion blend of two rigid transforms — the SAME math as the
     vertex shader. Sign alignment negates the whole dual quaternion,
     never the plain translation: the old shader negated tb alone, so
     when dot(qa,qb) crossed 0 near 180deg shoulder flexion, blended
     vertices were flung across the body (deltoid video 2026-12-29:
     torn sheets, detached hand). DQ blending is rigid (screw motion),
     so a blended vertex can never tear away from its neighbours. */
  function blendTransforms(Ta, Tb, w) {
    var dual = function (T) {
      var q = T.q, t = T.t;
      return [0.5 * (t[0] * q[3] + t[1] * q[2] - t[2] * q[1]),
              0.5 * (t[1] * q[3] + t[2] * q[0] - t[0] * q[2]),
              0.5 * (t[2] * q[3] + t[0] * q[1] - t[1] * q[0]),
              0.5 * (-t[0] * q[0] - t[1] * q[1] - t[2] * q[2])];
    };
    var qa = Ta.q, qb = Tb.q.slice(), da = dual(Ta), db = dual(Tb);
    var dot = qa[0] * qb[0] + qa[1] * qb[1] + qa[2] * qb[2] + qa[3] * qb[3];
    if (dot < 0) { qb = qb.map(function (x) { return -x; });
                   db = db.map(function (x) { return -x; }); }
    var q = qa.map(function (x, i) { return x * (1 - w) + qb[i] * w; });
    var dq = da.map(function (x, i) { return x * (1 - w) + db[i] * w; });
    var l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    q = q.map(function (x) { return x / l; });
    dq = dq.map(function (x) { return x / l; });
    var t = [2 * (dq[0] * q[3] - dq[3] * q[0] - dq[1] * q[2] + dq[2] * q[1]),
             2 * (dq[1] * q[3] - dq[3] * q[1] - dq[2] * q[0] + dq[0] * q[2]),
             2 * (dq[2] * q[3] - dq[3] * q[2] - dq[0] * q[1] + dq[1] * q[0])];
    return { q: q, t: t };
  }
  /* transform a point with the same skinning (labels follow the motion) */
  function transformPoint(cls, p, skeleton, world) {
    var sk = skinVertex(cls, p, skeleton);
    var Ta = world[SEG[sk[0]]];
    if (!sk[2]) return applyT(Ta, p);
    return applyT(blendTransforms(Ta, world[SEG[sk[1]]], sk[2]), p);
  }


  /* Measured distal-segment excursion. The readout must never announce
     150 degrees while FK carries the forearm somewhere else: this angle
     is computed from the transformed capsule itself. Translation-only
     glides return null rather than inventing a rotation. */
  function segmentForMove(moveId, sideSign) {
    var d = DOF[moveId];
    if (!d || (typeof d[1] === 'string' && d[1] !== 'longUp')) return null;
    var key = d[0], s = sideSign < 0 ? 'L' : 'R';
    if (key === 'trunk') return 'thoracic';
    if (key === 'neck') return 'head';
    if (key === 'ribs' || key === 'jaw' || key === 'coccyx') return key;
    return key + s;
  }
  function measureMove(moveId, sideSign, skeleton, world) {
    var seg = segmentForMove(moveId, sideSign);
    if (!seg || !skeleton || !world || !world[seg]) return null;
    var cap = skeleton.capsules[seg];
    if (!cap) return null;
    var rest = [cap[1][0] - cap[0][0], cap[1][1] - cap[0][1], cap[1][2] - cap[0][2]];
    var a = applyT(world[seg], cap[0]), b = applyT(world[seg], cap[1]);
    var posed = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    var lr = Math.hypot(rest[0], rest[1], rest[2]) || 1;
    var lp = Math.hypot(posed[0], posed[1], posed[2]) || 1;
    var dot = (rest[0] * posed[0] + rest[1] * posed[1] + rest[2] * posed[2]) / (lr * lp);
    /* Segment rotation from its world quaternion. Capsule-direction
       angle alone under-reads when the rest segment is not perfectly
       perpendicular to the joint axis (elbow 150 read 147) and reads
       zero for axial rotation; quaternion magnitude is the actual FK
       rotation carried by the distal segment and its children. */
    var qw = Math.max(-1, Math.min(1, Math.abs(world[seg].q[3])));
    return {
      segment: seg,
      angleDeg: 2 * Math.acos(qw) / D2R,
      directionAngleDeg: Math.acos(Math.max(-1, Math.min(1, dot))) / D2R,
      restDirection: rest.map(function (v) { return v / lr; }),
      posedDirection: posed.map(function (v) { return v / lp; }),
      proximal: a, distal: b
    };
  }
  function skeletonKey(skeleton) {
    if (!skeleton || !skeleton.centers) return 'none';
    return api.VERSION + '|' + SEG.map(function (seg) {
      return skeleton.centers[seg].map(function (v) { return (+v).toFixed(4); }).join(',');
    }).join('|');
  }

  var api = {
    VERSION: 'motion-engine-4', SEGMENTS: SEG, SEG_INDEX: IDX, PARENT: PARENT,
    restCenters: restCenters, buildSkeleton: buildSkeleton, fk: fk,
    poseForMove: poseForMove, classify: classify, skinVertex: skinVertex,
    transformPoint: transformPoint, applyT: applyT, DOF: DOF,
    blendTransforms: blendTransforms, segmentForMove: segmentForMove,
    measureMove: measureMove, skeletonKey: skeletonKey
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else global.ApexMotionEngine = api;
})(typeof self !== 'undefined' ? self : this);
