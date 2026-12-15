#!/usr/bin/env bash
# edge-tts provider —— 免费，无需 API key，调用微软 Edge 在线朗读服务（需联网，非官方商用接口）。
# 复制到 web-video-presentation 项目的 presentation/scripts/tts-providers/ 下使用：
#   PRESENTATION_TTS=edge-tts PRESENTATION_TTS_VOICE=zh-CN-YunxiNeural npm run synthesize-audio
# 常用中文音色：zh-CN-YunxiNeural（男，活泼）、zh-CN-YunyangNeural（男，播音）、zh-CN-XiaoxiaoNeural（女，温和）

# 检查 edge-tts 是否可用。
# 返回：0 可用；1 不可用（会在 stderr 打印原因）
tts_check() {
  command -v edge-tts >/dev/null || { echo "✗ edge-tts not found" >&2; return 1; }
}

# 打印安装说明到 stderr。
tts_install_help() {
  cat <<'HELP' >&2
Install edge-tts (free, uses Microsoft Edge's TTS backend, no API key):
  pip install --user edge-tts
List available voices:
  edge-tts --list-voices | grep zh-CN
HELP
}

# 合成一段音频。
# 参数：$1 文本；$2 输出 mp3 路径；$3 音色（可选，默认 zh-CN-YunxiNeural）
# 返回：edge-tts 的退出码；失败时删除可能残留的 0 字节文件，方便重试
tts_synthesize() {
  local text="$1" out="$2" voice="${3:-zh-CN-YunxiNeural}"
  if ! edge-tts --text "$text" --voice "$voice" --write-media "$out" >/dev/null 2>&1; then
    rm -f "$out"
    return 1
  fi
  [[ -s "$out" ]] || { rm -f "$out"; return 1; }
}
