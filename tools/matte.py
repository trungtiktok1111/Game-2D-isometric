import numpy as np
from PIL import Image
from collections import deque

def composite_white(im):
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im.convert('RGBA'))
    return np.array(bg.convert('RGB')).astype(np.int16)

def has_real_alpha(im):
    a = np.array(im.convert('RGBA'))[..., 3]
    return (a < 10).mean() > 0.5

def flood_bg(rgb, tol=10, seed_tol=40):
    """Gradient-limited flood fill from the image border: background is smooth, subject is bounded by outlines."""
    h, w, _ = rgb.shape
    bg = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1): q.append((y, x))
    for y in range(h):
        for x in (0, w - 1): q.append((y, x))
    base = rgb[0, 0]
    seen = np.zeros((h, w), bool)
    for y, x in list(q): seen[y, x] = True
    while q:
        y, x = q.popleft()
        c = rgb[y, x]
        # border seeds must be bright; interior steps must be close to the neighbour they came from
        if c.min() < 200: continue
        bg[y, x] = True
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not seen[ny, nx]:
                n = rgb[ny, nx]
                if np.abs(n - c).max() <= tol and n.min() >= 200:
                    seen[ny, nx] = True; q.append((ny, nx))
    return bg
