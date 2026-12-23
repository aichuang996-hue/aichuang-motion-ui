"""读取本地片段，提取运动包络，混入原有的浮光和滑块交互声。"""

import argparse
import csv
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
        raise SystemExit("需要同一开头、时长约 30 秒的本地配乐片段。")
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


def sources():
    """对齐原始触点，保留两条交互录音的声道和项目合成器的音色。"""
    root = Path(os.environ.get("UI_ROOT", Path(__file__).resolve().parents[1]))

    def recording(base):
        data = subprocess.check_output(
            [
                os.environ.get("FFMPEG", "ffmpeg"),
                "-v",
                "error",
                "-i",
                str(root / "audio" / (base + "-fx.flac")),
                "-vn",
                "-ac",
                "2",
                "-ar",
                str(SR),
                "-f",
                "f32le",
                "-",
            ]
        )
        return np.frombuffer(data, dtype="<f4").reshape(-1, 2)

    stems = {"浮光": recording("glow"), "滑块": recording("sliders")}
    voices = "down up key tick tock catch switchOn switchOff check love glass detent spring pop drop block steel silver spark whoosh wing slide gust thread bloom swipe snap"
    js = """
const bank=require(process.argv[1])(+process.argv[2]);
for(const k of process.argv[3].split(' ')){
  const wave=bank.get(k), header=Buffer.alloc(4);
  header.writeUInt32LE(wave.length);
  process.stdout.write(header);process.stdout.write(Buffer.from(wave.buffer,wave.byteOffset,wave.byteLength));
}
"""
    buf = subprocess.check_output(
        ["node", "-e", js, str(root / "synth" / "src" / "voices.js"), str(SR), voices]
    )
    bank = {}
    cursor = 0
    for key in voices.split():
        n = int.from_bytes(buf[cursor : cursor + 4], "little")
        cursor += 4
        mono = np.frombuffer(buf, offset=cursor, count=n, dtype="<f4")
        bank[key] = np.column_stack([mono, mono])
        cursor += 4 * n
    assert cursor == len(buf)
    return stems, bank


def wav(path, audio):
    with wave.open(str(path), "wb") as out:
        out.setparams((2, 2, SR, 0, "NONE", "NONE"))
        out.writeframes(np.rint(np.clip(audio, -1, 1) * 32767).astype("<i2").tobytes())


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def knee(a, threshold, limit):
    span = limit - threshold
    return np.where(
        abs(a) <= threshold,
        a,
        np.sign(a) * (threshold + span * np.tanh((abs(a) - threshold) / span)),
    )


def mix(music, folder):
    stems, bank = sources()
    fx = np.zeros((N, 2), "f8")
    duck = np.zeros(N)
    tracks = []

    def lay(clip, offset, when, volume, pan, name, *, speed=1, dest=None, moving=False):
        # 对短音取最响的 12ms。滑动音的方位、响度按与控件相同的平滑曲线运动。
        assert len(clip) > 8 and speed > 0
        pos = np.arange(0, len(clip) - 1, speed)
        x = np.arange(len(clip))
        v = np.column_stack([np.interp(pos, x, c) for c in clip.T])
        age = np.arange(len(v)) / SR
        end = len(age) / SR
        u = age / end
        v *= (
            smooth(age / (0.006 if moving else 0.001))
            * smooth((end - age) / min(0.022, end * 0.19))
        )[:, None]
        if moving:
            v *= (0.35 + 2.6 * u * (1 - u))[:, None]
        window = min(round(0.012 * SR), len(v))
        energy = np.r_[0, np.cumsum((v * v).mean(axis=1))]
        rms = np.sqrt(np.max(energy[window:] - energy[:-window]) / window)
        if rms < 1e-6:
            raise ValueError(name)
        v *= min(volume / rms, 0.37 / max(1e-7, abs(v).max()))
        if dest is None:
            dest = pan
        angle = np.pi / 4 * (1 + 0.79 * (pan + (dest - pan) * smooth(u)))
        v *= 2**0.5 * np.column_stack((np.cos(angle), np.sin(angle)))
        start = round((when - offset / speed) * SR)
        left = max(0, start)
        right = min(N, start + len(v))
        assert right > left
        fx[left:right] += v[left - start : right - start]
        # 短促点击给音乐留一个 40ms 的低谷，长音只做轻度避让。
        if moving:
            duck[left:right] = np.maximum(
                duck[left:right],
                min(0.094, volume * 1.9)
                * (4 * u * (1 - u))[left - start : right - start],
            )
        else:
            a = max(0, round((when - 0.080) * SR))
            b = min(N, round((when + 0.178) * SR))
            z = np.arange(a, b) / SR - when
            level = min(0.222, volume * 2.14) * np.exp(
                -((z / np.where(z < 0, 0.026, 0.069)) ** 2)
            )
            duck[a:b] = np.maximum(duck[a:b], level)
        tracks.append((left / SR, right / SR, when, name, pan, dest, volume, speed))

    def tap(key, t, amp, pan=0, speed=1):
        y = bank[key]
        delay = {
            "switchOn": 0.019,
            "switchOff": 0.016,
            "bloom": 0.018,
            "spark": 0.008,
            "wing": 0.039,
            "swipe": 0.022,
        }.get(key, 0.002)
        lay(y, delay, t, amp, pan, key, speed=speed)

    def raw(stem, peak, t, amp, pan=0, lead=0.014, tail=0.12, speed=1):
        start = round((peak - lead) * SR)
        y = stems[stem][start : round((peak + tail) * SR)]
        lay(y, peak - start / SR, t, amp, pan, f"{stem} · {peak:.3f}s", speed=speed)

    def glide(key, a, b, amp, pan, to):
        if isinstance(key, tuple):
            stem, lo, hi = key
            y = stems[stem][round(lo * SR) : round(hi * SR)]
            name = f"{stem} · {lo:.3f}–{hi:.3f}s"
        else:
            y = bank[key]
            name = key
        speed = len(y) / ((b - a) * SR)
        lay(
            y,
            len(y) / SR / 2,
            (a + b) / 2,
            amp,
            pan,
            name,
            speed=speed,
            dest=to,
            moving=True,
        )

    def roll(sequence, pan):
        # 对 smoothstep 求逆。每个整数分钟经过中心线时触发一次棘轮。
        peaks = [6.840, 7.013, 7.35, 7.68, 7.927, 8.117, 8.257, 8.35]
        for (prev, x, _), (t, y, d) in pairwise(sequence):
            end = round(t * FPS) / FPS
            start = max(round(prev * FPS) / FPS, end - d)
            for j in range(1, y - x + 1):
                z = 0.5 - np.sin(np.arcsin(1 - 2 * j / (y - x)) / 3)
                when = start + (end - start) * z
                raw(
                    "浮光",
                    peaks[(x + j) % len(peaks)],
                    when,
                    0.051 if j < y - x else 0.067,
                    pan,
                    0.009,
                    0.057,
                    0.99 + 0.019 * (j % 4),
                )

    def toggle(i, t):
        raw("浮光", [5.543, 6.023][i], t, 0.101, 0.43, 0.042, 0.112)
        tap("switchOn", t, 0.057, 0.45, 1.09 if i else 0.96)

    def dial(t, d, index, amp=1):
        cut = [(8.754, 9.044), (9.26, 9.55), (9.6, 9.94)][index % 3]
        glide(("浮光", *cut), t - d, t, 0.039 * amp, -0.47, -0.22)
        tap("detent", t, 0.082 * amp, -0.34, 0.90 + 0.054 * index)

    roll([(0, 21, 0), (0.617, 26, 0.46), (0.886, 30, 0.27)], -0.41)
    raw("浮光", 21.613, 0.316, 0.088, 0, 0.019, 0.126)
    tap("down", 0.316, 0.074)
    tap("up", 0.43, 0.033)
    tap("catch", 0.886, 0.082, -0.39)
    for a, b in [(0.247, 0.617), (0.692, 1.182), (1.2, 1.47)]:
        glide("slide", a, b, 0.024, -0.45, -0.12)
    raw("浮光", 16.493, 1.182, 0.051, -0.21, 0.014, 0.1)
    tap("check", 1.47, 0.106, -0.22)
    tap("glass", 1.47, 0.038, -0.18, 1.1)
    tap("key", 2.046, 0.093, 0.47)
    raw("浮光", 18.507, 2.046, 0.055, 0.43, 0.012, 0.127)
    glide("whoosh", 2.104, 2.604, 0.042, 0.43, -0.31)
    toggle(0, 2.613)
    toggle(1, 3.182)
    for i, (t, d) in enumerate([(3.182, 0.31), (3.75, 0.32), (4.327, 0.33)]):
        dial(t, d, i)
    for a, b, x, y in [
        (2.872, 3.182, 0.13, 0.28),
        (3.43, 3.75, 0.28, 0.41),
        (3.823, 4.053, 0.41, 0.24),
        (4.057, 4.327, 0.24, 0.57),
    ]:
        glide("slide", a, b, 0.026, x, y)
    tap("tick", 4.053, 0.057, 0.29)
    tap("silver", 4.327, 0.056, 0.54)
    glide("whoosh", 4.472, 4.904, 0.048, -0.16, 0.39)

    # 第一条的升降采用原音浪滑块的两次真实拖动，释放声单独锁在端点。
    tap("catch", 4.904, 0.097, -0.39)
    for a, b, x, y, lo, hi in [
        (4.93, 5.472, -0.39, 0.43, 0, 0.491),
        (5.621, 6.051, 0.43, -0.36, 0.636, 0.994),
        (6.163, 6.643, -0.36, 0.46, 0, 0.491),
        (6.696, 7.196, 0.46, -0.63, 0.636, 0.994),
    ]:
        glide(("滑块", lo, hi), a, b, 0.053, x, y)
    tap("tick", 5.210, 0.043, 0.07)
    for t, x, p in [(5.472, 0.43, 0.517), (6.051, -0.36, 1.017), (6.643, 0.46, 0.517)]:
        raw("滑块", p, t, 0.103, x, 0.014, 0.099)
        tap("pop", t, 0.045, x, 1 + x * 0.27)
    glide("slide", 6.769, 7.112, 0.032, 0.39, -0.54)
    prev = -0.63
    for i, (t, pan, d, peak) in enumerate(
        [
            (7.196, -0.63, 0, 8.513),
            (7.493, -0.34, 0.18, 8.763),
            (7.778, 0, 0.18, 9.10),
            (8.209, 0.31, 0.164, 9.477),
            (8.344, 0.62, 0.123, 9.777),
            (8.631, 0.28, 0.17, 10.037),
            (8.92, 0, 0.16, 9.1),
        ]
    ):
        if d:
            glide("slide", t - d, t, 0.032, prev, pan)
        raw("滑块", peak, t, 0.078, pan, 0.01, 0.111)
        tap("detent", t, 0.083 if i % 2 == 0 else 0.066, pan, 1 + pan * 0.22)
        prev = pan
    glide("whoosh", 9.027, 9.5, 0.038, 0.32, 0)
    tap("glass", 9.493, 0.103)
    prev = 0
    for i, (t, x, d) in enumerate(
        [
            (9.779, -0.19, 0.25),
            (10.065, -0.5, 0.282),
            (10.359, 0.02, 0.293),
            (10.624, 0.52, 0.257),
            (10.924, 0.23, 0.298),
            (11.219, -0.16, 0.283),
        ]
    ):
        glide("slide", t - d, t, 0.035, prev, x)
        if i % 2:
            raw("滑块", 5.383 if x < 0 else 5.86, t, 0.047, x, 0.01, 0.07)
            tap("glass", t, 0.092, x, 1 + x * 0.23)
        else:
            tap("tick", t, 0.056, x, 1 + x * 0.16)
        prev = x
    glide("swipe", 11.394, 11.784, 0.044, -0.16, -0.55)
    prev = -0.54
    for i, (t, x, d) in enumerate(
        [
            (11.784, -0.54, 0),
            (12.072, -0.12, 0.2),
            (12.348, 0.4, 0.216),
            (12.637, 0.01, 0.207),
            (12.934, -0.32, 0.18),
            (13.227, 0.13, 0.201),
            (13.513, 0.44, 0.202),
            (13.775, 0.22, 0.189),
            (14.073, 0.59, 0.173),
        ]
    ):
        if d:
            glide("slide", t - d, t, 0.025, prev, x)
        raw(
            "滑块",
            [14.657, 14.957, 15.273][i % 3],
            t,
            0.087,
            x,
            0.009,
            0.141,
            1 + x * 0.07,
        )
        tap("block", t, 0.086 if i % 2 == 0 else 0.063, x, 1 + x * 0.19)
        prev = x
    tap("steel", 14.073, 0.090, 0.53)
    glide("swipe", 14.415, 14.653, 0.04, 0.39, 0)
    tap("switchOff", 14.65, 0.088)

    # 爱心的两次按压之间保留空隙。蝶翼及昼夜切换沿轨迹移动。
    for t, x, p in [(15.839, -0.075, 0.94), (16.253, 0.075, 1.06)]:
        raw("浮光", 38.38, t, 0.082, x, 0.017, 0.156, p)
        tap("love", t, 0.097, x, p)
    glide("whoosh", 16.473, 16.97, 0.051, 0.23, -0.18)
    raw("浮光", 30.467, 16.977, 0.083, 0, 0.194, 0.218)
    tap("bloom", 16.977, 0.073)
    for i, t in enumerate([17.28, 17.566, 17.842, 18.134, 18.428, 18.722]):
        x = 0.17 * np.cos(i * 1.8)
        if i in (0, 3):
            raw("浮光", 31.503, t, 0.049, x, 0.053, 0.137)
        else:
            tap("wing", t, 0.039, x, 0.88 + 0.05 * (i % 4))
    glide("whoosh", 18.783, 19.267, 0.035, 0.15, -0.41)
    tap("glass", 19.267, 0.091, -0.41)
    glide("thread", 19.272, 20.43, 0.036, -0.41, 0.45)
    glide(("浮光", 11.525, 11.984), 19.571, 20.43, 0.028, -0.27, 0.45)
    tap("tick", 19.863, 0.058, -0.14)
    tap("silver", 20.43, 0.094, 0.45)
    glide("slide", 20.436, 20.714, 0.033, 0.45, 0.33)
    glide("slide", 20.756, 21.009, 0.031, 0.33, 0.09)
    tap("tick", 21.009, 0.052, 0.09)
    glide("whoosh", 21.104, 21.569, 0.043, 0.11, -0.35)

    tap("down", 21.569, 0.086, -0.35)
    roll(
        [
            (21.569, 17, 0),
            (21.874, 20, 0.268),
            (22.145, 24, 0.27),
            (22.447, 28, 0.29),
            (22.736, 30, 0.25),
        ],
        -0.27,
    )
    tap("catch", 22.736, 0.083, -0.23)
    raw("浮光", 23.346, 23.313, 0.094, 0.43, 0.023, 0.138)
    glide("whoosh", 23.346, 23.851, 0.044, 0.36, 0)
    for t, pan, peak, key in [
        (23.851, -0.26, 37.367, "bloom"),
        (24.998, -0.08, 37.807, "glass"),
        (25.436, 0.27, 37.367, "pop"),
        (28.443, 0.11, 37.807, "drop"),
    ]:
        raw("浮光", peak, t, 0.086, pan, 0.018, 0.112)
        tap(key, t, 0.072, pan)
    tap("wing", 25.589, 0.04, 0.2)
    glide("whoosh", 25.734, 26.155, 0.043, 0, 0.41)
    tap("snap", 26.155, 0.083)
    toggle(0, 26.443)
    toggle(1, 27.313)
    for i, (t, d) in enumerate(
        [(26.759, 0.316), (27.313, 0.30), (27.883, 0.27), (28.443, 0.34)]
    ):
        dial(t, d, i, 0.76)
    prev = -0.54
    for t, d, x in [
        (26.759, 0.30, -0.33),
        (27.014, 0.24, -0.11),
        (27.587, 0.35, -0.41),
        (27.883, 0.27, -0.18),
        (28.443, 0.40, -0.25),
        (29.036, 0.43, -0.19),
        (29.598, 0.44, -0.28),
    ]:
        glide("slide", t - d, t, 0.024, prev, x)
        prev = x
    tap("tick", 27.014, 0.055, -0.08)
    tap("love", 27.883, 0.082, 0.12)
    for a, b, x, y, lo, hi in [
        (28.113, 28.443, -0.18, 0.12, 1.112, 1.44),
        (28.606, 29.036, 0.12, 0.32, 0, 0.491),
        (29.158, 29.598, 0.32, 0.12, 0.636, 0.994),
    ]:
        glide(("滑块", lo, hi), a, b, 0.042, x, y)
    raw("滑块", 0.517, 29.036, 0.078, 0.32, 0.014, 0.099)
    raw("滑块", 1.017, 29.598, 0.088, 0.12, 0.014, 0.099)
    tap("catch", 29.598, 0.065, 0.12)

    # 保持原曲速度和音高。短音效优先，音乐在片尾先退，让最后一次吸附自然收尾。
    t = np.arange(N) / SR
    bed = (
        music
        * (0.503 * (1 - duck) * smooth(t / 0.014) * smooth((29.964 - t) / 0.77))[
            :, None
        ]
    )
    fx = knee(fx, 0.42, 0.59)
    fx *= smooth((30 - t) / 0.064)[:, None]
    result = knee(bed + fx, 0.715, 0.858)
    wav(folder / "操作音.wav", fx)
    wav(folder / "mix.wav", result)
    with (folder / "交互音效表.csv").open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(
            [
                "开始（秒）",
                "结束（秒）",
                "落点或滑动中点（秒）",
                "原始音色或原轨片段",
                "起始声像",
                "结束声像",
                "目标短窗 RMS",
                "回放倍率",
            ]
        )
        for row in sorted(tracks):
            writer.writerow([v if isinstance(v, str) else f"{v:.5f}" for v in row])
    print(
        "动作",
        len(events),
        "混音层次",
        len(tracks),
        "峰值",
        round(float(abs(result).max()), 4),
        "交互声峰值",
        round(float(abs(fx).max()), 4),
    )


def main():
    arg = argparse.ArgumentParser()
    arg.add_argument("audio", type=Path)
    arg.add_argument("work", type=Path, nargs="?", default=Path("passo.work"))
    args = arg.parse_args()
    args.work.mkdir(exist_ok=True, parents=True)
    music = decode(args.audio)
    analyse(music, args.work)
    mix(music, args.work)


if __name__ == "__main__":
    main()
