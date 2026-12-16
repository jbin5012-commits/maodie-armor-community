# GitHub 发布步骤

## 1. 建仓

在 GitHub 新建空仓库 `maodie-armor-community`（不勾选 README / .gitignore / License）。

## 2. 推送

```bash
cd maodie-armor-community
git init -b main
git add .
git commit -m "feat: maodie-armor-community v1.0.0"
git remote add origin git@github.com:<你的用户名>/maodie-armor-community.git
git push -u origin main
```

## 3. 仓库设置

- **Description**：`面向 DeepSeek Harness 的提示词工程插件（社区合规版）：保留渗透台/逆向台控制台，附安全声明，仅用于授权范围内的正常使用。`
- **Topics**：`deepseek-harness` `dsh` `dsh-plugin` `pentest-console` `reverse-engineering` `prompt-engineering`
- **License**：CC BY-NC-SA 4.0

## 4. 打 Tag + Release

```bash
git tag -a v1.0.0 -m "v1.0.0 社区合规版"
git push origin v1.0.0
```

Release 标题：`v1.0.0 — 耄耋破甲 · 社区合规版`

Release 正文直接用 `RELEASE_NOTES.md` 的内容。

附件上传 `maodie-armor-community-1.0.0.zip`。

## 5. 发布前自检

- [ ] `npm run check` 通过
- [ ] `npm test` 通过（13 项）
- [ ] 仓库内没有 `.zip`、`node_modules`、个人路径
- [ ] README / RELEASE_NOTES 的安全声明保留
- [ ] 无 `maodie_exec` / `maodie_pentest_auto` / 审批放行 / 沙箱放宽代码
