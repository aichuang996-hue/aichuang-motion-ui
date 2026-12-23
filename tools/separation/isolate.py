from pathlib import Path
import os, sys, json, time, gc, wave

d = Path(__file__).resolve().parent
os.environ.update(
    HF_HUB_OFFLINE="1",
    OMP_NUM_THREADS="3",
    MKL_NUM_THREADS="3",
    OPENBLAS_NUM_THREADS="1",
)
import numpy as np, torch
from safetensors.torch import load_file
from dbs.models import DBSTIGER, DBSBSRNN

print("threads", torch.get_num_threads(), torch.__version__, flush=True)
torch.set_num_threads(3)
torch.set_num_interop_threads(1)
from audio_input import wav

out = d / "iso"
out.mkdir(exist_ok=True)
rate = 44100


def audio(path, x):
    with wave.open(str(path), "wb") as f:
        f.setnchannels(1 if x.ndim == 1 else x.shape[1])
        f.setframerate(rate)
        f.setsampwidth(2)
        f.writeframes(
            np.clip(np.rint(x * 32768), -32768, 32767).astype("<i2").tobytes()
        )


def load(which):
    target = d / "model" / ("DBS-" + which + "-DnR")
    conf = json.loads((target / "config.json").read_text(encoding="utf8"))
    model = (DBSTIGER if which == "TIGER" else DBSBSRNN)(**conf)
    model.load_state_dict(load_file(str(target / "model.safetensors")))
    return model.eval()


@torch.inference_mode()
def separate(mixture, model, size=6.0, channel="M", start=0):
    n = len(mixture)
    w = int(rate * size)
    hop = w // 2
    y = np.zeros((3, n), np.float32)
    total = np.zeros(n, np.float32)
    startTime = time.perf_counter()
    pos = list(range(0, n - w + 1, hop))
    if not pos or pos[-1] + w < n:
        pos.append(max(n - w, 0))
    window = np.sqrt(np.maximum(np.hanning(w), 0.012)).astype("f4")
    for j, begin in enumerate(pos):
        seg = mixture[begin : begin + w].copy()
        v = len(seg)
        if v < w:
            seg = np.pad(seg, (0, w - v))
        part = model(torch.from_numpy(seg).reshape(1, 1, -1))
        if isinstance(part, (tuple, list)):
            part = part[0]
        z = part[0].reshape(3, -1)[:, :v].numpy()
        weight = window[:v].copy()
        if j == 0:
            weight[:hop] = 1
        if j == len(pos) - 1:
            weight[-hop:] = 1
        y[:, begin : begin + v] += z * weight
        total[begin : begin + v] += weight
        if j % 4 == 0 or j == len(pos) - 1:
            print(
                channel,
                "segment",
                j + 1,
                "/",
                len(pos),
                "elapsed",
                round(time.perf_counter() - startTime, 1),
                flush=True,
            )
    assert total.min() > 0
    y /= total
    assert np.isfinite(y).all()
    return y


def main():
    test = "--test" in sys.argv
    subset = [q for q in sys.argv if q in ("TIGER", "BSRNN")] or ["TIGER", "BSRNN"]
    for k in subset:
        model = load(k)
        for name in ("sliders", "glow"):
            x = wav(name).astype("f4")
            if test:
                x = x[: 6 * rate]
            for ch in ["M"] if "--stereo" not in sys.argv else ["L", "R"]:
                a = x.mean(axis=1) if ch == "M" else x[:, int(ch == "R")]
                p = out / ((name + "-test" if test else name) + "-" + k + "-" + ch)
                if p.with_suffix(".npy").exists():
                    continue
                print(p.name, flush=True)
                y = separate(a, model, 6 if k == "TIGER" else 3, ch)
                print(
                    "rms",
                    np.sqrt(np.mean(y * y, axis=1)),
                    "residual",
                    np.std(a - y.sum(axis=0)),
                    flush=True,
                )
                np.save(p.with_suffix(".npy"), y)
                audio(p.with_suffix(".wav"), y[0])
                gc.collect()
        del model
        gc.collect()


if __name__ == "__main__":
    main()
