# 小红书图文

产出目录：`epNN/xhs/`

| 步骤 | 做法 | 产出 |
|---|---|---|
| 1. 拆卡片 | 从母稿挑 6–9 个点，一张卡只讲一件事。第 1 张是封面（结论 + 大数字），最后一张是“读者能做的事 + 免责声明” | 卡片清单 |
| 2. 写 prompt | 复制 [templates/xhs-style.md](../templates/xhs-style.md) 为 `prompts/_style.md`，按选题调整配色；每张卡写一个 `prompts/NN-名称.md`，开头带上 `_style.md` 的全部内容，再写这张卡的布局和**准确文字** | `prompts/*.md` |
| 3. 卡片文字去AI味 | 生图之前就定稿，图上的字改起来要重新生成 | — |
| 4. 生成封面 | `bun <baoyu-image-gen>/scripts/main.ts --promptfiles prompts/01-cover.md --image 01-cover.png --ar 3:4 --quality normal` | `01-cover.png` |
| 5. 生成其余卡 | 同上，每张加 `--ref 01-cover.png` 锁定画风 | `02..NN-*.png` |
| 6. 逐张核对文字 | 打开每张图，对照 prompt 和母稿检查错字、数字、多出来的字 | — |
| 7. 写正文 | 标题 ≤20 字（给 2 个备选）、几百字正文、话题标签、图片顺序 | `caption.md` |

## 规则

- **图上的字错了就改 prompt 重新生成**，不要用图像编辑去补字，补出来的字体和画风对不上。
- 卡片上不出现真实基金名、股票代码、品牌 logo。
- `baoyu-xhs-images` 也可以一次出一整套（12 种风格），但它默认偏卡通。想和视频保持同一视觉风格，按上面的方式自己写 prompt 更可控。
- 生图按张计费（或消耗网关额度）。先用 `--quality normal`，满意了再决定要不要出高清。

示例：`examples/ep01-coin-managers/xhs/`（8 张卡 + prompts + caption）。
