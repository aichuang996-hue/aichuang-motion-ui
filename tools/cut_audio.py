"""Cut the original 44.1 kHz stereo AAC soundtracks at the two artwork endings."""

from pathlib import Path
import argparse
import os
import subprocess
import wave

FFMPEG = os.environ.get("FFMPEG", "ffmpeg")


def extract(source, target, name, count):
    raw = target / f"{name}.m4a"
    pcm = target / f"{name}.wav"
    if raw.exists() or pcm.exists():
        raise FileExistsError(f"Choose a new output directory for {name}")
    base = [
        FFMPEG,
        "-nostdin",
        "-v",
        "error",
        "-xerror",
        "-n",
        "-i",
        str(source),
        "-map",
        "0:a:0",
        "-map_metadata",
        "-1",
        "-vn",
    ]
    subprocess.run(
        base + ["-t", str(count / 44100), "-c:a", "copy", str(raw)], check=True
    )
    subprocess.run(
        base + ["-af", f"atrim=end_sample={count}", "-c:a", "pcm_s16le", str(pcm)],
        check=True,
    )
    with wave.open(str(pcm), "rb") as audio:
        if (audio.getnchannels(), audio.getframerate(), audio.getnframes()) != (
            2,
            44100,
            count,
        ):
            raise ValueError("Source format or duration differs from the original cut")
    print(source.name, "->", raw.name, pcm.name, count, "samples per channel")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("glow", type=Path)
    parser.add_argument("sliders", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    extract(args.glow, args.output, "glow", 1808100)
    extract(args.sliders, args.output, "sliders", 1040760)
