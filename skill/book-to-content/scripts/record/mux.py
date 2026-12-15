#!/usr/bin/env python3
"""把无声录屏和逐步配音合成一个 mp4。

输入：
  --video     record.mjs 录出的 webm
  --meta      record.mjs 写出的 meta.json（gateGone + 每步出现时刻）
  --segments  presentation/audio-segments.json（extract-narrations 产出，顺序与播放顺序一致）
  --audio-dir presentation/public/audio
  --registry  presentation/src/registry/chapters.ts（读章节 id 的顺序）
  --out       输出 mp4 路径

做法：视频从 gateGone 时刻裁掉开头的“Press SPACE”遮罩。meta.json 里的打点是
“章节序号:步骤序号”（都从 0 开始），用 chapters.ts 把章节序号换成 id，再和
audio-segments.json 里的 (chapter id, step 从 1 开始) 一一配对。无口播的步骤
没有音频段，自然跳过。每段音频用 adelay 放到对应时刻，再 amix 成一条音轨。

只依赖 ffmpeg/ffprobe（PATH 中可找到）。出错时以非 0 退出并打印原因。
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path


def fail(msg: str) -> None:
    """打印错误并退出。

    @param msg 给用户看的错误说明
    @raises SystemExit 总是以退出码 1 退出
    """
    print(f"✗ {msg}", file=sys.stderr)
    sys.exit(1)


def chapter_ids(registry: Path) -> list[str]:
    """按注册顺序读出章节 id，规则与 extract-narrations.ts 相同。

    @param registry src/registry/chapters.ts 路径
    @returns 章节 id 列表，下标即章节序号
    @raises SystemExit 文件不存在或没有找到任何 id 时退出
    """
    if not registry.exists():
        fail(f"找不到 {registry}")
    ids = re.findall(r"""id:\s*["']([^"']+)["']""", registry.read_text(encoding="utf-8"))
    if not ids:
        fail(f"{registry} 里没有找到章节 id")
    return ids


def step_times(meta: dict, ids: list[str]) -> dict[tuple[str, int], float]:
    """把 meta.json 的打点换成 {(章节 id, 步骤号从 1 开始): 秒}。

    @param meta record.mjs 写出的对象，含 marks 字典，键为 "章节序号:步骤序号"
    @param ids 章节 id 列表
    @returns 以 (id, step) 为键的时刻字典
    """
    out: dict[tuple[str, int], float] = {}
    for key, t in meta.get("marks", {}).items():
        try:
            ch, st = (int(x) for x in key.split(":"))
        except ValueError:
            continue
        if 0 <= ch < len(ids):
            out[(ids[ch], st + 1)] = float(t)
    return out


def main() -> None:
    """解析参数，校验输入，调用 ffmpeg 合成。

    @raises SystemExit 输入缺失、步数和音频段数对不上、ffmpeg 失败时退出
    """
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--video", required=True)
    ap.add_argument("--meta", required=True)
    ap.add_argument("--segments", required=True)
    ap.add_argument("--audio-dir", required=True)
    ap.add_argument("--registry", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--lead", type=float, default=0.15, help="遮罩消失后多裁掉的秒数，避开淡出残影")
    args = ap.parse_args()

    if not shutil.which("ffmpeg"):
        fail("找不到 ffmpeg，请先安装（见 README 的依赖一节）")

    meta = json.loads(Path(args.meta).read_text(encoding="utf-8"))
    segments = json.loads(Path(args.segments).read_text(encoding="utf-8"))
    gate = meta.get("gateGone")
    if gate is None:
        fail("meta.json 里没有 gateGone，录制时可能没有按下 Space")
    times = step_times(meta, chapter_ids(Path(args.registry)))
    missing = [f"{s['chapter']}/{s['step']}" for s in segments if (s["chapter"], s["step"]) not in times]
    if missing:
        fail(f"这些音频段没有录到对应步骤：{', '.join(missing[:5])}……录制可能提前结束")

    start = float(gate) + args.lead
    inputs = ["-ss", f"{start:.3f}", "-i", args.video]
    filters, labels = [], []
    for i, seg in enumerate(segments):
        mp3 = Path(args.audio_dir) / seg["audio"]
        if not mp3.exists():
            fail(f"缺少音频 {mp3}，先运行 npm run synthesize-audio")
        inputs += ["-i", str(mp3)]
        delay_ms = max(0, round((times[(seg["chapter"], seg["step"])] - start) * 1000))
        filters.append(f"[{i + 1}:a]adelay={delay_ms}|{delay_ms}[a{i}]")
        labels.append(f"[a{i}]")
    filters.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0[aout]")

    cmd = [
        "ffmpeg", "-y", "-loglevel", "error", *inputs,
        "-filter_complex", ";".join(filters),
        "-map", "0:v", "-map", "[aout]",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium",
        "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-shortest", args.out,
    ]
    res = subprocess.run(cmd)
    if res.returncode != 0:
        fail("ffmpeg 合成失败，见上方输出")
    print(f"✓ {args.out}（{len(segments)} 段配音）")


if __name__ == "__main__":
    main()
