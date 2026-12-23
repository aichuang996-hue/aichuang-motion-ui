from pathlib import Path
import os, sys, subprocess, wave, numpy as np, struct

f = os.environ.get("FFMPEG", "ffmpeg")
import tempfile

project = Path(__file__).resolve().parents[1]
if len(sys.argv) != 3 or sys.argv[1] not in ("ultra", "glow", "sliders"):
    raise SystemExit("python tests/video.py {ultra|glow|sliders} path/to/video.mp4")
scratch = tempfile.TemporaryDirectory()
root = Path(scratch.name)
movie = Path(sys.argv[2])
cases = {
    "glow": (movie, 2460, 1440, 1080, 50, 40, 104, 40),
    "sliders": (movie, 1416, 1440, 1080, 50, 40, 104, 40),
    "ultra": (movie, 3876, 3840, 2160, 132, 88, 208, 80),
}


def wav(n):
    with wave.open(str(n), "rb") as snd:
        assert snd.getframerate() == 44100 and snd.getnchannels() == 2
        return np.frombuffer(snd.readframes(snd.getnframes()), dtype="<i2").reshape(
            -1, 2
        )


def run(cmd):
    subprocess.run(
        [f, "-nostdin", "-loglevel", "error", "-xerror", "-y", *cmd], check=True
    )


def timing(path, count):
    with path.open("rb") as v:
        header = v.read(1024 * 256)
        assert header.find(b"moov") > 0
        pos = header.index(b"stts")
        entries = struct.unpack_from(">I", header, pos + 8)[0]
        frames, step = struct.unpack_from(">II", header, pos + 12)
        mdhd = header.index(b"mdhd")
        ts = struct.unpack_from(">I", header, mdhd + 16)[0]
        print("CFR:", entries, frames, step, ts, ts / step)
        assert entries == 1 and frames == count and step * 60 == ts
        assert b"AI" + bytes("闯", "utf8") in header or b"AI" + bytes(
            "闯", "utf8"
        ) in v.read(2**20)


def audio(k, a, b, n):
    x = wav(a)
    y = wav(b)
    assert len(x) == n * 735 and abs(len(x) - len(y)) < 1024, (len(x), len(y))
    import csv

    times = set()
    for name in ("动作落点表.csv", "鼓点表.csv"):
        with (project / name).open(encoding="utf-8-sig") as fp:
            rows = csv.reader(fp)
            next(rows)
            for row in rows:
                i = ["浮光", "滑块"].index(row[0])
                if k == "ultra" or k == ["glow", "sliders"][i]:
                    times.add(float(row[1]) + (i * 41 if k == "ultra" else 0))
    times = sorted(times)
    delta = []
    quality = []
    for t in times:
        i = max(0, round(t * 44100) - 281)
        a1 = x[i : i + 4096].mean(axis=1)
        b1 = y[i : i + 4096].mean(axis=1)
        if np.linalg.norm(a1) < 0.001:
            continue
        corr = np.fft.irfft(
            np.fft.rfft(a1, 8192) * np.fft.rfft(b1, 8192).conjugate(), 8192
        )
        j = int(np.argmax(corr))
        delta.append(j - 8192 if j > 4096 else j)
        quality.append(corr[j] / (np.linalg.norm(a1) * np.linalg.norm(b1)))
    print(
        "stereo",
        len(x),
        len(y),
        "anchors",
        len(times),
        "lag samples",
        min(delta),
        max(delta),
        "correlation",
        round(min(quality), 5),
        "peak",
        np.abs(y.astype(float)).max() / 32768,
    )
    assert max(map(abs, delta)) < 45 and min(quality) > 0.94


def verify(k):
    path, n, w, h, x, y, cw, ch = cases[k]
    print(k, path.stat().st_size)
    timing(path, n)
    base = root / ("r-" + k)
    thumb_width = 144 if k != "ultra" else 192
    thumb = (
        base.with_suffix(".small"),
        base.with_suffix(".mark"),
        base.with_suffix(".wavdecoded.wav"),
    )
    original = root / "ultra.wav" if k == "ultra" else project / "audio" / (k + ".wav")
    if not all(p.exists() and p.stat().st_mtime >= path.stat().st_mtime for p in thumb):
        run(
            [
                "-threads",
                "5",
                "-i",
                str(path),
                "-filter_complex_threads",
                "3",
                "-filter_complex",
                f"[0:v]split=2[s][b];[s]scale={thumb_width}:108:flags=fast_bilinear,format=gray[m];[b]crop={cw}:{ch}:{x}:{y},scale=104:40:flags=area,format=gray[logo]",
                "-map",
                "[m]",
                "-fps_mode",
                "passthrough",
                "-c:v",
                "rawvideo",
                "-f",
                "rawvideo",
                str(thumb[0]),
                "-map",
                "[logo]",
                "-fps_mode",
                "passthrough",
                "-c:v",
                "rawvideo",
                "-f",
                "rawvideo",
                str(thumb[1]),
                "-map",
                "0:a:0",
                "-c:a",
                "pcm_s16le",
                str(thumb[2]),
            ]
        )
    assert (
        thumb[0].stat().st_size == n * thumb_width * 108
        and thumb[1].stat().st_size == n * 104 * 40
    )
    video = np.memmap(thumb[0], dtype="u1", mode="r").reshape(n, -1)
    diff = np.zeros(n - 1)
    span = np.zeros(n)
    for i in range(0, n, 120):
        q = video[i : i + 120].astype("f4")
        span[i : i + len(q)] = q.std(axis=1)
        q = video[i : i + 121].astype("f4")
        diff[i : i + len(q) - 1] = np.mean(np.abs(np.diff(q, axis=0)), axis=1)
    frozen = np.flatnonzero(diff < 0.001)
    assert span.min() > 1.2
    print(
        "frames",
        n,
        "min contrast",
        round(span.min(), 3),
        "median Ydiff",
        round(float(np.median(diff)), 4),
        "still pairs",
        len(frozen),
        frozen[:8],
    )
    logo = (
        np.memmap(thumb[1], dtype="u1", mode="r")
        .reshape(n, 40, 104)[:, 4:36, 44:100]
        .astype("f4")
        .reshape(n, -1)
    )
    contrasts = logo.std(axis=1)
    logo -= logo.mean(axis=1, keepdims=True)
    logo /= np.linalg.norm(logo, axis=1, keepdims=True) + 0.001
    quality = np.abs(logo @ logo[0])
    weak = np.where(quality < 0.83)[0]
    print(
        "mark NCC min/median",
        round(float(quality.min()), 3),
        round(float(np.median(quality)), 3),
        "lowest contrast",
        round(float(contrasts.min()), 2),
        "review frames",
        weak[:30],
        "total",
        len(weak),
    )
    audio(k, original, thumb[2], n)
    assert contrasts.min() > 16 and quality.min() > 0.30
    print("verified", k)


if sys.argv[1] == "ultra":
    with wave.open(str(root / "ultra.wav"), "wb") as a:
        a.setframerate(44100)
        a.setsampwidth(2)
        a.setnchannels(2)
        for name in ["glow", "sliders"]:
            a.writeframes(wav(project / "audio" / (name + ".wav")).tobytes())
verify(sys.argv[1])
scratch.cleanup()
