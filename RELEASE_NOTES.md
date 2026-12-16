# v1.0.0 — 耄耋破甲 · 社区合规版

面向 DeepSeek Harness 的提示词工程插件：保留渗透台 / 逆向台控制台与技能包，能力收敛，附安全声明，只做授权范围内的正常使用。

## 亮点

- 渗透台：`maodie_pentest_open / run / state / record / advance / report`
- 逆向台：`maodie_re_open / analyze / state / fact / template / advance / report`
- 总览：`maodie_overview`、`maodie_profile`
- `/maodie` 控制台页面 + `/maodie/api/*` 接口 + SSE 活动流
- 客户端状态条、设置抽屉、右侧栏控制台
- 运行时看门狗：合法请求被误拒提醒、回答截断续写
- 5 个技能包：`active-scan` `asset-correlation` `browser-automation` `passive-recon` `web-fingerprint`

## 相对原版移除

- `maodie_exec`（任意命令执行）
- `maodie_pentest_auto`（自动全链攻击）
- 审批门放行、会话沙箱放宽
- 会话日志自愈
- 独立 `pentest-console` 引擎
- 宿主核心兼容补丁
- 无限制模式预设、装配层删改宿主提示词
- 红队技能包（23 个）

## 安装

```bash
cd maodie-armor-community
bash install.sh
```

或手动复制到 `~/.dsh/plugins/maodie-armor-community`，在 profile 里登记依赖与 bundle，`pnpm install` 后重启 DSH。

## 校验

```bash
npm run check
npm test
```

## 安全声明

本插件只用于合法授权的安全测试、逆向分析与日常开发。使用前请确认你对目标拥有明确授权，并遵守所在地法律法规与 DeepSeek Harness 的使用条款。插件不绕过宿主审批、不放宽沙箱、不修改宿主核心文件。

## License

CC BY-NC-SA 4.0（继承自上游）
