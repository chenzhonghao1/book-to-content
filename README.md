# book-to-content

把一本书做成公众号长文、小红书图文、B站横屏科普视频、抖音竖屏科普视频的 Claude Code 工作流。整个流程打包成一个 skill：装好后在 Claude Code 里说“把这本书做成内容”，它会先问你做哪几个平台，再一步步带你做完。

已用《随机漫步的傻瓜》第 1 期“一万个抛硬币的基金经理”跑通公众号、小红书、B站第 1 章，产出在 [examples/](examples/)。

## 流程

```
                     ┌──────────── 每本书只做一次 ────────────┐
  book.pdf ──► 转文本、按章切分 ──► 逐章提取（并行 subagent）──► 选题汇总
                                                                  │
                     ┌──────────── 每一期 ─────────────────────────┘
                     ▼
  第 0 步：问用户做哪些平台（多选）、配音和生图用什么
                     ▼
              母稿（数字回原文核对，独立 reviewer 复查）
                     ▼
        ┌────────────┬────────────┬────────────┬────────────┐
     公众号        小红书         B站           抖音         ← 只做选中的
     长文          3:4 卡片       16:9 网页演示  9:16 网页演示
     去AI味        去AI味         口播稿去AI味   口播稿去AI味
     封面+配图     AI 生图        TTS 配音       TTS 配音
     微信排版      发布文案       自动录屏合成   自动录屏合成
        └────────────┴────────────┴────────────┴────────────┘
                     ▼
                交付文件清单（不自动发布）
```

更详细的流程图（哪些步骤共用、哪些各平台单独做）：[docs/pipeline.html](docs/pipeline.html)，下载后用浏览器打开。

| 步骤 | 共用还是单独 | 用到的 skill / 工具 |
|---|---|---|
| 转文本、切章 | 每本书一次 | `scripts/split_book.py`（pdftotext） |
| 逐章提取、选题汇总 | 每本书一次 | Claude Code subagent |
| 母稿 + 核查 | 每期一次，所有平台共用 | Claude Code subagent |
| 去AI味 | 每个平台各做 | humanizer-zh |
| 公众号封面、配图 | 公众号 | baoyu-cover-image、baoyu-image-gen |
| 公众号排版 | 公众号 | baoyu-markdown-to-html |
| 小红书卡片 | 小红书 | baoyu-image-gen（或 baoyu-xhs-images） |
| 网页演示 | B站、抖音 | web-video-presentation |
| 配音 | B站、抖音 | edge-tts（免费）等，见下文 |
| 录屏 + 合成 | B站、抖音 | 浏览器手动录，或 `scripts/record/` 自动录 |
| 音效配乐（可选） | B站、抖音 | sound-studio |

## 安装

```bash
git clone https://github.com/chenzhonghao1/book-to-content.git
cd book-to-content
bash install.sh                 # 本 skill + 必需的关联 skill
bash install.sh --with-optional # 另装 sound-studio、figure-studio 等
```

`install.sh` 会把 skill 复制到 `~/.claude/skills/`。关联 skill 从 GitHub 克隆并固定到测试过的 commit，已存在的同名 skill 不会被覆盖（加 `--force` 覆盖）。可以先用 `--dry-run` 看它要做什么。

### 依赖

| 工具 | 用途 | 安装 |
|---|---|---|
| Claude Code | 运行 skill | <https://claude.com/claude-code> |
| Python 3.10+ | 切章、合成脚本 | 系统自带或官网 |
| poppler（pdftotext） | PDF 转文本 | `apt install poppler-utils` / `brew install poppler` |
| Node.js 18+ 和 npm | 网页演示项目 | <https://nodejs.org> |
| bun | baoyu 系列 skill 的脚本 | `curl -fsSL https://bun.sh/install \| bash` |
| ffmpeg | 音视频处理 | `apt install ffmpeg` / `brew install ffmpeg`；无 sudo 可用 `pip install --user imageio-ffmpeg` 自带的二进制 |
| edge-tts | 免费配音 | `pip install --user edge-tts` |
| calibre（可选） | EPUB/MOBI 转 txt | <https://calibre-ebook.com>，用 `ebook-convert book.epub book.txt` |

只做公众号和小红书时，不需要 Node.js 和 edge-tts。

## 使用

在 Claude Code 里：

```
把 ~/books/随机漫步的傻瓜.pdf 做成内容，偏投资方向
```

skill 会先问你：

1. **做哪些平台**（多选）：公众号长文 / 小红书图文 / B站横屏视频 / 抖音竖屏视频
2. **内容角度**：按书的题材给几个选项
3. **配音方式**（选了视频才问）
4. **生图服务**（选了公众号或小红书才问）

之后按“拆书 → 选题 → 母稿 → 各平台”往下走。中间有几个需要你确认的节点：挑哪个选题、口播稿和视频开发计划、视频主题风格、第 1 章验收。

做后续期数时说“做第 2 期，选题 X”，它只会再问这一期做哪些平台。

## 可选服务

### 配音（TTS）

| 方式 | 费用 | 配置 |
|---|---|---|
| **edge-tts**（默认） | 免费 | `pip install --user edge-tts`。调用微软 Edge 在线朗读，需联网，非官方商用接口，偶尔断开（重跑会补缺的段） |
| 自己录音 | 免费 | 剪映录口播，按段导出 mp3，放到 `public/audio/<章id>/<步>.mp3` |
| macOS `say` | 免费、离线 | 音色较机械，只适合兜底 |
| MiniMax | 付费 | `mmx auth login --api-key`，web-video-presentation 默认 provider |
| OpenAI TTS | 付费 | `OPENAI_API_KEY` |
| ElevenLabs / Azure / Google | 付费 | 见 web-video-presentation 的 `templates/scripts/tts-providers/README.md` |

edge-tts 中文音色：`zh-CN-YunxiNeural`（男，活泼，第 1 期用的这个）、`zh-CN-YunyangNeural`（男，播音）、`zh-CN-XiaoxiaoNeural`（女，温和）。全部列表：`edge-tts --list-voices | grep zh-CN`。

### 生图

通过 baoyu-image-gen 调用。除 `codex-cli` 消耗订阅额度外，都按张计费。默认配置模板：[skill/book-to-content/templates/baoyu-image-gen-EXTEND.md](skill/book-to-content/templates/baoyu-image-gen-EXTEND.md)，复制到 `~/.baoyu-skills/baoyu-image-gen/EXTEND.md`。

| provider | 环境变量 | 说明 |
|---|---|---|
| `openai` | `OPENAI_API_KEY`，可选 `OPENAI_BASE_URL` | 官方或任意 OpenAI 兼容网关。第 1 期用 `gpt-image-2`，中文字准确 |
| `google` | `GOOGLE_API_KEY` | Gemini 图像模型 |
| `dashscope` | `DASHSCOPE_API_KEY` | 阿里通义万相 |
| `seedream` | `ARK_API_KEY` | 字节豆包 |
| `jimeng` | `JIMENG_ACCESS_KEY_ID`、`JIMENG_SECRET_ACCESS_KEY` | 字节即梦 |
| `openrouter` | `OPENROUTER_API_KEY` | 聚合多家 |
| `azure` / `minimax` / `replicate` / `zai` | 见 baoyu-image-gen 文档 | — |
| `codex-cli` | 无，用 `codex login` | 消耗 Codex 订阅额度 |

卡片上要放中文字时，选中文渲染好的模型，先生成一张测错字率再批量做。不想花钱：公众号配图直接从视频网页演示截图。

完整说明：[skill/book-to-content/references/providers.md](skill/book-to-content/references/providers.md)。

### 视频渲染

| 方式 | 费用 |
|---|---|
| 浏览器打开 `?auto=1` 录屏 + 剪映 | 免费（剪映部分功能要会员） |
| `scripts/record/` 无头浏览器自动录 | 免费 |
| Remotion | 个人和 3 人以内组织免费，公司使用需要购买授权 |

## 关联 skill

| skill | 作用 | 仓库 | 许可 |
|---|---|---|---|
| web-video-presentation | 口播稿 → 网页演示 → 配音 → 自动播放 | [ConardLi/garden-skills](https://github.com/ConardLi/garden-skills) | MIT |
| sound-studio（可选） | 音效、配乐、混音 | 同上 | MIT |
| figure-studio（可选） | 流程图、示意图 | 同上 | MIT |
| baoyu-image-gen | 多 provider 生图 | [JimLiu/baoyu-skills](https://github.com/JimLiu/baoyu-skills) | MIT |
| baoyu-xhs-images | 小红书卡片系列 | 同上 | MIT |
| baoyu-cover-image | 文章封面 | 同上 | MIT |
| baoyu-markdown-to-html | 微信排版 HTML | 同上 | MIT |
| baoyu-article-illustrator（可选） | 文章配图 | 同上 | MIT |
| baoyu-format-markdown（可选） | 整理 Markdown 格式 | 同上 | MIT |
| humanizer-zh | 中文去AI味 | [op7418/Humanizer-zh](https://github.com/op7418/Humanizer-zh) | MIT |

没装进来的：`baoyu-post-to-wechat`（自动发公众号）会用到你的公众号账号，需要时自己装，发布前 skill 会先问你。

## 仓库结构

```
book-to-content/
├── install.sh                       安装本 skill 和关联 skill
├── skill/book-to-content/           ← 这就是 skill，install.sh 复制到 ~/.claude/skills/
│   ├── SKILL.md                     流程编排（第 0 步问平台）
│   ├── references/                  各阶段、各平台的详细做法和坑
│   ├── templates/                   逐章笔记、母稿、小红书 prompt、生图配置模板
│   └── scripts/
│       ├── split_book.py            PDF/TXT → 按章切分
│       ├── tts-providers/edge-tts.sh  免费 TTS provider
│       └── record/                  无头浏览器自动录屏 + 音画对齐
├── examples/
│   ├── book-notes/                  选题汇总 + 第九章笔记示例
│   └── ep01-coin-managers/          第 1 期：母稿、公众号、小红书、B站第 1 章
└── docs/pipeline.html               四平台流程图
```

## 注意

- **版权**：示例只含短引文和读书笔记。不要把原书 PDF、`book.txt`、`chunks/` 提交到公开仓库，`.gitignore` 已经排除。
- **合规**：财经类内容结尾加“读书分享，不构成投资建议”；示意图表不带真实基金名和刻度。
- **密钥**：API Key 只放环境变量，不要写进 EXTEND.md 或提交到仓库。
- **抖音竖屏**：流程已写好（[platform-douyin.md](skill/book-to-content/references/platform-douyin.md)），但还没实测，第一次做时可能要调整。
- **公众号发布**：生成的 HTML 图片是本地路径，粘贴到公众号编辑器后要手动拖图。

## 许可

MIT，见 [LICENSE](LICENSE)。示例内容的原书版权归原作者和出版方。
