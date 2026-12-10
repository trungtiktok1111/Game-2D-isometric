"""Clean generated 4x8 mount sheets and align hooves to a common atlas pivot.

Rows: E, SE, S, SW, W, NW, N, NE. Columns: four gallop frames.
The alpha cleanup keeps the central connected horse in each source cell and
removes generation noise outside it. The authored poses are not interpolated.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

SIZE = 192
ART_SIZE = 184  # four transparent pixels on each side prevent adjacent-frame bleed
FOOT_Y = 178


def cell_from(source, col, row):
    w, h = source.size
    bounds = (round(col * w / 4), round(row * h / 8),
              round((col + 1) * w / 4), round((row + 1) * h / 8))
    im = source.crop(bounds)
    px = np.array(im.convert('RGBA'))
    labels, count = ndimage.label(px[:, :, 3] > 80)
    if not count:
        raise ValueError(f'Empty horse at row {row}, col {col}')
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    body = labels == sizes.argmax()
    # A few attached red/magenta generation marks are not part of the horse.
    r, g, b = (px[:, :, i].astype(np.int16) for i in range(3))
    artifact = ((r > 180) & (g < 68) & (b < 85) & (r > g * 2)) | ((r > 150) & (b > 115) & (g < 85))
    body &= ~artifact
    body = ndimage.binary_closing(body, iterations=1)
    yy, xx = np.where(body)
    if len(xx) < 7000:
        raise ValueError(f'Horse silhouette too small at row {row}, col {col}: {len(xx)}')
    # Keep the anti-aliased edge while deleting detached flecks and halos.
    matte = ndimage.gaussian_filter(body.astype(np.float32), .55) * 255
    px[:, :, 3] = np.minimum(px[:, :, 3], matte).astype(np.uint8)
    im = Image.fromarray(px, 'RGBA').resize((ART_SIZE, ART_SIZE), Image.Resampling.LANCZOS)
    a = np.asarray(im.getchannel('A'))
    ys, xs = np.where(a > 90)
    # Match the lowest hoof to the same ground line, retaining direction widths.
    dy = FOOT_Y - int(np.percentile(ys, 99.9))
    out = Image.new('RGBA', (SIZE, SIZE))
    out.alpha_composite(im, ((SIZE - ART_SIZE) // 2, dy))
    return out


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    source = Image.open(args.source).convert('RGBA')
    atlas = Image.new('RGBA', (SIZE * 4, SIZE * 8))
    for row in range(8):
        for col in range(4):
            atlas.alpha_composite(cell_from(source, col, row), (col * SIZE, row * SIZE))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(args.output, 'WEBP', lossless=True, method=6)
    print(args.output, atlas.size)


if __name__ == '__main__':
    main()
