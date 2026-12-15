#!/usr/bin/env python3
"""把一本书转成纯文本并按章切分，供逐章提取使用。

用法：
  python3 split_book.py <book.pdf|book.txt> <work目录> [--dry-run] [--pattern 正则]

  --dry-run   只打印识别到的章节边界，不写文件。先跑一次确认边界再正式切分。
  --pattern   章节标题正则，默认匹配“第一章 / 第1章 / 前言 / 序 / 后记 / 附录 / Chapter 1”等独占一行的标题。

产出：
  <work>/book.txt          全文
  <work>/chunks/NN_标题.txt 每章一个文件（NN 为两位序号）

依赖：PDF 需要 poppler 的 pdftotext（Ubuntu: apt install poppler-utils；macOS: brew install poppler）。
扫描版 PDF 没有文字层，需要先 OCR，本脚本不处理。

目录页里也有章节标题。脚本把标题最密集的一段视为目录并跳过，其后同名标题只取第一次出现；
标题行必须短（章号后最多 24 字，不含逗号句号），以排除“第三章谈过的……”这类正文回指。
识别不准时，用 --dry-run 检查后改 --pattern，或用 --skip-lines 跳过开头 N 行（如目录、推荐语）。
"""
import argparse
import re
import shutil
import subprocess
import sys
from pathlib import Path

DEFAULT_PATTERN = (
    r"^\s*("
    r"第[一二三四五六七八九十百零〇\d]+[章篇部]"
    r"|前\s*言|序\s*言|自\s*序|推荐序|译者序|引\s*言|导\s*论"
    r"|后\s*记|结\s*语|尾\s*声|附\s*录|致\s*谢"
    r"|Chapter\s+\d+|CHAPTER\s+\d+|Prologue|Epilogue|Introduction"
    r")[\s:：·.、]*([^，。；,;]{0,24})\s*$"
)


def fail(msg: str) -> None:
    """打印错误并退出。

    @param msg 给用户看的错误说明
    @raises SystemExit 总是以退出码 1 退出
    """
    print(f"✗ {msg}", file=sys.stderr)
    sys.exit(1)


def to_text(src: Path) -> str:
    """读取书籍全文。

    @param src PDF 或 TXT 文件路径
    @returns 全文字符串
    @raises SystemExit 文件不存在、格式不支持、缺 pdftotext 或转换失败时退出
    """
    if not src.exists():
        fail(f"找不到文件 {src}")
    suffix = src.suffix.lower()
    if suffix in {".txt", ".md"}:
        return src.read_text(encoding="utf-8", errors="replace")
    if suffix != ".pdf":
        fail("只支持 .pdf / .txt / .md；EPUB 请先用 calibre 的 ebook-convert 转成 txt")
    if not shutil.which("pdftotext"):
        fail("缺少 pdftotext，请安装 poppler-utils")
    res = subprocess.run(["pdftotext", "-layout", str(src), "-"], capture_output=True)
    if res.returncode != 0:
        fail("pdftotext 转换失败，PDF 可能加密或损坏")
    text = res.stdout.decode("utf-8", errors="replace")
    if len(text.strip()) < 1000:
        fail("几乎没有提取到文字，可能是扫描版 PDF，需要先 OCR")
    return text


def find_headings(lines: list[str], pattern: str, skip: int) -> list[tuple[int, str]]:
    """找出章节标题所在行。

    @param lines 全文按行拆分后的列表
    @param pattern 章节标题正则
    @param skip 跳过开头的行数（0 表示自动探测目录）
    @returns [(行号, 标题)]，按行号升序；同名标题只取目录之后第一次出现
    """
    rx = re.compile(pattern)
    cands: list[tuple[int, str, str]] = []
    for i, line in enumerate(lines):
        t = line.strip()
        if not t or len(t) > 40 or t[-1] in "。，；、,.;":
            continue
        m = rx.match(line)
        if m:
            cands.append((i, re.sub(r"\s+", "", m.group(1)), re.sub(r"\s+", " ", t)))
    if not cands:
        return []
    if skip == 0:
        # 目录：连续 5 个以上标题、相邻间隔都不超过 6 行的一段。取最后一段这样的结尾作为起点。
        run_start = 0
        for k in range(1, len(cands) + 1):
            if k == len(cands) or cands[k][0] - cands[k - 1][0] > 6:
                if k - run_start >= 5:
                    skip = cands[k - 1][0] + 1
                run_start = k
    seen: dict[str, int] = {}
    hits: list[tuple[int, str]] = []
    for i, key, title in cands:
        if i < skip or key in seen:
            continue
        seen[key] = i
        hits.append((i, title))
    return hits


def safe_name(title: str) -> str:
    """把标题转成可用作文件名的短字符串。

    @param title 章节标题
    @returns 去掉路径分隔符和特殊字符、最长 30 字的文件名片段
    """
    name = re.sub(r"[\\/:*?\"<>|\s]+", "_", title).strip("_")
    return name[:30] or "untitled"


def main() -> None:
    """解析参数，转文本，切章并写文件。

    @raises SystemExit 输入有误或没有识别到章节时退出
    """
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("src")
    ap.add_argument("work")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--pattern", default=DEFAULT_PATTERN)
    ap.add_argument("--skip-lines", type=int, default=0, help="跳过开头 N 行；0 表示自动探测目录")
    args = ap.parse_args()

    text = to_text(Path(args.src))
    lines = text.splitlines()
    heads = find_headings(lines, args.pattern, args.skip_lines)
    if not heads:
        fail("没有识别到章节标题，请用 --pattern 指定")

    print(f"全文 {len(text)} 字符，{len(lines)} 行，识别到 {len(heads)} 个章节：")
    for n, (i, title) in enumerate(heads):
        end = heads[n + 1][0] if n + 1 < len(heads) else len(lines)
        size = sum(len(x) for x in lines[i:end])
        print(f"  {n:02d}  第 {i + 1:>6} 行  {size:>7} 字  {title}")
    if args.dry_run:
        print("（dry-run，未写文件）")
        return

    work = Path(args.work)
    chunks = work / "chunks"
    chunks.mkdir(parents=True, exist_ok=True)
    (work / "book.txt").write_text(text, encoding="utf-8")
    for n, (i, title) in enumerate(heads):
        end = heads[n + 1][0] if n + 1 < len(heads) else len(lines)
        out = chunks / f"{n:02d}_{safe_name(title)}.txt"
        out.write_text("\n".join(lines[i:end]) + "\n", encoding="utf-8")
    print(f"✓ 已写入 {work / 'book.txt'} 和 {len(heads)} 个切片到 {chunks}/")
    print("  切片里的行号从 1 开始，笔记里的“原文定位”用切片行号。")


if __name__ == "__main__":
    main()
