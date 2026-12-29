/* APEX 27 v10 — deterministic muscle-motion session.
   Rebuilt from scratch after Fariss's 2026-12-29 browser/device verdict:
   muscles and timing were wrong. This module is the ONLY clock and the
   ONLY source of joint angle, phase, direction and angular velocity.
   The viewer commits one immutable sample to FK/shader, slider and text;
   no separate t0/dir/slider state can drift away from the visible pose.

   Timing is anatomical teaching time, not a fixed 2.4 s for every joint:
   one-way duration follows angular excursion (30 deg/s mean at 1x,
   minimum-jerk profile, 800 ms hold at each end). Frame gaps are capped
   so a janky phone slows the demonstration instead of jumping poses.
   Pause/resume and speed changes preserve phase exactly. */
(function (global) {
  'use strict';
  var HOLD_MS = 800;
  var MAX_FRAME_MS = 50;
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function minimumJerk(t) {
    t = clamp(t, 0, 1);
    return t * t * t * (10 - 15 * t + 6 * t * t);
  }
  function minimumJerkDerivative(t) {
    t = clamp(t, 0, 1);
    return 30 * t * t * (1 - t) * (1 - t);
  }
  function durationFor(from, to, reduced) {
    var excursion = Math.abs((+to || 0) - (+from || 0));
    var meanDegPerSec = reduced ? 20 : 30;
    return clamp(excursion / meanDegPerSec * 1000, reduced ? 3500 : 2500, 8000);
  }
  function create(opts) {
    opts = opts || {};
    var from = +opts.from || 0;
    var to = opts.to == null ? from : +opts.to;
    var reduced = !!opts.reduced;
    var durationMs = durationFor(from, to, reduced);
    var phase = clamp(+opts.phase || 0, 0, 1); /* 0=from, 1=to */
    var direction = opts.direction < 0 ? -1 : 1;
    var playing = false;
    var speed = clamp(+opts.speed || 1, 0.25, 2);
    var holdLeftMs = 0;
    var lastNow = null;
    var manualVelocity = 0;
    var lastManualAt = null;
    var lastManualJoint = null;

    function jointAt(p) { return from + (to - from) * minimumJerk(p); }
    function phaseForJoint(joint) {
      if (to === from) return 0;
      var target = clamp((joint - from) / (to - from), 0, 1);
      var lo = 0, hi = 1;
      for (var i = 0; i < 40; i++) {
        var mid = (lo + hi) / 2;
        if (minimumJerk(mid) < target) lo = mid; else hi = mid;
      }
      return (lo + hi) / 2;
    }
    function sample(now, dtMs) {
      var joint = jointAt(phase);
      var velocity = 0;
      if (playing && holdLeftMs <= 0 && durationMs > 0) {
        velocity = direction * (to - from) *
          minimumJerkDerivative(phase) / (durationMs / 1000) * speed;
      } else if (!playing) {
        velocity = manualVelocity;
        if (lastManualAt != null && now != null && now - lastManualAt > 180)
          velocity = 0;
      }
      return Object.freeze({
        from: from, to: to, phase: phase, direction: direction,
        jointDeg: joint, velocityDegSec: velocity,
        playing: playing, holding: playing && holdLeftMs > 0,
        speed: speed, durationMs: durationMs, dtMs: dtMs || 0,
        atFrom: phase <= 0, atTo: phase >= 1
      });
    }
    function advance(now) {
      if (lastNow == null) { lastNow = now; return sample(now, 0); }
      var rawDt = Math.max(0, now - lastNow);
      lastNow = now;
      if (!playing) return sample(now, 0);
      var dt = Math.min(MAX_FRAME_MS, rawDt) * speed;
      var remaining = dt;
      var guard = 0;
      while (remaining > 0 && guard++ < 4) {
        if (holdLeftMs > 0) {
          var held = Math.min(remaining, holdLeftMs);
          holdLeftMs -= held;
          remaining -= held;
          if (holdLeftMs <= 0) direction = -direction;
          continue;
        }
        var phaseDelta = remaining / durationMs;
        if (direction > 0) {
          if (phase + phaseDelta >= 1) {
            remaining -= (1 - phase) * durationMs;
            phase = 1;
            holdLeftMs = HOLD_MS;
          } else {
            phase += phaseDelta;
            remaining = 0;
          }
        } else if (phase - phaseDelta <= 0) {
          remaining -= phase * durationMs;
          phase = 0;
          holdLeftMs = HOLD_MS;
        } else {
          phase -= phaseDelta;
          remaining = 0;
        }
      }
      return sample(now, Math.min(MAX_FRAME_MS, rawDt));
    }
    return {
      sample: function (now) { return sample(now, 0); },
      advance: advance,
      play: function (now) {
        if (phase >= 1 && direction > 0) direction = -1;
        if (phase <= 0 && direction < 0) direction = 1;
        playing = true;
        lastNow = now == null ? null : now;
        manualVelocity = 0;
        return sample(now, 0);
      },
      pause: function (now) {
        playing = false;
        lastNow = now == null ? null : now;
        manualVelocity = 0;
        return sample(now, 0);
      },
      toggle: function (now) {
        return playing ? this.pause(now) : this.play(now);
      },
      setSpeed: function (next, now) {
        speed = clamp(+next || 1, 0.25, 2);
        lastNow = now == null ? lastNow : now;
        return sample(now, 0);
      },
      setJoint: function (joint, now) {
        var nextJoint = clamp(+joint || 0, Math.min(from, to), Math.max(from, to));
        if (lastManualAt != null && now != null && now > lastManualAt &&
            lastManualJoint != null) {
          manualVelocity = (nextJoint - lastManualJoint) /
            ((now - lastManualAt) / 1000);
        } else manualVelocity = 0;
        lastManualAt = now == null ? null : now;
        lastManualJoint = nextJoint;
        phase = nextJoint === from ? 0 : nextJoint === to ? 1 : phaseForJoint(nextJoint);
        holdLeftMs = 0;
        direction = phase >= 1 ? -1 : 1;
        playing = false;
        lastNow = now == null ? null : now;
        return sample(now, 0);
      },
      reset: function (now) {
        phase = 0;
        direction = 1;
        holdLeftMs = 0;
        playing = false;
        manualVelocity = 0;
        lastManualAt = null;
        lastManualJoint = null;
        lastNow = now == null ? null : now;
        return sample(now, 0);
      },
      get playing() { return playing; },
      get durationMs() { return durationMs; }
    };
  }
  var api = {
    VERSION: 'motion-session-1', create: create,
    durationFor: durationFor, minimumJerk: minimumJerk,
    minimumJerkDerivative: minimumJerkDerivative,
    HOLD_MS: HOLD_MS, MAX_FRAME_MS: MAX_FRAME_MS
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else global.ApexMotionSession = api;
})(typeof self !== 'undefined' ? self : this);
