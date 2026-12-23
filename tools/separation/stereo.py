from pathlib import Path
import numpy as np, sys, wave, csv, gc
from audio_input import wav

out = Path(__file__).resolve().parent / "iso"
rate = 44100


def sat(x):
    return np.clip(x, 0, 1)


def blend(x):
    t = sat(x)
    return t * t * (3 - 2 * t)


def wfile(path, data):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setframerate(rate)
        w.setsampwidth(2)
        w.writeframes(data.astype("<i2").tobytes())


def soft(x, axis, count):
    for i in range(count):
        a = np.roll(x, 1, axis)
        b = np.roll(x, -1, axis)
        if axis == 0:
            a[0] = x[0]
            b[-1] = x[-1]
        else:
            a[:, 0] = x[:, 0]
            b[:, -1] = x[:, -1]
        x = (x * 2 + a + b) * 0.25
    return x


def estimates(key, flavour="harm"):
    print("working", key, flavour, flush=True)
    x = wav(key).astype("f4")
    music1 = np.load(out / (key + "-TIGER-M.npy"), mmap_mode="r")[0]
    music2 = np.load(out / (key + "-BSRNN-M.npy"), mmap_mode="r")[0]
    n = 2048
    hop = 256
    win = np.hanning(n).astype("f4")
    mid = x.mean(axis=-1)
    side = (x[:, 0] - x[:, 1]) / 2
    end = (hop - (len(mid) % hop)) % hop

    def chunks(sig):
        return np.lib.stride_tricks.sliding_window_view(
            np.pad(sig, (n // 2, n // 2 + end)), n
        )[::hop]

    frame = chunks(mid)
    wide = chunks(side)
    p1 = chunks(music1)
    p2 = chunks(music2)
    dur = len(mid) / rate
    t = np.arange(len(frame)) * hop / rate
    band = np.fft.rfftfreq(n, 1 / rate).astype("f4")[None, :]
    f = band
    audio = np.zeros((frame.shape[0] * hop + n, 2), dtype="f4")
    norm = np.zeros(len(audio), dtype="f4")
    gl = key == "glow"
    pulse = 0.5 if gl else 0.46875
    instants = list(
        csv.reader((out.parents[2] / "动作落点表.csv").open(encoding="utf-8-sig"))
    )[1:]
    points = np.array(
        [
            float(row[1])
            for row in instants
            if row[0] == ("浮光" if gl else "滑块")
            and (row[5] not in ["总览", "片尾"] and "转场" not in row[6])
        ]
    )

    def fft(src):
        return np.fft.rfft(src * win, axis=1).astype("c8")

    # 用同一乐拍前后的统计值分离重复鼓声和短促操作音。
    hist = np.empty((len(frame), n // 2 + 1), dtype="f4")
    for k in range(0, len(frame), 128):
        hist[k : k + 128] = np.abs(fft(frame[k : k + 128]))
    for k in range(0, len(t), 128):
        block = slice(k, k + 128)
        tt = t[block, None].astype("f4")
        j = np.arange(len(tt)) + k
        m = fft(frame[block])
        s = fft(wide[block])
        M = hist[block]
        S = np.abs(s)
        a = fft(p1[block])
        b = fft(p2[block])
        sal = []
        for pred in (a, b):
            d1 = np.abs(m - pred)
            v1 = np.abs(pred)
            sal.append(d1**1.35 / (d1**1.35 + v1**1.35 + 1e-7))
        qA, qB = sal
        q0 = np.maximum(0.93 * qA, 0.73 * qB) + 0.08 * np.minimum(qA, qB)
        # 从多个相同节拍位置的典型频谱计算声响突出程度。用两侧相邻窗的幅度容许 10ms 对齐偏差。
        hs = []
        for offset in (
            [-16, -8, -4, -2, 2, 4, 8, 16]
            if gl
            else [-32, -16, -8, -4, -2, -1, 1, 2, 4, 8, 16, 32]
        ):
            jj = j + round(offset * pulse * rate / hop)
            jj = np.where(jj < 1, j + round(abs(offset) * pulse * rate / hop), jj)
            jj = np.where(
                jj >= len(t) - 1, j - round(abs(offset) * pulse * rate / hop), jj
            )
            jj = jj.clip(1, len(t) - 2)
            hs.append(0.45 * hist[jj] + 0.275 * (hist[jj - 1] + hist[jj + 1]))
        ref = np.median(hs, axis=0)
        del hs
        peak = blend(((M + 0.02) / (ref + 0.03) - 1.08) / 3.4)
        onAxis = blend((M / (M + S * 4 + 0.008) - 0.35) / 0.59)
        attack = np.max(
            np.exp(
                -0.5 * ((tt - points[None, :] - 0.021) / (0.048 if gl else 0.073)) ** 2
            ),
            axis=1,
            keepdims=True,
        ).astype("f4")

        def segment(u, v, d=0.04):
            return blend((tt - u + d) / d) * blend((v - tt + d) / d)

        def focus(hz1, hz2, span=110):
            return blend((f - hz1 + span) / span) * blend((hz2 - f + span) / span)

        def slide(start, finish, ls, hi, spread, level=1, shape=1):
            phase = sat((tt - start) / (finish - start))
            pitch = ls + (hi - ls) * phase**shape
            return (
                level
                * segment(start, finish, 0.035)
                * np.exp(-0.5 * ((f - pitch) / spread) ** 2)
            )

        probe = np.zeros_like(M)
        if gl:
            # 旋钮打齿、按键与滚轮的声音比持续乐音更短、更宽。
            tap = (
                attack
                * focus(950, 16000, 510)
                * (0.17 + 0.83 * peak)
                * (0.43 + 0.57 * onAxis)
            )
            prob = (
                segment(6.795, 10.815, 0.08)
                * focus(1470, 15000, 820)
                * (0.18 + 0.82 * peak)
                * (0.19 + 0.71 * onAxis)
            )
            chime = slide(17.94, 18.39, 684, 1320, 83, 0.98, 1.42)
            chime = np.maximum(chime, slide(20.47, 20.94, 1330, 6270, 325, 0.95, 1.4))
            chime = np.maximum(chime, slide(11.61, 12.09, 120, 602, 70, 0.94, 2.5))
            chime = np.maximum(chime, slide(0.31, 1.03, 264, 663, 110, 0.85, 2.0))
            spurt = segment(1.436, 1.696, 0.026) * focus(525, 17500, 400)
            spurt = np.maximum(
                spurt, segment(14.31, 14.756, 0.135) * focus(522, 15300, 400) * 0.58
            )
            spurt = np.maximum(
                spurt,
                segment(15.579, 16.667, 0.029)
                * focus(842, 12700, 630)
                * peak
                * (0.35 + 0.65 * onAxis),
            )
            ratio = np.maximum.reduce(
                [tap * 0.92, prob, chime * (0.70 + 0.30 * peak), spurt * 0.93]
            )
        else:
            # 各滑钮有不同方向的音高滑动。沿轨迹抑制中心突音，保留持续的乐器与立体声尾音。
            sweeps = [
                (1.04, 1.42, 289, 478),
                (1.618, 1.91, 478, 299),
                (2.07, 2.405, 304, 458),
                (3.049, 3.32, 305, 543),
                (3.974, 4.213, 314, 560),
                (6.565, 6.738, 262, 487),
                (7.066, 7.236, 512, 882),
                (7.498, 7.696, 258, 496),
                (8.011, 8.19, 521, 1035),
                (10.296, 10.472, 463, 766),
                (10.849, 11.027, 400, 750),
                (11.325, 11.515, 365, 742),
                (11.793, 11.963, 440, 747),
                (21.374, 21.57, 418, 588),
                (21.746, 21.933, 601, 445),
                (22.117, 22.305, 403, 625),
                (22.79, 23.143, 511, 302),
            ]
            for u, v, h1, h2 in sweeps:
                if tt[0, 0] > v + 0.08 or tt[-1, 0] < u - 0.08:
                    continue
                z = slide(u, v, h1, h2, 71, 0.98)
                z = np.maximum(z, slide(u, v, h1 * 2, h2 * 2, 102, 0.77))
                probe = np.maximum(probe, z)
            for start in [
                1.471,
                1.941,
                2.409,
                3.365,
                4.266,
                8.512,
                8.759,
                9.098,
                9.471,
                9.772,
                10.034,
                14.65,
                14.95,
                15.25,
                18.184,
                18.974,
                19.165,
            ]:
                if tt[0, 0] > start + 0.23 or tt[-1, 0] < start - 0.06:
                    continue
                high = 525 if start < 8 else 676 if start >= 9.44 else 449
                low = 166 if start < 8 else 267 if start >= 9.44 else 185
                phase = sat((tt - start + 0.014) / 0.166)
                curve = low + (high - low) * (1 - phase) ** 3.1
                z = segment(start - 0.008, start + 0.16, 0.022) * np.exp(
                    -0.5 * ((f - curve) / (55 + 24 * (1 - phase))) ** 2
                )
                probe = np.maximum(probe, z)
            ratio = probe * (0.61 + 0.39 * peak)
            taps = (
                attack
                * focus(550, 14800, 214)
                * (0.23 + 0.75 * peak)
                * (0.13 + 0.78 * onAxis)
            )
            accents = (
                segment(8.409, 10.358, 0.07)
                * focus(175, 1220, 78)
                * peak
                * (0.59 + 0.41 * onAxis)
            )
            ratio = np.maximum.reduce([ratio, taps, accents])
        keep = blend((f - 104) / 86)
        prior = ratio * keep
        q = 1 - (1 - q0) * (1 - prior)
        if flavour == "mix":
            # 与旋律有明显不同走向的提示音，加深衰减。避免在合成器高音上切出缺口。
            if gl:
                hf = segment(6.787, 10.760, 0.055) * focus(1820, 13800, 930)
                typ = segment(15.542, 16.66, 0.07) * focus(960, 13500, 640)
                hits = attack * focus(1200, 13500, 900)
                multi = 1.25 + 0.62 * hf + 1.15 * typ + 0.46 * hits + 1.15 * chime
                q = 1 - (1 - sat(q)) ** multi
            else:
                q = 1 - (1 - sat(q)) ** (
                    1.12 + 0.85 * probe + 0.41 * accents + 0.53 * taps
                )
                q = np.maximum(q, probe * (0.82 + 0.16 * peak))
        q = sat(soft(soft(q, 1, 1), 0, 1))
        if not gl:
            q = np.maximum(q, 1 - blend((tt - 1.393) / 0.041))
        if flavour == "raw":
            q = q0
        gliss = 1 - q
        m_out = m * gliss
        s_out = s * (1 - q * (0.77 + 0.2 * q))
        if not gl:
            s_out = s_out * blend((tt - 1.405) / 0.036)
        z = np.stack((m_out + s_out, m_out - s_out), axis=2)
        buf = np.fft.irfft(z, n, axis=1).astype("f4") * win[None, :, None]
        for pos, row in zip(j, buf):
            a1 = pos * hop
            audio[a1 : a1 + n] += row
            norm[a1 : a1 + n] += win * win
    y = audio[n // 2 : n // 2 + len(mid)] / norm[n // 2 : n // 2 + len(mid), None]
    assert np.isfinite(y).all()
    srci = np.rint(x * 32768).astype("i4")
    mi = np.clip(
        np.rint(y * 32768),
        np.maximum(-32768, srci - 32767),
        np.minimum(32767, srci + 32768),
    ).astype("i4")
    fx = srci - mi
    assert np.array_equal(
        mi.astype("<i2").astype("i4") + fx.astype("<i2").astype("i4"), srci
    )
    for name, data in ((flavour, mi), (flavour + "-rest", fx)):
        print(
            key,
            name,
            "level/peak",
            round(20 * np.log10(np.std(data / 32768)), 2),
            round(np.max(np.abs(data / 32768)), 4),
            flush=True,
        )
        wfile(out / (key + "-" + name + ".wav"), data)


if __name__ == "__main__":
    for name in sys.argv[1:] or ("sliders", "glow"):
        estimates(name, "mix")
        gc.collect()
