"""Slice the generated blueprint grids into one transparent line-art per car.

Input : blueprint-car-asset/prompt*.jpeg   (one grid page per prompt block)
Output: car-art/<ASSET>.webp               (white removed, tight crop, 2.8:1)
        car-art.js                          (window.NFSU2_CAR_ART manifest)

Run:  python tools/build-car-art.py
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSET_DIR = ROOT / "blueprint-car-asset"
OUT_DIR = ROOT / "car-art"
CORE_JS = ROOT / "core.js"
# Prompt documents in page order: page N is the Nth block across these files.
PROMPT_DOCS = [ROOT / "blueprint-prompts.md", ROOT / "blueprint-prompts-missing.md"]

CANVAS_ASPECT = 2.8      # matches the old SVG viewBox 420x150
PAD = 8                  # transparent breathing room around the bbox
TARGET_W = 440           # every car is scaled to this width, so pages match
INK = (0x5C, 0x6F, 0x83)  # blueprint line colour; the dark theme brightens it in CSS

# White -> alpha curve: lum 247 and up is background, lum 80 and down is a solid line.
WHITE_CUT = 247.0
INK_FLOOR = 100.0


def prompt_blocks() -> list[list[str]]:
    """Asset names per grid page, in page order, across every prompt document."""
    blocks: list[list[str]] = []
    for path in PROMPT_DOCS:
        if not path.exists():
            continue
        text = path.read_text(encoding="utf-8")
        for chunk in re.split(r"^###\s+Prompt\s+\d+", text, flags=re.M)[1:]:
            names = re.findall(r"^\s*\d+\.\s+([A-Z0-9_]+)\s+\u2014", chunk, flags=re.M)
            if names:
                blocks.append(names)
    return blocks


def groups(profile: np.ndarray, gap: int) -> list[tuple[int, int]]:
    """Runs of non-zero slots, merging runs separated by fewer than `gap` blanks."""
    runs: list[list[int]] = []
    start = None
    for i, value in enumerate(profile):
        if value and start is None:
            start = i
        elif not value and start is not None:
            runs.append([start, i - 1])
            start = None
    if start is not None:
        runs.append([start, len(profile) - 1])

    merged: list[list[int]] = []
    for run in runs:
        if merged and run[0] - merged[-1][1] - 1 < gap:
            merged[-1][1] = run[1]
        else:
            merged.append(run)
    return [(a, b) for a, b in merged]


def slice_page(path: Path) -> list[Image.Image]:
    gray = np.asarray(Image.open(path).convert("L"))
    ink = gray < WHITE_CUT
    # Ignore the outermost pixels so a stray border line cannot join cells.
    ink[:3, :] = False
    ink[-3:, :] = False
    ink[:, :3] = False
    ink[:, -3:] = False

    cells: list[Image.Image] = []
    rows = groups(ink.sum(axis=1), gap=24)
    for y0, y1 in rows:
        band = ink[y0:y1 + 1]
        for x0, x1 in groups(band.sum(axis=0), gap=12):
            cells.append((x0, y0, x1 + 1, y1 + 1))
    return cells


def to_rgba(img: Image.Image) -> Image.Image:
    """Keep the line work, drop the white paper as alpha."""
    rgb = np.asarray(img.convert("RGB")).astype(np.float32)
    lum = rgb @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    alpha = (WHITE_CUT - lum) / (WHITE_CUT - INK_FLOOR)
    alpha = np.clip(alpha, 0.0, 1.0) ** 0.9
    out = np.zeros((*alpha.shape, 4), dtype=np.uint8)
    out[..., 0], out[..., 1], out[..., 2] = INK
    out[..., 3] = (alpha * 255.0 + 0.5).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def frame(img: Image.Image) -> Image.Image:
    """Shrink oversized cuts to the shared width, then pad to one aspect.

    Pages drawn on a different grid (the 2 x 2 gap-fill page) come back at a
    larger car size; scaling only downwards keeps the native pixels of the
    original 5 x 4 pages untouched, which is also what keeps them small.
    """
    if img.width > TARGET_W:
        scale = TARGET_W / img.width
        img = img.resize((TARGET_W, max(1, round(img.height * scale))), Image.LANCZOS)
    w, h = img.size
    want_h = max(h, round(w / CANVAS_ASPECT))
    want_w = max(w, round(h * CANVAS_ASPECT))
    canvas = Image.new("RGBA", (want_w, want_h), (*INK, 0))
    canvas.paste(img, ((want_w - img.width) // 2, (want_h - img.height) // 2))
    return canvas


def game_cars() -> set[str]:
    """The CARS\\<name> table core.js resolves car types against."""
    source = (ROOT / "core.js").read_text(encoding="utf-8")
    block = re.search(r"const CAR_NAMES = \[(.*?)\n  \];", source, re.S)
    if not block:
        raise SystemExit("could not find CAR_NAMES in core.js")
    return set(re.findall(r"'([A-Z0-9_]+)'", block.group(1)))


def main() -> int:
    blocks = prompt_blocks()
    cars = game_cars()
    pages = sorted(ASSET_DIR.glob("prompt*.jpeg"), key=lambda p: int(re.search(r"(\d+)", p.stem).group(1)))
    if not pages:
        print("no grid pages in blueprint-car-asset/", file=sys.stderr)
        return 1
    if len(pages) > len(blocks):
        print(f"{len(pages)} pages but only {len(blocks)} prompt blocks", file=sys.stderr)
        return 1

    OUT_DIR.mkdir(exist_ok=True)
    total = 0
    written: list[str] = []
    for page, names in zip(pages, blocks):
        cells = slice_page(page)
        if len(cells) != len(names):
            print(
                f"{page.name}: found {len(cells)} cells, {PROMPT_DOCS[-1].name if page.stem.endswith('6') else 'prompt'} "
                f"lists {len(names)} cars - giving up",
                file=sys.stderr,
            )
            return 1
        for name, box in zip(names, cells):
            x0, y0, x1, y1 = box
            crop = Image.open(page).convert("RGB").crop(
                (max(0, x0 - PAD), max(0, y0 - PAD), x1 + PAD, y1 + PAD)
            )
            art = frame(to_rgba(crop))
            if name in cars:
                art.save(OUT_DIR / f"{name}.webp", "WEBP", lossless=True, quality=100, method=6)
                written.append(name)
            total += 1
        print(f"{page.name}: {len(cells)} cells -> {total} cars")

    # Cars the current build dropped keep no art file.
    for stale in OUT_DIR.glob("*.webp"):
        if stale.stem not in written:
            stale.unlink()

    manifest = "\n".join(f"  '{name}': 'car-art/{name}.webp'," for name in written)
    (ROOT / "car-art.js").write_text(
        "/* Generated by tools/build-car-art.py - do not edit by hand.\n"
        "   One transparent blueprint cut per car asset, sliced from the grid\n"
        "   pages in blueprint-car-asset/. Assets the current game build no\n"
        "   longer has are skipped; cars with no cut fall back to the SVG\n"
        "   sketch. */\n"
        "window.NFSU2_CAR_ART = {\n"
        f"{manifest}\n"
        "};\n",
        encoding="utf-8",
    )
    size = sum(p.stat().st_size for p in OUT_DIR.glob("*.webp"))
    missing = sorted(cars - set(written) - {"LOCK"})
    print(f"done: {len(written)} files, {size / 1024:.0f} KiB")
    if missing:
        print(f"no art for: {', '.join(missing)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
