(function() {
  "use strict";
  var CATS = [
    ["featured", "\u0645\u0645\u064A\u0632\u0629"],
    ["nature", "\u0627\u0644\u0637\u0628\u064A\u0639\u0629"],
    ["live", "\u062E\u0644\u0641\u064A\u0627\u062A \u062D\u064A\u0629"],
    ["simple", "\u0628\u0633\u064A\u0637\u0629"],
    ["doodle", "\u0627\u0644\u0631\u0633\u0645 \u0627\u0644\u0639\u0634\u0648\u0627\u0626\u064A"]
  ];
  function T(cat, name, bg, me, them, ink, css2, live) {
    return { cat, name, bg, me, them, ink: ink || "#fff", css: css2 || "", live: !!live };
  }
  var THEMES = {
    apex: T("featured", "\u0642\u0645\u0645 APEX", "#171233", "#6D4BD8", "#26204D", "#F4F1FF", "radial-gradient(circle at 85% 8%,#8B5CF6 0,transparent 34%),radial-gradient(circle at 10% 90%,#0EA5A4 0,transparent 30%),linear-gradient(160deg,#24165E,#100B2B 72%)"),
    aurora: T("featured", "\u0634\u0641\u0642", "#071B2E", "#0F766E", "#12324A", "#ECFEFF", "radial-gradient(ellipse at 20% 0,#22D3EE99,transparent 55%),radial-gradient(ellipse at 90% 25%,#A78BFA99,transparent 50%),linear-gradient(180deg,#082F49,#020617)"),
    royal: T("featured", "\u0645\u0644\u0643\u064A", "#1B1035", "#7C3AED", "#2B1B52", "#F5F3FF", "radial-gradient(circle at 50% -10%,#F59E0B55,transparent 42%),linear-gradient(165deg,#3B1470,#120826)"),
    emerald: T("featured", "\u0632\u0645\u0631\u062F\u064A", "#06231D", "#059669", "#0B352C", "#ECFDF5", "radial-gradient(circle at 90% 10%,#34D39966,transparent 38%),linear-gradient(160deg,#064E3B,#02150F)"),
    sunset: T("featured", "\u063A\u0631\u0648\u0628", "#2B1030", "#C2410C", "#3B1838", "#FFF7ED", "radial-gradient(circle at 50% 68%,#FBBF24 0 12%,#F97316 13% 24%,transparent 25%),linear-gradient(180deg,#312E81,#7C2D12 78%,#1F0A24)"),
    pearl: T("featured", "\u0644\u0624\u0644\u0624\u064A", "#EEF2FF", "#6366F1", "#FFFFFF", "#1E1B4B", "radial-gradient(circle at 15% 15%,#FBCFE8,transparent 42%),radial-gradient(circle at 90% 80%,#BAE6FD,transparent 45%),linear-gradient(150deg,#FFF7ED,#E0E7FF)"),
    desert: T("nature", "\u0635\u062D\u0631\u0627\u0621 \u0627\u0644\u0646\u064A\u0644", "#F5D6A0", "#B45309", "#FFF7E6", "#451A03", "radial-gradient(circle at 78% 18%,#FFF3C4 0 9%,transparent 10%),linear-gradient(180deg,#FDBA74 0 42%,#D97706 43% 58%,#92400E 59%)"),
    palm: T("nature", "\u0646\u062E\u064A\u0644", "#99E5DD", "#0F766E", "#E6FFFA", "#042F2E", "radial-gradient(ellipse at 15% 0,#047857 0 18%,transparent 19%),radial-gradient(ellipse at 92% 5%,#059669 0 16%,transparent 17%),linear-gradient(180deg,#7DD3FC,#CCFBF1 72%,#FDE68A)"),
    canyon: T("nature", "\u0648\u0627\u062F\u064A", "#F3B27A", "#9A3412", "#FFF1E6", "#431407", "linear-gradient(115deg,transparent 0 45%,#7C2D12 46% 62%,transparent 63%),linear-gradient(180deg,#FDBA74,#C2410C 70%,#431407)"),
    forest: T("nature", "\u063A\u0627\u0628\u0629", "#0B2E24", "#15803D", "#123B2D", "#ECFDF5", "radial-gradient(circle at 20% 15%,#86EFAC55,transparent 35%),linear-gradient(180deg,#14532D,#052E16 75%)"),
    ocean: T("nature", "\u0628\u062D\u0631", "#075985", "#0369A1", "#E0F2FE", "#082F49", "radial-gradient(ellipse at 50% 110%,#E0F2FE 0 28%,transparent 29%),linear-gradient(180deg,#38BDF8,#0369A1 62%,#082F49)"),
    rose: T("nature", "\u0635\u062E\u0631 \u0648\u0631\u062F\u064A", "#FBCFE8", "#BE185D", "#FFF1F2", "#500724", "linear-gradient(145deg,#FDE68A,#F9A8D4 48%,#9D174D)"),
    liveAurora: T("live", "\u0634\u0641\u0642 \u062D\u064A", "#050816", "#0891B2", "#111827", "#ECFEFF", "linear-gradient(120deg,#020617,#164E63,#4C1D95,#065F46,#020617)", true),
    nebula: T("live", "\u0633\u062F\u064A\u0645", "#090014", "#7C3AED", "#1E103D", "#F5F3FF", "radial-gradient(circle at 25% 30%,#EC489988,transparent 35%),radial-gradient(circle at 80% 70%,#06B6D488,transparent 38%),linear-gradient(140deg,#17052E,#020617)", true),
    waves: T("live", "\u0645\u0648\u062C \u062D\u064A", "#082F49", "#0284C7", "#0C2D48", "#E0F2FE", "repeating-radial-gradient(ellipse at 50% 120%,#38BDF8 0 18px,#0369A1 19px 38px,#082F49 39px 58px)", true),
    holo: T("live", "\u0647\u0648\u0644\u0648\u063A\u0631\u0627\u0645", "#E0E7FF", "#9333EA", "#FFFFFF", "#3B0764", "linear-gradient(125deg,#FBCFE8,#BAE6FD,#BBF7D0,#FDE68A,#DDD6FE)", true),
    night: T("simple", "\u0644\u064A\u0644\u064A", "#12101F", "#5B45B8", "#221E3D", "#F2F0FF", "radial-gradient(circle at 80% 12%,#FDE68A 0 4%,transparent 5%),radial-gradient(circle,#FFFFFF33 1px,transparent 1.2px),linear-gradient(170deg,#1E1B4B,#0B0918)"),
    sand: T("simple", "\u0631\u0645\u0644\u064A", "#F3E9D7", "#E8C98A", "#FFFDF7", "#3A2E1B", "radial-gradient(ellipse at 50% 115%,#D9770655 0 42%,transparent 43%),radial-gradient(circle at 82% 16%,#FFF3C4 0 8%,transparent 9%),linear-gradient(180deg,#FDE9C8,#EFD3A0)"),
    pink: T("simple", "\u0648\u0631\u062F\u064A \u062F\u0627\u0643\u0646", "#171017", "#DB2777", "#2A1B26", "#FDF2F8", "radial-gradient(circle at 15% 20%,#EC489966,transparent 36%),radial-gradient(circle at 88% 82%,#7C3AED55,transparent 38%),linear-gradient(155deg,#2A0E22,#12060F)"),
    blue: T("simple", "\u0623\u0632\u0631\u0642", "#0B1220", "#2563EB", "#17233A", "#EFF6FF", "repeating-radial-gradient(ellipse at 50% 125%,#1D4ED855 0 26px,transparent 27px 52px),linear-gradient(180deg,#0F274E,#050B18)"),
    violet: T("simple", "\u0628\u0646\u0641\u0633\u062C\u064A", "#150F24", "#7C3AED", "#241A3D", "#F5F3FF", "radial-gradient(circle at 85% 10%,#C4B5FD66,transparent 34%),radial-gradient(circle,#FFFFFF2E 1px,transparent 1.2px),linear-gradient(160deg,#2E1065,#0E061F)"),
    red: T("simple", "\u0639\u0646\u0627\u0628\u064A", "#1C0F14", "#BE123C", "#2E1820", "#FFF1F2", "radial-gradient(circle at 18% 85%,#F43F5E55,transparent 38%),linear-gradient(150deg,#3B0A1C,#14040B)"),
    grey: T("simple", "\u0631\u0645\u0627\u062F\u064A", "#151515", "#525252", "#262626", "#FAFAFA", "repeating-linear-gradient(135deg,#FFFFFF10 0 2px,transparent 2px 18px),linear-gradient(160deg,#262626,#0A0A0A)"),
    doodleDark: T("doodle", "\u0646\u0642\u0648\u0634 \u0644\u064A\u0644\u064A\u0629", "#111827", "#0F766E", "#1F2937", "#F9FAFB", "radial-gradient(circle,#FFFFFF22 1.5px,transparent 1.6px),radial-gradient(circle,#2DD4BF33 1px,transparent 1.1px),linear-gradient(#111827,#111827)"),
    doodleTeal: T("doodle", "\u0646\u0642\u0648\u0634 \u0641\u064A\u0631\u0648\u0632\u064A\u0629", "#042F2E", "#14B8A6", "#083F3A", "#ECFDF5", "radial-gradient(circle,#5EEAD455 1.5px,transparent 1.6px),linear-gradient(150deg,#042F2E,#134E4A)"),
    doodlePlum: T("doodle", "\u0646\u0642\u0648\u0634 \u0628\u0631\u0642\u0648\u0642\u064A\u0629", "#2E1065", "#DB2777", "#3B1470", "#FDF2F8", "radial-gradient(circle,#F9A8D455 1.5px,transparent 1.6px),linear-gradient(150deg,#2E1065,#581C87)"),
    doodleSand: T("doodle", "\u0646\u0642\u0648\u0634 \u0631\u0645\u0644\u064A\u0629", "#F5E6CC", "#D97706", "#FFF8E7", "#451A03", "radial-gradient(circle,#92400E33 1.5px,transparent 1.6px),linear-gradient(150deg,#FEF3C7,#FDE68A)"),
    doodleBlue: T("doodle", "\u0646\u0642\u0648\u0634 \u0632\u0631\u0642\u0627\u0621", "#0C1A33", "#2563EB", "#16294D", "#EFF6FF", "radial-gradient(circle,#93C5FD55 1.5px,transparent 1.6px),linear-gradient(150deg,#0C1A33,#1E3A8A)")
  };
  function hexRgb(hex) {
    var m = /^#([0-9a-f]{6})$/i.exec(String(hex || ""));
    if (!m) return [0, 0, 0];
    return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
  }
  function luminance(hex) {
    var c = hexRgb(hex).map(function(v) {
      v = v / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    var l1 = luminance(a), l2 = luminance(b);
    if (l1 < l2) {
      var t = l1;
      l1 = l2;
      l2 = t;
    }
    return (l1 + 0.05) / (l2 + 0.05);
  }
  function bestOn(bg) {
    return contrast("#000000", bg) >= contrast("#FFFFFF", bg) ? "#000000" : "#FFFFFF";
  }
  function dangerOn(bg) {
    var cands = ["#DC2626", "#FCA5A5", "#7F1D1D", "#000000", "#FFFFFF"], best = cands[0];
    cands.forEach(function(c) {
      if (contrast(c, bg) > contrast(best, bg)) best = c;
    });
    return best;
  }
  function themeVars(th) {
    return {
      "--axd-bg": th.bg,
      "--axd-me": th.me,
      "--axd-them": th.them,
      "--axd-ink": bestOn(th.them),
      "--axd-me-ink": bestOn(th.me),
      "--axd-bg-ink": bestOn(th.bg),
      "--axd-danger": dangerOn(th.them)
    };
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      themes: THEMES,
      categories: CATS,
      contrast,
      bestOn,
      dangerOn,
      themeVars
    };
    return;
  }
  function load(k, d) {
    try {
      var v = localStorage.getItem(k);
      return v ? JSON.parse(v) : d;
    } catch (e) {
      return d;
    }
  }
  function save(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
    }
  }
  var css = [
    /* v5.318: every chat surface is viewport-bound in RTL and LTR.
       Border-box + min-width:0 stop padded bubbles/composers expanding
       past either edge on phone, tablet, or laptop. */
    "html,body{max-width:100%;overflow-x:clip}",
    ".axd-chat,.axd-chat *,.axd-chat *::before,.axd-chat *::after{box-sizing:border-box!important}",
    ".axd-chat{width:100%!important;max-width:100vw!important;min-width:0!important;overflow:hidden!important;background-color:var(--axd-bg,#ECE7F7)!important;background-size:cover!important;background-position:center!important;background-repeat:no-repeat!important}",
    ".zb-sheet.axd-chat,.amr-sheet.axd-chat{position:fixed!important;inset:0!important;width:100vw!important;height:min(var(--axd-vvh,100dvh),100dvh)!important;max-height:100dvh!important;max-width:100vw!important;margin:0!important;border-radius:0!important}",
    "@media(min-width:1100px){.amr-sheet.axd-chat,.zb-sheet.axd-chat{width:min(980px,100vw)!important;left:50%!important;right:auto!important;transform:translateX(-50%)}}",
    "body:has(.axd-chat){overflow:hidden!important}",
    '.axd-chat::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.09;background-image:radial-gradient(circle,var(--axd-ink) 1.4px,transparent 1.5px),radial-gradient(circle,var(--axd-ink) 1px,transparent 1.1px);background-size:34px 34px,22px 22px;background-position:0 0,11px 13px}',
    ".axd-chat>*{position:relative;z-index:1}",
    ".axd-chat .amr-head,.axd-chat .zb-head,.axd-chat .apex-chat-log,.axd-chat .zb-body,.axd-chat .amr-body,.axd-chat .zb-composer{width:100%!important;max-width:100%!important;min-width:0!important;overflow-x:hidden!important}",
    ".axd-chat .apex-chat-log,.axd-chat .zb-body,.axd-chat .amr-body{background:transparent!important}",
    ".axd-chat .amr-head,.axd-chat .zb-head{flex-wrap:wrap!important}",
    ".axd-chat .amr-head>*,.axd-chat .zb-head>*{min-width:0!important;max-width:100%!important}",
    ".axd-chat .zb-st{flex:1 1 120px!important;min-width:0!important;overflow-wrap:anywhere}",
    ".axd-chat .amr-who{flex:1 1 auto!important;min-width:0!important;display:flex!important;flex-direction:column!important;justify-content:center;color:var(--axd-ink)!important}",
    ".axd-chat .amr-who b{display:block!important;color:var(--axd-ink)!important;font-size:1.05rem;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".axd-chat .amr-st{display:block!important;flex:none!important;color:var(--axd-ink)!important;opacity:.78;font-size:.8rem;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".axd-chat .amr-head{min-height:60px!important;max-height:76px!important;overflow:hidden!important}",
    ".axd-chat .amr-head .amr-ic,.axd-chat .amr-head .axd-theme-btn{flex:0 0 38px!important;width:38px!important;height:38px!important}",
    ".axd-chat .apex-bub,.axd-chat .zb-msg,.axd-chat .amr-m{max-width:min(88%,560px)!important;min-width:0!important;overflow-wrap:anywhere!important;word-break:break-word!important}",
    ".axd-chat .amr-m.a,.axd-chat .zb-zolai,.axd-chat .apex-bub.a{max-width:min(88%,640px)!important;align-self:flex-end!important}",
    ".axd-chat .amr-m.u,.axd-chat .zb-m.me,.axd-chat .apex-bub.u{align-self:flex-start!important}",
    ".axd-chat img,.axd-chat video,.axd-chat audio,.axd-chat pre,.axd-chat table{max-width:100%!important}",
    ".axd-chat pre{overflow-x:auto!important}",
    ".axd-chat .apex-bub.u,.axd-chat .zb-m.me,.axd-chat .amr-m.u{background:var(--axd-me,#6948CC)!important}",
    ".axd-chat .apex-bub.a,.axd-chat .zb-m.them,.axd-chat .amr-m.a{background:var(--axd-them,#fff)!important;color:var(--axd-ink,#1E1B3A)!important}",
    /* composer: file + flexible question + send always inside the sheet */
    ".axd-comp{display:flex!important;gap:6px!important;align-items:flex-end!important;width:100%!important;max-width:100%!important;min-width:0!important;box-sizing:border-box!important;padding:6px max(8px,env(safe-area-inset-left)) calc(10px + env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-right))!important;flex:none!important;background:transparent;border-top:0!important;overflow:hidden!important}",
    ".zb-composer .axd-comp{padding-inline:0!important;padding-bottom:0!important}",
    ".axd-comp textarea{flex:1 1 0!important;width:auto!important;max-width:100%!important;min-width:0!important;min-height:42px;max-height:120px;border-radius:22px!important;padding:10px 15px!important;line-height:1.45;font-size:1rem;resize:none;box-shadow:0 1px 4px rgba(0,0,0,.18)}",
    ".axd-comp textarea::placeholder{color:transparent!important}",
    ".axd-comp>button{flex:0 0 auto!important;min-width:0!important;max-width:72px!important;white-space:normal!important}",
    ".axd-send,.axd-comp .amr-send{flex:0 0 46px!important;width:46px!important;height:46px!important;min-height:46px!important;border-radius:50%!important;padding:0!important;display:grid;place-items:center;font-size:20px;background:#6948CC!important;color:#fff!important;border:0!important;box-shadow:0 2px 8px rgba(80,50,180,.4)}",
    ".axd-send span{display:none}",
    /* themes wrap onto visible rows; no chip is pushed off either edge */
    ".axd-bar{display:flex;gap:6px;align-items:center;width:100%!important;max-width:100%!important;min-width:0!important;box-sizing:border-box!important;padding:6px 10px;flex:none;flex-wrap:wrap!important;overflow:hidden!important}",
    ".axd-bar button{flex:0 1 auto!important;max-width:100%!important;min-width:0!important;white-space:normal!important;overflow-wrap:anywhere;border:1px solid rgba(0,0,0,.15);background:rgba(255,255,255,.85);color:#1E1B3A;border-radius:999px;min-height:36px;padding:4px 12px;font:inherit;font-size:.85rem;font-weight:700;cursor:pointer}",
    ".axd-bar button.on{background:#6948CC;color:#fff}",
    "body.axd-kb nav,body.axd-kb .bottom-nav,body.axd-kb .tabbar{display:none!important}",
    ".zb-sheet,.amr-sheet{height:min(var(--axd-vvh,100dvh),100dvh)!important;max-height:100dvh!important;top:0!important}",
    ".amr-sheet{bottom:auto!important;border-radius:0!important}",
    "body .modal-back:has(.apex-chat-full){position:fixed!important;inset:0!important;padding:0!important;display:block!important;background:transparent!important;backdrop-filter:none!important}",
    "body .modal:has(.apex-chat-full){position:fixed!important;top:0!important; /* v5.331 keyboard: screen never lifts, header fixed, log shrinks */left:0!important;right:0!important;width:100dvw!important;max-width:100dvw!important;box-sizing:border-box!important;height:var(--axd-vvh,100dvh)!important;max-height:var(--axd-vvh,100dvh)!important;border-radius:0!important;margin:0!important;overflow:hidden!important;box-shadow:none!important}",
    "body.axd-kb .apex-chat-comp,body.axd-kb .amr-foot{padding-bottom:6px!important}",
    "@media(min-width:1100px){body .modal:has(.apex-chat-full){width:min(980px,100dvw)!important;left:50%!important;right:auto!important;transform:translateX(-50%)}}",
    "@media(max-width:430px){.axd-comp{gap:5px!important}.axd-send{flex-basis:46px!important;width:46px!important;height:46px!important;min-height:46px!important}.axd-comp>button{max-width:58px!important;padding-inline:8px!important}.axd-bar{padding-inline:8px}.axd-bar button{padding-inline:9px}}",
    ".axd-live{background-size:220% 220%!important;animation:axdLive 14s ease-in-out infinite alternate}",
    "@keyframes axdLive{from{background-position:0% 40%}to{background-position:100% 60%}}",
    "@media(prefers-reduced-motion:reduce){.axd-live{animation:none}}",
    ".axd-picker{position:fixed;inset:0;width:100vw;height:100dvh;z-index:10003;background:#0B0B12;color:#fff;overflow:auto;padding:14px max(12px,env(safe-area-inset-right)) calc(18px + env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));box-sizing:border-box}",
    ".axd-picker h3{margin:18px 2px 10px;font-size:1rem}.axd-picker-head{display:flex;align-items:center;justify-content:space-between;gap:10px;position:sticky;top:-14px;background:#0B0B12;padding:10px 0;z-index:2}",
    ".axd-picker-head strong{font-size:1.15rem}.axd-picker-head button,.axd-picker-actions button{min-height:42px;border-radius:999px;border:1px solid #ffffff33;background:#1F2433;color:#fff;padding:8px 14px;font:inherit;font-weight:700}",
    ".axd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:10px}",
    ".axd-card{position:relative;aspect-ratio:9/15;border:2px solid transparent;border-radius:16px;overflow:hidden;padding:12px 9px;color:#fff;text-align:start;font:inherit;cursor:pointer;background-size:cover;background-position:center;box-shadow:inset 0 -54px 34px rgba(0,0,0,.38)}",
    ".axd-card.on{border-color:#fff;outline:2px solid #7C3AED}.axd-card .pv{display:block;width:62%;height:24px;border-radius:9px 9px 9px 3px;margin-bottom:8px;box-shadow:0 2px 7px rgba(0,0,0,.25)}",
    ".axd-card .pv.me{margin-inline-start:auto;border-radius:9px 9px 3px 9px}.axd-card b{position:absolute;inset-inline:9px;bottom:9px;font-size:.82rem;text-shadow:0 1px 4px #000}",
    ".axd-card .ck{position:absolute;inset-inline-end:8px;bottom:34px;width:26px;height:26px;border-radius:50%;background:#fff;color:#111;display:none;place-items:center;font-weight:900}.axd-card.on .ck{display:grid}",
    ".axd-picker-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:18px}",
    ".axd-chat .zb-head,.axd-chat .amr-head{background:var(--axd-them)!important;color:var(--axd-ink)!important;border-bottom:1px solid rgba(127,127,160,.18);padding:calc(8px + env(safe-area-inset-top)) 10px 8px!important;flex-wrap:nowrap!important}",
    ".axd-chat .apex-bub,.axd-chat .zb-msg,.axd-chat .amr-m{border-radius:18px!important;padding:11px 14px!important;box-shadow:0 2px 10px rgba(10,8,40,.14);line-height:1.65}",
    ".axd-chat .apex-bub.u,.axd-chat .zb-m.me,.axd-chat .amr-m.u{border-end-end-radius:5px!important;color:var(--axd-me-ink,#fff)!important}",
    ".axd-chat .apex-bub.a,.axd-chat .zb-m.them,.axd-chat .amr-m.a{border-end-start-radius:5px!important}",
    ".axd-comp textarea{background:var(--axd-them)!important;color:var(--axd-ink)!important;border:1px solid rgba(127,127,160,.25)!important;caret-color:#7C3AED}",
    ".axd-theme-btn{flex:0 0 42px;width:42px;height:42px;border-radius:50%;border:1px solid rgba(127,127,160,.3);background:var(--axd-them);color:var(--axd-ink);font-size:19px;cursor:pointer;display:grid;place-items:center}",
    ".axd-bar{display:none!important}",
    /* v5.323: solid computed-contrast surfaces everywhere text sits */
    ".axd-chat .zb-head,.axd-chat .amr-head{background:var(--axd-them)!important;color:var(--axd-ink)!important;backdrop-filter:none}",
    ".axd-chat .amr-st,.axd-chat .amr-meta,.axd-chat .amr-note{opacity:1!important}",
    ".axd-chat .amr-note{background:var(--axd-them);color:var(--axd-ink);border-radius:14px;padding:10px 12px}",
    ".axd-chat .amr-chipbar,.axd-chat .amr-progress,.axd-chat .amr-pinbar,.axd-chat .amr-selbar,.axd-chat .amr-quotebar{background:var(--axd-them)!important;color:var(--axd-ink)!important}",
    ".axd-chat .amr-chip{background:transparent!important;color:var(--axd-ink);border:1px solid var(--axd-ink)}",
    ".axd-chat .amr-btn{background:var(--axd-them)!important;color:var(--axd-ink)!important;border:1px solid var(--axd-ink)!important}",
    ".axd-chat .amr-btn.primary{background:var(--axd-me)!important;color:var(--axd-me-ink)!important;border-color:var(--axd-me)!important}",
    ".axd-chat .amr-btn.danger{color:var(--axd-danger)!important}",
    ".axd-chat .amr-err{color:var(--axd-danger)!important;background:var(--axd-them);border-radius:10px;padding:6px 10px}",
    ".axd-chat .axd-send{background:var(--axd-me)!important;color:var(--axd-me-ink)!important}",
    ".axd-chat .amr-ava{color:var(--axd-me-ink)!important}",
    ".axd-chat .amr-filecard{background:transparent!important;border:1px solid currentColor;color:inherit}",
    ".axd-chat .amr-quote{background:transparent!important;color:inherit}",
    ".axd-chat .amr-menu{background:var(--axd-them)!important;color:var(--axd-ink)!important}",
    ".axd-chat .amr-menu button{color:var(--axd-ink)!important}",
    ".axd-chat .amr-menu button.danger{color:var(--axd-danger)!important}",
    ".axd-chat .amr-form label,.axd-chat .amr-librow{color:var(--axd-ink)}",
    ".axd-chat .amr-librow{background:var(--axd-them);border-color:var(--axd-ink)}",
    ".axd-chat .amr-form input[type=text],.axd-chat .amr-form input[type=url],.axd-chat .amr-editbox{background:var(--axd-them)!important;color:var(--axd-ink)!important;border-color:var(--axd-ink)!important}",
    ".axd-chat .amr-prog-track{background:transparent;border:1px solid var(--axd-ink)}",
    ".axd-chat .amr-prog-fill{background:var(--axd-me)!important}",
    ".axd-comp textarea{caret-color:var(--axd-ink)}",
    /* v5.323 Gemini avatar: inline SVG sparkle, offline, zero data */
    ".axd-gem-ava{flex:0 0 40px;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#4285F4,#9B72CB,#D96570);background-size:cover;background-position:center;color:#fff;box-shadow:0 2px 8px rgba(60,40,160,.35);border:2px solid rgba(255,255,255,.45);padding:0;cursor:pointer;font-family:inherit}",
    ".axd-chat .apex-bub.a{position:relative;max-width:min(calc(88% - 38px),600px)!important}",
    '.axd-chat .apex-bub.a::before{content:var(--axd-gem-mark,"\u2726");position:absolute;inset-inline-end:-38px;bottom:0;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--axd-gem-ava-bg,linear-gradient(145deg,#4285F4,#9B72CB,#D96570));background-size:cover;background-position:center;color:#fff;font-size:15px;font-weight:900;box-shadow:0 1px 4px rgba(10,8,40,.3)}',
    ".axd-chat .zb-m.them{position:relative;max-width:min(calc(88% - 38px),600px)!important}",
    '.axd-chat .zb-m.them::before{content:var(--axd-muse-mark,"\u0632");position:absolute;inset-inline-end:-38px;bottom:0;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--axd-muse-ava-bg,linear-gradient(145deg,#8B5CF6,#0EA5A4));background-size:cover;background-position:center;color:#fff;font-size:14px;font-weight:900;box-shadow:0 1px 4px rgba(10,8,40,.3)}',
    /* v5.330 Fariss: Gemini/file chat clean full screen like Zolai —
       no floating sheet, no outer title/close bar, no top buttons.
       One slim header on the theme surface; settings behind the gear. */
    "body .modal-back:has(.apex-gem-clean){padding:0!important;background:transparent!important;backdrop-filter:none!important}",
    "body .modal:has(.apex-gem-clean){padding:0!important;background:transparent!important;box-shadow:none!important;border:0!important;border-radius:0!important}",
    "body .modal:has(.apex-gem-clean)>h2,body .modal:has(.apex-gem-clean)>.actions{display:none!important}",
    ".apex-gem-clean{gap:0!important;height:100%!important;position:relative}",
    ".axd-gem-head{display:flex;align-items:center;gap:10px;flex:none;min-height:60px;max-height:76px;overflow:hidden;background:var(--axd-them)!important;color:var(--axd-ink)!important;border-bottom:1px solid rgba(127,127,160,.18);padding:calc(8px + env(safe-area-inset-top)) 10px 8px!important}",
    ".axd-gem-who{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;justify-content:center;line-height:1.3;color:var(--axd-ink)}",
    ".axd-gem-who b{display:block;font-size:1.05rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--axd-ink)}",
    ".axd-gem-who small{display:block;font-size:.8rem;opacity:.78;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--axd-ink)}",
    ".axd-gem-ic{flex:0 0 38px;width:38px;height:38px;border-radius:50%;border:0;background:transparent;color:var(--axd-ink);display:grid;place-items:center;cursor:pointer;padding:0}",
    ".apex-gem-clean .apex-chat-log{padding:12px 10px!important}",
    ".apex-gem-clean .apex-keybar{margin:8px 10px 0;background:var(--axd-them);color:var(--axd-ink)}",
    ".apex-gem-clean [hidden]{display:none!important}",
    '.apex-gem-clean>[role="status"]{flex:none;padding:2px 14px;color:var(--axd-bg-ink);min-height:0!important}',
    '.apex-gem-clean>[role="status"]:empty{display:none!important}',
    ".apex-gem-clean .axd-gem-adv{position:absolute;inset-inline:8px;top:calc(70px + env(safe-area-inset-top));z-index:6;max-height:72%;overflow:auto;background:var(--axd-them)!important;color:var(--axd-ink)!important;border:1px solid rgba(127,127,160,.3);border-radius:16px;box-shadow:0 12px 36px rgba(10,8,40,.35);padding:6px 12px 12px}",
    ".apex-gem-clean .axd-gem-adv summary{color:var(--axd-ink)}",
    ".apex-gem-clean .apex-chat-comp{border-top:0!important;padding:6px max(8px,env(safe-area-inset-left)) calc(10px + env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-right))!important}",
    ".apex-gem-clean .apex-gem-send{flex:0 0 46px!important;width:46px;height:46px;min-height:46px;border-radius:50%!important;padding:0!important;display:grid;place-items:center;background:var(--axd-me)!important;color:var(--axd-me-ink)!important;border:0!important;box-shadow:0 2px 8px rgba(80,50,180,.4)}"
  ].join("");
  var st = document.createElement("style");
  st.id = "apex-chat-design-css";
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
  function vv() {
    var v = window.visualViewport;
    var h = v ? v.height : window.innerHeight, t = v ? v.offsetTop : 0;
    document.documentElement.style.setProperty("--axd-vvh", h + "px");
    document.documentElement.style.setProperty("--axd-vvt", t + "px");
    document.body.classList.toggle("axd-kb", !!v && window.innerHeight - h > 120);
  }
  if (window.visualViewport) {
    visualViewport.addEventListener("resize", vv);
    visualViewport.addEventListener("scroll", vv);
  }
  window.addEventListener("resize", vv);
  vv();
  function chatKey(root) {
    if (root.classList.contains("zb-sheet")) return "zolai";
    if (root.classList.contains("amr-sheet")) return "muse";
    var h = document.querySelector(".modal h2");
    return "ai:" + (h ? h.textContent.slice(0, 60) : "ask");
  }
  var themeState = typeof WeakMap === "function" ? /* @__PURE__ */ new WeakMap() : null;
  function applyTheme(root) {
    var key = chatKey(root), prefs = load("apex-chat-theme", {}), p = prefs[key] || {};
    var tkey = key + "|" + (p.theme || "apex") + "|" + (p.bg ? p.bg.length + ":" + p.bg.slice(-24) : "-");
    if (themeState && themeState.get(root) === tkey && root.classList.contains("axd-chat")) return;
    if (themeState) themeState.set(root, tkey);
    var th = THEMES[p.theme] || THEMES.apex;
    root.classList.add("axd-chat");
    root.classList.toggle("axd-live", !!th.live && !p.bg);
    var vars = themeVars(th);
    Object.keys(vars).forEach(function(k) {
      root.style.setProperty(k, vars[k]);
    });
    root.style.color = vars["--axd-bg-ink"];
    root.style.backgroundColor = th.bg;
    root.style.setProperty("background-image", p.bg ? 'url("' + p.bg + '")' : th.css || "none", "important");
    root.style.backgroundSize = th.cat === "doodle" && !p.bg ? "24px 24px,36px 36px,cover" : "cover";
    root.querySelectorAll("[data-th]").forEach(function(b) {
      var on = b.dataset.th === (p.theme || "apex");
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function setTheme(root, id) {
    var prefs = load("apex-chat-theme", {}), k = chatKey(root);
    prefs[k] = prefs[k] || {};
    prefs[k].theme = id;
    delete prefs[k].bg;
    save("apex-chat-theme", prefs);
    if (themeState) themeState.delete(root);
    applyTheme(root);
  }
  function sniffImageMime(b) {
    if (!b || b.length < 4) return null;
    var s = function(i, n) {
      var t = "";
      for (var j = 0; j < n; j++) t += String.fromCharCode(b[i + j] || 0);
      return t;
    };
    if (b[0] === 255 && b[1] === 216 && b[2] === 255) return "image/jpeg";
    if (b[0] === 137 && s(1, 3) === "PNG") return "image/png";
    if (s(0, 4) === "GIF8") return "image/gif";
    if (s(0, 4) === "RIFF" && s(8, 4) === "WEBP") return "image/webp";
    if (s(0, 2) === "BM") return "image/bmp";
    if (s(4, 4) === "ftyp") {
      var brand = s(8, 4);
      if (/^(heic|heix|hevc|heim|heis|hevm|hevs|mif1|mif2|msf1)$/.test(brand)) return "image/heic";
      if (/^(avif|avis)$/.test(brand)) return "image/avif";
    }
    var head = s(0, Math.min(256, b.length)).replace(/^\s+/, "");
    if (head.indexOf("<svg") === 0 || head.indexOf("<?xml") === 0 && head.indexOf("<svg") > 0) return "image/svg+xml";
    return null;
  }
  function decodeGalleryImage(file, maxDim) {
    maxDim = maxDim || 512;
    function imgFromSrc(src, revoke) {
      return new Promise(function(resolve, reject) {
        var img = new Image();
        img.onload = function() {
          resolve({ src: img, w: img.naturalWidth || img.width, h: img.naturalHeight || img.height, close: function() {
            if (revoke) URL.revokeObjectURL(src);
          } });
        };
        img.onerror = function() {
          if (revoke) URL.revokeObjectURL(src);
          reject(new Error("img"));
        };
        img.src = src;
      });
    }
    return file.slice(0, 512).arrayBuffer().then(function(buf) {
      var mime = sniffImageMime(new Uint8Array(buf));
      var blob = mime && file.type !== mime ? new Blob([file], { type: mime }) : file;
      var attempts = [];
      if (typeof createImageBitmap === "function") {
        attempts.push(function() {
          return createImageBitmap(blob, { imageOrientation: "from-image", resizeWidth: maxDim, resizeQuality: "high" }).then(function(bm) {
            return { src: bm, w: bm.width, h: bm.height, close: function() {
              if (bm.close) bm.close();
            } };
          });
        });
        attempts.push(function() {
          return createImageBitmap(blob, { imageOrientation: "from-image" }).then(function(bm) {
            return { src: bm, w: bm.width, h: bm.height, close: function() {
              if (bm.close) bm.close();
            } };
          });
        });
      }
      attempts.push(function() {
        return imgFromSrc(URL.createObjectURL(blob), true);
      });
      attempts.push(function() {
        return new Promise(function(resolve, reject) {
          var r = new FileReader();
          r.onload = function() {
            var url = String(r.result || "");
            if (mime) url = url.replace(/^data:[^;,]*/, "data:" + mime);
            imgFromSrc(url, false).then(resolve, reject);
          };
          r.onerror = function() {
            reject(new Error("reader"));
          };
          r.readAsDataURL(blob);
        });
      });
      var chain = Promise.reject(new Error("start"));
      attempts.forEach(function(fn) {
        chain = chain.catch(fn);
      });
      return chain.catch(function() {
        var e = new Error("unreadable");
        e.format = mime ? mime.replace("image/", "").toUpperCase() : "";
        throw e;
      });
    });
  }
  function galleryError(e) {
    alert("\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629" + (e && e.format ? " (" + e.format + ")" : "") + "\u060C \u062C\u0631\u0651\u0628 \u0635\u0648\u0631\u0629 \u0623\u062E\u0631\u0649");
  }
  function themeBar(root) {
    if (root.querySelector(".axd-bar")) return;
    if (getComputedStyle(root).position === "static") root.style.position = "relative";
    var bar = document.createElement("div");
    bar.className = "axd-bar";
    bar.setAttribute("aria-label", "\u062B\u064A\u0645 \u0627\u0644\u062F\u0631\u062F\u0634\u0629 \u0648\u062E\u0644\u0641\u064A\u0629");
    var file = document.createElement("input");
    file.type = "file";
    file.accept = "image/*,.heic,.heif,.avif,.webp,.bmp";
    file.hidden = true;
    file.onchange = function() {
      var f = file.files && file.files[0];
      file.value = "";
      if (!f) return;
      decodeGalleryImage(f, 900).then(function(d) {
        var prefs = load("apex-chat-theme", {}), k = chatKey(root), saved = false;
        var tries = [[900, 0.72], [640, 0.6], [480, 0.5], [360, 0.45]];
        for (var i = 0; i < tries.length && !saved; i++) {
          var c = document.createElement("canvas"), sc = Math.min(1, tries[i][0] / d.w);
          c.width = Math.max(1, Math.round(d.w * sc));
          c.height = Math.max(1, Math.round(d.h * sc));
          var cx = c.getContext("2d");
          cx.fillStyle = "#fff";
          cx.fillRect(0, 0, c.width, c.height);
          cx.drawImage(d.src, 0, 0, c.width, c.height);
          prefs[k] = prefs[k] || {};
          prefs[k].bg = c.toDataURL("image/jpeg", tries[i][1]);
          try {
            localStorage.setItem("apex-chat-theme", JSON.stringify(prefs));
            saved = (load("apex-chat-theme", {})[k] || {}).bg === prefs[k].bg;
          } catch (e) {
            saved = false;
          }
        }
        d.close();
        if (!saved) {
          alert("\u0627\u0644\u0635\u0648\u0631\u0629 \u0643\u0628\u064A\u0631\u0629 \u0639\u0644\u0649 \u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u062D\u0641\u0638 \u0627\u0644\u0645\u062D\u0644\u064A\u0629\u060C \u062C\u0631\u0651\u0628 \u0635\u0648\u0631\u0629 \u0623\u0635\u063A\u0631");
          return;
        }
        if (themeState) themeState.delete(root);
        applyTheme(root);
        var pk = root.querySelector(".axd-picker");
        if (pk) pk.remove();
      }).catch(galleryError);
    };
    function openPicker() {
      root.querySelectorAll(".axd-picker").forEach(function(x) {
        x.remove();
      });
      var pk = document.createElement("section");
      pk.className = "axd-picker";
      pk.setAttribute("role", "dialog");
      pk.setAttribute("aria-modal", "true");
      pk.setAttribute("aria-label", "\u0633\u0645\u0629 \u0627\u0644\u062F\u0631\u062F\u0634\u0629");
      pk.addEventListener("keydown", function(e) {
        if (e.key === "Escape") {
          pk.remove();
          open.focus();
        }
      });
      var head2 = document.createElement("div");
      head2.className = "axd-picker-head";
      head2.innerHTML = "<strong>\u0633\u0645\u0629 \u0627\u0644\u062F\u0631\u062F\u0634\u0629</strong>";
      var close = document.createElement("button");
      close.type = "button";
      close.textContent = "\u2715 \u0625\u063A\u0644\u0627\u0642";
      close.setAttribute("aria-label", "\u0625\u063A\u0644\u0627\u0642 \u0627\u0644\u062B\u064A\u0645\u0627\u062A \u0648\u0627\u0644\u0631\u062C\u0648\u0639 \u0644\u0644\u062F\u0631\u062F\u0634\u0629");
      close.onclick = function() {
        pk.remove();
        open.focus();
      };
      head2.appendChild(close);
      pk.appendChild(head2);
      CATS.forEach(function(cat) {
        var h = document.createElement("h3");
        h.textContent = cat[1];
        pk.appendChild(h);
        var grid = document.createElement("div");
        grid.className = "axd-grid";
        Object.keys(THEMES).filter(function(id) {
          return THEMES[id].cat === cat[0];
        }).forEach(function(id) {
          var th = THEMES[id], card = document.createElement("button");
          card.type = "button";
          card.className = "axd-card";
          card.dataset.th = id;
          card.setAttribute("aria-label", "\u062B\u064A\u0645 " + th.name);
          card.style.backgroundColor = th.bg;
          card.style.backgroundImage = th.css || "";
          if (th.cat === "doodle") card.style.backgroundSize = "18px 18px,26px 26px,cover";
          card.innerHTML = '<span class="pv them"></span><span class="pv me"></span><span class="ck">\u2713</span><b></b>';
          card.querySelector(".them").style.background = th.them;
          card.querySelector(".me").style.background = th.me;
          var lb = card.querySelector("b");
          lb.textContent = th.name;
          lb.style.background = th.them;
          lb.style.color = bestOn(th.them);
          lb.style.padding = "3px 8px";
          lb.style.borderRadius = "999px";
          lb.style.textShadow = "none";
          card.onclick = function() {
            setTheme(root, id);
          };
          grid.appendChild(card);
        });
        pk.appendChild(grid);
      });
      var actions = document.createElement("div");
      actions.className = "axd-picker-actions";
      var gal = document.createElement("button");
      gal.type = "button";
      gal.textContent = "\u{1F5BC} \u062E\u0644\u0641\u064A\u0629 \u0645\u0646 \u0627\u0644\u0645\u0639\u0631\u0636";
      gal.onclick = function() {
        file.click();
      };
      var clr = document.createElement("button");
      clr.type = "button";
      clr.textContent = "\u0625\u0632\u0627\u0644\u0629 \u062E\u0644\u0641\u064A\u0629 \u0627\u0644\u0645\u0639\u0631\u0636";
      clr.onclick = function() {
        var prefs = load("apex-chat-theme", {}), k = chatKey(root);
        if (prefs[k]) delete prefs[k].bg;
        save("apex-chat-theme", prefs);
        if (themeState) themeState.delete(root);
        applyTheme(root);
      };
      actions.append(gal, clr);
      pk.appendChild(actions);
      root.appendChild(pk);
      applyTheme(root);
      close.focus();
    }
    var open = document.createElement("button");
    open.type = "button";
    open.className = "axd-theme-btn";
    open.textContent = "\u{1F3A8}";
    open.title = "\u0627\u0644\u062B\u064A\u0645\u0627\u062A \u0648\u0627\u0644\u062E\u0644\u0641\u064A\u0629";
    open.setAttribute("aria-label", "\u0627\u0644\u062B\u064A\u0645\u0627\u062A \u0648\u0627\u0644\u062E\u0644\u0641\u064A\u0629");
    open.onclick = openPicker;
    bar.append(file);
    var head = root.querySelector(".zb-head,.amr-head,.apex-chat-head");
    if (head) head.appendChild(open);
    else bar.appendChild(open);
    var log = root.querySelector(".apex-chat-log,.zb-body,.amr-body");
    if (log && log.parentNode) log.parentNode.insertBefore(bar, log);
    else root.prepend(bar);
  }
  function dedupe(root) {
    var seen = {};
    root.querySelectorAll('.zb-st,.apex-keybar,[role="status"]').forEach(function(n) {
      var t = (n.textContent || "").trim();
      if (!t) return;
      if (seen[t] && seen[t].style.display !== "none") seen[t].style.display = "none";
      seen[t] = n;
    });
    var msgs = root.querySelectorAll(".zb-body > *, .amr-body > *, .apex-chat-log > *");
    var last = null, lastText = "";
    msgs.forEach(function(m) {
      var t = (m.textContent || "").trim();
      if (t && t === lastText && /تعذ|مزامنة|sync|failed/i.test(t)) {
        if (m.style.display !== "none") m.style.display = "none";
      } else {
        last = m;
        lastText = t;
      }
    });
  }
  function avatarPhoto(kind) {
    var a = load("apex-avatars-v1", {}), v = a && a[kind];
    return typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(v) ? v : null;
  }
  var avaState = typeof WeakMap === "function" ? /* @__PURE__ */ new WeakMap() : null;
  function applyAvatarVars(root) {
    var g = avatarPhoto("gemini"), m = avatarPhoto("muse");
    var key = (g ? g.length + ":" + g.slice(-24) : "-") + "|" + (m ? m.length + ":" + m.slice(-24) : "-");
    if (avaState && avaState.get(root) === key) return;
    if (avaState) avaState.set(root, key);
    if (g) {
      root.style.setProperty("--axd-gem-ava-bg", 'center/cover no-repeat url("' + g + '")');
      root.style.setProperty("--axd-gem-mark", '""');
    } else {
      root.style.removeProperty("--axd-gem-ava-bg");
      root.style.removeProperty("--axd-gem-mark");
    }
    if (m) {
      root.style.setProperty("--axd-muse-ava-bg", 'center/cover no-repeat url("' + m + '")');
      root.style.setProperty("--axd-muse-mark", '""');
    } else {
      root.style.removeProperty("--axd-muse-ava-bg");
      root.style.removeProperty("--axd-muse-mark");
    }
    root.querySelectorAll(".axd-gem-ava").forEach(function(el) {
      var want = g ? "photo" : "svg";
      if (el.dataset.axdAva === want) return;
      el.dataset.axdAva = want;
      el.innerHTML = g ? "" : '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M12 2c.7 5.8 4.2 9.3 10 10-5.8.7-9.3 4.2-10 10-.7-5.8-4.2-9.3-10-10C7.8 11.3 11.3 7.8 12 2z"/></svg>';
      el.style.background = g ? 'center/cover no-repeat url("' + g + '")' : "";
    });
  }
  function pickGeminiAvatar() {
    var inp = document.createElement("input");
    inp.type = "file";
    inp.accept = "image/*,.heic,.heif,.avif,.webp,.bmp";
    inp.setAttribute("aria-label", "\u0627\u062E\u062A\u064A\u0627\u0631 \u0635\u0648\u0631\u0629 \u0623\u0641\u0627\u062A\u0627\u0631 Gemini \u0645\u0646 \u0627\u0644\u0645\u0639\u0631\u0636");
    inp.style.cssText = "position:fixed;inset:auto 12px 12px auto;width:52px;height:52px;opacity:.01;z-index:2147483647";
    document.body.appendChild(inp);
    inp.onchange = function() {
      var f = inp.files && inp.files[0];
      if (!f) {
        inp.remove();
        return;
      }
      decodeGalleryImage(f, 512).then(function(d) {
        inp.remove();
        var side = Math.min(d.w, d.h);
        var tries = [[256, 0.82], [192, 0.72], [128, 0.6]], saved = false;
        for (var i = 0; i < tries.length && !saved; i++) {
          var c = document.createElement("canvas");
          c.width = tries[i][0];
          c.height = tries[i][0];
          var cx = c.getContext("2d");
          cx.fillStyle = "#fff";
          cx.fillRect(0, 0, tries[i][0], tries[i][0]);
          cx.drawImage(d.src, (d.w - side) / 2, (d.h - side) / 2, side, side, 0, 0, tries[i][0], tries[i][0]);
          var a = load("apex-avatars-v1", {});
          a.gemini = c.toDataURL("image/jpeg", tries[i][1]);
          try {
            localStorage.setItem("apex-avatars-v1", JSON.stringify(a));
            saved = avatarPhoto("gemini") === a.gemini;
          } catch (e) {
            saved = false;
          }
        }
        d.close();
        if (!saved) {
          alert("\u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u062D\u0641\u0638 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0645\u0645\u062A\u0644\u0626\u0629\u060C \u062C\u0631\u0651\u0628 \u0635\u0648\u0631\u0629 \u0623\u0635\u063A\u0631");
          return;
        }
        scan();
        try {
          window.dispatchEvent(new CustomEvent("apex-avatar-changed", { detail: { kind: "gemini" } }));
        } catch (e) {
        }
      }).catch(function(e) {
        inp.remove();
        galleryError(e);
      });
    };
    inp.click();
  }
  window.addEventListener("apex-avatar-changed", function() {
    scan();
  });
  function enhance(root) {
    if (!root || root.dataset.axd) {
      if (root) {
        applyTheme(root);
        applyAvatarVars(root);
        dedupe(root);
      }
      return;
    }
    root.dataset.axd = "1";
    themeBar(root);
    applyTheme(root);
    applyAvatarVars(root);
    dedupe(root);
    if (root.classList.contains("apex-chat-full") && !root.querySelector(".axd-gem-ava")) {
      var ghead = root.querySelector(".apex-chat-head,.zb-head,.amr-head") || root;
      var gava = document.createElement("button");
      gava.type = "button";
      gava.className = "axd-gem-ava";
      gava.title = "Gemini \u2014 \u0627\u0636\u063A\u0637 \u0644\u0625\u0636\u0627\u0641\u0629 \u0635\u0648\u0631\u0629 \u0623\u0641\u0627\u062A\u0627\u0631 \u0645\u0646 \u0627\u0644\u0645\u0639\u0631\u0636";
      gava.setAttribute("aria-label", "\u0625\u0636\u0627\u0641\u0629 \u0623\u0648 \u062A\u063A\u064A\u064A\u0631 \u0635\u0648\u0631\u0629 \u0623\u0641\u0627\u062A\u0627\u0631 Gemini \u0645\u0646 \u0627\u0644\u0645\u0639\u0631\u0636");
      gava.onclick = pickGeminiAvatar;
      gava.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M12 2c.7 5.8 4.2 9.3 10 10-5.8.7-9.3 4.2-10 10-.7-5.8-4.2-9.3-10-10C7.8 11.3 11.3 7.8 12 2z"/></svg>';
      if (ghead.classList.contains("axd-gem-head") && ghead.children[1]) ghead.insertBefore(gava, ghead.children[1]);
      else ghead.insertBefore(gava, ghead.firstChild);
    }
    root.querySelectorAll("textarea").forEach(function(ta) {
      ta.removeAttribute("placeholder");
      if (!ta.getAttribute("aria-label")) ta.setAttribute("aria-label", "\u0627\u0643\u062A\u0628 \u0633\u0624\u0627\u0644\u0643");
    });
    root.querySelectorAll(".apex-chat-comp,.zb-composer .zb-row,.amr-foot").forEach(function(c) {
      c.classList.add("axd-comp");
      c.querySelectorAll("button").forEach(function(b) {
        if (/إرسال|اسأل|➤|send/i.test((b.textContent || "") + " " + (b.getAttribute("aria-label") || "")) || b.classList.contains("zb-send") || b.classList.contains("apex-gem-send")) {
          b.classList.add("axd-send");
          b.setAttribute("aria-label", "\u0625\u0631\u0633\u0627\u0644");
          b.title = "\u0625\u0631\u0633\u0627\u0644";
          if (!b.querySelector("svg")) b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21.8 12 3.4 3.6l-.01 6.53L14 12 3.39 13.87z"/></svg>';
        }
      });
    });
  }
  var observer = null, scanQueued = false;
  function scan() {
    if (observer) observer.disconnect();
    try {
      document.querySelectorAll(".apex-chat-full,.zb-sheet,.amr-sheet").forEach(enhance);
    } finally {
      if (observer) observer.observe(document.documentElement, { childList: true, subtree: true });
    }
  }
  function queueScan() {
    if (scanQueued) return;
    scanQueued = true;
    var run = function() {
      scanQueued = false;
      scan();
    };
    if (window.requestAnimationFrame) requestAnimationFrame(run);
    else setTimeout(run, 16);
  }
  observer = new MutationObserver(queueScan);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== "loading") scan();
  else document.addEventListener("DOMContentLoaded", scan);
  window.APEX_CHAT_DESIGN = { themes: THEMES, categories: CATS, scan, contrast, bestOn, themeVars };
})();
