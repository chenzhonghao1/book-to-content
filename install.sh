#!/usr/bin/env bash
# 安装 book-to-content skill 及其关联 skill 到 Claude Code 的用户级 skills 目录。
#
# 用法：
#   bash install.sh                 # 安装本 skill + 必需的关联 skill
#   bash install.sh --with-optional # 另装可选的 sound-studio、figure-studio 等
#   bash install.sh --dry-run       # 只打印要做什么
#
# 关联 skill 从 GitHub 克隆，固定到下面写明的 commit（这是作者测试过的版本）。
# 想用最新版，把对应的 *_REF 改成 HEAD；升级前建议先读一遍新版的 SKILL.md 和脚本。
# 已存在的同名 skill 不会覆盖，会提示后跳过（加 --force 覆盖）。
set -euo pipefail

SKILLS_DIR="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}"
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CACHE="${XDG_CACHE_HOME:-$HOME/.cache}/book-to-content/src"

GARDEN_REPO=https://github.com/ConardLi/garden-skills.git
GARDEN_REF=bd5d426380cf7cded41104f271a819be55c6068b
BAOYU_REPO=https://github.com/JimLiu/baoyu-skills.git
BAOYU_REF=bf1ff076e25f8da4a339eb1c8cf03361fea5ea4c
HUMANIZER_REPO=https://github.com/op7418/Humanizer-zh.git
HUMANIZER_REF=f4518a8eab97b8bfebc66a89d34320a89bef6930

REQUIRED_GARDEN=(web-video-presentation)
REQUIRED_BAOYU=(baoyu-image-gen baoyu-markdown-to-html baoyu-xhs-images baoyu-cover-image)
OPTIONAL_GARDEN=(sound-studio figure-studio)
OPTIONAL_BAOYU=(baoyu-article-illustrator baoyu-format-markdown)

DRY=0; FORCE=0; OPTIONAL=0
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=1 ;;
    --force) FORCE=1 ;;
    --with-optional) OPTIONAL=1 ;;
    -h|--help) sed -n '2,12p' "$0"; exit 0 ;;
    *) echo "未知参数：$a" >&2; exit 2 ;;
  esac
done

# 执行或打印一条命令。
# 参数：要执行的命令及其参数
run() { if [[ $DRY == 1 ]]; then echo "+ $*"; else "$@"; fi; }

# 把仓库克隆到缓存目录并切到指定 commit。
# 参数：$1 仓库地址；$2 commit；$3 目录名
# 输出：仓库本地路径（stdout）
fetch() {
  local repo="$1" ref="$2" name="$3" dir="$CACHE/$3"
  if [[ ! -d "$dir/.git" ]]; then
    run git clone --quiet --filter=blob:none "$repo" "$dir" >&2
  fi
  run git -C "$dir" fetch --quiet origin >&2 || true
  run git -C "$dir" checkout --quiet "$ref" >&2
  echo "$dir"
}

# 复制一个 skill 目录到 SKILLS_DIR。
# 参数：$1 源目录；$2 skill 名
install_one() {
  local src="$1" name="$2" dst="$SKILLS_DIR/$2"
  if [[ ! -d "$src" ]] && [[ $DRY == 0 ]]; then echo "✗ 源里没有 $name（$src）" >&2; return 1; fi
  if [[ -e "$dst" && $FORCE == 0 ]]; then echo "• 已存在，跳过：$name"; return 0; fi
  run rm -rf "$dst"
  run cp -R "$src" "$dst"
  run rm -rf "$dst/.git" "$dst/tests"   # 来自整仓库复制时（如 Humanizer-zh）去掉版本库和测试
  echo "✓ $name"
}

command -v git >/dev/null || { echo "✗ 需要 git" >&2; exit 1; }
run mkdir -p "$SKILLS_DIR" "$CACHE"

install_one "$SRC_DIR/skill/book-to-content" book-to-content

G=$(fetch "$GARDEN_REPO" "$GARDEN_REF" garden-skills)
B=$(fetch "$BAOYU_REPO" "$BAOYU_REF" baoyu-skills)
H=$(fetch "$HUMANIZER_REPO" "$HUMANIZER_REF" Humanizer-zh)

for s in "${REQUIRED_GARDEN[@]}"; do install_one "$G/skills/$s" "$s"; done
for s in "${REQUIRED_BAOYU[@]}"; do install_one "$B/skills/$s" "$s"; done
install_one "$H" humanizer-zh
if [[ $OPTIONAL == 1 ]]; then
  for s in "${OPTIONAL_GARDEN[@]}"; do install_one "$G/skills/$s" "$s"; done
  for s in "${OPTIONAL_BAOYU[@]}"; do install_one "$B/skills/$s" "$s"; done
fi

echo
echo "检查命令行依赖："
for t in python3 node npm bun ffmpeg pdftotext edge-tts; do
  if command -v "$t" >/dev/null; then printf '  ✓ %s\n' "$t"; else printf '  ✗ %s（见 README“依赖”一节）\n' "$t"; fi
done
echo
echo "完成。重启 Claude Code 后，说“把这本书做成内容”即可触发 book-to-content。"
