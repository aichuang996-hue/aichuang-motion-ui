"""读取对应的本地音频，提取频带包络，并混入逐次合成的短触感声音。"""

import argparse
import json
import os
import subprocess
import wave
from itertools import pairwise
from pathlib import Path

import numpy as np
from score import events, export

SR = 44100
N = SR * 30
FPS = 60
step = SR // FPS
rng = np.random.default_rng(6193)
tau = 2 * np.pi


def decode(path):
    decoded = subprocess.check_output(
        [
            os.environ.get("FFMPEG", "ffmpeg"),
            "-loglevel",
            "error",
            "-i",
            str(path),
            "-t",
            "30",
            "-vn",
            "-ac",
            "2",
            "-ar",
            str(SR),
            "-f",
            "f32le",
            "pipe:1",
        ]
    )
    a = np.frombuffer(decoded, dtype="<f4").reshape(-1, 2)[:N]
    if len(a) < N - 0.12 * SR:
        raise SystemExit(
            "需要同一开头、时长约 30 秒的 Fmoel《PASSO FUNK（高燃版）》音频。"
        )
    return np.pad(a, ((0, N - len(a)), (0, 0)))


def analyse(music, folder):
    # 逐帧中心分析，慢放的衰减包络让低频推镜和高频粒子保持不同的运动速度。
    x = music.mean(axis=1)

    def spectrum(n):
        rows = np.lib.stride_tricks.sliding_window_view(np.pad(x, n // 2), n)[::step][
            :1800
        ]
        spec = np.empty((1800, n // 2 + 1), "f4")
        for i in range(0, len(rows), 90):
            spec[i : i + 90] = np.abs(np.fft.rfft(rows[i : i + 90] * np.hanning(n))) / n
        return spec, np.fft.rfftfreq(n, 1 / SR)

    def normal(a, decay=0.78):
        b = np.clip(a / max(1e-7, np.percentile(a, 99)), 0, 1)
        for i in range(1, len(b)):
            b[i] = max(b[i], decay * b[i - 1] + (1 - decay) * b[i])
        return np.rint(b * 255).astype("uint8").tolist()

    m, f = spectrum(3072)
    band = []
    edges = [24, 90, 190, 360, 740, 1500, 3600, 7800, 15700]
    for lo, hi in pairwise(edges):
        e = (m[:, (f >= lo) & (f < hi)] ** 2).sum(axis=1) ** 0.5
        band.append(normal(e, 0.79 if lo < 200 else 0.72))
    levels = []
    edges = np.geomspace(32, 14000, 37)
    for lo, hi in pairwise(edges):
        select = (f >= lo) & (f < hi)
        if not select.any():
            select[np.argmin(abs(f - (hi + lo) / 2))] = True
        levels.append(normal(np.sqrt((m[:, select] ** 2).sum(axis=1)), 0.73))
    short, _ = spectrum(1024)
    a = np.log1p(410 * short)
    edge = normal(np.maximum(a - np.roll(a, 1, axis=0), 0).sum(axis=1), 0.60)
    intensity = normal(np.sqrt((x.reshape(1800, step) ** 2).mean(axis=1)), 0.78)
    bars = normal(np.array([np.mean(i**2) ** 0.5 for i in np.array_split(x, 73)]), 0.10)
    frame = {
        "events": export(folder),
        "band": band,
        "levels": levels,
        "edge": edge,
        "volume": intensity,
        "bars": bars,
    }
    (folder / "music.json").write_text(
        json.dumps(frame, separators=(",", ":")), encoding="utf8"
    )


def sound(k, p=1):
    # Short impact, damped resonators, and a quiet mechanical return.
    t = np.arange(int(SR * 0.7)) / SR
    noise = rng.standard_normal(t.size)

    def strike(hz, life, delay=0, attack=0.00075, sweep=0.1):
        u = np.maximum(t - delay, 0)
        a = np.exp(-u / life) * (1 - np.exp(-u / attack))
        return a * np.sin(tau * hz * p * (u + sweep * 0.004 * (1 - np.exp(-u / 0.004))))

    def air(life, delay=0, attack=0.0005, n=4):
        u = np.maximum(t - delay, 0)
        blur = np.convolve(noise, np.ones(n) / np.sqrt(n), "same")
        return blur * np.exp(-u / life) * (1 - np.exp(-u / attack))

    if k == "swish":
        u = np.arange(int(SR * 0.315)) / SR
        ph = np.exp(-(((u - 0.15) / 0.072) ** 2))
        n = noise[: len(u)]
        b = np.convolve(n, np.hanning(38) / 12, "same")
        b = b - np.convolve(n, np.hanning(124) / 39, "same")
        return (
            b * ph * 0.16 + 0.015 * ph * np.sin(tau * (300 * u + 1130 * u * u))
        ), -0.154
    if k in ("glass", "bloom"):
        z = (
            0.086 * strike(760, 0.024, sweep=0.84)
            + 0.043 * strike(1650, 0.038, 0.004)
            + 0.040 * strike(360, 0.032)
        )
        if k == "bloom":
            z = (
                z * 0.73
                + 0.035 * strike(880, 0.12, 0.016, 0.009)
                + 0.014 * strike(1760, 0.145, 0.03, 0.01)
                + 0.075 * air(0.104, 0.002, 0.035, 40)
            )
    elif k in ("switch", "shut"):
        z = (
            0.115 * strike(850, 0.010, sweep=0.55)
            + 0.066 * strike(2180, 0.009)
            + 0.034 * air(0.009, n=3)
            + 0.095 * strike(490, 0.017, 0.018, sweep=0.71)
            + 0.03 * air(0.005, 0.018)
        )
        if k == "shut":
            z = (
                0.070 * strike(498, 0.022, sweep=1.3)
                + 0.060 * strike(325, 0.025, 0.014)
                + 0.035 * air(0.012, n=9)
            )
    elif k in ("play", "heart"):
        z = (
            0.14 * strike(418, 0.028, sweep=1.44)
            + 0.064 * strike(974, 0.015, sweep=0.74)
            + 0.044 * air(0.006, n=6)
        )
        if k == "heart":
            z = (
                0.61 * z
                + 0.086 * strike(212, 0.044, sweep=0.97)
                + 0.024 * strike(775, 0.031, 0.022)
            )
    elif k in ("slam", "block"):
        z = (
            0.1 * strike(565, 0.015, sweep=0.3)
            + 0.065 * strike(1172, 0.013)
            + 0.044 * air(0.006, n=4)
            + 0.05 * strike(267, 0.03, 0.003)
        )
        if k == "slam":
            z = z + 0.083 * strike(146, 0.06, sweep=1.8) + 0.038 * air(0.032, n=12)
    else:
        z = (
            0.073 * strike(1270, 0.009, sweep=0.12)
            + 0.038 * strike(2237, 0.009)
            + 0.02 * air(0.006, n=4)
        )
        if k == "lock" or k == "tap":
            z = (
                z
                + 0.085 * strike(573, 0.016, sweep=0.62)
                + 0.046 * strike(391, 0.017, 0.009)
            )
    return z, 0


def mix(music):
    fx = np.zeros_like(music, dtype="f8")
    duck = np.zeros(N)
    for j, (when, kind, pan, power, note) in enumerate(events):
        if not kind:
            continue
        rate = 1 + pan * 0.113 + 0.019 * np.sin(j * 4.7)
        sig, delay = sound(kind, rate)
        l = round((when + delay) * SR)
        r = min(N, l + len(sig))
        sig = sig[: r - l] * power
        width = (
            np.sin(np.linspace(-1.25, 1.25, len(sig))) * 0.56 if kind == "swish" else 0
        )
        angle = (1 + pan * 0.72 + width) * np.pi / 4
        seg = np.column_stack([sig * np.cos(angle), sig * np.sin(angle)])
        fx[l:r] += seg
        for gap, amp in [(0.039, 0.079), (0.061, 0.043)]:
            a = l + int(gap * SR)
            b = min(N, a + len(seg))
            if a < b:
                fx[a:b] += seg[: b - a, ::-1] * amp
        l = round((when - 0.019) * SR)
        r = min(N, l + round(0.14 * SR))
        u = np.arange(r - l) / SR
        duck[l:r] = np.maximum(
            duck[l:r], power * 0.066 * np.exp(-(np.abs((u - 0.022) / 0.043) ** 1.63))
        )
    src = music.astype("f8")
    t = np.arange(N) / SR
    tail = np.minimum(1, np.maximum(0, (29.964 - t) / 0.75))
    tail = tail * tail * (3 - 2 * tail)
    head = np.minimum(1, t / 0.014)
    body = src * (1 - duck[:, None]) * tail[:, None] * head[:, None]
    # 余响只放在最后两拍，延时为半拍。
    h = round(0.2865 * SR)
    body[h:] += (
        src[:-h, ::-1]
        * (0.135 * np.sin(np.pi * np.clip((t[h:] - 29.21) / 0.78, 0, 1)) ** 2)[:, None]
    )
    mix = body + fx
    peak = np.max(abs(mix))
    gain = min(0.82, 0.8414 / max(peak, 1e-6))
    print(
        "hits",
        len(events),
        "sfx",
        sum(bool(r[1]) for r in events),
        "gain",
        round(gain, 4),
        "peak",
        round(gain * peak, 4),
    )
    return mix * gain


def main():
    arg = argparse.ArgumentParser()
    arg.add_argument("audio", type=Path)
    arg.add_argument("work", type=Path, nargs="?", default=Path("passo.work"))
    args = arg.parse_args()
    args.work.mkdir(exist_ok=True, parents=True)
    music = decode(args.audio)
    analyse(music, args.work)
    mixed = mix(music)
    with wave.open(str(args.work / "mix.wav"), "wb") as out:
        out.setparams((2, 2, SR, 0, "NONE", "NONE"))
        out.writeframes(np.rint(mixed * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    main()
