---
name: passive-recon
description: 被动信息收集：不接触目标主机，仅使用公开数据源
whenToUse: 需要在不暴露自身的情况下收集目标资产情报时
role: recon
enabled: true
---

> **融合适配（耄耋 v4.0.0）**：本技能来自 `dsh-purge-plus` 1.6.1 红队技能库。
> 落库 / 查库统一走耄耋工具：`maodie_pentest_open` 建任务、`maodie_pentest_record` 写资产与发现、
> `maodie_pentest_state` 读状态、`maodie_pentest_report` 出报告、`maodie_pentest_auto` 一条龙、
> `maodie_exec` 跑本机命令。文中若出现 `redteam_*` 工具名，按此映射；命令、工具链与实战步骤照原样执行。



## 数据源
- 证书透明日志（crt.sh）：`curl -s "https://crt.sh/?q=%25.<domain>&output=json" | jq -r '.[].name_value' | sort -u`
- DNS 记录：`dig +short <domain> A/AAAA/MX/TXT/NS`
- whois：注册人、网段、ASN
- 搜索引擎与代码托管平台：泄露的子域、密钥、内部地址
- 公开端口测绘数据（Shodan/Censys/FOFA 等，需授权 API）

## 落库要求
每条发现调用 redteam_asset_upsert，provenance 固定为 `passive`，tool 记录具体数据源。


