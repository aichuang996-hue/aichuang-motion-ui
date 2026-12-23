from pathlib import Path
import wave
import numpy as np


def wav(name):
    source = Path(__file__).resolve().parents[2] / "audio" / (name + ".wav")
    with wave.open(str(source), "rb") as w:
        if (w.getnchannels(), w.getframerate(), w.getsampwidth()) != (2, 44100, 2):
            raise ValueError("Expected stereo PCM16 at 44100 Hz")
        data = w.readframes(w.getnframes())
    return np.frombuffer(data, dtype="<i2").reshape(-1, 2).astype("f8") / 32768
