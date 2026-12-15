# 公众号长文

产出目录：`epNN/wechat/`

| 步骤 | 做法 | 产出 |
|---|---|---|
| 1. 写正文 | 从母稿扩写，2500–5000 字，6–10 个小节。开头一个问题，结尾给读者能做的事，最后写出处和免责声明 | `article.md`（带 frontmatter：title / author / description） |
| 2. 去AI味 | `humanizer-zh` + [03-deai-rules.md](03-deai-rules.md)，改前备份 `.article.pre-humanizer.md` | 改后的 `article.md` |
| 3. 封面 | `baoyu-cover-image`，或写 prompt 直接调 `baoyu-image-gen`，尺寸 `--size 2352x1008`（约 2.35:1）。另可做一张 1:1 分享图 | `imgs/cover.png` |
| 4. 配图 | 优先复用小红书卡片（风格统一，不额外花钱）；或 `baoyu-article-illustrator`；或从视频网页演示截图 | `imgs/*.png` |
| 5. 插图 | 复制一份 `article.publish.md`，在对应段落后插 `![说明](imgs/xxx.png)`，顶部插封面。原稿 `article.md` 不动 | `article.publish.md` |
| 6. 排版 | `bun <baoyu-markdown-to-html>/scripts/main.ts article.publish.md --theme default --color '#C8260D'`（主题 default/grace/simple/modern，颜色和视频主题保持一致） | `article.publish.html` |
| 7. 检查 | 用 420px 宽浏览器截图看标题、表格、图片 | 截图 |

## 发布前提醒用户

- HTML 里的图片是本地路径。复制粘贴到公众号编辑器时图片传不上去：先贴文字，再手动把 `imgs/` 里的图拖进去。
- 想自动发布可以装 `baoyu-post-to-wechat`，但它要用公众号 AppID/AppSecret 或已登录的浏览器，属于对外动作，必须用户明确同意才装、才用。
- 正文末尾保留出处和免责声明。

示例：`examples/ep01-coin-managers/wechat/`。
