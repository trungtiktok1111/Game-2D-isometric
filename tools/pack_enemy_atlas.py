#!/usr/bin/env python3
"""Pack a painted 4×8 source sheet into the game's 160×160, 8-direction atlas.

Usage: python tools/pack_enemy_atlas.py source.png output.webp
Rows: E, SE, S, SW, W, NW, N, NE. Columns: four distinct run phases.
This script only crops/scales authored poses; it does not invent animation frames.
"""
import sys
from pathlib import Path
from PIL import Image


def pack(source, destination):
    sheet = Image.open(source).convert("RGBA")
    if sheet.width % 4 or sheet.height % 8:
        raise ValueError("Source must have four equal columns and eight equal rows")
    cw, ch = sheet.width // 4, sheet.height // 8
    frames = []
    for row in range(8):
        for col in range(4):
            cell = sheet.crop((col*cw, row*ch, (col+1)*cw, (row+1)*ch))
            alpha = cell.getchannel("A").point(lambda a: 255 if a >= 18 else 0)
            box = alpha.getbbox()
            if box is None:
                raise ValueError(f"Empty pose at row {row}, column {col}")
            box = (max(0, box[0]-2), max(0, box[1]-2),
                   min(cw, box[2]+2), min(ch, box[3]+2))
            frames.append((cell, box))
    max_w = max(b[2]-b[0] for _, b in frames)
    max_h = max(b[3]-b[1] for _, b in frames)
    scale = min(142/max_w, 136/max_h)
    atlas = Image.new("RGBA", (640, 1280), (0, 0, 0, 0))
    for n, (cell, box) in enumerate(frames):
        crop = cell.crop(box)
        w, h = max(1, round(crop.width*scale)), max(1, round(crop.height*scale))
        crop = crop.resize((w, h), Image.Resampling.LANCZOS)
        x = (n % 4)*160 + 80 - w//2
        y = (n // 4)*160 + 144 - h
        atlas.alpha_composite(crop, (x, y))
    Path(destination).parent.mkdir(parents=True, exist_ok=True)
    atlas.save(destination, "WEBP", quality=86, method=6)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    pack(sys.argv[1], sys.argv[2])
