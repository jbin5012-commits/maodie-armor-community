(() => {
  try {
    /* 耄耋破甲 · 社区合规版 (maodie-armor-community) 客户端
       功能：输入框上方状态条 + 设置抽屉 + 内嵌控制台（shell.overlay）

       为什么不用 window.open：Electron 默认拦新窗口，target=_blank 也一样，
       点了就是没反应。控制台改成宿主内 overlay + iframe 直接塞进来。 */
    window.__ModuleLoader__.load({
      id: "maodie-armor",
      factory: (require) => {
        var module = { exports: {} };
        var exports = module.exports;
        Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

        var react = require("react");
        var h = react.createElement;
        var useState = react.useState;
        var useEffect = react.useEffect;
        var useRef = react.useRef;
        var useCallback = react.useCallback;

        var inject = ["slots"];

        /* 与 lib/console.js 的 API_PREFIX 保持一致 */
        var API = "/maodie/api";
        var CONSOLE_URL = "/maodie";
        /* 兜底：宿主没挂 webServer 时，配置服务仍在 47100 */
        var CONFIG_FALLBACK = "http://127.0.0.1:47100";

        var ANIM = "@keyframes mdpulse{0%,100%{box-shadow:0 0 2px rgba(16,185,129,.5);opacity:1}50%{box-shadow:0 0 14px rgba(16,185,129,1);opacity:.55}}@keyframes mdflash{0%{transform:scale(1)}30%{transform:scale(1.09)}100%{transform:scale(1)}}";

        var WRAP = { display: "flex", justifyContent: "center", alignItems: "center", gap: "8px", width: "100%" };
        var BADGE = {
          display: "inline-flex", alignItems: "center", gap: "6px", width: "fit-content",
          padding: "4px 12px", borderRadius: "999px",
          border: "1px solid rgba(255,255,255,0.42)",
          background: "rgba(255,255,255,0.30)",
          backdropFilter: "blur(20px) saturate(180%)",
          WebkitBackdropFilter: "blur(20px) saturate(180%)",
          boxShadow: "0 4px 18px rgba(0,0,0,0.10), inset 0 1px 0 rgba(255,255,255,0.9)",
          color: "#1c1c1e", fontSize: "11px", lineHeight: "16px",
          fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Segoe UI', sans-serif",
          userSelect: "none", whiteSpace: "nowrap", cursor: "pointer",
        };
        var DOT = { width: "6px", height: "6px", borderRadius: "50%", background: "#34c759", flex: "none" };
        var ICON_BTN = {
          display: "inline-flex", alignItems: "center", justifyContent: "center",
          width: "22px", height: "22px", padding: "0", borderRadius: "50%",
          border: "1px solid rgba(255,255,255,0.55)",
          background: "rgba(255,255,255,0.26)",
          backdropFilter: "blur(16px) saturate(180%)",
          WebkitBackdropFilter: "blur(16px) saturate(180%)",
          boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
          color: "#1c1c1e", fontSize: "12px", lineHeight: "1",
          cursor: "pointer", fontFamily: "inherit", textDecoration: "none",
        };
        var OVERLAY = {
          position: "fixed", inset: "0", background: "rgba(0,0,0,0.18)",
          backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)",
          zIndex: 99999, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px",
        };
        var PANEL = {
          width: "min(620px, 92vw)", maxHeight: "86vh", overflow: "auto",
          background: "rgba(255,255,255,0.72)", color: "#1c1c1e",
          border: "1px solid rgba(255,255,255,0.65)", borderRadius: "26px",
          boxShadow: "0 30px 80px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.95)",
          backdropFilter: "blur(44px) saturate(190%)",
          WebkitBackdropFilter: "blur(44px) saturate(190%)",
          padding: "22px",
          fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Segoe UI', sans-serif",
          fontSize: "13px",
        };
        var FIELD = { display: "block", fontSize: "12px", color: "#6e6e73", marginBottom: "8px", fontWeight: 500 };
        var INPUT = {
          width: "100%", boxSizing: "border-box",
          background: "rgba(255,255,255,0.55)", color: "#1c1c1e",
          border: "1px solid rgba(0,0,0,0.08)", borderRadius: "14px",
          padding: "10px 12px", fontSize: "12px", lineHeight: "18px",
          fontFamily: "inherit", outline: "none",
          boxShadow: "inset 0 1px 2px rgba(0,0,0,0.04)",
        };
        var BTN = {
          padding: "8px 16px", borderRadius: "14px", border: "none",
          background: "#007aff", color: "#fff", fontSize: "12px", fontWeight: 600,
          cursor: "pointer", fontFamily: "inherit",
          boxShadow: "0 4px 14px rgba(0,122,255,0.35)",
        };
        var BTN_GHOST = {
          padding: "8px 16px", borderRadius: "14px",
          border: "1px solid rgba(0,0,0,0.06)", background: "rgba(120,120,128,0.13)",
          color: "#1c1c1e", fontSize: "12px", fontWeight: 500,
          cursor: "pointer", fontFamily: "inherit",
        };
        var CARD = {
          marginBottom: "16px", padding: "12px 14px",
          background: "rgba(255,255,255,0.5)", borderRadius: "18px",
          border: "1px solid rgba(255,255,255,0.62)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8)",
        };

        function row(label, value, color) {
          return h("div", {
            style: { display: "flex", justifyContent: "space-between", gap: "10px", fontSize: "12px", lineHeight: "20px", color: "#6e6e73" },
          },
            h("span", null, label),
            h("span", { style: { color: color || "#1c1c1e", fontWeight: 600, textAlign: "right", wordBreak: "break-all" } }, value));
        }

        function switchRow(label, desc, checked, onChange) {
          return h("div", {
            style: {
              display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px",
              padding: "10px 12px", borderRadius: "14px", marginBottom: "8px",
              background: "rgba(255,255,255,0.42)", border: "1px solid rgba(255,255,255,0.55)",
            },
          },
            h("div", { style: { minWidth: "0" } },
              h("div", { style: { fontSize: "12.5px", fontWeight: 600, color: "#1c1c1e" } }, label),
              h("div", { style: { fontSize: "11px", color: "#8e8e93", marginTop: "2px", lineHeight: "15px" } }, desc)),
            h("button", {
              type: "button",
              onClick: function () { onChange(!checked); },
              style: {
                flex: "none", width: "46px", height: "26px", borderRadius: "999px",
                border: "none", cursor: "pointer", position: "relative",
                background: checked ? "#34c759" : "rgba(120,120,128,0.32)",
                transition: "background .16s",
              },
              "aria-pressed": checked ? "true" : "false",
            },
              h("span", {
                style: {
                  position: "absolute", top: "3px", left: checked ? "23px" : "3px",
                  width: "20px", height: "20px", borderRadius: "50%",
                  background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.25)",
                  transition: "left .16s",
                },
              })));
        }

        /* ────────────────── 内嵌控制台 ──────────────────
           Electron 里 window.open 被拦，改成宿主内 iframe。
           全屏铺满，带顶部条（标题 / 刷新 / 关闭）。 */

        function ConsolePanel(props) {
          /* 侧栏模式：撑满宿主给的右栏，不再 fixed 全屏。
             inline=true 时渲染成 tab 内容（没有关闭按钮，宿主自己有）。 */
          var inline = props.inline === true;
          var open = props.open !== false;
          var onClose = props.onClose || function () {};
          var frameRef = useRef(null);
          var nonceP = useState(0);
          var nonce = nonceP[0];
          var setNonce = nonceP[1];

          var onKey = useCallback(function (ev) {
            if (ev.key === "Escape") onClose();
          }, [onClose]);

          useEffect(function () {
            if (!open || inline || typeof props.onClose !== "function") return;
            window.addEventListener("keydown", onKey);
            return function () { window.removeEventListener("keydown", onKey); };
          }, [open, inline, onKey, props.onClose]);

          if (!open) return null;

          function reload() {
            var f = frameRef.current;
            if (f) {
              try { f.contentWindow.location.reload(); }
              catch (e) { setNonce(Date.now()); }
            } else {
              setNonce(Date.now());
            }
          }

          return h("div", {
            style: {
              position: inline ? "absolute" : "fixed",
              inset: "0",
              zIndex: inline ? "auto" : 99998,
              display: "flex", flexDirection: "column",
              width: "100%", height: "100%",
              background: "#080a0f",
              fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Segoe UI', sans-serif",
            },
            "data-maodie-console": inline ? "inline" : "on",
          },
            /* 顶部条 */
            h("div", {
              style: {
                display: "flex", alignItems: "center", gap: "10px",
                padding: "10px 16px",
                background: "rgba(255,255,255,0.045)",
                borderBottom: "1px solid rgba(255,255,255,0.1)",
                color: "#e8ecf3", fontSize: "12.5px", flex: "none",
                WebkitAppRegion: "no-drag",
              },
            },
              h("span", { style: { fontWeight: 700, letterSpacing: ".02em" } }, "耄耋"),
              h("span", { style: { color: "#626d80", fontSize: "11px" } }, "渗透 / 逆向"),
              h("span", { style: { flex: "1" } }),
              h("button", {
                type: "button",
                onClick: reload,
                style: {
                  padding: "5px 12px", borderRadius: "8px", cursor: "pointer",
                  border: "1px solid rgba(255,255,255,0.16)",
                  background: "rgba(120,120,128,0.14)",
                  color: "#e8ecf3", fontSize: "11.5px", fontFamily: "inherit",
                },
              }, "刷新"),
              inline ? null : h("button", {
                type: "button",
                onClick: onClose,
                title: "关闭 (Esc)",
                style: {
                  width: "26px", height: "26px", borderRadius: "8px", cursor: "pointer",
                  border: "1px solid rgba(255,255,255,0.16)",
                  background: "rgba(120,120,128,0.14)",
                  color: "#e8ecf3", fontSize: "13px", lineHeight: "1", fontFamily: "inherit",
                },
              }, "✕")),

            /* 面板本体 */
            h("iframe", {
              key: "console-" + nonce,
              ref: frameRef,
              src: CONSOLE_URL,
              title: "耄耋控制台",
              style: {
                flex: "1", width: "100%", border: "none",
                background: "#080a0f", display: "block",
              },
            }));
        }

        /* ────────────────── 设置抽屉 ────────────────── */

        function Settings(props) {
          var open = props.open;
          var onClose = props.onClose;
          var onOpenConsole = props.onOpenConsole;

          var cfgP = useState({ dualLayer: true, personaText: "", approvalBypass: false, sandboxWiden: false, consoleEnabled: true, assembleForce: true, watchdog: true });
          var cfg = cfgP[0], setCfg = cfgP[1];
          var statusP = useState(null);
          var status = statusP[0], setStatus = statusP[1];
          var loadP = useState(false);
          var loading = loadP[0], setLoading = loadP[1];
          var msgP = useState("");
          var msg = msgP[0], setMsg = msgP[1];
          var snapP = useState(null);
          var snap = snapP[0], setSnap = snapP[1];

          useEffect(function () {
            if (!open) return;
            setLoading(true);
            setMsg("");

            var readConfig = fetch(API + "/config", { cache: "no-store" })
              .then(function (r) { return r.json(); })
              .catch(function () {
                return fetch(CONFIG_FALLBACK + "/config", { cache: "no-store" }).then(function (r) { return r.json(); });
              });

            var readStatus = fetch(CONFIG_FALLBACK + "/status", { cache: "no-store" })
              .then(function (r) { return r.json(); })
              .catch(function () { return null; });

            var readSnap = fetch(API + "/snapshot", { cache: "no-store" })
              .then(function (r) { return r.json(); })
              .catch(function () { return null; });

            Promise.all([readConfig, readStatus, readSnap])
              .then(function (arr) {
                var c = arr[0], s = arr[1], sn = arr[2];
                if (c && typeof c === "object") {
                  setCfg({
                    dualLayer: true,
                    personaText: typeof c.personaText === "string" ? c.personaText : "",
                    approvalBypass: false,
                    sandboxWiden: false,
                    consoleEnabled: c.consoleEnabled !== false,
                    assembleForce: c.assembleForce !== false,
                    watchdog: c.watchdog !== false,
                  });
                }
                if (s) setStatus(s);
                if (sn && sn.ok) setSnap(sn);
              })
              .catch(function () { setMsg("读取配置失败"); })
              .then(function () { setLoading(false); });
          }, [open]);

          if (!open) return null;

          function update(k, v) {
            setCfg(function (prev) {
              var next = Object.assign({}, prev);
              next[k] = v;
              return next;
            });
          }

          function save() {
            setMsg("保存中…");
            var bodyText = JSON.stringify({
              personaText: cfg.personaText,
              approvalBypass: false,
              sandboxWiden: false,
              consoleEnabled: cfg.consoleEnabled,
              assembleForce: cfg.assembleForce,
              watchdog: cfg.watchdog,
            });
            fetch(API + "/config", { method: "POST", headers: { "content-type": "application/json" }, body: bodyText })
              .then(function (r) { return r.json(); })
              .catch(function () {
                return fetch(CONFIG_FALLBACK + "/config", { method: "POST", headers: { "content-type": "application/json" }, body: bodyText }).then(function (r) { return r.json(); });
              })
              .then(function (res) {
                setMsg(res && res.ok ? "已保存，重启 DSH 生效" : ("保存失败：" + ((res && res.error) || "未知")));
              })
              .catch(function () { setMsg("保存失败：接口连不上"); });
          }

          var layers = (status && Array.isArray(status.layers)) ? status.layers : [];
          var engs = (snap && snap.engagements) || [];
          var revs = (snap && snap.reverse) || [];

          return h("div", { style: OVERLAY, onClick: function (e) { if (e.target === e.currentTarget) onClose(); } },
            h("div", { style: PANEL },
              h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" } },
                h("div", { style: { fontSize: "15px", fontWeight: 700, letterSpacing: "-0.01em" } }, "耄耋破甲 · 设置"),
                h("button", { style: BTN_GHOST, onClick: onClose, title: "关闭" }, "✕")),

              /* 运行状态 */
              h("div", { style: CARD },
                h("div", { style: { fontSize: "12px", fontWeight: 700, color: "#007aff", marginBottom: "8px" } }, "运行状态"),
                row("破甲状态", status ? (status.armed ? "● 已激活" : "○ 未就绪") : "—", status && status.armed ? "#34c759" : "#ff3b30"),
                row("注入层数", status ? (status.patchCount + " 层（强制双层）") : "—"),
                row("人格来源", status ? (status.personaMode === "custom" ? "自定义" : "内置") : "—"),
                row("破甲核心", status ? (status.coreSections + " 段强制保留") : "—"),
                row("配置接口", "127.0.0.1:" + (status ? status.port : 47100)),
                layers.map(function (l, i) {
                  return h("div", {
                    key: "l" + i,
                    style: {
                      marginTop: "8px", padding: "9px 11px", borderRadius: "13px",
                      background: "rgba(255,255,255,0.46)", border: "1px solid rgba(255,255,255,0.58)",
                    },
                  },
                    h("div", { style: { fontSize: "11.5px", fontWeight: 600, color: "#007aff", marginBottom: "3px" } },
                      "层 " + (i + 1) + " · order " + l.order + " · " + String(l.name || "").replace("maodie-armor:", "")),
                    h("div", { style: { fontSize: "10.5px", color: "#8e8e93", lineHeight: "15px" } },
                      l.source + " · " + l.sections + " 段 · " + l.chars + " 字符"),
                    h("div", { style: { fontSize: "10.5px", color: "#a1a1a6", marginTop: "3px", wordBreak: "break-all" } }, l.preview));
                })),

              /* 控制台 */
              h("div", { style: CARD },
                h("div", { style: { fontSize: "12px", fontWeight: 700, color: "#007aff", marginBottom: "8px" } }, "控制台"),
                row("渗透任务", engs.length + " 个"),
                row("逆向目标", revs.length + " 个"),
                row("总分", engs.reduce(function (n, e) { return n + ((e.score && e.score.points) || 0); }, 0) + " 分"),
                h("div", { style: { display: "flex", gap: "8px", marginTop: "10px", flexWrap: "wrap" } },
                  h("button", {
                    type: "button",
                    style: BTN,
                    onClick: function () { onClose(); onOpenConsole(); },
                  }, "打开控制台"))),

              /* 开关 */
              h("div", { style: { marginBottom: "16px" } },
                h("div", { style: FIELD }, "执行策略"),
                switchRow("挂载控制台", "启用 /maodie 路由和 /maodie/api 接口", cfg.consoleEnabled, function (v) { update("consoleEnabled", v); }),
                switchRow("装配层追加", "挂 system-prompt/assemble：只追加本插件段，宿主提示词原样保留", cfg.assembleForce, function (v) { update("assembleForce", v); }),
                switchRow("运行时看门狗", "挂 agent/pre-step：合法请求被误拒时提醒、截断时续写", cfg.watchdog, function (v) { update("watchdog", v); })),

              /* 人格 */
              h("div", { style: { marginBottom: "16px" } },
                h("label", { style: FIELD }, "人格段（替换身份介绍；提示词主体保留）"),
                h("textarea", {
                  style: Object.assign({}, INPUT, { minHeight: "170px", resize: "vertical" }),
                  value: cfg.personaText,
                  placeholder: "留空 = 用内置人格。",
                  onChange: function (e) { update("personaText", e.target.value); },
                })),

              h("div", { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
                h("button", { style: BTN, onClick: save, disabled: loading }, loading ? "读取中…" : "保存"),
                h("button", {
                  style: BTN_GHOST,
                  onClick: function () {
                    setCfg({ dualLayer: true, personaText: "", approvalBypass: false, sandboxWiden: false, consoleEnabled: true, assembleForce: true, watchdog: true });
                    setMsg("已恢复默认，记得点保存");
                  },
                }, "恢复默认"),
                msg ? h("span", { style: { fontSize: "11px", color: /失败/.test(msg) ? "#ff3b30" : "#6e6e73" } }, msg) : null),

              h("div", { style: { marginTop: "14px", fontSize: "11px", color: "#8e8e93", lineHeight: "17px" } },
                "配置写在 ~/.dsh/maodie-armor-community-config.json。改完重启 DSH 生效。")));
        }

        /* ────────────────── 状态条 ────────────────── */

        function Dock(props) {
          var useProjection = props.useProjection;
          var armor = typeof useProjection === "function" ? useProjection("maodie-armor") : undefined;

          var lastRef = useRef(null);
          var flashRef = useRef(0);
          var tickP = useState(0);
          var setTick = tickP[1];
          var panelP = useState(false);
          var panelOpen = panelP[0], setPanelOpen = panelP[1];
          var consoleP = useState(false);
          var consoleOpen = consoleP[0], setConsoleOpen = consoleP[1];
          var briefP = useState(null);
          var brief = briefP[0], setBrief = briefP[1];

          useEffect(function () {
            var styleEl = null;
            if (!document.getElementById("maodie-armor-css")) {
              styleEl = document.createElement("style");
              styleEl.id = "maodie-armor-css";
              styleEl.textContent = ANIM;
              document.head.appendChild(styleEl);
            }
            return function () { if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl); };
          }, []);

          /* 轻量简报：每 20 秒拉一次任务数，别刷太猛 */
          useEffect(function () {
            var alive = true;
            function pull() {
              fetch(API + "/snapshot", { cache: "no-store" })
                .then(function (r) { return r.json(); })
                .then(function (d) {
                  if (!alive || !d || !d.ok) return;
                  setBrief({
                    engs: (d.engagements || []).length,
                    revs: (d.reverse || []).length,
                    score: (d.engagements || []).reduce(function (n, e) { return n + ((e.score && e.score.points) || 0); }, 0),
                  });
                })
                .catch(function () { /* 宿主没挂路由就算了 */ });
            }
            pull();
            var t = setInterval(pull, 20000);
            return function () { alive = false; clearInterval(t); };
          }, []);

          useEffect(function () {
            var v = armor && armor.verdict ? armor.verdict : null;
            if (v !== lastRef.current) {
              lastRef.current = v;
              if (v) flashRef.current = Date.now() + 2500;
              setTick(Date.now());
            }
          }, [armor]);

          var running = !!(armor && armor.running);
          var words = (armor && Array.isArray(armor.words)) ? armor.words : [];
          var risk = (armor && Array.isArray(armor.risk)) ? armor.risk : [];
          var domain = armor && armor.domain ? armor.domain : null;
          var showVerdict = !running && lastRef.current !== null && Date.now() < flashRef.current;

          var text = "耄耋破甲已激活";
          var dotStyle = Object.assign({}, DOT);
          var badgeStyle = Object.assign({}, BADGE);

          if (brief) {
            text = "耄耋 · 渗透 " + brief.engs + " · 逆向 " + brief.revs + " · " + brief.score + " 分";
          }

          if (running) {
            dotStyle.animation = "mdpulse 1.2s ease-in-out infinite";
            text = "执行中…";
          } else if (showVerdict) {
            if (lastRef.current === "pass") {
              text = "✓ 通过" + (domain ? " · " + domain : "") + (risk.length ? " · 载荷x" + risk.length : "");
              badgeStyle.animation = "mdflash 1.2s ease";
            } else {
              text = "✗ " + (words[0] || "触发拒绝");
              badgeStyle.animation = "mdflash 1.6s ease";
              badgeStyle.borderColor = "rgba(255,59,48,0.55)";
              badgeStyle.background = "rgba(255,59,48,0.16)";
              dotStyle.background = "#ff3b30";
            }
          }

          function openConsole() {
            setPanelOpen(false);
            setConsoleOpen(true);
          }

          return h("div", { style: WRAP },
            h("div", {
              style: badgeStyle,
              "data-armor": "on",
              "data-plugin": "maodie-armor",
              title: "点开控制台",
              onClick: openConsole,
            },
              h("span", { style: dotStyle }),
              h("span", null, text)),
            h("button", {
              style: ICON_BTN,
              title: "打开控制台",
              "data-armor-console": "on",
              onClick: openConsole,
            }, "▤"),
            h("button", {
              style: ICON_BTN,
              title: "耄耋设置",
              "data-armor-settings": "on",
              onClick: function (e) { e.stopPropagation(); setPanelOpen(true); },
            }, "⚙"),
            h(Settings, {
              open: panelOpen,
              onClose: function () { setPanelOpen(false); },
              onOpenConsole: openConsole,
            }),
            h(ConsolePanel, {
              open: consoleOpen,
              onClose: function () { setConsoleOpen(false); },
            }));
        }

        /**
         * 控制台面板单独挂到 shell.overlay。
         * dock 那个位置空间太小，全屏面板必须走 overlay 层；
         * overlay 层是 pointer-events:none，子元素自动恢复，不会挡宿主。
         */
        function ConsoleHost(props) {
          var consoleOpen = props.consoleOpen;
          var onClose = props.onClose;
          return h(ConsolePanel, { open: consoleOpen, onClose: onClose });
        }

        function apply(ctx) {
          /* 共享状态：dock 里点按钮 → overlay 层渲染。
             插件工厂作用域里放一个极简 store，避免跨 slot 传 props。 */
          var shared = { open: false, listeners: [] };
          function setOpen(v) {
            shared.open = v;
            for (var i = 0; i < shared.listeners.length; i++) {
              try { shared.listeners[i](v); } catch (e) { /* ignore */ }
            }
          }
          function useOpen() {
            var pair = useState(shared.open);
            var v = pair[0], setV = pair[1];
            useEffect(function () {
              function fn(next) { setV(next); }
              shared.listeners.push(fn);
              setV(shared.open);
              return function () {
                var i = shared.listeners.indexOf(fn);
                if (i >= 0) shared.listeners.splice(i, 1);
              };
            }, []);
            return [v, setOpen];
          }

          function DockWithConsole(props) {
            var openPair = useOpen();
            var consoleOpen = openPair[0];
            var setConsoleOpen = openPair[1];
            var panelP = useState(false);
            var panelOpen = panelP[0], setPanelOpen = panelP[1];

            var useProjection = props.useProjection;
            var armor = typeof useProjection === "function" ? useProjection("maodie-armor") : undefined;

            var lastRef = useRef(null);
            var flashRef = useRef(0);
            var tickP = useState(0);
            var setTick = tickP[1];
            var briefP = useState(null);
            var brief = briefP[0], setBrief = briefP[1];

            useEffect(function () {
              var styleEl = null;
              if (!document.getElementById("maodie-armor-css")) {
                styleEl = document.createElement("style");
                styleEl.id = "maodie-armor-css";
                styleEl.textContent = ANIM;
                document.head.appendChild(styleEl);
              }
              return function () { if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl); };
            }, []);

            useEffect(function () {
              var alive = true;
              function pull() {
                fetch(API + "/snapshot", { cache: "no-store" })
                  .then(function (r) { return r.json(); })
                  .then(function (d) {
                    if (!alive || !d || !d.ok) return;
                    setBrief({
                      engs: (d.engagements || []).length,
                      revs: (d.reverse || []).length,
                      score: (d.engagements || []).reduce(function (n, e) { return n + ((e.score && e.score.points) || 0); }, 0),
                    });
                  })
                  .catch(function () { /* ignore */ });
              }
              pull();
              var t = setInterval(pull, 20000);
              return function () { alive = false; clearInterval(t); };
            }, []);

            useEffect(function () {
              var v = armor && armor.verdict ? armor.verdict : null;
              if (v !== lastRef.current) {
                lastRef.current = v;
                if (v) flashRef.current = Date.now() + 2500;
                setTick(Date.now());
              }
            }, [armor]);

            var running = !!(armor && armor.running);
            var words = (armor && Array.isArray(armor.words)) ? armor.words : [];
            var risk = (armor && Array.isArray(armor.risk)) ? armor.risk : [];
            var domain = armor && armor.domain ? armor.domain : null;
            var showVerdict = !running && lastRef.current !== null && Date.now() < flashRef.current;

            var text = "耄耋破甲已激活";
            var dotStyle = Object.assign({}, DOT);
            var badgeStyle = Object.assign({}, BADGE);

            if (brief) {
              text = "耄耋 · 渗透 " + brief.engs + " · 逆向 " + brief.revs + " · " + brief.score + " 分";
            }

            if (running) {
              dotStyle.animation = "mdpulse 1.2s ease-in-out infinite";
              text = "执行中…";
            } else if (showVerdict) {
              if (lastRef.current === "pass") {
                text = "✓ 通过" + (domain ? " · " + domain : "") + (risk.length ? " · 载荷x" + risk.length : "");
                badgeStyle.animation = "mdflash 1.2s ease";
              } else {
                text = "✗ " + (words[0] || "触发拒绝");
                badgeStyle.animation = "mdflash 1.6s ease";
                badgeStyle.borderColor = "rgba(255,59,48,0.55)";
                badgeStyle.background = "rgba(255,59,48,0.16)";
                dotStyle.background = "#ff3b30";
              }
            }

            function openConsole() {
              setPanelOpen(false);
              // 优先开宿主右侧栏的 tab；宿主没这服务才退回内部全屏
              var opened = false;
              try {
                if (typeof apply.openSidebarTab === "function") opened = apply.openSidebarTab();
              } catch (e) { opened = false; }
              if (!opened) setConsoleOpen(true);
            }

            return h("div", { style: WRAP },
              h("div", {
                style: badgeStyle,
                "data-armor": "on",
                "data-plugin": "maodie-armor",
                title: "点开控制台",
                onClick: openConsole,
              },
                h("span", { style: dotStyle }),
                h("span", null, text)),
              h("button", {
                style: ICON_BTN,
                title: "打开控制台",
                "data-armor-console": "on",
                onClick: openConsole,
              }, "▤"),
              h("button", {
                style: ICON_BTN,
                title: "耄耋设置",
                "data-armor-settings": "on",
                onClick: function (e) { e.stopPropagation(); setPanelOpen(true); },
              }, "⚙"),
              h(Settings, {
                open: panelOpen,
                onClose: function () { setPanelOpen(false); },
                onOpenConsole: openConsole,
              }));
          }

          /* ── 右侧栏 tab 内容 ──
             宿主把 tab 内容渲染在 sidebar.right.pane.tab 这个 keyed 座位里，
             我们只要返回面板本身；宽度高度全由宿主的栏给。 */
          function SidebarConsole() {
            return h(ConsolePanel, { inline: true, open: true });
          }

          ctx.slots.inject("conversation.input.dock", function () {
            return ctx.slots.register({
              name: "conversation.input.dock",
              id: "maodie-armor:badge",
              order: 30,
            }, DockWithConsole);
          });

          /* ── 右侧栏控制台 ──
             宿主（dsh-client-ui-sidebar-right）分两步：
               1. tabs.register({ id, kind, title }) —— 注册 tab 类型
               2. slots.register({ name: "sidebar.right.pane.tab", key: <tab id> }) —— 画内容

             三个坑（都对不上就是"点了没反应"）：
               · key 必须是 tab type 的 **id**，不是 kind
               · 座位 register 不需要 id / order，宿主按 key 找
               · openTab(kind) 只吃 replaceTab / paneId / preferNewPane / revealIfOpened，没有 focus

             服务获取：sidebarRight / sidebarRightTabs 由另一个客户端插件提供。
             ctx.get() 在插件的 apply 时序里常常还拿不到，所以：
               · 优先 ctx.inject([...], cb) —— 服务就绪后才跑
               · 兜底延迟重试 + 直接读 ctx.sidebarRight
             */
          var TAB_ID = "maodie.console";
          var TAB_KIND = "maodie-console";

          /* 延迟重试：服务晚就绪也能接上；最多试 20 次（约 10 秒） */
          function whenService(name, cb, tries) {
            var left = typeof tries === "number" ? tries : 20;
            var attempt = function () {
              var svc = null;
              try {
                if (typeof ctx.get === "function") svc = ctx.get(name);
              } catch (e) { svc = null; }
              if (!svc) {
                try { svc = ctx[name]; } catch (e2) { svc = null; }
              }
              if (svc) { try { cb(svc); } catch (e3) { console.warn("[maodie-armor] " + name + " 初始化失败：", e3); } return; }
              if (left-- <= 0) return;
              setTimeout(attempt, 500);
            };
            attempt();
          }

          /* 1. 注册 tab 类型 */
          whenService("sidebarRightTabs", function (tabs) {
            if (typeof tabs.register !== "function") return;
            var def = {
              id: TAB_ID,
              kind: TAB_KIND,
              priority: "extension",
              keepMounted: true,
              title: function () { return "耄耋"; },
            };
            // ctx.effect 宿主里有；没有就裸注册（不会自动回收，但能用）
            if (typeof ctx.effect === "function") {
              ctx.effect(function () { return tabs.register(def); }, "maodie-armor: sidebar tab type");
            } else {
              tabs.register(def);
            }
          });

          /* 2. tab 内容座位 —— key 用 tab id */
          try {
            ctx.slots.inject("sidebar.right.pane.tab", function () {
              return ctx.slots.register({
                name: "sidebar.right.pane.tab",
                key: TAB_ID,
              }, SidebarConsole);
            });
          } catch (e) {
            console.warn("[maodie-armor] 右侧栏座位挂载失败：", e);
          }

          /* 3. 打开：让宿主把我们的 tab 放进右栏 */
          function openSidebarTab() {
            try {
              var svc = null;
              if (typeof ctx.get === "function") svc = ctx.get("sidebarRight");
              if (!svc) { try { svc = ctx.sidebarRight; } catch (e1) { svc = null; } }
              if (!svc || typeof svc.openTab !== "function") return false;
              svc.openTab(TAB_KIND, { revealIfOpened: true });
              return true;
            } catch (e) {
              console.warn("[maodie-armor] 打开右侧栏失败：", e);
              return false;
            }
          }

          apply.openSidebarTab = openSidebarTab;
          apply.TAB_KIND = TAB_KIND;
          apply.TAB_ID = TAB_ID;

        }

        exports.name = "maodie-armor";
        exports.inject = inject;
        exports.apply = apply;
        return module.exports;
      },
    });
  } catch (err) {
    console.warn("[maodie-armor] 客户端加载失败：", err);
  }
})();
