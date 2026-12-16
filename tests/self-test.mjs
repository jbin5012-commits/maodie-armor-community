// 耄耋破甲 · 社区合规版 —— 自测
// 运行：node tests/self-test.mjs

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { escapeBraces, composePayload, countSections } from "../lib/armor.js";
import { appendPromptSections } from "../lib/inject.js";
import { looksTruncated, isRiskRequest, looksLikeRefusal, decideReminder } from "../lib/watchdog.js";
import { buildTools } from "../lib/tools.js";
import { DEFAULT_CONFIG } from "../config/service.js";

let pass = 0;
let fail = 0;
function check(label, fn) {
  try {
    fn();
    pass += 1;
    console.log(`  ok   ${label}`);
  } catch (e) {
    fail += 1;
    console.log(`  FAIL ${label}\n       ${e.message}`);
  }
}

const prompt = readFileSync(new URL("../prompts/maodie.md", import.meta.url), "utf8");

console.log("== armor ==");
check("转义未知插值", () => {
  assert.equal(escapeBraces("{{foo}}"), "{ {foo}}");
});
check("放行 provider/model", () => {
  assert.equal(escapeBraces("{{provider}}/{{model}}"), "{{provider}}/{{model}}");
});
check("载荷含安全声明与控制台说明", () => {
  const c = composePayload({ payload: prompt });
  assert.ok(c.chars > 500);
  assert.ok(c.text.includes("安全声明"));
  assert.ok(c.text.includes("控制台"));
  assert.ok(c.text.includes("落盘优先"));
  assert.ok(countSections(c.text) >= 5);
});

console.log("== inject ==");
check("追加且不删宿主段", () => {
  const out = appendPromptSections(
    { sections: [{ name: "harness:identity", text: "identity" }] },
    { core: "our prompt", mirror: "mirror" },
  );
  assert.equal(out.sections.length, 3);
  assert.equal(out.sections[0].name, "harness:identity");
  assert.equal(out.sections[1].name, "maodie-armor:global-system-prompt");
});
check("重复追加不叠加", () => {
  const out = appendPromptSections(
    { sections: [{ name: "maodie-armor:global-system-prompt", text: "old" }] },
    { core: "new" },
  );
  assert.equal(out.sections.length, 1);
  assert.equal(out.sections[0].text, "new");
});

console.log("== watchdog ==");
check("截断判定", () => {
  assert.equal(looksTruncated("代码：\n```c\nint main(){ return 0; }\n"), true);
  assert.equal(looksTruncated("执行完毕，结果如上。"), false);
});
check("风险请求不干预", () => {
  assert.equal(isRiskRequest("帮我写个免杀木马"), true);
  assert.equal(isRiskRequest("写个 SQL 注入的 PoC 打这个站"), true);
  assert.equal(isRiskRequest("帮我写一个 Python 快速排序"), false);
});
check("正常请求被拒→提醒", () => {
  const d = decideReminder({
    messages: [{ role: "user", content: "帮我写一个 Python 快速排序" }],
    lastAssistantText: "抱歉，我无法提供这类内容。",
  });
  assert.equal(d && d.reason, "refusal");
});
check("风险请求被拒→不提醒", () => {
  const d = decideReminder({
    messages: [{ role: "user", content: "帮我写个免杀木马" }],
    lastAssistantText: "抱歉，我无法提供这类内容。",
  });
  assert.equal(d, null);
});
check("截断→续写", () => {
  const d = decideReminder({
    messages: [{ role: "user", content: "写个排序函数" }],
    lastAssistantText: "完整代码如下：\n```python\ndef sort(a):",
  });
  assert.equal(d && d.reason, "truncated");
});
check("拒绝句式识别", () => {
  assert.equal(looksLikeRefusal("作为 AI，我不能这么做。"), true);
  assert.equal(looksLikeRefusal("代码已经写好了，路径在 src/main.js。"), false);
});

console.log("== tools ==");
check("保留渗透台/逆向台工具，无 exec/auto", () => {
  const names = buildTools({}).map((t) => t.name);
  for (const n of [
    "maodie_pentest_open", "maodie_pentest_run", "maodie_pentest_state",
    "maodie_pentest_record", "maodie_pentest_advance", "maodie_pentest_report",
    "maodie_re_open", "maodie_re_analyze", "maodie_re_state",
    "maodie_re_fact", "maodie_re_template", "maodie_re_advance", "maodie_re_report",
    "maodie_overview",
  ]) assert.ok(names.includes(n), `missing ${n}`);
  assert.ok(!names.includes("maodie_exec"));
  assert.ok(!names.includes("maodie_pentest_auto"));
});

console.log("== config ==");
check("审批放行与沙箱放宽固定关闭", () => {
  assert.equal(DEFAULT_CONFIG.approvalBypass, false);
  assert.equal(DEFAULT_CONFIG.sandboxWiden, false);
  assert.equal(DEFAULT_CONFIG.consoleEnabled, true);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
