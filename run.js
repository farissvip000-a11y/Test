/* APEX RUN — learning runner (personal build). Loaded lazily by index.html.
   Lanes: the answers are placed in the three lanes; the player moves to the correct lane.
   Obstacles: bar (change lane), low (jump), high (slide). Canvas 2D, no external libraries. */
(function () {
  'use strict';

  var BR = null;               // bridge from index.html: bank(), get(k), set(k,v)
  var EN = false;
  var root = null, cvs = null, ctx = null, hudEls = null;
  var W = 360, H = 640, DPR = 1, HOR = 0, GROUND = 0;
  var S = null, raf = 0, lastT = 0, pointer = null, lastType = '';
  var JUMP_T = 0.7, SLIDE_T = 0.7, INV_T = 1.2;
  var SWIPE = 28;

  function L(ar, en) { return EN ? en : ar; }
  function el(tag, css, text) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- question rounds ---------- */
  // Three options per question, one per lane. A question with more options shows the correct
  // answer plus two others; a question with fewer options uses only the lanes it needs.
  function buildRound(bank, cfg) {
    var pool = bank.filter(function (q) {
      return (!cfg.subject || q.subject === cfg.subject) &&
             (cfg.difficulty === 'any' || Number(q.difficulty) === Number(cfg.difficulty));
    });
    shuffle(pool);
    var qs = [];
    for (var i = 0; i < pool.length && qs.length < cfg.count; i++) {
      var q = pool[i];
      var others = [];
      for (var c = 0; c < q.choices.length; c++) if (c !== q.answer_index) others.push(c);
      shuffle(others);
      var pick = [q.answer_index].concat(others.slice(0, 2));
      shuffle(pick);
      var slots = shuffle([0, 1, 2]);
      var lanes = [null, null, null], correctLane = -1;
      for (var k = 0; k < pick.length; k++) {
        lanes[slots[k]] = q.choices[pick[k]];
        if (pick[k] === q.answer_index) correctLane = slots[k];
      }
      qs.push({ body: q.body, lanes: lanes, correctLane: correctLane, correctText: q.choices[q.answer_index],
                explanation: q.explanation || '', chosenLane: -1, ok: null });
    }
    return qs;
  }

  /* ---------- session ---------- */
  function newSession(cfg, qs) {
    PARTS = []; camX = 0;
    return {
      cfg: cfg, qs: qs, qi: -1, rows: [],
      score: 0, combo: 0, bestCombo: 0, correct: 0, wrong: 0, hearts: 3, dist: 0,
      px: 0, tx: 0, jumpT: 0, slideT: 0, inv: 0,
      zSpeed: 0.2, spawnT: 1.4, gateActive: false, gateCool: 1.0,
      countdown: 3.2, paused: false, over: false, reason: '',
      msg: '', msgT: 0, flashT: 0, t: 0, lastHudQ: null
    };
  }
  function gateSpeed(body) {
    var sec = clamp(4.5 + String(body || '').length / 30, 4.5, 9);
    var mult = Math.min(1.5, 1 + 0.03 * (S ? S.correct : 0));
    return (1 / sec) * mult;
  }

  function spawnGate() {
    S.qi++;
    var q = S.qs[S.qi];
    S.zSpeed = gateSpeed(q.body);
    S.rows.push({ kind: 'gate', z: 1.0, q: q, lanes: q.lanes, correctLane: q.correctLane, done: false });
    S.gateActive = true;
  }
  function spawnObs() {
    var r = Math.random(), type;
    if (r < 0.6) type = 'bar'; else type = (lastType === 'low' || lastType === 'high') ? 'bar' : (r < 0.8 ? 'low' : 'high');
    var lanes;
    if (type === 'bar') {
      var cnt = Math.random() < 0.5 ? 1 : 2;
      lanes = shuffle([0, 1, 2]).slice(0, cnt);
    } else {
      lanes = [0, 1, 2];
    }
    lastType = type;
    S.rows.push({ kind: 'obs', type: type, lanes: lanes, z: 1.0, done: false });
  }

  function laneIndex() { return clamp(Math.round(S.px) + 1, 0, 2); }

  function onWrong(msg) {
    S.combo = 0; S.hearts--; S.flashT = 0.35; S.shake = 0.35; S.msg = msg; S.msgT = 1.6;
    if (S.hearts <= 0) endGame('hearts');
  }

  function update(dt) {
    if (!S || S.paused || S.over) return;
    S.t += dt;
    if (S.countdown > 0) { S.countdown -= dt; return; }
    S.jumpT = Math.max(0, S.jumpT - dt);
    S.slideT = Math.max(0, S.slideT - dt);
    S.inv = Math.max(0, S.inv - dt);
    S.msgT = Math.max(0, S.msgT - dt);
    S.flashT = Math.max(0, S.flashT - dt);
    S.px += (S.tx - S.px) * Math.min(1, dt * 12);
    camX += (S.px * LANE_W * 0.6 - camX) * Math.min(1, dt * 6);
    S.shake = Math.max(0, (S.shake || 0) - dt * 2);
    shakeX = (Math.random() - 0.5) * S.shake * 14; shakeY = (Math.random() - 0.5) * S.shake * 14;
    updateParticles(dt);
    S.dist += S.zSpeed * dt * 40;

    for (var i = 0; i < S.rows.length; i++) S.rows[i].z -= S.zSpeed * dt;

    // answer gate: the player's lane decides at the gate line
    for (i = 0; i < S.rows.length; i++) {
      var r = S.rows[i];
      if (r.kind !== 'gate' || r.done || r.z > 0.05) continue;
      r.done = true;
      var li = laneIndex();
      var q = r.q;
      q.chosenLane = li;
      S.gateActive = false;
      S.gateCool = 0.9;
      if (li === q.correctLane) {
        q.ok = true;
        S.correct++; S.combo++; S.bestCombo = Math.max(S.bestCombo, S.combo);
        S.score += 100 + Math.min(S.combo, 10) * 10;
        S.msg = L('✔ إجابة صحيحة', '✔ Correct'); S.msgT = 1.2; spawnBurst(q.correctLane);
      } else {
        q.ok = false;
        S.wrong++;
        onWrong(L('✘ إجابة خاطئة', '✘ Wrong answer'));
        if (S.over) return;
      }
    }

    // obstacles: checked while they pass the player
    for (i = 0; i < S.rows.length; i++) {
      var o = S.rows[i];
      if (o.kind !== 'obs' || o.done || o.z > 0.05) continue;
      if (o.z < -0.05) { o.done = true; continue; }
      var l2 = laneIndex();
      if (o.lanes.indexOf(l2) < 0) continue;
      var avoided = (o.type === 'bar') ? false : (o.type === 'low' ? S.jumpT > 0 : S.slideT > 0);
      if (avoided) continue;
      o.done = true;
      if (S.inv <= 0) {
        S.combo = 0; S.inv = INV_T;
        S.hearts--; S.flashT = 0.35; S.shake = 0.5;
        S.msg = L('اصطدام!', 'Crash!'); S.msgT = 1.0;
        if (S.hearts <= 0) { endGame('hearts'); return; }
      }
    }

    // remove rows that passed
    S.rows = S.rows.filter(function (x) { return x.z > -0.2; });

    // spawning
    var gateAhead = false, obsNear = false;
    for (i = 0; i < S.rows.length; i++) {
      if (S.rows[i].kind === 'gate' && S.rows[i].z > 0.4) gateAhead = true;
      if (S.rows[i].kind === 'obs' && S.rows[i].z > 0.9) obsNear = true;
    }
    if (!S.gateActive) {
      if (S.gateCool > 0) S.gateCool -= dt;
      else if (S.qi + 1 < S.qs.length && !obsNear) spawnGate();
      else if (S.qi + 1 >= S.qs.length && S.rows.length === 0) endGame('complete');
    }
    if (!gateAhead && !obsNear && S.qi + 1 < S.qs.length) {
      S.spawnT -= dt;
      if (S.spawnT <= 0) { spawnObs(); S.spawnT = rnd(0.9, 1.5); }
    }
  }

  /* ---------- 3D rendering: perspective camera behind the runner, world units ---------- */
  var DEPTH = 70, LANE_W = 2.8, CAM_D = 10, CAM_Y = 2.6, FOCAL_K = 1.45;
  var camX = 0, shakeX = 0, shakeY = 0, FOCAL = 0, PARTS = [];

  // world (x, y, d) -> screen; d is distance ahead of the runner
  function P(x, y, d) {
    var rel = d + CAM_D;
    if (rel < 0.6) return null;
    var k = FOCAL / rel;
    return { x: W / 2 + (x - camX) * k + shakeX, y: HOR + (CAM_Y - y) * k + shakeY, k: k };
  }
  function quad(pts, fill) {
    for (var i = 0; i < pts.length; i++) if (!pts[i]) return;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (var j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  // axis-aligned box: front face + top face (when the camera is above it)
  function box(x0, x1, y0, y1, d0, d1, front, top) {
    var a = P(x0, y1, d0), b = P(x1, y1, d0), c = P(x1, y0, d0), e = P(x0, y0, d0);
    if (!a || !b || !c || !e) return;
    if (CAM_Y > y1 && top) {
      var f = P(x0, y1, d1), g = P(x1, y1, d1);
      if (f && g) quad([a, b, g, f], top);
    }
    quad([a, b, c, e], front);
  }
  function wrapText(text, maxW, fs, maxLines) {
    ctx.font = fs + 'px system-ui,Tahoma,sans-serif';
    var words = String(text || '').split(/\s+/), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var tryL = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(tryL).width <= maxW || !cur) cur = tryL;
      else { lines.push(cur); cur = words[i]; }
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = clip(lines[maxLines - 1], Math.max(4, Math.floor(maxW / (fs * 0.55)))); }
    return lines;
  }

  function gateEdge(r, idx) {
    if (!r.done) return '#00e5ff';
    if (idx === r.correctLane) return '#4ade80';
    return (r.q.chosenLane === idx) ? '#f87171' : '#475569';
  }

  function drawGate(r) {
    var d = r.z * DEPTH;
    var TOP = 3.4, BOT = 0.6, HW = 1.25;
    for (var idx = 0; idx < 3; idx++) {
      var x = (idx - 1) * LANE_W, text = r.lanes[idx], edge = gateEdge(r, idx);
      // posts
      box(x - HW - 0.12, x - HW, 0, TOP, d, d + 0.25, edge, edge);
      box(x + HW, x + HW + 0.12, 0, TOP, d, d + 0.25, edge, edge);
      // top beam
      box(x - HW, x + HW, TOP, TOP + 0.18, d, d + 0.25, edge, edge);
      // panel
      var a = P(x - HW, TOP, d), c = P(x + HW, BOT, d);
      if (!a || !c) continue;
      quad([a, P(x + HW, TOP, d), P(x + HW, BOT, d), P(x - HW, BOT, d)], text ? 'rgba(22,12,52,0.9)' : 'rgba(40,40,60,0.35)');
      ctx.strokeStyle = edge; ctx.lineWidth = Math.max(1, 0.08 * a.k);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(P(x + HW, TOP, d).x, P(x + HW, TOP, d).y);
      ctx.lineTo(c.x, c.y); ctx.lineTo(P(x - HW, BOT, d).x, P(x - HW, BOT, d).y); ctx.closePath(); ctx.stroke();
      if (text) {
        var pw = (c.x - a.x), fs = clamp(a.k * 0.36, 9, 24);
        var lines = wrapText(text, pw * 0.86, fs, 3);
        ctx.fillStyle = '#f5f3ff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = fs + 'px system-ui,Tahoma,sans-serif';
        var cy = (a.y + c.y) / 2, lh = fs * 1.2, startY = cy - (lines.length - 1) * lh / 2;
        for (var li = 0; li < lines.length; li++) ctx.fillText(lines[li], (a.x + c.x) / 2, startY + li * lh);
      }
    }
  }

  function drawObs(r) {
    var d = r.z * DEPTH;
    for (var k = 0; k < r.lanes.length; k++) {
      var x = (r.lanes[k] - 1) * LANE_W, HW = 1.25;
      if (r.type === 'bar') box(x - HW, x + HW, 0, 2.0, d, d + 0.9, '#b91c1c', '#f87171');
      else if (r.type === 'low') box(x - HW, x + HW, 0, 0.9, d, d + 0.9, '#b45309', '#fbbf24');
      else box(x - HW, x + HW, 1.5, 2.6, d, d + 0.9, '#0e7490', '#67e8f9');
    }
  }

  function drawBuilding(b) {
    box(b.x0, b.x1, 0, b.h, b.d, b.d + 4, '#120d2e', '#241a4d');
    // window strip (lit)
    var a = P(b.x0 + 0.4, b.h * 0.7, b.d), c = P(b.x1 - 0.4, b.h * 0.7 - 0.5, b.d);
    if (a && c) quad([a, P(b.x1 - 0.4, b.h * 0.7, b.d), c, P(b.x0 + 0.4, b.h * 0.7 - 0.5, b.d)], 'rgba(0,229,255,0.35)');
  }

  function drawRunner() {
    var px = S.px * LANE_W;
    var air = S.jumpT > 0 ? Math.sin(Math.PI * (1 - S.jumpT / JUMP_T)) * 2.2 : 0;
    var sy = S.slideT > 0 ? 0.55 : 1;
    if (S.inv > 0 && Math.floor(S.t * 16) % 2 === 0) return;
    var swing = Math.sin(S.t * 14) * 0.35 * (air > 0 ? 0 : 1);
    var base = air;
    function Y(v) { return base + v * sy; }
    // shadow
    var sh = P(px, 0, 0.01);
    if (sh) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, sh.k * 0.7, sh.k * 0.2, 0, 0, Math.PI * 2); ctx.fill(); }
    // legs
    box(px - 0.5, px - 0.12, Y(0), Y(0.95), -0.2 + swing * 0.2, 0.2 + swing * 0.2, '#0f172a', '#334155');
    box(px + 0.12, px + 0.5, Y(0), Y(0.95), -0.2 - swing * 0.2, 0.2 - swing * 0.2, '#0f172a', '#334155');
    // torso (navy jacket with purple trim)
    box(px - 0.5, px + 0.5, Y(0.95), Y(1.75), -0.25, 0.25, '#1e1b4b', '#4c1d95');
    box(px - 0.5, px + 0.5, Y(1.2), Y(1.28), -0.26, -0.24, '#a855f7', '#c084fc');
    // head
    var hp = P(px, Y(2.1), 0);
    if (hp) {
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(hp.x, hp.y, 0.32 * hp.k, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawParticles() {
    for (var i = 0; i < PARTS.length; i++) {
      var p = PARTS[i], s = P(p.x, p.y, p.d);
      if (!s) continue;
      ctx.globalAlpha = clamp(p.life / 0.8, 0, 1);
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(s.x, s.y, Math.max(1.5, 0.12 * s.k), 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function spawnBurst(lane) {
    var x = (lane - 1) * LANE_W;
    for (var i = 0; i < 28; i++) {
      PARTS.push({ x: x + rnd(-1, 1), y: rnd(1, 3), d: rnd(0, 2), vx: rnd(-2, 2), vy: rnd(1, 4), vd: rnd(-2, 0), life: 0.8,
                   c: i % 3 === 0 ? '#fde68a' : (i % 3 === 1 ? '#4ade80' : '#c084fc') });
    }
  }
  function updateParticles(dt) {
    for (var i = PARTS.length - 1; i >= 0; i--) {
      var p = PARTS[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.d += p.vd * dt; p.vy -= 6 * dt;
      if (p.life <= 0) PARTS.splice(i, 1);
    }
  }

  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // sky
    var g = ctx.createLinearGradient(0, 0, 0, HOR + 40);
    g.addColorStop(0, '#05041a'); g.addColorStop(0.6, '#1a0f3a'); g.addColorStop(1, '#2a1656');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // road (static strips, scroll by offset)
    var off = (S.t * S.zSpeed * DEPTH) % 4;
    for (var d0 = -2; d0 < DEPTH; d0 += 4) {
      var a = d0 - off, b = a + 4;
      var pts = [P(-3.6, 0, a), P(3.6, 0, a), P(3.6, 0, b), P(-3.6, 0, b)];
      var odd = Math.floor((d0 + 2) / 4) % 2 === 0;
      quad(pts, odd ? '#14102e' : '#1b1442');
    }
    // lane separators
    ctx.lineWidth = 2;
    [-LANE_W / 2, LANE_W / 2].forEach(function (x) {
      ctx.strokeStyle = 'rgba(0,229,255,0.5)';
      var p1 = P(x, 0, 0), p2 = P(x, 0, DEPTH);
      if (p1 && p2) { ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
    });
    // world items, far first
    var items = [];
    for (var i = 0; i < 9; i++) {
      var side = (i % 2 ? 1 : -1);
      var d = ((i * 14) - ((S.t * S.zSpeed * DEPTH) % 14) + 14 * 9) % (14 * 9) - CAM_D + 2;
      var h = 10 + ((i * 37) % 23);
      items.push({ d: d, fn: (function (dd, hh, ss) {
        return function () { drawBuilding({ x0: ss * (LANE_W * 2 + 1.5), x1: ss * (LANE_W * 2 + 1.5) + (ss > 0 ? 3 : -3), h: hh, d: dd }); };
      })(d, h, side) });
    }
    for (var j = 0; j < S.rows.length; j++) {
      var r = S.rows[j];
      if (r.z < 0) continue;
      (function (rr) {
        items.push({ d: rr.z * DEPTH, fn: function () { if (rr.kind === 'gate') drawGate(rr); else drawObs(rr); } });
      })(r);
    }
    items.sort(function (p, q) { return q.d - p.d; });
    for (var k = 0; k < items.length; k++) items[k].fn();
    drawParticles();
    drawRunner();

    // horizon haze
    var hz = ctx.createLinearGradient(0, HOR - 60, 0, HOR + 40);
    hz.addColorStop(0, 'rgba(192,132,252,0)'); hz.addColorStop(1, 'rgba(192,132,252,0.18)');
    ctx.fillStyle = hz; ctx.fillRect(0, HOR - 60, W, 100);

    if (S.flashT > 0) { ctx.fillStyle = 'rgba(255,60,90,' + (S.flashT * 0.5).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
    if (S.countdown > 0) {
      var n = Math.ceil(S.countdown);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fde68a'; ctx.font = 'bold 96px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(S.countdown > 0.5 ? String(n) : 'RUN!', W / 2, H * 0.45);
    }
  }

  /* ---------- HUD ---------- */
  function updateHud() {
    if (!hudEls || !S) return;
    hudEls.score.textContent = L('النقاط ', 'Score ') + S.score;
    hudEls.hearts.textContent = '♥'.repeat(Math.max(0, S.hearts)) + '♡'.repeat(Math.max(0, 3 - S.hearts));
    hudEls.combo.textContent = S.combo > 1 ? ('×' + S.combo) : '';
    hudEls.dist.textContent = Math.floor(S.dist) + ' m';
    hudEls.prog.textContent = Math.max(0, S.qi + 1) + ' / ' + S.qs.length;
    var q = (S.qi >= 0 && S.qi < S.qs.length) ? S.qs[S.qi] : null;
    var key = q ? S.qi : -1;
    if (key !== S.lastHudQ) { S.lastHudQ = key; hudEls.q.textContent = q ? q.body : ''; }
    hudEls.msg.textContent = S.msgT > 0 ? S.msg : '';
  }

  /* ---------- loop & input ---------- */
  function frame(ts) {
    var dt = Math.min(0.05, (ts - lastT) / 1000 || 0.016);
    lastT = ts;
    update(dt);
    if (S) { draw(); updateHud(); }
    if (S && !S.over) raf = requestAnimationFrame(frame);
    else raf = 0;
  }
  function startLoop() {
    cancelAnimationFrame(raf);
    lastT = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function move(dir) {
    if (!S || S.paused || S.over || S.countdown > 0) return;
    S.tx = clamp(S.tx + dir, -1, 1);
    S.tx = Math.round(S.tx);
  }
  function jump() { if (S && !S.paused && !S.over && S.countdown <= 0 && S.jumpT <= 0) S.jumpT = JUMP_T; }
  function slide() { if (S && !S.paused && !S.over && S.countdown <= 0 && S.slideT <= 0) S.slideT = SLIDE_T; }

  function onKey(e) {
    if (!root || !S) return;
    if (e.key === 'ArrowLeft') { move(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { move(1); e.preventDefault(); }
    else if (e.key === 'ArrowUp' || e.key === ' ') { jump(); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { slide(); e.preventDefault(); }
    else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { togglePause(); }
  }
  function onPointerDown(e) { pointer = { x: e.clientX, y: e.clientY }; }
  function onPointerUp(e) {
    if (!pointer) return;
    var dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
    pointer = null;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? -1 : 1);
    else if (dy < -SWIPE) jump();
    else if (dy > SWIPE) slide();
  }

  function togglePause() {
    if (!S || S.over) return;
    S.paused = !S.paused;
    showPause(S.paused);
  }

  /* ---------- design system (injected once) ---------- */
  var CSS_DONE = false;
  var CSS = [
    '.arun{font-family:system-ui,Tahoma,sans-serif;color:#f5f3ff}',
    '.arun-screen{position:absolute;inset:0;overflow:auto;background:radial-gradient(120% 80% at 50% 0%,#2a1656 0%,#0b0820 55%,#05041a 100%);display:flex;flex-direction:column;align-items:center;padding:20px 14px 28px;box-sizing:border-box;z-index:5}',
    '.arun-logo{font:900 36px/1 system-ui,Tahoma;letter-spacing:3px;background:linear-gradient(90deg,#fde68a,#f0abfc,#67e8f9);-webkit-background-clip:text;background-clip:text;color:transparent;text-align:center;filter:drop-shadow(0 0 12px rgba(192,132,252,.45))}',
    '.arun-tag{font-size:11px;letter-spacing:3px;color:#c4b5fd;margin-top:8px;text-align:center}',
    '.arun-card{width:100%;max-width:460px;background:linear-gradient(160deg,rgba(40,24,84,.92),rgba(14,8,40,.94));border:1px solid rgba(168,85,247,.45);border-radius:20px;padding:16px;box-shadow:0 10px 40px rgba(124,58,237,.25);margin-top:14px;box-sizing:border-box}',
    '.arun-h{font-weight:700;font-size:13px;color:#c4b5fd;margin:0 0 10px;letter-spacing:.5px}',
    '.arun-btn{display:block;width:100%;padding:13px;border-radius:14px;border:1px solid rgba(192,132,252,.6);background:rgba(255,255,255,.04);color:#fff;font:700 15px system-ui,Tahoma;cursor:pointer;margin-top:10px;box-sizing:border-box}',
    '.arun-btn:active{transform:scale(.98)}',
    '.arun-btn.primary{background:linear-gradient(135deg,#7c3aed,#c026d3);border-color:transparent;box-shadow:0 0 24px rgba(192,38,211,.45);font-size:17px;padding:16px}',
    '.arun-btn.ghost{background:transparent}',
    '.arun-btn:disabled{opacity:.42;cursor:not-allowed}',
    '.arun-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '.arun-tile{border-radius:14px;padding:12px;border:1px solid rgba(124,58,237,.4);background:rgba(20,12,50,.7);color:#fff;text-align:start;cursor:pointer;font:600 14px system-ui,Tahoma;box-sizing:border-box}',
    '.arun-tile.on{border-color:#e879f9;box-shadow:0 0 18px rgba(232,121,249,.35);background:linear-gradient(135deg,rgba(124,58,237,.5),rgba(192,38,211,.35))}',
    '.arun-tile small{display:block;font-size:11px;color:#c4b5fd;font-weight:500;margin-top:4px}',
    '.arun-seg{display:flex;gap:6px;flex-wrap:wrap}',
    '.arun-chip{flex:1 1 auto;min-width:64px;padding:9px 10px;border-radius:999px;border:1px solid rgba(124,58,237,.5);background:rgba(20,12,50,.7);color:#fff;cursor:pointer;font:600 13px system-ui,Tahoma;text-align:center}',
    '.arun-chip.on{background:linear-gradient(135deg,#7c3aed,#c026d3);border-color:transparent;box-shadow:0 0 14px rgba(192,38,211,.4)}',
    '.arun-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}',
    '.arun-stat{border-radius:14px;padding:10px 6px;background:rgba(124,58,237,.14);border:1px solid rgba(124,58,237,.3);text-align:center}',
    '.arun-stat b{display:block;font:800 18px system-ui;color:#fde68a}',
    '.arun-stat span{font-size:11px;color:#c4b5fd}',
    '.arun-hint{font-size:12px;color:#94a3b8;text-align:center;margin-top:8px}',
    '.arun-err{color:#fca5a5;text-align:center;min-height:18px;font-size:13px;margin-top:8px}',
    '.arun-hud{position:absolute;left:0;right:0;top:0;padding:10px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;z-index:2;pointer-events:none}',
    '.arun-hud button{pointer-events:auto}',
    '.arun-chipbox{background:rgba(12,8,34,.72);border:1px solid rgba(192,132,252,.35);border-radius:14px;padding:6px 10px;backdrop-filter:blur(6px);font:700 13px system-ui,Tahoma;color:#fff;display:flex;gap:6px;align-items:center;white-space:nowrap}',
    '.arun-q{position:absolute;left:12px;right:12px;top:84px;padding:12px 14px;border-radius:16px;background:linear-gradient(180deg,rgba(20,12,50,.8),rgba(20,12,50,.55));border:1px solid rgba(168,85,247,.55);box-shadow:0 0 24px rgba(124,58,237,.25);backdrop-filter:blur(8px);font:700 15px/1.45 system-ui,Tahoma;text-align:center;z-index:2;pointer-events:none}',
    '.arun-q small{display:block;font-size:10px;letter-spacing:2px;color:#c4b5fd;margin-bottom:4px;font-weight:600}',
    '.arun-toast{position:absolute;left:0;right:0;bottom:26px;text-align:center;z-index:2;pointer-events:none}',
    '.arun-toast span{display:inline-block;padding:8px 16px;border-radius:999px;background:rgba(7,6,26,.85);border:1px solid rgba(253,230,138,.5);color:#fde68a;font:800 15px system-ui,Tahoma}',
    '.arun-pill{width:42px;height:42px;border-radius:14px;border:1px solid rgba(192,132,252,.5);background:rgba(12,8,34,.78);color:#fff;font-size:15px;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}',
    '.arun-review{border-top:1px solid rgba(124,58,237,.35);padding:10px 0}',
    '.arun-review .y{color:#4ade80}.arun-review .n{color:#f87171}',
    '.arun-badge{display:inline-block;font-size:10px;letter-spacing:1px;padding:2px 8px;border-radius:999px;background:rgba(253,230,138,.15);color:#fde68a;border:1px solid rgba(253,230,138,.4);margin-inline-start:6px}'
  ].join('\n');
  function injectCss() {
    if (CSS_DONE) return;
    CSS_DONE = true;
    var st = document.createElement('style');
    st.setAttribute('data-arun', '1');
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ---------- screens ---------- */
  function clearOverlays() {
    var o = root.querySelectorAll('[data-run-overlay]');
    for (var i = 0; i < o.length; i++) o[i].remove();
  }
  function screen(kind) {
    var o = el('div', '', '');
    o.className = 'arun-screen';
    o.setAttribute('data-run-overlay', kind);
    root.appendChild(o);
    return o;
  }
  function cls(tag, className, text) {
    var e = document.createElement(tag);
    e.className = className;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }
  function btn(text, onClick, kind) {
    var b = cls('button', 'arun-btn' + (kind ? ' ' + kind : ''), text);
    b.type = 'button';
    b.onclick = onClick;
    return b;
  }
  function card(children) {
    var c = cls('div', 'arun-card');
    children.forEach(function (x) { c.appendChild(x); });
    return c;
  }
  function header(title, sub) {
    var w = cls('div', '');
    w.style.cssText = 'text-align:center;margin-top:6px';
    w.appendChild(cls('div', 'arun-logo', title));
    if (sub) w.appendChild(cls('div', 'arun-tag', sub));
    return w;
  }

  function showHome() {
    clearOverlays(); stopGame(false);
    var o = screen('home');
    var c1 = header('APEX RUN', 'RUN. THINK. ANSWER. WIN.');
    o.appendChild(c1);
    var c = card([]);
    c.appendChild(btn(L('▶  العب الآن', 'PLAY NOW'), showSetup, 'primary'));
    var modes = cls('div', 'arun-grid');
    modes.style.marginTop = '12px';
    modes.appendChild(tileBtn(L('الجري الفردي', 'Solo Run'), L('ضد أفضل نتيجة لك', 'Beat your best'), true, showSetup));
    modes.appendChild(tileBtn(L('سباق الأصدقاء', 'Friend Race'), L('قريباً', 'Coming soon'), false, null));
    modes.appendChild(tileBtn(L('معركة القبائل', 'Tribe Battle'), L('قريباً', 'Coming soon'), false, null));
    modes.appendChild(tileBtn(L('تحدي اليوم', 'Daily Challenge'), L('قريباً', 'Coming soon'), false, null));
    c.appendChild(modes);
    o.appendChild(c);
    var stats = cls('div', 'arun-stats');
    var b1 = cls('div', 'arun-stat'), b2 = cls('div', 'arun-stat'), b3 = cls('div', 'arun-stat');
    b1.appendChild(cls('b', '', '—')); b1.appendChild(cls('span', '', L('أفضل نتيجة', 'Best score')));
    b2.appendChild(cls('b', '', '—')); b2.appendChild(cls('span', '', L('آخر نتيجة', 'Last score')));
    b3.appendChild(cls('b', '', '0')); b3.appendChild(cls('span', '', L('جولات', 'Runs')));
    stats.appendChild(b1); stats.appendChild(b2); stats.appendChild(b3);
    var sc = card([cls('div', 'arun-h', L('إحصائياتك', 'Your stats')), stats]);
    o.appendChild(sc);
    Promise.all([BR.get('best'), BR.get('last'), BR.get('count')]).then(function (r) {
      if (r[0]) b1.firstChild.textContent = String(r[0].score);
      if (r[1]) b2.firstChild.textContent = String(r[1].score);
      b3.firstChild.textContent = String(r[2] || 0);
    }).catch(function () {});
    o.appendChild(closeLink());
  }
  function tileBtn(title, sub, enabled, onClick) {
    var b = cls('button', 'arun-tile');
    b.type = 'button';
    b.disabled = !enabled;
    b.appendChild(document.createTextNode(title));
    b.appendChild(cls('small', '', sub));
    if (enabled && onClick) { b.classList.add('on'); b.onclick = onClick; }
    return b;
  }
  function closeLink() {
    var w = cls('div', '');
    w.style.cssText = 'margin-top:14px';
    var b = btn(L('إغلاق', 'Close'), close, 'ghost');
    w.appendChild(b);
    return w;
  }

  function showSetup() {
    clearOverlays(); stopGame(false);
    var o = screen('setup');
    o.appendChild(header(L('اختر جولتك', 'Choose your run'), L('المادة · الصعوبة · عدد الأسئلة', 'Subject · Difficulty · Questions')));
    var status = cls('div', 'arun-err', '');
    var c = card([]);
    o.appendChild(c);
    o.appendChild(status);
    BR.bank().then(function (bank) {
      if (!bank.length) { status.textContent = L('لا توجد أسئلة صالحة في بنك الأسئلة', 'No usable questions in the bank'); return; }
      var subjects = [];
      bank.forEach(function (q) { if (q.subject && subjects.indexOf(q.subject) < 0) subjects.push(q.subject); });
      subjects.sort();
      var sel = { subject: subjects[0] || '', difficulty: 'any', count: 10 };
      var sub = cls('div', 'arun-hint', '');
      function refreshSub() {
        var n = bank.filter(function (q) { return q.subject === sel.subject && (sel.difficulty === 'any' || Number(q.difficulty) === Number(sel.difficulty)); }).length;
        sub.textContent = L('أسئلة متاحة: ', 'Available: ') + n;
      }
      // subjects as tiles
      c.appendChild(cls('div', 'arun-h', L('المادة', 'Subject')));
      var grid = cls('div', 'arun-grid');
      var tiles = [];
      subjects.forEach(function (s) {
        var t = cls('button', 'arun-tile' + (s === sel.subject ? ' on' : ''), s);
        t.type = 'button';
        t.onclick = function () {
          sel.subject = s;
          tiles.forEach(function (x) { x.classList.remove('on'); }); t.classList.add('on');
          refreshSub();
        };
        tiles.push(t); grid.appendChild(t);
      });
      c.appendChild(grid);
      c.appendChild(chipRow(L('الصعوبة', 'Difficulty'), [
        { label: L('الكل', 'Any'), value: 'any' }, { label: L('سهل', 'Easy'), value: 1 },
        { label: L('متوسط', 'Medium'), value: 2 }, { label: L('صعب', 'Hard'), value: 3 }],
        'difficulty', sel, refreshSub));
      c.appendChild(chipRow(L('عدد الأسئلة', 'Questions'), [
        { label: '10', value: 10 }, { label: '20', value: 20 }, { label: '30', value: 30 },
        { label: L('لا نهائي', 'Endless'), value: 999 }], 'count', sel, refreshSub));
      c.appendChild(sub);
      refreshSub();
      c.appendChild(btn(L('ابدأ الجولة', 'START RUN'), function () {
        if (!sel.subject) { status.textContent = L('اختر مادة', 'Choose a subject'); return; }
        var qs = buildRound(bank, sel);
        if (!qs.length) { status.textContent = L('لا توجد أسئلة كافية لهذا الاختيار', 'Not enough questions for this choice'); return; }
        startGame({ subject: sel.subject, difficulty: sel.difficulty, count: sel.count }, qs);
      }, 'primary'));
      c.appendChild(btn(L('رجوع', 'Back'), showHome, 'ghost'));
    }).catch(function () { status.textContent = L('تعذّر تحميل بنك الأسئلة', 'Could not load the question bank'); });
  }
  function chipRow(label, opts, key, sel, onChange) {
    var w = cls('div', '');
    w.style.marginTop = '12px';
    w.appendChild(cls('div', 'arun-h', label));
    var line = cls('div', 'arun-seg');
    opts.forEach(function (op) {
      var b = cls('button', 'arun-chip' + (sel[key] === op.value ? ' on' : ''), op.label);
      b.type = 'button';
      b.onclick = function () {
        sel[key] = op.value;
        line.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        if (onChange) onChange();
      };
      line.appendChild(b);
    });
    w.appendChild(line);
    return w;
  }

  function startGame(cfg, qs) {
    clearOverlays();
    S = newSession(cfg, qs);
    S.tx = 0; S.px = 0;
    lastType = '';
    S.spawnT = 1.6;
    hudEls.top.style.display = 'flex';
    hudEls.qbox.style.display = 'block';
    startLoop();
  }

  function showPause(on) {
    clearOverlays();
    if (!on) return;
    var o = screen('pause');
    o.style.background = 'rgba(7,6,26,0.82)';
    var c = card([cls('div', 'arun-h', L('متوقفة مؤقتاً', 'PAUSED'))]);
    c.style.marginTop = 'auto'; c.style.marginBottom = 'auto';
    c.appendChild(btn(L('استمرار', 'Resume'), function () { S.paused = false; clearOverlays(); }, 'primary'));
    c.appendChild(btn(L('إعادة الجولة', 'Restart'), function () { startGame(S.cfg, buildRound(BR_BANK, S.cfg)); }, ''));
    c.appendChild(btn(L('الرئيسية', 'Home'), showHome, 'ghost'));
    o.appendChild(c);
  }

  var BR_BANK = [];
  function endGame(reason) {
    if (!S || S.over) return;
    S.over = true; S.reason = reason;
    var cfg0 = S.cfg, qs0 = S.qs;
    var answered = S.correct + S.wrong;
    var acc = answered ? Math.round(S.correct / answered * 100) : 0;
    var run = { score: S.score, correct: S.correct, total: answered, accuracy: acc, dist: Math.floor(S.dist), at: Date.now(), subject: S.cfg.subject };
    var review = qs0.filter(function (q) { return q.ok !== null; });
    var won = reason === 'complete';
    BR.get('best').then(function (b) {
      if (!b || run.score > b.score) BR.set('best', run);
      BR.set('last', run);
      return BR.get('count');
    }).then(function (n) { BR.set('count', (n || 0) + 1); }).catch(function () {});
    clearOverlays();
    var o = screen('over');
    o.style.background = 'radial-gradient(120% 80% at 50% 0%,#3b1a6e 0%,#0b0820 60%,#05041a 100%)';
    var box = cls('div', 'arun-card');
    box.style.marginTop = 'auto';
    box.appendChild(cls('div', 'arun-logo', won ? L('أحسنت!', 'WELL DONE') : L('انتهت الجولة', 'RUN OVER')));
    var big = cls('div', '');
    big.style.cssText = 'text-align:center;margin:10px 0 4px;font:900 44px/1 system-ui;color:#fde68a;text-shadow:0 0 18px rgba(253,230,138,.45)';
    big.textContent = String(S.score);
    box.appendChild(big);
    box.appendChild(cls('div', 'arun-hint', L('النقاط', 'SCORE')));
    var stats = cls('div', 'arun-stats');
    [[L('الدقة', 'Accuracy'), acc + '%'], [L('صحيح', 'Correct'), S.correct], [L('خطأ', 'Wrong'), S.wrong],
     [L('المسافة', 'Distance'), Math.floor(S.dist) + ' m'], [L('أفضل كومبو', 'Best combo'), S.bestCombo], [L('الأسئلة', 'Questions'), answered]
    ].forEach(function (p) {
      var t = cls('div', 'arun-stat');
      t.appendChild(cls('b', '', p[1])); t.appendChild(cls('span', '', p[0]));
      stats.appendChild(t);
    });
    box.appendChild(stats);
    if (review.length) {
      box.appendChild(cls('div', 'arun-h', L('مراجعة الأسئلة', 'Review')));
      var rv = cls('div', '');
      rv.style.cssText = 'max-height:34vh;overflow:auto';
      review.forEach(function (q) {
        var item = cls('div', 'arun-review');
        item.appendChild(cls('div', '', q.body));
        var your = q.chosenLane >= 0 ? q.lanes[q.chosenLane] : L('لم تختر', 'No choice');
        item.appendChild(cls('div', q.ok ? 'y' : 'n', L('إجابتك: ', 'Your answer: ') + (your || '—')));
        if (!q.ok) item.appendChild(cls('div', 'y', L('الصحيحة: ', 'Correct: ') + q.correctText));
        if (q.explanation) { var ex = cls('div', '', q.explanation); ex.style.cssText = 'color:#cbd5e1;font-size:13px;margin-top:4px'; item.appendChild(ex); }
        rv.appendChild(item);
      });
      box.appendChild(rv);
    }
    box.appendChild(btn(L('العب مرة أخرى', 'PLAY AGAIN'), function () { startGame(cfg0, buildRound(BR_BANK, cfg0)); }, 'primary'));
    box.appendChild(btn(L('الرئيسية', 'HOME'), showHome, ''));
    o.appendChild(box);
    stopGame(false);
    updateHud();
  }

  function stopGame(keepState) {
    cancelAnimationFrame(raf); raf = 0;
    if (!keepState) S = null;
  }

  /* ---------- hud & lifecycle ---------- */
  function buildShell() {
    injectCss();
    root = el('div', 'position:fixed;inset:0;z-index:9500;background:#07061a;font-family:system-ui,Tahoma,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none');
    root.className = 'arun';
    root.setAttribute('dir', EN ? 'ltr' : 'rtl');
    root.setAttribute('data-kb', '1');
    cvs = el('canvas', 'position:absolute;inset:0;width:100%;height:100%;display:block');
    root.appendChild(cvs);
    ctx = cvs.getContext('2d');

    var top = cls('div', 'arun-hud');
    var left = cls('div', ''); left.style.cssText = 'display:flex;flex-direction:column;gap:6px';
    var score = cls('div', 'arun-chipbox', '');
    var hearts = cls('div', 'arun-chipbox', '');
    hearts.style.color = '#f472b6'; hearts.style.letterSpacing = '2px';
    left.appendChild(score); left.appendChild(hearts);
    var mid = cls('div', ''); mid.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:6px';
    var combo = cls('div', 'arun-chipbox', ''); combo.style.color = '#fde68a';
    var dist = cls('div', 'arun-chipbox', '');
    mid.appendChild(combo); mid.appendChild(dist);
    var right = cls('div', ''); right.style.cssText = 'display:flex;flex-direction:column;align-items:flex-end;gap:6px';
    var prog = cls('div', 'arun-chipbox', '');
    var pause = cls('button', 'arun-pill', '❚❚');
    pause.type = 'button';
    pause.onclick = function () { togglePause(); };
    right.appendChild(prog); right.appendChild(pause);
    top.appendChild(left); top.appendChild(mid); top.appendChild(right);
    root.appendChild(top);

    var qbox = cls('div', 'arun-q', '');
    qbox.appendChild(cls('small', '', L('السؤال', 'QUESTION')));
    var qtext = cls('div', '', '');
    qbox.appendChild(qtext);
    root.appendChild(qbox);

    var msgbox = cls('div', 'arun-toast', '');
    var msgtext = cls('span', '', '');
    msgbox.appendChild(msgtext);
    root.appendChild(msgbox);

    hudEls = { top: top, score: score, hearts: hearts, combo: combo, dist: dist, prog: prog, q: qtext, qbox: qbox, msg: msgtext };
    hudEls.msg.parentNode.style.display = 'block';
    top.style.display = 'none';
    qbox.style.display = 'none';

    root.addEventListener('pointerdown', onPointerDown);
    root.addEventListener('pointerup', onPointerUp);
    root.addEventListener('pointercancel', function () { pointer = null; });
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', resize);
    document.body.appendChild(root);
    resize();
  }

  function resize() {
    if (!cvs) return;
    var r = root.getBoundingClientRect();
    W = Math.max(280, r.width); H = Math.max(420, r.height);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = Math.floor(W * DPR); cvs.height = Math.floor(H * DPR);
    HOR = H * 0.36; GROUND = H * 0.86; FOCAL = W * FOCAL_K;
  }

  function close() {
    stopGame(false);
    if (root) {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', resize);
      root.remove();
    }
    root = null; cvs = null; ctx = null; hudEls = null; S = null;
  }

  function open(bridge) {
    BR = bridge;
    EN = (document.documentElement.lang || 'ar') === 'en';
    close();
    buildShell();
    showHome();
    BR_BANK = [];
    BR.bank().then(function (b) { BR_BANK = b; }).catch(function () {});
  }

  window.ApexRun = { open: open, close: close };
})();
