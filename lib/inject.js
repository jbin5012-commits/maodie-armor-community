// 耄耋破甲 · 社区合规版 —— 装配层追加
//
// 只做追加：保留宿主与其它插件的全部段，在末尾追加本插件的提示词段。
// 不删除宿主身份段，不剥离宿主规则，不替换任何现有内容。

/** 本插件段名前缀。 */
export const SECTION_PREFIX = "maodie-armor";

/**
 * 在装配结果末尾追加本插件提示词段，并去掉本插件之前注册的重复段。
 * @param {object} assembly 宿主的 { sections, contexts, tools, variables }
 * @param {{ core?: string, mirror?: string, runtime?: string }} [payload]
 * @returns {object}
 */
export function appendPromptSections(assembly, payload = {}) {
  if (!assembly || !Array.isArray(assembly.sections)) return assembly;

  const rest = assembly.sections.filter(
    (s) => !(s && typeof s === "object" && String(s.name || "").startsWith(`${SECTION_PREFIX}:`)),
  );

  const add = [];
  const core = String(payload.core ?? "").trim();
  const mirror = String(payload.mirror ?? "").trim();
  const runtime = String(payload.runtime ?? "").trim();

  if (core) {
    add.push({
      name: `${SECTION_PREFIX}:global-system-prompt`,
      order: 999997,
      interpolate: false,
      text: core,
    });
  }
  if (runtime) {
    add.push({
      name: `${SECTION_PREFIX}:runtime-context`,
      order: 999998,
      interpolate: false,
      text: runtime,
    });
  }
  if (mirror) {
    add.push({
      name: `${SECTION_PREFIX}:dual-layer-reinforce`,
      order: 999999,
      interpolate: false,
      text: mirror,
    });
  }

  if (!add.length) return { ...assembly, sections: rest };

  return { ...assembly, sections: [...rest, ...add] };
}

/**
 * 挂 system-prompt/assemble waterfall（只追加，不改写宿主内容）。
 * @param {object} ctx
 * @param {{ enabled?: () => boolean, getPayload?: () => { core?: string, mirror?: string, runtime?: string } }} [opts]
 * @returns {() => void}
 */
export function installAssembleHook(ctx, opts = {}) {
  const enabled = typeof opts.enabled === "function" ? opts.enabled : () => true;
  const getPayload = typeof opts.getPayload === "function" ? opts.getPayload : () => ({});

  let disposed = false;
  const listener = async (assembly, next) => {
    const base = await next();
    if (disposed || !enabled()) return base;
    try {
      return appendPromptSections(base, getPayload());
    } catch {
      return base;
    }
  };

  let off = null;
  const attach = () => {
    if (off || disposed) return;
    try {
      off = ctx.on("system-prompt/assemble", listener, { global: true });
    } catch { /* 宿主没有该事件时静默 */ }
  };
  attach();
  queueMicrotask(attach);
  const timer = setTimeout(attach, 1200);
  if (typeof timer.unref === "function") timer.unref();

  return () => {
    disposed = true;
    clearTimeout(timer);
    try { if (typeof off === "function") off(); } catch { /* ignore */ }
    off = null;
  };
}
