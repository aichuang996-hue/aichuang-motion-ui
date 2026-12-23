"""Download only the two sets of weights and configs used by isolate.py."""

from pathlib import Path
import hashlib
import json
import urllib.request

HERE = Path(__file__).resolve().parent


def get_models():
    expected = json.loads((HERE / "models.json").read_text(encoding="utf-8"))
    for model, files in expected.items():
        directory = HERE / "model" / model
        directory.mkdir(parents=True, exist_ok=True)
        for filename, digest in files.items():
            dest = directory / filename
            if (
                dest.exists()
                and hashlib.sha256(dest.read_bytes()).hexdigest() == digest
            ):
                print("OK", dest.name, model)
                continue
            url = f"https://huggingface.co/JusperLee/{model}/resolve/main/{filename}"
            with urllib.request.urlopen(url, timeout=90) as source:
                data = source.read()
            if hashlib.sha256(data).hexdigest() != digest:
                raise ValueError(
                    f"Unexpected file version at {url}. Local files unchanged."
                )
            dest.write_bytes(data)
            print("Saved", model, filename)


if __name__ == "__main__":
    get_models()
