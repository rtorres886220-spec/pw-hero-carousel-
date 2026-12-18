"""Crop, edge-feather and encode the rendered pieces into src/assets/hero/.

Usage: python3 scripts/hero-scene/encode.py [out_dir]   (after render.cjs;
out_dir defaults to src/assets/hero)
Crops are CSS px in the 1440 x 900 hero and must match the image boxes in
src/utils/identityScene.ts (LAPTOP_PIECE / DEVICES_PIECE).
"""
import os
import sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'src', 'assets', 'hero')
SCALE = 3
FEATHER_CSS = 12
# name: (render, frame origin, crop [x0, y0, x1, y1], feathered sides)
PIECES = {
    'identity-laptop': ('laptop.png', (400, 120), (436, 128, 856, 344), 'ltrb'),
    # the ledge runs off the right edge of the screen: no feather there
    'identity-devices': ('devices.png', (1020, 120), (1040, 140, 1500, 340), 'ltb'),
}


def ramp(n, f):
    r = np.ones(n)
    k = np.arange(f) / f
    r[:f] = k * k * (3 - 2 * k)
    return r


for name, (src, (fx, fy), (x0, y0, x1, y1), sides) in PIECES.items():
    im = Image.open(os.path.join(HERE, 'out', src)).convert('RGBA')
    box = ((x0 - fx) * SCALE, (y0 - fy) * SCALE, (x1 - fx) * SCALE, (y1 - fy) * SCALE)
    c = np.array(im.crop(box)).astype(np.float64)
    h, w = c.shape[:2]
    f = FEATHER_CSS * SCALE
    m = np.ones((h, w))
    if 'l' in sides:
        m *= ramp(w, f)[None, :]
    if 'r' in sides:
        m *= ramp(w, f)[::-1][None, :]
    if 't' in sides:
        m *= ramp(h, f)[:, None]
    if 'b' in sides:
        m *= ramp(h, f)[::-1][:, None]
    c[..., 3] *= m
    full = Image.fromarray(np.clip(np.round(c), 0, 255).astype(np.uint8), 'RGBA')
    half = full.convert('RGBa').resize((w // 2, h // 2), Image.LANCZOS).convert('RGBA')
    for img, suffix in ((full, '@3x'), (half, '@1.5x')):
        path = os.path.join(OUT, f'{name}{suffix}.webp')
        img.save(path, 'WEBP', quality=90, method=6, alpha_quality=100)
        print(path, img.size, os.path.getsize(path) // 1024, 'KB')
