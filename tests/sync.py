from pathlib import Path
import json, wave, numpy as np

d = Path(__file__).resolve().parent / "output"


def wav(name):
    with wave.open(str(d.parents[1] / "audio" / (name + ".wav"))) as w:
        return (
            np.frombuffer(w.readframes(w.getnframes()), dtype="<i2")
            .reshape(-1, 2)
            .astype("f8")
            / 32768
        )


def test():
    for mode in ("web", "touch"):
        test = json.loads((d / (mode + ".samples.json")).read_text(encoding="utf-8"))
        for i, n in enumerate(("glow", "sliders")):
            rec = test[i * 2]
            r = rec["rate"]
            main = wav(n)[:, 0]
            for piece in rec["pieces"]:
                t = piece["t"]
                y = np.array(piece["x"])
                x = np.interp(
                    (t + np.arange(-3200, 4096 + 3200) / r) * 44100,
                    np.arange(len(main)),
                    main,
                )
                c = np.correlate(x, y, mode="valid")
                j = np.argmax(c)
                best = x[j : j + len(y)]
                sim = np.round(
                    np.dot(y, best) / (np.linalg.norm(y) * np.linalg.norm(best)), 5
                )
                print(
                    mode,
                    n,
                    "t",
                    round(t, 3),
                    "samples",
                    j - 3200,
                    "ms",
                    round(1000 * (j - 3200) / r, 4),
                    "correlation",
                    sim,
                )
                assert abs(j - 3200) < 0.003 * r and sim > 0.96


if __name__ == "__main__":
    test()
