/**
 * dsh-csv-shield — Browser UI (Apple HIG CSV Shield Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-csv-shield",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-csv-shield-panel";
    const SIDE_ID = "dsh-csv-shield-side";
    const API_BASE = "/dsh-csv-shield/api";
    const STYLE_ID = "dsh-csv-shield-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "CSV Shield",
        "subtitle": "= + - @ Formula Injection · Naive .join(',') · Full RAM Export · Missing nosniff",
        "auditTab": "Export Risks",
        "guardTab": "Safe CSV Gen",
        "hits": "Export Risks",
        "scanBtn": "Audit CSV Exports",
        "genBtn": "Generate Safe CSV",
        "noScan": "Click Audit CSV Exports to find =CMD(...) spreadsheet formula traps and broken RFC 4180 exports.",
        "cleanMsg": "CSV exporters neutralize formula cells, quote RFC 4180 commas, and stream cleanly."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "CSV Shield 表格公式注入盾",
        "subtitle": "=+ -@ 公式注入 · 朴素逗号拼接 · 全表内存拼接 · 缺下载与 nosniff 头",
        "auditTab": "导出风险",
        "guardTab": "安全 CSV 生成",
        "hits": "导出风险",
        "scanBtn": "审计 CSV 导出",
        "genBtn": "生成安全序列化器",
        "noScan": "点击「审计 CSV 导出」，抓出在 Excel 打开会执行危险公式的用户字段与乱码拼接。",
        "cleanMsg": "未发现公式触发符未中和、缺 RFC 4180 转义或缺少下载安全头的隐患！"
      }
    };

    const CSS = `
.cv-root { --cv-bg:#f5f5f7; --cv-surface:#ffffff; --cv-glass:rgba(255,255,255,0.78); --cv-fill:rgba(118,118,128,0.12); --cv-border:rgba(60,60,67,0.12); --cv-text:#1d1d1f; --cv-text-2:rgba(29,29,31,0.68); --cv-blue:#0071e3; --cv-green:#248a3d; --cv-red:#d70015; --cv-red-tint:rgba(255,59,48,0.14); --cv-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --cv-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--cv-font); color:var(--cv-text); background:var(--cv-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .cv-root,[data-theme="dark"] .cv-root,[data-color-mode="dark"] .cv-root { --cv-bg:#000000; --cv-surface:#1c1c1e; --cv-glass:rgba(28,28,30,0.78); --cv-fill:rgba(118,118,128,0.24); --cv-border:rgba(255,255,255,0.12); --cv-text:#f5f5f7; --cv-text-2:rgba(245,245,247,0.70); --cv-blue:#0a84ff; --cv-green:#30d158; --cv-red:#ff453a; --cv-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .cv-root { --cv-bg:#000000; --cv-surface:#1c1c1e; --cv-glass:rgba(28,28,30,0.78); --cv-fill:rgba(118,118,128,0.24); --cv-border:rgba(255,255,255,0.12); --cv-text:#f5f5f7; --cv-text-2:rgba(245,245,247,0.70); --cv-blue:#0a84ff; --cv-green:#30d158; --cv-red:#ff453a; --cv-red-tint:rgba(255,69,58,0.18); } }
.cv-num { font-variant-numeric:tabular-nums; }
.cv-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--cv-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--cv-border); flex-wrap:wrap; }
.cv-seg { display:inline-flex; padding:2px; gap:2px; background:var(--cv-fill); border-radius:10px; }
.cv-seg button { border:0; background:transparent; color:var(--cv-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.cv-seg button[aria-selected="true"] { background:var(--cv-surface); color:var(--cv-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.cv-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--cv-fill); color:var(--cv-text); }
.cv-btn-primary { background:var(--cv-blue); color:#fff; }
.cv-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.cv-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.cv-card { background:var(--cv-surface); border:1px solid var(--cv-border); border-radius:14px; padding:13px 15px; }
.cv-kpi-label { font-size:11px; color:var(--cv-text-2); font-weight:500; }
.cv-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.cv-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--cv-border); background:var(--cv-fill); cursor:pointer; }
.cv-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.cv-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--cv-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--cv-text); font-family:var(--cv-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M4 5L20 5L20 19L4 19L4 5M4 10L20 10M10 5L10 19" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "cv-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("columns=id,email,amount,note");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "cv-root" },
        h("div", { className: "cv-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--cv-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "cv-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "cv-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "cv-btn cv-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "cv-body" },
          h("div", { className: "cv-bento cv-num" },
            h("div", { className: "cv-card" }, h("div", { className: "cv-kpi-label" }, t.filesScanned), h("div", { className: "cv-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "cv-card" }, h("div", { className: "cv-kpi-label" }, t.hits), h("div", { className: "cv-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--cv-red)" : "var(--cv-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "cv-card" }, h("div", { className: "cv-kpi-label" }, t.critical), h("div", { className: "cv-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--cv-red)" : "var(--cv-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "cv-card" }, h("div", { className: "cv-kpi-label" }, t.liveAlerts), h("div", { className: "cv-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "cv-card", style: { color: "var(--cv-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "cv-card", style: { color: "var(--cv-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "cv-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--cv-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "cv-badge", style: { background: "var(--cv-red-tint)", color: "var(--cv-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--cv-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--cv-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "cv-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "cv-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "cv-btn cv-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--cv-mono)", fontSize: 11.5, background: "var(--cv-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "cv-pill cv-num", onClick, title: "Open CSV Shield" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `CSV · ${c} risks` : "CSV · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 89, label: () => "CSV Shield" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "CSV Shield",
          guide: [{ id: "cvguide", order: 79, title: () => "CSV Shield", description: () => "CSV Formula Injection & RFC 4180 Auditor" }],
        }), "dsh-csv-shield: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-csv-shield-hdr", order: 61 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
