"""Pack eight independently painted direction studies into the seated pilot atlas.

The source grid is 4 columns by 2 rows of eight gallop phases. This script
only exports equal canvas cells and removes the saturated red generation matte;
it never invents animation frames or changes an individual pose's scale.
"""

from pathlib import Path
from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "pilot-assets" / "mounted-gait-source"
OUTPUT = ROOT / "assets" / "mounts" / "caibang_nam_rust_gallop_v2.webp"
DIRECTIONS = ("east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east")
CELL = 192


def clean_cell(image):
    rgba = np.array(image.convert("RGBA"))
    red = (rgba[:, :, 0] > 180) & (rgba[:, :, 0] > rgba[:, :, 1] * 1.5) & (
        rgba[:, :, 0] > rgba[:, :, 2] * 1.4
    ) & (rgba[:, :, 1] < 130) & (rgba[:, :, 2] < 130)
    rgba[:, :, 3][red] = 0
    rgba[:, :, 3][rgba[:, :, 3] < 45] = 0
    result = Image.fromarray(rgba, "RGBA").resize((CELL, CELL), Image.Resampling.LANCZOS)
    return result


def main():
    atlas = Image.new("RGBA", (CELL * 8, CELL * 8), (0, 0, 0, 0))
    for direction, name in enumerate(DIRECTIONS):
        image = Image.open(SOURCE / f"{name}.png").convert("RGBA")
        width, height = image.size
        if width != 1774 or height != 887:
            raise ValueError(f"{name}: unexpected source canvas {image.size}")
        for frame in range(8):
            col, row = frame % 4, frame // 4
            cell = image.crop((col * width // 4, row * height // 2,
                               (col + 1) * width // 4, (row + 1) * height // 2))
            cell = clean_cell(cell)
            alpha = cell.getchannel("A")
            bbox = alpha.point(lambda value: 255 if value > 100 else 0).getbbox()
            if bbox is None or min(bbox[0], bbox[1], CELL - bbox[2], CELL - bbox[3]) < 2:
                raise ValueError(f"{name}/{frame}: missing figure or clipped cell: {bbox}")
            atlas.alpha_composite(cell, (frame * CELL, direction * CELL))
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUTPUT, "WEBP", quality=82, method=6)
    print(f"{OUTPUT}: {atlas.size}, {OUTPUT.stat().st_size} bytes")


if __name__ == "__main__":
    main()
