"""Package the painted Cái Bang saddle poses into 8-direction, 8-frame atlases.

Source sheets contain eight independently painted phases per direction. This
script keeps all eight, removes red generation residue, and aligns the lowest
hoof to the shared mount ground pivot. Each cell uses one fixed scale, so a
gallop phase does not make the horse or rider change size.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
CELL = 192
FOOT_Y = 178
PHASES = tuple(range(8))


def clean_frame(source, col, row):
    w, h = source.size
    # The side-view paintings slightly overlap their nominal grid cells. A
    # larger read window captures the muzzle/tail, then connected components
    # remove the adjacent frame's detached fragment.
    overhang = 20 if row in (0, 4) else 0
    frame = source.crop((max(0, round(col * w / 8) - overhang), round(row * h / 8),
                         min(w, round((col + 1) * w / 8) + overhang), round((row + 1) * h / 8)))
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
    art = art.crop(art.getchannel('A').getbbox())
    scale = 180 / (h / 8)  # fixed for every gait phase and facing
    art = art.resize((round(art.width * scale), round(art.height * scale)), Image.Resampling.LANCZOS)
    feet = np.where(np.asarray(art.getchannel('A')) > 90)[0]
    if not len(feet):
        raise ValueError(f'Empty frame after cleaning: row {row}, column {col}')
    out = Image.new('RGBA', (CELL, CELL))
    out.alpha_composite(art, ((CELL - art.width) // 2, FOOT_Y - int(feet.max())))
    return out


def main():
    target = ROOT / 'assets' / 'mounts'
    target.mkdir(parents=True, exist_ok=True)
    for outfit in ('rust', 'green'):
        source = Image.open(ROOT / 'pilot-assets' / f'mounted-{outfit}.png').convert('RGBA')
        atlas = Image.new('RGBA', (CELL * 8, CELL * 8))
        for row in range(8):
            for frame, col in enumerate(PHASES):
                atlas.alpha_composite(clean_frame(source, col, row), (frame * CELL, row * CELL))
        dest = target / f'caibang_nam_{outfit}_seated.webp'
        atlas.save(dest, 'WEBP', quality=80, method=6)
        print(dest, atlas.size)


if __name__ == '__main__':
    main()
