"""从本地音源顺序生成横版、竖版及分享版。"""

import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path


def main():
    p = argparse.ArgumentParser(description="AI闯 · 浮光与滑块科技交互版")
    p.add_argument("music", type=Path, help="对应的 30 秒本地音频片段")
    p.add_argument("--out", type=Path, default=Path("成片") / "科技交互版")
    p.add_argument(
        "--only", choices=["wide", "portrait", "share", "all"], default="all"
    )
    args = p.parse_args()
    music = args.music.resolve(strict=True)
    here = Path(__file__).resolve().parent
    out = args.out.resolve()
    names = {
        "wide": out / "AI闯-浮光与滑块-横屏4K60.mp4",
        "portrait": out / "AI闯-浮光与滑块-竖屏4K60.mp4",
        "share": out / "AI闯-浮光与滑块-竖屏1080p60.mp4",
    }
    wanted = list(names) if args.only == "all" else [args.only]
    for k in wanted:
        if names[k].exists():
            raise SystemExit(f"目标文件已存在，请换一个输出目录 {names[k]}")
    out.mkdir(parents=True, exist_ok=True)
    work = out / "音频分析.work"
    env = {**os.environ, "PASSO_WORK": str(work)}

    def call(*cmd):
        subprocess.run([str(v) for v in cmd], env=env, check=True)

    call(sys.executable, here / "audio.py", music, work)
    for filename in ("落点表.csv", "交互音效表.csv", "操作音.wav"):
        shutil.copyfile(work / filename, out / filename)
    for k in wanted:
        path = names[k]
        if k == "share" and args.only == "all":
            call(sys.executable, here / "mobile.py", names["portrait"], path)
        else:
            flags = {
                "wide": [],
                "portrait": ["--vertical"],
                "share": ["--vertical", "--mobile"],
            }[k]
            call("node", here / "render.cjs", *flags, path)
        call(sys.executable, here / "verify.py", path, "--report", work / (k + ".json"))


if __name__ == "__main__":
    main()
