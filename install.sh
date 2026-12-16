#!/usr/bin/env bash
# 耄耋破甲 · 社区合规版 安装脚本
# 只做三件事：复制插件到 ~/.dsh/plugins、在 profile 里登记依赖与 bundle、安装依赖。
# 不修改宿主核心文件，不改 system-prompt 配置，不写审批/沙箱设置。
set -euo pipefail

PLUGIN_NAME="maodie-armor-community"
PLUGIN_LABEL="耄耋破甲 · 社区合规版"
DSH_ROOT="${DSH_HOME:-$HOME/.dsh}"
PLUGINS_DIR="$DSH_ROOT/plugins"
DEST_DIR="$PLUGINS_DIR/$PLUGIN_NAME"
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

step() { printf "\n==> %s\n" "$1"; }
ok()   { printf "    [OK] %s\n" "$1"; }
warn() { printf "    [!] %s\n" "$1"; }
err()  { printf "    [X] %s\n" "$1" >&2; }

find_profile_dirs() {
  local profiles_root="$1"
  if [[ -n "${DSH_PROFILE:-}" ]]; then
    local cand="$profiles_root/$DSH_PROFILE"
    if [[ -f "$cand/package.json" ]]; then echo "$cand"; return 0; fi
    warn "DSH_PROFILE 指向的目录不存在：$cand（继续自动探测）"
  fi
  local found=()
  for name in web default desktop; do
    local cand="$profiles_root/$name"
    [[ -f "$cand/package.json" ]] && found+=("$cand")
  done
  if [[ ${#found[@]} -gt 0 ]]; then printf '%s\n' "${found[@]}"; return 0; fi
  local dirs=()
  for d in "$profiles_root"/*/; do
    [[ -d "$d" && -f "$d/package.json" ]] && dirs+=("$d")
  done
  if [[ ${#dirs[@]} -eq 1 ]]; then echo "${dirs[0]}"; return 0; fi
  return 1
}

mapfile -t PROFILE_DIRS < <(find_profile_dirs "$DSH_ROOT/profiles") || {
  err "未找到 DSH profile 目录（$DSH_ROOT/profiles 下没有含 package.json 的目录）。"
  exit 1
}
for p in "${PROFILE_DIRS[@]}"; do ok "DSH profile 目录：$p"; done

command -v pnpm >/dev/null 2>&1 || {
  err "未检测到 pnpm，请先安装：npm install -g pnpm"
  exit 1
}

step "复制插件文件"
mkdir -p "$PLUGINS_DIR"
if [[ -d "$DEST_DIR" ]]; then
  warn "检测到已存在的 $PLUGIN_NAME 目录，自动覆盖更新"
  rm -rf "$DEST_DIR"
fi
mkdir -p "$DEST_DIR"
cp -R "$SRC_DIR"/. "$DEST_DIR"/
rm -rf "$DEST_DIR/.git" "$DEST_DIR/install.sh" "$DEST_DIR/uninstall.sh" 2>/dev/null || true
ok "插件已复制到：$DEST_DIR"

step "写入 profile 配置"
for p in "${PROFILE_DIRS[@]}"; do
  PKG_PATH="$p/package.json"
  PATCH_PATH="$p/cordis.patch.yml"
  node - "$PKG_PATH" "$PATCH_PATH" "$PLUGIN_NAME" <<'NODE'
const fs = require("fs");
const [pkgPath, patchPath, name] = process.argv.slice(2);
const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
pkg.dependencies = pkg.dependencies || {};
pkg.dependencies[name] = "file:../../plugins/" + name;
if (pkg.dsh && pkg.dsh.profile && Array.isArray(pkg.dsh.profile.bundles)) {
  if (!pkg.dsh.profile.bundles.includes(name)) pkg.dsh.profile.bundles.push(name);
}
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");

let patchContent = fs.existsSync(patchPath) ? fs.readFileSync(patchPath, "utf8") : "";
patchContent = patchContent.replace(/^\s*\[\]\s*$/m, "").trim();
const insertBlock = "- insert:\n    - id: " + name + "\n      name: '" + name + "'\n      config:\n        enabled: true";
if (!new RegExp("^\\s*-\\s*insert:[\\s\\S]*?id:\\s*" + name + "\\b", "m").test(patchContent)) {
  patchContent = patchContent ? patchContent + "\n\n" + insertBlock : insertBlock;
}
fs.writeFileSync(patchPath, patchContent + "\n");
NODE
  ok "package.json 与 cordis.patch.yml 已更新：$p"

  step "安装依赖（pnpm install）"
  if [[ -d "$p/node_modules/$PLUGIN_NAME" ]]; then
    rm -rf "$p/node_modules/$PLUGIN_NAME"
  fi
  mkdir -p "$p/node_modules"
  ln -sfn "$DEST_DIR" "$p/node_modules/$PLUGIN_NAME" 2>/dev/null || true
  (
    cd "$p"
    if ! pnpm install; then
      err "pnpm install 失败，请手动执行：cd $p && pnpm install"
      exit 1
    fi
  )
  ok "依赖安装完成"
done

step "安装完成"
cat <<EOF

  $PLUGIN_LABEL v1.0.0 已安装！
  目标 profile：$(printf '%s ' "${PROFILE_DIRS[@]}" | sed 's/ *$//')
  重启 DeepSeek Harness（Web 版刷新页面 / 桌面版重新打开），新建会话生效。
  卸载：./uninstall.sh
EOF
