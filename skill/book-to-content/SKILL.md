---
name: book-to-content
description: 把一本书（文字版 PDF / TXT，EPUB 需先转 txt）做成公众号长文、小红书图文卡片、B站横屏科普视频、抖音竖屏科普视频。流程：先问用户做哪几个平台 → 按章切分、并行逐章提取观点 → 跨章汇总选题 → 每期写母稿并核查 → 按所选平台分别产出（去AI味、AI 生图、免费 TTS 配音、网页演示自动录屏）。用户说"把这本书做成视频/公众号/小红书""拆书做内容""读书笔记做成短视频""book to content"时使用。不用于单篇文章润色（用 humanizer-zh）或只做一张图（用 baoyu-image-gen）。
---

# Book to Content

把一本书拆成多期内容，每期按用户选的平台分别产出。本 skill 负责编排；具体的生图、排版、视频、去AI味交给关联 skill（见文末表格）。

## 硬规则

1. **平台由用户选**。每次开工（新书或新一期）都先用 `AskUserQuestion` 问清楚做哪几个平台，只跑选中平台的步骤。不要默认四个全做。
2. **数字和引文必须回原文核对**。母稿里每条事实标注原文位置（章节 + 行号）。改写、去AI味之后再核一遍，防止“313 人”被改成“三百多人”。
3. **版权**：只用短引文（一两句），不大段念原文；不发布原书切片和 PDF。推荐序、译者序里的内容要注明作者，不能算到原书作者头上。
4. **合规**：财经、医疗、法律类内容结尾固定加免责声明（如“读书分享，不构成投资建议”）；示意图表注明“示意”，不出现真实基金、股票代码或编造的机构名。
5. **密钥**：API Key 只从环境变量读，不写进任何文件、日志或提交。
6. **对外动作先确认**：发布到公众号/小红书/B站/抖音账号、部署网页、改共享权限，都要先问用户。
7. **授权提醒**：用到 Remotion 时，提醒用户个人和 3 人以内的组织免费，公司使用需要购买授权。

## 第 0 步：问用户

分两轮 `AskUserQuestion`。同一次调用里的问题会同时显示，没法按第一题的答案决定后面问不问，所以平台选完再追问。

**第 1 轮**

| 问题 | 类型 | 选项 |
|---|---|---|
| 这次做哪些平台？ | 多选 | 公众号长文 / 小红书图文 / B站横屏视频 / 抖音竖屏视频 |
| 内容偏向哪个角度？ | 单选 | 按书的题材给 2–3 个，例如投资理财 / 思维认知 / 职场成长 |

**第 2 轮**（按第 1 轮结果，只问用得上的；都用不上就跳过）

| 问题 | 何时问 | 选项 |
|---|---|---|
| 配音用什么？ | 选了 B站或抖音 | edge-tts 免费（推荐）/ 自己录音 / MiniMax 付费 / OpenAI TTS 付费 |
| 生图用什么？ | 选了公众号或小红书 | 已配置的 OpenAI 兼容接口（推荐）/ Google / 通义 DashScope / 即梦·豆包 |

同一本书的后续期数，只问“这一期做哪些平台”。用户已在消息里说清楚的，不再问。

可选项和费用说明见 [references/providers.md](references/providers.md)。

## 路径约定

下文的 `<skill>` 指本 skill 所在目录，通常是 `~/.claude/skills/book-to-content`。脚本都用这个绝对路径调用，不要假设当前目录。

## 工作目录

```
<work>/                      # 默认 ./<书名拼音或英文短名>/
├── book.txt                 # 全文文本（scripts/split_book.py 产出）
├── chunks/                  # 按章切分的原文，只给 agent 读，不发布
├── notes/                   # 逐章笔记，一章一个 md
├── 选题汇总.md
└── epNN/                    # 每期一个目录
    ├── 母稿.md
    ├── wechat/              # 公众号
    ├── xhs/                 # 小红书
    ├── bilibili/            # B站（含 presentation/ 网页项目）
    └── douyin/              # 抖音
```

## 阶段 A：拆书（每本书只做一次）

详见 [references/01-extract.md](references/01-extract.md)。

1. **转文本**：`python3 <skill>/scripts/split_book.py <book.pdf> <work> --dry-run` 先看章节边界，确认后去掉 `--dry-run` 正式切分。PDF 里的表格常是图片，用 `pdfimages -png` 导出后人工或看图转录到 `notes/99_图表补充.md`。
2. **逐章提取**：按 [templates/chapter-notes.md](templates/chapter-notes.md) 的模板，用 subagent 并行处理，每个 agent 负责 2–4 章，各自写到 `notes/<章>.md`。prompt 里写明第 0 步选定的角度。
3. **跨章汇总**：读全部笔记，合并重复观点，按主题归类，按视频潜力排成 S/A/B 三级，写 `选题汇总.md`（格式见 01-extract.md）。关键数字回 `chunks/` 抽查。
4. 向用户汇报选题清单，让用户挑第一期。

## 阶段 B：每一期

### B1. 母稿（所有平台共用）

按 [templates/母稿.md](templates/母稿.md) 写 `epNN/母稿.md`：一句话论点、核心机制（每条带原文行号）、读者能做的事、边界与平衡、视觉组件需求、合规。母稿是内部材料，不对外发布，也不用去AI味。

写完开一个独立 reviewer subagent 核对母稿里的数字和引文（给它 `chunks/` 路径），按结论修完再往下走。详见 [references/02-master-draft.md](references/02-master-draft.md)。

### B2. 按所选平台产出

只做第 0 步选中的平台。推荐顺序：公众号 → B站 → 抖音 → 小红书（公众号论证最完整，后面的都在它基础上删减或改口语）。

| 平台 | 参考文档 | 关联 skill |
|---|---|---|
| 公众号 | [references/platform-wechat.md](references/platform-wechat.md) | humanizer-zh、baoyu-cover-image、baoyu-image-gen、baoyu-markdown-to-html |
| 小红书 | [references/platform-xhs.md](references/platform-xhs.md) | humanizer-zh、baoyu-xhs-images（或直接 baoyu-image-gen） |
| B站 | [references/platform-bilibili.md](references/platform-bilibili.md) | web-video-presentation、humanizer-zh、（可选）sound-studio |
| 抖音 | [references/platform-douyin.md](references/platform-douyin.md) | web-video-presentation（改 9:16 舞台）、humanizer-zh |

### B3. 去AI味（每个对外文本都要过）

公众号正文、小红书卡片文字和正文、视频口播稿、标题和封面文案，写完都用 `humanizer-zh` 改一遍，再按 [references/03-deai-rules.md](references/03-deai-rules.md) 的规则表和平台口吻检查。视频稿必须在配音前定稿。改完对照母稿复核数字。

### B4. 交付

向用户汇报：每个平台的产出文件路径、核查结论、哪些步骤没做或没验证（例如抖音版未实测、某张图需要重生成）。不要自动发布。

## 关联 skill

| skill | 用途 | 来源 | 必需 |
|---|---|---|---|
| web-video-presentation | 口播稿 → 16:9 网页演示 → 配音 → `?auto=1` 自动播放 | [ConardLi/garden-skills](https://github.com/ConardLi/garden-skills) | B站/抖音 |
| humanizer-zh | 中文去AI味 | [op7418/Humanizer-zh](https://github.com/op7418/Humanizer-zh) | 是 |
| baoyu-image-gen | 生图（多家 provider） | [JimLiu/baoyu-skills](https://github.com/JimLiu/baoyu-skills) | 公众号/小红书 |
| baoyu-xhs-images | 小红书卡片系列 | 同上 | 可选 |
| baoyu-cover-image | 公众号封面 | 同上 | 可选 |
| baoyu-markdown-to-html | Markdown → 微信排版 HTML | 同上 | 公众号 |
| baoyu-article-illustrator | 文章配图 | 同上 | 可选 |
| sound-studio | 音效、配乐、混音 | ConardLi/garden-skills | 可选 |
| figure-studio | 流程图、示意图 | ConardLi/garden-skills | 可选 |

缺少某个 skill 时，告诉用户运行仓库根目录的 `install.sh`，或跳过对应可选步骤并说明。

## 本 skill 自带的脚本

| 脚本 | 用途 |
|---|---|
| `scripts/split_book.py` | PDF/TXT → 全文 + 按章切分，`--dry-run` 先看边界 |
| `scripts/tts-providers/edge-tts.sh` | web-video-presentation 的免费 TTS provider，复制到 `presentation/scripts/tts-providers/` |
| `scripts/record/record.mjs` | 无头浏览器录制 `?auto=1` 自动播放，记录每步时刻 |
| `scripts/record/mux.py` | 无声录屏 + 逐步配音 → 对齐的 mp4 |
| `scripts/record/setup-linux-libs.sh` | Linux 无 sudo 时下载 Chromium 缺的系统库 |
