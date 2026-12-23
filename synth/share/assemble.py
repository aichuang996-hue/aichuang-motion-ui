"""Inline the hosted controls so each effect remains a portable, offline HTML file."""

import json
from functools import lru_cache
from pathlib import Path

HERE = Path(__file__).resolve().parent


@lru_cache(maxsize=None)
def parts(view):
    def read(name):
        return (HERE / name).read_text(encoding="utf-8-sig").strip()

    css, js = (
        "\n".join(read(f"{name}.{ext}") for name in ("core", view))
        for ext in ("css", "js")
    )
    assert "</script" not in js.lower()
    return css, js


def single(html, group, stem, title):
    """Add the same actions to a direct link. Keep the original demo self-contained."""
    css, js = parts("single")
    options = {
        "name": title,
        "file": stem + ".html",
        "signature": "<ag-stage " if group == "浮光" else "window.SLIDER_DEMO=",
    }
    data = json.dumps(options, ensure_ascii=False)
    script = (
        "\n<script>\n(() => {\n"
        "if (!/^https?:$/.test(location.protocol)) return;\n"
        + js
        + "\ninstallSingleSource("
        + data
        + ");\n})();\n</script>\n"
    )
    return html.replace("</head>", "<style>" + css + "</style></head>", 1).replace(
        "</body>", script + "</body>", 1
    )
