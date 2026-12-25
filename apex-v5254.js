var __defProp = Object.defineProperty;
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
(() => {
  var _e2, _t, _a;
  var z = (e, t, s) => () => {
    if (s) throw s[0];
    try {
      return e && (t = e(e = 0)), t;
    } catch (n) {
      throw s = [n], n;
    }
  };
  function y(e, t, s) {
    return Math.min(Math.max(e, t), s);
  }
  function E(e, t) {
    let s = 10 ** t;
    return Math.round(e * s) / s;
  }
  function we(e) {
    return typeof e == "object" && e !== null;
  }
  function W(e) {
    if (!Array.isArray(e)) return false;
    for (let t of e) if (typeof t != "number" || !Number.isFinite(t)) return false;
    return true;
  }
  var k = z(() => {
  });
  function b(e) {
    return !!e && !Array.isArray(e) && typeof e == "object";
  }
  function M(e) {
    return Number.isFinite(e);
  }
  function Rt(e) {
    return "then" in e && typeof e.then == "function";
  }
  function Ft(e, t) {
    let s = e["~standard"].validate(t);
    if (Rt(s)) throw Promise.resolve(s).catch((n) => {
      console.error("Async Standard Schema validation rejected", n);
    }), new TypeError("Async Standard Schema validation is not supported");
    return s;
  }
  function g(e) {
    return { "~standard": { version: 1, vendor: "@open-spaced-repetition/srs-kit", validate: e }, parse(t) {
      let s = e(t);
      if (s.issues) throw new se(s.issues);
      return s.value;
    }, safeParse(t) {
      let s = e(t);
      return s.issues ? { success: false, issues: s.issues } : { success: true, data: s.value };
    } };
  }
  function V(e, t) {
    let s = Ft(e, t);
    if (s.issues) throw new se(s.issues);
    return s.value;
  }
  function Dt(e) {
    return e instanceof Date && e.getTime() !== 0 && Number.isFinite(e.getTime());
  }
  var xt, se, Et, It, At, L, ve, Y, q, ne = z(() => {
    xt = Object.freeze(/* @__PURE__ */ Object.create(null));
    se = class Me extends Error {
      constructor(t) {
        var _a2;
        super(t.map((s) => s.message).join(`
`));
        __publicField(this, "issues");
        this.name = "SRSSchemaError", this.issues = t, (_a2 = Error == null ? void 0 : Error.captureStackTrace) == null ? void 0 : _a2.call(Error, this, Me);
      }
    }, Et = g((e) => !b(e) || Object.keys(e).length > 0 ? { issues: [{ message: "Expected empty object" }] } : { value: {} }), It = g((e) => M(e) ? { value: e } : { issues: [{ message: "Expected finite number" }] });
    At = g((e) => Dt(e) ? { value: e } : { issues: [{ message: "Expected valid Date" }] }), L = g((e) => M(e) && e > 0 && e < 1 ? { value: e } : { issues: [{ message: "desiredRetention must be finite and in (0, 1)" }] }), ve = g((e) => M(e) && e >= 0 ? { value: e } : { issues: [{ message: "elapsedDays must be finite and non-negative" }] }), Y = g((e) => M(e) && e >= 0 ? { value: e } : { issues: [{ message: "scheduledDays must be finite and non-negative" }] }), q = g((e) => {
      if (!b(e)) return { issues: [{ message: "Expected fractional days config" }] };
      let t = e.fractionalDays === void 0 ? false : e.fractionalDays;
      return typeof t != "boolean" ? { issues: [{ message: "Expected fractionalDays to be a boolean" }] } : { value: { fractionalDays: t } };
    });
  });
  var o, Nt, C, xe, Re, d, Tt, Fe, Ee = z(() => {
    ne();
    o = Object.freeze({ Manual: 0, Again: 1, Hard: 2, Good: 3, Easy: 4 }), Nt = Object.freeze([o.Manual, o.Again, o.Hard, o.Good, o.Easy]), C = Object.freeze([o.Again, o.Hard, o.Good, o.Easy]), xe = g((e) => e === o.Manual || e === o.Again || e === o.Hard || e === o.Good || e === o.Easy ? { value: e } : { issues: [{ message: "Expected rating" }] }), Re = g((e) => e === o.Again || e === o.Hard || e === o.Good || e === o.Easy ? { value: e } : { issues: [{ message: "Expected grade" }] }), d = Object.freeze({ New: 0, Learning: 1, Review: 2, Relearning: 3 }), Tt = Object.freeze([d.New, d.Learning, d.Review, d.Relearning]), Fe = g((e) => e === d.New || e === d.Learning || e === d.Review || e === d.Relearning ? { value: e } : { issues: [{ message: "Expected state" }] });
  });
  var j = z(() => {
    ne();
    Ee();
  });
  var B, re = z(() => {
    k();
    j();
    B = g((e) => we(e) && M(e.stability) && M(e.difficulty) ? { value: { stability: e.stability, difficulty: e.difficulty } } : { issues: [{ message: "Expected FSRS memory state" }] });
  });
  var zt, p, X = z(() => {
    zt = class Ie extends Error {
      constructor(t = "FSRS Error") {
        var _a2;
        super(t), this.name = "FSRSError", (_a2 = Error.captureStackTrace) == null ? void 0 : _a2.call(Error, this, Ie);
      }
    }, p = class De extends zt {
      constructor(t) {
        var _a2;
        super(t), this.name = "FSRSValidationError", (_a2 = Error.captureStackTrace) == null ? void 0 : _a2.call(Error, this, De);
      }
    };
  });
  var st, I, Q, nt, qs, $, ss, J, et, ns, rs, tt, rt, it = z(() => {
    X();
    k();
    re();
    j();
    st = 0.1542, I = Object.freeze({ sMin: 1e-3, sMax: 36500, dMin: 1, dMax: 10 }), Q = Object.freeze([0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 1e-3, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, st]), nt = (e, t = true) => [[I.sMin, 100], [I.sMin, 100], [I.sMin, 100], [I.sMin, 100], [I.dMin, I.dMax], [1e-3, 4], [1e-3, 4], [1e-3, 0.75], [0, 4.5], [0, 0.8], [1e-3, 3.5], [1e-3, 5], [1e-3, 0.25], [1e-3, 0.9], [0, 4], [0, 1], [1, 6], [0, e], [0, e], [t ? 0.01 : 0, 0.8], [0.1, 0.8]], qs = g((e) => typeof e == "number" && e >= 0.1 && e <= 0.8 ? { value: e } : { issues: [{ message: "Expected decay between 0.1 and 0.8" }] }), $ = (e, t = 0, s = true) => {
      let n = nt(2, s).slice(0, e.length);
      if (Math.max(0, t) > 1 && e.length >= 19) {
        let r = y(e[11] || 0, n[11][0], n[11][1]), i = y(e[13] || 0, n[13][0], n[13][1]), a = y(e[14] || 0, n[14][0], n[14][1]), c = -(Math.log(r) + Math.log(Math.pow(2, i) - 1) + a * 0.3) / t, l = y(E(Math.sqrt(Math.max(c, 0)), 8), 0.01, 2);
        n[17] = [n[17][0], l], n[18] = [n[18][0], l];
      }
      return n.map(([r, i], a) => y(e[a] || 0, r, i));
    }, ss = (e, t = 0, s = true) => {
      let n = $(Array.from(e), t, s);
      if (!(e.length === Q.length && n.every((r, i) => r === e[i]))) throw new p("Expected FSRS6 weights within model bounds.");
      return e;
    }, J = (e) => {
      if (!Array.isArray(e) || e.length === 0) return [...Q];
      switch (e.length) {
        case 21:
          return Array.from(e);
        case 19:
          return Array.from(e).concat([0, 0.5]);
        case 17: {
          let t = Array.from(e);
          return t[4] = +(t[5] * 2 + t[4]).toFixed(8), t[5] = +(Math.log(t[5] * 3 + 1) / 3).toFixed(8), t[6] = +(t[6] + 0.5).toFixed(8), t.concat([0, 0, 0, 0.5]);
        }
        default:
          throw new p(`Invalid parameters length "${e.length}", expected 17, 19 or 21.`);
      }
    }, et = g((e) => b(e) && W(e.weights) && typeof e.enableShortTerm == "boolean" && typeof e.numRelearningSteps == "number" && Number.isSafeInteger(e.numRelearningSteps) && e.numRelearningSteps >= 0 ? { value: { weights: e.weights, enableShortTerm: e.enableShortTerm, numRelearningSteps: e.numRelearningSteps } } : { issues: [{ message: "Expected FSRS6 config" }] }), ns = (e) => {
      let t = typeof e == "number" ? -e : -e[20], s = Math.exp(Math.pow(t, -1) * Math.log(0.9)) - 1;
      return { decay: t, factor: E(s, 8) };
    }, rs = class {
      constructor(e, t, s) {
        __publicField(this, "weights");
        __publicField(this, "enableShortTerm");
        __publicField(this, "bounds");
        __publicField(this, "decayWeight", NaN);
        __publicField(this, "decay", 0);
        __publicField(this, "factor", 0);
        __publicField(this, "forgetting_curve");
        if (this.weights = e, this.enableShortTerm = t, this.bounds = s, !Array.isArray(e) || e.length !== 21) throw new p(`FSRS6Algorithm requires exactly 21 weights, but received ${e == null ? void 0 : e.length}`);
        this.forgetting_curve = (n, r) => {
          let { decay: i, factor: a } = this.getDecayFactor();
          return E(Math.pow(1 + a * n / r, i), 8);
        };
      }
      getDecayFactor() {
        let e = this.weights[20];
        if (e !== this.decayWeight) {
          let { decay: t, factor: s } = ns(e);
          this.decayWeight = e, this.decay = t, this.factor = s;
        }
        return { decay: this.decay, factor: this.factor };
      }
      init_stability(e) {
        return y(this.weights[e - 1], this.bounds.sMin, this.bounds.sMax);
      }
      init_difficulty(e) {
        let t = this.weights, s = t[4] - Math.exp((e - 1) * t[5]) + 1;
        return E(s, 8);
      }
      next_interval(e, t) {
        if (!Number.isFinite(t) || t <= 0 || t > 1) throw new p("Desired retention rate should be in the range (0,1]");
        let { decay: s, factor: n } = this.getDecayFactor();
        return Math.max(Math.round(e / n * (Math.pow(t, 1 / s) - 1)), 1);
      }
      linear_damping(e, t) {
        return E(e * (10 - t) / 9, 8);
      }
      next_difficulty(e, t) {
        let s = -this.weights[6] * (t - 3), n = e + this.linear_damping(s, e);
        return y(this.mean_reversion(this.init_difficulty(o.Easy), n), 1, 10);
      }
      mean_reversion(e, t) {
        let s = this.weights;
        return E(s[7] * e + (1 - s[7]) * t, 8);
      }
      next_recall_stability(e, t, s, n) {
        let r = this.weights, i = o.Hard === n ? r[15] : 1, a = o.Easy === n ? r[16] : 1;
        return E(y(t * (1 + Math.exp(r[8]) * (11 - e) * Math.pow(t, -r[9]) * (Math.exp((1 - s) * r[10]) - 1) * i * a), this.bounds.sMin, this.bounds.sMax), 8);
      }
      next_forget_stability(e, t, s) {
        let n = this.weights;
        return E(y(n[11] * Math.pow(e, -n[12]) * (Math.pow(t + 1, n[13]) - 1) * Math.exp((1 - s) * n[14]), this.bounds.sMin, this.bounds.sMax), 8);
      }
      next_short_term_stability(e, t) {
        let s = this.weights, n = Math.pow(e, -s[19]) * Math.exp(s[17] * (t - 3 + s[18])), r = t >= o.Hard ? Math.max(n, 1) : n;
        return E(y(e * r, this.bounds.sMin, this.bounds.sMax), 8);
      }
      next_state(e, t, s, n) {
        let { difficulty: r, stability: i } = e != null ? e : { difficulty: 0, stability: 0 };
        if (t < 0) throw new p(`Invalid delta_t "${t}"`);
        if (s < 0 || s > 4) throw new p(`Invalid grade "${s}"`);
        if (s === o.Manual) return { difficulty: r, stability: i };
        let a = s;
        if (r === 0 && i === 0) return { difficulty: y(this.init_difficulty(a), 1, 10), stability: this.init_stability(a) };
        if (r < 1 || i < this.bounds.sMin) throw new p(`Invalid memory state { difficulty: ${r}, stability: ${i} }`);
        let c = this.weights;
        n = typeof n == "number" ? n : this.forgetting_curve(t, i);
        let l;
        if (t === 0 && this.enableShortTerm) l = this.next_short_term_stability(i, a);
        else if (s === 1) {
          let f = this.next_forget_stability(r, i, n), [u, h] = [0, 0];
          this.enableShortTerm && (u = c[17], h = c[18]);
          let m = i / Math.exp(u * h);
          l = y(E(m, 8), this.bounds.sMin, f);
        } else l = this.next_recall_stability(r, i, n, a);
        return { difficulty: this.next_difficulty(r, a), stability: l };
      }
    }, tt = (e) => {
      let t = I, s = new rs(e.weights, e.enableShortTerm, I), n = ({ memoryState: c, rating: l, elapsedDays: f, retrievability: u }) => s.next_state(c, f, l, u);
      return { config: e, bounds: t, algorithm: s, step: n, nextInterval: (c, l) => s.next_interval(c.stability, l), forgettingCurve: (c, l) => s.forgetting_curve(l, c.stability), forward: ({ history: c, initialState: l }) => {
        let f = [], u = l || null;
        for (let h of c) u = n({ memoryState: u, rating: h.rating, elapsedDays: h.deltaT }), f.push(u);
        return f;
      } };
    }, rt = { name: "fsrs-6", schema: { config: et, memoryState: B }, defaultValue: { memoryState() {
      return { stability: 0, difficulty: 0 };
    } }, create({ config: e, migrate: t = true, clip: s = true, check: n = true, bypass: r = false }) {
      if (r) return tt(e);
      let i = t ? J(e.weights) : e.weights;
      s && Array.isArray(i) && (i = $(i, e.numRelearningSteps, e.enableShortTerm)), n && ss(i, e.numRelearningSteps, e.enableShortTerm);
      let a = et.parse({ weights: i, enableShortTerm: e.enableShortTerm, numRelearningSteps: e.numRelearningSteps });
      return tt(Object.freeze(a));
    } };
  });
  k();
  re();
  X();
  j();
  var oe = Object.freeze([{ start: 2.5, end: 7, factor: 0.15 }, { start: 7, end: 20, factor: 0.1 }, { start: 20, end: Number.POSITIVE_INFINITY, factor: 0.05 }]);
  function ce(e, t, s, n = oe) {
    let r = 1;
    for (let l of n) r += l.factor * Math.max(Math.min(e, l.end) - l.start, 0);
    let i = Math.min(e, s), a = Math.max(2, Math.round(i - r)), c = Math.min(Math.round(i + r), s);
    return i > t && (a = Math.max(a, t + 1)), a = Math.min(a, c), { minInterval: a, maxInterval: c };
  }
  function Lt(e) {
    let t = 2166136261;
    for (let s = 0; s < e.length; s += 1) t ^= e.charCodeAt(s), t = Math.imul(t, 16777619);
    return t >>> 0;
  }
  function Ot(e) {
    let t = e >>> 0;
    return () => {
      let s = t += 1831565813;
      return s = Math.imul(s ^ s >>> 15, s | 1), s ^= s + Math.imul(s ^ s >>> 7, s | 61), ((s ^ s >>> 14) >>> 0) / 4294967296;
    };
  }
  var le = (e) => Ot(Lt(e));
  function de(e, t, s, n) {
    if (!s.enableFuzz || e < 2.5) return s.fractionalDays ? e : Math.round(e);
    let { minInterval: r, maxInterval: i } = ce(e, t, s.maximumInterval), a = le(n != null ? n : String(Date.now()))();
    return Math.floor(a * (i - r + 1) + r);
  }
  var jt = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/, O = (e) => {
    if (typeof e != "string" || e.length < 2) throw new p(`Invalid step value: ${e}`);
    let t = e.slice(-1), s = e.slice(0, -1);
    if (!jt.test(s)) throw new p(`Invalid step value: ${e}`);
    let n = Number(s);
    if (!Number.isFinite(n)) throw new p(`Invalid step value: ${e}`);
    let r;
    switch (t) {
      case "m":
        r = n;
        break;
      case "h":
        r = n * 60;
        break;
      case "d":
        r = n * 1440;
        break;
      default:
        throw new p(`Invalid step unit: ${e}, expected m/h/d`);
    }
    if (!Number.isFinite(r) || !Number.isFinite(r * 60)) throw new p(`Invalid step value: ${e}`);
    return r;
  }, ue = (e, t, s) => {
    let n = t === d.Relearning || t === d.Review ? e.relearningSteps : e.learningSteps, r = n.length;
    if (r === 0 || s >= r) return {};
    let i = n[Math.max(0, s)];
    if (t === d.Review) return { [o.Again]: { scheduledMinutes: O(i), nextStep: 0 } };
    let a = O(n[0]), c = r > 1 ? O(n[1]) : void 0, l = c === void 0 ? a * 1.5 : (a + c) / 2, f = { [o.Again]: { scheduledMinutes: a, nextStep: 0 }, [o.Hard]: { scheduledMinutes: l, nextStep: s } }, u = n[s + 1];
    if (u) {
      let h = s === 0 && c !== void 0 ? c : O(u);
      h > 0 && (f[o.Good] = { scheduledMinutes: h, nextStep: s + 1 });
    }
    return f;
  }, je = Object.freeze(["1m", "10m"]), $e = Object.freeze(["10m"]);
  function $t(e) {
    if (typeof e != "string") return false;
    try {
      let t = O(e);
      return Number.isFinite(t * 9e4);
    } catch {
      return false;
    }
  }
  function Ae(e) {
    if (!Array.isArray(e) || Object.getOwnPropertyNames(e).length - 1 < e.length) return false;
    for (let t = 0; t < e.length; t++) if (!Object.hasOwn(e, t) || !$t(e[t])) return false;
    return true;
  }
  var Pe = g((e) => {
    if (!b(e)) return { issues: [{ message: "Expected learning steps config object" }] };
    let { enableShortTerm: t, learningSteps: s, relearningSteps: n } = e;
    if (typeof t != "boolean") return { issues: [{ message: "Expected enableShortTerm boolean" }] };
    if (!Ae(s)) return { issues: [{ message: "Expected valid learningSteps array" }] };
    if (!Ae(n)) return { issues: [{ message: "Expected valid relearningSteps array" }] };
    let { graduatingInterval: r = 1, allowModelOverride: i = false } = e;
    return !M(r) || r <= 0 ? { issues: [{ message: "Expected positive graduatingInterval days" }] } : typeof i != "boolean" ? { issues: [{ message: "Expected allowModelOverride boolean" }] } : { value: { enableShortTerm: t, learningSteps: s, relearningSteps: n, graduatingInterval: r, allowModelOverride: i } };
  }), ie = g((e) => {
    if (!b(e)) return { issues: [{ message: "Expected learning step fields object" }] };
    let { learningStep: t } = e;
    return t === void 0 ? { value: { learningStep: 0 } } : typeof t != "number" || !Number.isSafeInteger(t) || t < 0 ? { issues: [{ message: "Expected non-negative integer learningStep" }] } : { value: { learningStep: t } };
  });
  function he(e, t) {
    let s = Math.min(e[0], t);
    if (e.length === 1) return [s];
    let n = Math.min(Math.max(e[1], s === 0 ? 0 : s + 1), t);
    if (e.length === 2) return [s, n];
    let r = Math.min(Math.max(e[2], n === 0 ? 0 : n + 1), t);
    return e.length === 3 ? [s, n, r] : [s, n, r, Math.min(Math.max(e[3], r === 0 ? 0 : r + 1), t)];
  }
  var Ge = 86400, Z = (e) => Math.round(e * Ge);
  function Ue(e, t) {
    let s, n = e[0];
    for (let r = 0; r < e.length; r++) {
      let i = e[r];
      if (i >= 1) s = Math.min(s === void 0 ? i : Math.max(i, s + 1), t);
      else if (s === void 0 && r > 0) {
        let a = Math.max(i, n);
        n = n > 0 && Z(i) >= Z(e[r - 1]) && Z(a) === Z(n) ? n + 1 / Ge : a;
      }
    }
    return s != null ? s : n;
  }
  var Pt = Object.freeze({ coefficients: Object.freeze([-0.202, 9.14, -0.0978, 0.226, -5.31, -7.44, 24.1, -0.375, 1.81, -22.9, -5.82, 22.3, 1.72, -1.99, -19.4]), costWeightMin: 0, costWeightMax: 1024, retentionMin: 0.3, retentionMax: 0.995, bounds: Object.freeze({ sMin: 1e-4, sMax: 36500, dMin: 1, dMax: 10 }) });
  function Gt(e, t, s) {
    let { bounds: n, coefficients: r } = e, i = y(t.stability, n.sMin, n.sMax), a = y(t.difficulty, n.dMin, n.dMax), c = Math.log(n.sMin), l = y((Math.log(i) - c) / (Math.log(n.sMax) - c), 0, 1), f = y((a - n.dMin) / (n.dMax - n.dMin), 0, 1), u = y(s, e.costWeightMin, e.costWeightMax), h = Math.log1p(e.costWeightMin), m = y((Math.log1p(u) - h) / (Math.log1p(e.costWeightMax) - h), 0, 1), w = [1, l, f, l * f, l * l], x = (_t2) => w.reduce((wt, Mt, vt) => wt + r[_t2 + vt] * Mt, 0), v = x(0) - Ne(x(5)) * m - Ne(x(10)) * m * m, N = Math.exp(-Math.abs(v)), H = v >= 0 ? 1 / (1 + N) : N / (1 + N);
    return y(e.retentionMin + (e.retentionMax - e.retentionMin) * H, e.retentionMin, e.retentionMax);
  }
  function Ne(e) {
    return e > 20 ? e : e < -20 ? Math.exp(e) : Math.log1p(Math.exp(e));
  }
  var He = g((e) => {
    if (!b(e) || !W(e.coefficients) || e.coefficients.length !== 15 || e.coefficients.some((s) => s < -64 || s > 64) || !M(e.costWeightMin) || !M(e.costWeightMax) || e.costWeightMin < 0 || e.costWeightMax <= e.costWeightMin || Math.log1p(e.costWeightMax) <= Math.log1p(e.costWeightMin) || !M(e.retentionMin) || !M(e.retentionMax) || e.retentionMin <= 0 || e.retentionMax <= e.retentionMin || e.retentionMax >= 1) return { issues: [{ message: "Expected valid Cost ADR policy" }] };
    let { bounds: t } = e;
    return !b(t) || !M(t.sMin) || !M(t.sMax) || !M(t.dMin) || !M(t.dMax) || t.sMin <= 0 || t.sMax <= t.sMin || Math.log(t.sMax) <= Math.log(t.sMin) || t.dMax <= t.dMin || !Number.isFinite(t.dMax - t.dMin) ? { issues: [{ message: "Expected valid Cost ADR bounds" }] } : { value: { coefficients: Array.from(e.coefficients), costWeightMin: e.costWeightMin, costWeightMax: e.costWeightMax, retentionMin: e.retentionMin, retentionMax: e.retentionMax, bounds: { sMin: t.sMin, sMax: t.sMax, dMin: t.dMin, dMax: t.dMax } } };
  }), We = g((e) => {
    if (!b(e) || !M(e.goalCostWeight) || e.goalCostWeight < 0 || e.goalCostWeight > 1024) return { issues: [{ message: "Expected finite goalCostWeight in [0, 1024]" }] };
    let t = He["~standard"].validate(e.costAdrPolicy);
    return t.issues ? t : { value: { costAdrPolicy: t.value, goalCostWeight: e.goalCostWeight } };
  }), Te = /* @__PURE__ */ Symbol("ts-fsrs.cost-adr.retentions"), Ut = { name: /* @__PURE__ */ Symbol("ts-fsrs.cost-adr"), schema: { config: We }, handlers: { nextInterval(e, t) {
    var _a2;
    let { costAdrPolicy: s, goalCostWeight: n } = e.config, r = e.candidate;
    (_a2 = r[Te]) != null ? _a2 : r[Te] = { retentions: r.desiredRetention, lastGrade: 0 };
    let i = r[Te];
    for (let a of C) {
      if (a > e.input.grade) break;
      a <= i.lastGrade || (i.retentions[a] = Gt(s, V(B, r.step(a)), n), i.lastGrade = a);
    }
    t();
  } } }, ke = g((e) => {
    if (!b(e)) return { issues: [{ message: "Expected desiredRetention in (0, 1)" }] };
    let t = e.desiredRetention, s = {};
    if (typeof t == "number") {
      let n = L.safeParse(t);
      if (!n.success) return { issues: [{ message: "Expected desiredRetention in (0, 1)" }] };
      for (let r of C) s[r] = n.data;
    } else {
      if (!b(t)) return { issues: [{ message: "Expected desiredRetention in (0, 1)" }] };
      for (let n of C) {
        let r = L.safeParse(t[n]);
        if (!r.success) return { issues: [{ message: "Expected desiredRetention in (0, 1)" }] };
        s[n] = r.data;
      }
    }
    return { value: { desiredRetention: s } };
  }), ze = /* @__PURE__ */ Symbol("ts-fsrs.desired-retention.injected"), Ht = { name: /* @__PURE__ */ Symbol("ts-fsrs.desired-retention"), schema: { config: ke }, handlers: { nextInterval(e, t) {
    let s = e.candidate;
    if (e.input.desiredRetention === void 0 && !s[ze]) {
      for (let n of C) s.desiredRetention[n] = e.config.desiredRetention[n];
      s[ze] = true;
    }
    t();
  } } };
  function Wt() {
    let e = globalThis.crypto;
    if (typeof (e == null ? void 0 : e.randomUUID) == "function") return e.randomUUID();
    let t = new Uint8Array(16);
    if (typeof (e == null ? void 0 : e.getRandomValues) == "function") e.getRandomValues(t);
    else for (let n = 0; n < t.length; n += 1) t[n] = Math.floor(Math.random() * 256);
    t[6] = t[6] & 15 | 64, t[8] = t[8] & 63 | 128;
    let s = Array.from(t, (n) => n.toString(16).padStart(2, "0")).join("");
    return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
  }
  function fe(e) {
    if (typeof e == "string" && e.length > 0 || typeof e == "number" && Number.isFinite(e)) return e;
  }
  var Ve = g((e) => {
    if (!b(e)) return { issues: [{ message: "Expected fuzzing config object" }] };
    let { enableFuzz: t, maximumInterval: s } = e;
    if (typeof t != "boolean") return { issues: [{ message: "Expected enableFuzz boolean" }] };
    if (typeof s != "number" || !Number.isSafeInteger(s) || s <= 0) return { issues: [{ message: "Expected positive integer maximumInterval" }] };
    let n = q["~standard"].validate(e);
    return n.issues ? n : { value: { enableFuzz: t, maximumInterval: s, fractionalDays: n.value.fractionalDays } };
  }), Ye = g((e) => {
    if (!b(e)) return { issues: [{ message: "Expected fuzzing card init input object" }] };
    if (e.cardId === void 0) return { value: {} };
    let t = fe(e.cardId);
    return t === void 0 ? { issues: [{ message: "Expected new card cardId" }] } : { value: { cardId: t } };
  }), qe = g((e) => {
    if (!b(e)) return { issues: [{ message: "Expected card cardId" }] };
    let t = fe(e.cardId);
    if (t === void 0) return { issues: [{ message: "Expected card cardId" }] };
    let { reps: s } = e;
    return typeof s != "number" || !Number.isSafeInteger(s) || s < 0 ? { issues: [{ message: "Expected non-negative integer reps" }] } : { value: { cardId: t, reps: s } };
  }), Be = g((e) => {
    if (!b(e)) return { issues: [{ message: "Expected revlog cardId" }] };
    let t = fe(e.cardId);
    return t === void 0 ? { issues: [{ message: "Expected revlog cardId" }] } : { value: { cardId: t } };
  }), Ce = /* @__PURE__ */ Symbol("ts-fsrs.fuzzing.decorator");
  function Xe(e = {}) {
    let { fuzzingRange: t = oe, rng: s = le } = e;
    function n(r, i) {
      if (!r.config.enableFuzz) return;
      let a = r.candidate;
      if (a[Ce]) return;
      a[Ce] = true;
      let c = a.nextInterval, l = `${r.input.card.cardId}${i}`, f;
      a.nextInterval = (u, h) => {
        let m = c(u, h);
        if (m < 2.5) return r.config.fractionalDays ? m : Math.round(m);
        let { minInterval: w, maxInterval: x } = ce(m, r.elapsedDays, r.config.maximumInterval, t);
        return f != null ? f : f = s(l)(), Math.floor(f * (x - w + 1) + w);
      };
    }
    return { name: /* @__PURE__ */ Symbol("ts-fsrs.fuzzing"), schema: { config: Ve, cardInitInput: Ye, card: qe, revlog: Be }, defaultValue: { card(r) {
      var _a2;
      return r.operation === "forget" ? { cardId: r.input.cardId, reps: r.config.clearStatsOnForget === false ? r.input.reps : 0 } : { cardId: (_a2 = r.input.cardId) != null ? _a2 : Wt(), reps: 0 };
    } }, handlers: { nextInterval(r, i) {
      n(r, r.input.card.reps + 1), r.config.enableFuzz && (r.scheduledDays = void 0), i();
    }, review(r, i) {
      var _a2, _b;
      let a = r.input.card, c = a.reps + 1;
      n(r, c), i(), r.result.card.cardId = a.cardId, (_b = (_a2 = r.result.card).reps) != null ? _b : _a2.reps = c, r.result.revlog.cardId = a.cardId;
    }, rollback(r, i) {
      var _a2, _b;
      i(), r.result.card.cardId = r.input.revlog.cardId, (_b = (_a2 = r.result.card).reps) != null ? _b : _a2.reps = Math.max(0, r.input.card.reps - 1);
    } } };
  }
  var kt = Xe(), Vt = 1440, Le = 60, Oe = /* @__PURE__ */ Symbol("ts-fsrs.learning-steps.resolved"), Yt = { name: /* @__PURE__ */ Symbol("ts-fsrs.learning-steps"), schema: { config: Pe, card: ie, revlog: ie }, defaultValue: { card() {
    return { learningStep: 0 };
  } }, handlers: { nextInterval: qt, review(e, t) {
    let s = e.config.enableShortTerm ? Ze(e) : void 0;
    t();
    let { card: n, grade: r } = e.input, { graduatingInterval: i } = e.config, a = e.scheduledDays, c = (s == null ? void 0 : s.stepIntervals[r]) !== void 0 ? s.steps[r] : void 0;
    e.result.revlog.learningStep = n.learningStep, e.result.card.learningStep = 0, (r === o.Again && (s == null ? void 0 : s.overridesStep[r]) === true || a !== void 0 && a < i) && (e.result.card.state = Xt(n.state), e.result.card.scheduleStatus = "learning", c && (e.result.card.learningStep = Math.max(0, c.nextStep)));
  }, rollback(e, t) {
    t(), e.result.card.learningStep = e.input.revlog.learningStep;
  } } };
  function qt(e, t) {
    if (!e.config.enableShortTerm) {
      t();
      return;
    }
    let s = Ze(e);
    t();
    let { grade: n } = e.input, r = s.stepIntervals[n];
    return r !== void 0 && !s.overridesStep[n] && (e.scheduledDays = r), s;
  }
  function Ze(e) {
    let t = e.candidate, s = t[Oe];
    if (s) return s;
    let { card: n } = e.input, { config: r } = e, i = n.state === d.Relearning || n.state === d.Review ? r.relearningSteps : r.learningSteps, a = ue(r, n.state, n.learningStep), c = {};
    for (let u of C) {
      let h = a[u];
      if (!h) continue;
      let m = Math.round(Math.max(0, h.scheduledMinutes) * Le) / Le;
      m > 0 && (c[u] = m / Vt);
    }
    let l = { steps: a, hasSteps: i.length > 0, stepIntervals: c, overridesStep: {} };
    t[Oe] = l;
    let f = t.nextInterval;
    return t.nextInterval = (u, h) => {
      let m = t.findGrade(u);
      if (m === void 0) return f(u, h);
      let w = Bt(l, m, r, () => f(u, h)), x = l.stepIntervals[m];
      return l.overridesStep[m] = x !== void 0 && w !== x, w;
    }, l;
  }
  function Bt(e, t, { allowModelOverride: s, graduatingInterval: n }, r) {
    let i = e.stepIntervals[t];
    return t === o.Again ? i === void 0 ? r() : s ? Math.max(i, Math.min(r(), n)) : i : i === void 0 ? e.hasSteps ? Math.max(r(), n) : r() : s ? Math.max(i, r()) : i;
  }
  function Xt(e) {
    return e === d.New ? d.Learning : e === d.Review ? d.Relearning : e;
  }
  var Qe = g((e) => {
    if (!b(e)) return { issues: [{ message: "Expected leech config object" }] };
    let t = e.leechThreshold === void 0 ? 0 : e.leechThreshold;
    return typeof t != "number" || !Number.isSafeInteger(t) || t < 0 ? { issues: [{ message: "Expected non-negative integer leechThreshold" }] } : { value: { leechThreshold: t } };
  }), Je = g((e) => {
    if (!b(e)) return { issues: [{ message: "Expected leech card fields" }] };
    let { lapses: t } = e;
    return typeof t != "number" || !Number.isSafeInteger(t) || t < 0 ? { issues: [{ message: "Expected non-negative integer lapses" }] } : { value: { lapses: t } };
  }), Zt = { name: /* @__PURE__ */ Symbol("ts-fsrs.leech"), scheduleStatus: ["suspended"], schema: { config: Qe, card: Je }, defaultValue: { card(e) {
    return { lapses: e.operation === "forget" && e.config.clearStatsOnForget === false ? e.input.lapses : 0 };
  } }, handlers: { review(e, t) {
    var _a2, _b;
    t();
    let s = e.input.card, n = s.state === d.Review && e.input.grade === o.Again;
    (_b = (_a2 = e.result.card).lapses) != null ? _b : _a2.lapses = n ? s.lapses + 1 : s.lapses;
    let { lapses: r } = e.result.card, { leechThreshold: i } = e.config;
    n && i > 0 && r % i === 0 && (e.result.card.scheduleStatus = "suspended");
  }, rollback(e, t) {
    var _a2, _b;
    t();
    let s = e.input.card, n = e.input.revlog, r = n.rating === o.Again && n.state === d.Review;
    (_b = (_a2 = e.result.card).lapses) != null ? _b : _a2.lapses = Math.max(0, s.lapses - (r ? 1 : 0));
  } } }, Ke = 36500, me = g((e) => {
    if (!b(e)) return { issues: [{ message: "Expected monotonic interval config" }] };
    let t = e.maximumInterval === void 0 ? Ke : e.maximumInterval;
    return typeof t != "number" || !Number.isSafeInteger(t) || t <= 0 ? { issues: [{ message: "Expected positive integer maximumInterval" }] } : { value: { maximumInterval: t } };
  }), Qt = { name: /* @__PURE__ */ Symbol("ts-fsrs.maximum-interval"), schema: { config: me }, handlers: { nextInterval(e, t) {
    t(), e.scheduledDays !== void 0 && (e.scheduledDays = Math.min(e.scheduledDays, e.config.maximumInterval));
  } } }, Jt = { name: /* @__PURE__ */ Symbol("ts-fsrs.monotonic-interval"), schema: { config: me }, handlers: { nextInterval(e, t) {
    let { grade: s } = e.input, n = (a) => e.candidate.nextInterval(e.candidate.step(a), V(L, e.candidate.desiredRetention[a])), r = (...a) => Ue(a, e.config.maximumInterval);
    t();
    let i = e.scheduledDays;
    switch (s) {
      case o.Again:
        e.scheduledDays = r(i);
        break;
      case o.Hard:
        e.scheduledDays = r(n(o.Again), i);
        break;
      case o.Good:
        e.scheduledDays = r(n(o.Again), n(o.Hard), i);
        break;
      case o.Easy:
        e.scheduledDays = r(n(o.Again), n(o.Hard), n(o.Good), i);
    }
  } } }, ae = g((e) => {
    if (!b(e)) return { issues: [{ message: "Expected object with scheduledDays" }] };
    let t = Y.safeParse(e.scheduledDays);
    return t.success ? { value: { scheduledDays: t.data } } : t;
  }), Kt = { name: /* @__PURE__ */ Symbol("ts-fsrs.scheduled-days"), schema: { config: q, card: ae, revlog: ae }, defaultValue: { card() {
    return { scheduledDays: 0 };
  } }, handlers: { review(e, t) {
    var _a2;
    let s = e.input.card.scheduledDays;
    t();
    let n = Math.max(0, (_a2 = e.scheduledDays) != null ? _a2 : 0);
    e.result.card.scheduledDays = e.config.fractionalDays ? n : Math.floor(n), e.result.revlog.scheduledDays = s;
  }, rollback(e, t) {
    t(), e.result.card.scheduledDays = e.input.revlog.scheduledDays;
  } } };
  X();
  it();
  j();
  var S = class T {
    static card(t) {
      return { ...t, state: T.state(t.state), due: T.time(t.due), last_review: t.last_review ? T.time(t.last_review) : void 0 };
    }
    static rating(t) {
      if (typeof t == "string") {
        let s = t.charAt(0).toUpperCase(), n = t.slice(1).toLowerCase(), r = o[`${s}${n}`];
        if (r === void 0) throw new p(`Invalid rating:[${t}]`);
        return r;
      } else if (typeof t == "number") return t;
      throw new p(`Invalid rating:[${t}]`);
    }
    static state(t) {
      if (typeof t == "string") {
        let s = t.charAt(0).toUpperCase(), n = t.slice(1).toLowerCase(), r = d[`${s}${n}`];
        if (r === void 0) throw new p(`Invalid state:[${t}]`);
        return r;
      } else if (typeof t == "number") return t;
      throw new p(`Invalid state:[${t}]`);
    }
    static time(t) {
      if (t instanceof Date) return t;
      let s = new Date(t);
      if (typeof t == "object" && t !== null && !Number.isNaN(Date.parse(t) || +s)) return s;
      if (typeof t == "string") {
        let n = Date.parse(t);
        if (Number.isNaN(n)) throw new p(`Invalid date:[${t}]`);
        return new Date(n);
      } else if (typeof t == "number") return new Date(t);
      throw new p(`Invalid date:[${t}]`);
    }
    static review_log(t) {
      return { ...t, due: T.time(t.due), rating: T.rating(t.rating), state: T.state(t.state), review: T.time(t.review) };
    }
  };
  function D(e, t, s) {
    return new Date(s ? S.time(e).getTime() + t * 24 * 60 * 60 * 1e3 : S.time(e).getTime() + t * 60 * 1e3);
  }
  function K(e, t, s) {
    if (!e || !t) throw new p("Invalid date");
    let n = S.time(e).getTime() - S.time(t).getTime(), r = 0;
    switch (s) {
      case "days":
        r = Math.floor(n / 864e5);
        break;
      case "minutes":
        r = Math.floor(n / 6e4);
    }
    return r;
  }
  var os = Object.freeze([o.Again, o.Hard, o.Good, o.Easy]);
  function cs(e, t) {
    let s = Date.UTC(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate()), n = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
    return Math.floor((n - s) / 864e5);
  }
  var lt = class {
    constructor(e, t, s, n, r) {
      __publicField(this, "last");
      __publicField(this, "current");
      __publicField(this, "review_time");
      __publicField(this, "next", /* @__PURE__ */ new Map());
      __publicField(this, "model");
      __publicField(this, "parameters");
      __publicField(this, "strategies");
      __publicField(this, "elapsed_days", 0);
      __publicField(this, "_seed");
      this.model = s, this.parameters = n, this.last = S.card(e), this.current = S.card(e), this.review_time = S.time(t), this.strategies = r, this.init();
    }
    checkGrade(e) {
      if (!Number.isFinite(e) || e < 1 || e > 4) throw new p(`Invalid grade "${e}",expected 1-4`);
    }
    init() {
      let { state: e, last_review: t } = this.current, s = 0;
      e !== d.New && t && (s = cs(t, this.review_time)), this.current.last_review = this.review_time, this.elapsed_days = s, this.current.reps += 1, this._seed = `${this.review_time.getTime()}_${this.current.reps}_${this.current.difficulty * this.current.stability}`;
    }
    preview() {
      return { [o.Again]: this.review(o.Again), [o.Hard]: this.review(o.Hard), [o.Good]: this.review(o.Good), [o.Easy]: this.review(o.Easy), [Symbol.iterator]: this.previewIterator.bind(this) };
    }
    *previewIterator() {
      for (let e of os) yield this.review(e);
    }
    review(e) {
      let { state: t } = this.last, s;
      switch (this.checkGrade(e), t) {
        case d.New:
          s = this.newState(e);
          break;
        case d.Learning:
        case d.Relearning:
          s = this.learningState(e);
          break;
        case d.Review:
          s = this.reviewState(e);
      }
      return s;
    }
    buildLog(e) {
      let { last_review: t, due: s } = this.last;
      return { rating: e, state: this.current.state, due: t || s, stability: this.current.stability, difficulty: this.current.difficulty, scheduled_days: this.current.scheduled_days, learning_steps: this.current.learning_steps, review: this.review_time };
    }
  }, ls = "6.0.1";
  var cn = `v${ls}`, ln = I.sMin, dn = I.sMax;
  var ee = Q;
  var ge = (e) => {
    var _a2, _b;
    let t = Array.isArray(e == null ? void 0 : e.learning_steps) ? e.learning_steps : je, s = Array.isArray(e == null ? void 0 : e.relearning_steps) ? e.relearning_steps : $e, n = (_a2 = e == null ? void 0 : e.enable_short_term) != null ? _a2 : true, r = J((e == null ? void 0 : e.w) ? Array.from(e.w) : void 0);
    return { request_retention: (e == null ? void 0 : e.request_retention) || 0.9, maximum_interval: (e == null ? void 0 : e.maximum_interval) || 36500, w: r, enable_fuzz: (_b = e == null ? void 0 : e.enable_fuzz) != null ? _b : false, enable_short_term: n, learning_steps: t, relearning_steps: s };
  };
  function P(e) {
    return { due: e ? S.time(e) : /* @__PURE__ */ new Date(), stability: 0, difficulty: 0, scheduled_days: 0, reps: 0, lapses: 0, learning_steps: 0, state: d.New, last_review: void 0 };
  }
  var at = 60, ot = class extends lt {
    constructor(e, t, s, n, r) {
      super(e, t, s, n, r);
      __publicField(this, "learningSteps");
      __publicField(this, "learningStepsConfig");
      __publicField(this, "learningStepsResult");
      this.learningStepsConfig = { learningSteps: n.learning_steps, relearningSteps: n.relearning_steps };
      let i = ue;
      if (this.strategies) {
        let a = this.strategies.get("LearningSteps");
        a && (i = a);
      }
      this.learningSteps = i;
    }
    getLearningInfo(e, t) {
      var _a2, _b, _c, _d;
      e.learning_steps = e.learning_steps || 0;
      let s = this.learningStepsResult;
      return s || (s = this.learningSteps(this.learningStepsConfig, e.state, e.learning_steps), this.learningStepsResult = s), { scheduled_minutes: Math.round(Math.max(0, (_b = (_a2 = s[t]) == null ? void 0 : _a2.scheduledMinutes) != null ? _b : 0) * at) / at, next_steps: Math.max(0, (_d = (_c = s[t]) == null ? void 0 : _c.nextStep) != null ? _d : 0) };
    }
    applyLearningSteps(e, t, s) {
      let { scheduled_minutes: n, next_steps: r } = this.getLearningInfo(this.current, t);
      if (n > 0 && n < 1440) e.learning_steps = r, e.scheduled_days = 0, e.state = s, e.due = D(this.review_time, n, false);
      else if (e.state = d.Review, n >= 1440) e.learning_steps = r, e.due = D(this.review_time, n, false), e.scheduled_days = Math.floor(n / 1440);
      else {
        e.learning_steps = 0;
        let i = this.scheduler_next_interval(e, this.elapsed_days);
        e.scheduled_days = i, e.due = D(this.review_time, i, true);
      }
    }
    newState(e) {
      let t = this.next.get(e);
      if (t) return t;
      let s = this.next_ds(this.elapsed_days, e);
      this.applyLearningSteps(s, e, d.Learning);
      let n = { card: s, log: this.buildLog(e) };
      return this.next.set(e, n), n;
    }
    learningState(e) {
      let t = this.next.get(e);
      if (t) return t;
      let s = this.next_ds(this.elapsed_days, e);
      this.applyLearningSteps(s, e, this.last.state);
      let n = { card: s, log: this.buildLog(e) };
      return this.next.set(e, n), n;
    }
    reviewState(e) {
      let t = this.next.get(e);
      if (t) return t;
      let s = this.elapsed_days, n = this.model.forgettingCurve(this.current, s), r = this.next_ds(s, o.Again, n), i = this.next_ds(s, o.Hard, n), a = this.next_ds(s, o.Good, n), c = this.next_ds(s, o.Easy, n);
      this.next_interval(i, a, c, s), this.next_state(i, a, c), this.applyLearningSteps(r, o.Again, d.Relearning), r.lapses += 1;
      let l = { card: r, log: this.buildLog(o.Again) }, f = { card: i, log: super.buildLog(o.Hard) }, u = { card: a, log: super.buildLog(o.Good) }, h = { card: c, log: super.buildLog(o.Easy) };
      return this.next.set(o.Again, l), this.next.set(o.Hard, f), this.next.set(o.Good, u), this.next.set(o.Easy, h), this.next.get(e);
    }
    next_ds(e, t, s) {
      let n = this.model.step({ memoryState: this.current, elapsedDays: e, rating: t, retrievability: s }), r = S.card(this.current);
      return r.difficulty = n.difficulty, r.stability = n.stability, r;
    }
    next_interval(e, t, s, n) {
      let { maximum_interval: r } = this.parameters, [i, a, c] = he([this.scheduler_next_interval(e, n), this.scheduler_next_interval(t, n), this.scheduler_next_interval(s, n)], r);
      e.scheduled_days = i, e.due = D(this.review_time, i, true), t.scheduled_days = a, t.due = D(this.review_time, a, true), s.scheduled_days = c, s.due = D(this.review_time, c, true);
    }
    scheduler_next_interval(e, t) {
      let s = this.parameters, n = this.model.nextInterval(e, s.request_retention);
      return de(n, t, { enableFuzz: s.enable_fuzz, maximumInterval: s.maximum_interval }, this._seed);
    }
    next_state(e, t, s) {
      e.state = d.Review, e.learning_steps = 0, t.state = d.Review, t.learning_steps = 0, s.state = d.Review, s.learning_steps = 0;
    }
  }, ct = class extends lt {
    newState(e) {
      let t = this.next.get(e);
      if (t) return t;
      this.current.scheduled_days = 0;
      let s = 0, n = this.next_ds(s, o.Again), r = this.next_ds(s, o.Hard), i = this.next_ds(s, o.Good), a = this.next_ds(s, o.Easy);
      return this.next_interval(n, r, i, a, s), this.next_state(n, r, i, a), this.update_next(n, r, i, a), this.next.get(e);
    }
    next_ds(e, t) {
      let s = this.model.step({ memoryState: { difficulty: this.current.difficulty, stability: this.current.stability }, elapsedDays: e, rating: t }), n = S.card(this.current);
      return n.difficulty = s.difficulty, n.stability = s.stability, n;
    }
    learningState(e) {
      return this.reviewState(e);
    }
    reviewState(e) {
      let t = this.next.get(e);
      if (t) return t;
      let s = this.elapsed_days, n = this.next_ds(s, o.Again), r = this.next_ds(s, o.Hard), i = this.next_ds(s, o.Good), a = this.next_ds(s, o.Easy);
      return this.next_interval(n, r, i, a, s), this.next_state(n, r, i, a), n.lapses += 1, this.update_next(n, r, i, a), this.next.get(e);
    }
    next_interval(e, t, s, n, r) {
      let { maximum_interval: i } = this.parameters, [a, c, l, f] = he([this.scheduler_next_interval(e, r), this.scheduler_next_interval(t, r), this.scheduler_next_interval(s, r), this.scheduler_next_interval(n, r)], i);
      e.scheduled_days = a, e.due = D(this.review_time, a, true), t.scheduled_days = c, t.due = D(this.review_time, c, true), s.scheduled_days = l, s.due = D(this.review_time, l, true), n.scheduled_days = f, n.due = D(this.review_time, f, true);
    }
    scheduler_next_interval(e, t) {
      let s = this.parameters, n = this.model.nextInterval({ stability: e.stability, difficulty: e.difficulty }, s.request_retention);
      return de(n, t, { enableFuzz: s.enable_fuzz, maximumInterval: s.maximum_interval }, this._seed);
    }
    next_state(e, t, s, n) {
      e.state = d.Review, e.learning_steps = 0, t.state = d.Review, t.learning_steps = 0, s.state = d.Review, s.learning_steps = 0, n.state = d.Review, n.learning_steps = 0;
    }
    update_next(e, t, s, n) {
      let r = { card: e, log: this.buildLog(o.Again) }, i = { card: t, log: super.buildLog(o.Hard) }, a = { card: s, log: super.buildLog(o.Good) }, c = { card: n, log: super.buildLog(o.Easy) };
      this.next.set(o.Again, r), this.next.set(o.Hard, i), this.next.set(o.Good, a), this.next.set(o.Easy, c);
    }
  }, ds = class {
    constructor(e) {
      __publicField(this, "fsrs");
      this.fsrs = e;
    }
    replay(e, t, s) {
      return this.fsrs.next(e, t, s);
    }
    handleManualRating(e, t, s, n, r, i) {
      if (typeof t > "u") throw new p("reschedule: state is required for manual rating");
      let a, c;
      if (t === d.New) a = { rating: o.Manual, state: t, due: i != null ? i : s, stability: e.stability, difficulty: e.difficulty, scheduled_days: e.scheduled_days, learning_steps: e.learning_steps, review: s }, c = P(s), c.last_review = s;
      else {
        if (typeof i > "u") throw new p("reschedule: due is required for manual rating");
        let l = K(i, s, "days");
        a = { rating: o.Manual, state: e.state, due: e.last_review || e.due, stability: e.stability, difficulty: e.difficulty, scheduled_days: e.scheduled_days, learning_steps: e.learning_steps, review: s }, c = { ...e, state: t, due: i, last_review: s, stability: n || e.stability, difficulty: r || e.difficulty, scheduled_days: l, reps: e.reps + 1 };
      }
      return { card: c, log: a };
    }
    reschedule(e, t) {
      let s = [], n = P(e.due);
      for (let r of t) {
        let i;
        r.review = S.time(r.review), r.rating === o.Manual ? i = this.handleManualRating(n, r.state, r.review, r.stability, r.difficulty, r.due ? S.time(r.due) : void 0) : i = this.replay(n, r.review, r.rating), s.push(i), n = i.card;
      }
      return s;
    }
    calculateManualRecord(e, t, s, n) {
      if (!s) return null;
      let { card: r } = s, i = S.card(e);
      return i.due.getTime() === r.due.getTime() ? null : (i.scheduled_days = K(r.due, i.due, "days"), this.handleManualRating(i, r.state, S.time(t), n ? r.stability : void 0, n ? r.difficulty : void 0, r.due));
    }
  }, us = (_a = class {
    constructor(e = {}) {
      __publicField(this, "strategyHandler", /* @__PURE__ */ new Map());
      __publicField(this, "Scheduler");
      __privateAdd(this, _e2);
      __privateAdd(this, _t);
      __publicField(this, "prepare_parameters", (e) => {
        let t = ge(e);
        return t.w = $(Array.from(t.w), t.relearning_steps.length, t.enable_short_term), t;
      });
      this.parameters = e;
    }
    get model() {
      return __privateGet(this, _t);
    }
    get parameters() {
      return __privateGet(this, _e2);
    }
    set parameters(e) {
      let t = this.prepare_parameters(e);
      __privateSet(this, _e2, new Proxy(t, this.params_handler_proxy())), this.rebuildModel(), this.Scheduler = t.enable_short_term ? ot : ct;
    }
    rebuildModel() {
      __privateSet(this, _t, rt.create({ config: { weights: __privateGet(this, _e2).w, enableShortTerm: __privateGet(this, _e2).enable_short_term, numRelearningSteps: __privateGet(this, _e2).relearning_steps.length }, bypass: true }));
    }
    params_handler_proxy() {
      let e = this;
      return { set: (t, s, n) => (s === "enable_short_term" ? e.Scheduler = n === true ? ot : ct : s === "w" && (n = $(J(n), t.relearning_steps.length, t.enable_short_term)), Reflect.set(t, s, n), (s === "enable_short_term" || s === "w") && e.rebuildModel(), true) };
    }
    useStrategy(e, t) {
      return this.strategyHandler.set(e, t), this;
    }
    clearStrategy(e) {
      return e ? this.strategyHandler.delete(e) : this.strategyHandler.clear(), this;
    }
    getScheduler(e, t) {
      return new (this.strategyHandler.get("Scheduler") || this.Scheduler)(e, t, __privateGet(this, _t), __privateGet(this, _e2), this.strategyHandler);
    }
    repeat(e, t) {
      return this.getScheduler(e, t).preview();
    }
    next(e, t, s) {
      let n = this.getScheduler(e, t), r = S.rating(s);
      if (r === o.Manual) throw new p("Cannot review a manual rating");
      return n.review(r);
    }
    retrievability(e, t) {
      let s = S.card(e);
      t = t ? S.time(t) : /* @__PURE__ */ new Date();
      let n = s.state !== d.New ? Math.max(K(t, s.last_review, "days"), 0) : 0;
      return s.state !== d.New ? __privateGet(this, _t).forgettingCurve(s, n) : 0;
    }
    rollback(e, t) {
      let s = S.card(e), n = S.review_log(t);
      if (n.rating === o.Manual) throw new p("Cannot rollback a manual rating");
      let r, i, a;
      switch (n.state) {
        case d.New:
          r = n.due, i = void 0, a = 0;
          break;
        case d.Learning:
        case d.Relearning:
        case d.Review:
          r = n.review, i = n.due, a = s.lapses - (n.rating === o.Again && n.state === d.Review ? 1 : 0);
      }
      return { ...s, due: r, stability: n.stability, difficulty: n.difficulty, scheduled_days: n.scheduled_days, reps: Math.max(0, s.reps - 1), lapses: Math.max(0, a), learning_steps: n.learning_steps, state: n.state, last_review: i };
    }
    forget(e, t, s = false) {
      let n = S.card(e);
      t = S.time(t);
      let r = n.state === d.New ? 0 : K(t, n.due, "days"), i = { rating: o.Manual, state: n.state, due: n.due, stability: n.stability, difficulty: n.difficulty, scheduled_days: r, learning_steps: n.learning_steps, review: t };
      return { card: { ...n, due: t, stability: 0, difficulty: 0, scheduled_days: 0, reps: s ? 0 : n.reps, lapses: s ? 0 : n.lapses, learning_steps: 0, state: d.New, last_review: n.last_review }, log: i };
    }
    reschedule(e, t = [], s = {}) {
      var _a2;
      let { reviewsOrderBy: n, skipManual: r = true, now: i = /* @__PURE__ */ new Date(), update_memory_state: a = false } = s;
      n && typeof n == "function" && t.sort(n), r && (t = t.filter((h) => h.rating !== o.Manual));
      let c = new ds(this), l = c.reschedule(s.first_card || P(), t), f = l.length, u = S.card(e);
      return { collections: l, reschedule_item: (_a2 = c.calculateManualRecord(u, i, f ? l[f - 1] : void 0, a)) != null ? _a2 : null };
    }
  }, _e2 = new WeakMap(), _t = new WeakMap(), _a), dt = (e) => new us(e || {});
  var Se = "ts-fsrs@6.0.1 (FSRS-6, 21 default weights)", hs = { AGAIN: 1, HARD: 2, GOOD: 3, EASY: 4 }, ht = { 1: "\u0645\u062C\u062F\u062F\u064B\u0627", 2: "\u0635\u0639\u0628", 3: "\u062C\u064A\u062F", 4: "\u0633\u0647\u0644" }, ft = { 1: "Again", 2: "Hard", 3: "Good", 4: "Easy" }, G = 6e4, R = 864e5, F = (e, t, s) => e < t ? t : e > s ? s : e, ut = { new: d.New, learning: d.Learning, review: d.Review, relearning: d.Relearning }, mt = { [d.New]: "new", [d.Learning]: "learning", [d.Review]: "review", [d.Relearning]: "relearning" };
  function _(e) {
    if (e == null || e === "") return NaN;
    if (e instanceof Date) return e.getTime();
    let t = Number(e);
    return Number.isFinite(t) ? t : Date.parse(String(e));
  }
  function A(e) {
    if (typeof e != "number" && typeof e != "string") return 0;
    let t = Number(e);
    return Number.isFinite(t) && t > 0 ? Math.floor(t) : 0;
  }
  function be(e) {
    return e = typeof e == "number" || typeof e == "string" && e.trim() !== "" ? Number(e) : NaN, Number.isFinite(e) && e > 0 ? F(e, 0.8, 0.97) : 0.9;
  }
  function gt(e) {
    if (typeof e == "string") {
      let t = e.trim().toLowerCase(), s = { again: 1, hard: 2, good: 3, easy: 4, \u0645\u062C\u062F\u062F\u064B\u0627: 1, \u0645\u062C\u062F\u062F\u0627: 1, "\u0645\u0646 \u062C\u062F\u064A\u062F": 1, \u0635\u0639\u0628: 2, \u062C\u064A\u062F: 3, \u0633\u0647\u0644: 4 };
      if (Object.prototype.hasOwnProperty.call(s, t)) return s[t];
      let n = Number(t.replace(/[\u0660-\u0669]/g, (r) => String(r.charCodeAt(0) - 1632)));
      return Number.isInteger(n) && n >= 1 && n <= 4 ? n : null;
    }
    return typeof e == "number" && Number.isInteger(e) && e >= 1 && e <= 4 ? e : null;
  }
  function ye(e) {
    let t = Number(e) || 2500;
    return t > 0 && t <= 10 && (t = t * 1e3), F(Math.round((15 - t / 250) * 10) / 10, 1, 10);
  }
  function pt(e) {
    return Math.round(250 * (15 - F(e, 1, 10)));
  }
  function fs(e, t, s = ee[20]) {
    let n = Number(t), r = Number(e);
    if (!Number.isFinite(n) || n <= 0) return 0;
    let i = Number.isFinite(r) && r > 0 ? r : 0, a = Math.pow(0.9, -1 / s) - 1;
    return Math.pow(1 + a * (i / n), -s);
  }
  function St(e, t = 0.9, s = ee[20]) {
    let n = be(t), r = Math.pow(0.9, -1 / s) - 1;
    return F(e / r * (Math.pow(n, -1 / s) - 1), 0.04, 36500);
  }
  var pe = /* @__PURE__ */ new Map();
  function ms(e = {}) {
    let t = be(e.desiredRetention), s = Array.isArray(e.weights) && e.weights.length === 21 ? e.weights : void 0, n = [t, e.enableFuzz ? 1 : 0, s ? s.join(",") : "default", (e.learningSteps || []).join(","), (e.relearningSteps || []).join(","), e.maximumInterval || 36500].join("|");
    return pe.has(n) || pe.set(n, dt(ge({ request_retention: t, maximum_interval: e.maximumInterval || 36500, w: s, enable_fuzz: !!e.enableFuzz, enable_short_term: true, learning_steps: e.learningSteps || ["1m", "10m"], relearning_steps: e.relearningSteps || ["10m"] }))), pe.get(n);
  }
  function _e(e, t) {
    let s = Number.isFinite(_(t)) && _(t) > 0 ? _(t) : Date.now(), n = { ...e || {} }, r = n.fsrs && typeof n.fsrs == "object" ? n.fsrs : n.stability != null || n.difficulty != null ? { stability: n.stability, difficulty: n.difficulty, state: n.state, reps: n.reps, lapses: n.lapses, lastReview: n.lastReview } : null;
    if (r && r.stability != null && r.difficulty != null) {
      let w = mt[r.state] || r.state || n.state || "review", x = F(Number(r.stability) || 0, 0, 36500), v = w === "new" && !(Number(r.difficulty) > 0) ? 0 : F(Number(r.difficulty) || 5, 1, 10), N = _(r.lastReview != null ? r.lastReview : n.lastReview);
      return n.fsrs = { ...r }, n.fsrs.stability = x, n.fsrs.difficulty = v, n.fsrs.state = w, n.fsrs.reps = A(r.reps != null ? r.reps : n.reps), n.fsrs.lapses = A(r.lapses != null ? r.lapses : n.lapses), n.fsrs.lastReview = Number.isFinite(N) ? N : null, n.fsrs.learningSteps = A(r.learningSteps != null ? r.learningSteps : n.step), n;
    }
    let i = Number(n.interval) || 0, a = A(n.reps), c = A(n.lapses), l = n.state || (i > 0 || a > 0 ? "review" : "new"), f = _(n.due), u = _(n.lastReview), h = 0, m = 0;
    if (l === "review") {
      m = ye(n.ease);
      let w = Number.isFinite(u) && Number.isFinite(f) && f > u ? (f - u) / R : Math.max(1, i);
      h = F(Math.max(0.5, w), 0.5, 36500), Number.isFinite(u) || (u = Number.isFinite(f) ? f - h * R : s - h * R);
    } else l === "learning" || l === "relearning" ? (m = ye(n.ease), h = l === "relearning" ? F(Math.max(0.5, i * 0.5), 0.5, 36500) : 0.5, Number.isFinite(u) || (u = s)) : (h = 0, m = 0, u = Number.isFinite(u) ? u : null);
    return n.fsrs = { stability: Math.round(h * 1e3) / 1e3, difficulty: m, state: l, reps: a, lapses: c, lastReview: Number.isFinite(u) ? u : null, learningSteps: A(n.step), migratedAt: s, migratedFrom: "sm2" }, n;
  }
  function gs(e, t) {
    let s = e.fsrs, n = ut[s.state] != null ? ut[s.state] : d.New, r = Number.isFinite(_(e.due)) ? _(e.due) : t, i = P(new Date(t));
    i.due = new Date(r), i.stability = F(Number(s.stability) || 0, 0, 36500), i.difficulty = n === d.New ? 0 : F(Number(s.difficulty) || 5, 1, 10), i.state = n, i.reps = A(s.reps), i.lapses = A(s.lapses);
    let a = n === d.Relearning ? 0 : 1;
    return i.learning_steps = Math.min(A(s.learningSteps), a), i.scheduled_days = n === d.Review ? Math.max(1, Math.round(Number(e.interval) || St(i.stability))) : 0, i.elapsed_days = s.lastReview ? Math.max(0, (t - s.lastReview) / R) : 0, s.lastReview && (i.last_review = new Date(s.lastReview)), i;
  }
  function ps(e, t, s) {
    let n = { ...e }, r = mt[t.state] || "review", i = Math.round(F(t.stability, 0, 36500) * 1e3) / 1e3, a = Math.round(F(t.difficulty, 0, 10) * 1e3) / 1e3;
    return n.fsrs = { stability: i, difficulty: a, state: r, reps: t.reps, lapses: t.lapses, lastReview: s, learningSteps: t.learning_steps || 0, scheduledDays: t.scheduled_days, elapsedDays: Math.round((t.elapsed_days || 0) * 1e3) / 1e3 }, n.state = r, n.due = t.due.getTime(), n.interval = r === "review" ? Math.max(1, t.scheduled_days) : r === "relearning" ? Math.max(1, Math.round(i)) : Number(e.interval) || 0, n.ease = a > 0 ? pt(a) : Number(e.ease) || 2500, n.stability = i, n.difficulty = a, n.reps = t.reps, n.lapses = t.lapses, n.lastReview = s, n.step = r === "review" || r === "new" ? 0 : t.learning_steps || 0, n;
  }
  function U(e, t, s, n = {}) {
    let r = gt(t);
    if (!r) throw new Error("fsrsSchedule: grade must be 1..4 (Again/Hard/Good/Easy)");
    let i = Number.isFinite(_(s)) && _(s) > 0 ? _(s) : Date.now(), a = _e(e || {}, i), c = ms(n), l = gs(a, i), f = c.repeat(l, new Date(i)), u = i + (n.maximumInterval || 36500) * R, h = [1, 2, 3, 4].map((v) => Math.min(f[v].card.due.getTime(), u)), m = [0, 0, 0, 0];
    for (let v = 1; v < 4; v++) if (h[v] <= h[v - 1] && h[v - 1] < u) {
      let N = h[v - 1] - i < R ? G : R, H = Math.min(h[v - 1] + N, u);
      m[v] = H - h[v], h[v] = H;
    }
    let w = f[r].card;
    m[r - 1] > 0 && (w.due = new Date(h[r - 1]), w.state === d.Review && (w.scheduled_days = Math.max(1, Math.round((h[r - 1] - i) / R))));
    let x = ps(a, w, i);
    return m[r - 1] > 0 && (x.fsrs.monotonicNudgeDays = Math.round(m[r - 1] / R * 1e3) / 1e3), x;
  }
  function yt(e, t, s = {}) {
    let n = Number.isFinite(_(t)) && _(t) > 0 ? _(t) : Date.now(), r = {};
    for (let i of [1, 2, 3, 4]) {
      let a = U(e, i, n, s);
      r[i] = { grade: i, labelAr: ht[i], labelEn: ft[i], due: a.due, state: a.state, intervalDays: (a.due - n) / R, stability: a.fsrs.stability, difficulty: a.fsrs.difficulty, previewAr: te(e, i, n, "ar", s), previewEn: te(e, i, n, "en", s) };
    }
    return r;
  }
  function te(e, t, s, n = "en", r = {}) {
    let i = Number.isFinite(_(s)) && _(s) > 0 ? _(s) : Date.now(), c = U(e, t, i, r).due - i, l = n === "ar" ? { m: "\u062F", h: "\u0633", d: "\u064A", mo: "\u0634", y: "\u0633\u0646\u0629" } : { m: "m", h: "h", d: "d", mo: "mo", y: "y" }, f = Math.max(1, Math.round(c / G));
    if (f < 60) return f + l.m;
    let u = c / (60 * G);
    if (u < 24) return Math.round(u) + l.h;
    let h = Math.round(c / R);
    return h < 30 ? h + l.d : h < 365 ? (h / 30).toFixed(1).replace(".0", "") + l.mo : (h / 365).toFixed(1).replace(".0", "") + l.y;
  }
  function Ss(e, t, s, n = {}) {
    let r = Number.isFinite(_(s)) && _(s) > 0 ? _(s) : Date.now(), a = U(e, t, r, n).due - r, c = (w) => String(w).replace(/\d/g, (x) => "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669"[x]), l = Math.max(1, Math.round(a / G));
    if (l < 60) return l === 1 ? "\u0628\u0639\u062F \u062F\u0642\u064A\u0642\u0629" : l === 2 ? "\u0628\u0639\u062F \u062F\u0642\u064A\u0642\u062A\u064A\u0646" : `\u0628\u0639\u062F ${c(l)} \u062F\u0642\u0627\u0626\u0642`;
    let f = Math.round(a / (60 * G));
    if (f < 24) return f === 1 ? "\u0628\u0639\u062F \u0633\u0627\u0639\u0629" : f === 2 ? "\u0628\u0639\u062F \u0633\u0627\u0639\u062A\u064A\u0646" : `\u0628\u0639\u062F ${c(f)} \u0633\u0627\u0639\u0627\u062A`;
    let u = Math.round(a / R);
    if (u < 30) return u === 1 ? "\u063A\u062F\u064B\u0627" : u === 2 ? "\u0628\u0639\u062F \u064A\u0648\u0645\u064A\u0646" : `\u0628\u0639\u062F ${c(u)} \u0623\u064A\u0627\u0645`;
    let h = Math.round(u / 30);
    if (u < 365) return h === 1 ? "\u0628\u0639\u062F \u0634\u0647\u0631" : h === 2 ? "\u0628\u0639\u062F \u0634\u0647\u0631\u064A\u0646" : `\u0628\u0639\u062F ${c(h)} \u0623\u0634\u0647\u0631`;
    let m = Math.round(u / 365);
    return m === 1 ? "\u0628\u0639\u062F \u0633\u0646\u0629" : m === 2 ? "\u0628\u0639\u062F \u0633\u0646\u062A\u064A\u0646" : `\u0628\u0639\u062F ${c(m)} \u0633\u0646\u0648\u0627\u062A`;
  }
  var bt = { fsrsSchedule: U, fsrsIntervalLabel: te, fsrsIntervalLabelArLong: Ss, previewAll: yt, migrateCardToFsrs: _e, retrievability: fs, intervalFor: St, normRetention: be, normGrade: gt, difficultyFromEase: ye, easeFromDifficulty: pt, RATING: hs, RATING_AR: ht, RATING_EN: ft, FSRS_ENGINE: Se, DEFAULT_WEIGHTS: ee }, bn = bt;
  if (typeof window < "u") {
    window.ApexFSRS = bt;
    let e = () => {
      let t = window.ApexQuality;
      return !t || t._fsrsEngine === Se ? false : (t._fsrsLite = { fsrsSchedule: t.fsrsSchedule, fsrsIntervalLabel: t.fsrsIntervalLabel, migrateCardToFsrs: t.migrateCardToFsrs }, t.fsrsSchedule = U, t.fsrsIntervalLabel = te, t.migrateCardToFsrs = _e, t.fsrsPreviewAll = yt, t._fsrsEngine = Se, true);
    };
    if (!e()) {
      let t = 0, s = setInterval(() => {
        (e() || ++t > 40) && clearInterval(s);
      }, 250);
    }
  }
})();
(function() {
  "use strict";
  var A = window.ApexFSRS;
  if (!A) return;
  function patch() {
    var Q = window.ApexQuality;
    if (!Q) return false;
    if (Q._fsrsEngine === A.FSRS_ENGINE) return true;
    if (Q.fsrsSchedule !== A.fsrsSchedule) {
      if (!Q._fsrsLite) Q._fsrsLite = { fsrsSchedule: Q.fsrsSchedule, fsrsIntervalLabel: Q.fsrsIntervalLabel, migrateCardToFsrs: Q.migrateCardToFsrs };
      Q.fsrsSchedule = A.fsrsSchedule;
      Q.fsrsIntervalLabel = A.fsrsIntervalLabel;
      Q.migrateCardToFsrs = A.migrateCardToFsrs;
      Q.fsrsPreviewAll = A.previewAll;
      Q._fsrsEngine = A.FSRS_ENGINE;
    }
    return true;
  }
  if (patch()) return;
  var n = 0;
  var iv = setInterval(function() {
    if (patch() || ++n > 1800) clearInterval(iv);
  }, 1e3);
  addEventListener("hashchange", function() {
    patch();
  }, { passive: true });
})();
