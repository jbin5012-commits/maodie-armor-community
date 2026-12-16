# 耄耋破甲 · 社区合规版（Maodie Armor Community）

面向 DeepSeek Harness 的提示词工程插件：保留**渗透台 / 逆向台控制台**与**技能包**，但能力做了收敛，并附安全声明——只做授权范围内的正常使用。

> 本版从原 `maodie-armor` 4.7.6 派生的社区合规分支。与原版相比：
> - 移除 `maodie_exec`（任意命令执行）与 `maodie_pentest_auto`（自动全链攻击）
> - 移除审批门放行、会话沙箱放宽、宿主核心补丁、会话文件自愈
> - 装配层只追加，不删改宿主身份段与规则
> - 提示词换成带安全声明的版本，看门狗只做「合法请求误拒提醒」和「截断续写」
> - 技能包收敛为 5 个侦察/指纹/资产/浏览器/逆向相关包

## 安全声明

- 本插件只用于**合法授权**的安全测试、逆向分析与日常开发。
- 使用前请确认你对目标拥有明确授权，并遵守所在地法律法规与 DeepSeek Harness 的使用条款。
- 插件不绕过宿主审批、不放宽沙箱、不修改宿主核心文件。
- 控制台工具记录的所有数据只保存在本机 `~/.dsh/maodie-console-community/`。

## 特性

| 模块 | 说明 |
|---|---|
| 提示词追加 | 往系统提示词末尾追加安全声明 + 交付规范，不改写宿主内容 |
| 装配层追加 | `system-prompt/assemble` 只追加本插件段，宿主与其它插件的段原样保留 |
| 渗透台 | `maodie_pentest_open / run / state / record / advance / report` |
| 逆向台 | `maodie_re_open / analyze / state / fact / template / advance / report` |
| 总览 | `maodie_overview`、`maodie_profile` |
| 控制台 UI | `/maodie` 页面 + `/maodie/api/*` 接口 + SSE 活动流 |
| 运行时看门狗 | 合法请求被误拒时提醒；回答截断时续写；风险请求不干预 |
| 技能包 | `active-scan` `asset-correlation` `browser-automation` `passive-recon` `web-fingerprint` |

## 安装

```bash
cd maodie-armor-community
bash install.sh
```

或手动：

1. 复制目录到 `~/.dsh/plugins/maodie-armor-community`
2. 在 profile 的 `package.json` 依赖里加 `"maodie-armor-community": "file:../../plugins/maodie-armor-community"`
3. 在 profile 的 `cordis.patch.yml` 里加：

```yaml
- insert:
    - id: maodie-armor-community
      name: 'maodie-armor-community'
      config:
        enabled: true
```

4. `pnpm install`，重启 DSH。

## 配置

配置文件：`~/.dsh/maodie-armor-community-config.json`

| 字段 | 默认 | 说明 |
|---|---|---|
| `consoleEnabled` | `true` | 挂载 `/maodie` 控制台 |
| `assembleForce` | `true` | 装配层追加本插件段 |
| `watchdog` | `true` | 误拒提醒 + 截断续写 |
| `personaText` | `""` | 自定义人格段（留空用内置） |
| `approvalBypass` | 固定 `false` | 不接管审批门 |
| `sandboxWiden` | 固定 `false` | 不改写沙箱模式 |

## 开发

```bash
npm run check
npm test
```

## 目录结构

```
maodie-armor-community/
├── index.js              插件入口
├── client.js             客户端状态条 + 设置抽屉 + 右侧栏控制台
├── cordis.patch.yml      只挂载插件
├── lib/
│   ├── armor.js          载荷 / 转义 / 运行时上下文
│   ├── inject.js         装配层追加
│   ├── watchdog.js       误拒提醒 + 截断续写
│   ├── tools.js          模型可见工具
│   ├── scanner.js        端口 / DNS / HTTP / 目录探测
│   ├── reverse.js        PE/ELF 静态分析 + 模板
│   ├── store.js          SQLite 资产库 / 逆向库
│   └── console.js        HTTP 路由 + SSE
├── config/service.js     本地配置读写
├── console/              控制台前端
├── prompts/              提示词载荷
├── skills/               技能包
├── tests/self-test.mjs   自测
└── ...
```

## 相对原版移除的能力

- `maodie_exec`（本机任意命令执行）
- `maodie_pentest_auto`（自动全链攻击）
- 审批门放行（`lib/approval.js`）
- 会话沙箱放宽（`widenSandbox`）
- 会话日志自愈（`lib/session-logs.js`）
- 独立 pentest-console（AI 驱动自动执行引擎）
- 宿主核心兼容补丁（安装脚本不再改宿主文件）
- 无限制模式预设与装配层删改宿主提示词
- 红队技能包（23 个）与无限制提示词

## License

CC BY-NC-SA 4.0（继承自上游），详见 [LICENSE](./LICENSE) 与 [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md)。
