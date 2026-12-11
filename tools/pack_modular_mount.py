"""Pack painted seated riders and a common horse gait into fixed 192 px cells.

The model exports sometimes carry near-transparent colored matte pixels. This
export step removes the matte and normalizes the rider pivot; it does not
create intermediary animation frames. Rider motion is linked to the eight
separately painted horse phases at runtime.
"""
from pathlib import Path
from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "pilot-assets" / "modular-mount-source"
OUTPUT = ROOT / "assets" / "mounts"
CELL = 192
SKINS = (
    "thieulam", "vodang_nam", "vodang_nu", "caibang_nam", "caibang_nam_green", "caibang_nu",
    "duongmon_nam", "duongmon_nu", "ngudoc_nam", "ngudoc_nu",
    "minhgiao_nam", "minhgiao_nu", "conlon_nam", "conlon_nu",
    "hoason_nam", "hoason_nu", "ngamy_nu", "como_nu",
)


def clean(image):
    a = np.array(image.convert("RGBA"))
    r, g, b = [a[:, :, j].astype(np.int16) for j in range(3)]
    # Reject the literal red/blue matte visible in some generation exports.
    red = (r > 195) & (g < 68) & (b < 65) & (r > g * 2.5)
    blue = (b > 170) & (r < 65) & (g < 100) & (b > r * 2.5)
    a[:, :, 3][red | blue | (a[:, :, 3] < 85)] = 0
    # Ignore original RGB from discarded pixels (avoids colored resample fringe).
    a[:, :, :3][a[:, :, 3] == 0] = 0
    return Image.fromarray(a, "RGBA")


def cell_at(im, col, row, cols, rows):
    w, h = im.size
    return im.crop((round(col * w / cols), round(row * h / rows),
                    round((col + 1) * w / cols), round((row + 1) * h / rows)))


def resize_figure(cell, target_h=82):
    # A fixed visible height across all 17, while keeping each figure's aspect.
    alpha = cell.getchannel("A")
    bbox = alpha.point(lambda v: 255 if v > 135 else 0).getbbox()
    if bbox is None:
        raise ValueError("missing rider")
    cut = cell.crop(bbox)
    h = target_h
    w = round(cut.width * h / cut.height)
    if w > 122:
        w = 122
        h = round(cut.height * w / cut.width)
    return cut.resize((w, h), Image.Resampling.LANCZOS)


def horse():
    im = clean(Image.open(SOURCE / "horse_gallop.webp"))
    atlas = Image.new("RGBA", (CELL * 8, CELL * 8))
    for d in range(8):
        for f in range(8):
            frame = cell_at(im, f, d, 8, 8).resize((CELL, CELL), Image.Resampling.LANCZOS)
            atlas.alpha_composite(frame, (f * CELL, d * CELL))
    atlas.save(OUTPUT / "horse_gallop_common.webp", "WEBP", quality=88, method=6)
    return atlas


def riders():
    for skin in SKINS:
        im = clean(Image.open(SOURCE / f"{skin}.webp"))
        atlas = Image.new("RGBA", (CELL, CELL * 8))
        for d in range(8):
            pose = resize_figure(cell_at(im, d % 4, d // 4, 4, 2))
            # The saddle is about y=80; hips in each figure sit about 65%
            # down the visible body. Use the same visible rider height for
            # every outfit so the head stays in proportion to the horse.
            x = (CELL - pose.width) // 2
            y = 80 - round(pose.height * .64)
            atlas.alpha_composite(pose, (x, y + d * CELL))
        atlas.save(OUTPUT / f"rider_{skin}.webp", "WEBP", quality=88, method=6)


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    horse()
    riders()
    print("packed 1 common horse (8×8 phases) and 18 rider outfits for 17 characters (8 directions)")


if __name__ == "__main__":
    main()
