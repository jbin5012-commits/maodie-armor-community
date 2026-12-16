# Changelog

## 1.0.0 — 2026-12-16

社区合规版首个公开版本（从 maodie-armor 4.7.6 派生）。

### 保留

- 渗透台控制台：`maodie_pentest_open / run / state / record / advance / report`
- 逆向台控制台：`maodie_re_open / analyze / state / fact / template / advance / report`
- 总览与状态：`maodie_overview`、`maodie_profile`
- `/maodie` 控制台页面与 `/maodie/api/*` 接口、SSE 活动流
- 客户端状态条、设置抽屉、右侧栏控制台
- 5 个技能包：`active-scan` `asset-correlation` `browser-automation` `passive-recon` `web-fingerprint`
- 运行时看门狗：合法请求被误拒提醒、回答截断续写

### 移除

- `maodie_exec`（任意命令执行）
- `maodie_pentest_auto`（自动全链攻击）
- 审批门放行、会话沙箱放宽
- 会话日志自愈
- 独立 `pentest-console` 引擎
- 宿主核心兼容补丁
- 无限制模式预设、装配层删改宿主提示词
- 红队技能包（23 个）
- 原版提示词中的攻击性场景与无限制条款

### 修改

- 装配层从「删改宿主身份 + 重排」改为「只追加本插件段」
- 提示词增加安全声明与授权范围说明
- 配置项 `approvalBypass` / `sandboxWiden` 固定为 `false`，配置接口不再接受改写
- 数据目录改为 `~/.dsh/maodie-console-community/`，配置文件改为 `~/.dsh/maodie-armor-community-config.json`
- 安装脚本重写：只复制插件、登记 profile 依赖与 bundle、执行 `pnpm install`，不再修改宿主文件
