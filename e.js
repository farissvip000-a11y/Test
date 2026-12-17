
// ===================================================================================================================
// STYLES — injected once, themed with the app variables (--accent, --surface, --border, --text, --bg); RTL/LTR safe.
// ===================================================================================================================
const WB_CSS = `
.wb-root{display:flex;flex-direction:column;width:100%;min-height:0;position:relative;color:var(--text,#182235);background:var(--bg,#f6f7fb);overflow:hidden}
.wb-root *{box-sizing:border-box}
.wb-head{display:flex;align-items:center;gap:6px;padding:6px 8px;background:var(--surface,#fff);border-bottom:1px solid var(--border,#e2e6ef);flex:0 0 auto}
.wb-name{flex:1;min-width:0;height:44px;border:1px solid transparent;border-radius:10px;background:transparent;color:inherit;font:inherit;font-weight:700;font-size:1rem;padding:0 8px}
.wb-name:focus{border-color:var(--accent,#7656d6);outline:0;background:var(--bg,#f6f7fb)}
.wb-btn{min-width:44px;height:44px;border:0;border-radius:12px;background:transparent;color:inherit;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;font:inherit;font-size:.86rem;padding:0 8px;flex:0 0 auto;-webkit-tap-highlight-color:transparent}
.wb-btn:hover{background:rgba(120,120,150,.14)}
.wb-btn:active{transform:scale(.94)}
.wb-btn[disabled]{opacity:.35;pointer-events:none}
.wb-btn.on{background:var(--accent,#7656d6);color:#fff}
.wb-btn.pri{background:var(--accent,#7656d6);color:#fff;padding:0 16px;font-weight:700}
.wb-btn.ghost{border:1px solid var(--border,#e2e6ef)}
.wb-btn svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:0 0 auto}
.wb-modes{display:flex;gap:6px;overflow-x:auto;padding:6px 8px;background:var(--surface,#fff);border-bottom:1px solid var(--border,#e2e6ef);flex:0 0 auto;scrollbar-width:none}
.wb-modes::-webkit-scrollbar,.wb-tools::-webkit-scrollbar{display:none}
.wb-chip{flex:0 0 auto;height:36px;border-radius:18px;border:1px solid var(--border,#e2e6ef);background:transparent;color:inherit;padding:0 14px;font:inherit;font-size:.84rem;cursor:pointer}
.wb-chip.on{background:var(--accent,#7656d6);border-color:var(--accent,#7656d6);color:#fff;font-weight:700}
.wb-body{flex:1;min-height:0;display:flex;position:relative}
.wb-stage{flex:1;min-width:0;min-height:0;position:relative;display:flex;flex-direction:column}
.wb-canvas{flex:1;min-height:0;position:relative;background:var(--surface,#fff);touch-action:none;overflow:hidden}
.wb-cv{position:absolute;inset:0;display:block;touch-action:none;-webkit-user-select:none;user-select:none}
.wb-tools{display:flex;align-items:center;gap:2px;overflow-x:auto;padding:4px 6px;background:var(--surface,#fff);border-top:1px solid var(--border,#e2e6ef);flex:0 0 auto;scrollbar-width:none}
.wb-sep{width:1px;height:26px;background:var(--border,#e2e6ef);margin:0 4px;flex:0 0 auto}
.wb-sw{width:30px;height:30px;border-radius:50%;border:2px solid var(--border,#d0d6e4);flex:0 0 auto;cursor:pointer;padding:0;margin:0 2px;position:relative}
.wb-sw.on{outline:3px solid var(--accent,#7656d6);outline-offset:1px}
.wb-sw.auto{background:conic-gradient(#182235 0 50%,#fff 50% 100%)}
.wb-hit{position:relative;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;flex:0 0 auto}
.wb-hit i{display:block;background:currentColor;border-radius:4px;width:24px}
.wb-ctx{position:absolute;left:8px;right:8px;top:8px;z-index:6;display:flex;gap:2px;flex-wrap:nowrap;overflow-x:auto;background:var(--surface,#fff);border:1px solid var(--border,#e2e6ef);border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:4px;scrollbar-width:none;max-width:calc(100% - 16px);width:max-content;margin:0 auto}
.wb-ctx::-webkit-scrollbar{display:none}
.wb-ctx[hidden]{display:none}
.wb-zoom{position:absolute;inset-inline-start:8px;bottom:8px;z-index:5;display:flex;flex-direction:column;background:var(--surface,#fff);border:1px solid var(--border,#e2e6ef);border-radius:14px;box-shadow:0 4px 16px rgba(0,0,0,.15)}
.wb-empty{position:absolute;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;pointer-events:none;padding:24px;text-align:center}
.wb-empty>div{max-width:420px;pointer-events:auto;opacity:.92}
.wb-empty h3{margin:0 0 6px;font-size:1.15rem}
.wb-empty p{margin:0 0 12px;opacity:.7;font-size:.92rem;line-height:1.6}
.wb-empty .wb-chips{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.wb-edit{position:absolute;z-index:8;min-width:160px;max-width:92%;border:2px solid var(--accent,#7656d6);border-radius:10px;background:var(--surface,#fff);color:var(--text,#182235);font:inherit;font-size:16px;padding:8px 10px;line-height:1.45;resize:both;box-shadow:0 8px 28px rgba(0,0,0,.25)}
.wb-panel{flex:0 0 360px;max-width:44%;display:flex;flex-direction:column;background:var(--surface,#fff);border-inline-start:1px solid var(--border,#e2e6ef);min-height:0}
.wb-panel[hidden]{display:none}
.wb-ptabs{display:flex;gap:4px;padding:6px;border-bottom:1px solid var(--border,#e2e6ef);flex:0 0 auto;overflow-x:auto;scrollbar-width:none}
.wb-pbody{flex:1;min-height:0;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}
.wb-field{display:flex;flex-direction:column;gap:4px}
.wb-field label{font-size:.8rem;opacity:.75}
.wb-field textarea,.wb-field input,.wb-field select,.wb-step textarea{width:100%;border:1px solid var(--border,#d0d6e4);border-radius:10px;background:var(--bg,#f6f7fb);color:inherit;font:inherit;font-size:16px;padding:8px 10px;line-height:1.5}
.wb-field textarea{min-height:74px;resize:vertical}
.wb-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.wb-status{font-size:.84rem;min-height:1.2em;opacity:.85;line-height:1.5}
.wb-status.err{color:#dc2626;opacity:1}
.wb-card{border:1px solid var(--border,#e2e6ef);border-radius:12px;padding:10px;background:var(--bg,#f6f7fb)}
.wb-step{border:1px solid var(--border,#e2e6ef);border-radius:12px;padding:8px;background:var(--bg,#f6f7fb);display:flex;flex-direction:column;gap:6px}
.wb-step.cur{border-color:#f59e0b;box-shadow:0 0 0 2px rgba(245,158,11,.35)}
.wb-step textarea{min-height:56px;resize:vertical}
.wb-step .wb-row{gap:2px}
.wb-badge{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;border-radius:13px;background:var(--accent,#7656d6);color:#fff;font-size:.78rem;font-weight:700;padding:0 6px}
.wb-q{border:1px solid var(--border,#e2e6ef);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px}
.wb-opt{text-align:start;border:1px solid var(--border,#d0d6e4);border-radius:10px;background:var(--bg,#f6f7fb);color:inherit;font:inherit;padding:10px;min-height:44px;cursor:pointer}
.wb-opt.ok{background:rgba(22,163,74,.18);border-color:#16a34a}
.wb-opt.bad{background:rgba(220,38,38,.16);border-color:#dc2626}
.wb-pre{white-space:pre-wrap;line-height:1.7;font-size:.94rem}
.wb-lec{display:flex;flex-direction:column;gap:8px}
.wb-say{border-inline-start:4px solid #f59e0b;padding:6px 10px;line-height:1.7;background:rgba(245,158,11,.08);border-radius:6px;min-height:3em}
.wb-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;padding:12px;overflow:auto}
.wb-lcard{border:1px solid var(--border,#e2e6ef);background:var(--surface,#fff);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:8px;cursor:pointer;min-height:112px}
.wb-lcard:hover{border-color:var(--accent,#7656d6)}
.wb-lcard b{font-size:1rem;overflow-wrap:anywhere}
.wb-lcard small{opacity:.65}
.wb-menu{position:absolute;z-index:20;inset-inline-end:8px;top:56px;min-width:210px;background:var(--surface,#fff);border:1px solid var(--border,#e2e6ef);border-radius:14px;box-shadow:0 10px 32px rgba(0,0,0,.25);padding:6px;display:flex;flex-direction:column}
.wb-menu[hidden]{display:none}
.wb-menu button{text-align:start;border:0;background:transparent;color:inherit;font:inherit;min-height:44px;border-radius:10px;padding:0 12px;cursor:pointer;display:flex;align-items:center;gap:10px}
.wb-menu button:hover{background:rgba(120,120,150,.14)}
.wb-menu button.danger{color:#dc2626}
.wb-pop{position:absolute;z-index:12;background:var(--surface,#fff);border:1px solid var(--border,#e2e6ef);border-radius:14px;box-shadow:0 10px 32px rgba(0,0,0,.25);padding:6px;display:flex;gap:4px;flex-wrap:wrap;max-width:260px}
@media (max-width:760px){
  .wb-body{flex-direction:column}
  .wb-panel{flex:0 0 46%;max-width:none;border-inline-start:0;border-top:1px solid var(--border,#e2e6ef)}
  .wb-btn .lbl{display:none}
}
`;
function injectCss() { if (document.getElementById('wb-css')) return; const s = document.createElement('style'); s.id = 'wb-css'; s.textContent = WB_CSS; document.head.append(s); }
