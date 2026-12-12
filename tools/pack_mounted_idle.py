"""Export eight whole, hand-painted standing horse-and-rider studies per outfit.

The 4×2 source sheet contains distinct direction paintings. This exporter only
removes generation matte, fits each painting to a shared canvas/hoof pivot,
and makes the existing white-coat palette variant. It synthesizes no poses.
"""
from pathlib import Path
from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'pilot-assets' / 'mount-idle-source'
OUTPUT = ROOT / 'assets' / 'mounts'
CELL = 192
SKINS = (
    'thieulam', 'vodang_nam', 'vodang_nu', 'caibang_nam', 'caibang_nam_green', 'caibang_nu',
    'duongmon_nam', 'duongmon_nu', 'ngudoc_nam', 'ngudoc_nu',
    'minhgiao_nam', 'minhgiao_nu', 'conlon_nam', 'conlon_nu',
    'hoason_nam', 'hoason_nu', 'ngamy_nu', 'como_nu',
)


def clean(cell):
    a = np.array(cell.convert('RGBA'))
    r, g, b = [a[:, :, j].astype(np.int16) for j in range(3)]
    # Generated transparent sheets can carry saturated red/yellow/blue matte.
    red = (r > 180) & (g < 125) & (b < 110) & (r > g * 1.55) & (r > b * 1.55)
    yellow = (r > 213) & (g > 150) & (b < 105) & (r > b * 1.9) & (g > b * 1.5)
    blue = (b > 165) & (r < 80) & (g < 115) & (b > r * 1.6)
    a[:, :, 3][red | yellow | blue | (a[:, :, 3] < 85)] = 0
    a[:, :, :3][a[:, :, 3] == 0] = 0
    return Image.fromarray(a, 'RGBA')


def white_coat(atlas):
    a = np.array(atlas).astype(np.float32)
    yy, xx = np.indices((CELL, CELL))
    for d in range(8):
        band = a[d * CELL:(d + 1) * CELL]
        r, g, b = band[:, :, 0], band[:, :, 1], band[:, :, 2]
        fur = np.clip(np.minimum.reduce(((r-g-8)/26, (g-b+3)/22, (r-65)/45)), 0, 1)
        if d in (0, 4):
            outside_saddle = (yy > 67) | (xx < 45) | (xx > 120)
        elif d in (1, 3, 5, 7):
            outside_saddle = (yy > 67) | (xx < 45) | (xx > 123)
        else:
            outside_saddle = yy > 65
        fur *= outside_saddle & (band[:, :, 3] > 90)
        light = r*.6 + g*.4
        for k, (scale, add, cap) in enumerate(((.94, 42, 229), (.96, 46, 233), (.99, 50, 238))):
            target = np.minimum(cap, light*scale + add)
            band[:, :, k] = band[:, :, k]*(1-fur) + target*fur
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def pack(skin):
    image = Image.open(SOURCE / f'{skin}.png').convert('RGBA')
    width, height = image.size
    if (width, height) != (1774, 887):
        raise ValueError(f'{skin}: unexpected canvas {(width, height)}')
    atlas = Image.new('RGBA', (CELL, CELL * 8))
    for d in range(8):
        col, row = d % 4, d // 4
        cell = clean(image.crop((round(col * width / 4), round(row * height / 2),
                                 round((col + 1) * width / 4), round((row + 1) * height / 2))))
        bbox = cell.getchannel('A').point(lambda v: 255 if v > 120 else 0).getbbox()
        if not bbox:
            raise ValueError(f'{skin}/{d}: missing figure')
        figure = cell.crop(bbox)
        scale = min(184 / figure.width, 170 / figure.height)
        size = (round(figure.width * scale), round(figure.height * scale))
        figure = figure.resize(size, Image.Resampling.LANCZOS)
        x, y = 96 - size[0] // 2, 178 - size[1]
        atlas.alpha_composite(figure, (x, d * CELL + y))
        if atlas.crop((0, d * CELL, CELL, (d+1)*CELL)).getchannel('A').getbbox() is None:
            raise ValueError(f'{skin}/{d}: empty cell')
    OUTPUT.mkdir(parents=True, exist_ok=True)
    atlas.save(OUTPUT / f'mounted_{skin}_idle.webp', 'WEBP', quality=86, method=6)
    white_coat(atlas).save(OUTPUT / f'mounted_{skin}_idle_white.webp', 'WEBP', quality=86, method=6)
    # Preserve the original eight distinct paintings in a compact alpha source.
    image.save(SOURCE / f'{skin}.webp', 'WEBP', quality=95, method=6)
    print(skin, flush=True)


if __name__ == '__main__':
    for name in SKINS:
        pack(name)
