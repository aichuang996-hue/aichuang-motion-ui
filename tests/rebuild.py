"""Verify both self-contained builds without changing any file in the repository."""

from pathlib import Path
import ast
import csv
import json
import shutil
import subprocess
import sys
import tempfile
import wave

PROJECT = Path(__file__).resolve().parents[1]


def compare(left, right):
    if left.read_text(encoding="utf-8-sig") != right.read_text(encoding="utf-8-sig"):
        raise AssertionError(f"Generated file differs from {left.relative_to(PROJECT)}")


def check_build(tmp, synth):
    src = PROJECT / "synth" if synth else PROJECT
    dst = tmp / ("synth" if synth else "original")
    dst.mkdir()
    for name in ("src", "vendor") if synth else ("src", "vendor", "audio"):
        shutil.copytree(src / name, dst / name)
    # Both gallery builds inline the same source tools.
    tools = dst / "share" if synth else dst / "synth/share"
    shutil.copytree(
        PROJECT / "synth/share", tools, ignore=shutil.ignore_patterns("__pycache__")
    )
    for name in ("build.py", "LICENSE.txt"):
        shutil.copyfile(src / name, dst / name)
    subprocess.run(
        [sys.executable, "-X", "utf8", str(dst / "build.py")], cwd=dst, check=True
    )
    compare(src / "index.html", dst / "index.html")
    if synth:
        shown = sorted(p.relative_to(src) for p in (src / "单件").rglob("*.html"))
        generated = sorted(p.relative_to(dst) for p in (dst / "单件").rglob("*.html"))
        assert len(shown) == 26 and shown == generated
        for item in shown:
            compare(src / item, dst / item)
    else:
        shutil.copyfile(src / "markers.cjs", dst / "markers.cjs")
        subprocess.run(["node", str(dst / "markers.cjs")], cwd=dst, check=True)
        compare(src / "动作落点表.csv", dst / "动作落点表.csv")


def check_sources():
    """Each hosted action must refer to a real portable file in both builds."""
    folder = PROJECT / "synth/单件"
    actual = set(folder.glob("*/*.html"))
    assert len(actual) == 26
    for base in (PROJECT, PROJECT / "synth"):
        main = (base / "src/main.js").read_text(encoding="utf8")
        declaration = next(
            line for line in main.splitlines() if line.startswith("const names=")
        )
        names = ast.literal_eval(declaration.split("=", 1)[1].rstrip(";"))
        sliders = json.loads((base / "src/cues.json").read_text(encoding="utf8"))
        assert (len(names), len(sliders)) == (16, 10)
        rel = "./synth/单件/" if base == PROJECT else "./单件/"
        assert f"installSourceUI('{rel}')" in main
        targets = [("浮光", i, n) for i, n in enumerate(names, 1)]
        targets += [("滑块", c["id"], c["name"]) for c in sliders]
        links = set()
        for group, number, name in targets:
            path = (base / rel / group / f"{number:02d}-{name}.html").resolve()
            links.add(path)
            page = path.read_text(encoding="utf8")
            assert name in page.split("<title>", 1)[1].split("</title>", 1)[0]
            assert page.startswith("<!doctype html>") and page.rstrip().endswith(
                "</html>"
            )
            assert 'id="theater"' not in page and "MIT License" in page
            assert f'"file": "{path.name}"' in page
            assert "复制代码" in page and "下载源码" in page
        assert links == actual


def check_audio():
    tracks = json.loads((PROJECT / "src/spectrum.json").read_text(encoding="utf-8-sig"))
    for i, (key, frames, bpm) in enumerate(
        (("glow", 2460, 120), ("sliders", 1416, 128))
    ):
        with wave.open(str(PROJECT / "audio" / f"{key}.wav")) as w:
            assert (w.getnchannels(), w.getsampwidth(), w.getframerate()) == (
                2,
                2,
                44100,
            )
            assert w.getnframes() == 735 * frames
        assert tracks[i]["bpm"] == bpm
        assert len(tracks[i]["bands"]) == 5 and all(
            len(b) == frames for b in tracks[i]["bands"]
        )
    for file, expected, col in [("动作落点表.csv", 116, 4), ("鼓点表.csv", 118, 3)]:
        with (PROJECT / file).open(encoding="utf-8-sig") as fp:
            rows = list(csv.reader(fp))[1:]
        assert len(rows) == expected
        frames = [int(r[col]) for r in rows]
        assert frames == sorted(frames) and 0 <= min(frames) <= max(frames) < 3876
        for row in rows:
            assert int(row[col]) == int(row[2]) + (2460 if row[0] == "滑块" else 0)


if __name__ == "__main__":
    check_audio()
    check_sources()
    with tempfile.TemporaryDirectory() as output:
        for synth in (False, True):
            check_build(Path(output), synth)
    print(
        "Both editions, 26 standalone pages, two soundtracks and all timing tables verified."
    )
