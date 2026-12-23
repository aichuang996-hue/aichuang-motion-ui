"""检查时间戳、逐帧角标、重复画面和 AAC 音画同步。"""

import argparse
import json
import os
import struct
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np
from score import events

fps = 60
seconds = 30
frames = seconds * fps
rate = 44100
ff = os.environ.get("FFMPEG", "ffmpeg")


def metadata(path):
    with path.open("rb") as src:
        header = src.read(524288)
    assert 0 < header.index(b"moov") < header.index(b"mdat")
    stts = header.index(b"stts")
    entries = struct.unpack_from(">I", header, stts + 8)[0]
    count, step = struct.unpack_from(">II", header, stts + 12)
    mdhd = header.index(b"mdhd")
    ts = struct.unpack_from(">I", header, mdhd + 16)[0]
    assert entries == 1 and count == frames and step * fps == ts, (
        entries,
        count,
        step,
        ts,
    )
    avc = header.index(b"avc1", header.index(b"stsd"))
    w, h = struct.unpack_from(">HH", header, avc + 28)
    assert (w, h) in [(3840, 2160), (2160, 3840), (1080, 1920), (1920, 1080)], (w, h)
    return w, h


def decoded(movie, tmp, w, h):
    is_vertical = h > w
    factor = round(w / (1080 if is_vertical else 1920))
    x, y, cw, ch = (111, 85, 75, 55) if is_vertical else (109, 44, 68, 42)
    crop = ":".join(str(factor * n) for n in (cw, ch, x, y))
    sw, sh = (108, 192) if is_vertical else (192, 108)
    out = [tmp / n for n in ["all.raw", "brand.raw", "song.raw"]]
    subprocess.run(
        [
            ff,
            "-nostdin",
            "-xerror",
            "-v",
            "error",
            "-threads",
            "4",
            "-i",
            str(movie),
            "-filter_complex_threads",
            "3",
            "-filter_complex",
            f"[0:v:0]split=2[a][b];[a]scale={sw}:{sh}:flags=area,format=gray[v];[b]crop={crop}:exact=1,scale={cw}:{ch}:flags=area,format=gray[logo]",
            "-map",
            "[v]",
            "-fps_mode",
            "passthrough",
            "-f",
            "rawvideo",
            str(out[0]),
            "-map",
            "[logo]",
            "-fps_mode",
            "passthrough",
            "-f",
            "rawvideo",
            str(out[1]),
            "-map",
            "0:a:0",
            "-c:a",
            "pcm_s16le",
            "-f",
            "s16le",
            str(out[2]),
        ],
        check=True,
    )
    assert (
        out[0].stat().st_size == frames * sw * sh
        and out[1].stat().st_size == frames * cw * ch
    )
    return (
        np.fromfile(out[0], dtype="u1").reshape(frames, -1),
        np.fromfile(out[1], dtype="u1").reshape(frames, -1).astype("f4"),
        np.fromfile(out[2], dtype="<i2").reshape(-1, 2).astype("f4"),
    )


def picture(all_frames, logos):
    diff = []
    for start in range(0, frames - 1, 120):
        part = all_frames[start : start + 121].astype("f4")
        diff.extend(np.abs(np.diff(part, axis=0)).mean(axis=1))
    diff = np.array(diff)
    frozen = np.where(diff == 0)[0]
    # 白色版和深色版采用同一个字形。收光时遮罩边缘穿过字形，局部同时存在两种颜色。
    contrast = logos.std(axis=1)
    logos -= logos.mean(axis=1, keepdims=True)
    logos /= np.linalg.norm(logos, axis=1, keepdims=True) + 1e-6
    ref = np.abs(logos @ logos[0])
    bad = np.where((ref < 0.79) | (contrast < 28))[0]
    print(
        "frames with low global logo correlation",
        bad[:20].tolist(),
        "min std",
        round(float(min(contrast)), 2),
    )
    print(
        "still neighbors",
        len(frozen),
        frozen[:12].tolist(),
        "min/median change",
        float(diff.min()),
        float(np.median(diff)),
    )
    assert np.all((bad >= 868) & (bad <= 871)), bad[:20]
    assert min(contrast) > 28
    assert not len(frozen), frozen[:20]
    return {
        "frames": frames,
        "min_logo_contrast": round(float(min(contrast)), 2),
        "logo_wipe_frames": bad.tolist(),
        "still_pairs": len(frozen),
        "median_frame_change": round(float(np.median(diff)), 4),
    }


def sync(mixed, aac):
    with wave.open(str(mixed), "rb") as s:
        assert s.getframerate() == rate and s.getnchannels() == 2
        x = (
            np.frombuffer(s.readframes(s.getnframes()), "<i2")
            .reshape(-1, 2)
            .astype("f4")
        )
    assert len(x) == seconds * rate and abs(len(aac) - len(x)) < 1024, (
        len(aac),
        len(x),
    )
    offsets = []
    for sec, *_ in events:
        pos = round(sec * rate) - 890
        a = x[pos : pos + 6144].mean(axis=1)
        b = aac[pos : pos + 6144].mean(axis=1)
        corr = np.fft.irfft(
            np.fft.rfft(a, 16384) * np.conj(np.fft.rfft(b, 16384)), 16384
        )
        j = int(np.argmax(corr))
        offsets.append(
            (
                j - 16384 if j > 8192 else j,
                float(corr[j] / np.linalg.norm(a) / np.linalg.norm(b)),
            )
        )
    lag = max(abs(v[0]) for v in offsets)
    quality = min(v[1] for v in offsets)
    quant = max(abs(t - round(t * fps) / fps) for t, *_ in events) * 1000
    print(
        "events",
        len(events),
        "max shift in samples",
        lag,
        "min normalized correlation",
        round(quality, 5),
        "max frame rounding ms",
        round(quant, 3),
    )
    assert lag <= 2 and quality > 0.96
    return {
        "events": len(events),
        "max_audio_offset_samples": lag,
        "min_correlation": round(quality, 6),
        "frame_rounding_ms": round(quant, 3),
    }


def main():
    p = argparse.ArgumentParser()
    p.add_argument("video", type=Path)
    p.add_argument(
        "--work", type=Path, default=Path(os.environ.get("PASSO_WORK", "passo.work"))
    )
    p.add_argument("--report", type=Path)
    args = p.parse_args()
    w, h = metadata(args.video)
    report = {
        "size": [w, h],
        "fps": fps,
        "seconds": seconds,
        "bytes": args.video.stat().st_size,
    }
    with tempfile.TemporaryDirectory() as folder:
        img, logo, aac = decoded(args.video, Path(folder), w, h)
        report.update(picture(img, logo))
        report.update(sync(args.work / "mix.wav", aac))
    if args.report:
        args.report.write_text(
            json.dumps(report, ensure_ascii=False, indent=2), encoding="utf8"
        )
    print("OK", w, h, args.video.name)


if __name__ == "__main__":
    main()
