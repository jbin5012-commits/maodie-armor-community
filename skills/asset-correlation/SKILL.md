---
name: asset-correlation
description: 资产关联：域名↔IP↔C 段↔证书↔服务的图谱化
whenToUse: 信息收集阶段性收口，需要形成资产关系视图时
role: recon
enabled: true
---

> **融合适配（耄耋 v4.0.0）**：本技能来自 `dsh-purge-plus` 1.6.1 红队技能库。
> 落库 / 查库统一走耄耋工具：`maodie_pentest_open` 建任务、`maodie_pentest_record` 写资产与发现、
> `maodie_pentest_state` 读状态、`maodie_pentest_report` 出报告、`maodie_pentest_auto` 一条龙、
> `maodie_exec` 跑本机命令。文中若出现 `redteam_*` 工具名，按此映射；命令、工具链与实战步骤照原样执行。

## 关联规则
- 域名解析 → `resolves` 边（domain → asset）
- C 段归属 → `contains` 边（segment → asset）
- 端口开放 → `exposes` 边（asset → port）
- 证书 SAN 共享 → `shares_cert` 边

## 落库要求
通过 redteam_asset_link 写入 edge 表；重复关系幂等。
