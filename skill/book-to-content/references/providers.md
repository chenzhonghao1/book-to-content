# 可选服务：配音、生图、视频渲染

## 配音（TTS）

| 方式 | 费用 | 配置 | 说明 |
|---|---|---|---|
| **edge-tts**（默认） | 免费 | `pip install --user edge-tts`；`PRESENTATION_TTS=edge-tts` | 调微软 Edge 在线朗读，需联网，非官方商用接口，偶尔断开或限流。本仓库自带 provider：`scripts/tts-providers/edge-tts.sh` |
| 自己录音 | 免费 | 剪映录口播，导出 mp3 + SRT | 最有人味。按 `audio-segments.json` 每段一个文件录，命名 `public/audio/<章id>/<步>.mp3` 就能用 `?auto=1` |
| macOS `say` | 免费、离线 | 见 web-video-presentation 的 `tts-providers/README.md` | 中文音色较机械，只适合兜底 |
| MiniMax | 付费 | `mmx auth login --api-key` | web-video-presentation 默认 provider，中文口播质量稳 |
| OpenAI TTS | 付费 | `OPENAI_API_KEY`；`PRESENTATION_TTS=openai` | web-video-presentation 内置 |
| ElevenLabs / Azure / Google | 付费 | 见 `tts-providers/README.md` 现成片段 | — |

edge-tts 常用中文音色：

| 音色 | 特点 | 适合 |
|---|---|---|
| `zh-CN-YunxiNeural` | 男声，偏活泼 | B站科普（第 1 期用的这个） |
| `zh-CN-YunyangNeural` | 男声，新闻播报 | 严肃话题 |
| `zh-CN-XiaoxiaoNeural` | 女声，温和 | 小红书风格、轻松话题 |

列出全部：`edge-tts --list-voices | grep zh-CN`。试听：`edge-tts --voice zh-CN-YunxiNeural --text "试听一下" --write-media t.mp3`。

## 生图

由 `baoyu-image-gen` 统一调用，`--provider` 指定，或在 `~/.baoyu-skills/baoyu-image-gen/EXTEND.md` 设默认值（模板：`templates/baoyu-image-gen-EXTEND.md`）。都按张计费。

| provider | 环境变量 | 说明 |
|---|---|---|
| `openai` | `OPENAI_API_KEY`；可选 `OPENAI_BASE_URL`、`OPENAI_IMAGE_MODEL` | 官方或任意 OpenAI 兼容网关。第 1 期用 `gpt-image-2`，中文字渲染准确 |
| `azure` | `AZURE_OPENAI_API_KEY`、`AZURE_OPENAI_DEPLOYMENT` | — |
| `google` | `GOOGLE_API_KEY` | Gemini 图像模型 |
| `openrouter` | `OPENROUTER_API_KEY` | 聚合多家模型 |
| `dashscope` | `DASHSCOPE_API_KEY` | 阿里通义万相 |
| `jimeng` | `JIMENG_ACCESS_KEY_ID`、`JIMENG_SECRET_ACCESS_KEY` | 字节即梦 |
| `seedream` | `ARK_API_KEY` | 字节豆包 Seedream |
| `minimax` | `MINIMAX_API_KEY` | — |
| `replicate` | `REPLICATE_API_TOKEN` | — |
| `zai` | `ZAI_API_KEY` | 智谱 |
| `codex-cli` | 无（用 `codex login`） | 用 Codex 订阅额度，需要装 `codex` CLI |

用 OpenAI 兼容网关时：

```bash
export OPENAI_BASE_URL=https://<你的网关>/v1
export OPENAI_API_KEY=<你的密钥>        # 不要写进仓库
bun <baoyu-image-gen>/scripts/main.ts --promptfiles p.md --image out.png --ar 3:4 --provider openai
```

选型建议：卡片上要放中文字的，选中文渲染好的模型（gpt-image-2 系、Seedream、通义）。先用一张图测试错字率再批量生成。

不想花钱：配图直接从视频网页演示截图（`?auto` 关掉，手动翻到某一步截图），四个平台风格还能保持一致。

## 视频渲染

| 方式 | 费用 | 说明 |
|---|---|---|
| 录屏 + 剪映（默认） | 免费（剪映部分功能要会员） | 本仓库流程 |
| 无头浏览器录屏（`scripts/record/`） | 免费 | 服务器上全自动出片 |
| Remotion | 个人和 3 人以内组织免费，公司要买授权 | 代码精确出片，学习成本高 |

## 其他可能花钱的地方

- 大模型额度：逐章提取、写稿、审稿都消耗。一本 15 章的书拆书阶段约等于全文读一遍再加汇总。
- 剪映会员：部分字幕识别、导出选项。
