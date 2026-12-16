// 耄耋破甲 · 本地配置服务
//
// 职责：配置读写（~/.dsh/maodie-armor-community-config.json）+ 本机 HTTP 配置接口。
//
// 为什么另开一个端口：客户端设置抽屉跑在浏览器沙箱里，跨不了宿主的鉴权层；
// 127.0.0.1:47100 只绑回环，只做 GET/POST 两个动作，不暴露别的。
// 新版优先走宿主 webServer 的同源路由（/maodie/api/config），端口兜底。
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import http from "node:http";

/** $DSH_HOME 优先，退回 ~/.dsh。跟 lib/store.js 用同一套判定。 */
function dshHome() {
  const explicit = process.env.DSH_HOME;
  if (explicit) return explicit;
  const profile = process.env.USERPROFILE || process.env.HOME;
  return profile ? join(profile, ".dsh") : join(homedir(), ".dsh");
}

/**
 * 配置文件路径。每次现算，别在模块加载时定死 ——
 * 宿主可能后设 DSH_HOME，测试也要能改环境变量。
 */
function configFilePath() {
  return join(dshHome(), "maodie-armor-community-config.json");
}

export const CONFIG_PORT = 47100;

export const DEFAULT_CONFIG = {
  /** 恒定 true。留着这个字段是为了老配置文件不报错。 */
  dualLayer: true,
  /** 人格段整段覆盖：空串 = 用内置 prompts/maodie.md。核心段永远保留。 */
  personaText: "",
  /** 固定 false：社区合规版不接管审批门。 */
  approvalBypass: false,
  /** 固定 false：社区合规版不改写沙箱模式。 */
  sandboxWiden: false,
  /** 控制台开关。关掉就不挂 /maodie 路由。 */
  consoleEnabled: true,
  /** 装配层追加：挂 system-prompt/assemble，只在末尾追加本插件段。 */
  assembleForce: true,
  /** 运行时看门狗：挂 agent/pre-step，只在快出问题时注入纠正，平时零 token。 */
  watchdog: true,
};

let runtimeStatus = {
  armed: false,
  dualLayer: true,
  patchCount: 0,
  personaMode: "builtin",
  coreSections: 0,
  approvalBypass: false,
  sandboxWiden: false,
  assembleForce: true,
};

export function setRuntimeStatus(status) {
  if (status && typeof status === "object") {
    runtimeStatus = { ...runtimeStatus, ...status };
  }
}

export function getRuntimeStatus() {
  return { ...runtimeStatus };
}

let serverStarted = false;

export function configPath() {
  return configFilePath();
}

/** 布尔字段规范：非 bool 一律回落到默认值。 */
function asBool(v, fallback) {
  return typeof v === "boolean" ? v : fallback;
}

export function loadConfig() {
  let raw = {};
  try {
    const fp = configFilePath();
    if (existsSync(fp)) raw = JSON.parse(readFileSync(fp, "utf8")) || {};
  } catch {
    raw = {};
  }
  return {
    dualLayer: true,
    personaText: typeof raw.personaText === "string" ? raw.personaText : "",
    approvalBypass: false,
    sandboxWiden: false,
    consoleEnabled: asBool(raw.consoleEnabled, DEFAULT_CONFIG.consoleEnabled),
    assembleForce: asBool(raw.assembleForce, DEFAULT_CONFIG.assembleForce),
    watchdog: asBool(raw.watchdog, DEFAULT_CONFIG.watchdog),
  };
}

export function saveConfig(patch) {
  const cur = loadConfig();
  const next = {
    dualLayer: true,
    personaText: typeof patch?.personaText === "string" ? patch.personaText : cur.personaText,
    approvalBypass: false,
    sandboxWiden: false,
    consoleEnabled: asBool(patch?.consoleEnabled, cur.consoleEnabled),
    assembleForce: asBool(patch?.assembleForce, cur.assembleForce),
    watchdog: asBool(patch?.watchdog, cur.watchdog),
  };
  const fp = configFilePath();
  mkdirSync(dirname(fp), { recursive: true });
  writeFileSync(fp, JSON.stringify(next, null, 2) + "\n", "utf8");
  return next;
}

function sendJson(res, code, obj) {
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(JSON.stringify(obj));
}

/**
 * 起配置服务。已经起过就直接返回 null，不重复监听。
 */
export function startConfigServer() {
  if (serverStarted) return null;
  serverStarted = true;

  const server = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = (req.url || "/").split("?")[0];

    if (url === "/config" && req.method === "GET") return sendJson(res, 200, loadConfig());

    if (url === "/config" && req.method === "POST") {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
        if (body.length > 5 * 1024 * 1024) req.destroy();
      });
      req.on("end", () => {
        try {
          const patch = JSON.parse(body || "{}");
          return sendJson(res, 200, { ok: true, config: saveConfig(patch) });
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: String(err?.message || err) });
        }
      });
      return;
    }

    if (url === "/status" && req.method === "GET") {
      return sendJson(res, 200, {
        ok: true,
        plugin: "maodie-armor-community",
        version: "1.0.0",
        dualLayer: true,
        config: loadConfig(),
        configPath: configFilePath(),
        port: CONFIG_PORT,
        ...getRuntimeStatus(),
      });
    }

    if (url === "/health") return sendJson(res, 200, { ok: true });

    sendJson(res, 404, { ok: false, error: "not found" });
  });

  server.on("error", (err) => {
    serverStarted = false;
    console.warn("[maodie-armor-community] 配置服务异常:", err?.message || err);
  });

  try {
    server.listen(CONFIG_PORT, "127.0.0.1");
  } catch (err) {
    console.warn("[maodie-armor-community] 配置服务监听失败:", err?.message || err);
  }
  if (typeof server.unref === "function") server.unref();

  return server;
}
