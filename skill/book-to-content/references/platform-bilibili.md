# B站横屏科普视频

产出目录：`epNN/bilibili/`。主体流程交给 `web-video-presentation` skill，本文只写和它配合时的做法与坑。

## 流程

| 步骤 | 做法 |
|---|---|
| 1. 准备素材 | 把母稿整理成 `article.md`（web-video-presentation 的“原文”，开发画面时回这里取细节） |
| 2. 调用 skill | 调 `web-video-presentation`，参数写明：原文路径、目标时长（B站 8–12 分钟）、输出目录、配音方式、口播稿要去AI味 |
| 3. 口播稿 + 开发计划 | skill 产出 `script.md` + `outline.md`，自带 reviewer 自检。口播稿再过一遍 `humanizer-zh` |
| 4. Checkpoint | skill 要求停下来让用户确认稿子、outline、主题、素材、开发模式。**这一步不能跳**。财经类推荐 `newsroom`（报社）主题 |
| 5. 第 1 章 | 主线程做完，用户验收 |
| 6. 其余章节 | 按用户选的模式（逐章 / 顺序 / 并行 subagent） |
| 7. 配音 | 见下文“配音” |
| 8. 录屏 + 合成 | 见下文“录屏” |
| 9. 后期（可选） | 剪映加字幕、背景音乐、人物画中画；`sound-studio` 做转场音效 |

## 配音

默认用免费 edge-tts：

```bash
cp ~/.claude/skills/book-to-content/scripts/tts-providers/edge-tts.sh presentation/scripts/tts-providers/
cd presentation
npm run extract-narrations
PRESENTATION_TTS=edge-tts PRESENTATION_TTS_VOICE=zh-CN-YunxiNeural npm run synthesize-audio
```

- edge-tts 偶尔会断开，留下 0 字节文件。本仓库的 provider 失败时会删掉残留文件，重跑 `synthesize-audio` 只补缺的段。
- 合成完检查每段时长：太长说明这一步该拆，太短说明文案太薄。
- 其他配音方式见 [providers.md](providers.md)。

## 录屏

### 方式一：本机浏览器手动录（Mac/Windows）

1. `npm run dev`，浏览器打开 `http://localhost:5173/?auto=1`，全屏。
2. 开录屏，按一次空格，网页会边播配音边自动翻页。
3. 播完停录，裁掉开头的 “Press SPACE” 遮罩。

macOS 自带录屏录不到网页声音，用 OBS 录系统声音；或者录无声画面，用方式二的 `mux.py` 对齐音频。

### 方式二：无头浏览器自动录（服务器 / 想全自动）

在 `epNN/bilibili/`（`presentation/` 的上一级）执行，先在另一个终端 `cd presentation && npm run dev`：

```bash
REC=~/.claude/skills/book-to-content/scripts/record
(cd "$REC" && npm install && npx playwright-core install chromium-headless-shell)   # 首次
# Linux 没有 sudo 时补系统库（首次）：
bash "$REC/setup-linux-libs.sh"
export LD_LIBRARY_PATH=~/.cache/book-to-content/libs/root/usr/lib/x86_64-linux-gnu

CHROME=$(find ~/.cache/ms-playwright -type f -name chrome-headless-shell | head -1)
node "$REC/record.mjs" "$CHROME" "http://127.0.0.1:5173/?auto=1" ./rec presentation/audio-segments.json
mkdir -p output
python3 "$REC/mux.py" --video rec/*.webm --meta rec/meta.json \
  --segments presentation/audio-segments.json --audio-dir presentation/public/audio \
  --registry presentation/src/registry/chapters.ts --out output/epNN.mp4
```

`record.mjs` 读取页面写在 localStorage 里的播放游标来记录每一步出现的时刻，不依赖章节代码；所有音频段播完后自动停止。`mux.py` 从遮罩消失的时刻裁掉开头，按（章节 id, 步骤）把每段配音放到对应时刻，无口播的步骤自动跳过。

Playwright 报找不到 `ffmpeg-1010` 之类的目录时，把已下载的 ffmpeg 目录软链成它要的版本号即可。

## 已知坑

- **文字入场动画不播放**：web-video-presentation 自带的 `MaskReveal` 和 `rule-grow` 基于 CSS transition，首次挂载时不会触发。章节里改用 keyframes 动画，并给每一步的根元素加 `key={step}`，切步时强制重新挂载。示例见 `examples/ep01-coin-managers/bilibili/chapter-01-coldopen/`。
- **3D 翻转文字镜像**：给 `preserve-3d` 的元素设 `opacity` 会把 3D 压平。把透明度动画放到外层元素。
- **不要改共享文件**：skill 只允许改章节目录和 `src/registry/chapters.ts`。改了 `chapters.ts` 或某章步数后，按 skill 说明 bump `useStepper.ts` 的 `STORAGE_KEY`。
- **VS Code 里预览 mp4 没声音**：VS Code 内置播放器不带 AAC 解码，文件本身没问题。要在 VS Code 里看，转一份 VP9/Opus 的 webm：`ffmpeg -i in.mp4 -c:v libvpx-vp9 -crf 34 -b:v 0 -c:a libopus out.webm`。
- **A 股红涨绿跌**：赚钱用红色，别用绿色表示“好”。

示例：`examples/ep01-coin-managers/bilibili/`（口播稿、outline、第 1 章代码、41 秒成片）。
