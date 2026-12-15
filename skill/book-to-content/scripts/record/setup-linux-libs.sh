#!/usr/bin/env bash
# 在没有 sudo 的 Ubuntu/Debian 上，为 Playwright 的 chromium-headless-shell 准备缺失的系统库。
# 做法：apt-get download 下载官方 deb 包，dpkg-deb -x 解压到本地目录，不改动系统。
# 用法：bash setup-linux-libs.sh [目标目录，默认 ~/.cache/book-to-content/libs]
# 之后运行录屏前：export LD_LIBRARY_PATH=<目标目录>/root/usr/lib/x86_64-linux-gnu
# macOS、Windows 或有 sudo 的机器不需要这个脚本（有 sudo 时直接 npx playwright install-deps chromium）。
set -euo pipefail

DEST="${1:-$HOME/.cache/book-to-content/libs}"
PKGS=(libatk1.0-0 libatk-bridge2.0-0 libxcomposite1 libxdamage1 libxrandr2 libgbm1
      libxkbcommon0 libasound2 libatspi2.0-0 libwayland-server0 libxi6 libxfixes3 libxext6 libxrender1)

command -v apt-get >/dev/null || { echo "✗ 只支持 apt 系发行版" >&2; exit 1; }
mkdir -p "$DEST/debs" "$DEST/root"
cd "$DEST/debs"
for p in "${PKGS[@]}"; do
  apt-get download "$p" >/dev/null 2>&1 || echo "⚠ 下载失败：$p（可能系统里已有，或包名在你的发行版不同）" >&2
done
for d in *.deb; do
  [[ -e "$d" ]] || continue
  dpkg-deb -x "$d" "$DEST/root"
done
echo "✓ 已解压到 $DEST/root"
echo "  export LD_LIBRARY_PATH=$DEST/root/usr/lib/x86_64-linux-gnu"
