#!/usr/bin/env python3
"""Pack eight-direction, four-frame animal sheets into game atlases.

Input: <source-dir>/<animal-id>.png, 4 columns x 8 rows. The source images
are artwork; this script only aligns, sizes and packs their existing frames.
Output: <output-dir>/<animal-id>_run.png, 640 x 1280 RGBA.
"""
from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

FRAME = 160
FOOT_X, FOOT_Y = 80, 144
ANIMALS = (
    "soi_xam", "soi_den", "hoa_lang", "gau_meo", "ran_doc", "hac_ho", "bo_cap", "gau_den",
    "nhim_gai", "linh_duong", "thach_quy", "bach_vien", "bang_bao", "sa_bao", "viem_tich", "viem_long",
    "thach_quy_vuong",
    "mang_xa", "sa_xa", "hoa_xa", "heo_trang", "ho_tuyet",
)


def cell_bounds(im: Image.Image, row: int, col: int) -> tuple[int, int, int, int]:
    return (round(col * im.width / 4), round(row * im.height / 8),
            round((col + 1) * im.width / 4), round((row + 1) * im.height / 8))


def isolate(cell: Image.Image) -> Image.Image:
    a = np.array(cell.convert("RGBA"))
    visible = a[:, :, 3] > 48
    labels, count = ndimage.label(visible)
    if not count:
        raise ValueError("Empty animal frame")
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    keep = ndimage.binary_dilation(labels == sizes.argmax(), iterations=2)
    # The generated sheet may have nonzero RGB under practically transparent
    # pixels. Clear it before Lanczos resampling to avoid color fringes.
    alpha = a[:, :, 3].astype(np.int32)
    a[:, :, 3] = np.where(keep, np.clip((alpha - 24) * 255 // 231, 0, 255), 0).astype(np.uint8)
    a[a[:, :, 3] == 0, :3] = 0
    return Image.fromarray(a, "RGBA")


def pack(src: Path, dest: Path) -> dict:
    im = Image.open(src).convert("RGBA")
    if abs(im.width / im.height - .5) > .02:
        raise ValueError(f"{src}: expected tall 4x8 sheet, got {im.size}")
    cells = [isolate(im.crop(cell_bounds(im, row, col)))
             for row in range(8) for col in range(4)]
    boxes = [c.getchannel("A").getbbox() for c in cells]
    if any(b is None for b in boxes):
        raise ValueError(f"{src}: an empty frame")
    max_w = max(b[2] - b[0] for b in boxes)
    max_h = max(b[3] - b[1] for b in boxes)
    # One scale for all 32 poses; never size each pose independently.
    scale = min(144 / max_w, 128 / max_h)
    atlas = Image.new("RGBA", (4 * FRAME, 8 * FRAME))
    for n, (cell, box) in enumerate(zip(cells, boxes)):
        fragment = cell.crop(box)
        w = max(1, round(fragment.width * scale))
        h = max(1, round(fragment.height * scale))
        fragment = fragment.resize((w, h), Image.Resampling.LANCZOS)
        left = n % 4 * FRAME + FOOT_X - w // 2
        top = n // 4 * FRAME + FOOT_Y - h
        atlas.alpha_composite(fragment, (left, top))
    dest.parent.mkdir(parents=True, exist_ok=True)
    # The boss atlas has richer shell detail; an indexed PNG keeps the file
    # small enough for browser delivery while preserving transparent edges.
    if src.stem == "thach_quy_vuong":
        atlas.quantize(colors=256, method=Image.Quantize.FASTOCTREE,
                       dither=Image.Dither.NONE).save(dest, "PNG", optimize=True)
    else:
        atlas.save(dest, "PNG", optimize=True)
    return {"animal": src.stem, "frames": len(cells), "canvas": atlas.size,
            "source_max": [max_w, max_h], "scale": round(scale, 4),
            "alpha_corner": atlas.getpixel((0, 0))[3]}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("source_dir", type=Path)
    ap.add_argument("output_dir", type=Path)
    args = ap.parse_args()
    for animal in ANIMALS:
        result = pack(args.source_dir / f"{animal}.png", args.output_dir / f"{animal}_run.png")
        print(result)


if __name__ == "__main__":
    main()
