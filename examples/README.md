# 示例：《随机漫步的傻瓜》

用本工作流跑出来的真实产出，投资方向。

## book-notes/

- `选题汇总.md`：全书 18 份逐章笔记汇总成的选题清单（S/A/B 三级 + 10 期系列结构）
- `09.md`：第九章的逐章笔记，节选，展示 `templates/chapter-notes.md` 的产出格式。完整笔记和其余章节没有放进仓库

## ep01-coin-managers/：第 1 期“一万个抛硬币的基金经理”

| 路径 | 内容 |
|---|---|
| `母稿.md` | 内部素材底稿，每条带原文行号 |
| `wechat/article.md` | 公众号正文（已去AI味） |
| `wechat/article.publish.md` | 插好图的发布版，用 baoyu-markdown-to-html 转成微信 HTML |
| `wechat/imgs/` | 封面（2.35:1）和正文配图，封面 prompt 在 `cover.prompt.md` |
| `xhs/*.jpg` | 8 张 3:4 小红书卡片（原图 PNG 为 1536×2048，这里压成 jpg） |
| `xhs/prompts/` | 每张卡的生图 prompt，`_style.md` 是共用风格 |
| `xhs/caption.md` | 小红书标题、正文、标签、图片顺序 |
| `bilibili/article.md` `script.md` `outline.md` | web-video-presentation 的原文、口播稿（约 9 分钟）、14 章开发计划 |
| `bilibili/chapter-01-coldopen/` | 第 1 章的章节代码（newsroom 主题），放进 web-video-presentation 项目的 `src/chapters/01-coldopen/` 即可运行 |
| `bilibili/output/ep01-ch1-coldopen.mp4` | 第 1 章成片，41 秒，edge-tts Yunxi 配音 |

只做了 B站第 1 章（用来验证流程），其余 13 章和抖音版没有做。
