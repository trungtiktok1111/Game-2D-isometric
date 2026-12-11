"""Package the painted Cái Bang saddle poses into 8-direction, 4-frame atlases.

Source sheets contain eight independently painted phases per direction. This
script selects four even phases, removes red generation residue, and aligns the
lowest hoof to the shared mount ground pivot. It never invents limb positions.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
CELL = 192
FOOT_Y = 178
PHASES = (0, 2, 4, 6)


def clean_frame(source, col, row):
    w, h = source.size
    frame = source.crop((round(col * w / 8), round(row * h / 8),
                         round((col + 1) * w / 8), round((row + 1) * h / 8)))
    px = np.array(frame.convert('RGBA'))
    r, g, b = (px[:, :, i].astype(np.int16) for i in range(3))
    # The old source has vivid red and magenta noise outside the painting.
    noise = ((r > 175) & (g < 122) & (b < 120) & (r > g * 1.65) & (r > b * 1.55)) | \
            ((r > 150) & (b > 105) & (g < 95) & (r > g * 1.6))
    px[:, :, 3][noise] = 0
    # Retain the horse-and-rider body; small separate flecks are discarded.
    painted = px[:, :, 3] > 85
    labels, n = ndimage.label(painted)
    if n == 0:
        raise ValueError(f'Empty frame: row {row}, column {col}')
    size = np.bincount(labels.ravel()); size[0] = 0
    body = labels == size.argmax()
    mask = ndimage.binary_dilation(body, iterations=2)
    px[:, :, 3][~mask] = 0
    # Clear the color of fully transparent pixels to avoid texture bleed.
    px[:, :, :3][px[:, :, 3] == 0] = 0
    art = Image.fromarray(px, 'RGBA')
    bounds = art.getchannel('A').getbbox()
    if not bounds:
        raise ValueError(f'Empty frame after cleaning: row {row}, column {col}')
    art = art.crop(bounds)
    # The mounted figure occupies 184px at source scale, with transparent pad.
    art.thumbnail((184, 174), Image.Resampling.LANCZOS)
    out = Image.new('RGBA', (CELL, CELL))
    out.alpha_composite(art, ((CELL - art.width) // 2, FOOT_Y - art.height + 1))
    return out


def main():
    target = ROOT / 'assets' / 'mounts'
    target.mkdir(parents=True, exist_ok=True)
    for outfit in ('rust', 'green'):
        source = Image.open(ROOT / 'pilot-assets' / f'mounted-{outfit}.png').convert('RGBA')
        atlas = Image.new('RGBA', (CELL * 4, CELL * 8))
        for row in range(8):
            for frame, col in enumerate(PHASES):
                atlas.alpha_composite(clean_frame(source, col, row), (frame * CELL, row * CELL))
        dest = target / f'caibang_nam_{outfit}_seated.webp'
        atlas.save(dest, 'WEBP', quality=91, method=6)
        print(dest, atlas.size)


if __name__ == '__main__':
    main()
