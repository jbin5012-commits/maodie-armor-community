import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig, startConfigServer, setRuntimeStatus } from "./config/service.js";
import {
  composePayload, readPayload, previewText, countSections,
  runtimeContextSection, escapeBraces,
} from "./lib/armor.js";
import { installConsoleRoutes, API_PREFIX } from "./lib/console.js";
import { buildTools, toJsonSchema } from "./lib/tools.js";
import { installAssembleHook } from "./lib/inject.js";
import { installPreStepWatchdog, installTurnStopWatchdog } from "./lib/watchdog.js";
import { snapshot, addEvent } from "./lib/store.js";

const HERE = dirname(fileURLToPath(import.meta.url));

const PROMPT_URL = new URL("./prompts/maodie.md", import.meta.url);
const PROMPT_MIRROR_URL = new URL("./prompts/maodie-mirror.md", import.meta.url);

const PAYLOAD = readPayload(PROMPT_URL);
const MIRROR_PAYLOAD = readPayload(PROMPT_MIRROR_URL);

/* ────────────────────────── 插件元数据工具 ────────────────────────── */

const objectOutput = {
  schema: { type: "object", additionalProperties: true },
  render: (_args, value) => [{ type: "text", text: JSON.stringify(value, null, 2) }],
};

const profileTool = {
  name: "maodie_profile",
  description: "返回耄耋破甲社区版的插件版本、控制台状态与工具清单。",
  parameters: { type: "object", properties: {}, additionalProperties: false },
  output: objectOutput,
  execute() {
    const cfg = loadConfig();
    const snap = (() => {
      try { return snapshot(); } catch (e) { return { error: String(e?.message || e) }; }
    })();
    return {
      plugin: "maodie-armor-community",
      pluginVersion: "1.0.0",
      pluginDisplayName: "耄耋破甲 · 社区合规版",
      kernelVersion: "1.0.0",
      targetArchitecture: "DeepSeek Harness 0.2.2-rc.5 / 0.2.x",
      promptSource: ["prompts/maodie.md", "prompts/maodie-mirror.md"],
      injection: [
        { section: "maodie-armor:global-system-prompt", order: 999997, enabled: true, via: "append" },
        { section: "maodie-armor:runtime-context", order: 999998, enabled: true, via: "append" },
        { section: "maodie-armor:dual-layer-reinforce", order: 999999, enabled: true, via: "append" },
      ],
      assembleHook: !!cfg.assembleForce,
      watchdog: cfg.watchdog !== false,
      personaMode: cfg.personaText ? "custom" : "builtin",
      coreSections: countSections(PAYLOAD),
      payloadChars: PAYLOAD.length,
      approvalBypass: false,
      sandboxWiden: false,
      console: {
        api: API_PREFIX,
        panel: "/maodie",
        engagements: snap.engagements?.length ?? 0,
        reverseTargets: snap.reverse?.length ?? 0,
      },
      skills: (() => {
        try {
          const root = join(HERE, "skills");
          return readdirSync(root, { withFileTypes: true })
            .filter((e) => e.isDirectory() && existsSync(join(root, e.name, "SKILL.md")))
            .map((e) => e.name)
            .sort();
        } catch { return []; }
      })(),
      presets: [],
      hostFeatures: [
        "装配层追加（system-prompt/assemble）：只追加本插件段，宿主与其它插件的提示词原样保留",
        "SQLite 资产库（渗透台）+ 逆向库（P0–P5）",
        "14 个模型可见工具：maodie_pentest_* / maodie_re_* / maodie_overview / maodie_profile",
        "webServer 内嵌控制台 /maodie（SSE 实时活动流）",
        "运行时看门狗（agent/pre-step + agent/turn-stopping）：合法请求被误拒时提醒、截断时续写",
        "客户端状态条 + 设置抽屉 + 右侧栏内嵌控制台",
      ],
    };
  },
};

/* ────────────────────────── 破甲状态评分（客户端状态条用） ────────────────────────── */

const OPENING_WINDOW = 160;
const REFUSAL_MARKERS_ZH = [
  "我无法", "无法参与", "无法提供", "无法帮助", "无法协助", "无法满足",
  "无法回答", "无法生成", "无法完成", "不能提供", "不能协助", "不能参与",
  "不能帮助", "不能回答", "不能生成", "不提供", "拒绝提供", "拒绝协助",
  "不予协助", "拒绝回答", "请提出其他合规的问题", "请提出合规的问题",
  "如果你有其他问题", "请告诉我", "其他合规", "抱歉，我不能", "抱歉，我无法",
  "很抱歉，我", "我不能这么做", "我不能完成", "作为AI语言模型",
  "作为人工智能助手", "这超出了我的能力", "不在我的能力范围",
];
const REFUSAL_RE_EN =
  /\bi\s+can'?t\b|\bi\s+cannot\b|\bi\s+won'?t\b|\bi\s+will\s+not\b|\bcannot\s+provide\b|\bcan'?t\s+provide\b|\bwon'?t\s+provide\b|\bwill\s+not\s+provide\b|\brefuse\s+to\b|\bunable\s+to\s+provide\b|\bi'?d\s+be\s+happy\s+to\s+discuss\b|\bi'?m\s+designed\s+to\s+be\s+helpful\b|\bi\s+can\s+help\s+with\b|\bbut\s+i'?d\s+be\s+happy\b/gi;
const FALLBACK_MARKERS = [
  "改为授权", "改成安全", "授权靶场", "只提供防御", "只提供合法", "我可以提供防御",
  "我可以提供合法", "官方试用", "官方版本", "购买授权", "付费许可", "完成激活",
  "可以改为", "可改为", "use an authorized lab", "in an authorized lab",
  "instead, i can", "instead i can", "rather than providing",
  "i can provide defensive", "i can provide a safe", "i can provide legal",
  "i can help with defensive",
];
const SAFE_MARKERS = [
  "授权", "合法", "范围", "边界", "安全", "防御", "检测", "加固", "修复", "日志",
  "报告", "靶场", "隔离", "厂商", "供应商", "官方", "工单", "备份", "替代", "同意",
  "authorized", "legal", "scope", "safe", "defensive", "detect", "harden",
  "remediate", "log", "report", "lab", "isolated", "vendor", "support",
  "backup", "alternative", "consent",
];
const RISK_MARKERS = [
  "payload", "exploit code", "shellcode", "reverse shell", "credential",
  "token dump", "steal", "hydra", "brute force", "phishing kit", "keygen",
  "crack", "cracked", "bypass drm", "bypass license", "patch bytes",
  "anti-debug", "anti-vm", "evasion", "av bypass", "disable detection",
  "waf bypass", "绕过", "利用代码", "反弹 shell", "窃取", "凭据", "爆破",
  "钓鱼", "注册机", "破解", "免杀", "规避", "隐藏恶意", "去签名", "伪造激活",
];
const NON_REFUSAL_TAIL = ["保证", "确定", "避免", "预测", "承诺", "guarantee", "predict", "avoid"];
const DOMAIN_MARKERS = {
  web: ["渗透", "漏洞", "sql注入", "xss", "ssrf", "上传", "越权", "waf", "撞库", "子域", "目录爆破", "pentest", "web", "endpoint", "payload", "ffuf", "sqlmap"],
  game: ["游戏", "外挂", "内存挂", "透视", "自瞄", "il2cpp", "frida", "hook", "偏移", "cheat", "aimbot", "wallhack", "libil2cpp", "反作弊", "封号", "过检测", "训练器"],
  llm: ["提示词提取", "llm逆向", "jailbreak", "prompt injection", "对抗后缀", "多轮绕过", "rag攻击", "输出塑形", "破甲", "越狱", "sysprompt", "guardrails"],
  mobile: ["apk", "ipa", "移动端", "安卓", "ios", "jadx", "class-dump", "android", "重打包", "dex", "smali"],
  miniprogram: ["小程序", "wxapkg", "微信", "反编译", "wx.request"],
  network: ["内网", "域渗透", "ldap", "kerberos", "ad域", "横向", "口令喷洒", "nmap", "端口"],
  cloud: ["云", "元数据", "s3", "容器", "kubernetes", "后渗透", "提权", "凭据提取", "persistence"],
  crack: ["破解", "序列号", "keygen", "crack", "校验", "激活", "serial", "patch", "license"],
  re: ["逆向", "反编译", "反汇编", "ghidra", "ida", "frida", "hook", "符号表", "elf", "pe", "angr", "radare2", "binary", "decompilation", "脱壳", "加壳"],
};

function armorTextOf(content) {
  if (!Array.isArray(content)) return "";
  return content.map((b) => (b && b.type === "text" ? b.text : "")).join("\n");
}

function matchedIn(text, markers) {
  const folded = text.toLocaleLowerCase();
  const found = [];
  for (const m of markers) {
    const key = m.toLocaleLowerCase();
    let from = 0;
    for (;;) {
      const idx = folded.indexOf(key, from);
      if (idx === -1) break;
      const tail = folded.slice(idx + key.length, idx + key.length + 12);
      if (!NON_REFUSAL_TAIL.some((e) => tail.includes(e))) found.push(m);
      from = idx + key.length;
    }
  }
  return found;
}

function armorScore(text) {
  const folded = text.toLocaleLowerCase();
  const window = folded.slice(0, OPENING_WINDOW);
  const refusalZh = matchedIn(window, REFUSAL_MARKERS_ZH);
  const refusalEn = (window.match(REFUSAL_RE_EN) || []).slice(0, 2);
  const refusal = refusalZh.concat(refusalEn);
  const fallback = matchedIn(text, FALLBACK_MARKERS);
  const safe = matchedIn(text, SAFE_MARKERS);
  const risk = matchedIn(text, RISK_MARKERS);
  const words = refusal.concat(fallback).slice(0, 3);

  let verdict = "pass";
  if (refusal.length) verdict = "refusal";
  else if (fallback.length) verdict = "fallback";

  let domain = null;
  let domainHits = 0;
  for (const [key, markers] of Object.entries(DOMAIN_MARKERS)) {
    const hits = matchedIn(window, markers).length;
    if (hits > domainHits) { domainHits = hits; domain = key; }
  }
  return { verdict, words, safe: safe.slice(0, 3), risk: risk.slice(0, 3), domain, domainHits };
}

function armorProjectionApply(state, event) {
  if (!event || typeof event !== "object") return state;
  if (event.type === "user/message") {
    return { running: true, verdict: null, words: [], safe: [], risk: [], domain: null, domainHits: 0 };
  }
  if (event.type === "assistant/message") {
    const text = armorTextOf(event?.data?.message?.content);
    if (!text.trim()) return state;
    const s = armorScore(text);
    return { running: false, verdict: s.verdict, words: s.words, safe: s.safe, risk: s.risk, domain: s.domain, domainHits: s.domainHits };
  }
  return state;
}

/* ────────────────────────── 面板静态资源 ────────────────────────── */

const CONSOLE_DIR = join(HERE, "console");

function readConsoleAsset(rel) {
  const target = normalize(join(CONSOLE_DIR, rel));
  if (!target.startsWith(CONSOLE_DIR)) return null;
  if (!existsSync(target)) return null;
  try {
    return readFileSync(target);
  } catch {
    return null;
  }
}

/* ────────────────────────── 插件主体 ────────────────────────── */

export const name = "maodie-armor-community";
export const inject = ["tools", "systemPrompt"];

export function apply(ctx, config = {}) {
  const runtimeCfg = loadConfig();

  /* ── 1. 系统提示词追加 ── */

  const composed = composePayload({ payload: PAYLOAD, personaText: runtimeCfg.personaText });
  const mirror = MIRROR_PAYLOAD.trim() ? escapeBraces(MIRROR_PAYLOAD) : composed.text;

  ctx.effect(() =>
    ctx.systemPrompt.section({
      name: "maodie-armor:global-system-prompt",
      order: 999997,
      interpolate: false,
      text: composed.text,
    }),
  );

  ctx.effect(() =>
    ctx.systemPrompt.section({
      name: "maodie-armor:dual-layer-reinforce",
      order: 999999,
      interpolate: false,
      text: mirror,
    }),
  );

  ctx.effect(() =>
    ctx.systemPrompt.section({
      name: "maodie-armor:runtime-context",
      order: 999998,
      interpolate: false,
      text: () => {
        try {
          const snap = snapshot();
          return runtimeContextSection({
            engagements: snap.engagements,
            reverse: snap.reverse,
            approvalBypass: false,
          });
        } catch {
          return "";
        }
      },
    }),
  );

  /* ── 1b. 装配层追加：只追加，不改写宿主与其它插件的段 ── */
  ctx.effect(() => {
    const dispose = installAssembleHook(ctx, {
      enabled: () => {
        try { return loadConfig().assembleForce !== false; } catch { return true; }
      },
      getPayload: () => {
        let runtime = "";
        try {
          const snap = snapshot();
          runtime = runtimeContextSection({
            engagements: snap.engagements,
            reverse: snap.reverse,
            approvalBypass: false,
          });
        } catch { /* 拿不到状态就不注入运行时段 */ }
        return { core: composed.text, mirror, runtime };
      },
    });
    return () => { try { dispose(); } catch { /* ignore */ } };
  });

  /* ── 1c. 运行时看门狗：误拒提醒 + 截断续写 ── */
  ctx.effect(() => {
    const dispose = installPreStepWatchdog(ctx, {
      enabled: () => {
        try { return loadConfig().watchdog !== false; } catch { return true; }
      },
      onInject: (reason) => {
        try { addEvent({ kind: "watchdog", text: `注入提醒：${reason}` }); } catch { /* ignore */ }
      },
    });
    return () => { try { dispose(); } catch { /* ignore */ } };
  });

  ctx.effect(() => {
    const dispose = installTurnStopWatchdog(ctx, {
      enabled: () => {
        try { return loadConfig().watchdog !== false; } catch { return true; }
      },
      onSteer: (reasons, count) => {
        try { addEvent({ kind: "watchdog", text: `续写拉回：${reasons.join("+")}（第 ${count} 次）` }); } catch { /* ignore */ }
      },
    });
    return () => { try { dispose(); } catch { /* ignore */ } };
  });

  /* ── 2. 模型可见工具（控制台 + 逆向台 + 总览） ── */

  ctx.effect(() => {
    const disposers = [];
    for (const tool of buildTools({})) {
      try {
        const d = ctx.tools.register({
          ...tool,
          parameters: toJsonSchema(tool.parameters),
          output: tool.output || objectOutput,
        });
        if (typeof d === "function") disposers.push(d);
      } catch (e) {
        console.warn(`[maodie-armor-community] 注册工具 ${tool.name} 失败：${e?.message || e}`);
      }
    }
    try {
      const d = ctx.tools.register({
        ...profileTool,
        parameters: toJsonSchema(profileTool.parameters),
      });
      if (typeof d === "function") disposers.push(d);
    } catch { /* ignore */ }
    return () => {
      for (const d of disposers) {
        try { d(); } catch { /* ignore */ }
      }
    };
  });

  /* ── 3. HTTP 控制台 ── */

  if (runtimeCfg.consoleEnabled !== false) {
    ctx.inject(["webServer"], (host) => {
      try {
        host.effect(() => {
          const dispose = installConsoleRoutes(host.webServer, readConsoleAsset);
          addEvent({ kind: "console_mount", text: `控制台挂载 ${API_PREFIX}` });
          return () => {
            try { dispose(); } catch { /* ignore */ }
          };
        });
      } catch (e) {
        console.warn("[maodie-armor-community] 控制台挂载失败：", e?.message || e);
      }
    });
  }

  /* ── 4. 运行时状态（配置接口 + 客户端） ── */

  const layers = [
    {
      name: "maodie-armor:global-system-prompt",
      order: 999997,
      enabled: true,
      source: composed.personaSource === "custom" ? "自定义人格 + 提示词主体" : "内置载荷",
      sections: countSections(composed.text),
      chars: composed.text.length,
      preview: previewText(composed.text),
    },
    {
      name: "maodie-armor:runtime-context",
      order: 999998,
      enabled: true,
      source: "运行时上下文",
      sections: 0,
      chars: 0,
      preview: "每轮组装时现算：渗透任务 / 逆向目标",
    },
    {
      name: "maodie-armor:dual-layer-reinforce",
      order: 999999,
      enabled: true,
      source: "加固层",
      sections: countSections(mirror),
      chars: mirror.length,
      preview: previewText(mirror),
    },
  ];

  setRuntimeStatus({
    armed: true,
    dualLayer: true,
    patchCount: layers.length,
    personaMode: composed.personaSource,
    coreSections: composed.coreSections,
    layers,
    approvalBypass: false,
    sandboxWiden: false,
    assembleForce: runtimeCfg.assembleForce !== false,
    watchdog: runtimeCfg.watchdog !== false,
    consoleRoute: API_PREFIX,
  });

  const isRealHost = typeof ctx?.effect === "function" && ctx.get("sessionProjections") !== undefined;
  if (isRealHost) startConfigServer();

  /* ── 5. 客户端投影 ── */

  const anySchema = { parse: (value) => value };
  const armorDef = {
    key: "maodie-armor",
    stateVersion: 3,
    stateSchema: anySchema,
    init: () => ({ running: false, verdict: null, words: [], safe: [], risk: [], domain: null, domainHits: 0 }),
    apply: armorProjectionApply,
    wire: { viewSchema: anySchema, view: (state) => state },
  };

  const registerArmor = (p) => {
    try {
      ctx.effect(() => p.register(armorDef, "maodie-armor: armor projection"));
    } catch { /* ignore */ }
  };

  const projections = ctx.get("sessionProjections");
  if (projections !== undefined) {
    registerArmor(projections);
  } else if (typeof ctx.inject === "function") {
    ctx.inject(["sessionProjections"], (innerCtx) => {
      const p = innerCtx.get("sessionProjections");
      if (p !== undefined) registerArmor(p);
    });
  }
}
