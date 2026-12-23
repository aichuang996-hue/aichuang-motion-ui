"""Verify both self-contained builds without changing any file in the repository."""

from pathlib import Path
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
    with tempfile.TemporaryDirectory() as output:
        for synth in (False, True):
            check_build(Path(output), synth)
    print(
        "Both editions, 26 standalone pages, two soundtracks and all timing tables verified."
    )
