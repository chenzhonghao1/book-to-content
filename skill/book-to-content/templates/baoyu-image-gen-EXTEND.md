---
version: 1
# 复制到 ~/.baoyu-skills/baoyu-image-gen/EXTEND.md 后按需修改。
# 可选 provider：openai | azure | google | openrouter | dashscope | zai | minimax | jimeng | seedream | replicate | codex-cli | agnes
default_provider: openai
# normal 约等于 OpenAI 的 quality=medium；要高清改成 2k
default_quality: normal
default_aspect_ratio: null
default_image_size: null
default_image_api_dialect: openai-native
default_model:
  openai: gpt-image-2
batch:
  max_workers: 3
  provider_limits:
    openai:
      concurrency: 2
      start_interval_ms: 1500
---

# 说明

- 接口地址和密钥不写在这里，运行时用环境变量提供：
  - 官方 OpenAI：`OPENAI_API_KEY=...`
  - OpenAI 兼容网关（自建或中转）：另加 `OPENAI_BASE_URL=https://<你的网关>/v1`
- 其他 provider 的环境变量见本仓库 README 的“生图”一节。
